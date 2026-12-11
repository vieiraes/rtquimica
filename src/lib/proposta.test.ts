import { describe, expect, it } from "vitest";
import type { Projeto } from "../types";
import { montarProposta } from "./proposta";

const base: Projeto = {
  id: "p1", clienteId: "c1", servicoId: "s1", responsavelId: "u1", titulo: "AFE Anvisa: Limpa Bem Saneantes", recorrente: false, status: "proposal",
  valor: 520000, cobranca: "50% no aceite, 50% no protocolo", inicio: "2026-12-17", prazo: "2027-03-10", concluidoEm: null, canceladoEm: null,
  observacoes: "Cliente pediu desconto: não dar.", escopo: "Levantamento dos documentos\nPetição de AFE", condicoes: "Taxas da Anvisa por conta do cliente.",
  validade: "2026-12-15", propostaEm: "2026-12-10T12:00:00Z", aceitaEm: null, recusadaEm: null, motivoRecusa: null, criadoEm: "2026-12-10T12:00:00Z",
  etapas: [
    { id: "e2", projetoId: "p1", posicao: 2, nome: "Protocolar", status: "todo", prazo: null, motivoTrava: null, travadaEm: null, concluidaEm: null, observacoes: null },
    { id: "e1", projetoId: "p1", posicao: 1, nome: "Levantar documentos", status: "todo", prazo: null, motivoTrava: null, travadaEm: null, concluidaEm: null, observacoes: null },
  ],
};
const cliente = { nome: "Limpa Bem Indústria de Saneantes Ltda", nomeFantasia: "Limpa Bem Saneantes", documento: "61472358000101", tipoDocumento: "cnpj" as const, cidade: "Hortolândia", uf: "SP", contatoNome: "Paulo Mendes" };
const quimico = { nome: "Mariana Tavares", crq: "04289123", email: "mariana@rtquimico.local", celular: "5511900000001" };
const secao = (p: ReturnType<typeof montarProposta>, t: string) => p.secoes.find((s) => s.titulo === t)?.linhas;

describe("Proposta comercial (PDF)", () => {
  it("leva cliente, entregas, etapas em ordem, prazo, valor, condições e validade; as observações internas ficam de fora", () => {
    const p = montarProposta({ projeto: base, cliente, tipo: "AFE Anvisa", ehRt: false, quimico, hoje: new Date("2026-12-10T12:00:00") });
    expect(p.subtitulo).toBe("Mariana Tavares · CRQ 04289123 · mariana@rtquimico.local · (11) 90000-0001");
    expect(secao(p, "Cliente")).toEqual(["Limpa Bem Indústria de Saneantes Ltda (Limpa Bem Saneantes)", "CNPJ 61.472.358/0001-01", "Hortolândia/SP", "A/C Paulo Mendes"]);
    expect(secao(p, "O que será entregue")).toEqual(["Levantamento dos documentos", "Petição de AFE"]);
    expect(secao(p, "Etapas")).toEqual(["Levantar documentos", "Protocolar"]);
    expect(secao(p, "Prazo")).toEqual(["Início previsto: 17/12/2026.", "Prazo de entrega: 10/03/2027."]);
    expect(secao(p, "Investimento")).toEqual(["R$ 5.200,00 pelo serviço.", "Forma de cobrança: 50% no aceite, 50% no protocolo."]);
    expect(secao(p, "Condições")).toEqual(["Taxas da Anvisa por conta do cliente."]);
    expect(secao(p, "Validade")).toEqual(["Esta proposta vale até 15/12/2026."]);
    expect(JSON.stringify(p)).not.toContain("desconto");
    expect(p.nomeArquivo).toBe("proposta-afe-anvisa-limpa-bem-saneantes.pdf");
  });

  it("RT: valor por mês e a nota de que a RT é da pessoa física perante o CRQ; sem valor, a combinar", () => {
    const p = montarProposta({ projeto: { ...base, recorrente: true, valor: null, condicoes: null, escopo: null, etapas: [], validade: null }, cliente, tipo: "Responsabilidade técnica", ehRt: true, quimico: { nome: "Mariana", crq: null } });
    expect(secao(p, "Investimento")?.[0]).toBe("Valor a combinar.");
    expect(secao(p, "Condições")?.[0]).toContain("assumida pelo químico, como pessoa física, perante o Conselho Regional de Química");
    expect(secao(p, "Etapas")).toBeUndefined();
    expect(secao(p, "Validade")).toBeUndefined();
    expect(secao(p, "Prazo")).toEqual(["Início previsto: 17/12/2026.", "Contrato até 10/03/2027."]);
  });
});
