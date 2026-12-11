import { describe, expect, it } from "vitest";
import { statusCliente } from "./status-cliente";

const c = (extra: Partial<{ ativo: boolean; prospeccao: boolean }> = {}) => ({ ativo: true, prospeccao: false, ...extra });
const s = (...status: Array<"proposal" | "declined" | "active" | "done" | "canceled">) => status.map((x) => ({ status: x }));

describe("statusCliente", () => {
  it("desativado vence qualquer outra regra", () => {
    expect(statusCliente(c({ ativo: false }), s("active"))).toBe("desativado");
    expect(statusCliente(c({ ativo: false, prospeccao: true }), s("proposal"))).toBe("desativado");
  });

  it("ativo: ao menos um serviço ativo, mesmo com proposta de venda adicional", () => {
    expect(statusCliente(c(), s("active"))).toBe("ativo");
    expect(statusCliente(c(), s("done", "active", "proposal"))).toBe("ativo");
  });

  it("proposta enviada: prospect com proposta aguardando", () => {
    expect(statusCliente(c({ prospeccao: true }), s("proposal"))).toBe("proposta");
    expect(statusCliente(c({ prospeccao: true }), s("declined", "proposal"))).toBe("proposta");
  });

  it("prospect: sem proposta em aberto (inclui quem só tem recusada)", () => {
    expect(statusCliente(c({ prospeccao: true }), [])).toBe("prospect");
    expect(statusCliente(c({ prospeccao: true }), s("declined"))).toBe("prospect");
  });

  it("sem serviço ativo: já contratou, mas hoje não tem nenhum ativo", () => {
    expect(statusCliente(c(), [])).toBe("sem-servico");
    expect(statusCliente(c(), s("done", "canceled"))).toBe("sem-servico");
    expect(statusCliente(c(), s("proposal"))).toBe("sem-servico");
  });
});
