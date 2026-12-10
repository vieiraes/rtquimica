import { describe, expect, it } from "vitest";
import {
  contador, CRQ_EMPRESAS_PADRAO, descreverMudanca, LIMITES_PADRAO, ROTULO_PLANO, textoCrq, textoLimite, validarLimites, validarLimitesDosPlanos, validarPlanoDoCliente,
} from "../../supabase/functions/_shared/planos";
import { lerMeusLimites, LIMITES_INICIAIS } from "./limites";

describe("validarLimites", () => {
  it("aceita números nas faixas e trata vazio/nulo como sem limite", () => {
    expect(validarLimites({ ia_pedidos_mes: 0, quimicos: null })).toEqual({ ok: true, valor: { ia_pedidos_mes: 0, quimicos: null } });
    expect(validarLimites({ ia_pedidos_mes: undefined, quimicos: " 3 " })).toEqual({ ok: true, valor: { ia_pedidos_mes: null, quimicos: 3 } });
  });

  it("recusa fora da faixa, decimal e texto, dizendo qual campo", () => {
    const zero = validarLimites({ quimicos: 0 });
    expect(zero.ok).toBe(false);
    if (!zero.ok) expect(zero.erro).toMatch(/^Químicos no escritório: use um número inteiro de 1 a 999/);
    expect(validarLimites({ ia_pedidos_mes: 100000 }).ok).toBe(false);
    expect(validarLimites({ quimicos: 2.5 }).ok).toBe(false);
    expect(validarLimites({ quimicos: "seis" }).ok).toBe(false);
  });

  it("o plano não limita mais RT: o campo antigo é ignorado", () => {
    expect(validarLimites({ rts_por_quimico: 0, ia_pedidos_mes: 10, quimicos: null })).toEqual({ ok: true, valor: { ia_pedidos_mes: 10, quimicos: null } });
  });
});

describe("validarLimitesDosPlanos", () => {
  it("exige os três planos e aponta o plano com erro", () => {
    const ok = { ia_pedidos_mes: 60, quimicos: null };
    expect(validarLimitesDosPlanos({ planos: { basic: ok, pro: ok, enterprise: ok } }).ok).toBe(true);
    const falta = validarLimitesDosPlanos({ planos: { basic: ok, pro: ok } });
    expect(falta.ok ? "" : falta.erro).toBe("Faltaram os limites do plano Empresarial.");
    const ruim = validarLimitesDosPlanos({ planos: { basic: ok, pro: { ...ok, quimicos: -1 }, enterprise: ok } });
    expect(ruim.ok ? "" : ruim.erro).toMatch(/^Profissional: Químicos no escritório/);
  });
});

describe("validarPlanoDoCliente", () => {
  it("Personalizado leva os limites; os outros planos zeram os limites próprios", () => {
    expect(validarPlanoDoCliente({ plano: "custom", limites: { ia_pedidos_mes: null, quimicos: 10 }, cobranca_manual: true }))
      .toEqual({ ok: true, valor: { plano: "custom", limites: { ia_pedidos_mes: null, quimicos: 10 }, cobranca_manual: true } });
    expect(validarPlanoDoCliente({ plano: "pro", limites: { quimicos: 99 } }))
      .toEqual({ ok: true, valor: { plano: "pro", limites: { ia_pedidos_mes: null, quimicos: null }, cobranca_manual: false } });
  });

  it("recusa plano desconhecido e limite inválido no Personalizado", () => {
    expect(validarPlanoDoCliente({ plano: "gold" })).toEqual({ ok: false, erro: "Plano inválido." });
    expect(validarPlanoDoCliente({ plano: "custom", limites: { quimicos: 0 } }).ok).toBe(false);
  });
});

describe("textos", () => {
  it("textoLimite com singular, plural e sem limite", () => {
    expect(textoLimite("quimicos", 1)).toBe("1 químico no escritório");
    expect(textoLimite("quimicos", null)).toBe("Equipe sem limite de químicos");
    expect(textoLimite("ia_pedidos_mes", 1500)).toBe("1.500 pedidos à IA por químico no mês");
  });

  it("regra do CRQ: 6 empresas por padrão, com singular", () => {
    expect(CRQ_EMPRESAS_PADRAO).toBe(6);
    expect(textoCrq(6)).toBe("Até 6 empresas com RT em vigor (regra do CRQ)");
    expect(textoCrq(1)).toBe("Até 1 empresa com RT em vigor (regra do CRQ)");
  });

  it("contador do menu: 3/6, ou só 3 sem limite", () => {
    expect(contador(3, 6)).toBe("3/6");
    expect(contador(3, null)).toBe("3");
  });

  it("descreverMudanca lista só o que mudou", () => {
    expect(descreverMudanca(
      { plano: "pro", ia_pedidos_mes: 60, quimicos: null, cobranca_manual: false },
      { plano: "custom", ia_pedidos_mes: 60, quimicos: 5, cobranca_manual: true },
    )).toEqual([
      "Plano: Profissional → Personalizado",
      "Químicos no escritório: sem limite → 5",
      "Cobrança manual ligada",
    ]);
    expect(descreverMudanca({ ia_pedidos_mes: 60, quimicos: null }, { ia_pedidos_mes: null, quimicos: null }))
      .toEqual(["Pedidos à IA por químico no mês: 60 → sem limite"]);
  });

  it("rótulo do Personalizado e padrão de partida", () => {
    expect(ROTULO_PLANO.custom).toBe("Personalizado");
    expect(LIMITES_PADRAO).toEqual({ ia_pedidos_mes: 60, quimicos: null });
  });
});

describe("lerMeusLimites", () => {
  it("sem resposta usa o padrão; com resposta, nulos viram sem limite e o CRQ vem do banco", () => {
    expect(lerMeusLimites(null)).toEqual(LIMITES_INICIAIS);
    expect(lerMeusLimites({ plano: "custom", ia_pedidos_mes: 200, quimicos: 4, cobranca_manual: true, crq_empresas: 4 }))
      .toEqual({ plano: "custom", ia_pedidos_mes: 200, quimicos: 4, cobranca_manual: true, crq_empresas: 4 });
    expect(lerMeusLimites({ plano: "pro", ia_pedidos_mes: null, quimicos: null }).crq_empresas).toBe(6);
  });
});
