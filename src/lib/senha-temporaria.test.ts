import { describe, expect, it } from "vitest";
import { gerarSenhaTemporaria, senhaTemporariaValida, TAMANHO_SENHA_TEMPORARIA } from "../../supabase/functions/_shared/senha";

describe("senha temporária da gestão do produto", () => {
  it("tem 12 caracteres, com maiúscula, minúscula e número, sem os que se confundem ao ditar", () => {
    for (let i = 0; i < 200; i++) {
      const senha = gerarSenhaTemporaria();
      expect(senha).toHaveLength(TAMANHO_SENHA_TEMPORARIA);
      expect(senha).toMatch(/[A-Z]/);
      expect(senha).toMatch(/[a-z]/);
      expect(senha).toMatch(/[2-9]/);
      expect(senha).not.toMatch(/[0O1lI]/);
      expect(senhaTemporariaValida(senha)).toBe(true);
    }
  });

  it("não repete: 500 senhas seguidas são todas diferentes", () => {
    const senhas = new Set(Array.from({ length: 500 }, () => gerarSenhaTemporaria()));
    expect(senhas.size).toBe(500);
  });

  it("mesmo com o sorteio sempre no primeiro item, garante as três classes de caractere", () => {
    const senha = gerarSenhaTemporaria(() => 0);
    expect(senhaTemporariaValida(senha)).toBe(true);
  });

  it("recusa senha fora do padrão", () => {
    expect(senhaTemporariaValida("123456")).toBe(false);
    expect(senhaTemporariaValida("abcdefghijkm")).toBe(false);
    expect(senhaTemporariaValida("Abcdefghijk0")).toBe(false); // 0 não existe no alfabeto
  });
});
