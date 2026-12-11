import { describe, expect, it } from "vitest";
import { comunicacaoCrqPendente, diaDeBrasilia, eventoDoCompromisso, eventosDaAgenda, horaDeBrasilia, instanteDeBrasilia, somarDias, ultimoDiaUtil } from "../../supabase/functions/_shared/agenda-eventos";

const rt = { id: "d1111111-1111-1111-1111-111111111111", company_name: "BioLab Análises", document_type: "TRT", document_number: "TRT-2026-0182", end_date: "2027-01-10", status: "active" };
const honorario = { id: "0f0e0d0c-0b0a-0908-0706-050403020100", payer_name: "Aqua Pura", description: "Honorários de RT", amount_cents: 150000, due_date: "2026-11-05", paid_on: null };
const userId = "22222222-2222-2222-2222-222222222222";

describe("eventos da agenda do Google", () => {
  it("vencimento da RT vira evento de dia inteiro com lembretes de 28 e 7 dias", () => {
    const [e] = eventosDaAgenda({ rts: [rt], honorarios: [], carneLeao: false, userId });
    expect(e.summary).toBe("Vence a TRT da BioLab Análises");
    expect(e.start).toEqual({ date: "2027-01-10" });
    expect(e.end).toEqual({ date: "2027-01-11" });
    expect(e.reminders.overrides.map((r) => r.minutes)).toEqual([40320, 10080]);
  });

  it("ids aceitos pelo Google (só a-v e 0-9) e fixos: sincronizar de novo não duplica", () => {
    const a = eventosDaAgenda({ rts: [rt], honorarios: [honorario], carneLeao: true, userId });
    const b = eventosDaAgenda({ rts: [rt], honorarios: [honorario], carneLeao: true, userId });
    expect(a.map((e) => e.id)).toEqual(b.map((e) => e.id));
    for (const e of a) expect(e.id).toMatch(/^[a-v0-9]{5,1024}$/);
  });

  it("honorário recebido, RT vencida ou cancelada (com o CRQ comunicado) não entram", () => {
    const eventos = eventosDaAgenda({
      // (com o CRQ já comunicado: a comunicação pendente tem evento próprio)
      rts: [{ ...rt, status: "expired", crq_start_communicated_at: "2026-01-02T00:00:00Z" }, { ...rt, id: "d2222222-2222-2222-2222-222222222222", status: "canceled", crq_start_communicated_at: "2026-01-02T00:00:00Z", crq_end_communicated_at: "2026-06-02T00:00:00Z" }],
      honorarios: [{ ...honorario, paid_on: "2026-11-01" }],
      carneLeao: false,
      userId,
    });
    expect(eventos).toHaveLength(0);
  });

  it("honorário em aberto mostra pagador e valor", () => {
    const [e] = eventosDaAgenda({ rts: [], honorarios: [honorario], carneLeao: false, userId });
    expect(e.summary.replace(/\s/g, " ")).toBe("Receber: Aqua Pura (R$ 1.500,00)");
  });

  it("carnê-leão é uma série mensal no último dia útil, só para quem recebe no CPF", () => {
    expect(eventosDaAgenda({ rts: [], honorarios: [], carneLeao: false, userId })).toHaveLength(0);
    const [e] = eventosDaAgenda({ rts: [], honorarios: [], carneLeao: true, userId, hoje: new Date("2026-05-10T12:00:00Z") });
    expect(e.recurrence).toEqual(["RRULE:FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"]);
    expect(e.start).toEqual({ date: "2026-05-29" }); // 31/05/2026 é domingo
    expect(ultimoDiaUtil(new Date("2026-10-24T12:00:00Z"))).toBe("2026-10-30");
  });

  const servico = {
    id: "f0000001-0000-0000-0000-000000000001", title: "Licença sanitária: Rota Sul", status: "active", recurring: false, due_date: "2026-12-30", valid_until: null, client_name: "Rota Sul",
    stages: [
      { id: "e1111111-0000-0000-0000-000000000001", name: "Protocolar pedido", status: "doing", due_date: "2026-12-15" },
      { id: "e1111111-0000-0000-0000-000000000002", name: "Levantar documentos", status: "done", due_date: "2026-12-01" },
      { id: "e1111111-0000-0000-0000-000000000003", name: "Acompanhar inspeção", status: "todo", due_date: null },
    ],
  };
  const compromisso = {
    id: "ab000001-0000-0000-0000-000000000001", title: "Visita técnica mensal", kind: "visit", notes: "Conferir reagentes.", location: "Campinas",
    starts_at: "2026-12-12T12:00:00Z", ends_at: "2026-12-12T14:00:00Z", all_day: false, reminders: [1440, 60], status: "scheduled", client_name: "BioLab",
  };

  it("prazos de etapa aberta e do serviço não recorrente entram; etapa concluída ou sem prazo não", () => {
    const eventos = eventosDaAgenda({ rts: [], honorarios: [], carneLeao: false, userId, servicos: [servico] });
    expect(eventos.map((e) => e.summary)).toEqual(["Prazo da etapa: Protocolar pedido", "Prazo do serviço: Licença sanitária: Rota Sul"]);
    expect(eventos[0].start).toEqual({ date: "2026-12-15" });
  });

  it("recorrente vira fim de contrato; proposta entra pela validade; concluído e cancelado não entram", () => {
    const eventos = eventosDaAgenda({
      rts: [], honorarios: [], carneLeao: false, userId,
      servicos: [
        { ...servico, recurring: true, stages: [] },
        { ...servico, id: "f0000001-0000-0000-0000-000000000002", status: "proposal", valid_until: "2026-12-20", stages: [] },
        { ...servico, id: "f0000001-0000-0000-0000-000000000003", status: "done" },
        { ...servico, id: "f0000001-0000-0000-0000-000000000004", status: "canceled" },
      ],
    });
    expect(eventos.map((e) => e.summary)).toEqual(["Fim do contrato: Licença sanitária: Rota Sul", "Validade da proposta: Licença sanitária: Rota Sul"]);
  });

  it("comunicação ao CRQ: início 24 h depois do cadastro (atrasada aparece hoje); encerramento aparece hoje", () => {
    expect(comunicacaoCrqPendente({ status: "pending", created_at: "2026-12-10T15:00:00Z", crq_start_communicated_at: null }, "2026-12-10"))
      .toEqual({ tipo: "inicio", dia: "2026-12-11", prazo: "2026-12-11", atrasada: false });
    expect(comunicacaoCrqPendente({ status: "pending", created_at: "2026-12-01T15:00:00Z", crq_start_communicated_at: null }, "2026-12-10"))
      .toEqual({ tipo: "inicio", dia: "2026-12-10", prazo: "2026-12-02", atrasada: true });
    expect(comunicacaoCrqPendente({ status: "active", created_at: "2026-12-01T15:00:00Z", crq_start_communicated_at: "2026-12-01T16:00:00Z" }, "2026-12-10")).toBeNull();
    expect(comunicacaoCrqPendente({ status: "canceled", crq_start_communicated_at: "2026-12-01T16:00:00Z", crq_end_communicated_at: null }, "2026-12-10")?.dia).toBe("2026-12-10");
    const [e] = eventosDaAgenda({ rts: [{ ...rt, status: "canceled", created_at: "2026-01-01T00:00:00Z", crq_start_communicated_at: "2026-01-01T00:00:00Z" }], honorarios: [], carneLeao: false, userId, hoje: new Date("2026-12-10T12:00:00Z") });
    expect(e.summary).toBe("Comunicar o encerramento da RT ao CRQ: BioLab Análises");
  });

  it("compromisso com horário vai no fuso de Brasília, com local e os lembretes do químico", () => {
    const e = eventoDoCompromisso(compromisso);
    expect(e.id).toBe("cpab000001000000000000000000000001");
    expect(e.start).toEqual({ dateTime: "2026-12-12T09:00:00", timeZone: "America/Sao_Paulo" });
    expect(e.end).toEqual({ dateTime: "2026-12-12T11:00:00", timeZone: "America/Sao_Paulo" });
    expect(e.location).toBe("Campinas");
    expect(e.reminders.overrides.map((r) => r.minutes)).toEqual([1440, 60]);
    expect(e.transparency).toBe("opaque");
  });

  it("compromisso de dia inteiro vai com o fim no dia seguinte; cancelado sai da agenda", () => {
    const e = eventoDoCompromisso({ ...compromisso, all_day: true, starts_at: "2026-12-19T03:00:00Z", ends_at: "2026-12-19T03:00:00Z", reminders: [0] });
    expect(e.start).toEqual({ date: "2026-12-19" });
    expect(e.end).toEqual({ date: "2026-12-20" });
    expect(eventosDaAgenda({ rts: [], honorarios: [], carneLeao: false, userId, compromissos: [{ ...compromisso, status: "canceled" }] })).toHaveLength(0);
  });

  it("ids de todos os tipos novos são aceitos pelo Google e fixos", () => {
    const tudo = () => eventosDaAgenda({
      rts: [{ ...rt, status: "pending", created_at: "2026-12-10T15:00:00Z", crq_start_communicated_at: null }], honorarios: [honorario], carneLeao: true, userId,
      servicos: [servico, { ...servico, id: "f0000001-0000-0000-0000-000000000009", status: "proposal", valid_until: "2026-12-20" }], compromissos: [compromisso],
    });
    const a = tudo();
    expect(a.map((e) => e.id)).toEqual(tudo().map((e) => e.id));
    expect(new Set(a.map((e) => e.id)).size).toBe(a.length);
    for (const e of a) expect(e.id).toMatch(/^[a-v0-9]{5,1024}$/);
  });

  it("horário de Brasília: ida e volta entre instante e hora de parede", () => {
    expect(horaDeBrasilia("2026-12-12T12:00:00Z")).toBe("2026-12-12T09:00:00");
    expect(diaDeBrasilia("2026-12-12T02:30:00Z")).toBe("2026-12-11");
    expect(instanteDeBrasilia("2026-12-12T09:00")).toBe("2026-12-12T12:00:00.000Z");
    expect(instanteDeBrasilia("2026-12-19")).toBe("2026-12-19T03:00:00.000Z");
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
});
