// Agenda, fase 2 (docs/PLANO_AGENDA.md, decisões A3 e A4): o que mudou na agenda "RTQuímico" do Google volta para o
// RTQuímico. Código puro (sem Deno nem banco): a Edge Function usa para decidir e aplicar, o Vitest testa direto.
//
// Para cada evento lido do Google (leitura incremental com syncToken), decidirAcao diz o que fazer:
// - compromisso: criar (evento novo feito no Google), atualizar (título, horário, dia inteiro, local, observações,
//   lembretes) ou cancelar (apagado no Google). A linha nunca é apagada;
// - prazo de etapa e prazo do serviço não recorrente: mudar a data muda o prazo (e vai para o histórico do serviço);
//   apagar no Google não apaga nada: o evento é regravado;
// - os demais prazos (vigência de RT, comunicação ao CRQ, honorários, validade de proposta, carnê-leão, fim de
//   contrato): só mudam no RTQuímico; o que for mexido no Google é regravado.
// Laço: um evento igual ao que o RTQuímico gravaria (mesmoConteudo) não gera mudança, então o que nós mesmos
// gravamos volta como "ignorar". Conflito: se o RTQuímico mudou o item depois da última gravação do evento no Google
// (updated_at da linha mais novo que o "updated" do evento), vale o RTQuímico e o evento é regravado.
import {
  diaDeBrasilia, eventoDoCompromisso, FUSO, idDoEventoDoCompromisso, instanteDeBrasilia, RODAPE_COMPROMISSO, RODAPES_ANTIGOS,
  somarDias, type CompromissoAgenda, type EventoGoogle,
} from "./agenda-eventos.ts";

type QuandoRecebido = { date?: string; dateTime?: string; timeZone?: string };

/** Evento como a Calendar API devolve (só o que a leitura usa). */
export interface EventoRecebido {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  start?: QuandoRecebido;
  end?: QuandoRecebido;
  /** Última alteração no Google (RFC 3339) */
  updated?: string;
  recurrence?: string[];
  /** Ocorrência alterada de uma série (o id é o da série + _data) */
  recurringEventId?: string;
  originalStartTime?: QuandoRecebido;
  reminders?: { useDefault?: boolean; overrides?: Array<{ method?: string; minutes: number }> };
}

/** Compromisso do dono da ligação, em qualquer status. */
export interface CompromissoDaLeitura extends CompromissoAgenda {
  origin: string;
  updated_at: string;
}

export interface PrazoDaLeitura {
  id: string;
  nome: string;
  servicoId: string;
  clienteId: string;
  due_date: string | null;
  updated_at: string;
  /** Prazo do serviço: não pode ficar antes do início */
  inicio?: string;
}

export interface ContextoLeitura {
  /** Eventos que o RTQuímico mantém hoje na agenda (eventosDaAgenda), por id */
  desejados: Map<string, EventoGoogle>;
  /** Compromissos do dono da ligação, de todos os status */
  compromissos: CompromissoDaLeitura[];
  /** Etapas e serviços não recorrentes com prazo na agenda, pelo id da etapa ou do serviço */
  etapas: Map<string, PrazoDaLeitura>;
  servicos: Map<string, PrazoDaLeitura>;
}

/** Campos do compromisso que vêm do Google. */
export interface DadosDoCompromisso {
  title: string;
  notes: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  reminders: number[];
}

export type AcaoDaLeitura =
  | { tipo: "ignorar"; eventoId: string; motivo: string }
  | { tipo: "criar_compromisso"; eventoId: string; dados: DadosDoCompromisso }
  | { tipo: "atualizar_compromisso"; eventoId: string; compromissoId: string; dados: DadosDoCompromisso }
  | { tipo: "cancelar_compromisso"; eventoId: string; compromissoId: string }
  | { tipo: "reabrir_compromisso"; eventoId: string; compromissoId: string; dados: DadosDoCompromisso }
  | { tipo: "mudar_prazo"; eventoId: string; alvo: "etapa" | "servico"; id: string; nome: string; servicoId: string; clienteId: string; de: string | null; para: string }
  | { tipo: "regravar"; eventoId: string; motivo: string }
  /** Ocorrência da série do carnê-leão mexida no Google: volta como era (o PUT da série não desfaz exceções) */
  | { tipo: "regravar_ocorrencia"; eventoId: string; evento: EventoGoogle & { status: "confirmed" } };

/** Lembretes padrão de um compromisso novo (1 dia e 1 hora), como no banco. */
export const LEMBRETES_PADRAO = [1440, 60];
const TITULO_PADRAO = "Compromisso do Google";

// ---------------------------------------------------------------------------------------------------------------
// Ids: prefixo + uuid sem hífens (agenda-eventos.ts)

const PADRAO_ID = /^(carneleao|crq|fin|rt|et|ct|sv|pp|cp)([0-9a-f]{32})$/;

/** Prefixo e uuid de um id de evento do RTQuímico; null para eventos criados no Google. */
export function partesDoId(id: string): { prefixo: string; uuid: string } | null {
  const m = id.match(PADRAO_ID);
  if (!m) return null;
  const h = m[2];
  return { prefixo: m[1], uuid: `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}` };
}

/** O id é de um evento que o RTQuímico grava (prazo do sistema ou compromisso criado no RTQuímico)? */
export const ehIdDoRtquimico = (id: string) => PADRAO_ID.test(id);

// ---------------------------------------------------------------------------------------------------------------
// Comparação de conteúdo

/** Descrição do Google em texto: o Google Agenda na web grava HTML quando o químico edita. */
export function textoDaDescricao(descricao: string | undefined | null): string {
  if (!descricao) return "";
  return descricao
    .replace(/\r\n?/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .split("\n").map((l) => l.trimEnd()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Instante (ISO, UTC) de um dateTime do Google; sem fuso no texto, vale o horário de Brasília. */
function instanteDe(dateTime: string): string {
  return /([zZ]|[+-]\d{2}:?\d{2})$/.test(dateTime) ? new Date(dateTime).toISOString() : instanteDeBrasilia(dateTime);
}

function mesmoQuando(a: QuandoRecebido | undefined, b: QuandoRecebido | undefined): boolean {
  if (!a || !b) return false;
  if (a.date || b.date) return Boolean(a.date && b.date && a.date.slice(0, 10) === b.date.slice(0, 10));
  if (!a.dateTime || !b.dateTime) return false;
  return instanteDe(a.dateTime) === instanteDe(b.dateTime);
}

const minutosDe = (r: EventoRecebido["reminders"]) => [...new Set((r?.overrides ?? []).map((o) => o.minutes))].sort((x, y) => x - y);

/**
 * O evento do Google já está como o RTQuímico gravaria? (o que importa ao químico: título, descrição, local, datas,
 * lembretes e repetição; transparência e cor não contam)
 */
export function mesmoConteudo(recebido: EventoRecebido, desejado: EventoGoogle): boolean {
  if (recebido.status === "cancelled") return false;
  if ((recebido.summary ?? "").trim() !== desejado.summary.trim()) return false;
  if (textoDaDescricao(recebido.description) !== textoDaDescricao(desejado.description)) return false;
  if ((recebido.location ?? "").trim() !== (desejado.location ?? "").trim()) return false;
  if (!mesmoQuando(recebido.start, desejado.start) || !mesmoQuando(recebido.end, desejado.end)) return false;
  if (recebido.reminders?.useDefault) return false;
  if (minutosDe(recebido.reminders).join() !== minutosDe(desejado.reminders).join()) return false;
  if ((recebido.recurrence ?? []).join("\n") !== (desejado.recurrence ?? []).join("\n")) return false;
  return true;
}

/** O Google mudou o evento depois da última mudança do item no RTQuímico? (sem data, vale o Google) */
export function googleMaisNovo(updatedGoogle: string | undefined, updatedRtquimico: string | null | undefined): boolean {
  if (!updatedGoogle || !updatedRtquimico) return true;
  return new Date(updatedGoogle).getTime() > new Date(updatedRtquimico).getTime();
}

/** Dia (AAAA-MM-DD, Brasília) em que o evento começa: dia inteiro ou com horário. */
export function diaDoEvento(inicio: QuandoRecebido | undefined): string | null {
  if (inicio?.date) return inicio.date.slice(0, 10);
  if (inicio?.dateTime) return diaDeBrasilia(instanteDe(inicio.dateTime));
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Evento → compromisso

/** Observações a partir da descrição: tira o cabeçalho (tipo · cliente) e o rodapé que o RTQuímico põe. */
export function observacoesDaDescricao(descricao: string | undefined, cabecalho?: string): string | null {
  const fora = new Set([RODAPE_COMPROMISSO, ...RODAPES_ANTIGOS, ...(cabecalho ? [cabecalho] : [])].map((t) => t.trim()));
  const texto = textoDaDescricao(descricao).split(/\n{2,}/).map((p) => p.trim()).filter((p) => p && !fora.has(p)).join("\n\n");
  return texto ? texto.slice(0, 2000) : null;
}

/** Campos do compromisso a partir do evento do Google (dia inteiro guarda a meia-noite de Brasília do 1º e do último dia). */
export function dadosDoEvento(ev: EventoRecebido, atual?: Pick<CompromissoDaLeitura, "title" | "reminders">, cabecalho?: string): DadosDoCompromisso | null {
  const titulo = (ev.summary ?? "").trim().slice(0, 160);
  let inicio: string; let fim: string; let diaInteiro: boolean;
  if (ev.start?.date) {
    diaInteiro = true;
    const primeiro = ev.start.date.slice(0, 10);
    // O fim do Google é exclusivo (o dia seguinte ao último)
    const ultimo = ev.end?.date ? somarDias(ev.end.date, -1) : primeiro;
    inicio = instanteDeBrasilia(primeiro);
    fim = instanteDeBrasilia(ultimo < primeiro ? primeiro : ultimo);
  } else if (ev.start?.dateTime) {
    diaInteiro = false;
    inicio = instanteDe(ev.start.dateTime);
    fim = ev.end?.dateTime ? instanteDe(ev.end.dateTime) : inicio;
    if (fim < inicio) fim = inicio;
  } else {
    return null;
  }
  const lembretes = ev.reminders && !ev.reminders.useDefault
    ? [...new Set(minutosDe(ev.reminders).filter((m) => m >= 0 && m <= 40320))].sort((a, b) => b - a).slice(0, 5)
    : (atual?.reminders ?? LEMBRETES_PADRAO);
  return {
    title: titulo.length >= 2 ? titulo : (atual?.title ?? TITULO_PADRAO),
    notes: observacoesDaDescricao(ev.description, cabecalho),
    location: (ev.location ?? "").trim().slice(0, 200) || null,
    starts_at: inicio,
    ends_at: fim,
    all_day: diaInteiro,
    reminders: lembretes,
  };
}

/** Os dados lidos do Google mudam algo no compromisso? */
export function dadosMudam(c: CompromissoDaLeitura, d: DadosDoCompromisso): boolean {
  const mesmoInstante = (a: string, b: string) => new Date(a).getTime() === new Date(b).getTime();
  return c.title !== d.title || (c.notes ?? null) !== d.notes || (c.location ?? null) !== d.location || c.all_day !== d.all_day
    || !mesmoInstante(c.starts_at, d.starts_at) || !mesmoInstante(c.ends_at, d.ends_at)
    || [...c.reminders].sort((a, b) => a - b).join() !== [...d.reminders].sort((a, b) => a - b).join();
}

// ---------------------------------------------------------------------------------------------------------------
// Decisão

function decidirCompromisso(ev: EventoRecebido, c: CompromissoDaLeitura): AcaoDaLeitura {
  const eventoId = ev.id;
  if (ev.status === "cancelled") {
    if (c.status === "canceled") return { tipo: "ignorar", eventoId, motivo: "compromisso já cancelado" };
    // Mudou no RTQuímico depois que o evento foi apagado: vale o RTQuímico, o evento volta
    if (!googleMaisNovo(ev.updated, c.updated_at)) return { tipo: "regravar", eventoId, motivo: "o compromisso mudou no RTQuímico depois" };
    return { tipo: "cancelar_compromisso", eventoId, compromissoId: c.id };
  }
  const esperado = eventoDoCompromisso(c);
  if (c.status === "canceled") {
    // Evento de volta no Google ("Desfazer" depois de apagar) mais novo que o cancelamento: o compromisso reabre
    if (!googleMaisNovo(ev.updated, c.updated_at)) return { tipo: "ignorar", eventoId, motivo: "cancelado no RTQuímico (o evento sai na gravação)" };
    const dados = dadosDoEvento(ev, c, textoDaDescricao(esperado.description).split(/\n{2,}/)[0]);
    if (!dados) return { tipo: "ignorar", eventoId, motivo: "cancelado no RTQuímico (o evento sai na gravação)" };
    return { tipo: "reabrir_compromisso", eventoId, compromissoId: c.id, dados };
  }
  if (mesmoConteudo(ev, esperado)) return { tipo: "ignorar", eventoId, motivo: "igual ao RTQuímico" };
  if (!googleMaisNovo(ev.updated, c.updated_at)) return { tipo: "regravar", eventoId, motivo: "o compromisso mudou no RTQuímico depois" };
  const cabecalho = textoDaDescricao(esperado.description).split(/\n{2,}/)[0];
  const dados = dadosDoEvento(ev, c, cabecalho);
  if (!dados) return { tipo: "regravar", eventoId, motivo: "evento sem data" };
  // Só a forma mudou (descrição em HTML, rodapé antigo, cor...): regrava sem mexer no compromisso
  if (!dadosMudam(c, dados)) return { tipo: "regravar", eventoId, motivo: "só a forma do evento mudou" };
  return { tipo: "atualizar_compromisso", eventoId, compromissoId: c.id, dados };
}

function decidirPrazo(ev: EventoRecebido, desejado: EventoGoogle, alvo: "etapa" | "servico", p: PrazoDaLeitura | undefined): AcaoDaLeitura {
  const eventoId = ev.id;
  if (!p) return { tipo: "regravar", eventoId, motivo: "prazo não encontrado" };
  // Apagar no Google não apaga o prazo: o evento volta
  if (ev.status === "cancelled") return { tipo: "regravar", eventoId, motivo: "apagar no Google não apaga o prazo" };
  const novo = diaDoEvento(ev.start);
  if (!novo || novo === p.due_date) {
    return mesmoConteudo(ev, desejado) ? { tipo: "ignorar", eventoId, motivo: "igual ao RTQuímico" } : { tipo: "regravar", eventoId, motivo: "só a data do prazo muda pelo Google" };
  }
  if (!googleMaisNovo(ev.updated, p.updated_at)) return { tipo: "regravar", eventoId, motivo: "o prazo mudou no RTQuímico depois" };
  if (p.inicio && novo < p.inicio) return { tipo: "regravar", eventoId, motivo: "o prazo não pode ser antes do início do serviço" };
  return { tipo: "mudar_prazo", eventoId, alvo, id: p.id, nome: p.nome, servicoId: p.servicoId, clienteId: p.clienteId, de: p.due_date, para: novo };
}

/** O que fazer com um evento lido do Google (regras A4). */
export function decidirAcao(ev: EventoRecebido, ctx: ContextoLeitura): AcaoDaLeitura {
  const eventoId = ev.id;

  // Ocorrência mexida de uma série: a do carnê-leão volta como era; as séries criadas no Google ficam só no Google
  if (ev.recurringEventId) {
    const serie = ctx.desejados.get(ev.recurringEventId);
    if (!serie) return { tipo: "ignorar", eventoId, motivo: ehIdDoRtquimico(ev.recurringEventId) ? "série que não está mais na agenda" : "evento repetido criado no Google" };
    const dia = ev.originalStartTime?.date ?? (ev.originalStartTime?.dateTime ? diaDoEvento(ev.originalStartTime) : null);
    if (!dia) return { tipo: "ignorar", eventoId, motivo: "ocorrência sem data original" };
    const semRepeticao = { ...serie };
    delete semRepeticao.recurrence;
    const evento = { ...semRepeticao, id: eventoId, start: { date: dia }, end: { date: somarDias(dia, 1) }, status: "confirmed" as const };
    return mesmoConteudo(ev, evento) ? { tipo: "ignorar", eventoId, motivo: "igual ao RTQuímico" } : { tipo: "regravar_ocorrencia", eventoId, evento };
  }

  const compromisso = ctx.compromissos.find((c) => c.google_event_id === eventoId)
    ?? ctx.compromissos.find((c) => !c.google_event_id && idDoEventoDoCompromisso(c.id) === eventoId);
  if (compromisso) return decidirCompromisso(ev, compromisso);

  const partes = partesDoId(eventoId);
  if (partes) {
    if (partes.prefixo === "cp") return { tipo: "ignorar", eventoId, motivo: "compromisso não encontrado (o evento sai na gravação)" };
    const desejado = ctx.desejados.get(eventoId);
    // Item que saiu da agenda (etapa concluída, RT encerrada...): a gravação apaga o evento
    if (!desejado) return { tipo: "ignorar", eventoId, motivo: "item fora da agenda" };
    if (partes.prefixo === "et") return decidirPrazo(ev, desejado, "etapa", ctx.etapas.get(partes.uuid));
    if (partes.prefixo === "sv") return decidirPrazo(ev, desejado, "servico", ctx.servicos.get(partes.uuid));
    // Vigência de RT, CRQ, honorários, proposta, fim de contrato, carnê-leão: só mudam no RTQuímico
    return mesmoConteudo(ev, desejado) ? { tipo: "ignorar", eventoId, motivo: "igual ao RTQuímico" } : { tipo: "regravar", eventoId, motivo: "este prazo só muda no RTQuímico" };
  }

  // Evento criado pelo químico no Google, dentro da agenda RTQuímico
  if (ev.status === "cancelled") return { tipo: "ignorar", eventoId, motivo: "apagado no Google" };
  if (ev.recurrence?.length) return { tipo: "ignorar", eventoId, motivo: "evento repetido criado no Google" };
  const dados = dadosDoEvento(ev);
  if (!dados) return { tipo: "ignorar", eventoId, motivo: "evento sem data" };
  return { tipo: "criar_compromisso", eventoId, dados };
}

/** Decide todos e conta: mudanças no RTQuímico e eventos que voltam a ser como no RTQuímico. */
export function decidirLeitura(eventos: EventoRecebido[], ctx: ContextoLeitura) {
  // O mesmo evento pode vir duas vezes entre páginas: vale o último
  const porId = new Map(eventos.map((e) => [e.id, e]));
  const acoes = [...porId.values()].map((e) => decidirAcao(e, ctx));
  const mudancas = acoes.filter((a) => a.tipo !== "ignorar" && a.tipo !== "regravar" && a.tipo !== "regravar_ocorrencia").length;
  const desfeitas = acoes.filter((a) => a.tipo === "regravar" || a.tipo === "regravar_ocorrencia").length;
  return { acoes, mudancas, desfeitas };
}

// ---------------------------------------------------------------------------------------------------------------
// Leitura incremental (events.list com syncToken). O cliente HTTP vem de fora: a função usa o fetch com o token, o
// Vitest usa um falso.

export type PedirGoogle = (url: string) => Promise<Response>;

export class AgendaApagadaNoGoogle extends Error {
  constructor() { super("a agenda RTQuímico foi apagada no Google; desconecte e conecte de novo"); }
}

async function listar(pedir: PedirGoogle, base: string, filtro: string): Promise<{ eventos: EventoRecebido[]; syncToken: string } | "expirado"> {
  const eventos: EventoRecebido[] = [];
  let pagina: string | undefined;
  for (let i = 0; i < 200; i += 1) {
    const r = await pedir(`${base}?showDeleted=true&maxResults=2500&${filtro}${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ""}`);
    // 410 Gone: o syncToken não vale mais (expirou ou a agenda mudou demais); recomeça com a leitura completa
    if (r.status === 410) return "expirado";
    if (r.status === 404) throw new AgendaApagadaNoGoogle();
    if (!r.ok) throw new Error(`leitura da agenda: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
    const corpo = await r.json() as { items?: EventoRecebido[]; nextPageToken?: string; nextSyncToken?: string };
    eventos.push(...(corpo.items ?? []));
    if (corpo.nextPageToken) { pagina = corpo.nextPageToken; continue; }
    if (!corpo.nextSyncToken) throw new Error("leitura da agenda: o Google não devolveu o syncToken");
    return { eventos, syncToken: corpo.nextSyncToken };
  }
  throw new Error("leitura da agenda: páginas demais");
}

/**
 * Eventos que mudaram desde o último syncToken (com os apagados). Sem token, ou com o token recusado (410), lê a
 * agenda inteira e devolve o token novo.
 */
export async function lerMudancas(pedir: PedirGoogle, base: string, syncToken: string | null):
  Promise<{ eventos: EventoRecebido[]; syncToken: string; completa: boolean }> {
  if (syncToken) {
    const r = await listar(pedir, base, `syncToken=${encodeURIComponent(syncToken)}`);
    if (r !== "expirado") return { ...r, completa: false };
  }
  const r = await listar(pedir, base, "");
  if (r === "expirado") throw new Error("leitura da agenda: o Google recusou a leitura completa");
  return { ...r, completa: true };
}

// ---------------------------------------------------------------------------------------------------------------

const dataBr = (dia: string) => dia.slice(0, 10).split("-").reverse().join("/");

/** Texto do registro no histórico do serviço quando um prazo muda pela Agenda (arrastando) ou pelo Google Agenda. */
export function textoMudancaDePrazo({ tipo, nome, de, para, origem = "agenda" }: { tipo: "etapa" | "prazo"; nome: string; de: string | null; para: string; origem?: "agenda" | "google" }): string {
  const o = tipo === "etapa" ? `Prazo da etapa "${nome}"` : `Prazo do serviço "${nome}"`;
  return `${o} mudou ${de ? `de ${dataBr(de)} ` : ""}para ${dataBr(para)} (${origem === "google" ? "pelo Google Agenda" : "arrastado na Agenda"}).`;
}

export { FUSO };
