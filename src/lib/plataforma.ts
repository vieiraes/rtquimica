// Tela Plataforma (gestão do produto): situação de cada cliente, filtros e busca. Sem React nem Supabase.
import { ROTULO_SITUACAO, type Situacao } from "../../supabase/functions/_shared/plataforma";
import type { Papel } from "./papeis";
import { situacao, type Assinatura, type StatusAssinatura } from "./assinatura";

export interface Escritorio {
  id: string;
  name: string;
  plan: string;
  subscription_status?: string;
  trial_ends_at?: string | null;
  paid_until?: string | null;
  billing_email?: string | null;
  paused_at?: string | null;
  archived_at?: string | null;
  created_at?: string;
  /** Limites próprios, só no plano Personalizado (custom); null = sem limite */
  limit_rts_per_chemist?: number | null;
  limit_ai_calls_month?: number | null;
  limit_chemists?: number | null;
  /** Cobrança combinada direto com a gestão: a Kiwify não altera o escritório */
  manual_billing?: boolean | null;
}

const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

const comoAssinatura = (e: Escritorio): Assinatura => ({
  status: (e.subscription_status ?? "trial") as StatusAssinatura,
  trialEndsAt: e.trial_ends_at ?? null,
  paidUntil: e.paid_until ?? null,
});

/** "Teste grátis até 10/12/2026", "Ativa até …", "Vencida em …", "Teste terminou em …", "Pausada", "Arquivado".
 * Usa a mesma regra do bloqueio (situacao): o que a gestão vê bate com o que o químico consegue usar. */
export function rotuloSituacao(e: Escritorio, agora = Date.now()) {
  if (e.archived_at) return "Arquivado";
  const status = (e.subscription_status ?? "trial") as Situacao;
  const rotulo = ROTULO_SITUACAO[status] ?? status;
  if (status === "paused" || status === "canceled") return rotulo;
  if (!situacao(comoAssinatura(e), agora).liberado) {
    if (status === "trial") return e.trial_ends_at ? `Teste terminou em ${data(e.trial_ends_at)}` : "Teste encerrado";
    return e.paid_until ? `Vencida em ${data(e.paid_until)}` : "Pagamento pendente";
  }
  const ate = status === "trial" ? e.trial_ends_at : e.paid_until;
  return `${rotulo}${ate ? ` até ${data(ate)}` : ""}`;
}

/** Cor do selo: verde (em dia), âmbar (teste ou pendente), vermelho (sem acesso: vencida, pausada, cancelada, arquivado). */
export function tomSituacao(e: Escritorio, agora = Date.now()): "ativa" | "pendente" | "vencida" {
  if (e.archived_at) return "vencida";
  if (!situacao(comoAssinatura(e), agora).liberado) return "vencida";
  const status = e.subscription_status ?? "trial";
  if (status === "active") return "ativa";
  return "pendente";
}

export type FiltroCliente = "ativos" | "pausados" | "arquivados" | "todos";
export const FILTROS_CLIENTE: Array<[FiltroCliente, string]> = [
  ["ativos", "Em uso"],
  ["pausados", "Pausados"],
  ["arquivados", "Arquivados"],
  ["todos", "Todos"],
];

export function passaFiltroCliente(e: Escritorio, filtro: FiltroCliente) {
  if (filtro === "todos") return true;
  if (filtro === "arquivados") return Boolean(e.archived_at);
  if (e.archived_at) return false;
  const pausado = e.subscription_status === "paused";
  return filtro === "pausados" ? pausado : !pausado;
}

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Busca sem acento e sem diferença de maiúsculas em qualquer um dos textos. */
export const combina = (termo: string, ...textos: Array<string | null | undefined>) => {
  const t = normalizar(termo.trim());
  return !t || textos.some((x) => x && normalizar(x).includes(t));
};

export type FiltroConta = "todos" | "quimicos" | "gestao" | "excluidos";
export const FILTROS_CONTA: Array<[FiltroConta, string]> = [
  ["todos", "Todos"],
  ["quimicos", "Químicos"],
  ["gestao", "Gestão"],
  ["excluidos", "Excluídos"],
];

export function passaFiltroConta(papel: Papel | null, excluido: boolean, filtro: FiltroConta) {
  if (filtro === "excluidos") return excluido;
  if (excluido) return false;
  if (filtro === "quimicos") return papel === "tenant_admin" || papel === "tenant_member";
  if (filtro === "gestao") return papel === "superadmin";
  return true;
}

/** AAAA-MM-DD para o campo de data a partir do ISO do banco (no fuso de quem usa). */
export const paraCampoData = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("sv-SE") : "");
