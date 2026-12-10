import { describe, expect, it } from "vitest";
import { moverNaOrdem, ordemDoNovo, validarServico } from "./servicos";

describe("Gestão › Serviços: formulário", () => {
  const base = { nome: "Laudo de potabilidade", descricao: "", etapas: "" };

  it("aceita nome, descrição opcional e etapas uma por linha (tira numeração e linhas vazias)", () => {
    expect(validarServico({ nome: "  Laudo   de potabilidade ", descricao: " Análise da água ", etapas: "1. Coletar\n\n2) Analisar\n- Emitir o laudo" }, [])).toEqual({
      ok: true, valor: { nome: "Laudo de potabilidade", descricao: "Análise da água", etapas: ["Coletar", "Analisar", "Emitir o laudo"] },
    });
    expect(validarServico(base, [])).toEqual({ ok: true, valor: { nome: "Laudo de potabilidade", descricao: null, etapas: [] } });
  });

  it("recusa nome curto, longo ou repetido (sem diferença de maiúsculas)", () => {
    expect(validarServico({ ...base, nome: "A" }, [])).toMatchObject({ ok: false, erro: "O nome do serviço precisa ter de 2 a 80 caracteres." });
    expect(validarServico({ ...base, nome: "x".repeat(81) }, [])).toMatchObject({ ok: false });
    expect(validarServico(base, ["LAUDO DE POTABILIDADE "])).toEqual({ ok: false, erro: "Já existe um serviço com esse nome no catálogo." });
  });

  it("recusa descrição longa, mais de 40 etapas e etapa longa", () => {
    expect(validarServico({ ...base, descricao: "x".repeat(301) }, [])).toEqual({ ok: false, erro: "A descrição passa de 300 caracteres." });
    expect(validarServico({ ...base, etapas: Array.from({ length: 41 }, (_, i) => `Etapa ${i}`).join("\n") }, [])).toEqual({ ok: false, erro: "No máximo 40 etapas." });
    expect(validarServico({ ...base, etapas: `Curta\n${"y".repeat(161)}` }, [])).toEqual({ ok: false, erro: "A etapa 2 passa de 160 caracteres." });
  });
});

describe("Gestão › Serviços: ordem", () => {
  const lista = [{ id: "a", ordem: 10 }, { id: "b", ordem: 20 }, { id: "c", ordem: 30 }, { id: "z", ordem: 999 }];

  it("troca com o vizinho e devolve só o que mudou", () => {
    expect(moverNaOrdem(lista, "b", -1)).toEqual([{ id: "b", ordem: 10 }, { id: "a", ordem: 20 }]);
    expect(moverNaOrdem(lista, "c", 1)).toEqual([{ id: "c", ordem: 999 }, { id: "z", ordem: 30 }]);
  });

  it("não mexe no primeiro para cima nem no último para baixo", () => {
    expect(moverNaOrdem(lista, "a", -1)).toEqual([]);
    expect(moverNaOrdem(lista, "z", 1)).toEqual([]);
  });

  it("renumera quando as ordens vêm repetidas", () => {
    expect(moverNaOrdem([{ id: "a", ordem: 100 }, { id: "b", ordem: 100 }], "b", -1)).toEqual([{ id: "b", ordem: 10 }, { id: "a", ordem: 20 }]);
  });

  it("serviço novo entra depois do último, antes do \"Outro serviço\"", () => {
    expect(ordemDoNovo([{ nome: "A", ordem: 10 }, { nome: "Outro serviço", ordem: 999 }])).toBe(20);
    expect(ordemDoNovo([])).toBe(10);
  });
});
