// Configuração da IA (DeepSeek) que a gestão do produto ajusta na aba IA de "Clientes e contas": modelo, raciocínio
// e instruções de cada funcionalidade. Código puro (sem Deno): a função `ia` monta a chamada com isto, a tela da gestão
// mostra os padrões e o Vitest testa. Modelo inspirado no Chef Suite (aba Configuração da IA).
// Doc da DeepSeek: https://api-docs.deepseek.com/guides/thinking_mode (thinking ligado/desligado e reasoning_effort).
import { PROMPT_FIXO_DIARIO, PROMPT_PADRAO_DIARIO } from "./ia-diario.ts";
import { PROMPT_FIXO_RADAR, PROMPT_PADRAO_RADAR } from "./ia-radar.ts";
import { PROMPT_FIXO_POP, PROMPT_PADRAO_POP } from "./ia-pop.ts";
import { PROMPT_FIXO_CONVERSA, PROMPT_PADRAO_CARTEIRA, PROMPT_PADRAO_CLIENTE } from "./ia-cliente.ts";

/** "none" desliga o raciocínio (thinking) da DeepSeek: mais rápido e barato. */
export type Esforco = "none" | "low" | "high" | "max";
export const ESFORCOS: Esforco[] = ["none", "low", "high", "max"];
export const ROTULO_ESFORCO: Record<Esforco, string> = { none: "Sem raciocínio", low: "Baixo", high: "Alto", max: "Máximo" };

/** Modelo oficial do Flash desde 17/10/2026; os nomes antigos ainda são aceitos pela DeepSeek como apelido. */
export const MODELO_PADRAO = "deepseek-flash";
const APELIDOS_DO_FLASH = ["deepseek-chat", "deepseek-reasoner", "deepseek-v4-flash"];

export function resolverModelo(salvo: unknown): string {
  const m = typeof salvo === "string" ? salvo.trim() : "";
  return !m || APELIDOS_DO_FLASH.includes(m) ? MODELO_PADRAO : m;
}

export function normalizarEsforco(valor: unknown, padrao: Esforco = "none"): Esforco {
  return ESFORCOS.includes(valor as Esforco) ? (valor as Esforco) : padrao;
}

export type OperacaoIa = "diario_redigir" | "radar_explicar" | "pop_adaptar" | "cliente_conversar" | "carteira_conversar";

export interface DefinicaoOperacao {
  id: OperacaoIa;
  rotulo: string;
  /** Onde o químico encontra a funcionalidade */
  onde: string;
  /** Sugestão de raciocínio para a gestão */
  dica: string;
  padrao: string;
  fixo: string;
  /** Teto de tokens da resposta sem raciocínio */
  maxTokens: number;
}

export const OPERACOES_IA: DefinicaoOperacao[] = [
  {
    id: "diario_redigir",
    rotulo: "Redigir o diário",
    onde: "Diário e agenda › Registrar ação › botão \"Redigir com IA\"",
    dica: "Tarefa de redação: sem raciocínio já resolve, mais rápido e barato.",
    padrao: PROMPT_PADRAO_DIARIO,
    fixo: PROMPT_FIXO_DIARIO,
    maxTokens: 1200,
  },
  {
    id: "radar_explicar",
    rotulo: "Explicar novidade do radar",
    onde: "Radar regulatório › botão \"Explicar com IA\" em cada novidade",
    dica: "Precisa cruzar a norma com as empresas do químico: raciocínio baixo deixa a análise mais cuidadosa.",
    padrao: PROMPT_PADRAO_RADAR,
    fixo: PROMPT_FIXO_RADAR,
    maxTokens: 900,
  },
  {
    id: "pop_adaptar",
    rotulo: "Adaptar POP",
    onde: "Biblioteca de POPs › \"Usar este modelo\" › botão \"Gerar rascunho com IA\"",
    dica: "Texto longo e técnico: raciocínio baixo ou alto melhora a adaptação, com mais demora.",
    padrao: PROMPT_PADRAO_POP,
    fixo: PROMPT_FIXO_POP,
    maxTokens: 2500,
  },
  {
    id: "cliente_conversar",
    rotulo: "IA do cliente",
    onde: "Clientes › ficha do cliente › aba \"IA do cliente\"",
    dica: "Responde sobre o andamento lendo os dados do cliente: sem raciocínio já resolve; baixo ajuda em perguntas que cruzam muitos projetos.",
    padrao: PROMPT_PADRAO_CLIENTE,
    fixo: PROMPT_FIXO_CONVERSA,
    maxTokens: 1500,
  },
  {
    id: "carteira_conversar",
    rotulo: "IA da carteira",
    onde: "Projetos › botão \"Perguntar à IA\"",
    dica: "Lê todos os clientes e projetos: raciocínio baixo deixa as respostas sobre a carteira mais cuidadosas.",
    padrao: PROMPT_PADRAO_CARTEIRA,
    fixo: PROMPT_FIXO_CONVERSA,
    maxTokens: 2000,
  },
];

export const operacaoIa = (id: string) => OPERACOES_IA.find((o) => o.id === id) ?? null;

/** Tamanho das instruções editáveis (o banco barra o mesmo intervalo). */
export const PROMPT_MIN = 20;
export const PROMPT_MAX = 4000;

export function validarInstrucoes(texto: string): string | null {
  const t = texto.trim();
  if (t.length < PROMPT_MIN) return `Escreva pelo menos ${PROMPT_MIN} caracteres, ou use "Restaurar padrão".`;
  if (t.length > PROMPT_MAX) return `As instruções passam de ${PROMPT_MAX} caracteres.`;
  return null;
}

/** Com raciocínio, a DeepSeek gasta tokens pensando antes de responder: o teto cresce para a resposta não sair cortada. */
const FOLGA_RACIOCINIO: Record<Esforco, number> = { none: 0, low: 2000, high: 6000, max: 12000 };

/** Corpo da chamada (Chat Completions, formato OpenAI), sempre com saída em JSON. */
export function corpoDeepseek(p: { modelo: string; mensagens: unknown[]; esforco: Esforco; maxTokens: number }): Record<string, unknown> {
  const corpo: Record<string, unknown> = {
    model: resolverModelo(p.modelo),
    messages: p.mensagens,
    max_tokens: p.maxTokens + FOLGA_RACIOCINIO[p.esforco],
    response_format: { type: "json_object" },
  };
  if (p.esforco === "none") {
    corpo.thinking = { type: "disabled" };
    corpo.temperature = 0.3; // com raciocínio ligado a DeepSeek ignora temperature
  } else {
    corpo.thinking = { type: "enabled" };
    corpo.reasoning_effort = p.esforco;
  }
  return corpo;
}

export interface ModeloDeepseek {
  id: string;
  contexto: number | null;
  saida: number | null;
  esforcos: Esforco[];
}

/** Lista de modelos da API (/models) no formato da tela. A DeepSeek muda a lista: nunca fica fixa no código. */
export function lerModelos(json: unknown): ModeloDeepseek[] {
  const dados = (json as { data?: unknown })?.data;
  if (!Array.isArray(dados)) return [];
  return dados
    .map((m: Record<string, unknown>) => {
      const niveis = (m.effort as { supported_levels?: unknown } | undefined)?.supported_levels;
      return {
        id: String(m.id ?? ""),
        contexto: Number(m.context_window ?? 0) || null,
        saida: Number(m.max_output_tokens ?? 0) || null,
        esforcos: ["none" as Esforco, ...(Array.isArray(niveis) ? niveis.filter((n): n is Esforco => ESFORCOS.includes(n as Esforco) && n !== "none") : [])],
      };
    })
    .filter((m) => m.id);
}
