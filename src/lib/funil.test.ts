import { describe, expect, it } from "vitest";
import type { Cliente, Projeto } from "../types";
import { COLUNAS_FUNIL, montarFunil, totalFunil, transicaoFunil, type ColunaFunil } from "./funil";

const AGORA = Date.parse("2026-12-11T15:00:00Z");

const cliente = (id: string, extra: Partial<Cliente> = {}): Cliente => ({
  id, tipoDocumento: "cnpj", documento: null, nome: `Empresa ${id}`, nomeFantasia: null, cnae: null, atividade: null, cidade: null, uf: null,
  contatoNome: null, contatoCelular: null, contatoEmail: null, observacoes: null, segmento: null, prospeccao: false, necessidade: null,
  ativo: true, logo: null, criadoEm: "2026-12-01T10:00:00Z", ...extra,
});

const projeto = (id: string, clienteId: string, extra: Partial<Projeto> = {}): Projeto => ({
  id, clienteId, servicoId: "s1", responsavelId: null, titulo: `Serviço ${id}`, recorrente: false, status: "proposal", valor: 100_000, cobranca: null,
  inicio: "2026-12-01", prazo: null, concluidoEm: null, canceladoEm: null, observacoes: null, escopo: null, condicoes: null, validade: null,
  propostaEm: "2026-12-01T10:00:00Z", aceitaEm: null, recusadaEm: null, motivoRecusa: null, criadoEm: "2026-12-01T10:00:00Z", etapas: [], ...extra,
});

describe("transicaoFunil", () => {
  it("Prospect → Proposta enviada abre a nova proposta; Prospect → Ganho abre o novo serviço", () => {
    expect(transicaoFunil("prospect", "proposta")).toEqual({ ok: true, acao: "nova-proposta" });
    expect(transicaoFunil("prospect", "ganho")).toEqual({ ok: true, acao: "novo-servico" });
  });

  it("Proposta → Ganho é o aceite; proposta de RT passa pelo formulário da RT", () => {
    expect(transicaoFunil("proposta", "ganho")).toEqual({ ok: true, acao: "aceitar" });
    expect(transicaoFunil("proposta", "ganho", { propostaDeRt: true })).toEqual({ ok: true, acao: "aceitar-rt" });
  });

  it("Proposta → Perdido recusa e Perdido → Proposta reabre", () => {
    expect(transicaoFunil("proposta", "perdido")).toEqual({ ok: true, acao: "recusar" });
    expect(transicaoFunil("perdido", "proposta")).toEqual({ ok: true, acao: "reabrir" });
  });

  it("Ganho não volta para lugar nenhum", () => {
    for (const para of COLUNAS_FUNIL.filter((c) => c !== "ganho")) {
      const r = transicaoFunil("ganho", para);
      expect(r).toMatchObject({ ok: false });
      expect(r.ok === false && r.motivo).toContain("já foi contratado");
    }
  });

  it("bloqueia Prospect → Perdido, Proposta → Prospect e Perdido → Ganho/Prospect, sempre com o motivo", () => {
    const bloqueios: Array<[ColunaFunil, ColunaFunil]> = [["prospect", "perdido"], ["proposta", "prospect"], ["perdido", "ganho"], ["perdido", "prospect"]];
    for (const [de, para] of bloqueios) {
      const r = transicaoFunil(de, para);
      expect(r.ok).toBe(false);
      expect(r.ok === false && r.motivo.length).toBeGreaterThan(10);
    }
  });

  it("soltar na mesma coluna não é transição", () => {
    for (const c of COLUNAS_FUNIL) expect(transicaoFunil(c, c).ok).toBe(false);
  });
});

describe("montarFunil", () => {
  const colunas = (cs: Cliente[], ps: Projeto[]) => montarFunil(cs, ps, AGORA).map((c) => `${c.coluna}:${c.chave}`);

  it("prospect sem proposta fica em Prospect; com proposta aguardando vai para Proposta enviada", () => {
    const cs = [cliente("a", { prospeccao: true }), cliente("b", { prospeccao: true })];
    expect(colunas(cs, [projeto("p1", "b")]).sort()).toEqual(["proposta:s-p1", "prospect:c-a"]);
  });

  it("proposta de cliente que já contratou aparece com a marca Cliente", () => {
    const cartoes = montarFunil([cliente("a")], [projeto("p1", "a")], AGORA);
    expect(cartoes).toHaveLength(1);
    expect(cartoes[0]).toMatchObject({ coluna: "proposta", jaCliente: true });
  });

  it("Ganho e Perdido guardam só os últimos 30 dias", () => {
    const cs = [cliente("a")];
    const ps = [
      projeto("g1", "a", { status: "active", aceitaEm: "2026-12-08T12:00:00Z" }),
      projeto("g2", "a", { status: "active", aceitaEm: "2026-10-01T12:00:00Z" }),
      projeto("x1", "a", { status: "declined", recusadaEm: "2026-12-05T12:00:00Z" }),
      projeto("x2", "a", { status: "declined", recusadaEm: "2026-09-05T12:00:00Z" }),
      projeto("c1", "a", { status: "active", aceitaEm: null }),
    ];
    expect(colunas(cs, ps).sort()).toEqual(["ganho:s-g1", "perdido:s-x1"]);
  });

  it("quem só tem proposta recusada continua em Prospect e também aparece em Perdido", () => {
    const cs = [cliente("a", { prospeccao: true })];
    const ps = [projeto("x1", "a", { status: "declined", recusadaEm: "2026-12-05T12:00:00Z" })];
    expect(colunas(cs, ps).sort()).toEqual(["perdido:s-x1", "prospect:c-a"]);
  });

  it("cliente desativado fica de fora", () => {
    expect(montarFunil([cliente("a", { ativo: false, prospeccao: true })], [projeto("p1", "a")], AGORA)).toEqual([]);
  });

  it("ordena a Proposta enviada pela validade mais próxima, sem validade por último", () => {
    const cs = [cliente("a")];
    const ps = [projeto("p1", "a", { validade: null }), projeto("p2", "a", { validade: "2026-12-20" }), projeto("p3", "a", { validade: "2026-12-12" })];
    expect(colunas(cs, ps)).toEqual(["proposta:s-p3", "proposta:s-p2", "proposta:s-p1"]);
  });
});

describe("totalFunil", () => {
  it("soma mensal e pontual à parte, sem contar quem não tem valor", () => {
    const cs = cliente("a");
    const cartao = (p: Projeto) => ({ chave: p.id, coluna: "proposta" as const, cliente: cs, projeto: p, jaCliente: true });
    const t = totalFunil([
      cartao(projeto("1", "a", { recorrente: true, valor: 300_000 })),
      cartao(projeto("2", "a", { recorrente: true, valor: 50_000 })),
      cartao(projeto("3", "a", { valor: 120_000 })),
      cartao(projeto("4", "a", { valor: null })),
    ]);
    expect(t).toEqual({ mensal: 350_000, pontual: 120_000, nMensal: 2, nPontual: 1 });
  });

  it("Prospect não soma", () => {
    expect(totalFunil([{ chave: "c-a", coluna: "prospect", cliente: cliente("a"), projeto: null, jaCliente: false }])).toEqual({ mensal: 0, pontual: 0, nMensal: 0, nPontual: 0 });
  });
});
