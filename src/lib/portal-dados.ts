// Dados do portal do químico: clientes, catálogo de serviços, modelos de etapas e os serviços de cada cliente.
// Carrega uma vez (App) e serve Clientes, Serviços e o Painel. Serviço mensal e com etapas vivem na mesma tabela
// (projects); o que muda é o modo do tipo de serviço. A RT fica à parte (technical_responsibilities). Sem Supabase (modo demonstração e testes), trabalha
// em memória com o cenário de src/data/portal-demo.ts. Quem protege os dados é o RLS; aqui só a tela.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { mapCliente, mapCompromisso, mapDocumento, mapMensagem, mapModelo, mapProjeto, mapServico } from "./mappers";
import { normalizarDocumento } from "./portal";
import { atualizarAgendaEmSegundoPlano } from "./agenda";
import { clientesDemo, compromissosDemo, modelosDemo, projetosDemo, servicosDemo } from "../data/portal-demo";
import type { Cliente, ClientePayload, Compromisso, CompromissoPayload, DocumentoCliente, Etapa, MensagemIa, ModeloEtapas, Projeto, ProjetoPayload, StatusProjeto, TipoServico } from "../types";

const SELECT_PROJETO = "*, service_stages(*)";
/** A Agenda mostra compromissos que terminaram até 90 dias atrás (decisão do owner, 11/12/2026); os futuros, todos. */
const DIAS_DE_COMPROMISSOS_PASSADOS = 90;
const PAGINA_DE_COMPROMISSOS = 1000;

/** Mensagem de erro do banco (raise exception do gatilho) ou uma genérica. */
function falha(error: { message?: string; code?: string } | null, padrao: string): never {
  const msg = error?.message ?? "";
  if (error?.code === "23505") throw new Error("Já existe um cliente com esse documento no escritório.");
  if (error?.code === "23503") throw new Error("Não dá para excluir: há registros ligados a ele.");
  if (msg && !/violates|syntax|permission|JWT|fetch/i.test(msg)) throw new Error(msg);
  throw new Error(padrao);
}

const nomeDeArquivo = (nome: string) => nome.normalize("NFD").replace(/[^\w.-]+/g, "_").slice(-120);

const clienteParaBanco = (c: ClientePayload) => ({
  document_kind: c.tipoDocumento,
  document: c.tipoDocumento === "none" ? null : normalizarDocumento(c.documento ?? ""),
  name: c.nome.trim(),
  trade_name: c.nomeFantasia?.trim() || null,
  cnae: c.cnae?.trim() || null,
  cnae_description: c.atividade?.trim() || null,
  city: c.cidade?.trim() || null,
  state: c.uf?.trim().toUpperCase() || null,
  contact_name: c.contatoNome?.trim() || null,
  contact_phone: c.contatoCelular?.replace(/\D/g, "") || null,
  contact_email: c.contatoEmail?.trim() || null,
  notes: c.observacoes?.trim() || null,
  segment: c.segmento?.trim() || null,
  prospect: c.prospeccao,
  need: c.necessidade?.trim() || null,
});

export interface Portal {
  carregando: boolean;
  clientes: Cliente[];
  servicos: TipoServico[];
  modelos: ModeloEtapas[];
  projetos: Projeto[];
  recarregar: () => Promise<void>;
  salvarCliente: (dados: ClientePayload, id?: string) => Promise<Cliente>;
  ativarCliente: (id: string, ativo: boolean) => Promise<void>;
  /** Empresa em prospecção passa a cliente (sem proposta aceita) */
  virarCliente: (id: string) => Promise<void>;
  excluirCliente: (id: string) => Promise<void>;
  criarServico: (nome: string, recorrente: boolean) => Promise<TipoServico>;
  salvarModelo: (servicoId: string, etapas: string[]) => Promise<void>;
  criarProjeto: (dados: ProjetoPayload) => Promise<Projeto>;
  editarProjeto: (id: string, dados: Omit<ProjetoPayload, "etapas" | "salvarModelo">) => Promise<void>;
  /** `motivo`: só vale ao recusar uma proposta (opcional) */
  mudarStatusProjeto: (id: string, status: StatusProjeto, motivo?: string | null) => Promise<void>;
  excluirProjeto: (id: string) => Promise<void>;
  adicionarEtapa: (projetoId: string, nome: string, prazo?: string | null) => Promise<void>;
  editarEtapa: (etapa: Etapa, mudancas: Partial<Pick<Etapa, "nome" | "status" | "prazo" | "motivoTrava" | "observacoes">>) => Promise<void>;
  removerEtapa: (etapa: Etapa) => Promise<void>;
  moverEtapa: (etapa: Etapa, direcao: -1 | 1) => Promise<void>;
  /** Compromissos da Agenda (de todo o escritório; só o dono e o titular alteram) */
  compromissos: Compromisso[];
  salvarCompromisso: (dados: CompromissoPayload, id?: string) => Promise<Compromisso>;
  /** Mudar data (arrastar), status (feito, cancelado) ou ligar o registro do diário */
  mudarCompromisso: (id: string, mudancas: Partial<Pick<Compromisso, "inicio" | "fim" | "diaInteiro" | "status" | "acaoId">>) => Promise<void>;
}

export function usePortal(ativo: boolean, tenantId: string | null | undefined, userId: string | null | undefined): Portal {
  const demo = !supabase;
  const [carregando, setCarregando] = useState(false);
  const [clientes, setClientes] = useState<Cliente[]>(demo ? clientesDemo : []);
  const [servicos, setServicos] = useState<TipoServico[]>(demo ? servicosDemo : []);
  const [modelos, setModelos] = useState<ModeloEtapas[]>(demo ? modelosDemo : []);
  const [projetos, setProjetos] = useState<Projeto[]>(demo ? projetosDemo : []);
  const [compromissos, setCompromissos] = useState<Compromisso[]>(demo ? compromissosDemo : []);

  /**
   * Compromissos da Agenda: os que terminam a partir de 90 dias atrás (os mais antigos não aparecem) e todos os
   * futuros, em páginas de 1000 (o limite do PostgREST cortaria justamente os mais novos).
   */
  const lerCompromissos = useCallback(async () => {
    const desde = new Date(Date.now() - DIAS_DE_COMPROMISSOS_PASSADOS * 86_400_000).toISOString();
    const linhas: Array<Record<string, unknown>> = [];
    for (let de = 0; ; de += PAGINA_DE_COMPROMISSOS) {
      const { data, error } = await supabase!.from("appointments").select("*").neq("status", "canceled").gte("ends_at", desde)
        .order("starts_at").order("id").range(de, de + PAGINA_DE_COMPROMISSOS - 1);
      if (error) return { data: null, error };
      linhas.push(...(data ?? []));
      if ((data?.length ?? 0) < PAGINA_DE_COMPROMISSOS) return { data: linhas, error: null };
    }
  }, []);

  const recarregar = useCallback(async () => {
    if (!supabase || !ativo || !tenantId) return;
    setCarregando(true);
    try {
      const [c, s, m, p, a] = await Promise.all([
        supabase.from("clients").select("*").order("name"),
        supabase.from("service_types").select("*").order("sort_order").order("name"),
        supabase.from("service_stage_templates").select("*"),
        supabase.from("services").select(SELECT_PROJETO).order("created_at", { ascending: false }),
        lerCompromissos(),
      ]);
      if (c.error) throw c.error;
      if (p.error) throw p.error;
      setClientes((c.data ?? []).map(mapCliente));
      setServicos((s.data ?? []).map(mapServico));
      setModelos((m.data ?? []).map(mapModelo));
      setProjetos((p.data ?? []).map(mapProjeto));
      if (!a.error) setCompromissos((a.data ?? []).map(mapCompromisso));
    } finally {
      setCarregando(false);
    }
  }, [ativo, tenantId, lerCompromissos]);

  useEffect(() => { void recarregar().catch((e) => console.error(e)); }, [recarregar]);

  const trocarProjeto = (p: Projeto) => setProjetos((atual) => atual.some((x) => x.id === p.id) ? atual.map((x) => (x.id === p.id ? p : x)) : [p, ...atual]);

  const lerProjeto = async (id: string) => {
    const { data, error } = await supabase!.from("services").select(SELECT_PROJETO).eq("id", id).single();
    if (error) falha(error, "Não consegui atualizar o serviço.");
    trocarProjeto(mapProjeto(data));
  };

  const salvarCliente: Portal["salvarCliente"] = async (dados, id) => {
    if (!supabase) {
      const doc = dados.tipoDocumento === "none" ? null : normalizarDocumento(dados.documento ?? "");
      if (doc && clientes.some((c) => c.documento === doc && c.id !== id)) throw new Error("Já existe um cliente com esse documento no escritório.");
      const anterior = clientes.find((c) => c.id === id);
      const novo: Cliente = { ...dados, documento: doc, id: id ?? `c${Date.now()}`, ativo: anterior?.ativo ?? true, logo: anterior?.logo ?? null, criadoEm: anterior?.criadoEm ?? new Date().toISOString() };
      setClientes((atual) => id ? atual.map((c) => (c.id === id ? novo : c)) : [...atual, novo]);
      return novo;
    }
    const linha = clienteParaBanco(dados);
    const { data, error } = id
      ? await supabase.from("clients").update(linha).eq("id", id).select().single()
      : await supabase.from("clients").insert({ ...linha, tenant_id: tenantId }).select().single();
    if (error) falha(error, "Não consegui salvar o cliente.");
    const cliente = mapCliente(data);
    setClientes((atual) => id ? atual.map((c) => (c.id === id ? cliente : c)) : [...atual, cliente]);
    return cliente;
  };

  const ativarCliente: Portal["ativarCliente"] = async (id, valor) => {
    if (supabase) {
      const { error } = await supabase.from("clients").update({ active: valor }).eq("id", id);
      if (error) falha(error, "Não consegui mudar o cliente.");
    }
    setClientes((atual) => atual.map((c) => (c.id === id ? { ...c, ativo: valor } : c)));
  };

  const virarCliente: Portal["virarCliente"] = async (id) => {
    if (supabase) {
      const { error } = await supabase.from("clients").update({ prospect: false }).eq("id", id);
      if (error) falha(error, "Não consegui mudar a empresa para cliente.");
    }
    setClientes((atual) => atual.map((c) => (c.id === id ? { ...c, prospeccao: false } : c)));
  };

  const excluirCliente: Portal["excluirCliente"] = async (id) => {
    if (projetos.some((p) => p.clienteId === id)) throw new Error("Este cliente tem serviços. Exclua os serviços ou desative o cliente.");
    if (supabase) {
      const { error } = await supabase.from("clients").delete().eq("id", id);
      if (error) falha(error, "Não consegui excluir o cliente.");
    }
    setClientes((atual) => atual.filter((c) => c.id !== id));
  };

  const criarServico: Portal["criarServico"] = async (nome, recorrente) => {
    const limpo = nome.trim();
    if (limpo.length < 2) throw new Error("Escreva o nome do serviço.");
    if (servicos.some((s) => s.nome.toLowerCase() === limpo.toLowerCase())) throw new Error("Esse serviço já está no catálogo.");
    if (!supabase) {
      const s: TipoServico = { id: `s${Date.now()}`, nome: limpo, descricao: null, ativo: true, ordem: 500, daPlataforma: false, recorrente, ehRt: false };
      setServicos((atual) => [...atual, s]);
      return s;
    }
    const { data, error } = await supabase.from("service_types").insert({ tenant_id: tenantId, name: limpo, sort_order: 500, recurring: recorrente }).select().single();
    if (error) falha(error, "Não consegui criar o serviço.");
    const s = mapServico(data);
    setServicos((atual) => [...atual, s]);
    return s;
  };

  const salvarModelo: Portal["salvarModelo"] = async (servicoId, etapas) => {
    if (!etapas.length) return;
    const meu = modelos.find((m) => m.servicoId === servicoId && !m.daPlataforma);
    if (!supabase) {
      const novo: ModeloEtapas = { id: meu?.id ?? `m${Date.now()}`, servicoId, etapas, daPlataforma: false };
      setModelos((atual) => [...atual.filter((m) => m.id !== novo.id), novo]);
      return;
    }
    const { data, error } = meu
      ? await supabase.from("service_stage_templates").update({ stages: etapas }).eq("id", meu.id).select().single()
      : await supabase.from("service_stage_templates").insert({ tenant_id: tenantId, service_type_id: servicoId, stages: etapas }).select().single();
    if (error) falha(error, "Não consegui salvar o modelo de etapas.");
    const m = mapModelo(data);
    setModelos((atual) => [...atual.filter((x) => x.id !== m.id), m]);
  };

  const camposProjeto = (d: Omit<ProjetoPayload, "etapas" | "salvarModelo">) => ({
    client_id: d.clienteId, service_type_id: d.servicoId, title: d.titulo.trim(), price_cents: d.valor, recurring: d.recorrente,
    billing_note: d.cobranca?.trim() || null, start_date: d.inicio, due_date: d.prazo || null, notes: d.observacoes?.trim() || null,
    scope: d.escopo?.trim() || null, conditions: d.condicoes?.trim() || null, valid_until: d.validade || null,
  });

  const criarProjeto: Portal["criarProjeto"] = async (dados) => {
    const nomes = dados.etapas ?? [];
    if (!supabase) {
      const id = `p${Date.now()}`;
      const p: Projeto = {
        id, clienteId: dados.clienteId, servicoId: dados.servicoId, responsavelId: userId ?? null, titulo: dados.titulo.trim(), recorrente: dados.recorrente, status: dados.proposta ? "proposal" : "active",
        valor: dados.valor, cobranca: dados.cobranca, inicio: dados.inicio, prazo: dados.prazo, concluidoEm: null, canceladoEm: null,
        observacoes: dados.observacoes, escopo: dados.escopo ?? null, condicoes: dados.condicoes ?? null, validade: dados.validade ?? null,
        propostaEm: dados.proposta ? new Date().toISOString() : null, aceitaEm: null, recusadaEm: null, motivoRecusa: null, criadoEm: new Date().toISOString(),
        etapas: nomes.map((nome, i) => ({ id: `${id}-e${i + 1}`, projetoId: id, posicao: i + 1, nome, status: "todo", prazo: null, motivoTrava: null, travadaEm: null, concluidaEm: null, observacoes: null })),
      };
      trocarProjeto(p);
      if (!dados.proposta) setClientes((atual) => atual.map((c) => (c.id === dados.clienteId ? { ...c, prospeccao: false } : c)));
      if (dados.salvarModelo) await salvarModelo(dados.servicoId, nomes);
      return p;
    }
    const { data, error } = await supabase.from("services").insert({ ...camposProjeto(dados), status: dados.proposta ? "proposal" : "active", tenant_id: tenantId, user_id: userId }).select().single();
    if (error) falha(error, "Não consegui criar o serviço.");
    if (nomes.length) {
      const { error: erroEtapas } = await supabase.from("service_stages").insert(nomes.map((nome, i) => ({ tenant_id: tenantId, service_id: data.id, position: i + 1, name: nome })));
      if (erroEtapas) {
        await supabase.from("services").delete().eq("id", data.id);
        falha(erroEtapas, "Não consegui criar as etapas do serviço.");
      }
    }
    if (dados.salvarModelo) await salvarModelo(dados.servicoId, nomes).catch(() => undefined);
    const { data: completo } = await supabase.from("services").select(SELECT_PROJETO).eq("id", data.id).single();
    const p = mapProjeto(completo ?? data);
    trocarProjeto(p);
    if (p.prazo || p.validade) atualizarAgendaEmSegundoPlano();
    // Serviço ativo tira a empresa da prospecção (gatilho no banco)
    if (!dados.proposta) setClientes((atual) => atual.map((c) => (c.id === dados.clienteId ? { ...c, prospeccao: false } : c)));
    return p;
  };

  const editarProjeto: Portal["editarProjeto"] = async (id, dados) => {
    if (!supabase) {
      setProjetos((atual) => atual.map((p) => (p.id === id ? { ...p, ...dados, titulo: dados.titulo.trim() } : p)));
      return;
    }
    const { error } = await supabase.from("services").update(camposProjeto(dados)).eq("id", id);
    if (error) falha(error, "Não consegui salvar o serviço.");
    atualizarAgendaEmSegundoPlano(); // prazo, fim do contrato ou validade podem ter mudado
    await lerProjeto(id);
  };

  const mudarStatusProjeto: Portal["mudarStatusProjeto"] = async (id, status, motivo) => {
    const motivoRecusa = status === "declined" ? motivo?.trim().slice(0, 300) || null : null;
    if (!supabase) {
      const p = projetos.find((x) => x.id === id);
      if (p && p.status !== "proposal" && p.status !== "declined" && (status === "proposal" || status === "declined")) throw new Error("Este serviço já foi contratado: não volta a ser proposta.");
      if (status === "active" && p) setClientes((atual) => atual.map((c) => (c.id === p.clienteId ? { ...c, prospeccao: false } : c)));
      if (status === "done" && !p?.recorrente && p?.etapas.some((e) => e.status !== "done")) throw new Error("Conclua todas as etapas antes de concluir o serviço.");
      const agora = new Date().toISOString();
      const aceite = status === "active" && (p?.status === "proposal" || p?.status === "declined");
      setProjetos((atual) => atual.map((x) => (x.id === id ? {
        ...x, status, concluidoEm: status === "done" ? agora : null, canceladoEm: status === "canceled" ? agora : null,
        aceitaEm: aceite ? agora : x.aceitaEm, recusadaEm: status === "declined" ? agora : null, motivoRecusa,
      } : x)));
      return;
    }
    const { error } = await supabase.from("services").update({ status, decline_reason: motivoRecusa }).eq("id", id);
    if (error) falha(error, "Não consegui mudar o serviço.");
    atualizarAgendaEmSegundoPlano();
    await lerProjeto(id);
    // Proposta aceita: a empresa sai da prospecção (gatilho no banco)
    if (status === "active") {
      const p = projetos.find((x) => x.id === id);
      if (p) setClientes((atual) => atual.map((c) => (c.id === p.clienteId ? { ...c, prospeccao: false } : c)));
    }
  };

  const excluirProjeto: Portal["excluirProjeto"] = async (id) => {
    if (supabase) {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) falha(error, "Não consegui excluir o serviço.");
    }
    setProjetos((atual) => atual.filter((p) => p.id !== id));
  };

  const mexerEtapas = (projetoId: string, mudar: (etapas: Etapa[]) => Etapa[]) =>
    setProjetos((atual) => atual.map((p) => (p.id === projetoId ? { ...p, etapas: mudar(p.etapas).sort((a, b) => a.posicao - b.posicao) } : p)));

  const adicionarEtapa: Portal["adicionarEtapa"] = async (projetoId, nome, prazo = null) => {
    const limpo = nome.trim();
    if (!limpo) throw new Error("Escreva o nome da etapa.");
    const p = projetos.find((x) => x.id === projetoId);
    const posicao = Math.max(0, ...(p?.etapas ?? []).map((e) => e.posicao)) + 1;
    if (!supabase) {
      mexerEtapas(projetoId, (es) => [...es, { id: `${projetoId}-e${Date.now()}`, projetoId, posicao, nome: limpo, status: "todo", prazo, motivoTrava: null, travadaEm: null, concluidaEm: null, observacoes: null }]);
      return;
    }
    const { error } = await supabase.from("service_stages").insert({ tenant_id: tenantId, service_id: projetoId, position: posicao, name: limpo, due_date: prazo });
    if (error) falha(error, "Não consegui adicionar a etapa.");
    if (prazo) atualizarAgendaEmSegundoPlano();
    await lerProjeto(projetoId);
  };

  const editarEtapa: Portal["editarEtapa"] = async (etapa, m) => {
    if (m.status === "blocked" && !(m.motivoTrava ?? etapa.motivoTrava)?.trim()) throw new Error("Diga por que a etapa travou.");
    if (!supabase) {
      const agora = new Date().toISOString();
      mexerEtapas(etapa.projetoId, (es) => es.map((e) => {
        if (e.id !== etapa.id) return e;
        const status = m.status ?? e.status;
        return {
          ...e, ...m, status,
          motivoTrava: status === "blocked" ? (m.motivoTrava ?? e.motivoTrava) : null,
          travadaEm: status === "blocked" ? (e.status === "blocked" ? e.travadaEm : agora) : null,
          concluidaEm: status === "done" ? (e.status === "done" ? e.concluidaEm : agora) : null,
        };
      }));
      return;
    }
    const linha: Record<string, unknown> = {};
    if (m.nome !== undefined) linha.name = m.nome.trim();
    if (m.status !== undefined) linha.status = m.status;
    if (m.prazo !== undefined) linha.due_date = m.prazo || null;
    if (m.motivoTrava !== undefined) linha.blocked_reason = m.motivoTrava?.trim() || null;
    if (m.observacoes !== undefined) linha.notes = m.observacoes?.trim() || null;
    const { error } = await supabase.from("service_stages").update(linha).eq("id", etapa.id);
    if (error) falha(error, "Não consegui salvar a etapa.");
    if (m.prazo !== undefined || m.status !== undefined) atualizarAgendaEmSegundoPlano();
    await lerProjeto(etapa.projetoId);
  };

  const removerEtapa: Portal["removerEtapa"] = async (etapa) => {
    if (supabase) {
      const { error } = await supabase.from("service_stages").delete().eq("id", etapa.id);
      if (error) falha(error, "Não consegui remover a etapa.");
    }
    mexerEtapas(etapa.projetoId, (es) => es.filter((e) => e.id !== etapa.id));
  };

  const moverEtapa: Portal["moverEtapa"] = async (etapa, direcao) => {
    const p = projetos.find((x) => x.id === etapa.projetoId);
    const ordem = [...(p?.etapas ?? [])].sort((a, b) => a.posicao - b.posicao);
    const i = ordem.findIndex((e) => e.id === etapa.id);
    const vizinha = ordem[i + direcao];
    if (!vizinha) return;
    if (supabase) {
      const [a, b] = await Promise.all([
        supabase.from("service_stages").update({ position: vizinha.posicao }).eq("id", etapa.id),
        supabase.from("service_stages").update({ position: etapa.posicao }).eq("id", vizinha.id),
      ]);
      if (a.error || b.error) falha(a.error ?? b.error, "Não consegui mudar a ordem.");
    }
    mexerEtapas(etapa.projetoId, (es) => es.map((e) => (e.id === etapa.id ? { ...e, posicao: vizinha.posicao } : e.id === vizinha.id ? { ...e, posicao: etapa.posicao } : e)));
  };

  const compromissoParaBanco = (d: CompromissoPayload) => ({
    title: d.titulo.trim(), kind: d.tipo, client_id: d.clienteId || null, service_id: d.projetoId || null, notes: d.observacoes?.trim() || null,
    location: d.local?.trim() || null, starts_at: d.inicio, ends_at: d.fim, all_day: d.diaInteiro, reminders: d.lembretes,
  });
  const trocarCompromisso = (c: Compromisso) => setCompromissos((atual) => (atual.some((x) => x.id === c.id) ? atual.map((x) => (x.id === c.id ? c : x)) : [...atual, c])
    .filter((x) => x.status !== "canceled").sort((a, b) => a.inicio.localeCompare(b.inicio)));

  const salvarCompromisso: Portal["salvarCompromisso"] = async (dados, id) => {
    if (dados.titulo.trim().length < 2) throw new Error("Escreva o título do compromisso.");
    if (dados.fim < dados.inicio) throw new Error("O fim precisa ser depois do início.");
    if (!supabase) {
      const atual = compromissos.find((c) => c.id === id);
      const c: Compromisso = {
        id: id ?? `cp${Date.now()}`, responsavelId: atual?.responsavelId ?? userId ?? "demo", ...dados, titulo: dados.titulo.trim(),
        status: atual?.status ?? "scheduled", acaoId: atual?.acaoId ?? null, googleEventId: null, origem: "rtquimico",
      };
      trocarCompromisso(c);
      return c;
    }
    const linha = compromissoParaBanco(dados);
    const { data, error } = id
      ? await supabase.from("appointments").update(linha).eq("id", id).select().single()
      : await supabase.from("appointments").insert({ ...linha, tenant_id: tenantId, user_id: userId }).select().single();
    if (error) falha(error, "Não consegui salvar o compromisso.");
    const c = mapCompromisso(data);
    trocarCompromisso(c);
    atualizarAgendaEmSegundoPlano();
    return c;
  };

  const mudarCompromisso: Portal["mudarCompromisso"] = async (id, m) => {
    const atual = compromissos.find((c) => c.id === id);
    if (!supabase) {
      if (atual) trocarCompromisso({ ...atual, ...m });
      else if (m.status === "canceled") setCompromissos((lista) => lista.filter((c) => c.id !== id));
      return;
    }
    const linha: Record<string, unknown> = {};
    if (m.inicio !== undefined) linha.starts_at = m.inicio;
    if (m.fim !== undefined) linha.ends_at = m.fim;
    if (m.diaInteiro !== undefined) linha.all_day = m.diaInteiro;
    if (m.status !== undefined) linha.status = m.status;
    if (m.acaoId !== undefined) linha.action_id = m.acaoId;
    const { data, error } = await supabase.from("appointments").update(linha).eq("id", id).select().maybeSingle();
    if (error) falha(error, "Não consegui mudar o compromisso.");
    // Sem linha de volta: o RLS não deixou (o compromisso é de outra pessoa da equipe)
    if (!data) throw new Error("Só quem criou o compromisso ou o titular do escritório podem mudá-lo.");
    const c = mapCompromisso(data);
    if (c.status === "canceled") setCompromissos((lista) => lista.filter((x) => x.id !== id));
    else trocarCompromisso(c);
    atualizarAgendaEmSegundoPlano();
  };

  return {
    compromissos, salvarCompromisso, mudarCompromisso,
    carregando, clientes, servicos, modelos, projetos, recarregar, salvarCliente, ativarCliente, virarCliente, excluirCliente, criarServico, salvarModelo,
    criarProjeto, editarProjeto, mudarStatusProjeto, excluirProjeto, adicionarEtapa, editarEtapa, removerEtapa, moverEtapa,
  };
}

// Documentos do cliente: arquivo no bucket `documentos`, pasta do escritório (o RLS do Storage exige o tenant na pasta)
export async function listarDocumentos(clienteId: string): Promise<DocumentoCliente[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from("documents").select("*").eq("client_id", clienteId).order("uploaded_at", { ascending: false });
  if (error) falha(error, "Não consegui listar os documentos.");
  return (data ?? []).map(mapDocumento);
}

export async function enviarDocumento(p: { tenantId: string; userId: string | null; clienteId: string; projetoId?: string | null; arquivo: File }): Promise<DocumentoCliente> {
  if (!supabase) throw new Error("Os documentos funcionam com a conta conectada (no modo demonstração não há envio).");
  if (p.arquivo.size > 20 * 1024 * 1024) throw new Error(`${p.arquivo.name} passa de 20 MB.`);
  const caminho = `${p.tenantId}/clientes/${p.clienteId}/${crypto.randomUUID()}-${nomeDeArquivo(p.arquivo.name)}`;
  const { error: erroEnvio } = await supabase.storage.from("documentos").upload(caminho, p.arquivo);
  if (erroEnvio) throw new Error(`Não consegui enviar ${p.arquivo.name}.`);
  const { data, error } = await supabase.from("documents").insert({
    tenant_id: p.tenantId, client_id: p.clienteId, service_id: p.projetoId ?? null, name: p.arquivo.name,
    file_url: caminho, storage_path: caminho, uploaded_by: p.userId, size_bytes: p.arquivo.size,
  }).select().single();
  if (error) {
    await supabase.storage.from("documentos").remove([caminho]);
    falha(error, `Não consegui registrar ${p.arquivo.name}.`);
  }
  return mapDocumento(data);
}

export async function abrirDocumento(doc: DocumentoCliente) {
  if (!supabase) return;
  const { data, error } = await supabase.storage.from("documentos").createSignedUrl(doc.caminho, 120);
  if (error || !data) throw new Error("Não consegui abrir o documento.");
  window.open(data.signedUrl, "_blank", "noopener");
}

export async function removerDocumento(doc: DocumentoCliente) {
  if (!supabase) return;
  const { error } = await supabase.from("documents").delete().eq("id", doc.id);
  if (error) falha(error, "Não consegui remover o documento.");
  await supabase.storage.from("documentos").remove([doc.caminho]);
}

// Conversa com a IA (cada químico vê só a sua; quem grava é a função `ia`)
export async function lerConversa(clienteId: string | null): Promise<MensagemIa[]> {
  if (!supabase) return [];
  const consulta = supabase.from("ai_messages").select("*").order("created_at").limit(200);
  const { data, error } = clienteId ? await consulta.eq("client_id", clienteId) : await consulta.is("client_id", null);
  if (error) falha(error, "Não consegui abrir a conversa.");
  return (data ?? []).map(mapMensagem);
}

export async function limparConversa(clienteId: string | null) {
  if (!supabase) return;
  const consulta = supabase.from("ai_messages").delete();
  const { error } = clienteId ? await consulta.eq("client_id", clienteId) : await consulta.is("client_id", null);
  if (error) falha(error, "Não consegui apagar a conversa.");
}
