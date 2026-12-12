// IA do RTQuímico (DeepSeek). O navegador manda a operação e os dados; prompt, modelo e limites ficam aqui.
// Só químicos. Cada chamada reserva cota antes (reservar_uso_ia) e registra tokens em ai_usage_log; falha não conta.
// Operações: diario_redigir (anotação → registro formal), radar_explicar (novidade em linguagem simples + empresas
// afetadas; fica guardada por pessoa), pop_adaptar (modelo da biblioteca → POP da empresa, como rascunho) e as conversas
// cliente_conversar / carteira_conversar (a IA que conhece o cliente ou a carteira; perguntas e respostas ficam em
// ai_messages, por químico).
// Modelo, raciocínio e instruções de cada operação vêm da configuração da gestão (ai_config + ai_operation_settings).
import { lerResposta, montarMensagens, validarEntrada } from "../_shared/ia-diario.ts";
import { corpoDeepseek, normalizarEsforco, operacaoIa } from "../_shared/ia-config.ts";
import { lerExplicacao, montarMensagensRadar, textoDaPagina } from "../_shared/ia-radar.ts";
import { lerPop, montarMensagensPop, popEmTexto, validarEntradaPop } from "../_shared/ia-pop.ts";
import { contextoDaCarteira, contextoDoCliente, lerConversa, montarMensagensConversa, validarConversa, type LinhaProjeto, type MensagemAnterior } from "../_shared/ia-cliente.ts";
import { admin, cors, ehQuimico, env, quemChama, respostaJson } from "../_shared/comum.ts";

const MOTIVOS: Record<string, [number, string]> = {
  desligada: [503, "A IA está desligada no momento."],
  por_minuto: [429, "Muitos pedidos seguidos. Espere um minuto e tente de novo."],
  por_mes: [429, "Você usou todos os pedidos à IA deste mês."],
  orcamento: [503, "A IA atingiu o limite de uso do mês. Volta no próximo mês."],
};

type Preparo =
  | { erro: [number, string] }
  | { pronto: unknown }
  | { mensagens: unknown[]; maxTokens: number; ler: (conteudo: string) => unknown | null; depois?: (resultado: unknown) => Promise<unknown> };

type Db = ReturnType<typeof admin>;

async function prepararRadar(db: Db, userId: string, tenantId: string, dados: Record<string, unknown>, instrucoes: string | null): Promise<Preparo> {
  const itemId = typeof dados?.item_id === "string" ? dados.item_id : "";
  const { data: guardada } = await db.from("ai_radar_explanations").select("result").eq("user_id", userId).eq("item_id", itemId).maybeSingle();
  if (guardada) return { pronto: { ...guardada.result, guardada: true } };
  const { data: item } = await db.from("regulatory_items").select("id, title, summary, link, regulatory_sources(name)").eq("id", itemId).maybeSingle();
  if (!item) return { erro: [404, "Novidade não encontrada."] };
  const { data: rts } = await db.from("technical_responsibilities").select("company_name, company_cnae, company_cnae_description, company_city, company_state").eq("tenant_id", tenantId).in("status", ["active", "pending"]);
  const empresas = (rts ?? []).map((r) => ({ nome: r.company_name, cnae: r.company_cnae, atividade: r.company_cnae_description, cidade: r.company_city ? `${r.company_city}/${r.company_state ?? ""}` : null }));
  // Contexto da página oficial; se não abrir, a IA trabalha só com título e resumo
  let pagina: string | null = null;
  // Só https público: um feed adulterado não pode fazer o servidor abrir endereço interno
  const publico = /^https:\/\/(?!localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[)/i.test(item.link);
  try {
    if (!publico) throw new Error("link não público");
    const r = await fetch(item.link, { headers: { "User-Agent": "RTQuimico-Radar/1.0" }, signal: AbortSignal.timeout(8000) });
    if (r.ok && (r.headers.get("content-type") ?? "").includes("html")) pagina = textoDaPagina(await r.text()) || null;
  } catch { /* segue sem a página */ }
  const fonte = (item.regulatory_sources as unknown as { name: string } | null)?.name ?? "órgão";
  const nomes = empresas.map((e) => e.nome);
  return {
    mensagens: montarMensagensRadar({ fonte, titulo: item.title, resumo: item.summary, pagina }, empresas, instrucoes),
    maxTokens: operacaoIa("radar_explicar")!.maxTokens,
    ler: (c) => lerExplicacao(c, nomes),
    depois: async (resultado) => {
      await db.from("ai_radar_explanations").upsert({ user_id: userId, item_id: item.id, result: resultado });
      return resultado;
    },
  };
}

async function prepararPop(db: Db, tenantId: string, dados: unknown, instrucoes: string | null): Promise<Preparo> {
  const v = validarEntradaPop(dados);
  if (!v.ok) return { erro: [400, v.erro] };
  const [{ data: modelo }, { data: rt }] = await Promise.all([
    db.from("sop_templates").select("title, segment, content, tenant_id").eq("id", v.templateId).maybeSingle(),
    db.from("technical_responsibilities").select("company_name, company_cnae, company_cnae_description, tenant_id").eq("id", v.rtId).maybeSingle(),
  ]);
  // Modelo global ou do próprio escritório; RT só do próprio escritório
  if (!modelo || (modelo.tenant_id && modelo.tenant_id !== tenantId)) return { erro: [404, "Modelo não encontrado."] };
  if (!rt || rt.tenant_id !== tenantId) return { erro: [404, "Empresa não encontrada."] };
  return {
    mensagens: montarMensagensPop({ titulo: modelo.title, segmento: modelo.segment, conteudo: modelo.content }, { nome: rt.company_name, cnae: rt.company_cnae, atividade: rt.company_cnae_description }, v.detalhes, instrucoes),
    maxTokens: operacaoIa("pop_adaptar")!.maxTokens,
    ler: (c) => {
      const pop = lerPop(c);
      return pop && { titulo: pop.titulo, texto: popEmTexto(pop), pontos_a_confirmar: pop.pontos_a_confirmar };
    },
  };
}

const hojeIso = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

/** Serviços do escritório com o tipo, se é recorrente, se é a RT e as etapas, no formato do contexto da IA. */
async function lerProjetos(db: Db, tenantId: string, clienteId?: string): Promise<LinhaProjeto[]> {
  let consulta = db.from("services").select("id, client_id, title, status, recurring, price_cents, billing_note, start_date, due_date, done_at, notes, scope, conditions, valid_until, service_types(name, is_rt), service_stages(position, name, status, due_date, blocked_reason, blocked_at, done_at, notes)").eq("tenant_id", tenantId);
  if (clienteId) consulta = consulta.eq("client_id", clienteId);
  const { data } = await consulta.order("created_at", { ascending: false }).limit(200);
  return (data ?? []).map((p) => {
    const tipo = p.service_types as unknown as { name: string; is_rt?: boolean } | null;
    return { ...p, servico: tipo?.name ?? "Serviço", ehRt: tipo?.is_rt === true };
  }) as LinhaProjeto[];
}

async function prepararConversa(db: Db, userId: string, tenantId: string, operacao: "cliente_conversar" | "carteira_conversar", dados: unknown, instrucoes: string | null): Promise<Preparo> {
  const v = validarConversa(dados, operacao === "cliente_conversar");
  if (!v.ok) return { erro: [400, v.erro] };
  const { pergunta, clienteId } = v.entrada;
  const hoje = hojeIso();
  let contexto: string;
  if (clienteId) {
    // Colunas explícitas: documento, contato, e-mail e telefone nem são lidos (LGPD, o que não é lido não vaza)
    const { data: cliente } = await db.from("clients")
      .select("tenant_id, name, trade_name, cnae_description, city, state, notes, active, segment, prospect, need")
      .eq("id", clienteId).maybeSingle();
    // Só cliente do próprio escritório
    if (!cliente || cliente.tenant_id !== tenantId) return { erro: [404, "Cliente não encontrado."] };
    const [rts, projetos, acoes, documentos, financeiro] = await Promise.all([
      db.from("technical_responsibilities").select("company_name, document_type, document_number, status, start_date, end_date, crq_region, monthly_fee_cents, crq_start_communicated_at, client_id").eq("client_id", clienteId),
      lerProjetos(db, tenantId, clienteId),
      db.from("technical_actions").select("action_date, category, description, service_id, rt_id").eq("client_id", clienteId).order("action_date", { ascending: false }).limit(40),
      db.from("documents").select("name, uploaded_at, service_id").eq("client_id", clienteId).order("uploaded_at", { ascending: false }).limit(60),
      // Financeiro é pessoal: só os lançamentos de quem pergunta
      db.from("financial_entries").select("description, amount_cents, due_date, paid_on, service_id").eq("client_id", clienteId).eq("user_id", userId).eq("kind", "receita").order("due_date", { ascending: false }).limit(30),
    ]);
    contexto = contextoDoCliente({ cliente, rts: rts.data ?? [], projetos, acoes: acoes.data ?? [], documentos: documentos.data ?? [], financeiro: financeiro.data ?? [], hoje });
  } else {
    const [clientes, rts, projetos] = await Promise.all([
      db.from("clients").select("id, name, trade_name, cnae_description, city, state, active, segment, prospect, need").eq("tenant_id", tenantId).order("name").limit(300),
      db.from("technical_responsibilities").select("company_name, document_type, document_number, status, start_date, end_date, crq_region, monthly_fee_cents, client_id").eq("tenant_id", tenantId),
      lerProjetos(db, tenantId),
    ]);
    contexto = contextoDaCarteira({ clientes: clientes.data ?? [], rts: rts.data ?? [], projetos, hoje });
  }
  const consultaAnteriores = db.from("ai_messages").select("role, content").eq("user_id", userId).order("created_at", { ascending: false }).limit(8);
  const { data: anteriores } = clienteId ? await consultaAnteriores.eq("client_id", clienteId) : await consultaAnteriores.is("client_id", null);
  return {
    mensagens: montarMensagensConversa(operacao, contexto.slice(0, 60000), ((anteriores ?? []) as MensagemAnterior[]).reverse(), pergunta, instrucoes),
    maxTokens: operacaoIa(operacao)!.maxTokens,
    ler: (c) => lerConversa(c),
    depois: async (resultado) => {
      const { resposta } = resultado as { resposta: string };
      await db.from("ai_messages").insert([
        { tenant_id: tenantId, user_id: userId, client_id: clienteId, role: "user", content: pergunta },
        { tenant_id: tenantId, user_id: userId, client_id: clienteId, role: "assistant", content: resposta },
      ]);
      return resultado;
    },
  };
}

function prepararDiario(dados: unknown, instrucoes: string | null): Preparo {
  const entrada = validarEntrada(dados);
  if (!entrada.ok) return { erro: [400, entrada.erro] };
  return { mensagens: montarMensagens(entrada.entrada, instrucoes), maxTokens: operacaoIa("diario_redigir")!.maxTokens, ler: (c) => lerResposta(c, entrada.entrada.categoria) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return respostaJson(405, { erro: "método não permitido" });

  const quem = await quemChama(req);
  if (!quem) return respostaJson(401, { erro: "não autenticado" });
  if (!ehQuimico(quem.papel) || !quem.tenantId) return respostaJson(403, { erro: "disponível só para químicos" });
  const { db, user, tenantId } = quem;

  const { operacao, dados } = await req.json().catch(() => ({}));
  if (!operacaoIa(String(operacao))) return respostaJson(400, { erro: "operação desconhecida" });
  // Configuração da gestão: sem linha (ou sem instruções), vale o padrão do sistema, sem raciocínio
  const [{ data: cfg }, { data: ajuste }] = await Promise.all([
    db.from("ai_config").select("model").eq("id", 1).single(),
    db.from("ai_operation_settings").select("effort, prompt").eq("operation", operacao).maybeSingle(),
  ]);
  const instrucoes = (ajuste?.prompt as string | null) ?? null;
  const preparo: Preparo = operacao === "diario_redigir" ? prepararDiario(dados, instrucoes)
    : operacao === "radar_explicar" ? await prepararRadar(db, user.id, tenantId, dados, instrucoes)
    : operacao === "cliente_conversar" || operacao === "carteira_conversar" ? await prepararConversa(db, user.id, tenantId, operacao, dados, instrucoes)
    : await prepararPop(db, tenantId, dados, instrucoes);
  if ("erro" in preparo) return respostaJson(preparo.erro[0], { erro: preparo.erro[1] });
  if ("pronto" in preparo) return respostaJson(200, preparo.pronto);

  const { data: reserva, error: erroReserva } = await db.rpc("reservar_uso_ia", { p_user: user.id, p_operation: operacao }).single<{ log_id: string | null; motivo: string | null; restantes: number }>();
  if (erroReserva || !reserva) {
    console.error(erroReserva);
    return respostaJson(500, { erro: "Não consegui reservar o uso da IA." });
  }
  if (!reserva.log_id) {
    const [status, mensagem] = MOTIVOS[reserva.motivo ?? ""] ?? [429, "Limite de uso atingido."];
    return respostaJson(status, { erro: mensagem, motivo: reserva.motivo });
  }

  try {
    const corpo = corpoDeepseek({ modelo: String(cfg?.model ?? ""), mensagens: preparo.mensagens, esforco: normalizarEsforco(ajuste?.effort), maxTokens: preparo.maxTokens });
    const r = await fetch(`${env("DEEPSEEK_URL", "https://api.deepseek.com")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env("DEEPSEEK_API_KEY")}` },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(120000), // com raciocínio alto a resposta demora mais
    });
    if (!r.ok) throw new Error(`DeepSeek HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    const json = await r.json();
    const uso = json?.usage ?? {};
    const conteudo = String(json?.choices?.[0]?.message?.content ?? "");
    let resultado = preparo.ler(conteudo);
    // Só o começo, para achar a causa nos logs da função sem guardar a resposta inteira
    if (!resultado) console.error(`ia ${operacao}: fora do formato (${conteudo.length} caracteres, fim: ${json?.choices?.[0]?.finish_reason}): ${conteudo.slice(0, 120)}`);
    await db.from("ai_usage_log").update({
      status: resultado ? "ok" : "erro", prompt_tokens: Number(uso.prompt_tokens ?? 0), completion_tokens: Number(uso.completion_tokens ?? 0),
      total_tokens: Number(uso.total_tokens ?? 0), error: resultado ? null : "resposta fora do formato",
    }).eq("id", reserva.log_id);
    if (!resultado) return respostaJson(502, { erro: "A IA respondeu fora do formato. Tente de novo (não contou no seu limite)." });
    if (preparo.depois) resultado = await preparo.depois(resultado);
    return respostaJson(200, { ...(resultado as object), restantes: reserva.restantes });
  } catch (erro) {
    console.error(erro);
    await db.from("ai_usage_log").update({ status: "erro", error: String(erro).slice(0, 300) }).eq("id", reserva.log_id);
    return respostaJson(502, { erro: "Não consegui falar com a IA agora. Tente de novo (não contou no seu limite)." });
  }
});
