// Agenda (/diario): regras puras dos itens do calendário (prazos do sistema, compromissos e registros do diário), das
// visões e do período, mais as chamadas à Edge Function google-agenda. Sem Supabase nas regras: a tela usa e o Vitest testa.
// Datas em horário de Brasília (mesmas funções da sincronização com o Google, em supabase/functions/_shared/agenda-eventos.ts).
import { chamarFuncao } from "./funcoes";
import { supabase } from "./supabase";
import { etapaCrq } from "./comunicacao-crq";
import { nomeCliente, rtEmVigor } from "./portal";
import {
  comunicacaoCrqPendente, diaDeBrasilia, horaDeBrasilia, instanteDeBrasilia, ROTULO_COMPROMISSO, somarDias, ultimoDiaUtil,
} from "../../supabase/functions/_shared/agenda-eventos";
import { textoMudancaDePrazo } from "../../supabase/functions/_shared/agenda-leitura";
import type { Cliente, Compromisso, Projeto, RT, TechnicalAction, TipoCompromisso } from "../types";

export { diaDeBrasilia, horaDeBrasilia, instanteDeBrasilia, somarDias };

// ---------------------------------------------------------------------------------------------------------------
// Google Agenda (Edge Function google-agenda)

export async function chamarAgenda<T = unknown>(acao: "conectar" | "sincronizar" | "desconectar"): Promise<T> {
  return chamarFuncao<T>("google-agenda", { acao });
}

/** Resposta da sincronização nos dois sentidos (google-agenda, ação sincronizar). */
export interface ResultadoDaSincronizacao {
  conectado: boolean;
  /** Mudanças trazidas do Google para o RTQuímico (compromissos criados, mudados ou cancelados e prazos mudados) */
  mudancas?: number;
  /** Mexidas no Google que foram desfeitas (prazos que só mudam no RTQuímico) */
  desfeitas?: number;
}

/** Texto do aviso depois de trazer mudanças do Google; null quando nada mudou no RTQuímico. */
export function avisoDaSincronizacao(r: ResultadoDaSincronizacao | null | undefined): string | null {
  const n = r?.mudancas ?? 0;
  if (!r?.conectado || n <= 0) return null;
  return `Agenda atualizada com o Google: ${n} ${n === 1 ? "mudança" : "mudanças"}.`;
}

/**
 * Lê o que mudou no Google (e grava o que mudou no RTQuímico) antes de mostrar a Agenda. Sem conexão com o Google,
 * ou no modo demonstração, devolve null sem erro.
 */
export async function lerDoGoogle(): Promise<ResultadoDaSincronizacao | null> {
  if (!supabase) return null;
  try {
    // Sem ligação com o Google não chama a função (o navegador lê o status da própria ligação)
    const { data: ligacao } = await supabase.from("google_calendar_links").select("user_id").maybeSingle();
    if (!ligacao) return null;
    return await chamarAgenda<ResultadoDaSincronizacao>("sincronizar");
  } catch (erro) {
    console.warn("Google Agenda não lida", erro);
    return null;
  }
}

let pendente: number | undefined;
/**
 * Depois de mudar RT, honorário, prazo ou compromisso: atualiza a agenda do Google em segundo plano (sem conexão, a
 * função só responde que não está conectada). Várias mudanças seguidas viram uma sincronização só.
 */
export function atualizarAgendaEmSegundoPlano() {
  if (!supabase) return;
  window.clearTimeout(pendente);
  pendente = window.setTimeout(() => {
    chamarAgenda("sincronizar").catch((erro) => console.warn("Google Agenda não atualizada", erro));
  }, 1200);
}

// ---------------------------------------------------------------------------------------------------------------
// Visões e período

export type VisaoAgenda = "semana" | "mes" | "lista" | "diario" | "dia";
const VISOES_DO_CALENDARIO: VisaoAgenda[] = ["semana", "mes", "lista", "dia"];

/**
 * Visão da página "Diário e agenda": /diario é sempre o Diário técnico; em /agenda vale o ?visao= da URL e, sem ele,
 * Dia no celular e Semana no computador.
 */
export function visaoDaUrl(pathname: string, search: string, celular: boolean): VisaoAgenda {
  if (pathname.startsWith("/diario")) return "diario";
  const v = new URLSearchParams(search).get("visao") as VisaoAgenda | null;
  return v && VISOES_DO_CALENDARIO.includes(v) ? v : celular ? "dia" : "semana";
}

/**
 * Link de um lembrete push: /agenda?dia=2026-12-15&abrir=etapa-<id> leva ao dia do item e abre os detalhes dele
 * (supabase/functions/_shared/lembretes.ts, linkDoItem). Sem dia válido nem item, não há alvo.
 */
export function alvoDaUrl(search: string): { dia: string | null; abrir: string | null } | null {
  const p = new URLSearchParams(search);
  const dia = p.get("dia");
  const abrir = p.get("abrir");
  const diaValido = dia && /^\d{4}-\d{2}-\d{2}$/.test(dia) && !Number.isNaN(Date.parse(`${dia}T12:00:00Z`)) && new Date(`${dia}T12:00:00Z`).toISOString().startsWith(dia) ? dia : null;
  const itemValido = abrir && abrir.length <= 200 && /^[\w.:-]+$/.test(abrir) ? abrir : null;
  return diaValido || itemValido ? { dia: diaValido, abrir: itemValido } : null;
}

/** Endereço de cada visão: o Diário técnico em /diario, o calendário em /agenda (com ?visao= fora da visão padrão). */
export function urlDaVisao(visao: VisaoAgenda, celular: boolean): string {
  if (visao === "diario") return "/diario";
  const padrao = celular ? "dia" : "semana";
  return visao === padrao ? "/agenda" : `/agenda?visao=${visao}`;
}

/** Dias que a Lista mostra de uma vez (o que vem pela frente) */
export const DIAS_DA_LISTA = 30;

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const SEMANA_CURTA = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];

const partes = (dia: string) => ({ a: Number(dia.slice(0, 4)), m: Number(dia.slice(5, 7)), d: Number(dia.slice(8, 10)) });
const diaDaSemana = (dia: string) => new Date(`${dia}T12:00:00Z`).getUTCDay();

/** Domingo da semana do dia (a semana começa no domingo). */
export const inicioDaSemana = (dia: string) => somarDias(dia, -diaDaSemana(dia));

/** Primeiro e último dia mostrados em cada visão (a Lista: o dia escolhido e os 29 seguintes). */
export function intervaloDaVisao(visao: VisaoAgenda, dia: string): { de: string; ate: string } {
  if (visao === "semana") { const de = inicioDaSemana(dia); return { de, ate: somarDias(de, 6) }; }
  if (visao === "mes") {
    const { a, m } = partes(dia);
    const de = `${a}-${String(m).padStart(2, "0")}-01`;
    return { de, ate: somarDias(`${m === 12 ? a + 1 : a}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01`, -1) };
  }
  if (visao === "lista") return { de: dia, ate: somarDias(dia, DIAS_DA_LISTA - 1) };
  return { de: dia, ate: dia };
}

/** Anterior / próximo: uma semana, um mês, um dia ou um bloco da Lista. */
export function andarPeriodo(visao: VisaoAgenda, dia: string, n: number): string {
  if (visao === "semana") return somarDias(dia, 7 * n);
  if (visao === "lista") return somarDias(dia, DIAS_DA_LISTA * n);
  if (visao === "mes") {
    const { a, m } = partes(dia);
    const total = a * 12 + (m - 1) + n;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`;
  }
  return somarDias(dia, n);
}

/** "11 de dezembro" (+ " de 2026" quando pedido) */
const porExtenso = (dia: string, ano = false) => { const { a, m, d } = partes(dia); return `${d} de ${MESES[m - 1]}${ano ? ` de ${a}` : ""}`; };

/** Rótulo do período: "6 a 12 de dezembro de 2026", "dezembro de 2026", "sexta-feira, 11 de dezembro de 2026". */
export function rotuloDoPeriodo(visao: VisaoAgenda, dia: string): string {
  const { de, ate } = intervaloDaVisao(visao, dia);
  if (visao === "mes") { const { a, m } = partes(de); return `${MESES[m - 1]} de ${a}`; }
  if (visao === "dia" || visao === "diario") return `${SEMANA[diaDaSemana(dia)]}, ${porExtenso(dia, true)}`;
  const p = partes(de), q = partes(ate);
  if (p.a !== q.a) return `${porExtenso(de, true)} a ${porExtenso(ate, true)}`;
  if (p.m !== q.m) return `${porExtenso(de)} a ${porExtenso(ate, true)}`;
  return `${p.d} a ${q.d} de ${MESES[q.m - 1]} de ${q.a}`;
}

/** Cabeçalho de dia da Lista: "sex., 11 de dezembro" */
export const rotuloDoDia = (dia: string) => `${SEMANA_CURTA[diaDaSemana(dia)]}, ${porExtenso(dia)}`;

// ---------------------------------------------------------------------------------------------------------------
// Itens do calendário

export type TipoItemAgenda = "compromisso" | "etapa" | "prazo" | "contrato" | "crq" | "proposta" | "vigencia" | "honorario" | "carne-leao" | "registro";

/** Rótulo da legenda e classe de cor (src/styles/agenda.css) de cada tipo, na ordem da legenda. */
export const TIPOS_AGENDA: Array<{ tipo: TipoItemAgenda; rotulo: string }> = [
  { tipo: "compromisso", rotulo: "Compromisso" },
  { tipo: "etapa", rotulo: "Prazo de etapa" },
  { tipo: "prazo", rotulo: "Prazo do serviço" },
  { tipo: "contrato", rotulo: "Fim de contrato" },
  { tipo: "vigencia", rotulo: "Vigência da RT" },
  { tipo: "crq", rotulo: "Comunicação ao CRQ" },
  { tipo: "proposta", rotulo: "Validade de proposta" },
  { tipo: "honorario", rotulo: "Honorário a receber" },
  { tipo: "carne-leao", rotulo: "Carnê-leão" },
  { tipo: "registro", rotulo: "Registro do diário" },
];
export const ROTULO_TIPO_ITEM = Object.fromEntries(TIPOS_AGENDA.map((t) => [t.tipo, t.rotulo])) as Record<TipoItemAgenda, string>;

export interface ItemAgenda {
  /** Único no calendário: "<tipo>-<id>" */
  id: string;
  tipo: TipoItemAgenda;
  titulo: string;
  /** Cliente e contexto, em uma linha */
  detalhe: string;
  /** Dia inteiro: "AAAA-MM-DD". Com horário: "AAAA-MM-DDTHH:mm:ss" em horário de Brasília */
  inicio: string;
  /** Dia inteiro: último dia (inclusive). Com horário: o fim. */
  fim: string;
  diaInteiro: boolean;
  /** Arrastar muda a data: compromisso (dono ou titular), prazo de etapa e prazo do serviço não recorrente */
  arrastavel: boolean;
  /** Prazo que passou sem ser cumprido */
  vencido: boolean;
  /** Compromisso marcado como feito */
  feito: boolean;
  servicoId?: string | null;
  clienteId?: string | null;
  etapaId?: string;
  rtId?: string;
  compromissoId?: string;
  honorarioId?: string;
  acaoId?: string;
}

export interface HonorarioDaAgenda {
  id: string;
  pagador: string | null;
  descricao: string;
  valor: number;
  /** AAAA-MM-DD */
  vencimento: string;
  recebidoEm: string | null;
}

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ORDEM_TIPO = Object.fromEntries(TIPOS_AGENDA.map((t, i) => [t.tipo, i])) as Record<TipoItemAgenda, number>;

/**
 * Tudo o que a Agenda mostra, de todos os tipos. `projetos` sem o serviço da RT (use semRt): a RT entra pelos dados
 * dela (vigência e comunicação ao CRQ). Carnê-leão: um prazo por mês entre `de` e `ate`, só para quem recebe no CPF.
 * Compromisso cancelado não aparece. `podeMexer`: quem está logado pode alterar esse compromisso (dono ou titular).
 */
export function itensDaAgenda({
  rts = [], projetos = [], clientes = [], compromissos = [], acoes = [], honorarios = [], carneLeao = false, de, ate, hoje, podeMexer = () => true,
}: {
  rts?: RT[];
  projetos?: Projeto[];
  clientes?: Pick<Cliente, "id" | "nome" | "nomeFantasia">[];
  compromissos?: Compromisso[];
  acoes?: TechnicalAction[];
  honorarios?: HonorarioDaAgenda[];
  carneLeao?: boolean;
  de: string;
  ate: string;
  hoje: string;
  podeMexer?: (c: Compromisso) => boolean;
}): ItemAgenda[] {
  const cliente = (id: string | null | undefined) => (id ? nomeCliente(clientes.find((c) => c.id === id)) : "");
  const itens: ItemAgenda[] = [];
  const prazo = (base: Omit<ItemAgenda, "fim" | "diaInteiro" | "feito" | "vencido"> & { vencido?: boolean }): ItemAgenda =>
    ({ vencido: base.inicio < hoje, ...base, fim: base.inicio, diaInteiro: true, feito: false });

  for (const p of projetos) {
    const nome = cliente(p.clienteId);
    if (p.status === "active") {
      for (const e of p.etapas) {
        if (e.status === "done" || !e.prazo) continue;
        itens.push(prazo({ id: `etapa-${e.id}`, tipo: "etapa", titulo: e.nome, detalhe: [nome, p.titulo].filter(Boolean).join(" · "), inicio: e.prazo, arrastavel: true, servicoId: p.id, clienteId: p.clienteId, etapaId: e.id }));
      }
      if (p.prazo) {
        itens.push(p.recorrente
          ? prazo({ id: `contrato-${p.id}`, tipo: "contrato", titulo: `Fim do contrato: ${p.titulo}`, detalhe: nome, inicio: p.prazo, arrastavel: false, servicoId: p.id, clienteId: p.clienteId })
          : prazo({ id: `prazo-${p.id}`, tipo: "prazo", titulo: `Prazo: ${p.titulo}`, detalhe: nome, inicio: p.prazo, arrastavel: true, servicoId: p.id, clienteId: p.clienteId }));
      }
    }
    if (p.status === "proposal" && p.validade) {
      itens.push(prazo({ id: `proposta-${p.id}`, tipo: "proposta", titulo: `Validade da proposta: ${p.titulo}`, detalhe: nome, inicio: p.validade, arrastavel: false, servicoId: p.id, clienteId: p.clienteId }));
    }
  }

  for (const rt of rts) {
    const empresa = rt.clienteId ? cliente(rt.clienteId) : rt.empresa;
    if (rtEmVigor(rt) && rt.vigenciaIso) {
      itens.push(prazo({ id: `vigencia-${rt.id}`, tipo: "vigencia", titulo: `Fim da vigência: ${rt.documento} ${rt.empresa}`, detalhe: `${rt.documento} ${rt.numero}`, inicio: rt.vigenciaIso, arrastavel: false, servicoId: rt.servicoId ?? null, clienteId: rt.clienteId ?? null, rtId: String(rt.id) }));
    }
    const etapa = etapaCrq(rt);
    if (etapa !== "comunicar-inicio" && etapa !== "comunicar-encerramento") continue;
    const crq = comunicacaoCrqPendente({
      status: rt.status === "Cancelada" ? "canceled" : "active", created_at: rt.criadoEm ?? null, crq_start_communicated_at: rt.crqInicioEm ?? null, crq_end_communicated_at: rt.crqFimEm ?? null,
    }, hoje);
    if (!crq) continue;
    itens.push(prazo({
      id: `crq-${rt.id}`, tipo: "crq", titulo: `Comunicar ${crq.tipo === "inicio" ? "o início" : "o encerramento"} ao CRQ: ${empresa}`, detalhe: `${rt.documento} ${rt.numero} · ${rt.regional}`,
      inicio: crq.dia, vencido: crq.atrasada, arrastavel: false, servicoId: rt.servicoId ?? null, clienteId: rt.clienteId ?? null, rtId: String(rt.id),
    }));
  }

  for (const h of honorarios) {
    if (h.recebidoEm) continue;
    itens.push(prazo({ id: `honorario-${h.id}`, tipo: "honorario", titulo: `Receber: ${h.pagador ?? h.descricao} (${reais(h.valor)})`, detalhe: h.descricao, inicio: h.vencimento, arrastavel: false, honorarioId: h.id }));
  }

  if (carneLeao) {
    let mes = `${de.slice(0, 7)}-15`;
    while (mes.slice(0, 7) <= ate.slice(0, 7)) {
      const dia = ultimoDiaUtil(new Date(`${mes}T12:00:00Z`));
      itens.push(prazo({ id: `carne-leao-${mes.slice(0, 7)}`, tipo: "carne-leao", titulo: "Carnê-leão: lançar e pagar o DARF", detalhe: "Recebimentos de pessoas físicas do mês anterior", inicio: dia, vencido: false, arrastavel: false }));
      mes = `${andarPeriodo("mes", mes, 1).slice(0, 7)}-15`;
    }
  }

  for (const a of acoes) {
    if (!a.dataIso) continue;
    const dia = diaDeBrasilia(a.dataIso);
    itens.push({
      id: `registro-${a.id}`, tipo: "registro", titulo: `${a.corrigeId ? "Correção" : a.category}: ${a.company}`, detalhe: a.description.length > 120 ? `${a.description.slice(0, 117)}...` : a.description,
      inicio: dia, fim: dia, diaInteiro: true, arrastavel: false, vencido: false, feito: true, clienteId: a.clienteId ?? null, servicoId: a.projetoId ?? null, acaoId: String(a.id),
    });
  }

  for (const c of compromissos) {
    if (c.status === "canceled") continue;
    const tipo = ROTULO_COMPROMISSO[c.tipo] ?? "Compromisso";
    const base = {
      id: `compromisso-${c.id}`, tipo: "compromisso" as const, titulo: c.titulo, detalhe: [tipo, cliente(c.clienteId), c.local].filter(Boolean).join(" · "),
      arrastavel: c.status === "scheduled" && podeMexer(c), vencido: false, feito: c.status === "done", compromissoId: c.id, clienteId: c.clienteId, servicoId: c.projetoId,
    };
    itens.push(c.diaInteiro
      ? { ...base, inicio: diaDeBrasilia(c.inicio), fim: diaDeBrasilia(c.fim) < diaDeBrasilia(c.inicio) ? diaDeBrasilia(c.inicio) : diaDeBrasilia(c.fim), diaInteiro: true }
      : { ...base, inicio: horaDeBrasilia(c.inicio), fim: horaDeBrasilia(c.fim), diaInteiro: false });
  }

  return itens.sort((a, b) => a.inicio.slice(0, 10).localeCompare(b.inicio.slice(0, 10)) || Number(b.diaInteiro) - Number(a.diaInteiro) || a.inicio.localeCompare(b.inicio) || ORDEM_TIPO[a.tipo] - ORDEM_TIPO[b.tipo] || a.titulo.localeCompare(b.titulo, "pt-BR"));
}

/** Lista (o que vem pela frente): itens de `de` a `ate`, agrupados por dia, só os dias com algo. */
export function listaPorDia(itens: ItemAgenda[], de: string, ate: string): Array<{ dia: string; itens: ItemAgenda[] }> {
  const grupos = new Map<string, ItemAgenda[]>();
  for (const it of itens) {
    const ultimo = it.diaInteiro ? it.fim : it.inicio.slice(0, 10);
    // Item de vários dias aparece em cada um deles (como na Programação do Google)
    for (let dia = it.inicio.slice(0, 10); dia <= ultimo; dia = somarDias(dia, 1)) {
      if (dia < de || dia > ate) continue;
      grupos.set(dia, [...(grupos.get(dia) ?? []), it]);
    }
  }
  return [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dia, lista]) => ({ dia, itens: lista }));
}

/** "09:00 – 11:00", "Dia inteiro" */
export function horarioDoItem(it: Pick<ItemAgenda, "inicio" | "fim" | "diaInteiro">): string {
  if (it.diaInteiro) return "Dia inteiro";
  return `${it.inicio.slice(11, 16)} – ${it.fim.slice(11, 16)}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Compromissos

export const ROTULO_TIPO_COMPROMISSO = ROTULO_COMPROMISSO as Record<TipoCompromisso, string>;
export const TIPOS_COMPROMISSO: TipoCompromisso[] = ["visit", "meeting", "training", "other"];

/** Lembretes que o formulário oferece (minutos antes) */
export const LEMBRETES: Array<{ minutos: number; rotulo: string }> = [
  { minutos: 0, rotulo: "Na hora" },
  { minutos: 15, rotulo: "15 min antes" },
  { minutos: 60, rotulo: "1 hora antes" },
  { minutos: 1440, rotulo: "1 dia antes" },
];

export function rotuloLembrete(minutos: number): string {
  const conhecido = LEMBRETES.find((l) => l.minutos === minutos);
  if (conhecido) return conhecido.rotulo;
  if (minutos % 1440 === 0) return `${minutos / 1440} dias antes`;
  if (minutos % 60 === 0) return `${minutos / 60} horas antes`;
  return `${minutos} min antes`;
}

/**
 * Formulário (dia, dia final e horários de parede) → início e fim gravados. Dia inteiro: meia-noite de Brasília do
 * primeiro e do último dia. Sem dia final, termina no mesmo dia. Início igual ao fim vale (o Google aceita e o banco também).
 */
export function periodoDoFormulario({ dia, diaFim, diaInteiro, horaInicio, horaFim }: { dia: string; diaFim?: string; diaInteiro: boolean; horaInicio: string; horaFim: string }): { inicio: string; fim: string } | { erro: string } {
  const formato = /^\d{4}-\d{2}-\d{2}$/;
  if (!formato.test(dia)) return { erro: "Escolha o dia." };
  const ultimo = diaFim || dia;
  if (!formato.test(ultimo)) return { erro: "Escolha o dia em que termina." };
  if (ultimo < dia) return { erro: "O dia em que termina precisa ser o mesmo ou depois do dia de início." };
  if (diaInteiro) return { inicio: instanteDeBrasilia(dia), fim: instanteDeBrasilia(ultimo) };
  if (!/^\d{2}:\d{2}$/.test(horaInicio) || !/^\d{2}:\d{2}$/.test(horaFim)) return { erro: "Informe o horário de início e de fim." };
  if (`${ultimo}T${horaFim}` < `${dia}T${horaInicio}`) return { erro: "O fim precisa ser depois do início." };
  return { inicio: instanteDeBrasilia(`${dia}T${horaInicio}`), fim: instanteDeBrasilia(`${ultimo}T${horaFim}`) };
}

/**
 * Compromisso arrastado no calendário: novo início e fim gravados. `inicio`/`fim` chegam como data e hora de parede
 * (o calendário trabalha em horário de Brasília); o fim do dia inteiro vem exclusivo (dia seguinte), como no calendário.
 * Sem fim (o calendário omite quando não mudou a duração), mantém a duração; de dia inteiro para horário, 1 hora.
 */
export function compromissoMovido(c: Pick<Compromisso, "inicio" | "fim" | "diaInteiro">, novo: { inicio: string; fim: string | null; diaInteiro: boolean }): { inicio: string; fim: string; diaInteiro: boolean } {
  if (novo.diaInteiro) {
    const primeiro = novo.inicio.slice(0, 10);
    const ultimo = novo.fim ? somarDias(novo.fim.slice(0, 10), -1) : primeiro;
    return { inicio: instanteDeBrasilia(primeiro), fim: instanteDeBrasilia(ultimo < primeiro ? primeiro : ultimo), diaInteiro: true };
  }
  const inicio = instanteDeBrasilia(novo.inicio);
  const duracao = c.diaInteiro ? 3_600_000 : Math.max(0, new Date(c.fim).getTime() - new Date(c.inicio).getTime());
  const fim = novo.fim ? instanteDeBrasilia(novo.fim) : new Date(new Date(inicio).getTime() + duracao).toISOString();
  return { inicio, fim, diaInteiro: false };
}

/** Categoria do diário que combina com o compromisso ("Registrar no diário") */
export function categoriaDoDiario(tipo: TipoCompromisso): string {
  return tipo === "visit" ? "Visita técnica" : tipo === "training" ? "Orientação" : "Outro";
}

/** Texto inicial do registro no diário feito a partir do compromisso (o químico completa com o que aconteceu) */
export function textoDoDiario(c: Pick<Compromisso, "tipo" | "titulo" | "local" | "observacoes">): string {
  return [`${ROTULO_TIPO_COMPROMISSO[c.tipo]}: ${c.titulo}${c.local ? ` (${c.local})` : ""}.`, c.observacoes ?? ""].filter(Boolean).join("\n");
}

/** O que vai para o histórico do serviço quando o prazo muda arrastando na Agenda ou pelo Google Agenda */
export { textoMudancaDePrazo };
