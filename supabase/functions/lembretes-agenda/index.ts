// Lembretes push da Agenda (fase 3 de docs/PLANO_AGENDA.md). Pública (verify_jwt = false), com duas origens:
// 1. O agendamento do banco (pg_cron + pg_net a cada 5 minutos, migration 20261211150000): manda x-rtquimico-reserva com
//    o segredo do Vault, conferido por lembretes_confere_reserva. Calcula o que venceu para cada usuário que tem aparelho
//    inscrito, manda o Web Push e anota em reminders_sent para não repetir (as regras estão em _shared/lembretes.ts).
//    Só nessa origem valem { sincrono: true } (espera e devolve o resumo) e { agora: "<ISO>" } (rodar como se fosse
//    aquele instante), usados nos testes e para forçar uma rodada.
// 2. O químico logado (JWT do Supabase, conferido aqui): { acao: "teste", endpoint } manda um aviso de teste ao aparelho
//    dele (o endpoint tem de ser de uma inscrição dele).
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT (mailto: ou https:). No Supabase local, se faltarem no
// ambiente, são lidos do Vault do banco (public.lembretes_config). docs/NOTIFICACOES_PUSH.md.
import webpush from "npm:web-push@3.6.7";
import { admin, cors, ehQuimico, quemChama } from "../_shared/comum.ts";
import type { CompromissoAgenda, HonorarioAgenda, RtAgenda, ServicoAgenda } from "../_shared/agenda-eventos.ts";
import { diaDeBrasilia } from "../_shared/agenda-eventos.ts";
import {
  antecedenciasValidas, chaveDoAviso, itensDosCompromissos, itensDosPrazos, lembretesDosItens, lembretesVencidos, mensagensDaRodada,
  PAYLOAD_DE_TESTE, semRepetidos, JANELA_DO_AVISO_MIN, type Lembrete, type PayloadPush,
} from "../_shared/lembretes.ts";
import { endpointPermitido, inscricaoVenceu } from "../_shared/push.ts";

type Db = ReturnType<typeof admin>;
type Aparelho = { id: string; user_id: string; tenant_id: string; endpoint: string; p256dh: string; auth: string };

const resposta = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Dentro do container do Supabase local a URL é http://kong:8000; fora dele, localhost
const LOCAL = /^https?:\/\/(kong|localhost|127\.0\.0\.1|host\.docker\.internal)(:|\/|$)/.test(Deno.env.get("SUPABASE_URL") ?? "");
const TEMPO_MS = 10_000;
const SIMULTANEOS = 10;
/** Quanto o navegador guarda o aviso se o aparelho estiver desligado: depois disso o lembrete já perdeu o sentido */
const VALIDADE_DO_AVISO_S = 3600;
const DIA_MS = 86_400_000;
const GUARDA_DOS_REGISTROS_DIAS = 30;

// ---------------------------------------------------------------------------------------------------------------
// Chaves VAPID

type Config = { publica: string; privada: string; assunto: string };
let emCache: Config | null = null;

async function lerConfig(db: Db, nome: string, vault: string): Promise<string> {
  const doAmbiente = Deno.env.get(nome);
  if (doAmbiente) return doAmbiente;
  const { data } = await db.rpc("lembretes_config", { p_name: vault });
  return typeof data === "string" ? data : "";
}

async function carregarConfig(db: Db): Promise<Config | null> {
  if (emCache) return emCache;
  const [publica, privada, assunto] = await Promise.all([
    lerConfig(db, "VAPID_PUBLIC_KEY", "vapid_public_key"),
    lerConfig(db, "VAPID_PRIVATE_KEY", "vapid_private_key"),
    lerConfig(db, "VAPID_SUBJECT", "vapid_subject"),
  ]);
  if (!publica || !privada) return null;
  // O contato público do produto serve de padrão (o serviço de push usa para avisar de abuso)
  emCache = { publica, privada, assunto: assunto || "mailto:contato@appleads.com.br" };
  return emCache;
}

// ---------------------------------------------------------------------------------------------------------------
// Envio

type Resultado = { ok: boolean; vencida: boolean; status: number };

async function enviarUm(a: Pick<Aparelho, "endpoint" | "p256dh" | "auth">, payload: PayloadPush, config: Config, ttl = VALIDADE_DO_AVISO_S): Promise<Resultado> {
  if (!endpointPermitido(a.endpoint, LOCAL)) return { ok: false, vencida: true, status: 0 };
  try {
    // web-push só monta o pedido (criptografia aes128gcm e cabeçalho VAPID); o POST sai por fetch, que também fala
    // com o servidor falso http dos testes locais
    const detalhes = webpush.generateRequestDetails(
      { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
      JSON.stringify(payload),
      { vapidDetails: { subject: config.assunto, publicKey: config.publica, privateKey: config.privada }, TTL: ttl, urgency: "normal" },
    );
    const res = await fetch(detalhes.endpoint, { method: detalhes.method, headers: detalhes.headers, body: new Uint8Array(detalhes.body), signal: AbortSignal.timeout(TEMPO_MS) });
    await res.body?.cancel();
    return { ok: res.status >= 200 && res.status < 300, vencida: inscricaoVenceu(res.status), status: res.status };
  } catch (erro) {
    console.error("lembretes-agenda: falha ao enviar", (erro as Error).message);
    return { ok: false, vencida: false, status: 0 };
  }
}

async function emLotes<T, R>(itens: T[], tamanho: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const saida: R[] = [];
  for (let i = 0; i < itens.length; i += tamanho) saida.push(...await Promise.all(itens.slice(i, i + tamanho).map(fn)));
  return saida;
}

/** Depois dos envios: apaga as inscrições vencidas (404/410) e marca o último envio aceito. */
async function registrarResultados(db: Db, resultados: Array<{ aparelho: Aparelho; r: Resultado }>) {
  const vencidas = [...new Set(resultados.filter((x) => x.r.vencida).map((x) => x.aparelho.id))];
  const entregues = [...new Set(resultados.filter((x) => x.r.ok).map((x) => x.aparelho.id))];
  if (vencidas.length) {
    const { error } = await db.from("push_subscriptions").delete().in("id", vencidas);
    if (error) console.error("lembretes-agenda: não apagou inscrições vencidas", error.message);
  }
  if (entregues.length) {
    const { error } = await db.from("push_subscriptions").update({ last_success_at: new Date().toISOString() }).in("id", entregues);
    if (error) console.error("lembretes-agenda: não atualizou last_success_at", error.message);
  }
  return { vencidas: vencidas.length, entregues: entregues.length };
}

// ---------------------------------------------------------------------------------------------------------------
// O que cada usuário tem na agenda

const nomeDoCliente = (c: unknown) => { const x = c as { name: string; trade_name: string | null } | null; return x ? x.trade_name?.trim() || x.name : null; };

/** Prazos do escritório (RTs e serviços), como na Agenda da tela. */
async function dadosDoEscritorio(db: Db, tenantId: string): Promise<{ rts: RtAgenda[]; servicos: ServicoAgenda[] }> {
  const [{ data: rts, error: e1 }, { data: servicos, error: e2 }] = await Promise.all([
    db.from("technical_responsibilities").select("id, company_name, document_type, document_number, end_date, status, created_at, crq_start_communicated_at, crq_end_communicated_at").eq("tenant_id", tenantId),
    db.from("services").select("id, title, status, recurring, due_date, valid_until, clients(name, trade_name), service_types(is_rt), service_stages(id, name, status, due_date)")
      .eq("tenant_id", tenantId).in("status", ["active", "proposal"]),
  ]);
  if (e1 || e2) throw e1 ?? e2;
  return {
    rts: (rts ?? []) as RtAgenda[],
    // O serviço da RT segue a RT (vigência); a proposta de RT ainda não tem RT e entra pela validade
    servicos: (servicos ?? []).filter((s) => !(s.service_types as { is_rt?: boolean } | null)?.is_rt || s.status === "proposal")
      .map((s) => ({ id: s.id, title: s.title, status: s.status, recurring: s.recurring, due_date: s.due_date, valid_until: s.valid_until, client_name: nomeDoCliente(s.clients), stages: s.service_stages ?? [] })),
  };
}

/** Honorários a receber e compromissos agendados do usuário, no intervalo em que algum aviso pode cair. */
async function dadosDoUsuario(db: Db, userId: string, tenantId: string, agora: Date) {
  const de = new Date(agora.getTime() - DIA_MS).toISOString();
  const ate = new Date(agora.getTime() + 30 * DIA_MS).toISOString();
  const [{ data: honorarios, error: e1 }, { data: linhas, error: e2 }] = await Promise.all([
    db.from("financial_entries").select("id, payer_name, description, amount_cents, due_date, paid_on").eq("user_id", userId).eq("kind", "receita").is("paid_on", null)
      .gte("due_date", diaDeBrasilia(de)).lte("due_date", diaDeBrasilia(ate)),
    db.from("appointments").select("id, title, kind, notes, location, starts_at, ends_at, all_day, reminders, status, clients(name, trade_name)")
      .eq("user_id", userId).eq("tenant_id", tenantId).eq("status", "scheduled").gte("starts_at", de).lte("starts_at", ate),
  ]);
  if (e1 || e2) throw e1 ?? e2;
  const compromissos: CompromissoAgenda[] = (linhas ?? []).map((c) => ({ ...c, client_name: nomeDoCliente(c.clients) }));
  return { honorarios: (honorarios ?? []) as HonorarioAgenda[], compromissos };
}

// ---------------------------------------------------------------------------------------------------------------
// Rodada do agendamento

interface ResumoDaRodada {
  usuarios: number;
  vencidos: number;
  enviados: number;
  aparelhos: number;
  removidos: number;
  falhas: number;
}

async function rodar(db: Db, config: Config, agora: Date): Promise<ResumoDaRodada> {
  const resumo: ResumoDaRodada = { usuarios: 0, vencidos: 0, enviados: 0, aparelhos: 0, removidos: 0, falhas: 0 };
  // Registros antigos de "já avisado" saem (o aviso só vale por alguns minutos)
  await db.from("reminders_sent").delete().lt("sent_at", new Date(agora.getTime() - GUARDA_DOS_REGISTROS_DIAS * DIA_MS).toISOString());

  const { data: inscricoes, error } = await db.from("push_subscriptions").select("id, user_id, tenant_id, endpoint, p256dh, auth");
  if (error) throw error;
  if (!inscricoes?.length) return resumo;

  const usuarios = [...new Set(inscricoes.map((i) => i.user_id as string))];
  const escritorios = [...new Set(inscricoes.map((i) => i.tenant_id as string))];
  const [{ data: perfis }, { data: tenants }, { data: preferencias }] = await Promise.all([
    db.from("profiles").select("id, tenant_id, role, active, deleted_at, tax_regime").in("id", usuarios),
    db.from("tenants").select("id, archived_at, subscription_status").in("id", escritorios),
    db.from("push_preferences").select("user_id, deadline_offsets").in("user_id", usuarios),
  ]);
  const escritorioOk = new Set((tenants ?? []).filter((t) => !t.archived_at && t.subscription_status !== "paused").map((t) => t.id as string));
  const elegiveis = (perfis ?? []).filter((p) => ehQuimico(p.role as string) && p.active && !p.deleted_at && escritorioOk.has(p.tenant_id as string));
  const antecedenciasDe = new Map((preferencias ?? []).map((p) => [p.user_id as string, antecedenciasValidas(p.deadline_offsets, { vazioVale: true })]));

  const { data: jaAvisados } = await db.from("reminders_sent").select("user_id, event_key, fire_at").in("user_id", usuarios)
    .gte("fire_at", new Date(agora.getTime() - (JANELA_DO_AVISO_MIN + 5) * 60_000).toISOString());
  const enviadosDe = (id: string) => new Set((jaAvisados ?? []).filter((r) => r.user_id === id).map((r) => `${r.event_key}|${new Date(r.fire_at as string).toISOString()}`));

  const doEscritorio = new Map<string, Promise<{ rts: RtAgenda[]; servicos: ServicoAgenda[] }>>();
  resumo.usuarios = elegiveis.length;

  for (const perfil of elegiveis) {
    const userId = perfil.id as string;
    const tenantId = perfil.tenant_id as string;
    try {
      if (!doEscritorio.has(tenantId)) doEscritorio.set(tenantId, dadosDoEscritorio(db, tenantId));
      const [{ rts, servicos }, { honorarios, compromissos }] = await Promise.all([doEscritorio.get(tenantId)!, dadosDoUsuario(db, userId, tenantId, agora)]);
      const itens = [
        ...itensDosCompromissos(compromissos),
        ...itensDosPrazos({ rts, servicos, honorarios, carneLeao: perfil.tax_regime === "pf", hoje: agora, antecedencias: antecedenciasDe.get(userId) ?? antecedenciasValidas(null) }),
      ];
      const devidos = semRepetidos(lembretesVencidos(lembretesDosItens(itens), agora), enviadosDe(userId));
      if (!devidos.length) continue;

      // Reserva antes de enviar: duas rodadas ao mesmo tempo não avisam o mesmo item duas vezes
      const { data: reservados, error: erroReserva } = await db.from("reminders_sent")
        .upsert(devidos.map((l) => ({ tenant_id: tenantId, user_id: userId, event_key: l.chave, fire_at: l.disparo })), { onConflict: "user_id,event_key,fire_at", ignoreDuplicates: true })
        .select("event_key, fire_at");
      if (erroReserva) throw erroReserva;
      const meus = new Set((reservados ?? []).map((r) => `${r.event_key}|${new Date(r.fire_at as string).toISOString()}`));
      const aEnviar = devidos.filter((l) => meus.has(chaveDoAviso(l)));
      if (!aEnviar.length) continue;
      resumo.vencidos += aEnviar.length;

      const aparelhos = inscricoes.filter((i) => i.user_id === userId) as Aparelho[];
      for (const mensagem of mensagensDaRodada(aEnviar)) {
        const resultados = await emLotes(aparelhos, SIMULTANEOS, async (aparelho) => ({ aparelho, r: await enviarUm(aparelho, mensagem.payload, config) }));
        const { vencidas, entregues } = await registrarResultados(db, resultados);
        resumo.removidos += vencidas;
        resumo.aparelhos += entregues;
        if (entregues > 0) {
          resumo.enviados += mensagem.lembretes.length;
          await anotarAparelhos(db, userId, mensagem.lembretes, entregues);
        } else if (resultados.some((x) => !x.r.vencida)) {
          // Nenhum aparelho aceitou e o motivo não é inscrição vencida (rede, serviço fora do ar): solta a reserva
          // para a próxima rodada tentar de novo enquanto o aviso ainda vale
          resumo.falhas += 1;
          await liberar(db, userId, mensagem.lembretes);
        }
      }
    } catch (erro) {
      resumo.falhas += 1;
      console.error("lembretes-agenda: usuário", userId, erro);
    }
  }
  return resumo;
}

async function anotarAparelhos(db: Db, userId: string, lembretes: Lembrete[], aparelhos: number) {
  for (const l of lembretes) await db.from("reminders_sent").update({ devices: aparelhos }).eq("user_id", userId).eq("event_key", l.chave).eq("fire_at", l.disparo);
}

async function liberar(db: Db, userId: string, lembretes: Lembrete[]) {
  for (const l of lembretes) await db.from("reminders_sent").delete().eq("user_id", userId).eq("event_key", l.chave).eq("fire_at", l.disparo);
}

// ---------------------------------------------------------------------------------------------------------------

/** Continua depois da resposta (EdgeRuntime.waitUntil); fora do Supabase, espera terminar. */
async function emSegundoPlano(tarefa: () => Promise<unknown>) {
  const p = tarefa().catch((erro) => console.error("lembretes-agenda", erro));
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  if (runtime) runtime.waitUntil(p);
  else await p;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return resposta(405, { erro: "método não permitido" });
  const db = admin();
  const corpo = await req.json().catch(() => ({})) as { acao?: string; endpoint?: string; sincrono?: boolean; agora?: string };

  const segredoDaReserva = req.headers.get("x-rtquimico-reserva");
  if (segredoDaReserva) {
    const { data: confere, error } = await db.rpc("lembretes_confere_reserva", { segredo: segredoDaReserva });
    if (error) console.error("lembretes-agenda: conferência do segredo", error);
    if (!confere) return resposta(401, { erro: "não autorizado" });
    const config = await carregarConfig(db);
    if (!config) return resposta(503, { erro: "chaves VAPID não configuradas" });
    const agora = corpo.agora ? new Date(corpo.agora) : new Date();
    if (Number.isNaN(agora.getTime())) return resposta(400, { erro: "horário inválido" });
    if (corpo.sincrono) return resposta(200, await rodar(db, config, agora));
    await emSegundoPlano(async () => console.log("lembretes da agenda", JSON.stringify(await rodar(db, config, agora))));
    return resposta(202, { ok: true });
  }

  // Químico logado: aviso de teste no aparelho dele
  const quem = await quemChama(req);
  if (!quem) return resposta(401, { erro: "não autenticado" });
  if (!ehQuimico(quem.papel)) return resposta(403, { erro: "disponível só para químicos" });
  if (corpo.acao !== "teste" || typeof corpo.endpoint !== "string") return resposta(400, { erro: "ação desconhecida" });

  const config = await carregarConfig(db);
  if (!config) return resposta(503, { erro: "As notificações ainda não foram configuradas neste ambiente." });
  const { data: aparelho } = await db.from("push_subscriptions").select("id, user_id, tenant_id, endpoint, p256dh, auth").eq("user_id", quem.user.id).eq("endpoint", corpo.endpoint).maybeSingle();
  if (!aparelho) return resposta(404, { erro: "Este aparelho não está inscrito. Ative as notificações de novo." });
  const r = await enviarUm(aparelho as Aparelho, PAYLOAD_DE_TESTE, config, 600);
  await registrarResultados(db, [{ aparelho: aparelho as Aparelho, r }]);
  if (r.vencida) return resposta(410, { erro: "O navegador cancelou a inscrição deste aparelho. Ative as notificações de novo." });
  if (!r.ok) return resposta(502, { erro: "O serviço de avisos do navegador não aceitou o envio agora. Tente de novo." });
  return resposta(200, { enviado: true });
});
