import { describe, expect, it } from "vitest";
import { lerReais, lerRetido } from "./valor";

describe("valor em reais", () => {
  it("lê os formatos do dia a dia", () => {
    expect(lerReais("1.500,00")).toEqual({ ok: true, valor: 1500 });
    expect(lerReais("R$ 1.234.567,8")).toEqual({ ok: true, valor: 1234567.8 });
    expect(lerReais("1500")).toEqual({ ok: true, valor: 1500 });
    expect(lerReais("1500,5")).toEqual({ ok: true, valor: 1500.5 });
    expect(lerReais("1500.50")).toEqual({ ok: true, valor: 1500.5 });
    expect(lerReais("1.500")).toEqual({ ok: true, valor: 1500 });
  });

  it("vazio, zero, negativo e formato americano têm mensagem própria", () => {
    expect(lerReais("")).toMatchObject({ ok: false, erro: expect.stringContaining("Informe o valor") });
    expect(lerReais("0,00")).toMatchObject({ ok: false, erro: expect.stringContaining("maior que zero") });
    expect(lerReais("-10")).toMatchObject({ ok: false, erro: expect.stringContaining("negativo") });
    expect(lerReais("1,500.00")).toMatchObject({ ok: false, erro: expect.stringContaining("formato brasileiro") });
    expect(lerReais("mil reais")).toMatchObject({ ok: false, erro: expect.stringContaining("Valor inválido") });
  });

  it("IR retido é opcional, aceita zero e não passa do valor", () => {
    expect(lerRetido("", 1000)).toEqual({ ok: true, valor: 0 });
    expect(lerRetido("0", 1000)).toEqual({ ok: true, valor: 0 });
    expect(lerRetido("15,00", 1000)).toEqual({ ok: true, valor: 15 });
    expect(lerRetido("1.000,01", 1000)).toMatchObject({ ok: false, erro: expect.stringContaining("maior que o valor") });
  });
});
