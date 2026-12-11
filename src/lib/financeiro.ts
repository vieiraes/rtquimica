// Regras de tela do Financeiro (docs/UIUX.md §3.3), sem React: status de cobrança, extrato por dia, filtros e a
// mensagem de cobrança pelo WhatsApp. O que é da tela (componentes) fica em src/components/financeiro.tsx.
import { linkWhatsapp, saudacao } from "../../supabase/functions/_shared/celular";

export interface Lancamento {
  id: string;
  kind: "receita" | "despesa";
  rtId: string | null;
  /** Cliente e serviço do honorário (a RT também é um serviço; aqui ela vem por rtId) */
  clienteId?: string | null;
  projetoId?: string | null;
  payerType: "pf" | "pj" | null;
  payerName: string | null;
  payerDocument: string | null;
  category: string | null;
  deductible: boolean;
  description: string;
  valor: number;
  retido: number;
  vencimento: string; // AAAA-MM-DD
  pagoEm: string | null;
  comprovante: string | null;
}

// Livro-caixa: só despesa necessária à atividade e paga no ano. Locomoção não entra (salvo representante comercial).
export const CATEGORIAS: Record<string, { rotulo: string; dedutivel: boolean }> = {
  anuidade_crq: { rotulo: "Anuidade do CRQ", dedutivel: true },
  curso: { rotulo: "Cursos e congressos", dedutivel: true },
  material: { rotulo: "Material de consumo", dedutivel: true },
  escritorio: { rotulo: "Aluguel e contas do escritório", dedutivel: true },
  contador: { rotulo: "Contador", dedutivel: true },
  deslocamento: { rotulo: "Deslocamento e combustível", dedutivel: false },
  outros: { rotulo: "Outros", dedutivel: false },
};

export const reais = (valor: number): string => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dataBr = (iso: string): string => iso.split("-").reverse().join("/");
export const hojeIso = (): string => new Date().toLocaleDateString("sv-SE");

/** O mínimo que estas funções precisam de um lançamento (o tipo completo é o `Lancamento` da tela). */
export interface Cobravel {
  valor: number;
  vencimento: string; // AAAA-MM-DD
  pagoEm: string | null;
}

export type StatusCobranca = "receber" | "hoje" | "atraso" | "recebido";

export const ROTULO_COBRANCA: Record<StatusCobranca, string> = { receber: "A receber", hoje: "Vence hoje", atraso: "Em atraso", recebido: "Recebido" };
/** Modificador do badge `.status` (docs/UIUX.md §4.1) */
export const CLASSE_COBRANCA: Record<StatusCobranca, string> = { receber: "st-ativo", hoje: "st-alerta", atraso: "st-atraso", recebido: "st-ok" };

/** "Em aberto" deixou de existir: sem recebimento, o vencimento decide entre A receber, Vence hoje e Em atraso. */
export function statusCobranca(l: Pick<Cobravel, "vencimento" | "pagoEm">, hoje: string): StatusCobranca {
  if (l.pagoEm) return "recebido";
  if (l.vencimento < hoje) return "atraso";
  return l.vencimento === hoje ? "hoje" : "receber";
}

/** Dias corridos de `de` até `ate` (AAAA-MM-DD); negativo quando `ate` é anterior. */
export function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = de.split("-").map(Number);
  const [a2, m2, d2] = ate.split("-").map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

/** "há 12 dias" / "há 1 dia" para o que venceu antes de hoje; null quando não está em atraso. */
export function textoAtraso(vencimento: string, hoje: string): string | null {
  const dias = diasEntre(vencimento, hoje);
  if (dias <= 0) return null;
  return dias === 1 ? "há 1 dia" : `há ${dias} dias`;
}

/** Data que posiciona o lançamento no extrato: a do recebimento (ou pagamento) se houve, senão o vencimento. */
export const dataReferencia = (l: Pick<Cobravel, "vencimento" | "pagoEm">): string => l.pagoEm ?? l.vencimento;

export const doMes = (iso: string, mes: string): boolean => iso.startsWith(mes);

/** "2026-12-11" → "sex., 11 de dezembro" (e com o ano quando não é o ano de `hoje`). */
export function rotuloDoDia(iso: string, hoje: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  const data = new Date(a, m - 1, d);
  const semana = data.toLocaleDateString("pt-BR", { weekday: "short" });
  const mes = data.toLocaleDateString("pt-BR", { month: "long" });
  const ano = iso.slice(0, 4) === hoje.slice(0, 4) ? "" : ` de ${a}`;
  return `${semana}, ${d} de ${mes}${ano}`;
}

export interface GrupoDia<T> {
  dia: string;
  itens: T[];
  subtotal: number;
}

/** Agrupa por dia (mais recente primeiro; dentro do dia, a ordem em que vieram) com o subtotal de cada dia. */
export function agruparPorDia<T>(itens: T[], dia: (t: T) => string, valor: (t: T) => number): Array<GrupoDia<T>> {
  const mapa = new Map<string, GrupoDia<T>>();
  for (const item of itens) {
    const d = dia(item);
    const grupo = mapa.get(d) ?? { dia: d, itens: [], subtotal: 0 };
    grupo.itens.push(item);
    grupo.subtotal += valor(item);
    mapa.set(d, grupo);
  }
  return [...mapa.values()].sort((a, b) => (a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0));
}

/** Corta a lista em `limite` linhas sem perder o subtotal do dia que ficou pela metade. */
export function limitarGrupos<T>(grupos: Array<GrupoDia<T>>, limite: number): Array<GrupoDia<T>> {
  const saida: Array<GrupoDia<T>> = [];
  let restante = limite;
  for (const g of grupos) {
    if (restante <= 0) break;
    saida.push(g.itens.length <= restante ? g : { ...g, itens: g.itens.slice(0, restante) });
    restante -= g.itens.length;
  }
  return saida;
}

export type FiltroHonorario = "todos" | "receber" | "atraso" | "recebidos";
export type OrigemHonorario = "recorrente" | "pontual" | "avulsa";
export const ROTULO_ORIGEM: Record<OrigemHonorario, string> = { recorrente: "Recorrente", pontual: "Não recorrente", avulsa: "Avulso" };

/** Minúsculas e sem acento, para a busca. */
export const normalizar = (t: string): string => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function bateBusca(busca: string, ...campos: Array<string | null | undefined>): boolean {
  const termo = normalizar(busca);
  return !termo || campos.some((c) => c && normalizar(c).includes(termo));
}

export interface ContagemHonorarios {
  todos: number;
  receber: number;
  atraso: number;
  recebidos: number;
}

/**
 * Honorários que o período mostra. "Em atraso" ignora o mês (tudo que está vencido e não foi recebido);
 * os demais olham a data de referência: recebimento se recebido, senão vencimento.
 */
export function honorariosDoFiltro<T extends Cobravel>(todos: T[], filtro: FiltroHonorario, mes: string, hoje: string): T[] {
  if (filtro === "atraso") return todos.filter((l) => statusCobranca(l, hoje) === "atraso");
  const doPeriodo = todos.filter((l) => doMes(dataReferencia(l), mes));
  if (filtro === "receber") return doPeriodo.filter((l) => { const s = statusCobranca(l, hoje); return s === "receber" || s === "hoje"; });
  if (filtro === "recebidos") return doPeriodo.filter((l) => l.pagoEm);
  return doPeriodo;
}

export function contarHonorarios<T extends Cobravel>(todos: T[], mes: string, hoje: string): ContagemHonorarios {
  return {
    todos: honorariosDoFiltro(todos, "todos", mes, hoje).length,
    receber: honorariosDoFiltro(todos, "receber", mes, hoje).length,
    atraso: honorariosDoFiltro(todos, "atraso", mes, hoje).length,
    recebidos: honorariosDoFiltro(todos, "recebidos", mes, hoje).length,
  };
}

export const somaValores = (ls: Array<{ valor: number }>): number => ls.reduce((t, l) => t + l.valor, 0);

const reaisTexto = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBrTexto = (iso: string) => iso.split("-").reverse().join("/");

/** Link do WhatsApp com a cobrança já escrita; a pessoa confere e clica em enviar. */
export function linkCobranca(p: { celular: string; nome: string; descricao: string; valor: number; vencimento: string; hoje: string }): string {
  const atrasado = p.vencimento < p.hoje;
  const prazo = atrasado ? `venceu em ${dataBrTexto(p.vencimento)}` : p.vencimento === p.hoje ? "vence hoje" : `vence em ${dataBrTexto(p.vencimento)}`;
  const texto = `${saudacao(p.nome)} Passando para lembrar do pagamento de ${reaisTexto(p.valor)} (${p.descricao}), que ${prazo}. Se já pagou, é só me avisar. Obrigado!`;
  return linkWhatsapp(p.celular, texto);
}

export type FiltroDespesa = "todas" | "dedutiveis" | "nao" | "sem";

export interface DespesaFiltravel {
  valor: number;
  deductible: boolean;
  comprovante: string | null;
  category: string | null;
}

/** Dedutível sem anexo: é o que invalida a dedução no livro-caixa. */
export const semComprovante = (l: Pick<DespesaFiltravel, "deductible" | "comprovante">): boolean => l.deductible && !l.comprovante;

export function despesasDoFiltro<T extends DespesaFiltravel>(todas: T[], filtro: FiltroDespesa, categoria: string): T[] {
  return todas.filter((l) => {
    if (categoria && (l.category ?? "outros") !== categoria) return false;
    if (filtro === "dedutiveis") return l.deductible;
    if (filtro === "nao") return !l.deductible;
    if (filtro === "sem") return semComprovante(l);
    return true;
  });
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/**
 * RTQ-25: aviso ao mexer num lançamento já recebido (ou pago) num mês anterior ao atual. Sem trava de mês fechado: o
 * financeiro é pessoal; o aviso só lembra que o carnê-leão e o resumo do IR daquele mês mudam. Regime PJ não tem
 * carnê-leão. null quando não há o que avisar.
 */
export function avisoMesAnterior(l: Pick<Lancamento, "kind" | "pagoEm">, regime: "pf" | "pj" | null, hoje: string): string | null {
  if (!l.pagoEm || l.pagoEm.slice(0, 7) >= hoje.slice(0, 7)) return null;
  const mes = `${MESES[Number(l.pagoEm.slice(5, 7)) - 1]} de ${l.pagoEm.slice(0, 4)}`;
  const ano = l.pagoEm.slice(0, 4);
  const carne = regime !== "pj";
  if (l.kind === "receita") {
    return `Recebido em ${mes}: mudar o valor, o IR retido ou a data do recebimento muda ${carne ? `o carnê-leão de ${mes} e ` : ""}o resumo do imposto de renda de ${ano}.${carne ? " Se você já pagou o carnê-leão desse mês, confira com o seu contador." : ""}`;
  }
  return `Paga em ${mes}: mudar o valor, a data ou se é dedutível muda o livro-caixa${carne ? ` e o carnê-leão de ${mes}` : ""} e o resumo do imposto de renda de ${ano}.${carne ? " Se você já pagou o carnê-leão desse mês, confira com o seu contador." : ""}`;
}
