// Lembretes push da Agenda (docs/PLANO_AGENDA.md, fase 3). Código puro (sem Deno nem navegador): a function
// lembretes-agenda calcula o que vence agora com estas regras, a tela mostra as mesmas opções de antecedência e o
// Vitest testa direto (src/lib/lembretes.test.ts).
//
// Regras:
// - Compromisso: avisa pelos lembretes do próprio compromisso (appointments.reminders, minutos antes do início), só ao dono,
//   e só enquanto estiver agendado (feito ou cancelado não avisa).
// - Prazos do sistema (etapa, prazo do serviço, fim de contrato, validade de proposta, vigência da RT, comunicação ao CRQ,
//   honorário a receber, carnê-leão): avisam com a antecedência que cada usuário escolheu (push_preferences).
// - Item de dia inteiro (todos os prazos e os compromissos de dia inteiro) é avisado às 8h de Brasília; antecedência em
//   minutos ou horas vira "no dia, às 8h" (não existe "1 hora antes" de um dia inteiro).
// - Disparo = início do item - antecedência. Vence quem tem o disparo nos últimos JANELA_DO_AVISO_MIN minutos: o
//   agendamento roda a cada 5 minutos, então um atraso pequeno ainda avisa, e um item criado em cima da hora não
//   dispara um aviso velho.
// - Não repete: a chave do aviso é o item + o horário do disparo (reminders_sent). Mudou a data do item, o disparo é
//   outro e o aviso vale de novo.
import {
  comunicacaoCrqPendente, diaDeBrasilia, horaDeBrasilia, instanteDeBrasilia, ROTULO_COMPROMISSO, somarDias, ultimoDiaUtil,
  type CompromissoAgenda, type HonorarioAgenda, type RtAgenda, type ServicoAgenda,
} from "./agenda-eventos.ts";

/** Hora (Brasília) em que os itens de dia inteiro são avisados. */
export const HORA_DOS_PRAZOS = 8;
/** Quanto tempo depois do disparo o aviso ainda vale (minutos). */
export const JANELA_DO_AVISO_MIN = 10;
/** Quantos avisos de uma vez viram mensagens separadas; acima disso vai um resumo só. */
export const MAXIMO_SEPARADOS = 3;
/** Maior antecedência aceita (28 dias, o mesmo limite dos lembretes do compromisso). */
export const ANTECEDENCIA_MAXIMA = 40320;
export const MAXIMO_DE_ANTECEDENCIAS = 6;

const MINUTO_MS = 60_000;
const DIA_MIN = 1440;

/** Antecedências que a tela oferece para os prazos (minutos antes; 0 = no dia, às 8h). */
export const ANTECEDENCIAS_DOS_PRAZOS: Array<{ minutos: number; rotulo: string }> = [
  { minutos: 0, rotulo: "No dia, às 8h" },
  { minutos: DIA_MIN, rotulo: "1 dia antes" },
  { minutos: 3 * DIA_MIN, rotulo: "3 dias antes" },
  { minutos: 7 * DIA_MIN, rotulo: "7 dias antes" },
];
/** Sem preferência salva: um dia antes, às 8h. */
export const ANTECEDENCIA_PADRAO_DOS_PRAZOS = [DIA_MIN];

/**
 * Antecedências de uma preferência vinda do banco ou da tela: inteiros de 0 a 28 dias, sem repetir, do maior para o
 * menor, no máximo 6. Qualquer outra coisa (nulo, texto, lista vazia) vira o padrão; lista vazia salva de propósito
 * ("não avisar prazos") passa `vazioVale`.
 */
export function antecedenciasValidas(valores: unknown, { vazioVale = false } = {}): number[] {
  if (!Array.isArray(valores)) return [...ANTECEDENCIA_PADRAO_DOS_PRAZOS];
  const limpos = [...new Set(valores.filter((v): v is number => Number.isInteger(v) && v >= 0 && v <= ANTECEDENCIA_MAXIMA))]
    .sort((a, b) => b - a).slice(0, MAXIMO_DE_ANTECEDENCIAS);
  if (limpos.length === 0 && !(vazioVale && valores.length === 0)) return [...ANTECEDENCIA_PADRAO_DOS_PRAZOS];
  return limpos;
}

export type TipoDeLembrete = "compromisso" | "etapa" | "prazo" | "contrato" | "crq" | "proposta" | "vigencia" | "honorario" | "carne-leao";

/** Um item da agenda que pode avisar (o `chave` é o mesmo id do ItemAgenda da tela: "compromisso-<id>", "etapa-<id>"...). */
export interface ItemDeLembrete {
  chave: string;
  tipo: TipoDeLembrete;
  titulo: string;
  /** Cliente e contexto, em uma linha */
  detalhe: string;
  /** Dia do item em Brasília, AAAA-MM-DD */
  dia: string;
  /** Instante de início (ISO, UTC). Dia inteiro: 8h do dia, em Brasília. */
  inicio: string;
  diaInteiro: boolean;
  /** Minutos antes do início em que avisar */
  antecedencias: number[];
}

export interface Lembrete extends Omit<ItemDeLembrete, "antecedencias"> {
  /** Minutos antes do início (já ajustados: dia inteiro nunca tem menos de 0) */
  antecedencia: number;
  /** Instante do aviso (ISO, UTC) */
  disparo: string;
}

/** 8h de Brasília do dia, como instante. */
const oitoHoras = (dia: string) => instanteDeBrasilia(`${dia}T${String(HORA_DOS_PRAZOS).padStart(2, "0")}:00:00`);
const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// ---------------------------------------------------------------------------------------------------------------
// Do que existe na agenda para os itens que avisam

/** Compromissos agendados (o chamador já limitou ao dono). Cada um avisa pelos lembretes dele. */
export function itensDosCompromissos(compromissos: CompromissoAgenda[]): ItemDeLembrete[] {
  const itens: ItemDeLembrete[] = [];
  for (const c of compromissos) {
    if (c.status !== "scheduled") continue;
    const tipo = ROTULO_COMPROMISSO[c.kind] ?? "Compromisso";
    const detalhe = [tipo, c.client_name, c.location].filter(Boolean).join(" · ");
    const dia = diaDeBrasilia(c.starts_at);
    itens.push({
      chave: `compromisso-${c.id}`, tipo: "compromisso", titulo: c.title, detalhe, dia,
      inicio: c.all_day ? oitoHoras(dia) : new Date(c.starts_at).toISOString(), diaInteiro: c.all_day,
      antecedencias: c.reminders ?? [],
    });
  }
  return itens;
}

/**
 * Prazos do sistema que avisam. `servicos` sem o serviço da RT (a RT entra pelos dados dela: vigência e comunicação ao
 * CRQ), como na Agenda da tela. Honorários e carnê-leão são do usuário; os demais, do escritório.
 */
export function itensDosPrazos({ rts = [], servicos = [], honorarios = [], carneLeao = false, hoje, antecedencias }: {
  rts?: RtAgenda[];
  servicos?: ServicoAgenda[];
  honorarios?: HonorarioAgenda[];
  carneLeao?: boolean;
  hoje: Date | number | string;
  antecedencias: number[];
}): ItemDeLembrete[] {
  const diaHoje = diaDeBrasilia(hoje);
  const itens: ItemDeLembrete[] = [];
  const prazo = (chave: string, tipo: TipoDeLembrete, titulo: string, detalhe: string, dia: string) =>
    itens.push({ chave, tipo, titulo, detalhe, dia: dia.slice(0, 10), inicio: oitoHoras(dia.slice(0, 10)), diaInteiro: true, antecedencias });

  for (const s of servicos) {
    const cliente = s.client_name ?? "";
    if (s.status === "active") {
      for (const e of s.stages) {
        if (e.status === "done" || !e.due_date) continue;
        prazo(`etapa-${e.id}`, "etapa", e.name, [cliente, s.title].filter(Boolean).join(" · "), e.due_date);
      }
      if (s.due_date) {
        if (s.recurring) prazo(`contrato-${s.id}`, "contrato", `Fim do contrato: ${s.title}`, cliente, s.due_date);
        else prazo(`prazo-${s.id}`, "prazo", `Prazo: ${s.title}`, cliente, s.due_date);
      }
    }
    if (s.status === "proposal" && s.valid_until) prazo(`proposta-${s.id}`, "proposta", `Validade da proposta: ${s.title}`, cliente, s.valid_until);
  }

  for (const rt of rts) {
    const doc = `${rt.document_type}${rt.document_number ? ` ${rt.document_number}` : ""}`;
    if ((rt.status === "active" || rt.status === "pending") && rt.end_date) {
      prazo(`vigencia-${rt.id}`, "vigencia", `Fim da vigência: ${rt.document_type} ${rt.company_name}`, doc, rt.end_date);
    }
    const crq = comunicacaoCrqPendente(rt, diaHoje);
    // O prazo de verdade (24 h depois do cadastro); o encerramento não tem prazo e vale hoje
    if (crq) prazo(`crq-${rt.id}`, "crq", `Comunicar ${crq.tipo === "inicio" ? "o início" : "o encerramento"} ao CRQ: ${rt.company_name}`, doc, crq.prazo ?? crq.dia);
  }

  for (const h of honorarios) {
    if (h.paid_on) continue;
    prazo(`honorario-${h.id}`, "honorario", `Receber: ${h.payer_name ?? h.description} (${reais(h.amount_cents)})`, h.description, h.due_date);
  }

  if (carneLeao) {
    // Este mês e o próximo: com antecedência de até 28 dias, o prazo do mês que vem já pode estar perto
    for (const mes of [diaHoje.slice(0, 7), somarDias(`${diaHoje.slice(0, 7)}-28`, 7).slice(0, 7)]) {
      prazo(`carne-leao-${mes}`, "carne-leao", "Carnê-leão: lançar e pagar o DARF", "Recebimentos de pessoas físicas do mês anterior", ultimoDiaUtil(new Date(`${mes}-15T12:00:00Z`)));
    }
  }
  return itens;
}

// ---------------------------------------------------------------------------------------------------------------
// Disparos

/** Cada item vira um lembrete por antecedência. Dia inteiro: minutos e horas viram "no dia, às 8h". */
export function lembretesDoItem(item: ItemDeLembrete): Lembrete[] {
  const ajustadas = item.antecedencias.filter((m) => Number.isInteger(m) && m >= 0 && m <= ANTECEDENCIA_MAXIMA).map((m) => (item.diaInteiro && m < DIA_MIN ? 0 : m));
  return [...new Set(ajustadas)].sort((a, b) => b - a).map((antecedencia) => ({
    chave: item.chave, tipo: item.tipo, titulo: item.titulo, detalhe: item.detalhe, dia: item.dia, inicio: item.inicio, diaInteiro: item.diaInteiro,
    antecedencia, disparo: new Date(Date.parse(item.inicio) - antecedencia * MINUTO_MS).toISOString(),
  }));
}

export const lembretesDosItens = (itens: ItemDeLembrete[]): Lembrete[] => itens.flatMap(lembretesDoItem);

/** Os que vencem agora: disparo nos últimos `janelaMin` minutos (e ainda não no futuro), do mais antigo ao mais novo. */
export function lembretesVencidos(lembretes: Lembrete[], agora: Date | number | string, janelaMin = JANELA_DO_AVISO_MIN): Lembrete[] {
  const t = new Date(agora).getTime();
  return lembretes
    .filter((l) => { const d = Date.parse(l.disparo); return d <= t && t - d < janelaMin * MINUTO_MS; })
    .sort((a, b) => a.disparo.localeCompare(b.disparo) || a.chave.localeCompare(b.chave));
}

/** Chave de quem já foi avisado (a mesma de reminders_sent: item + horário do disparo). */
export const chaveDoAviso = (l: Pick<Lembrete, "chave" | "disparo">) => `${l.chave}|${new Date(l.disparo).toISOString()}`;

/** Tira os que já foram enviados (conjunto de `chaveDoAviso`). */
export const semRepetidos = (lembretes: Lembrete[], enviados: Set<string>): Lembrete[] => lembretes.filter((l) => !enviados.has(chaveDoAviso(l)));

// ---------------------------------------------------------------------------------------------------------------
// Texto e destino

export interface PayloadPush {
  title: string;
  body: string;
  /** Rota interna do app que o toque abre */
  link: string;
  /** Mesma etiqueta substitui a notificação anterior no aparelho */
  tag: string;
}

const cortar = (texto: string, limite: number) => (texto.length <= limite ? texto : `${texto.slice(0, limite - 1).trimEnd()}…`);
const dataBr = (dia: string) => dia.slice(0, 10).split("-").reverse().slice(0, 2).join("/");
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** "em 15 minutos", "em 1 hora", "amanhã", "em 3 dias"; dia inteiro com 0: "hoje"; com horário e 0: "agora". */
export function depoisDaAntecedencia(minutos: number, diaInteiro: boolean): string {
  if (minutos <= 0) return diaInteiro ? "hoje" : "agora";
  if (minutos < 60) return `em ${plural(minutos, "minuto", "minutos")}`;
  if (minutos < DIA_MIN) return minutos % 60 === 0 ? `em ${plural(minutos / 60, "hora", "horas")}` : `em ${plural(minutos, "minuto", "minutos")}`;
  if (minutos === DIA_MIN) return "amanhã";
  return minutos % DIA_MIN === 0 ? `em ${minutos / DIA_MIN} dias` : `em ${plural(Math.round(minutos / DIA_MIN), "dia", "dias")}`;
}

/** Rota do item na Agenda: abre no dia dele e mostra os detalhes (src/lib/agenda.ts, alvoDaUrl). */
export const linkDoItem = (l: Pick<Lembrete, "chave" | "dia">) => `/agenda?dia=${l.dia}&abrir=${encodeURIComponent(l.chave)}`;

/** Só rota interna do app (começa com "/" e não é "//host" nem tem barra invertida); o resto vira /agenda. */
export function linkSeguro(link: string | null | undefined): string {
  if (typeof link !== "string" || !link.startsWith("/") || link.startsWith("//") || link.includes("\\")) return "/agenda";
  return link;
}

/**
 * Texto curto do aviso. Com horário: "Visita técnica na Empresa X em 1 hora" + "14:00 · Visita técnica · Empresa X".
 * Prazo (dia inteiro): título do prazo + "Vence amanhã (12/12) · Cliente".
 */
export function payloadDoLembrete(l: Lembrete): PayloadPush {
  const rel = depoisDaAntecedencia(l.antecedencia, l.diaInteiro);
  const quando = l.antecedencia >= DIA_MIN ? `${dataBr(l.dia)}, ` : "";
  let title: string;
  let body: string;
  if (l.tipo === "compromisso") {
    title = l.diaInteiro ? `${l.titulo} ${rel}` : l.antecedencia <= 0 ? `${l.titulo} começa agora` : `${l.titulo} ${rel}`;
    body = [l.diaInteiro ? `${dataBr(l.dia)} · dia inteiro` : `${quando}${horaDeBrasilia(l.inicio).slice(11, 16)}`, l.detalhe].filter(Boolean).join(" · ");
  } else {
    title = l.titulo;
    body = [`Vence ${rel}${l.antecedencia > 0 ? ` (${dataBr(l.dia)})` : ""}`, l.detalhe].filter(Boolean).join(" · ");
  }
  return { title: cortar(title, 90), body: cortar(body, 180), link: linkDoItem(l), tag: `rtq-${l.chave}-${l.antecedencia}` };
}

/**
 * Mensagens de um usuário numa rodada: até MAXIMO_SEPARADOS avisos vão separados; mais que isso vira um resumo só (um
 * dia cheio de prazos não enche o aparelho de notificações), que abre a Lista da Agenda no dia do primeiro.
 */
export function mensagensDaRodada(lembretes: Lembrete[]): Array<{ payload: PayloadPush; lembretes: Lembrete[] }> {
  if (lembretes.length <= MAXIMO_SEPARADOS) return lembretes.map((l) => ({ payload: payloadDoLembrete(l), lembretes: [l] }));
  const primeiros = lembretes.slice(0, MAXIMO_SEPARADOS).map((l) => l.titulo).join(" · ");
  const resto = lembretes.length - MAXIMO_SEPARADOS;
  return [{
    payload: {
      title: `${lembretes.length} lembretes da agenda`,
      body: cortar(`${primeiros} e mais ${resto}`, 180),
      link: `/agenda?visao=lista&dia=${lembretes[0].dia}`,
      tag: "rtq-resumo",
    },
    lembretes,
  }];
}

/** Aviso de teste ("Enviar aviso de teste" na tela). */
export const PAYLOAD_DE_TESTE: PayloadPush = {
  title: "RTQuímico: aviso de teste",
  body: "Deu certo: este aparelho vai receber os lembretes da sua agenda.",
  link: "/agenda",
  tag: "rtq-teste",
};
