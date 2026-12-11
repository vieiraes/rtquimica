// Funil de prospecção (Clientes → Funil, docs/UIUX.md §2.1): em que coluna cada cartão está, quanto vale cada coluna
// e o que acontece ao soltar um cartão em outra. Funções puras: a tela usa e o Vitest testa (mesmo padrão de transicaoCrq).
import type { Cliente, Projeto } from "../types";

export type ColunaFunil = "prospect" | "proposta" | "ganho" | "perdido";

export const COLUNAS_FUNIL: ColunaFunil[] = ["prospect", "proposta", "ganho", "perdido"];

export const ROTULO_COLUNA_FUNIL: Record<ColunaFunil, string> = {
  prospect: "Prospect",
  proposta: "Proposta enviada",
  ganho: "Ganho",
  perdido: "Perdido",
};

/** Dias que Ganho e Perdido guardam no quadro */
export const DIAS_NO_QUADRO = 30;

/** O que a tela faz depois de uma transição válida */
export type AcaoFunil =
  | "nova-proposta" // Prospect → Proposta enviada: abre "Nova proposta" com o cliente escolhido
  | "novo-servico" // Prospect → Ganho: abre "Novo serviço" já contratado para o cliente
  | "aceitar" // Proposta → Ganho: "Cliente aceitou"
  | "aceitar-rt" // Proposta de RT → Ganho: abre o formulário "RT da proposta aceita"
  | "recusar" // Proposta → Perdido: "Cliente recusou", com o motivo
  | "reabrir"; // Perdido → Proposta: "Reabrir proposta"

export type ResultadoFunil = { ok: true; acao: AcaoFunil } | { ok: false; motivo: string };

/** `propostaDeRt`: o cartão é uma proposta de responsabilidade técnica (o aceite passa pelo formulário da RT, RN-027). */
export function transicaoFunil(de: ColunaFunil, para: ColunaFunil, ctx: { propostaDeRt?: boolean } = {}): ResultadoFunil {
  if (de === para) return { ok: false, motivo: "O cartão já está nesta coluna." };
  if (de === "ganho") return { ok: false, motivo: "Este serviço já foi contratado: não volta a ser proposta." };
  if (de === "prospect") {
    if (para === "proposta") return { ok: true, acao: "nova-proposta" };
    if (para === "ganho") return { ok: true, acao: "novo-servico" };
    return { ok: false, motivo: "Quem ainda não recebeu proposta não tem o que recusar. Para tirar da lista, use o menu ⋮ (Desativar cliente)." };
  }
  if (de === "proposta") {
    if (para === "ganho") return { ok: true, acao: ctx.propostaDeRt ? "aceitar-rt" : "aceitar" };
    if (para === "perdido") return { ok: true, acao: "recusar" };
    return { ok: false, motivo: "Proposta enviada não volta a ser prospect. Para tirá-la, use o menu ⋮ (Excluir proposta)." };
  }
  // de === "perdido"
  if (para === "proposta") return { ok: true, acao: "reabrir" };
  if (para === "ganho") return { ok: false, motivo: "Reabra a proposta antes de marcar que o cliente aceitou." };
  return { ok: false, motivo: "Proposta recusada só volta para Proposta enviada (Reabrir proposta)." };
}

/** Um cartão do funil: o prospect (sem proposta) ou uma proposta, aceita ou recusada. */
export interface CartaoFunil {
  chave: string;
  coluna: ColunaFunil;
  cliente: Cliente;
  /** null no Prospect */
  projeto: Projeto | null;
  /** Proposta de um cliente que já contratou (venda adicional): leva a marca "Cliente" */
  jaCliente: boolean;
}

const MS_DIA = 86_400_000;
const recente = (iso: string | null, agora: number) => iso != null && agora - Date.parse(iso) <= DIAS_NO_QUADRO * MS_DIA;

/**
 * Monta os cartões do funil. Cliente desativado fica de fora.
 * - Prospect: empresa em prospecção sem proposta aguardando (quem só tem recusada continua aqui)
 * - Proposta enviada: serviço `proposal` (de prospect ou de cliente ativo)
 * - Ganho: proposta aceita nos últimos 30 dias
 * - Perdido: proposta recusada nos últimos 30 dias
 */
export function montarFunil(clientes: Cliente[], projetos: Projeto[], agora = Date.now()): CartaoFunil[] {
  const ativos = new Map(clientes.filter((c) => c.ativo).map((c) => [c.id, c]));
  const cartoes: CartaoFunil[] = [];
  const comProposta = new Set<string>();
  for (const p of projetos) {
    const cliente = ativos.get(p.clienteId);
    if (!cliente) continue;
    const base = { cliente, projeto: p, jaCliente: !cliente.prospeccao, chave: `s-${p.id}` };
    if (p.status === "proposal") { comProposta.add(cliente.id); cartoes.push({ ...base, coluna: "proposta" }); }
    else if (p.status === "declined") { if (recente(p.recusadaEm, agora)) cartoes.push({ ...base, coluna: "perdido" }); }
    else if (recente(p.aceitaEm, agora)) cartoes.push({ ...base, coluna: "ganho" });
  }
  for (const c of ativos.values()) {
    if (c.prospeccao && !comProposta.has(c.id)) cartoes.push({ chave: `c-${c.id}`, coluna: "prospect", cliente: c, projeto: null, jaCliente: false });
  }
  return cartoes.sort(ordemDoFunil);
}

const MAX = "9999-12-31";

/** Prospect: cadastro mais recente primeiro. Proposta enviada: validade mais próxima (sem validade por último). Ganho e Perdido: data mais recente. */
function ordemDoFunil(a: CartaoFunil, b: CartaoFunil): number {
  if (a.coluna !== b.coluna) return COLUNAS_FUNIL.indexOf(a.coluna) - COLUNAS_FUNIL.indexOf(b.coluna);
  switch (a.coluna) {
    case "prospect": return b.cliente.criadoEm.localeCompare(a.cliente.criadoEm);
    case "proposta": return (a.projeto?.validade ?? MAX).localeCompare(b.projeto?.validade ?? MAX);
    case "ganho": return (b.projeto?.aceitaEm ?? "").localeCompare(a.projeto?.aceitaEm ?? "");
    case "perdido": return (b.projeto?.recusadaEm ?? "").localeCompare(a.projeto?.recusadaEm ?? "");
  }
}

export interface TotalFunil {
  /** Soma dos valores mensais (recorrentes), em centavos */
  mensal: number;
  /** Soma dos valores de uma vez (não recorrentes), em centavos */
  pontual: number;
  /** Quantos cartões têm valor mensal / pontual */
  nMensal: number;
  nPontual: number;
}

/** Soma do valor da coluna; o recorrente soma à parte, porque mensal e pontual não se misturam. */
export function totalFunil(cartoes: CartaoFunil[]): TotalFunil {
  const t: TotalFunil = { mensal: 0, pontual: 0, nMensal: 0, nPontual: 0 };
  for (const c of cartoes) {
    if (!c.projeto || !c.projeto.valor) continue; // sem valor combinado não entra na soma
    if (c.projeto.recorrente) { t.mensal += c.projeto.valor ?? 0; t.nMensal++; }
    else { t.pontual += c.projeto.valor ?? 0; t.nPontual++; }
  }
  return t;
}
