import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cadastroCompleto, consultarCep, cpfValido, deCepBrasilApi, deLinha, deViaCep, enderecoEmUmaLinha, formatarCep, formatarCpf,
  FORM_TITULAR_VAZIO, paraLinha, validarTitular, type FormTitular,
} from "./cadastro-titular";
import { deBrasilApi, deCnpjWs } from "./cnpj";

const pf: FormTitular = { ...FORM_TITULAR_VAZIO, tipo: "pf", documento: "529.982.247-25", razaoSocial: "  Mariana   Tavares ", cep: "01310-100", logradouro: "Av. Paulista", numero: "1000", cidade: "São Paulo", uf: "sp", nomeFantasia: "não vai", responsavelNome: "não vai" };

describe("cadastro do titular (RTQ-75)", () => {
  it("CPF: aceita o válido e recusa dígito errado e repetido", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224726")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("123")).toBe(false);
  });

  it("formata CPF e CEP enquanto digita", () => {
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
    expect(formatarCpf("5299")).toBe("529.9");
    expect(formatarCep("01310100")).toBe("01310-100");
    expect(formatarCep("0131")).toBe("0131");
  });

  it("nada é obrigatório: o formulário vazio passa", () => {
    expect(validarTitular(FORM_TITULAR_VAZIO)).toBeNull();
    expect(paraLinha(FORM_TITULAR_VAZIO)).toEqual({
      person_kind: null, document: null, legal_name: null, trade_name: null, municipal_registration: null, legal_rep_name: null, legal_rep_cpf: null,
      postal_code: null, street: null, number: null, complement: null, district: null, city: null, state: null,
    });
  });

  it("o que foi preenchido precisa estar certo", () => {
    expect(validarTitular({ ...FORM_TITULAR_VAZIO, documento: "52998224725" })).toMatch(/pessoa física ou de empresa/);
    expect(validarTitular({ ...pf, documento: "529.982.247-26" })).toBe("CPF inválido. Confira os números.");
    expect(validarTitular({ ...pf, tipo: "pj", documento: "11.222.333/0001-80" })).toBe("CNPJ inválido. Confira os números.");
    expect(validarTitular({ ...pf, tipo: "pj", documento: "11.222.333/0001-81", responsavelCpf: "123.456.789-00" })).toBe("CPF do responsável legal inválido.");
    expect(validarTitular({ ...pf, cep: "0131" })).toBe("CEP incompleto: são 8 números.");
    expect(validarTitular({ ...pf, uf: "São" })).toMatch(/sigla/);
    expect(validarTitular(pf)).toBeNull();
  });

  it("grava só dígitos, sem espaços sobrando, UF maiúscula e sem campos de empresa na pessoa física", () => {
    const l = paraLinha(pf);
    expect(l).toMatchObject({ person_kind: "pf", document: "52998224725", legal_name: "Mariana Tavares", postal_code: "01310100", state: "SP", trade_name: null, legal_rep_name: null });
  });

  it("empresa: CNPJ alfanumérico em maiúsculas e responsável legal", () => {
    const l = paraLinha({ ...FORM_TITULAR_VAZIO, tipo: "pj", documento: "12.abc.345/01de-35", responsavelNome: "Mateus Tiano", responsavelCpf: "529.982.247-25", nomeFantasia: "Area" });
    expect(l).toMatchObject({ person_kind: "pj", document: "12ABC34501DE35", legal_rep_name: "Mateus Tiano", legal_rep_cpf: "52998224725", trade_name: "Area" });
  });

  it("ida e volta do banco para a tela", () => {
    const f = deLinha(paraLinha(pf));
    expect(f).toMatchObject({ tipo: "pf", documento: "529.982.247-25", cep: "01310-100", uf: "SP", razaoSocial: "Mariana Tavares" });
    expect(deLinha(null)).toEqual(FORM_TITULAR_VAZIO);
  });

  it("completo só com tipo, documento, nome e endereço (e responsável, na empresa)", () => {
    const l = paraLinha(pf);
    expect(cadastroCompleto(l)).toBe(true);
    expect(cadastroCompleto({ ...l, number: null })).toBe(false);
    expect(cadastroCompleto({ ...l, person_kind: "pj" })).toBe(false);
    expect(cadastroCompleto(null)).toBe(false);
  });

  it("endereço numa linha para a Plataforma", () => {
    expect(enderecoEmUmaLinha({ street: "Av. Paulista", number: "1000", complement: "sala 5", district: "Bela Vista", city: "São Paulo", state: "SP", postal_code: "01310100" }))
      .toBe("Av. Paulista, 1000 · sala 5 · Bela Vista · São Paulo/SP · CEP 01310-100");
    expect(enderecoEmUmaLinha({})).toBe("");
  });
});

describe("busca de CEP e endereço do CNPJ", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lê BrasilAPI e ViaCEP", () => {
    expect(deCepBrasilApi({ street: "Avenida Paulista", neighborhood: "Bela Vista", city: "São Paulo", state: "SP" })).toEqual({ logradouro: "Avenida Paulista", bairro: "Bela Vista", cidade: "São Paulo", uf: "SP" });
    expect(deViaCep({ logradouro: "", bairro: "Centro", localidade: "Itu", uf: "SP" })).toEqual({ logradouro: null, bairro: "Centro", cidade: "Itu", uf: "SP" });
  });

  it("cai para o ViaCEP quando a BrasilAPI falha; ViaCEP com erro = CEP não existe", async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 500 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ logradouro: "Rua A", bairro: "B", localidade: "Itu", uf: "SP" })));
    vi.stubGlobal("fetch", fetch);
    expect(await consultarCep("13300-000")).toMatchObject({ cidade: "Itu" });
    expect(fetch).toHaveBeenCalledTimes(2);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("", { status: 404 })).mockResolvedValueOnce(new Response(JSON.stringify({ erro: true }))));
    expect(await consultarCep("99999999")).toBeNull();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(consultarCep("01310100")).rejects.toThrow("indisponível");
    expect(await consultarCep("0131")).toBeNull();
  });

  it("a consulta de CNPJ traz o endereço quando a fonte tem CEP", () => {
    expect(deBrasilApi({ cnpj: "11222333000181", razao_social: "X", cep: "01310100", descricao_tipo_de_logradouro: "AVENIDA", logradouro: "PAULISTA", numero: "1000", complemento: "", bairro: "BELA VISTA" }).endereco)
      .toEqual({ cep: "01310100", logradouro: "AVENIDA PAULISTA", numero: "1000", complemento: null, bairro: "BELA VISTA" });
    expect(deCnpjWs({ razao_social: "Y", estabelecimento: { cep: "13300-000", tipo_logradouro: "Rua", logradouro: "A", numero: "S/N", bairro: "Centro" } }).endereco)
      .toEqual({ cep: "13300000", logradouro: "Rua A", numero: "S/N", complemento: null, bairro: "Centro" });
    expect(deBrasilApi({ razao_social: "Z" }).endereco).toBeUndefined();
  });
});
