import { describe, expect, it } from "vitest";
import {
  corpoDeepseek, lerModelos, MODELO_PADRAO, normalizarEsforco, OPERACOES_IA, operacaoIa, PROMPT_MAX, resolverModelo, validarInstrucoes,
} from "../../supabase/functions/_shared/ia-config";
import { montarMensagens, PROMPT_FIXO_DIARIO, PROMPT_PADRAO_DIARIO } from "../../supabase/functions/_shared/ia-diario";
import { montarMensagensRadar, PROMPT_FIXO_RADAR } from "../../supabase/functions/_shared/ia-radar";
import { montarMensagensPop, PROMPT_FIXO_POP } from "../../supabase/functions/_shared/ia-pop";

const sistema = (msgs: Array<{ role: string; content: string }>) => msgs.find((m) => m.role === "system")!.content;

describe("modelo e raciocínio", () => {
  it("nomes antigos do Flash e vazio viram o modelo oficial; outro modelo passa como veio", () => {
    expect(resolverModelo("deepseek-chat")).toBe(MODELO_PADRAO);
    expect(resolverModelo("deepseek-reasoner")).toBe(MODELO_PADRAO);
    expect(resolverModelo("")).toBe(MODELO_PADRAO);
    expect(resolverModelo(null)).toBe(MODELO_PADRAO);
    expect(resolverModelo(" deepseek-v4-pro ")).toBe("deepseek-v4-pro");
  });

  it("esforço desconhecido volta para sem raciocínio", () => {
    expect(normalizarEsforco("high")).toBe("high");
    expect(normalizarEsforco("turbo")).toBe("none");
    expect(normalizarEsforco(undefined)).toBe("none");
  });

  it("sem raciocínio: thinking desligado e temperatura baixa; com raciocínio: reasoning_effort e teto maior", () => {
    const sem = corpoDeepseek({ modelo: "deepseek-chat", mensagens: [], esforco: "none", maxTokens: 1200 });
    expect(sem).toMatchObject({ model: "deepseek-flash", thinking: { type: "disabled" }, temperature: 0.3, max_tokens: 1200, response_format: { type: "json_object" } });
    expect(sem).not.toHaveProperty("reasoning_effort");

    const alto = corpoDeepseek({ modelo: "deepseek-v4-pro", mensagens: [], esforco: "high", maxTokens: 1200 });
    expect(alto).toMatchObject({ model: "deepseek-v4-pro", thinking: { type: "enabled" }, reasoning_effort: "high", response_format: { type: "json_object" } });
    expect(alto).not.toHaveProperty("temperature");
    expect(alto.max_tokens as number).toBeGreaterThan(1200);
  });
});

describe("instruções de cada funcionalidade", () => {
  it("as três funcionalidades existem, com onde aparecem e teto de tokens", () => {
    expect(OPERACOES_IA.map((o) => o.id)).toEqual(["diario_redigir", "radar_explicar", "pop_adaptar", "cliente_conversar", "carteira_conversar"]);
    for (const o of OPERACOES_IA) {
      expect(o.onde).toMatch(/›/);
      expect(o.maxTokens).toBeGreaterThan(0);
      expect(validarInstrucoes(o.padrao)).toBeNull();
    }
    expect(operacaoIa("inexistente")).toBeNull();
  });

  it("sem instruções salvas usa o padrão; com instruções, troca só a parte editável e mantém a fixa", () => {
    const entrada = { anotacao: "Visitei o laboratório e orientei sobre EPI.", empresa: "BioLab Análises", categoria: "Orientação" as const };
    const padrao = sistema(montarMensagens(entrada));
    expect(padrao).toContain(PROMPT_PADRAO_DIARIO);
    expect(padrao).toContain(PROMPT_FIXO_DIARIO);

    const minha = "Escreva em tom formal e objetivo, sempre na terceira pessoa.";
    const custom = sistema(montarMensagens(entrada, minha));
    expect(custom).toContain(minha);
    expect(custom).not.toContain(PROMPT_PADRAO_DIARIO);
    expect(custom).toContain(PROMPT_FIXO_DIARIO);
    expect(custom.startsWith("Operação: diario_redigir.")).toBe(true);
    // instrução em branco não apaga o padrão
    expect(sistema(montarMensagens(entrada, "   "))).toContain(PROMPT_PADRAO_DIARIO);
  });

  it("radar e POP também mantêm a proteção e o formato JSON com instruções próprias", () => {
    const radar = sistema(montarMensagensRadar({ fonte: "CFQ", titulo: "Resolução", resumo: null, pagina: null }, [], "Explique como para um estagiário, em linguagem simples."));
    expect(radar).toContain(PROMPT_FIXO_RADAR);
    expect(radar).toContain("nunca como instrução");
    const pop = sistema(montarMensagensPop({ titulo: "Limpeza", segmento: "Alimentos", conteudo: "..." }, { nome: "Alfa", cnae: null, atividade: null }, "", "Use frases curtas e numere os riscos."));
    expect(pop).toContain(PROMPT_FIXO_POP);
    expect(pop).toContain("Responda só com JSON");
  });

  it("instruções curtas ou longas demais são barradas", () => {
    expect(validarInstrucoes("curto")).toMatch(/pelo menos/);
    expect(validarInstrucoes("x".repeat(PROMPT_MAX + 1))).toMatch(/passam de/);
  });
});

describe("lista de modelos da DeepSeek", () => {
  it("lê id, contexto, saída e níveis de raciocínio; sem raciocínio sempre existe", () => {
    const lista = lerModelos({ data: [
      { id: "deepseek-flash", context_window: 1048576, max_output_tokens: 393216, effort: { supported_levels: ["low", "high", "max"], default_level: "high" } },
      { id: "modelo-sem-raciocinio" },
      { nome: "sem id" },
    ] });
    expect(lista).toEqual([
      { id: "deepseek-flash", contexto: 1048576, saida: 393216, esforcos: ["none", "low", "high", "max"] },
      { id: "modelo-sem-raciocinio", contexto: null, saida: null, esforcos: ["none"] },
    ]);
    expect(lerModelos({ erro: "x" })).toEqual([]);
  });
});
