import { describe, expect, it } from "vitest";
import { agruparPorDia, bateBusca, contarHonorarios, despesasDoFiltro, diasEntre, honorariosDoFiltro, limitarGrupos, linkCobranca, rotuloDoDia, semComprovante, statusCobranca, textoAtraso } from "./financeiro";

const HOJE = "2026-12-11";
const h = (vencimento: string, pagoEm: string | null = null, valor = 100) => ({ vencimento, pagoEm, valor });

describe("statusCobranca", () => {
  it("separa A receber, Vence hoje, Em atraso e Recebido", () => {
    expect(statusCobranca(h("2026-12-20"), HOJE)).toBe("receber");
    expect(statusCobranca(h("2026-12-11"), HOJE)).toBe("hoje");
    expect(statusCobranca(h("2026-12-10"), HOJE)).toBe("atraso");
    expect(statusCobranca(h("2026-11-01", "2026-12-02"), HOJE)).toBe("recebido");
  });
});

describe("atraso", () => {
  it("conta dias corridos, inclusive na virada do mês e do ano", () => {
    expect(diasEntre("2026-11-29", "2026-12-11")).toBe(12);
    expect(diasEntre("2026-12-31", "2027-01-02")).toBe(2);
    expect(textoAtraso("2026-11-29", HOJE)).toBe("há 12 dias");
    expect(textoAtraso("2026-12-10", HOJE)).toBe("há 1 dia");
    expect(textoAtraso("2026-12-11", HOJE)).toBeNull();
  });
});

describe("extrato por dia", () => {
  const itens = [{ d: "2026-12-03", v: 10 }, { d: "2026-12-11", v: 5 }, { d: "2026-12-03", v: 7 }, { d: "2026-12-11", v: 1 }, { d: "2026-12-07", v: 2 }];
  const grupos = agruparPorDia(itens, (i) => i.d, (i) => i.v);

  it("agrupa do dia mais recente para o mais antigo, com subtotal", () => {
    expect(grupos.map((g) => [g.dia, g.subtotal, g.itens.length])).toEqual([["2026-12-11", 6, 2], ["2026-12-07", 2, 1], ["2026-12-03", 17, 2]]);
  });

  it("limita as linhas sem mexer no subtotal do dia cortado", () => {
    const cortado = limitarGrupos(grupos, 3);
    expect(cortado.map((g) => g.itens.length)).toEqual([2, 1]);
    const meio = limitarGrupos(grupos, 4);
    expect(meio[2].itens).toHaveLength(1);
    expect(meio[2].subtotal).toBe(17);
  });

  it("escreve o dia como 'sex., 11 de dezembro' e põe o ano quando é outro", () => {
    expect(rotuloDoDia("2026-12-11", HOJE)).toMatch(/^sex\.?, 11 de dezembro$/);
    expect(rotuloDoDia("2025-12-31", HOJE)).toMatch(/31 de dezembro de 2025$/);
  });
});

describe("honorariosDoFiltro", () => {
  const todos = [
    h("2026-12-05", "2026-12-06"), // recebido em dezembro
    h("2026-11-20", "2026-12-01"), // vencia em novembro, recebido em dezembro: aparece em dezembro
    h("2026-12-20"), // a receber
    h("2026-12-11"), // vence hoje
    h("2026-12-02"), // atrasado em dezembro
    h("2026-09-10"), // atrasado antigo
  ];

  it("posiciona pela data do recebimento quando recebido, senão pelo vencimento", () => {
    expect(honorariosDoFiltro(todos, "todos", "2026-12", HOJE)).toHaveLength(5);
    expect(honorariosDoFiltro(todos, "recebidos", "2026-12", HOJE)).toHaveLength(2);
    expect(honorariosDoFiltro(todos, "receber", "2026-12", HOJE)).toHaveLength(2);
  });

  it("Em atraso ignora o mês", () => {
    expect(honorariosDoFiltro(todos, "atraso", "2026-12", HOJE)).toHaveLength(2);
    expect(honorariosDoFiltro(todos, "atraso", "2026-01", HOJE)).toHaveLength(2);
  });

  it("conta os chips", () => {
    expect(contarHonorarios(todos, "2026-12", HOJE)).toEqual({ todos: 5, receber: 2, atraso: 2, recebidos: 2 });
  });
});

describe("despesas", () => {
  const lista = [
    { valor: 1, deductible: true, comprovante: "a.pdf", category: "curso" },
    { valor: 2, deductible: true, comprovante: null, category: "material" },
    { valor: 3, deductible: false, comprovante: null, category: "deslocamento" },
  ];
  it("sem comprovante é só a dedutível sem anexo", () => {
    expect(lista.map(semComprovante)).toEqual([false, true, false]);
    expect(despesasDoFiltro(lista, "sem", "")).toHaveLength(1);
    expect(despesasDoFiltro(lista, "dedutiveis", "")).toHaveLength(2);
    expect(despesasDoFiltro(lista, "nao", "")).toHaveLength(1);
    expect(despesasDoFiltro(lista, "todas", "curso")).toHaveLength(1);
  });
});

describe("busca e cobrança", () => {
  it("busca sem acento nem caixa", () => {
    expect(bateBusca("AGUA", "Água Pura Ambiental")).toBe(true);
    expect(bateBusca("zzz", "Água Pura", null)).toBe(false);
    expect(bateBusca("", "qualquer")).toBe(true);
  });

  it("monta o link wa.me com a mensagem pronta", () => {
    const link = linkCobranca({ celular: "5511987654321", nome: "Mariana Souza", descricao: "Honorários de RT", valor: 1500, vencimento: "2026-12-05", hoje: HOJE });
    expect(link.startsWith("https://wa.me/5511987654321?text=")).toBe(true);
    const texto = decodeURIComponent(link.split("?text=")[1]);
    expect(texto).toContain("Olá, Mariana!");
    expect(texto).toContain("venceu em 05/12/2026");
    expect(texto).toContain("Honorários de RT");
    const aVencer = decodeURIComponent(linkCobranca({ celular: "5511987654321", nome: "X", descricao: "d", valor: 1, vencimento: HOJE, hoje: HOJE }).split("?text=")[1]);
    expect(aVencer).toContain("vence hoje");
  });
});
