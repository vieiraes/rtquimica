import { describe, expect, it } from "vitest";
import type { Etapa, Projeto, StatusEtapa } from "../types";
import { colunaDoServico, contextoDoServico, motivoBloqueioExecucao, transicaoExecucao, type ColunaServico, type ContextoExecucao } from "./quadro-servicos";

const HOJE = "2026-12-11";

const etapa = (posicao: number, status: StatusEtapa): Etapa => ({
  id: `e${posicao}`, projetoId: "p1", posicao, nome: `Etapa ${posicao}`, status, prazo: null, motivoTrava: status === "blocked" ? "Aguardando o cliente" : null,
  travadaEm: null, concluidaEm: null, observacoes: null,
});

const servico = (extra: Partial<Pick<Projeto, "status" | "inicio" | "etapas" | "concluidoEm">> = {}) => ({
  status: "active" as const, inicio: "2026-12-01", etapas: [] as Etapa[], concluidoEm: null as string | null, ...extra,
});

const ctx = (extra: Partial<ContextoExecucao> = {}): ContextoExecucao => ({ recorrente: false, ehRt: false, etapasAbertas: 0, temEtapas: false, podeConcluir: true, ...extra });

describe("Quadro de serviços: coluna de cada serviço", () => {
  it("ativo que começa depois de hoje fica em A iniciar; que já começou, em Em andamento (inclusive começando hoje)", () => {
    expect(colunaDoServico(servico({ inicio: "2026-12-20" }), HOJE)).toBe("iniciar");
    expect(colunaDoServico(servico({ inicio: HOJE }), HOJE)).toBe("andamento");
    expect(colunaDoServico(servico(), HOJE)).toBe("andamento");
  });

  it("etapa travada leva para Travado, mesmo antes da data de início", () => {
    expect(colunaDoServico(servico({ etapas: [etapa(1, "done"), etapa(2, "blocked")] }), HOJE)).toBe("travado");
    expect(colunaDoServico(servico({ inicio: "2026-12-20", etapas: [etapa(1, "blocked")] }), HOJE)).toBe("travado");
  });

  it("concluído ou encerrado entra por 30 dias; depois sai do quadro", () => {
    expect(colunaDoServico(servico({ status: "done", concluidoEm: "2026-12-08T12:00:00Z" }), HOJE)).toBe("concluido");
    expect(colunaDoServico(servico({ status: "done", concluidoEm: "2026-11-11T12:00:00Z" }), HOJE)).toBe("concluido");
    expect(colunaDoServico(servico({ status: "done", concluidoEm: "2026-11-10T12:00:00Z" }), HOJE)).toBeNull();
    expect(colunaDoServico(servico({ status: "done" }), HOJE)).toBe("concluido");
  });

  it("proposta, recusada e cancelado não entram no quadro", () => {
    expect(colunaDoServico(servico({ status: "proposal" }), HOJE)).toBeNull();
    expect(colunaDoServico(servico({ status: "declined" }), HOJE)).toBeNull();
    expect(colunaDoServico(servico({ status: "canceled" }), HOJE)).toBeNull();
  });
});

describe("Quadro de serviços: transicaoExecucao", () => {
  it("A iniciar → Em andamento ajusta o início para hoje", () => {
    expect(transicaoExecucao("iniciar", "andamento", ctx())).toEqual({ ok: true, acao: "iniciar-hoje" });
  });

  it("A iniciar de uma RT não ajusta o início (ele vem do documento da RT)", () => {
    expect(transicaoExecucao("iniciar", "andamento", ctx({ ehRt: true, recorrente: true }))).toMatchObject({ ok: false });
  });

  it("A iniciar não vai direto para Travado nem para Concluído", () => {
    expect(transicaoExecucao("iniciar", "travado", ctx())).toMatchObject({ ok: false });
    expect(transicaoExecucao("iniciar", "concluido", ctx())).toMatchObject({ ok: false });
  });

  it("nada volta para A iniciar", () => {
    for (const de of ["andamento", "travado", "concluido"] as ColunaServico[]) {
      expect(transicaoExecucao(de, "iniciar", ctx({ recorrente: true }))).toMatchObject({ ok: false });
    }
  });

  it("Em andamento → Travado pede o modal de travar; Travado → Em andamento destrava", () => {
    expect(transicaoExecucao("andamento", "travado", ctx())).toEqual({ ok: true, acao: "travar" });
    expect(transicaoExecucao("travado", "andamento", ctx({ temEtapas: true, etapasAbertas: 2, podeConcluir: false }))).toEqual({ ok: true, acao: "destravar" });
  });

  it("concluir só com todas as etapas feitas; senão avisa quantas faltam e oferece abrir a ficha", () => {
    expect(transicaoExecucao("andamento", "concluido", ctx({ temEtapas: true, etapasAbertas: 0 }))).toEqual({ ok: true, acao: "concluir" });
    expect(transicaoExecucao("andamento", "concluido", ctx())).toEqual({ ok: true, acao: "concluir" });
    expect(transicaoExecucao("andamento", "concluido", ctx({ temEtapas: true, etapasAbertas: 1, podeConcluir: false }))).toEqual({ ok: false, motivo: "Faltam 1 etapa para concluir.", abrirFicha: true });
    expect(transicaoExecucao("travado", "concluido", ctx({ temEtapas: true, etapasAbertas: 3, podeConcluir: false }))).toEqual({ ok: false, motivo: "Faltam 3 etapas para concluir.", abrirFicha: true });
  });

  it("recorrente em Concluído é encerrar (com data de fim), sem exigir etapas", () => {
    expect(transicaoExecucao("andamento", "concluido", ctx({ recorrente: true, temEtapas: true, etapasAbertas: 2, podeConcluir: false }))).toEqual({ ok: true, acao: "encerrar" });
  });

  it("serviço de RT solto em Concluído abre o fluxo de Encerrar RT (não altera direto)", () => {
    expect(transicaoExecucao("andamento", "concluido", ctx({ recorrente: true, ehRt: true }))).toEqual({ ok: true, acao: "encerrar-rt" });
    expect(transicaoExecucao("travado", "concluido", ctx({ ehRt: true }))).toEqual({ ok: true, acao: "encerrar-rt" });
  });

  it("concluído não recorrente não reabre; recorrente reativa só para Em andamento", () => {
    expect(transicaoExecucao("concluido", "andamento", ctx())).toEqual({ ok: false, motivo: "Serviço concluído não reabre." });
    expect(transicaoExecucao("concluido", "travado", ctx())).toMatchObject({ ok: false });
    expect(transicaoExecucao("concluido", "andamento", ctx({ recorrente: true }))).toEqual({ ok: true, acao: "reativar" });
    expect(transicaoExecucao("concluido", "travado", ctx({ recorrente: true }))).toMatchObject({ ok: false });
  });

  it("RT encerrada não reativa pelo quadro", () => {
    expect(transicaoExecucao("concluido", "andamento", ctx({ recorrente: true, ehRt: true }))).toMatchObject({ ok: false });
  });

  it("soltar na mesma coluna não é movimento", () => {
    expect(transicaoExecucao("andamento", "andamento", ctx())).toMatchObject({ ok: false });
  });
});

describe("Quadro de serviços: bloqueio para o Quadro", () => {
  it("faltar etapa não bloqueia o destino (a tela mostra o aviso com Abrir ficha); o resto bloqueia com o motivo", () => {
    expect(motivoBloqueioExecucao("andamento", "concluido", ctx({ etapasAbertas: 2, podeConcluir: false }))).toBeNull();
    expect(motivoBloqueioExecucao("concluido", "andamento", ctx())).toBe("Serviço concluído não reabre.");
    expect(motivoBloqueioExecucao("andamento", "travado", ctx())).toBeNull();
  });

  it("contextoDoServico conta as etapas abertas", () => {
    const c = contextoDoServico({ recorrente: false, etapas: [etapa(1, "done"), etapa(2, "todo"), etapa(3, "blocked")] }, false);
    expect(c).toMatchObject({ etapasAbertas: 2, temEtapas: true, podeConcluir: false, ehRt: false });
    expect(contextoDoServico({ recorrente: true, etapas: [] }, true)).toMatchObject({ etapasAbertas: 0, temEtapas: false, podeConcluir: true, ehRt: true });
  });
});
