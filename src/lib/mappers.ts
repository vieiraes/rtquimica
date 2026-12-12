import type { Alert, Cliente, Compromisso, DocumentoCliente, Etapa, MensagemIa, ModeloEtapas, Projeto, RT, StatusEtapa, StatusProjeto, TechnicalAction, TipoServico } from "../types";
import { formatDate, formatDateTime } from "./format";

export const statusToUi = {
  active: "Ativa",
  pending: "Pendente",
  expired: "Vencida",
  canceled: "Cancelada",
} as const;

export const categoryToDb: Record<string, string> = {
  "Visita técnica": "visita",
  Coleta: "coleta",
  "Análise": "analise",
  Laudo: "laudo",
  "Orientação": "orientacao",
  Outro: "outro",
};

export const categoryToUi: Record<string, string> = {
  visita: "Visita técnica",
  coleta: "Coleta",
  analise: "Análise",
  laudo: "Laudo",
  orientacao: "Orientação",
  outro: "Outro",
};

export function alertLevel(type: string): Alert["level"] {
  if (type === "vencimento_7" || type === "rt_vencida") return "danger";
  if (type === "vencimento_30" || type === "comunicacao_pendente") return "warning";
  if (type === "renovacao") return "success";
  return "info";
}

export function mapRt(row: Record<string, unknown>): RT {
  return {
    id: row.id as string,
    empresa: row.company_name as string,
    cnpj: row.company_cnpj as string,
    documento: row.document_type as RT["documento"],
    numero: (row.document_number as string | null) ?? "Sem número",
    inicio: formatDate(row.start_date as string),
    vigencia: formatDate(row.end_date as string),
    status: statusToUi[row.status as keyof typeof statusToUi] ?? "Pendente",
    regional: row.crq_region as string,
    responsavelId: (row.user_id as string | null) ?? null,
    clienteId: (row.client_id as string | null) ?? null,
    honorarioMensal: (row.monthly_fee_cents as number | null) ?? null,
    servicoId: (row.service_id as string | null) ?? null,
    progresso: null,
    razaoSocial: (row.company_legal_name as string | null) ?? null,
    cidade: (row.company_city as string | null) ?? null,
    uf: (row.company_state as string | null) ?? null,
    inicioIso: row.start_date as string,
    vigenciaIso: row.end_date as string,
    numeroDocumento: (row.document_number as string | null) ?? null,
    observacoes: (row.notes as string | null) ?? null,
    criadoEm: row.created_at as string,
    crqInicioEm: (row.crq_start_communicated_at as string | null) ?? null,
    crqInicioProtocolo: (row.crq_start_protocol as string | null) ?? null,
    crqFimEm: (row.crq_end_communicated_at as string | null) ?? null,
    crqFimProtocolo: (row.crq_end_protocol as string | null) ?? null,
  };
}

export function mapAlert(row: Record<string, unknown>): Alert {
  return {
    id: row.id as string,
    level: alertLevel(row.type as string),
    title: row.title as string,
    text: row.message as string,
    time: formatDateTime(row.created_at as string),
    read: Boolean(row.is_read),
  };
}

export function mapAction(row: Record<string, unknown>): TechnicalAction {
  const rt = row.technical_responsibilities as { company_name?: string } | null;
  const cliente = row.clients as { name?: string; trade_name?: string | null } | null;
  return {
    id: row.id as string,
    rtId: (row.rt_id as string | null) ?? null,
    clienteId: (row.client_id as string | null) ?? null,
    projetoId: (row.service_id as string | null) ?? null,
    category: categoryToUi[row.category as string] ?? "Outro",
    company: rt?.company_name ?? (cliente ? cliente.trade_name?.trim() || cliente.name : undefined) ?? "Empresa não encontrada",
    description: row.description as string,
    date: formatDateTime(row.action_date as string),
    evidence: Array.isArray(row.attachments) ? row.attachments.length : 0,
    dataIso: row.action_date as string,
    registradoEm: (row.created_at as string | undefined) ?? undefined,
    corrigeId: (row.corrects_id as string | null | undefined) ?? null,
    anexos: Array.isArray(row.attachments)
      ? (row.attachments as Array<{ path?: unknown; name?: unknown }>).filter((a) => typeof a?.path === "string").map((a) => ({ path: a.path as string, name: typeof a.name === "string" ? a.name : (a.path as string).split("/").pop()! }))
      : [],
  };
}

export function mapCliente(row: Record<string, unknown>): Cliente {
  return {
    id: row.id as string,
    tipoDocumento: (row.document_kind as Cliente["tipoDocumento"]) ?? "cnpj",
    documento: (row.document as string | null) ?? null,
    nome: row.name as string,
    nomeFantasia: (row.trade_name as string | null) ?? null,
    cnae: (row.cnae as string | null) ?? null,
    atividade: (row.cnae_description as string | null) ?? null,
    cidade: (row.city as string | null) ?? null,
    uf: (row.state as string | null) ?? null,
    contatoNome: (row.contact_name as string | null) ?? null,
    contatoCelular: (row.contact_phone as string | null) ?? null,
    contatoEmail: (row.contact_email as string | null) ?? null,
    observacoes: (row.notes as string | null) ?? null,
    segmento: (row.segment as string | null) ?? null,
    prospeccao: row.prospect === true,
    necessidade: (row.need as string | null) ?? null,
    ativo: row.active !== false,
    logo: (row.logo_url as string | null) ?? null,
    criadoEm: row.created_at as string,
  };
}

export function mapServico(row: Record<string, unknown>): TipoServico {
  return {
    id: row.id as string,
    nome: row.name as string,
    descricao: (row.description as string | null) ?? null,
    ativo: row.active !== false,
    ordem: (row.sort_order as number | null) ?? 100,
    daPlataforma: row.tenant_id == null,
    recorrente: row.recurring === true,
    ehRt: row.is_rt === true,
  };
}

export function mapModelo(row: Record<string, unknown>): ModeloEtapas {
  return {
    id: row.id as string,
    servicoId: row.service_type_id as string,
    etapas: Array.isArray(row.stages) ? (row.stages as unknown[]).filter((e): e is string => typeof e === "string") : [],
    daPlataforma: row.tenant_id == null,
  };
}

export function mapEtapa(row: Record<string, unknown>): Etapa {
  return {
    id: row.id as string,
    projetoId: row.service_id as string,
    posicao: (row.position as number | null) ?? 0,
    nome: row.name as string,
    status: (row.status as StatusEtapa) ?? "todo",
    prazo: (row.due_date as string | null) ?? null,
    motivoTrava: (row.blocked_reason as string | null) ?? null,
    travadaEm: (row.blocked_at as string | null) ?? null,
    concluidaEm: (row.done_at as string | null) ?? null,
    observacoes: (row.notes as string | null) ?? null,
  };
}

export function mapProjeto(row: Record<string, unknown>): Projeto {
  const etapas = Array.isArray(row.service_stages) ? (row.service_stages as Record<string, unknown>[]).map(mapEtapa) : [];
  return {
    id: row.id as string,
    clienteId: row.client_id as string,
    servicoId: row.service_type_id as string,
    responsavelId: (row.user_id as string | null) ?? null,
    titulo: row.title as string,
    recorrente: row.recurring === true,
    status: (row.status as StatusProjeto) ?? "active",
    valor: (row.price_cents as number | null) ?? null,
    cobranca: (row.billing_note as string | null) ?? null,
    inicio: row.start_date as string,
    prazo: (row.due_date as string | null) ?? null,
    concluidoEm: (row.done_at as string | null) ?? null,
    canceladoEm: (row.canceled_at as string | null) ?? null,
    observacoes: (row.notes as string | null) ?? null,
    escopo: (row.scope as string | null) ?? null,
    condicoes: (row.conditions as string | null) ?? null,
    validade: (row.valid_until as string | null) ?? null,
    propostaEm: (row.proposed_at as string | null) ?? null,
    aceitaEm: (row.accepted_at as string | null) ?? null,
    recusadaEm: (row.declined_at as string | null) ?? null,
    motivoRecusa: (row.decline_reason as string | null) ?? null,
    criadoEm: row.created_at as string,
    etapas: etapas.sort((a, b) => a.posicao - b.posicao),
  };
}

export function mapDocumento(row: Record<string, unknown>): DocumentoCliente {
  return {
    id: row.id as string,
    clienteId: row.client_id as string,
    projetoId: (row.service_id as string | null) ?? null,
    rtId: (row.rt_id as string | null) ?? null,
    nome: row.name as string,
    caminho: ((row.storage_path as string | null) ?? (row.file_url as string)) || "",
    tamanho: (row.size_bytes as number | null) ?? null,
    enviadoEm: row.uploaded_at as string,
  };
}

export function mapMensagem(row: Record<string, unknown>): MensagemIa {
  return { id: row.id as string, papel: row.role === "assistant" ? "assistant" : "user", texto: row.content as string, em: row.created_at as string };
}

export function mapCompromisso(row: Record<string, unknown>): Compromisso {
  return {
    id: row.id as string,
    responsavelId: row.user_id as string,
    clienteId: (row.client_id as string | null) ?? null,
    projetoId: (row.service_id as string | null) ?? null,
    titulo: row.title as string,
    tipo: (row.kind as Compromisso["tipo"]) ?? "other",
    observacoes: (row.notes as string | null) ?? null,
    local: (row.location as string | null) ?? null,
    inicio: row.starts_at as string,
    fim: row.ends_at as string,
    diaInteiro: Boolean(row.all_day),
    lembretes: Array.isArray(row.reminders) ? (row.reminders as number[]) : [],
    status: (row.status as Compromisso["status"]) ?? "scheduled",
    acaoId: (row.action_id as string | null) ?? null,
    googleEventId: (row.google_event_id as string | null) ?? null,
    origem: row.origin === "google" ? "google" : "rtquimico",
  };
}
