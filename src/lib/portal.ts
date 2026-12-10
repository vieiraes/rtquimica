// Regras puras do portal do químico (docs/PLANO_PORTAL_DO_QUIMICO.md §4.3): % do projeto, travado, atrasado,
// próxima etapa, renda fixa × variável e a contagem da regra do CRQ. Sem Supabase: a tela usa e o Vitest testa.
import type { Cliente, Etapa, Projeto, RT, StatusEtapa } from "../types";

export const ROTULO_ETAPA: Record<StatusEtapa, string> = { todo: "A fazer", doing: "Em andamento", blocked: "Travada", done: "Concluída" };

/** Situação que a tela mostra: "travado" e "atrasado" saem das etapas e do prazo, não são gravados. */
export type SituacaoProjeto = "andamento" | "travado" | "atrasado" | "concluido" | "cancelado";

export const ROTULO_SITUACAO: Record<SituacaoProjeto, string> = {
  andamento: "Em andamento",
  travado: "Travado",
  atrasado: "Atrasado",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

/** Data de hoje no formato AAAA-MM-DD, no fuso do navegador. */
export const hojeIso = (agora = new Date()) => agora.toLocaleDateString("sv-SE");

/** PQ-R3: etapas concluídas ÷ total, arredondado; sem etapas = 0%. */
export function progresso(etapas: Pick<Etapa, "status">[]): number {
  if (!etapas.length) return 0;
  return Math.round((etapas.filter((e) => e.status === "done").length / etapas.length) * 100);
}

/** PQ-R4: a primeira etapa travada (é onde o projeto parou). */
export const etapaTravada = (p: Pick<Projeto, "etapas">) => ordenar(p.etapas).find((e) => e.status === "blocked") ?? null;

/** Onde o projeto está: a primeira etapa que não foi concluída. */
export const etapaAtual = (p: Pick<Projeto, "etapas">) => ordenar(p.etapas).find((e) => e.status !== "done") ?? null;

export const ordenar = (etapas: Etapa[]) => [...etapas].sort((a, b) => a.posicao - b.posicao);

export function situacao(p: Projeto, hoje = hojeIso()): SituacaoProjeto {
  if (p.status === "canceled") return "cancelado";
  if (p.status === "done") return "concluido";
  if (etapaTravada(p)) return "travado";
  if (p.prazo && p.prazo < hoje) return "atrasado";
  return "andamento";
}

/** Dias inteiros entre duas datas (AAAA-MM-DD ou ISO); positivo quando `ate` é depois de `de`. */
export function diasEntre(de: string, ate: string): number {
  const d = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((d(ate) - d(de)) / 86_400_000);
}

/** Etapas ainda abertas com prazo até `dias` dias a partir de hoje (inclui as vencidas), mais urgentes primeiro. */
export function etapasComPrazo(projetos: Projeto[], dias = 7, hoje = hojeIso()) {
  return projetos
    .filter((p) => p.status === "active")
    .flatMap((p) => p.etapas.filter((e) => e.status !== "done" && e.prazo && diasEntre(hoje, e.prazo) <= dias).map((e) => ({ projeto: p, etapa: e, dias: diasEntre(hoje, e.prazo!) })))
    .sort((a, b) => a.dias - b.dias);
}

/** Pode concluir o projeto? Só com todas as etapas concluídas (o banco confere de novo). */
export const podeConcluir = (p: Pick<Projeto, "etapas">) => p.etapas.every((e) => e.status === "done");

export const rtEmVigor = (rt: Pick<RT, "status">) => rt.status === "Ativa" || rt.status === "Pendente";

/**
 * Regra do CRQ: quantas empresas (clientes distintos) têm RT em vigor do químico. Duas RTs da mesma empresa contam
 * uma vez. RT sem cliente (modo demonstração antigo) conta pela empresa digitada.
 */
export function empresasComRt(rts: RT[], responsavelId?: string | null): number {
  const minhas = rts.filter((rt) => rtEmVigor(rt) && (!responsavelId || !rt.responsavelId || rt.responsavelId === responsavelId));
  return new Set(minhas.map((rt) => rt.clienteId ?? `empresa:${rt.empresa.trim().toLowerCase()}`)).size;
}

export interface ResumoRenda {
  /** Soma dos honorários mensais das RTs ativas */
  fixaMensal: number;
  /** RTs ativas sem honorário informado */
  rtsSemHonorario: number;
  /** Valor combinado dos projetos em andamento */
  variavelEmAndamento: number;
  /** Projetos em andamento (inclui travados e atrasados) */
  projetosAtivos: number;
  travados: number;
  atrasados: number;
}

export function resumoRenda(rts: RT[], projetos: Projeto[], hoje = hojeIso()): ResumoRenda {
  const ativas = rts.filter((rt) => rt.status === "Ativa");
  const ativos = projetos.filter((p) => p.status === "active");
  return {
    fixaMensal: ativas.reduce((s, rt) => s + (rt.honorarioMensal ?? 0), 0),
    rtsSemHonorario: ativas.filter((rt) => rt.honorarioMensal == null).length,
    variavelEmAndamento: ativos.reduce((s, p) => s + (p.valor ?? 0), 0),
    projetosAtivos: ativos.length,
    travados: ativos.filter((p) => situacao(p, hoje) === "travado").length,
    atrasados: ativos.filter((p) => situacao(p, hoje) === "atrasado").length,
  };
}

/** Nome que aparece nas listas: o fantasia quando há, senão o nome/razão social. */
export const nomeCliente = (c: Pick<Cliente, "nome" | "nomeFantasia"> | null | undefined) => c ? (c.nomeFantasia?.trim() || c.nome) : "Cliente removido";

/** Documento como se lê: CNPJ 00.000.000/0000-00 (também o alfanumérico), CPF 000.000.000-00. */
export function formatarDocumento(doc: string | null | undefined): string {
  if (!doc) return "";
  const d = doc.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  if (d.length === 14) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  if (d.length === 11) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  return d;
}

/** Só letras e dígitos, em maiúsculas (o mesmo que public.normalize_document no banco). */
export const normalizarDocumento = (doc: string) => doc.replace(/[^0-9A-Za-z]/g, "").toUpperCase() || null;

/** Lista de etapas digitada uma por linha: tira linhas vazias, espaços e repetidas seguidas. */
export function etapasDoTexto(texto: string): string[] {
  const linhas = texto.split("\n").map((l) => l.replace(/^\s*(\d+[.)-]|[-*•])\s*/, "").trim()).filter(Boolean);
  return linhas.filter((l, i) => l !== linhas[i - 1]).slice(0, 40);
}
