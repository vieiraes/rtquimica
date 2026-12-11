import { describe, expect, it } from "vitest";
import {
  ANTECEDENCIA_PADRAO_DOS_PRAZOS, ANTECEDENCIAS_DOS_PRAZOS, antecedenciasValidas, chaveDoAviso, depoisDaAntecedencia, itensDosCompromissos, itensDosPrazos,
  JANELA_DO_AVISO_MIN, lembretesDoItem, lembretesDosItens, lembretesVencidos, linkDoItem, linkSeguro, mensagensDaRodada, payloadDoLembrete,
  semRepetidos, type Lembrete,
} from "../../supabase/functions/_shared/lembretes";
import { endpointPermitido, inscricaoVenceu, segredoConfere } from "../../supabase/functions/_shared/push";
import type { CompromissoAgenda } from "../../supabase/functions/_shared/agenda-eventos";

// Brasília é UTC-3 (sem horário de verão desde 2019): 14:00 em Brasília = 17:00Z, 8h = 11:00Z
const compromisso: CompromissoAgenda = {
  id: "ab000001-0000-0000-0000-000000000001", title: "Vistoria na Empresa X", kind: "visit", notes: null, location: "Campinas",
  starts_at: "2026-12-14T17:00:00Z", ends_at: "2026-12-14T19:00:00Z", all_day: false, reminders: [1440, 60], status: "scheduled", client_name: "Empresa X",
};
const min = (n: number) => n * 60_000;
const iso = (s: string) => new Date(s).getTime();

describe("antecedências", () => {
  it("lista válida: inteiros de 0 a 28 dias, sem repetir, do maior para o menor", () => {
    expect(antecedenciasValidas([0, 1440, 1440, 60])).toEqual([1440, 60, 0]);
    expect(antecedenciasValidas([-5, 1.5, "60", 99999, 60])).toEqual([60]);
  });
  it("sem preferência, nulo ou lixo vira o padrão (1 dia antes)", () => {
    expect(antecedenciasValidas(null)).toEqual(ANTECEDENCIA_PADRAO_DOS_PRAZOS);
    expect(antecedenciasValidas(undefined)).toEqual([1440]);
    expect(antecedenciasValidas("1440")).toEqual([1440]);
    expect(antecedenciasValidas([])).toEqual([1440]);
    expect(antecedenciasValidas(["a"])).toEqual([1440]);
  });
  it("lista vazia salva de propósito (não avisar prazos) vale quando pedido", () => {
    expect(antecedenciasValidas([], { vazioVale: true })).toEqual([]);
    expect(antecedenciasValidas(["a"], { vazioVale: true })).toEqual([1440]);
  });
  it("no máximo 6 antecedências", () => {
    expect(antecedenciasValidas([1, 2, 3, 4, 5, 6, 7, 8])).toHaveLength(6);
  });
  it("as opções da tela são válidas e começam por 'no dia'", () => {
    expect(antecedenciasValidas(ANTECEDENCIAS_DOS_PRAZOS.map((a) => a.minutos))).toEqual([10080, 4320, 1440, 0]);
    expect(ANTECEDENCIAS_DOS_PRAZOS[0].rotulo).toBe("No dia, às 8h");
  });
});

describe("compromissos", () => {
  it("cada lembrete do compromisso vira um disparo no fuso de Brasília", () => {
    const l = lembretesDosItens(itensDosCompromissos([compromisso]));
    expect(l.map((x) => [x.antecedencia, x.disparo])).toEqual([[1440, "2026-12-13T17:00:00.000Z"], [60, "2026-12-14T16:00:00.000Z"]]);
    expect(l[0].chave).toBe("compromisso-ab000001-0000-0000-0000-000000000001");
  });

  it("só avisa compromisso agendado: feito e cancelado não", () => {
    expect(itensDosCompromissos([{ ...compromisso, status: "done" }, { ...compromisso, status: "canceled" }])).toHaveLength(0);
  });

  it("sem lembretes no compromisso, não avisa", () => {
    expect(lembretesDosItens(itensDosCompromissos([{ ...compromisso, reminders: [] }]))).toHaveLength(0);
  });

  it("lembrete 'na hora' dispara no início; negativo ou absurdo é ignorado", () => {
    const l = lembretesDosItens(itensDosCompromissos([{ ...compromisso, reminders: [0, -10, 99999] }]));
    expect(l.map((x) => x.disparo)).toEqual(["2026-12-14T17:00:00.000Z"]);
  });

  it("compromisso de dia inteiro: avisa às 8h; minutos e horas viram 'no dia, às 8h' sem duplicar", () => {
    const dia = { ...compromisso, all_day: true, starts_at: "2026-12-15T03:00:00Z", ends_at: "2026-12-15T03:00:00Z", reminders: [1440, 60, 15] };
    const l = lembretesDosItens(itensDosCompromissos([dia]));
    expect(l.map((x) => [x.antecedencia, x.disparo])).toEqual([[1440, "2026-12-14T11:00:00.000Z"], [0, "2026-12-15T11:00:00.000Z"]]);
    expect(l[0].dia).toBe("2026-12-15");
  });

  it("compromisso movido tem outro disparo e outra chave: o aviso vale de novo", () => {
    const antes = lembretesDosItens(itensDosCompromissos([compromisso]));
    const depois = lembretesDosItens(itensDosCompromissos([{ ...compromisso, starts_at: "2026-12-14T18:00:00Z" }]));
    const enviados = new Set(antes.map(chaveDoAviso));
    expect(semRepetidos(depois, enviados)).toHaveLength(2);
    expect(semRepetidos(antes, enviados)).toHaveLength(0);
  });
});

describe("o que vence agora", () => {
  const lembretes = lembretesDosItens(itensDosCompromissos([compromisso]));
  const disparo = iso("2026-12-14T16:00:00Z"); // 1 hora antes

  it("vence no instante do disparo e até a janela", () => {
    expect(lembretesVencidos(lembretes, disparo).map((l) => l.antecedencia)).toEqual([60]);
    expect(lembretesVencidos(lembretes, disparo + min(JANELA_DO_AVISO_MIN - 1))).toHaveLength(1);
  });
  it("antes do disparo não vence", () => {
    expect(lembretesVencidos(lembretes, disparo - 1)).toHaveLength(0);
  });
  it("depois da janela não vence (o agendamento parado não solta aviso velho)", () => {
    expect(lembretesVencidos(lembretes, disparo + min(JANELA_DO_AVISO_MIN))).toHaveLength(0);
    expect(lembretesVencidos(lembretes, disparo + min(120))).toHaveLength(0);
  });
  it("rodadas a cada 5 minutos pegam o aviso uma vez só com a deduplicação", () => {
    const enviados = new Set<string>();
    let total = 0;
    for (let t = disparo - min(10); t <= disparo + min(20); t += min(5)) {
      const novos = semRepetidos(lembretesVencidos(lembretes, t), enviados);
      novos.forEach((l) => enviados.add(chaveDoAviso(l)));
      total += novos.length;
    }
    expect(total).toBe(1);
  });
  it("a chave do aviso é o item mais o horário do disparo em ISO", () => {
    expect(chaveDoAviso(lembretes[1])).toBe("compromisso-ab000001-0000-0000-0000-000000000001|2026-12-14T16:00:00.000Z");
    expect(chaveDoAviso({ chave: "x", disparo: "2026-12-14T13:00:00-03:00" })).toBe("x|2026-12-14T16:00:00.000Z");
  });
});

describe("prazos do sistema", () => {
  const hoje = new Date("2026-12-14T11:00:00Z");
  const servico = {
    id: "f0000001-0000-0000-0000-000000000001", title: "Licença sanitária", status: "active", recurring: false, due_date: "2026-12-30", valid_until: null, client_name: "Rota Sul",
    stages: [
      { id: "e1", name: "Protocolar pedido", status: "doing", due_date: "2026-12-15" },
      { id: "e2", name: "Levantar documentos", status: "done", due_date: "2026-12-15" },
      { id: "e3", name: "Sem prazo", status: "todo", due_date: null },
    ],
  };
  const chaves = (itens: { chave: string }[]) => itens.map((i) => i.chave);
  const base = { hoje, antecedencias: [1440] };

  it("etapa pendente com prazo e prazo do serviço; etapa concluída e sem prazo não", () => {
    expect(chaves(itensDosPrazos({ ...base, servicos: [servico] }))).toEqual(["etapa-e1", "prazo-f0000001-0000-0000-0000-000000000001"]);
  });
  it("serviço recorrente avisa o fim do contrato; proposta, a validade; serviço encerrado não avisa nada", () => {
    const itens = itensDosPrazos({
      ...base,
      servicos: [
        { ...servico, id: "r1", recurring: true, stages: [] },
        { ...servico, id: "p1", status: "proposal", due_date: null, valid_until: "2026-12-20", stages: [] },
        { ...servico, id: "c1", status: "completed" },
      ],
    });
    expect(chaves(itens)).toEqual(["contrato-r1", "proposta-p1"]);
  });
  it("etapa avisa um dia antes, às 8h de Brasília", () => {
    const [l] = lembretesDosItens(itensDosPrazos({ ...base, servicos: [servico] }));
    expect(l.disparo).toBe("2026-12-14T11:00:00.000Z");
    expect(l.dia).toBe("2026-12-15");
  });
  it("cada usuário escolhe a antecedência: no dia, 1, 3 e 7 dias", () => {
    const itens = itensDosPrazos({ hoje, antecedencias: [10080, 4320, 1440, 0], servicos: [{ ...servico, due_date: null, stages: [servico.stages[0]] }] });
    expect(lembretesDosItens(itens).map((l) => l.disparo)).toEqual([
      "2026-12-08T11:00:00.000Z", "2026-12-12T11:00:00.000Z", "2026-12-14T11:00:00.000Z", "2026-12-15T11:00:00.000Z",
    ]);
  });
  it("sem antecedências (não avisar prazos) não gera nada", () => {
    expect(lembretesDosItens(itensDosPrazos({ hoje, antecedencias: [], servicos: [servico] }))).toHaveLength(0);
  });
  it("vigência da RT em vigor avisa; vencida ou cancelada não", () => {
    const rt = { id: "rt1", company_name: "BioLab", document_type: "TRT", document_number: "123", end_date: "2027-01-10", status: "active", created_at: "2026-01-02T10:00:00Z", crq_start_communicated_at: "2026-01-02T12:00:00Z", crq_end_communicated_at: null };
    expect(chaves(itensDosPrazos({ ...base, rts: [rt] }))).toEqual(["vigencia-rt1"]);
    expect(itensDosPrazos({ ...base, rts: [{ ...rt, status: "expired" }] })).toHaveLength(0);
    expect(itensDosPrazos({ ...base, rts: [{ ...rt, status: "canceled", crq_end_communicated_at: "2026-06-01T00:00:00Z" }] })).toHaveLength(0);
  });
  it("comunicação pendente ao CRQ avisa no prazo de 24 h; atrasada já passou do disparo e não avisa de novo", () => {
    const rt = { id: "rt2", company_name: "BioLab", document_type: "TRT", document_number: null, end_date: "2027-06-10", status: "active", created_at: "2026-12-14T15:00:00Z", crq_start_communicated_at: null, crq_end_communicated_at: null };
    const [vigencia, crq] = itensDosPrazos({ hoje: new Date("2026-12-14T15:30:00Z"), antecedencias: [0], rts: [rt] });
    expect(vigencia.chave).toBe("vigencia-rt2");
    expect(crq).toMatchObject({ chave: "crq-rt2", dia: "2026-12-15", titulo: "Comunicar o início ao CRQ: BioLab" });
    const atrasada = itensDosPrazos({ hoje: new Date("2026-12-20T15:00:00Z"), antecedencias: [0], rts: [{ ...rt, end_date: "2030-01-01" }] }).find((i) => i.chave === "crq-rt2")!;
    expect(atrasada.dia).toBe("2026-12-15");
    expect(lembretesVencidos(lembretesDoItem(atrasada), new Date("2026-12-20T11:00:00Z"))).toHaveLength(0);
  });
  it("honorário em aberto avisa com pagador e valor; recebido não", () => {
    const h = { id: "h1", payer_name: "Aqua Pura", description: "Honorários de RT", amount_cents: 150000, due_date: "2026-12-15", paid_on: null };
    const [item] = itensDosPrazos({ ...base, honorarios: [h] });
    expect(item.titulo.replace(/\s/g, " ")).toBe("Receber: Aqua Pura (R$ 1.500,00)");
    expect(itensDosPrazos({ ...base, honorarios: [{ ...h, paid_on: "2026-12-10" }] })).toHaveLength(0);
  });
  it("carnê-leão só para quem recebe no CPF: último dia útil do mês, com o mês seguinte já à vista", () => {
    expect(itensDosPrazos({ ...base })).toHaveLength(0);
    const itens = itensDosPrazos({ ...base, carneLeao: true });
    expect(itens.map((i) => [i.chave, i.dia])).toEqual([["carne-leao-2026-12", "2026-12-31"], ["carne-leao-2027-01", "2027-01-29"]]);
  });
});

describe("texto do aviso", () => {
  const [um, dia] = lembretesDosItens(itensDosCompromissos([compromisso]));
  it("compromisso com horário: título com a antecedência e a hora no corpo", () => {
    const p = payloadDoLembrete(dia);
    expect(p.title).toBe("Vistoria na Empresa X em 1 hora");
    expect(p.body).toBe("14:00 · Visita técnica · Empresa X · Campinas");
    expect(p.link).toBe("/agenda?dia=2026-12-14&abrir=compromisso-ab000001-0000-0000-0000-000000000001");
    expect(p.tag).toBe("rtq-compromisso-ab000001-0000-0000-0000-000000000001-60");
  });
  it("um dia antes: 'amanhã' com a data e a hora", () => {
    const p = payloadDoLembrete(um);
    expect(p.title).toBe("Vistoria na Empresa X amanhã");
    expect(p.body.startsWith("14/12, 14:00")).toBe(true);
  });
  it("na hora: 'começa agora'", () => {
    const [l] = lembretesDosItens(itensDosCompromissos([{ ...compromisso, reminders: [0] }]));
    expect(payloadDoLembrete(l).title).toBe("Vistoria na Empresa X começa agora");
  });
  it("prazo: título do prazo e 'Vence amanhã (data)' com o cliente", () => {
    const [l] = lembretesDosItens(itensDosPrazos({
      hoje: new Date("2026-12-14T11:00:00Z"), antecedencias: [1440],
      servicos: [{ id: "s1", title: "Licença sanitária", status: "active", recurring: false, due_date: null, valid_until: null, client_name: "Rota Sul", stages: [{ id: "e1", name: "Protocolar pedido", status: "doing", due_date: "2026-12-15" }] }],
    }));
    expect(payloadDoLembrete(l)).toMatchObject({ title: "Protocolar pedido", body: "Vence amanhã (15/12) · Rota Sul · Licença sanitária" });
  });
  it("prazo no dia: 'Vence hoje'", () => {
    const [l] = lembretesDosItens(itensDosPrazos({ hoje: new Date("2026-12-14T11:00:00Z"), antecedencias: [0], honorarios: [{ id: "h", payer_name: null, description: "Honorário", amount_cents: 1000, due_date: "2026-12-14", paid_on: null }] }));
    expect(payloadDoLembrete(l).body).toBe("Vence hoje · Honorário");
  });
  it("textos longos são cortados", () => {
    const [l] = lembretesDosItens(itensDosCompromissos([{ ...compromisso, title: "T".repeat(300), notes: null, location: "L".repeat(400), reminders: [60] }]));
    const p = payloadDoLembrete(l);
    expect(p.title.length).toBeLessThanOrEqual(90);
    expect(p.body.length).toBeLessThanOrEqual(180);
  });
  it("antecedência em palavras", () => {
    expect(depoisDaAntecedencia(0, true)).toBe("hoje");
    expect(depoisDaAntecedencia(0, false)).toBe("agora");
    expect(depoisDaAntecedencia(1, false)).toBe("em 1 minuto");
    expect(depoisDaAntecedencia(15, false)).toBe("em 15 minutos");
    expect(depoisDaAntecedencia(60, false)).toBe("em 1 hora");
    expect(depoisDaAntecedencia(120, false)).toBe("em 2 horas");
    expect(depoisDaAntecedencia(90, false)).toBe("em 90 minutos");
    expect(depoisDaAntecedencia(1440, true)).toBe("amanhã");
    expect(depoisDaAntecedencia(4320, true)).toBe("em 3 dias");
  });
});

describe("mensagens de uma rodada", () => {
  const lembrete = (n: number): Lembrete => ({
    chave: `etapa-${n}`, tipo: "etapa", titulo: `Etapa ${n}`, detalhe: "", dia: "2026-12-15", inicio: "2026-12-15T11:00:00.000Z", diaInteiro: true, antecedencia: 1440, disparo: "2026-12-14T11:00:00.000Z",
  });
  it("até 3 avisos vão separados", () => {
    const m = mensagensDaRodada([1, 2, 3].map(lembrete));
    expect(m).toHaveLength(3);
    expect(m[0].payload.title).toBe("Etapa 1");
  });
  it("mais de 3 viram um resumo que abre a Lista no dia", () => {
    const [m] = mensagensDaRodada([1, 2, 3, 4, 5].map(lembrete));
    expect(m.lembretes).toHaveLength(5);
    expect(m.payload).toMatchObject({ title: "5 lembretes da agenda", link: "/agenda?visao=lista&dia=2026-12-15", tag: "rtq-resumo" });
    expect(m.payload.body).toBe("Etapa 1 · Etapa 2 · Etapa 3 e mais 2");
  });
  it("sem lembretes, nenhuma mensagem", () => {
    expect(mensagensDaRodada([])).toEqual([]);
  });
});

describe("links", () => {
  it("o link do item leva ao dia e ao item", () => {
    expect(linkDoItem({ chave: "etapa-e1", dia: "2026-12-15" })).toBe("/agenda?dia=2026-12-15&abrir=etapa-e1");
  });
  it("só rota interna", () => {
    expect(linkSeguro("/agenda?dia=2026-12-15")).toBe("/agenda?dia=2026-12-15");
    for (const ruim of ["//outro.site", "https://outro.site", "/\\outro", "javascript:alert(1)", "", null, undefined]) expect(linkSeguro(ruim)).toBe("/agenda");
  });
});

describe("envio (push.ts)", () => {
  it("endereços de serviços de push conhecidos, só em https", () => {
    expect(endpointPermitido("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(endpointPermitido("https://updates.push.services.mozilla.com/wpush/v2/abc")).toBe(true);
    expect(endpointPermitido("https://web.push.apple.com/abc")).toBe(true);
    expect(endpointPermitido("https://wns2-par02p.notify.windows.com/w/?token=abc")).toBe(true);
  });
  it("qualquer outro endereço é recusado (a inscrição vem do aparelho)", () => {
    expect(endpointPermitido("http://fcm.googleapis.com/fcm/send/abc")).toBe(false);
    expect(endpointPermitido("https://evil.example/fcm.googleapis.com")).toBe(false);
    expect(endpointPermitido("https://fcm.googleapis.com.evil.example/x")).toBe(false);
    expect(endpointPermitido("https://user:senha@fcm.googleapis.com/x")).toBe(false);
    expect(endpointPermitido("http://169.254.169.254/latest/meta-data")).toBe(false);
    expect(endpointPermitido("não é url")).toBe(false);
  });
  it("no local vale qualquer http(s), para o servidor falso dos testes", () => {
    expect(endpointPermitido("http://172.19.0.1:9999/push/1", true)).toBe(true);
    expect(endpointPermitido("ftp://x", true)).toBe(false);
  });
  it("404 e 410 são inscrição vencida; o resto não", () => {
    expect([404, 410].every(inscricaoVenceu)).toBe(true);
    expect([200, 201, 400, 401, 413, 429, 500, 503].some(inscricaoVenceu)).toBe(false);
  });
  it("segredo confere só quando igual", () => {
    expect(segredoConfere("abc123", "abc123")).toBe(true);
    expect(segredoConfere("abc123", "abc124")).toBe(false);
    expect(segredoConfere("abc", "abc123")).toBe(false);
    expect(segredoConfere(null, "abc")).toBe(false);
    expect(segredoConfere("abc", "")).toBe(false);
  });
});
