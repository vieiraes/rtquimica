// Regras da Central de Ajuda que não dependem da tela: quem vê cada assunto, a busca e o assunto de cada página.
import type { Page } from "../../types";
import { ehQuimico, type Papel } from "../papeis";
import { GRUPOS, type Bloco, type Grupo, type Topico } from "./tipos";

/** Assunto que a Central de ajuda (menu do nome) abre em cada página. */
export const TOPICO_DA_PAGINA: Partial<Record<Page, string>> = {
  dashboard: "conhecendo-a-tela",
  clientes: "clientes",
  servicos: "servicos",
  projetos: "servicos",
  // Os endereços antigos da RT (/responsabilidades e /conformidade) abrem a lista de Serviços já filtrada pelo tipo RT
  rts: "servicos",
  alertas: "alertas",
  acoes: "diario",
  agenda: "agenda",
  checklist: "servicos",
  pops: "pops",
  financeiro: "financeiro",
  radar: "radar",
  perfil: "perfil",
  equipe: "equipe",
  assinatura: "assinatura",
  plataforma: "gestao-clientes",
};

/** Assunto da página para este papel, ou null quando não há (ou quem está logado não pode ver o assunto). */
export function topicoDaPagina(topicos: Topico[], page: Page, papel: Papel | null): string | null {
  const id = TOPICO_DA_PAGINA[page];
  const topico = id ? topicos.find((t) => t.id === id) : undefined;
  return topico && podeVer(topico, papel) ? topico.id : null;
}

/** Sem `papeis`, o assunto é de todo químico (titular e equipe); a gestão vê só o que for marcado para ela. */
export function podeVer(topico: Topico, papel: Papel | null): boolean {
  if (topico.papeis) return papel !== null && topico.papeis.includes(papel);
  return ehQuimico(papel);
}

export function topicosDoPapel(topicos: Topico[], papel: Papel | null): Topico[] {
  return topicos.filter((t) => podeVer(t, papel));
}

/** Assuntos agrupados na ordem do menu, sem grupo vazio. */
export function porGrupo(topicos: Topico[]): Array<{ id: Grupo; titulo: string; topicos: Topico[] }> {
  return GRUPOS.map((g) => ({ ...g, topicos: topicos.filter((t) => t.grupo === g.id) })).filter((g) => g.topicos.length > 0);
}

/** Minúsculas e sem acento: "comunicação" acha "comunicacao" e vice-versa. */
export const normalizar = (texto: string) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const textoDoBloco = (b: Bloco): string => {
  switch (b.tipo) {
    case "texto": case "dica": case "atencao": return b.texto;
    case "passos": return [b.titulo ?? "", ...b.passos].join(" ");
    case "tabela": return [b.titulo ?? "", ...b.colunas, ...b.linhas.flat()].join(" ");
    case "exemplo": return `${b.titulo} ${b.texto}`;
    case "tela": return b.legenda;
  }
};

/** Texto corrido do assunto, sem os ** do negrito, para mostrar trechos na busca. */
export function textoCompleto(t: Topico): string {
  return [...t.blocos.map(textoDoBloco), ...(t.perguntas ?? []).flatMap((p) => [p.pergunta, p.resposta])].join(" ").replace(/\*\*/g, "");
}

export interface Resultado {
  topico: Topico;
  /** Trecho do texto onde o termo aparece (vazio quando bateu só no título ou nas palavras-chave) */
  trecho: string;
}

/**
 * Busca por todas as palavras digitadas (em qualquer ordem). Título e palavras-chave pesam mais que o corpo.
 * Ex.: "comunicar crq" acha o assunto da comunicação mesmo que as palavras estejam em frases diferentes.
 */
export function buscar(topicos: Topico[], termo: string): Resultado[] {
  const palavras = normalizar(termo).split(/\s+/).filter((p) => p.length >= 2);
  if (palavras.length === 0) return [];
  const resultados: Array<Resultado & { pontos: number }> = [];
  for (const topico of topicos) {
    const cabeca = normalizar([topico.titulo, topico.resumo, ...(topico.palavras ?? [])].join(" "));
    const corpoOriginal = textoCompleto(topico);
    const corpo = normalizar(corpoOriginal);
    if (!palavras.every((p) => cabeca.includes(p) || corpo.includes(p))) continue;
    const pontos = palavras.reduce((soma, p) => soma + (normalizar(topico.titulo).includes(p) ? 10 : cabeca.includes(p) ? 5 : 1), 0);
    resultados.push({ topico, trecho: trechoCom(corpoOriginal, corpo, palavras), pontos });
  }
  return resultados.sort((a, b) => b.pontos - a.pontos).map(({ topico, trecho }) => ({ topico, trecho }));
}

/** ~140 caracteres em volta da primeira palavra achada no corpo (as posições batem: normalizar não muda o tamanho). */
function trechoCom(original: string, normalizado: string, palavras: string[]): string {
  const pos = palavras.map((p) => normalizado.indexOf(p)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  if (pos === undefined) return "";
  const inicio = Math.max(0, pos - 50);
  const fim = Math.min(original.length, pos + 90);
  return `${inicio > 0 ? "…" : ""}${original.slice(inicio, fim).trim()}${fim < original.length ? "…" : ""}`;
}

/** Assunto seguinte na ordem do menu (para o "Próximo assunto" no fim do artigo). */
export function proximo(topicos: Topico[], id: string): Topico | null {
  const ordem = porGrupo(topicos).flatMap((g) => g.topicos);
  const i = ordem.findIndex((t) => t.id === id);
  return i >= 0 && i < ordem.length - 1 ? ordem[i + 1] : null;
}
