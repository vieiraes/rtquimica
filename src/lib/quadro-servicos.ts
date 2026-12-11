// Quadro de serviços (docs/UIUX.md §2.2): em que coluna cada serviço contratado fica e o que acontece quando ele
// muda de coluna. Funções puras, sem tela nem banco: a tela chama, mostra o modal que o resultado pede e só então
// grava (com as funções que já existem em portal-dados). Nada de estado novo no banco: a coluna sai do status, das
// etapas e das datas.
import type { Projeto } from "../types";
import { diasEntre, etapaTravada, podeConcluir } from "./portal";

export type ColunaServico = "iniciar" | "andamento" | "travado" | "concluido";

export const COLUNAS_SERVICO: ColunaServico[] = ["iniciar", "andamento", "travado", "concluido"];
export const ROTULO_COLUNA_SERVICO: Record<ColunaServico, string> = {
  iniciar: "A iniciar",
  andamento: "Em andamento",
  travado: "Travado",
  concluido: "Concluído",
};

/** Quantos dias um serviço concluído ou encerrado continua aparecendo no quadro */
export const DIAS_CONCLUIDO_NO_QUADRO = 30;

type ParaColuna = Pick<Projeto, "status" | "inicio" | "etapas" | "concluidoEm">;

/**
 * Coluna do serviço, ou null quando ele não entra no quadro: proposta, recusada, cancelado e concluído há mais de 30
 * dias. Travado vale mais que "a iniciar": a etapa travada é o que o químico precisa ver.
 */
export function colunaDoServico(p: ParaColuna, hoje: string): ColunaServico | null {
  if (p.status === "done") {
    if (!p.concluidoEm) return "concluido";
    return diasEntre(p.concluidoEm.slice(0, 10), hoje) <= DIAS_CONCLUIDO_NO_QUADRO ? "concluido" : null;
  }
  if (p.status !== "active") return null;
  if (etapaTravada(p)) return "travado";
  return p.inicio > hoje ? "iniciar" : "andamento";
}

/** O que o quadro precisa saber do serviço para decidir a transição */
export interface ContextoExecucao {
  recorrente: boolean;
  /** Serviço do tipo RT (RN-022: quem encerra é o fluxo da RT) */
  ehRt: boolean;
  /** Etapas ainda não concluídas */
  etapasAbertas: number;
  temEtapas: boolean;
  /** `podeConcluir` de portal.ts: todas as etapas feitas (ou nenhuma etapa) */
  podeConcluir: boolean;
}

export const contextoDoServico = (p: Pick<Projeto, "recorrente" | "etapas">, ehRt: boolean): ContextoExecucao => ({
  recorrente: p.recorrente,
  ehRt,
  etapasAbertas: p.etapas.filter((e) => e.status !== "done").length,
  temEtapas: p.etapas.length > 0,
  podeConcluir: podeConcluir(p),
});

/**
 * O que fazer ao mover:
 * - iniciar-hoje: início passa a hoje (sem modal; a tela oferece Desfazer)
 * - travar: modal "Travar serviço" (etapa + motivo; sem etapas, o modal pede o nome de uma etapa)
 * - destravar: confirmação simples, a etapa volta para "Em andamento"
 * - concluir: modal com a data de conclusão
 * - encerrar: serviço recorrente, modal com a data de fim
 * - encerrar-rt: abre o fluxo já existente de Encerrar RT
 * - reativar: confirmação simples, o recorrente volta a ficar ativo
 */
export type AcaoExecucao = "iniciar-hoje" | "travar" | "destravar" | "concluir" | "encerrar" | "encerrar-rt" | "reativar";

export type ResultadoExecucao =
  | { ok: true; acao: AcaoExecucao }
  /** abrirFicha: o aviso traz o botão "Abrir ficha" (faltam etapas) */
  | { ok: false; motivo: string; abrirFicha?: boolean };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Transição de coluna do quadro de serviços (UIUX.md §2.2). Mesma coluna não é movimento. */
export function transicaoExecucao(de: ColunaServico, para: ColunaServico, ctx: ContextoExecucao): ResultadoExecucao {
  if (de === para) return { ok: false, motivo: "O serviço já está nesta coluna." };

  if (de === "concluido") {
    if (ctx.ehRt) return { ok: false, motivo: "A RT encerrada não volta pelo quadro: use Desfazer encerramento no menu ⋮ da ficha, quando ainda der." };
    if (!ctx.recorrente) return { ok: false, motivo: "Serviço concluído não reabre." };
    if (para === "andamento") return { ok: true, acao: "reativar" };
    if (para === "iniciar") return { ok: false, motivo: "Serviço que já começou não volta para A iniciar." };
    return { ok: false, motivo: "Reative o serviço (Em andamento) antes de travar." };
  }

  if (para === "iniciar") return { ok: false, motivo: "Serviço que já começou não volta para A iniciar." };

  if (de === "iniciar") {
    if (para === "andamento") {
      if (ctx.ehRt) return { ok: false, motivo: "O início da RT é o do documento: mude em Editar RT." };
      return { ok: true, acao: "iniciar-hoje" };
    }
    return { ok: false, motivo: para === "travado" ? "Comece o serviço (Em andamento) antes de travar." : "Comece o serviço (Em andamento) antes de concluir." };
  }

  if (para === "travado") {
    if (de === "travado") return { ok: false, motivo: "O serviço já está travado." };
    return { ok: true, acao: "travar" };
  }

  if (para === "andamento") {
    // de = travado
    return { ok: true, acao: "destravar" };
  }

  // para = concluido, de = andamento ou travado
  if (ctx.ehRt) return { ok: true, acao: "encerrar-rt" };
  if (ctx.recorrente) return { ok: true, acao: "encerrar" };
  if (!ctx.podeConcluir) {
    return { ok: false, motivo: `Faltam ${plural(ctx.etapasAbertas, "etapa", "etapas")} para concluir.`, abrirFicha: true };
  }
  return { ok: true, acao: "concluir" };
}

/**
 * Motivo de o movimento não valer (null quando vale): é o que o `Quadro` usa para marcar destinos e recusar o soltar.
 * "Faltam etapas" não entra aqui: o movimento segue e a tela mostra o aviso com o botão Abrir ficha (o cartão não sai do lugar).
 */
export const motivoBloqueioExecucao = (de: ColunaServico, para: ColunaServico, ctx: ContextoExecucao): string | null => {
  const r = transicaoExecucao(de, para, ctx);
  return r.ok || r.abrirFicha ? null : r.motivo;
};
