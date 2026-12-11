import { describe, expect, it } from "vitest";
import {
  CELULAR_GUARDADO, erroCelular, formatarCelular, linkWhatsapp, mensagemDeAcesso, normalizarCelular, saudacao,
} from "../../supabase/functions/_shared/celular";

describe("celular (WhatsApp)", () => {
  it("aceita o número do jeito que a pessoa digitar e guarda só os dígitos com o 55 na frente", () => {
    for (const digitado of ["(11) 98765-4321", "11987654321", "11 9 8765 4321", "+55 (11) 98765-4321", "5511987654321"]) {
      expect(normalizarCelular(digitado)).toEqual({ ok: true, valor: "5511987654321" });
    }
    // Fixo com WhatsApp Business (8 dígitos)
    expect(normalizarCelular("(11) 3333-4444")).toEqual({ ok: true, valor: "551133334444" });
  });

  it("vazio é \"sem celular\"; número errado é recusado com a mensagem de exemplo", () => {
    expect(normalizarCelular("")).toEqual({ ok: true, valor: null });
    expect(normalizarCelular("   ")).toEqual({ ok: true, valor: null });
    expect(normalizarCelular(null)).toEqual({ ok: true, valor: null });
    for (const errado of ["1234", "(11) 8765-432", "(01) 98765-4321", "(11) 88765-43210", "(11) 18765-4321", "abc"]) {
      expect(normalizarCelular(errado)).toMatchObject({ ok: false, erro: expect.stringContaining("(11) 98765-4321") });
    }
    expect(erroCelular("(11) 98765-4321")).toBeNull();
    expect(erroCelular("98765")).toMatch(/^Celular inválido/);
  });

  it("a regra é a mesma do banco (check profiles_phone_formato)", () => {
    expect(CELULAR_GUARDADO.source).toBe("^55[1-9]{2}(9\\d{8}|[2-8]\\d{7})$");
  });

  it("formata para a tela", () => {
    expect(formatarCelular("5511987654321")).toBe("(11) 98765-4321");
    expect(formatarCelular("551133334444")).toBe("(11) 3333-4444");
    expect(formatarCelular(null)).toBe("");
  });

  it("monta o link do WhatsApp, com ou sem mensagem escrita", () => {
    expect(linkWhatsapp("5511987654321")).toBe("https://wa.me/5511987654321");
    expect(linkWhatsapp("5511987654321", saudacao("Mariana Tavares"))).toBe("https://wa.me/5511987654321?text=Ol%C3%A1%2C%20Mariana!");
  });

  it("saudação com o primeiro nome e a mensagem de acesso do onboarding", () => {
    expect(saudacao("  Carla  Souza ")).toBe("Olá, Carla!");
    expect(saudacao("")).toBe("Olá!");
    const msg = mensagemDeAcesso({ nome: "Paulo Mendes", email: "paulo@exemplo.com.br", senha: "Ab3dEf6hJk9m", endereco: "https://rtquimico.web.app/entrar" });
    expect(msg.split("\n")).toEqual([
      "Olá, Paulo! Seu acesso ao RTQuímico está pronto.",
      "Endereço: https://rtquimico.web.app/entrar",
      "E-mail: paulo@exemplo.com.br",
      "Senha temporária: Ab3dEf6hJk9m",
      "No primeiro acesso você cria a sua senha.",
    ]);
  });
});
