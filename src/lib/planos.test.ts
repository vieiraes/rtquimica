import { describe, expect, it } from "vitest";
import {
  contador, descreverMudanca, LIMITES_PADRAO, ROTULO_PLANO, textoLimite, validarLimites, validarLimitesDosPlanos, validarPlanoDoCliente,
} from "../../supabase/functions/_shared/planos";
import { lerMeusLimites, LIMITES_INICIAIS } from "./limites";

describe("validarLimites", () => {
  it("aceita números nas faixas e trata vazio/nulo como sem limite", () => {
    expect(validarLimites({ rts_por_quimico: "20", ia_pedidos_mes: 0, quimicos: null })).toEqual({ ok: true, valor: { rts_por_quimico: 20, ia_pedidos_mes: 0, quimicos: null } });
    expect(validarLimites({ rts_por_quimico: "", ia_pedidos_mes: undefined, quimicos: " 3 " })).toEqual({ ok: true, valor: { rts_por_quimico: null, ia_pedidos_mes: null, quimicos: 3 } });
  });

  it("recusa fora da faixa, decimal e texto, dizendo qual campo", () => {
    const zeroRts = validarLimites({ rts_por_quimico: 0 });
    expect(zeroRts.ok).toBe(false);
    if (!zeroRts.ok) expect(zeroRts.erro).toMatch(/^RTs em vigor por químico: use um número inteiro de 1 a 999/);
    expect(validarLimites({ quimicos: 0 }).ok).toBe(false);
    expect(validarLimites({ ia_pedidos_mes: 100000 }).ok).toBe(false);
    expect(validarLimites({ rts_por_quimico: 2.5 }).ok).toBe(false);
    expect(validarLimites({ rts_por_quimico: "seis" }).ok).toBe(false);
  });
});

describe("validarLimitesDosPlanos", () => {
  it("exige os três planos e aponta o plano com erro", () => {
    const ok = { rts_por_quimico: 6, ia_pedidos_mes: 60, quimicos: null };
    expect(validarLimitesDosPlanos({ planos: { basic: ok, pro: ok, enterprise: ok } }).ok).toBe(true);
    const falta = validarLimitesDosPlanos({ planos: { basic: ok, pro: ok } });
    expect(falta.ok ? "" : falta.erro).toBe("Faltaram os limites do plano Empresarial.");
    const ruim = validarLimitesDosPlanos({ planos: { basic: ok, pro: { ...ok, quimicos: -1 }, enterprise: ok } });
    expect(ruim.ok ? "" : ruim.erro).toMatch(/^Profissional: Químicos no escritório/);
  });
});

describe("validarPlanoDoCliente", () => {
  it("Personalizado leva os limites; os outros planos zeram os limites próprios", () => {
    expect(validarPlanoDoCliente({ plano: "custom", limites: { rts_por_quimico: 20, ia_pedidos_mes: null, quimicos: 10 }, cobranca_manual: true }))
      .toEqual({ ok: true, valor: { plano: "custom", limites: { rts_por_quimico: 20, ia_pedidos_mes: null, quimicos: 10 }, cobranca_manual: true } });
    expect(validarPlanoDoCliente({ plano: "pro", limites: { rts_por_quimico: 99 } }))
      .toEqual({ ok: true, valor: { plano: "pro", limites: { rts_por_quimico: null, ia_pedidos_mes: null, quimicos: null }, cobranca_manual: false } });
  });

  it("recusa plano desconhecido e limite inválido no Personalizado", () => {
    expect(validarPlanoDoCliente({ plano: "gold" })).toEqual({ ok: false, erro: "Plano inválido." });
    expect(validarPlanoDoCliente({ plano: "custom", limites: { rts_por_quimico: 0 } }).ok).toBe(false);
  });
});

describe("textos", () => {
  it("textoLimite com singular, plural e sem limite", () => {
    expect(textoLimite("rts_por_quimico", 6)).toBe("6 RTs em vigor por químico");
    expect(textoLimite("rts_por_quimico", 1)).toBe("1 RT em vigor por químico");
    expect(textoLimite("quimicos", null)).toBe("Equipe sem limite de químicos");
    expect(textoLimite("ia_pedidos_mes", 1500)).toBe("1.500 pedidos à IA por químico no mês");
  });

  it("contador do menu: 3/6, ou só 3 sem limite", () => {
    expect(contador(3, 6)).toBe("3/6");
    expect(contador(3, null)).toBe("3");
  });

  it("descreverMudanca lista só o que mudou", () => {
    expect(descreverMudanca(
      { plano: "pro", rts_por_quimico: 6, ia_pedidos_mes: 60, quimicos: null, cobranca_manual: false },
      { plano: "custom", rts_por_quimico: 20, ia_pedidos_mes: 60, quimicos: 5, cobranca_manual: true },
    )).toEqual([
      "Plano: Profissional → Personalizado",
      "RTs em vigor por químico: 6 → 20",
      "Químicos no escritório: sem limite → 5",
      "Cobrança manual ligada",
    ]);
    expect(descreverMudanca({ rts_por_quimico: 6, ia_pedidos_mes: 60, quimicos: null }, { rts_por_quimico: 6, ia_pedidos_mes: null, quimicos: null }))
      .toEqual(["Pedidos à IA por químico no mês: 60 → sem limite"]);
  });

  it("rótulo do Personalizado e padrão de partida", () => {
    expect(ROTULO_PLANO.custom).toBe("Personalizado");
    expect(LIMITES_PADRAO).toEqual({ rts_por_quimico: 6, ia_pedidos_mes: 60, quimicos: null });
  });
});

describe("lerMeusLimites", () => {
  it("sem resposta usa o padrão; com resposta, nulos viram sem limite", () => {
    expect(lerMeusLimites(null)).toEqual(LIMITES_INICIAIS);
    expect(lerMeusLimites({ plano: "custom", rts_por_quimico: null, ia_pedidos_mes: 200, quimicos: 4, cobranca_manual: true }))
      .toEqual({ plano: "custom", rts_por_quimico: null, ia_pedidos_mes: 200, quimicos: 4, cobranca_manual: true });
  });
});
