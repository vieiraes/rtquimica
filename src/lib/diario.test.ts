import { describe, expect, it } from "vitest";
import { agruparCorrecoes, dataDaAtuacao, diaDoRegistro, paraCampoDataHora, registradoEmOutroDia } from "./diario";
import type { TechnicalAction } from "../types";

const acao = (id: string, extra: Partial<TechnicalAction> = {}): TechnicalAction =>
  ({ id, category: "Visita técnica", company: "BioLab", description: id, date: "", evidence: 0, ...extra });

describe("agruparCorrecoes", () => {
  it("põe as correções logo abaixo do original, da mais antiga para a mais nova, e mantém a ordem dos originais", () => {
    const lista = [
      acao("c2", { corrigeId: "a1", registradoEm: "2026-12-12T15:00:00Z" }),
      acao("a2", { dataIso: "2026-12-11T12:00:00Z" }),
      acao("c1", { corrigeId: "a1", registradoEm: "2026-12-11T09:00:00Z" }),
      acao("a1", { dataIso: "2026-12-10T12:00:00Z" }),
    ];
    const grupos = agruparCorrecoes(lista);
    expect(grupos.map((g) => g.id)).toEqual(["a2", "a1"]);
    expect(grupos[0].correcoes).toEqual([]);
    expect(grupos[1].correcoes.map((c) => c.id)).toEqual(["c1", "c2"]);
  });

  it("correção cujo original não está na lista aparece sozinha, sem sumir", () => {
    const grupos = agruparCorrecoes([acao("c9", { corrigeId: "fora" }), acao("a1")]);
    expect(grupos.map((g) => g.id)).toEqual(["c9", "a1"]);
  });
});

describe("registradoEmOutroDia", () => {
  it("compara o dia em Brasília: 23h de um dia e 1h do seguinte (UTC) podem ser o mesmo dia", () => {
    // 10/12 23:30 em Brasília = 11/12 02:30 UTC; registrado 10/12 23:50 em Brasília
    expect(registradoEmOutroDia({ dataIso: "2026-12-11T02:30:00Z", registradoEm: "2026-12-11T02:50:00Z" })).toBe(false);
    // atuação 10/12 de tarde, registrada 11/12 de manhã
    expect(registradoEmOutroDia({ dataIso: "2026-12-10T18:00:00Z", registradoEm: "2026-12-11T11:00:00Z" })).toBe(true);
  });

  it("sem uma das datas, não mostra", () => {
    expect(registradoEmOutroDia({ dataIso: "2026-12-10T18:00:00Z" })).toBe(false);
  });
});

describe("dataDaAtuacao", () => {
  const agora = new Date("2026-12-12T15:00:00Z");

  it("vazio: vale a hora em que salvar (o banco grava)", () => {
    expect(dataDaAtuacao("", agora)).toEqual({ ok: true, iso: null });
  });

  it("data passada vira ISO; futura e inválida são recusadas", () => {
    expect(dataDaAtuacao("2026-12-10T09:30", agora)).toEqual({ ok: true, iso: new Date("2026-12-10T09:30").toISOString() });
    expect(dataDaAtuacao(paraCampoDataHora(new Date(agora.getTime() + 2 * 86_400_000)), agora)).toEqual({ ok: false, erro: "A data da atuação não pode ser no futuro." });
    expect(dataDaAtuacao("ontem", agora)).toEqual({ ok: false, erro: "Data da atuação inválida." });
  });

  it("o minuto de agora passa (o campo não tem segundos)", () => {
    expect(dataDaAtuacao(paraCampoDataHora(agora), agora).ok).toBe(true);
  });
});

describe("formatos", () => {
  it("campo datetime-local na hora local do aparelho e dia do registro em Brasília", () => {
    expect(paraCampoDataHora(new Date(2026, 11, 5, 8, 7))).toBe("2026-12-05T08:07");
    expect(diaDoRegistro("2026-12-11T02:30:00Z")).toBe("10/12/2026");
    expect(diaDoRegistro(undefined)).toBe("");
  });
});
