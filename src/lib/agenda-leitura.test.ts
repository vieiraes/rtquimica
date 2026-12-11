import { describe, expect, it } from "vitest";
import { eventoDoCompromisso, eventosDaAgenda, idDoEventoDoCompromisso, RODAPES_ANTIGOS, type EventoGoogle } from "../../supabase/functions/_shared/agenda-eventos";
import {
  dadosDoEvento, decidirAcao, decidirLeitura, diaDoEvento, ehIdDoRtquimico, lerMudancas, mesmoConteudo, observacoesDaDescricao, partesDoId,
  textoDaDescricao, textoMudancaDePrazo, type CompromissoDaLeitura, type ContextoLeitura, type EventoRecebido,
} from "../../supabase/functions/_shared/agenda-leitura";

const userId = "22222222-2222-2222-2222-222222222222";
const rt = { id: "d1111111-1111-1111-1111-111111111111", company_name: "BioLab Análises", document_type: "TRT", document_number: "TRT-2026-0182", end_date: "2027-01-10", status: "active", crq_start_communicated_at: "2026-01-02T00:00:00Z" };
const honorario = { id: "0f0e0d0c-0b0a-0908-0706-050403020100", payer_name: "Aqua Pura", description: "Honorários de RT", amount_cents: 150000, due_date: "2026-12-20", paid_on: null };
const servico = {
  id: "f1111111-0000-0000-0000-000000000001", title: "Licença de operação", status: "active", recurring: false, due_date: "2026-12-30", valid_until: null, client_name: "Aqua Pura",
  stages: [{ id: "e1111111-0000-0000-0000-000000000001", name: "Protocolar no órgão", status: "todo", due_date: "2026-12-15" }],
};
const contrato = { ...servico, id: "f1111111-0000-0000-0000-000000000002", title: "Monitoramento mensal", recurring: true, stages: [] };
const compromisso: CompromissoDaLeitura = {
  id: "ab000001-0000-0000-0000-000000000001", title: "Visita técnica mensal", kind: "visit", notes: "Levar o checklist.", location: "Rua A, 10",
  starts_at: "2026-12-14T12:00:00.000Z", ends_at: "2026-12-14T13:30:00.000Z", all_day: false, reminders: [1440, 60], status: "scheduled",
  client_name: "Aqua Pura", google_event_id: "cpab000001000000000000000000000001", origin: "rtquimico", updated_at: "2026-12-10T10:00:00.000Z",
};
const DEPOIS = "2026-12-11T15:00:00.000Z";
const ANTES = "2026-12-01T15:00:00.000Z";
const hoje = new Date("2026-12-11T15:00:00Z");

function contexto(compromissos: CompromissoDaLeitura[] = [compromisso]): ContextoLeitura {
  const desejados = eventosDaAgenda({ rts: [rt], honorarios: [honorario], carneLeao: true, userId, servicos: [servico, contrato], compromissos, hoje });
  return {
    desejados: new Map(desejados.map((e) => [e.id, e])),
    compromissos,
    etapas: new Map([["e1111111-0000-0000-0000-000000000001", { id: "e1111111-0000-0000-0000-000000000001", nome: "Protocolar no órgão", servicoId: servico.id, clienteId: "c1", due_date: "2026-12-15", updated_at: "2026-12-05T10:00:00Z" }]]),
    servicos: new Map([[servico.id, { id: servico.id, nome: servico.title, servicoId: servico.id, clienteId: "c1", due_date: "2026-12-30", updated_at: "2026-12-05T10:00:00Z", inicio: "2026-12-01" }]]),
  };
}

/** O evento como o Google devolve o que gravamos: dateTime com o fuso no texto, sem transparência "opaque". */
function comoGoogleDevolve(e: EventoGoogle, extra: Partial<EventoRecebido> = {}): EventoRecebido {
  const quando = (q: EventoGoogle["start"]) => ("date" in q ? { date: q.date } : { dateTime: `${q.dateTime}-03:00`, timeZone: q.timeZone });
  return { id: e.id, status: "confirmed", summary: e.summary, description: e.description, location: e.location, start: quando(e.start), end: quando(e.end), reminders: e.reminders, recurrence: e.recurrence, updated: DEPOIS, ...extra };
}
const desejado = (ctx: ContextoLeitura, prefixo: string) => [...ctx.desejados.values()].find((e) => e.id.startsWith(prefixo))!;

describe("ids dos eventos", () => {
  it("reconhece os ids do RTQuímico e devolve o uuid com hífens", () => {
    expect(partesDoId("et" + "e1111111000000000000000000000001")).toEqual({ prefixo: "et", uuid: "e1111111-0000-0000-0000-000000000001" });
    expect(partesDoId(idDoEventoDoCompromisso(compromisso.id))?.prefixo).toBe("cp");
    expect(partesDoId("carneleao22222222222222222222222222222222")?.prefixo).toBe("carneleao");
    expect(ehIdDoRtquimico("crqd1111111111111111111111111111111")).toBe(true);
    // Id que o Google dá a um evento criado lá
    expect(ehIdDoRtquimico("7k2m4o1q3s5u7v9b0d2f4h6j8l")).toBe(false);
    expect(ehIdDoRtquimico("carneleao22222222222222222222222222222222_20261231")).toBe(false);
  });
});

describe("laço: o que o RTQuímico gravou não volta como mudança", () => {
  it("todos os eventos gravados, como o Google devolve, são ignorados", () => {
    const ctx = contexto();
    const { acoes, mudancas, desfeitas } = decidirLeitura([...ctx.desejados.values()].map((e) => comoGoogleDevolve(e)), ctx);
    expect(acoes.every((a) => a.tipo === "ignorar")).toBe(true);
    expect(mudancas).toBe(0);
    expect(desfeitas).toBe(0);
  });

  it("descrição que o Google Agenda na web passou para HTML é o mesmo conteúdo", () => {
    const e = eventoDoCompromisso(compromisso);
    const html = e.description.split("\n\n").map((p) => p.replace(/&/g, "&amp;")).join("<br><br>");
    expect(textoDaDescricao(html)).toBe(e.description);
    expect(mesmoConteudo(comoGoogleDevolve(e, { description: html }), e)).toBe(true);
  });

  it("mesmo horário escrito em outro fuso é o mesmo instante", () => {
    const e = eventoDoCompromisso(compromisso);
    expect(mesmoConteudo(comoGoogleDevolve(e, { start: { dateTime: "2026-12-14T12:00:00Z" }, end: { dateTime: "2026-12-14T10:30:00-03:00" } }), e)).toBe(true);
    expect(mesmoConteudo(comoGoogleDevolve(e, { start: { dateTime: "2026-12-14T09:00:00Z" } }), e)).toBe(false);
  });

  it("lembretes em outra ordem são iguais; lembrete padrão do Google não", () => {
    const e = eventoDoCompromisso(compromisso);
    expect(mesmoConteudo(comoGoogleDevolve(e, { reminders: { useDefault: false, overrides: [{ minutes: 60 }, { minutes: 1440 }] } }), e)).toBe(true);
    expect(mesmoConteudo(comoGoogleDevolve(e, { reminders: { useDefault: true } }), e)).toBe(false);
  });
});

describe("compromissos (A4: livres no Google)", () => {
  const evento = () => comoGoogleDevolve(eventoDoCompromisso(compromisso));

  it("horário mudado no Google muda o compromisso, em horário de Brasília", () => {
    const a = decidirAcao({ ...evento(), start: { dateTime: "2026-12-15T14:00:00-03:00", timeZone: "America/Sao_Paulo" }, end: { dateTime: "2026-12-15T16:00:00-03:00" } }, contexto());
    expect(a.tipo).toBe("atualizar_compromisso");
    if (a.tipo !== "atualizar_compromisso") return;
    expect(a.compromissoId).toBe(compromisso.id);
    expect(a.dados).toMatchObject({ starts_at: "2026-12-15T17:00:00.000Z", ends_at: "2026-12-15T19:00:00.000Z", all_day: false, title: "Visita técnica mensal", notes: "Levar o checklist.", location: "Rua A, 10" });
  });

  it("título, local e observações mudados no Google: as observações saem sem o cabeçalho e o rodapé do RTQuímico", () => {
    const e = eventoDoCompromisso(compromisso);
    const descricao = e.description.replace("Levar o checklist.", "Levar o checklist e o medidor de pH.");
    const a = decidirAcao({ ...evento(), summary: "Visita técnica extra", location: "Rua B, 20", description: descricao }, contexto());
    expect(a).toMatchObject({ tipo: "atualizar_compromisso", dados: { title: "Visita técnica extra", location: "Rua B, 20", notes: "Levar o checklist e o medidor de pH." } });
  });

  it("vira dia inteiro no Google: guarda a meia-noite de Brasília do primeiro e do último dia", () => {
    const a = decidirAcao({ ...evento(), start: { date: "2026-12-14" }, end: { date: "2026-12-16" } }, contexto());
    expect(a).toMatchObject({ tipo: "atualizar_compromisso", dados: { all_day: true, starts_at: "2026-12-14T03:00:00.000Z", ends_at: "2026-12-15T03:00:00.000Z" } });
  });

  it("se o RTQuímico mudou depois da última gravação no Google, vale o RTQuímico (o evento é regravado)", () => {
    const a = decidirAcao({ ...evento(), summary: "Título velho", updated: ANTES }, contexto());
    expect(a.tipo).toBe("regravar");
  });

  it("apagar no Google cancela o compromisso (a linha fica); já cancelado é ignorado", () => {
    expect(decidirAcao({ id: compromisso.google_event_id!, status: "cancelled", updated: DEPOIS }, contexto())).toEqual({ tipo: "cancelar_compromisso", eventoId: compromisso.google_event_id, compromissoId: compromisso.id });
    expect(decidirAcao({ id: compromisso.google_event_id!, status: "cancelled", updated: DEPOIS }, contexto([{ ...compromisso, status: "canceled" }])).tipo).toBe("ignorar");
  });

  it("evento de volta no Google (Desfazer) reabre o compromisso cancelado; cancelado depois no RTQuímico continua cancelado", () => {
    const cancelado = { ...compromisso, status: "canceled" as const, updated_at: ANTES };
    expect(decidirAcao({ ...evento(), updated: DEPOIS }, contexto([cancelado]))).toMatchObject({ tipo: "reabrir_compromisso", compromissoId: compromisso.id, dados: { title: "Visita técnica mensal", notes: "Levar o checklist." } });
    expect(decidirAcao({ ...evento(), updated: ANTES }, contexto([{ ...cancelado, updated_at: DEPOIS }])).tipo).toBe("ignorar");
  });

  it("só o rodapé antigo mudou: não mexe no compromisso, só regrava o evento", () => {
    const e = eventoDoCompromisso(compromisso);
    const antigo = e.description.split("\n\n").slice(0, -1).concat(RODAPES_ANTIGOS[0]).join("\n\n");
    expect(decidirAcao({ ...evento(), description: antigo }, contexto())).toMatchObject({ tipo: "regravar", motivo: "só a forma do evento mudou" });
  });

  it("compromisso que nasceu no Google é achado pelo id do Google", () => {
    const doGoogle: CompromissoDaLeitura = { ...compromisso, id: "ab000001-0000-0000-0000-000000000009", origin: "google", google_event_id: "7k2m4o1q3s5u7v9b0d2f4h6j8l", kind: "other" };
    const e = comoGoogleDevolve(eventoDoCompromisso(doGoogle));
    expect(e.id).toBe("7k2m4o1q3s5u7v9b0d2f4h6j8l");
    expect(decidirAcao(e, contexto([doGoogle])).tipo).toBe("ignorar");
    expect(decidirAcao({ ...e, summary: "Reunião com o cliente" }, contexto([doGoogle]))).toMatchObject({ tipo: "atualizar_compromisso", compromissoId: doGoogle.id });
  });

  it("evento novo criado no Google vira compromisso (tipo Outro fica para quem grava), com horário ou de dia inteiro", () => {
    const comHorario = decidirAcao({ id: "novo1", status: "confirmed", summary: "Reunião no sindicato", description: "Pauta: <b>NR-20</b>", start: { dateTime: "2026-12-18T09:00:00-03:00" }, end: { dateTime: "2026-12-18T10:00:00-03:00" }, updated: DEPOIS }, contexto());
    expect(comHorario).toMatchObject({ tipo: "criar_compromisso", eventoId: "novo1", dados: { title: "Reunião no sindicato", notes: "Pauta: NR-20", starts_at: "2026-12-18T12:00:00.000Z", ends_at: "2026-12-18T13:00:00.000Z", all_day: false, reminders: [1440, 60] } });
    const diaInteiro = decidirAcao({ id: "novo2", summary: "Feira", start: { date: "2026-12-20" }, end: { date: "2026-12-21" }, reminders: { useDefault: false, overrides: [{ minutes: 30 }] } }, contexto());
    expect(diaInteiro).toMatchObject({ tipo: "criar_compromisso", dados: { all_day: true, starts_at: "2026-12-20T03:00:00.000Z", ends_at: "2026-12-20T03:00:00.000Z", reminders: [30], location: null, notes: null } });
  });

  it("título curto demais ganha um título padrão; evento repetido ou apagado criado no Google fica só no Google", () => {
    expect(decidirAcao({ id: "novo3", summary: "x", start: { date: "2026-12-20" }, end: { date: "2026-12-21" } }, contexto())).toMatchObject({ dados: { title: "Compromisso do Google" } });
    expect(decidirAcao({ id: "novo4", summary: "Toda segunda", recurrence: ["RRULE:FREQ=WEEKLY"], start: { date: "2026-12-14" }, end: { date: "2026-12-15" } }, contexto()).tipo).toBe("ignorar");
    expect(decidirAcao({ id: "novo5", status: "cancelled" }, contexto()).tipo).toBe("ignorar");
    expect(decidirAcao({ id: "novo4_20261221", recurringEventId: "novo4", summary: "Toda segunda" }, contexto()).tipo).toBe("ignorar");
  });
});

describe("prazo de etapa e do serviço (A4: a data muda pelo Google; apagar não apaga)", () => {
  it("data da etapa mudada no Google muda o prazo", () => {
    const ctx = contexto();
    const e = desejado(ctx, "et");
    expect(decidirAcao(comoGoogleDevolve(e, { start: { date: "2026-12-18" }, end: { date: "2026-12-19" } }), ctx)).toEqual({
      tipo: "mudar_prazo", eventoId: e.id, alvo: "etapa", id: "e1111111-0000-0000-0000-000000000001", nome: "Protocolar no órgão", servicoId: servico.id, clienteId: "c1", de: "2026-12-15", para: "2026-12-18",
    });
  });

  it("arrastado para um horário: vale o dia em Brasília (23h30 de Brasília já é o dia seguinte em UTC)", () => {
    expect(diaDoEvento({ dateTime: "2026-12-17T02:30:00Z" })).toBe("2026-12-16");
    const ctx = contexto();
    const e = desejado(ctx, "et");
    expect(decidirAcao(comoGoogleDevolve(e, { start: { dateTime: "2026-12-16T23:30:00-03:00" }, end: { dateTime: "2026-12-17T00:30:00-03:00" } }), ctx)).toMatchObject({ tipo: "mudar_prazo", para: "2026-12-16" });
  });

  it("apagar no Google não apaga o prazo; mudar só o título é desfeito; igual é ignorado", () => {
    const ctx = contexto();
    const e = desejado(ctx, "et");
    expect(decidirAcao({ id: e.id, status: "cancelled", updated: DEPOIS }, ctx).tipo).toBe("regravar");
    expect(decidirAcao(comoGoogleDevolve(e, { summary: "Outro nome" }), ctx).tipo).toBe("regravar");
    expect(decidirAcao(comoGoogleDevolve(e), ctx).tipo).toBe("ignorar");
  });

  it("prazo que mudou no RTQuímico depois da gravação: vale o RTQuímico", () => {
    const ctx = contexto();
    const e = desejado(ctx, "et");
    expect(decidirAcao(comoGoogleDevolve(e, { start: { date: "2026-12-18" }, end: { date: "2026-12-19" }, updated: ANTES }), ctx).tipo).toBe("regravar");
  });

  it("prazo do serviço muda pelo Google, mas não para antes do início", () => {
    const ctx = contexto();
    const e = desejado(ctx, "sv");
    expect(decidirAcao(comoGoogleDevolve(e, { start: { date: "2027-01-05" }, end: { date: "2027-01-06" } }), ctx)).toMatchObject({ tipo: "mudar_prazo", alvo: "servico", de: "2026-12-30", para: "2027-01-05" });
    expect(decidirAcao(comoGoogleDevolve(e, { start: { date: "2026-11-20" }, end: { date: "2026-11-21" } }), ctx)).toMatchObject({ tipo: "regravar", motivo: "o prazo não pode ser antes do início do serviço" });
  });

  it("histórico do serviço diz que foi pelo Google Agenda", () => {
    expect(textoMudancaDePrazo({ tipo: "etapa", nome: "Protocolar", de: "2026-12-15", para: "2026-12-18", origem: "google" }))
      .toBe('Prazo da etapa "Protocolar" mudou de 15/12/2026 para 18/12/2026 (pelo Google Agenda).');
  });
});

describe("prazos que só mudam no RTQuímico (vigência, CRQ, honorários, proposta, carnê-leão, fim de contrato)", () => {
  it("mudado ou apagado no Google é desfeito", () => {
    const ctx = contexto();
    for (const prefixo of ["rt", "fin", "ct", "carneleao"]) {
      const e = desejado(ctx, prefixo);
      expect(decidirAcao(comoGoogleDevolve(e, { start: { date: "2027-02-01" }, end: { date: "2027-02-02" } }), ctx)).toMatchObject({ tipo: "regravar", motivo: "este prazo só muda no RTQuímico" });
      expect(decidirAcao({ id: e.id, status: "cancelled", updated: DEPOIS }, ctx).tipo).toBe("regravar");
    }
  });

  it("evento de item que saiu da agenda (etapa concluída, honorário recebido) é ignorado: a gravação apaga", () => {
    expect(decidirAcao({ id: "fin" + "00000000000000000000000000000000", status: "cancelled" }, contexto()).tipo).toBe("ignorar");
    expect(decidirAcao({ id: "et" + "99999999999999999999999999999999", summary: "Prazo da etapa: velha", start: { date: "2026-12-01" } }, contexto()).tipo).toBe("ignorar");
  });

  it("ocorrência do carnê-leão mexida no Google volta para o dia original", () => {
    const ctx = contexto();
    const serie = desejado(ctx, "carneleao");
    const a = decidirAcao({ id: `${serie.id}_20261231`, recurringEventId: serie.id, originalStartTime: { date: "2026-12-31" }, summary: serie.summary, start: { date: "2027-01-04" }, end: { date: "2027-01-05" } }, ctx);
    expect(a.tipo).toBe("regravar_ocorrencia");
    if (a.tipo !== "regravar_ocorrencia") return;
    expect(a.evento).toMatchObject({ id: `${serie.id}_20261231`, start: { date: "2026-12-31" }, end: { date: "2027-01-01" }, status: "confirmed", summary: serie.summary });
    expect(a.evento.recurrence).toBeUndefined();
  });

  it("decidirLeitura conta mudanças e desfeitas", () => {
    const ctx = contexto();
    const r = decidirLeitura([
      { id: "novo1", summary: "Reunião", start: { date: "2026-12-20" }, end: { date: "2026-12-21" } },
      { id: desejado(ctx, "rt").id, status: "cancelled" },
      comoGoogleDevolve(desejado(ctx, "fin")),
    ], ctx);
    expect(r.mudancas).toBe(1);
    expect(r.desfeitas).toBe(1);
  });
});

describe("observações e dados do evento", () => {
  it("tira cabeçalho e rodapés, guarda o resto", () => {
    expect(observacoesDaDescricao("Visita técnica · Aqua Pura\n\nLevar EPI.\n\nCompromisso do RTQuímico: o que você mudar aqui também muda lá.", "Visita técnica · Aqua Pura")).toBe("Levar EPI.");
    expect(observacoesDaDescricao("")).toBeNull();
  });

  it("fim antes do início vira o próprio início", () => {
    expect(dadosDoEvento({ id: "x", summary: "Teste", start: { dateTime: "2026-12-18T10:00:00-03:00" }, end: { dateTime: "2026-12-18T09:00:00-03:00" } })).toMatchObject({ starts_at: "2026-12-18T13:00:00.000Z", ends_at: "2026-12-18T13:00:00.000Z" });
    expect(dadosDoEvento({ id: "x", summary: "Sem data" })).toBeNull();
  });
});

describe("leitura incremental (cliente HTTP falso, sem o Google)", () => {
  const base = "https://google.test/calendars/c/events";
  function falso(respostas: Record<string, { status: number; corpo?: unknown }>) {
    const pedidos: string[] = [];
    const pedir = async (url: string) => {
      pedidos.push(url);
      const chave = Object.keys(respostas).find((k) => url.includes(k));
      const r = chave ? respostas[chave] : { status: 500, corpo: { erro: "inesperado" } };
      return new Response(JSON.stringify(r.corpo ?? {}), { status: r.status });
    };
    return { pedir, pedidos };
  }

  it("com syncToken lê só as mudanças, página por página, e devolve o token novo", async () => {
    const { pedir, pedidos } = falso({
      "syncToken=t1&pageToken=p2": { status: 200, corpo: { items: [{ id: "b" }], nextSyncToken: "t2" } },
      "syncToken=t1": { status: 200, corpo: { items: [{ id: "a", status: "cancelled" }], nextPageToken: "p2" } },
    });
    const r = await lerMudancas(pedir, base, "t1");
    expect(r).toEqual({ eventos: [{ id: "a", status: "cancelled" }, { id: "b" }], syncToken: "t2", completa: false });
    expect(pedidos.every((u) => u.includes("showDeleted=true"))).toBe(true);
  });

  it("410 Gone: recomeça com a leitura completa", async () => {
    const { pedir, pedidos } = falso({
      "syncToken=velho": { status: 410 },
      "maxResults=2500&": { status: 200, corpo: { items: [{ id: "a" }], nextSyncToken: "novo" } },
    });
    const r = await lerMudancas(pedir, base, "velho");
    expect(r).toEqual({ eventos: [{ id: "a" }], syncToken: "novo", completa: true });
    expect(pedidos).toHaveLength(2);
    expect(pedidos[1]).not.toContain("syncToken");
  });

  it("agenda apagada no Google (404) e erro do Google viram erro com mensagem", async () => {
    await expect(lerMudancas(falso({ "maxResults": { status: 404 } }).pedir, base, null)).rejects.toThrow("a agenda RTQuímico foi apagada no Google");
    await expect(lerMudancas(falso({ "maxResults": { status: 403, corpo: { erro: "quota" } } }).pedir, base, null)).rejects.toThrow("HTTP 403");
  });
});
