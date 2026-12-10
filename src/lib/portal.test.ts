import { describe, expect, it } from "vitest";
import type { Etapa, Projeto, RT, StatusEtapa } from "../types";
import {
  diasEntre, empresasComRt, etapaAtual, etapasComPrazo, etapasDoTexto, etapaTravada, formatarDocumento, nomeCliente,
  normalizarDocumento, podeConcluir, progresso, resumoRenda, situacao,
} from "./portal";

const etapa = (posicao: number, status: StatusEtapa, extra: Partial<Etapa> = {}): Etapa => ({
  id: `e${posicao}`, projetoId: "p1", posicao, nome: `Etapa ${posicao}`, status, prazo: null, motivoTrava: null,
  travadaEm: null, concluidaEm: null, observacoes: null, ...extra,
});

const projeto = (etapas: Etapa[], extra: Partial<Projeto> = {}): Projeto => ({
  id: "p1", clienteId: "c1", servicoId: "s1", responsavelId: "u1", titulo: "Licença sanitária", status: "active",
  valor: null, cobranca: null, inicio: "2026-11-01", prazo: null, concluidoEm: null, canceladoEm: null,
  observacoes: null, criadoEm: "2026-11-01T10:00:00Z", etapas, ...extra,
});

const rt = (extra: Partial<RT>): RT => ({ id: "r1", empresa: "Empresa", status: "Ativa", responsavelId: "u1", clienteId: "c1", ...extra } as RT);

describe("Projetos: andamento", () => {
  it("calcula o % pelas etapas concluídas e dá 0% sem etapas", () => {
    expect(progresso([])).toBe(0);
    expect(progresso([etapa(1, "done"), etapa(2, "doing"), etapa(3, "todo")])).toBe(33);
    expect(progresso([etapa(1, "done"), etapa(2, "done")])).toBe(100);
  });

  it("acha a etapa travada e a etapa atual pela ordem, não pela posição no array", () => {
    const p = projeto([etapa(3, "todo"), etapa(2, "blocked", { motivoTrava: "Aguardando a vigilância" }), etapa(1, "done")]);
    expect(etapaTravada(p)?.posicao).toBe(2);
    expect(etapaAtual(p)?.posicao).toBe(2);
    expect(etapaAtual(projeto([etapa(1, "done")]))).toBeNull();
  });

  it("decide a situação: cancelado > concluído > travado > atrasado > em andamento", () => {
    const hoje = "2026-12-10";
    expect(situacao(projeto([etapa(1, "blocked")], { status: "canceled" }), hoje)).toBe("cancelado");
    expect(situacao(projeto([etapa(1, "done")], { status: "done" }), hoje)).toBe("concluido");
    expect(situacao(projeto([etapa(1, "blocked")], { prazo: "2026-12-01" }), hoje)).toBe("travado");
    expect(situacao(projeto([etapa(1, "todo")], { prazo: "2026-12-09" }), hoje)).toBe("atrasado");
    expect(situacao(projeto([etapa(1, "todo")], { prazo: hoje }), hoje)).toBe("andamento");
  });

  it("só deixa concluir com todas as etapas concluídas", () => {
    expect(podeConcluir(projeto([etapa(1, "done"), etapa(2, "doing")]))).toBe(false);
    expect(podeConcluir(projeto([etapa(1, "done"), etapa(2, "done")]))).toBe(true);
  });

  it("lista as etapas abertas com prazo na semana, incluindo as vencidas, mais urgentes primeiro", () => {
    const hoje = "2026-12-10";
    const p = projeto([
      etapa(1, "done", { prazo: "2026-12-11" }),
      etapa(2, "todo", { prazo: "2026-12-15" }),
      etapa(3, "doing", { prazo: "2026-12-05" }),
      etapa(4, "todo", { prazo: "2026-12-30" }),
      etapa(5, "todo"),
    ]);
    const cancelado = projeto([etapa(1, "todo", { prazo: "2026-12-11" })], { id: "p2", status: "canceled" });
    expect(etapasComPrazo([p, cancelado], 7, hoje).map((x) => [x.etapa.posicao, x.dias])).toEqual([[3, -5], [2, 5]]);
    expect(diasEntre("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("transforma a lista digitada em etapas, sem numeração, vazias nem repetidas seguidas", () => {
    expect(etapasDoTexto("1. Vistoria\n\n2) Protocolo\n- Protocolo\n• Retirar a licença  ")).toEqual(["Vistoria", "Protocolo", "Retirar a licença"]);
    expect(etapasDoTexto(Array.from({ length: 50 }, (_, i) => `E${i}`).join("\n"))).toHaveLength(40);
  });
});

describe("Regra do CRQ: empresas com RT em vigor", () => {
  it("conta empresas distintas do químico com RT ativa ou pendente", () => {
    const rts = [
      rt({ id: "a", clienteId: "c1" }),
      rt({ id: "b", clienteId: "c1", status: "Pendente" }), // segunda RT da mesma empresa conta uma vez
      rt({ id: "c", clienteId: "c2", status: "Pendente" }),
      rt({ id: "d", clienteId: "c3", status: "Vencida" }),
      rt({ id: "e", clienteId: "c4", responsavelId: "u2" }), // de outro químico
    ];
    expect(empresasComRt(rts, "u1")).toBe(2);
    expect(empresasComRt(rts)).toBe(3);
  });

  it("sem cliente ligado, conta pela empresa digitada", () => {
    expect(empresasComRt([rt({ id: "a", clienteId: null, empresa: "Rota Sul " }), rt({ id: "b", clienteId: null, empresa: "rota sul" })], "u1")).toBe(1);
  });
});

describe("Renda fixa × variável", () => {
  it("soma os honorários das RTs ativas e o valor dos projetos em andamento", () => {
    const hoje = "2026-12-10";
    const r = resumoRenda(
      [rt({ id: "a", honorarioMensal: 180000 }), rt({ id: "b", honorarioMensal: null }), rt({ id: "c", status: "Pendente", honorarioMensal: 99900 })],
      [
        projeto([etapa(1, "blocked")], { id: "p1", valor: 300000 }),
        projeto([etapa(1, "todo")], { id: "p2", valor: 150000, prazo: "2026-12-01" }),
        projeto([etapa(1, "todo")], { id: "p3", valor: null }),
        projeto([etapa(1, "done")], { id: "p4", status: "done", valor: 500000 }),
      ],
      hoje,
    );
    expect(r).toEqual({ fixaMensal: 180000, rtsSemHonorario: 1, variavelEmAndamento: 450000, projetosAtivos: 3, travados: 1, atrasados: 1 });
  });
});

describe("Clientes: nome e documento", () => {
  it("mostra o nome fantasia quando há", () => {
    expect(nomeCliente({ nome: "Rota Sul Transportes Ltda", nomeFantasia: "Rota Sul" })).toBe("Rota Sul");
    expect(nomeCliente({ nome: "Rota Sul Transportes Ltda", nomeFantasia: "  " })).toBe("Rota Sul Transportes Ltda");
    expect(nomeCliente(null)).toBe("Cliente removido");
  });

  it("formata CNPJ (também o alfanumérico) e CPF, e normaliza como o banco", () => {
    expect(formatarDocumento("31204587000162")).toBe("31.204.587/0001-62");
    expect(formatarDocumento("12abc34501de35")).toBe("12.ABC.345/01DE-35");
    expect(formatarDocumento("12345678909")).toBe("123.456.789-09");
    expect(formatarDocumento(null)).toBe("");
    expect(normalizarDocumento("31.204.587/0001-62")).toBe("31204587000162");
    expect(normalizarDocumento(" -./ ")).toBeNull();
  });
});
