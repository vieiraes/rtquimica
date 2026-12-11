import { describe, expect, it } from "vitest";
import type { Etapa, Projeto, RT, StatusEtapa } from "../types";
import {
  diasEntre, empresasComRt, etapaAtual, etapasComPrazo, etapasDoTexto, etapaTravada, formatarDocumento, nomeCliente,
  normalizarDocumento, pendencias, podeConcluir, progresso, resumoServicos, semRt, statusDaRt, statusServico,
} from "./portal";
import { servicosSugeridos } from "./segmentos";

const etapa = (posicao: number, status: StatusEtapa, extra: Partial<Etapa> = {}): Etapa => ({
  id: `e${posicao}`, projetoId: "p1", posicao, nome: `Etapa ${posicao}`, status, prazo: null, motivoTrava: null,
  travadaEm: null, concluidaEm: null, observacoes: null, ...extra,
});

const projeto = (etapas: Etapa[], extra: Partial<Projeto> = {}): Projeto => ({
  id: "p1", clienteId: "c1", servicoId: "s1", responsavelId: "u1", titulo: "Licença sanitária", recorrente: false, status: "active",
  valor: null, cobranca: null, inicio: "2026-11-01", prazo: null, concluidoEm: null, canceladoEm: null,
  observacoes: null, escopo: null, condicoes: null, validade: null, propostaEm: null, aceitaEm: null, recusadaEm: null, motivoRecusa: null, criadoEm: "2026-11-01T10:00:00Z", etapas, ...extra,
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

  it("decide o status: cancelado > concluído/encerrado > travado > atrasado > ativo; recorrente não atrasa", () => {
    const hoje = "2026-12-10";
    expect(statusServico(projeto([etapa(1, "blocked")], { status: "canceled" }), hoje)).toBe("cancelado");
    expect(statusServico(projeto([etapa(1, "done")], { status: "done" }), hoje)).toBe("concluido");
    expect(statusServico(projeto([etapa(1, "blocked")], { prazo: "2026-12-01" }), hoje)).toBe("travado");
    expect(statusServico(projeto([etapa(1, "todo")], { prazo: "2026-12-09" }), hoje)).toBe("atrasado");
    expect(statusServico(projeto([etapa(1, "todo")], { prazo: hoje }), hoje)).toBe("ativo");
    expect(statusServico(projeto([], { status: "done", recorrente: true }), hoje)).toBe("encerrado");
    expect(statusServico(projeto([], { recorrente: true, prazo: "2026-12-01" }), hoje)).toBe("ativo");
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

describe("Recorrente por mês × em andamento", () => {
  it("soma os honorários das RTs ativas e o valor dos serviços em andamento", () => {
    const hoje = "2026-12-10";
    const r = resumoServicos(
      [rt({ id: "a", honorarioMensal: 180000 }), rt({ id: "b", honorarioMensal: null }), rt({ id: "c", status: "Pendente", honorarioMensal: 99900 })],
      [
        projeto([etapa(1, "blocked")], { id: "p1", valor: 300000 }),
        projeto([etapa(1, "todo")], { id: "p2", valor: 150000, prazo: "2026-12-01" }),
        projeto([etapa(1, "todo")], { id: "p3", valor: null }),
        projeto([etapa(1, "done")], { id: "p4", status: "done", valor: 500000 }),
      ],
      hoje,
    );
    expect(r).toEqual({ recorrenteMensal: 180000, recorrentesAtivos: 0, rtsSemHonorario: 1, emAndamento: 450000, andamentoAtivos: 3, travados: 1, atrasados: 1 });
  });

  it("serviço recorrente ativo soma no mês; encerrado não; e sai do em andamento", () => {
    const r = resumoServicos(
      [rt({ id: "a", honorarioMensal: 180000 })],
      [
        projeto([], { id: "m1", recorrente: true, valor: 120000 }),
        projeto([], { id: "m2", recorrente: true, status: "done", valor: 90000 }),
        projeto([etapa(1, "todo")], { id: "p1", valor: 300000 }),
      ],
      "2026-12-10",
    );
    expect(r.recorrenteMensal).toBe(300000);
    expect(r.recorrentesAtivos).toBe(1);
    expect(r.emAndamento).toBe(300000);
    expect(r.andamentoAtivos).toBe(1);
  });

  it("semRt tira o serviço da RT da lista", () => {
    const lista = [projeto([], { id: "x", servicoId: "rt" }), projeto([], { id: "y", servicoId: "s1" })];
    expect(semRt(lista, [{ id: "rt", ehRt: true }, { id: "s1", ehRt: false }]).map((p) => p.id)).toEqual(["y"]);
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

describe("Painel: o que fazer agora", () => {
  const hoje = "2026-12-10";
  const agora = Date.parse("2026-12-10T12:00:00Z");
  const clientes = [{ id: "c1", nome: "Rota Sul Transportes", nomeFantasia: "Rota Sul" }];

  it("junta travados, CRQ, prazos e términos de todos os serviços, nesta ordem, e aponta para a ficha do serviço", () => {
    const travado = projeto([etapa(1, "blocked", { nome: "Protocolar", motivoTrava: "Falta o alvará" })], { id: "pt", titulo: "Licença: Rota Sul" });
    const comPrazo = projeto([etapa(1, "todo", { id: "ep", nome: "Redigir o parecer", prazo: "2026-12-14" })], { id: "pp", titulo: "Parecer: Rota Sul" });
    const atrasado = projeto([], { id: "pa", titulo: "AFE: Rota Sul", prazo: "2026-12-08" });
    const contrato = projeto([], { id: "pc", titulo: "Consultoria: Rota Sul", recorrente: true, prazo: "2026-12-30" });
    const longe = projeto([], { id: "pl", titulo: "Consultoria longa", recorrente: true, prazo: "2027-06-30" });
    const encerrado = projeto([etapa(1, "blocked")], { id: "pe", status: "done" });
    const semComunicar = rt({ id: "r1", empresa: "Aqua Pura", servicoId: "srt1", status: "Pendente", criadoEm: "2026-12-07T12:00:00Z", crqInicioEm: null, vigenciaIso: "2027-12-01" });
    const vencendo = rt({ id: "r2", empresa: "BioLab", servicoId: "srt2", status: "Ativa", crqInicioEm: "2026-01-10", documento: "TRT", numero: "TRT-1", vigenciaIso: "2026-12-28" });
    const encerrada = rt({ id: "r3", empresa: "QuimNova", servicoId: "srt3", status: "Cancelada", crqInicioEm: "2026-01-10", crqFimEm: null, vigenciaIso: "2026-12-20" });

    const itens = pendencias({ rts: [semComunicar, vencendo, encerrada], projetos: [travado, comPrazo, atrasado, contrato, longe, encerrado], clientes, hoje, agora });
    expect(itens.map((i) => [i.tipo, i.servicoId])).toEqual([
      ["travado", "pt"],
      ["crq", "srt1"],
      ["crq", "srt3"],
      ["prazo", "pa"],
      ["etapa", "pp"],
      ["termino", "srt2"],
      ["termino", "pc"],
    ]);
    // detalhe (cliente e contexto, cinza) e quando (prazo, à direita) vêm separados
    expect(itens[0]).toMatchObject({ detalhe: "Rota Sul · Protocolar: Falta o alvará", quando: "travado", urgente: true });
    expect(itens[1]).toMatchObject({ titulo: "Responsabilidade técnica: Aqua Pura", detalhe: "Comunicar o início ao CRQ", quando: "atrasada há 3 dias", urgente: true });
    expect(itens[2]).toMatchObject({ detalhe: "Comunicar o encerramento ao CRQ", quando: "pendente" });
    expect(itens[3]).toMatchObject({ detalhe: "Rota Sul · prazo do serviço", quando: "vencido há 2 dias", urgente: true });
    expect(itens[4]).toMatchObject({ titulo: "Redigir o parecer", detalhe: "Parecer: Rota Sul · etapa", quando: "em 4 dias", urgente: false });
    expect(itens[5]).toMatchObject({ detalhe: "TRT TRT-1 · fim da vigência", quando: "em 18 dias" });
    expect(itens[6]).toMatchObject({ detalhe: "Rota Sul · fim do contrato", quando: "em 20 dias" });
    expect(itens.every((i) => i.quando && !i.detalhe.includes(i.quando))).toBe(true);
  });

  it("não tem nada a fazer sem travado, prazo, término nem CRQ pendente", () => {
    const tranquilo = projeto([etapa(1, "todo")], { prazo: "2027-03-01" });
    const emDia = rt({ status: "Ativa", crqInicioEm: "2026-01-10", vigenciaIso: "2027-10-01" });
    expect(pendencias({ rts: [emDia], projetos: [tranquilo], hoje, agora })).toEqual([]);
  });
});

describe("Proposta comercial e prospecção", () => {
  it("proposta e recusada têm status próprio e não entram no recorrente nem no em andamento", () => {
    const p = projeto([], { status: "proposal", valor: 500000 });
    expect(statusServico(p)).toBe("proposta");
    expect(statusServico({ ...p, status: "declined" })).toBe("recusada");
    const r = resumoServicos([], [p, projeto([], { id: "p2", status: "proposal", recorrente: true, valor: 90000 })]);
    expect(r.recorrenteMensal).toBe(0);
    expect(r.emAndamento).toBe(0);
  });

  it("a proposta de RT fica na lista (ainda não tem RT); o serviço da RT contratada sai", () => {
    const tipos = [{ id: "rt", ehRt: true }, { id: "s1", ehRt: false }];
    const lista = semRt([
      projeto([], { id: "a", servicoId: "rt", status: "active" }),
      projeto([], { id: "b", servicoId: "rt", status: "proposal" }),
      projeto([], { id: "c", servicoId: "s1" }),
    ], tipos);
    expect(lista.map((p) => p.id)).toEqual(["b", "c"]);
  });

  it("proposta sem resposta com validade na semana entra em O que fazer agora; vencida fica vermelha", () => {
    const itens = pendencias({
      rts: [],
      projetos: [
        projeto([], { id: "v", titulo: "AFE Anvisa: Limpa Bem", status: "proposal", validade: "2026-12-15" }),
        projeto([], { id: "x", titulo: "Rotulagem", status: "proposal", validade: "2026-12-09" }),
        projeto([], { id: "y", titulo: "Treinamento", status: "proposal", validade: "2027-01-30" }),
        projeto([], { id: "z", titulo: "Recusada", status: "declined", validade: "2026-12-12" }),
      ],
      hoje: "2026-12-10",
    });
    expect(itens.map((i) => [i.chave, i.urgente, i.detalhe, i.quando])).toEqual([
      ["proposta-x", true, "Cliente removido · proposta sem resposta", "vencida há 1 dia"],
      ["proposta-v", false, "Cliente removido · proposta sem resposta", "em 5 dias"],
    ]);
  });

  it("sugere os serviços do segmento que existem e estão ativos no catálogo, sem depender de acento ou maiúscula", () => {
    const catalogo = [
      { nome: "Responsabilidade técnica", ativo: true }, { nome: "AFE Anvisa", ativo: true }, { nome: "GHS e rotulagem", ativo: false },
      { nome: "Regularização no CRQ", ativo: true }, { nome: "Elaboração e revisão de FDS", ativo: true },
    ];
    expect(servicosSugeridos("saneantes e produtos de limpeza", catalogo).map((t) => t.nome)).toEqual(["Responsabilidade técnica", "Regularização no CRQ", "AFE Anvisa", "Elaboração e revisão de FDS"]);
    expect(servicosSugeridos("Padaria", catalogo)).toEqual([]);
    expect(servicosSugeridos(null, catalogo)).toEqual([]);
  });
});

describe("RT vencida (RTQ-16)", () => {
  it("mostra Vencida no status do serviço da RT; encerrada continua Encerrado", () => {
    expect(statusDaRt(rt({ status: "Vencida" }))).toBe("vencida");
    expect(statusDaRt(rt({ status: "Cancelada" }))).toBe("encerrado");
    expect(statusDaRt(rt({ status: "Pendente" }))).toBe("ativo");
  });

  it("fica no O que fazer agora, urgente, até renovar ou encerrar, mesmo vencida há mais de 30 dias", () => {
    const hoje = "2026-12-10";
    const vencida = rt({ id: "rv", status: "Vencida", crqInicioEm: "2025-10-01T12:00:00Z", vigenciaIso: "2026-10-01", documento: "TRT", numero: "TRT-1", servicoId: "srv" });
    const item = pendencias({ rts: [vencida], projetos: [], hoje, agora: Date.parse(`${hoje}T12:00:00Z`) }).find((i) => i.chave === "vigencia-rv")!;
    expect(item).toMatchObject({ chave: "vigencia-rv", urgente: true, servicoId: "srv", detalhe: "TRT TRT-1 · vigência vencida: renove ou encerre" });
    expect(item.quando).toBe("terminou há 70 dias");
    expect(pendencias({ rts: [{ ...vencida, status: "Cancelada", crqFimEm: "2026-10-02T00:00:00Z" }], projetos: [], hoje })).toEqual([]);
  });

  it("deixa a vencida fora da regra do CRQ", () => {
    expect(empresasComRt([rt({ id: "a", clienteId: "c1" }), rt({ id: "b", clienteId: "c2", status: "Vencida" })], "u1")).toBe(1);
  });
});
