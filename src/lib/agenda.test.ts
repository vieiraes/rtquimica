import { describe, expect, it } from "vitest";
import {
  andarPeriodo, compromissoMovido, horarioDoItem, intervaloDaVisao, itensDaAgenda, listaPorDia, periodoDoFormulario, rotuloDoDia, rotuloDoPeriodo,
  rotuloLembrete, textoDoDiario, textoMudancaDePrazo, urlDaVisao, visaoDaUrl, categoriaDoDiario,
} from "./agenda";
import type { Compromisso, Etapa, Projeto, RT, TechnicalAction } from "../types";

const HOJE = "2026-12-11";
const etapa = (id: string, nome: string, status: Etapa["status"], prazo: string | null): Etapa =>
  ({ id, projetoId: "p1", posicao: 1, nome, status, prazo, motivoTrava: null, travadaEm: null, concluidaEm: null, observacoes: null });
const projeto = (extra: Partial<Projeto>): Projeto => ({
  id: "p1", clienteId: "c1", servicoId: "s1", responsavelId: null, titulo: "Licença sanitária", recorrente: false, status: "active", valor: null, cobranca: null,
  inicio: "2026-11-01", prazo: null, concluidoEm: null, canceladoEm: null, observacoes: null, escopo: null, condicoes: null, validade: null, propostaEm: null,
  aceitaEm: null, recusadaEm: null, motivoRecusa: null, criadoEm: "2026-11-01T10:00:00Z", etapas: [], ...extra,
});
const clientes = [{ id: "c1", nome: "Rota Sul Transportes Ltda", nomeFantasia: "Rota Sul" }];
const rt = (extra: Partial<RT>): RT => ({
  id: "r1", empresa: "BioLab", cnpj: "", documento: "TRT", numero: "TRT-1", inicio: "", vigencia: "", status: "Ativa", regional: "CRQ-IV", progresso: null,
  vigenciaIso: "2027-01-10", criadoEm: "2026-01-01T12:00:00Z", crqInicioEm: "2026-01-01T13:00:00Z", servicoId: "srt", ...extra,
});
const compromisso = (extra: Partial<Compromisso>): Compromisso => ({
  id: "cp1", responsavelId: "u1", clienteId: "c1", projetoId: null, titulo: "Visita técnica mensal", tipo: "visit", observacoes: null, local: "Campinas",
  inicio: "2026-12-12T12:00:00.000Z", fim: "2026-12-12T14:00:00.000Z", diaInteiro: false, lembretes: [1440, 60], status: "scheduled",
  acaoId: null, googleEventId: null, origem: "rtquimico", ...extra,
});
const base = { de: "2026-12-01", ate: "2026-12-31", hoje: HOJE, clientes };

describe("itens da Agenda", () => {
  it("etapa aberta com prazo e prazo do serviço não recorrente entram e se arrastam; etapa concluída não entra", () => {
    const itens = itensDaAgenda({ ...base, projetos: [projeto({ prazo: "2026-12-30", etapas: [etapa("e1", "Protocolar", "doing", "2026-12-09"), etapa("e2", "Levantar", "done", "2026-12-01")] })] });
    expect(itens.map((i) => [i.tipo, i.inicio, i.arrastavel, i.vencido])).toEqual([["etapa", "2026-12-09", true, true], ["prazo", "2026-12-30", true, false]]);
    expect(itens[0].detalhe).toBe("Rota Sul · Licença sanitária");
  });

  it("recorrente vira fim de contrato; proposta entra pela validade; nenhum dos dois se arrasta", () => {
    const itens = itensDaAgenda({ ...base, projetos: [projeto({ recorrente: true, prazo: "2026-12-20" }), projeto({ id: "p2", status: "proposal", validade: "2026-12-15" })] });
    expect(itens.map((i) => [i.tipo, i.arrastavel])).toEqual([["proposta", false], ["contrato", false]]);
  });

  it("RT: fim da vigência e a comunicação ao CRQ pendente (atrasada aparece hoje, em vermelho)", () => {
    const itens = itensDaAgenda({ ...base, rts: [rt({ status: "Pendente", crqInicioEm: null, criadoEm: "2026-12-01T12:00:00Z" })] });
    const crq = itens.find((i) => i.tipo === "crq")!;
    expect(crq.inicio).toBe(HOJE);
    expect(crq.vencido).toBe(true);
    expect(crq.titulo).toBe("Comunicar o início ao CRQ: BioLab");
    expect(itens.find((i) => i.tipo === "vigencia")?.inicio).toBe("2027-01-10");
    // Encerrada e já comunicada: nada
    expect(itensDaAgenda({ ...base, rts: [rt({ status: "Cancelada", crqFimEm: "2026-12-02T10:00:00Z" })] })).toEqual([]);
  });

  it("honorário a receber entra no vencimento; recebido não", () => {
    const itens = itensDaAgenda({ ...base, honorarios: [
      { id: "h1", pagador: "Aqua Pura", descricao: "Honorários de RT", valor: 150000, vencimento: "2026-12-05", recebidoEm: null },
      { id: "h2", pagador: "BioLab", descricao: "Honorários de RT", valor: 180000, vencimento: "2026-12-06", recebidoEm: "2026-12-06" },
    ] });
    expect(itens).toHaveLength(1);
    expect(itens[0].titulo.replace(/\s/g, " ")).toBe("Receber: Aqua Pura (R$ 1.500,00)");
    expect(itens[0].vencido).toBe(true);
  });

  it("carnê-leão: um prazo no último dia útil de cada mês do período, só para quem recebe no CPF", () => {
    expect(itensDaAgenda({ ...base, carneLeao: false })).toEqual([]);
    const itens = itensDaAgenda({ ...base, de: "2026-11-29", ate: "2027-01-09", carneLeao: true });
    expect(itens.map((i) => i.inicio)).toEqual(["2026-11-30", "2026-12-31", "2027-01-29"]);
  });

  it("registro do diário aparece no dia (horário de Brasília) em que foi feito", () => {
    const acao: TechnicalAction = { id: "a1", category: "Visita técnica", company: "BioLab", description: "Vistoria", date: "", evidence: 0, dataIso: "2026-12-11T01:30:00Z" };
    const [i] = itensDaAgenda({ ...base, acoes: [acao] });
    expect([i.tipo, i.inicio, i.titulo]).toEqual(["registro", "2026-12-10", "Visita técnica: BioLab"]);
  });

  it("compromisso com horário em Brasília; dia inteiro; cancelado some; feito não se arrasta; de outra pessoa só se puder mexer", () => {
    const itens = itensDaAgenda({
      ...base,
      compromissos: [
        compromisso({}),
        compromisso({ id: "cp2", diaInteiro: true, inicio: "2026-12-19T03:00:00.000Z", fim: "2026-12-19T03:00:00.000Z" }),
        compromisso({ id: "cp3", status: "canceled" }),
        compromisso({ id: "cp4", status: "done", inicio: "2026-12-10T12:00:00.000Z", fim: "2026-12-10T13:00:00.000Z" }),
        compromisso({ id: "cp5", responsavelId: "outra", inicio: "2026-12-14T12:00:00.000Z", fim: "2026-12-14T13:00:00.000Z" }),
      ],
      podeMexer: (c) => c.responsavelId === "u1",
    });
    expect(itens.map((i) => [i.compromissoId, i.inicio, i.diaInteiro, i.arrastavel, i.feito])).toEqual([
      ["cp4", "2026-12-10T09:00:00", false, false, true],
      ["cp1", "2026-12-12T09:00:00", false, true, false],
      ["cp5", "2026-12-14T09:00:00", false, false, false],
      ["cp2", "2026-12-19", true, true, false],
    ]);
    expect(itens[1].detalhe).toBe("Visita técnica · Rota Sul · Campinas");
    expect(horarioDoItem(itens[1])).toBe("09:00 – 11:00");
    expect(horarioDoItem(itens[3])).toBe("Dia inteiro");
  });

  it("no mesmo dia: dia inteiro primeiro, depois por horário", () => {
    const itens = itensDaAgenda({ ...base, compromissos: [compromisso({})], projetos: [projeto({ prazo: "2026-12-12" })] });
    expect(itens.map((i) => i.tipo)).toEqual(["prazo", "compromisso"]);
  });
});

describe("Lista (o que vem pela frente)", () => {
  it("agrupa por dia, só os dias com algo e dentro do período", () => {
    const itens = itensDaAgenda({ ...base, compromissos: [compromisso({})], projetos: [projeto({ prazo: "2026-12-30", etapas: [etapa("e1", "Protocolar", "doing", "2026-12-09")] })] });
    const grupos = listaPorDia(itens, HOJE, "2027-01-09");
    expect(grupos.map((g) => [g.dia, g.itens.length])).toEqual([["2026-12-12", 1], ["2026-12-30", 1]]);
    expect(rotuloDoDia("2026-12-11")).toBe("sex., 11 de dezembro");
  });
});

describe("visões e período", () => {
  it("/diario é o Diário técnico; /agenda segue o ?visao= e, sem ele, Dia no celular e Semana no computador", () => {
    expect(visaoDaUrl("/diario", "?visao=mes", false)).toBe("diario");
    expect(visaoDaUrl("/agenda", "?visao=mes", false)).toBe("mes");
    expect(visaoDaUrl("/agenda", "", false)).toBe("semana");
    expect(visaoDaUrl("/agenda", "", true)).toBe("dia");
    expect(visaoDaUrl("/agenda", "?visao=qualquer", false)).toBe("semana");
    expect(urlDaVisao("diario", false)).toBe("/diario");
    expect(urlDaVisao("semana", false)).toBe("/agenda");
    expect(urlDaVisao("semana", true)).toBe("/agenda?visao=semana");
    expect(urlDaVisao("lista", false)).toBe("/agenda?visao=lista");
  });

  it("semana de domingo a sábado; mês inteiro; Lista com 30 dias", () => {
    expect(intervaloDaVisao("semana", HOJE)).toEqual({ de: "2026-12-06", ate: "2026-12-12" });
    expect(intervaloDaVisao("mes", HOJE)).toEqual({ de: "2026-12-01", ate: "2026-12-31" });
    expect(intervaloDaVisao("mes", "2027-02-10")).toEqual({ de: "2027-02-01", ate: "2027-02-28" });
    expect(intervaloDaVisao("lista", HOJE)).toEqual({ de: HOJE, ate: "2027-01-09" });
  });

  it("anterior e próximo andam uma semana, um mês, um dia ou um bloco da Lista", () => {
    expect(andarPeriodo("semana", HOJE, 1)).toBe("2026-12-18");
    expect(andarPeriodo("mes", HOJE, 1)).toBe("2027-01-01");
    expect(andarPeriodo("mes", "2026-01-31", -1)).toBe("2025-12-01");
    expect(andarPeriodo("dia", HOJE, -1)).toBe("2026-12-10");
    expect(andarPeriodo("lista", HOJE, 1)).toBe("2027-01-10");
  });

  it("rótulo do período", () => {
    expect(rotuloDoPeriodo("semana", HOJE)).toBe("6 a 12 de dezembro de 2026");
    expect(rotuloDoPeriodo("semana", "2026-12-01")).toBe("29 de novembro a 5 de dezembro de 2026");
    expect(rotuloDoPeriodo("semana", "2026-12-30")).toBe("27 de dezembro de 2026 a 2 de janeiro de 2027");
    expect(rotuloDoPeriodo("mes", HOJE)).toBe("dezembro de 2026");
    expect(rotuloDoPeriodo("dia", HOJE)).toBe("sexta-feira, 11 de dezembro de 2026");
    expect(rotuloDoPeriodo("lista", HOJE)).toBe("11 de dezembro de 2026 a 9 de janeiro de 2027");
  });
});

describe("compromissos", () => {
  it("formulário: dia inteiro grava a meia-noite de Brasília; horário confere o fim depois do início", () => {
    expect(periodoDoFormulario({ dia: "2026-12-19", diaInteiro: true, horaInicio: "", horaFim: "" })).toEqual({ inicio: "2026-12-19T03:00:00.000Z", fim: "2026-12-19T03:00:00.000Z" });
    expect(periodoDoFormulario({ dia: "2026-12-12", diaInteiro: false, horaInicio: "09:00", horaFim: "11:30" })).toEqual({ inicio: "2026-12-12T12:00:00.000Z", fim: "2026-12-12T14:30:00.000Z" });
    expect(periodoDoFormulario({ dia: "2026-12-12", diaInteiro: false, horaInicio: "10:00", horaFim: "09:00" })).toEqual({ erro: "O fim precisa ser depois do início." });
    expect(periodoDoFormulario({ dia: "", diaInteiro: true, horaInicio: "", horaFim: "" })).toEqual({ erro: "Escolha o dia." });
  });

  it("formulário: vários dias, passa da meia-noite e início igual ao fim", () => {
    // Dia inteiro de 3 dias: meia-noite do primeiro e do último dia
    expect(periodoDoFormulario({ dia: "2026-12-19", diaFim: "2026-12-21", diaInteiro: true, horaInicio: "", horaFim: "" })).toEqual({ inicio: "2026-12-19T03:00:00.000Z", fim: "2026-12-21T03:00:00.000Z" });
    // 22:00 até 02:00 do dia seguinte
    expect(periodoDoFormulario({ dia: "2026-12-12", diaFim: "2026-12-13", diaInteiro: false, horaInicio: "22:00", horaFim: "02:00" })).toEqual({ inicio: "2026-12-13T01:00:00.000Z", fim: "2026-12-13T05:00:00.000Z" });
    expect(periodoDoFormulario({ dia: "2026-12-12", diaFim: "2026-12-12", diaInteiro: false, horaInicio: "10:00", horaFim: "10:00" })).toEqual({ inicio: "2026-12-12T13:00:00.000Z", fim: "2026-12-12T13:00:00.000Z" });
    expect(periodoDoFormulario({ dia: "2026-12-12", diaFim: "2026-12-11", diaInteiro: true, horaInicio: "", horaFim: "" })).toEqual({ erro: "O dia em que termina precisa ser o mesmo ou depois do dia de início." });
  });

  it("arrastar: mantém a duração; de dia inteiro para horário vira 1 hora; para dia inteiro usa o fim exclusivo", () => {
    const c = compromisso({});
    expect(compromissoMovido(c, { inicio: "2026-12-15T14:00:00", fim: null, diaInteiro: false })).toEqual({ inicio: "2026-12-15T17:00:00.000Z", fim: "2026-12-15T19:00:00.000Z", diaInteiro: false });
    expect(compromissoMovido(c, { inicio: "2026-12-15T14:00:00", fim: "2026-12-15T14:30:00", diaInteiro: false }).fim).toBe("2026-12-15T17:30:00.000Z");
    const inteiro = compromisso({ diaInteiro: true, inicio: "2026-12-19T03:00:00.000Z", fim: "2026-12-19T03:00:00.000Z" });
    expect(compromissoMovido(inteiro, { inicio: "2026-12-16T10:00:00", fim: null, diaInteiro: false })).toEqual({ inicio: "2026-12-16T13:00:00.000Z", fim: "2026-12-16T14:00:00.000Z", diaInteiro: false });
    expect(compromissoMovido(inteiro, { inicio: "2026-12-21", fim: "2026-12-22", diaInteiro: true })).toEqual({ inicio: "2026-12-21T03:00:00.000Z", fim: "2026-12-21T03:00:00.000Z", diaInteiro: true });
  });

  it("registrar no diário: categoria e texto a partir do compromisso", () => {
    expect(categoriaDoDiario("visit")).toBe("Visita técnica");
    expect(categoriaDoDiario("training")).toBe("Orientação");
    expect(categoriaDoDiario("meeting")).toBe("Outro");
    expect(textoDoDiario({ tipo: "visit", titulo: "Visita mensal", local: "Campinas", observacoes: "Ver reagentes." })).toBe("Visita técnica: Visita mensal (Campinas).\nVer reagentes.");
  });

  it("lembretes e texto do histórico quando o prazo muda", () => {
    expect([0, 15, 60, 1440, 2880, 120].map(rotuloLembrete)).toEqual(["Na hora", "15 min antes", "1 hora antes", "1 dia antes", "2 dias antes", "2 horas antes"]);
    expect(textoMudancaDePrazo({ tipo: "etapa", nome: "Protocolar", de: "2026-12-09", para: "2026-12-15" })).toBe('Prazo da etapa "Protocolar" mudou de 09/12/2026 para 15/12/2026 (arrastado na Agenda).');
    expect(textoMudancaDePrazo({ tipo: "prazo", nome: "Licença", de: null, para: "2026-12-15" })).toBe('Prazo do serviço "Licença" mudou para 15/12/2026 (arrastado na Agenda).');
  });
});
