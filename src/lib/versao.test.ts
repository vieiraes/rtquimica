import { describe, expect, it } from "vitest";
import { COMMIT, descricaoVersao, VERSAO } from "./versao";

describe("versão do sistema", () => {
  it("fora do build do Vite cai nos valores de desenvolvimento", () => {
    expect(VERSAO).toBe("0.0.0-dev");
    expect(COMMIT).toBe("dev");
  });

  it("descreve versão, commit e a data do build em pt-BR", () => {
    const texto = descricaoVersao("0.1.7", "abc1234*", "2026-12-08T15:30:00.000Z");
    expect(texto).toMatch(/^RTQuímico v0\.1\.7 · commit abc1234\* · build de \d{2}\/12\/2026/);
  });

  it("sem data de build não mostra o trecho do build", () => {
    expect(descricaoVersao("0.1.7", "abc1234", "")).toBe("RTQuímico v0.1.7 · commit abc1234");
  });
});
