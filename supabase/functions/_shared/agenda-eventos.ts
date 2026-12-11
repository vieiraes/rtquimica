// Eventos que o RTQuímico mantém na agenda "RTQuímico" do Google de cada químico. Código puro (sem Deno nem
// navegador): a Edge Function usa para sincronizar, a Agenda da tela usa as mesmas regras de data e o Vitest testa direto.
// O id do evento é fixo por item (o Google aceita letras a-v e dígitos): sincronizar de novo atualiza, não duplica.
// Vão os prazos do sistema (etapas, prazo do serviço, fim de contrato, comunicação ao CRQ, validade de proposta, vigência
// da RT, honorários, carnê-leão) e os compromissos do químico conectado, com os lembretes dele. A volta (Google →
// RTQuímico, fase 2 de docs/PLANO_AGENDA.md) fica em agenda-leitura.ts e compara o recebido com o que sai daqui.

/** Fuso de todas as datas da Agenda (o produto é brasileiro; Brasília não tem horário de verão desde 2019). */
export const FUSO = "America/Sao_Paulo";

export interface RtAgenda {
  id: string;
  company_name: string;
  document_type: string;
  document_number: string | null;
  end_date: string;
  status: string;
  /** Para o prazo da comunicação ao CRQ (24 h depois do cadastro) */
  created_at?: string | null;
  crq_start_communicated_at?: string | null;
  crq_end_communicated_at?: string | null;
}

export interface HonorarioAgenda {
  id: string;
  payer_name: string | null;
  description: string;
  amount_cents: number;
  due_date: string;
  paid_on: string | null;
}

/** Serviço do escritório com as etapas (o serviço da RT não entra: os prazos dela vêm da própria RT). */
export interface ServicoAgenda {
  id: string;
  title: string;
  status: string;
  recurring: boolean;
  due_date: string | null;
  valid_until: string | null;
  client_name: string | null;
  stages: Array<{ id: string; name: string; status: string; due_date: string | null }>;
}

export interface CompromissoAgenda {
  id: string;
  title: string;
  kind: string;
  notes: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  reminders: number[];
  status: string;
  client_name: string | null;
  /** Id do evento no Google: o fixo (cp + id) ou, se o compromisso nasceu no Google, o id que o Google deu */
  google_event_id?: string | null;
}

type Quando = { date: string } | { dateTime: string; timeZone: string };

export interface EventoGoogle {
  id: string;
  summary: string;
  description: string;
  location?: string;
  start: Quando;
  end: Quando;
  recurrence?: string[];
  reminders: { useDefault: false; overrides: Array<{ method: "popup"; minutes: number }> };
  transparency: "transparent" | "opaque";
}

const DIA = 24 * 60;
/** Antecedência máxima de lembrete que o Google aceita (28 dias) */
const LEMBRETE_MAXIMO = 28 * DIA;
const idDe = (prefixo: string, uuid: string) => prefixo + uuid.replace(/-/g, "").toLowerCase();

// ---------------------------------------------------------------------------------------------------------------
// Datas em horário de Brasília

const formatoBrasilia = new Intl.DateTimeFormat("sv-SE", {
  timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
const formatoOffset = new Intl.DateTimeFormat("en-US", { timeZone: FUSO, timeZoneName: "longOffset" });

/** Instante → data e hora de parede em Brasília, "AAAA-MM-DDTHH:mm:ss". */
export function horaDeBrasilia(instante: string | Date | number): string {
  return formatoBrasilia.format(new Date(instante)).replace(" ", "T");
}

/** Instante → dia em Brasília, "AAAA-MM-DD". */
export const diaDeBrasilia = (instante: string | Date | number) => horaDeBrasilia(instante).slice(0, 10);

/** Minutos de diferença de Brasília para o UTC naquele instante (-180 hoje). */
function offsetDeBrasilia(t: number): number {
  const nome = formatoOffset.formatToParts(new Date(t)).find((p) => p.type === "timeZoneName")?.value ?? "GMT-03:00";
  const m = nome.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0));
}

/** Data e hora de parede em Brasília ("AAAA-MM-DD" ou "AAAA-MM-DDTHH:mm[:ss]") → instante ISO (UTC). */
export function instanteDeBrasilia(local: string): string {
  const [data, hora = "00:00:00"] = local.slice(0, 19).split("T");
  const [a, me, d] = data.split("-").map(Number);
  const [h, mi, s = 0] = hora.split(":").map(Number);
  const parede = Date.UTC(a, me - 1, d, h, mi, s);
  let t = parede - offsetDeBrasilia(parede) * 60_000;
  const conferido = offsetDeBrasilia(t);
  t = parede - conferido * 60_000;
  return new Date(t).toISOString();
}

/** Soma dias a "AAAA-MM-DD". */
export function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Último dia útil (seg-sex) do mês de `hoje`, em AAAA-MM-DD: início da série mensal do carnê-leão. */
export function ultimoDiaUtil(hoje: Date): string {
  const d = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() + 1, 0, 12));
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Comunicação ao CRQ pendente de uma RT e o dia em que ela aparece na agenda. Início: o prazo é 24 h depois do
 * cadastro; enquanto não for comunicada, uma pendência atrasada aparece hoje. Encerramento: aparece hoje até ser
 * comunicado. Mesma regra de etapaCrq (src/lib/comunicacao-crq.ts), sobre as colunas do banco.
 */
export function comunicacaoCrqPendente(rt: Pick<RtAgenda, "status" | "created_at" | "crq_start_communicated_at" | "crq_end_communicated_at">, hoje: string):
  { tipo: "inicio" | "encerramento"; dia: string; prazo: string | null; atrasada: boolean } | null {
  if (rt.status === "canceled") return rt.crq_end_communicated_at ? null : { tipo: "encerramento", dia: hoje, prazo: null, atrasada: false };
  if (rt.crq_start_communicated_at) return null;
  const prazo = rt.created_at ? diaDeBrasilia(new Date(rt.created_at).getTime() + 86_400_000) : hoje;
  return { tipo: "inicio", dia: prazo < hoje ? hoje : prazo, prazo, atrasada: prazo < hoje };
}

// ---------------------------------------------------------------------------------------------------------------

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const lembretesDe = (minutos: number[]) => ({
  useDefault: false as const,
  overrides: [...new Set(minutos.filter((m) => m >= 0).map((m) => Math.min(m, LEMBRETE_MAXIMO)))].slice(0, 5).map((minutes) => ({ method: "popup" as const, minutes })),
});
const evento = (id: string, summary: string, description: string, data: string, lembretes: number[]): EventoGoogle => ({
  id, summary, description, start: { date: data }, end: { date: somarDias(data, 1) },
  reminders: lembretesDe(lembretes),
  transparency: "transparent",
});

export const ROTULO_COMPROMISSO: Record<string, string> = { visit: "Visita técnica", meeting: "Reunião", training: "Treinamento", other: "Outro" };

/** Último parágrafo da descrição do compromisso no Google (a leitura tira de volta ao separar as observações). */
export const RODAPE_COMPROMISSO = "Compromisso do RTQuímico: o que você mudar aqui também muda lá.";
/** Rodapés que já foram usados (a leitura também os tira das observações). */
export const RODAPES_ANTIGOS = ["Compromisso do RTQuímico: mude em Diário e agenda, no RTQuímico."];

/** Compromisso → evento do Google: dia inteiro (fim exclusivo) ou com horário no fuso de Brasília. */
export function eventoDoCompromisso(c: CompromissoAgenda): EventoGoogle {
  const descricao = [
    `${ROTULO_COMPROMISSO[c.kind] ?? "Compromisso"}${c.client_name ? ` · ${c.client_name}` : ""}${c.status === "done" ? " · feito" : ""}`,
    c.notes ?? "",
    RODAPE_COMPROMISSO,
  ].filter(Boolean).join("\n\n");
  const base = {
    id: idDoEvento(c),
    summary: c.title,
    description: descricao,
    ...(c.location ? { location: c.location } : {}),
    reminders: lembretesDe(c.reminders),
    transparency: "opaque" as const,
  };
  if (c.all_day) {
    const primeiro = diaDeBrasilia(c.starts_at);
    const ultimo = diaDeBrasilia(c.ends_at);
    return { ...base, start: { date: primeiro }, end: { date: somarDias(ultimo < primeiro ? primeiro : ultimo, 1) } };
  }
  return { ...base, start: { dateTime: horaDeBrasilia(c.starts_at), timeZone: FUSO }, end: { dateTime: horaDeBrasilia(c.ends_at), timeZone: FUSO } };
}

/** Id fixo do evento de um compromisso criado no RTQuímico (o mesmo que fica em appointments.google_event_id). */
export const idDoEventoDoCompromisso = (id: string) => idDe("cp", id);
/** Id do evento de um compromisso: o que está no banco (o do Google, se nasceu lá) ou o fixo. */
export const idDoEvento = (c: Pick<CompromissoAgenda, "id" | "google_event_id">) => c.google_event_id || idDoEventoDoCompromisso(c.id);

export function eventosDaAgenda({ rts, honorarios, carneLeao, userId, servicos = [], compromissos = [], hoje = new Date() }: {
  rts: RtAgenda[];
  honorarios: HonorarioAgenda[];
  carneLeao: boolean;
  userId: string;
  servicos?: ServicoAgenda[];
  compromissos?: CompromissoAgenda[];
  hoje?: Date;
}): EventoGoogle[] {
  const eventos: EventoGoogle[] = [];
  const diaHoje = diaDeBrasilia(hoje);
  for (const rt of rts) {
    if (rt.status !== "active" && rt.status !== "pending") continue;
    // Lembretes de 28 dias (o máximo do Google) e 7 dias, como os alertas do painel
    eventos.push(evento(idDe("rt", rt.id), `Vence a ${rt.document_type} da ${rt.company_name}`,
      `${rt.document_type}${rt.document_number ? ` ${rt.document_number}` : ""} vence hoje. Renove e registre no RTQuímico.`, rt.end_date, [28 * DIA, 7 * DIA]));
  }
  for (const rt of rts) {
    const crq = comunicacaoCrqPendente(rt, diaHoje);
    if (!crq) continue;
    const doc = `${rt.document_type}${rt.document_number ? ` ${rt.document_number}` : ""}`;
    eventos.push(evento(idDe("crq", rt.id), `Comunicar ${crq.tipo === "inicio" ? "o início" : "o encerramento"} da RT ao CRQ: ${rt.company_name}`,
      `${doc}. ${crq.tipo === "inicio" ? "O CRQ pede a comunicação em até 24 horas do início." : "Comunique a baixa ao CRQ."} Marque como comunicada na ficha do serviço da RT, no RTQuímico.`, crq.dia, [0]));
  }
  for (const s of servicos) {
    const cliente = s.client_name ? ` (${s.client_name})` : "";
    if (s.status === "active") {
      for (const e of s.stages) {
        if (e.status === "done" || !e.due_date) continue;
        eventos.push(evento(idDe("et", e.id), `Prazo da etapa: ${e.name}`, `${s.title}${cliente}. Mude o prazo aqui mesmo, na ficha do serviço ou em Diário e agenda; a mudança fica no histórico do serviço.`, e.due_date, [DIA]));
      }
      if (s.due_date) {
        eventos.push(s.recurring
          ? evento(idDe("ct", s.id), `Fim do contrato: ${s.title}`, `Contrato recorrente${cliente} termina hoje.`, s.due_date, [7 * DIA])
          : evento(idDe("sv", s.id), `Prazo do serviço: ${s.title}`, `Prazo de entrega${cliente}. Mude o prazo aqui mesmo, na ficha do serviço ou em Diário e agenda; a mudança fica no histórico do serviço.`, s.due_date, [3 * DIA, DIA]));
      }
    }
    if (s.status === "proposal" && s.valid_until) {
      eventos.push(evento(idDe("pp", s.id), `Validade da proposta: ${s.title}`, `A proposta${cliente} vale até hoje. Cobre a resposta do cliente.`, s.valid_until, [2 * DIA]));
    }
  }
  for (const h of honorarios) {
    if (h.paid_on) continue;
    eventos.push(evento(idDe("fin", h.id), `Receber: ${h.payer_name ?? h.description} (${reais(h.amount_cents)})`,
      `${h.description}. Quando receber, marque como recebido no Financeiro do RTQuímico.`, h.due_date, [DIA]));
  }
  if (carneLeao) {
    eventos.push({
      ...evento(idDe("carneleao", userId), "Carnê-leão: lançar recebimentos e pagar o DARF",
        "Prazo do carnê-leão do mês anterior. Veja a estimativa no Financeiro do RTQuímico e lance no Carnê-Leão Web (e-CAC).", ultimoDiaUtil(hoje), [3 * DIA]),
      recurrence: ["RRULE:FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"],
    });
  }
  for (const c of compromissos) {
    if (c.status === "canceled") continue;
    eventos.push(eventoDoCompromisso(c));
  }
  return eventos;
}
