// Catálogo de serviços da plataforma (Gestão › Serviços): validação do formulário e a ordem da lista. Código puro,
// testado em servicos.test.ts; quem grava é a tela da gestão, pelo RLS do superadmin (service_types e
// service_stage_templates com tenant_id nulo).
import { etapasDoTexto } from "./portal";

export const NOME_SERVICO = { min: 2, max: 80 };
export const DESCRICAO_MAX = 300;
export const ETAPAS_MAX = 40;
export const ETAPA_MAX = 160;

export interface ServicoValidado {
  nome: string;
  descricao: string | null;
  /** Etapas padrão em ordem; vazio = sem modelo da plataforma para o serviço */
  etapas: string[];
}

export function validarServico(
  entrada: { nome: string; descricao: string; etapas: string },
  outrosNomes: string[],
): { ok: true; valor: ServicoValidado } | { ok: false; erro: string } {
  const nome = entrada.nome.replace(/\s+/g, " ").trim();
  if (nome.length < NOME_SERVICO.min || nome.length > NOME_SERVICO.max) {
    return { ok: false, erro: `O nome do serviço precisa ter de ${NOME_SERVICO.min} a ${NOME_SERVICO.max} caracteres.` };
  }
  if (outrosNomes.some((n) => n.trim().toLowerCase() === nome.toLowerCase())) return { ok: false, erro: "Já existe um serviço com esse nome no catálogo." };
  const descricao = entrada.descricao.trim();
  if (descricao.length > DESCRICAO_MAX) return { ok: false, erro: `A descrição passa de ${DESCRICAO_MAX} caracteres.` };
  const linhas = entrada.etapas.split("\n").filter((l) => l.trim());
  if (linhas.length > ETAPAS_MAX) return { ok: false, erro: `No máximo ${ETAPAS_MAX} etapas.` };
  const etapas = etapasDoTexto(entrada.etapas);
  const longa = etapas.findIndex((e) => e.length > ETAPA_MAX);
  if (longa >= 0) return { ok: false, erro: `A etapa ${longa + 1} passa de ${ETAPA_MAX} caracteres.` };
  return { ok: true, valor: { nome, descricao: descricao || null, etapas } };
}

/**
 * Move um serviço uma posição para cima (-1) ou para baixo (+1) e devolve só as linhas cuja ordem mudou: troca a ordem
 * com o vizinho; se as duas forem iguais, renumera a lista de 10 em 10.
 */
export function moverNaOrdem<T extends { id: string; ordem: number }>(lista: T[], id: string, direcao: -1 | 1): Array<{ id: string; ordem: number }> {
  const ordenada = [...lista].sort((a, b) => a.ordem - b.ordem);
  const i = ordenada.findIndex((s) => s.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= ordenada.length) return [];
  if (ordenada[i].ordem !== ordenada[j].ordem) return [{ id: ordenada[i].id, ordem: ordenada[j].ordem }, { id: ordenada[j].id, ordem: ordenada[i].ordem }];
  [ordenada[i], ordenada[j]] = [ordenada[j], ordenada[i]];
  return ordenada.map((s, k) => ({ id: s.id, ordem: (k + 1) * 10 })).filter((n) => lista.find((s) => s.id === n.id)!.ordem !== n.ordem);
}

/** Ordem de um serviço novo: logo depois do último (um "Outro serviço" no fim, com 999, continua no fim). */
export function ordemDoNovo(lista: Array<{ nome: string; ordem: number }>): number {
  const normais = lista.filter((s) => s.ordem < 999);
  return (normais.length ? Math.max(...normais.map((s) => s.ordem)) : 0) + 10;
}
