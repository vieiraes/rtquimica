// Regras puras do portal do químico (docs/PLANO_PORTAL_DO_QUIMICO.md §4.3): % do serviço, travado, atrasado,
// próxima etapa, recorrente por mês × em andamento e a contagem da regra do CRQ. Sem Supabase: a tela usa e o Vitest testa.
import type { Cliente, Etapa, Projeto, RT, StatusEtapa, TipoServico } from "../types";
import { diasSemComunicar, etapaCrq } from "./comunicacao-crq";

export const ROTULO_ETAPA: Record<StatusEtapa, string> = { todo: "A fazer", doing: "Em andamento", blocked: "Travada", done: "Concluída" };

/**
 * Status do serviço, igual em toda a plataforma (lista, quadro, ficha, Dashboard). "Travado" e "atrasado" saem das
 * etapas e do prazo, não são gravados. Recorrente não atrasa nem conclui: termina como "encerrado".
 */
export type StatusServico = "proposta" | "recusada" | "ativo" | "travado" | "atrasado" | "vencida" | "concluido" | "encerrado" | "cancelado";

export const ROTULO_STATUS: Record<StatusServico, string> = {
  proposta: "Proposta",
  recusada: "Proposta recusada",
  ativo: "Ativo",
  travado: "Travado",
  atrasado: "Atrasado",
  vencida: "Vencida",
  concluido: "Concluído",
  encerrado: "Encerrado",
  cancelado: "Cancelado",
};

/** Classe do badge de status (docs/UIUX.md §4.1): a mesma cor para o mesmo significado em todas as telas. */
export const CLASSE_STATUS: Record<StatusServico, string> = {
  proposta: "st-proposta",
  recusada: "st-inativo",
  ativo: "st-ativo",
  travado: "st-alerta",
  atrasado: "st-atraso",
  vencida: "st-atraso",
  concluido: "st-ok",
  encerrado: "st-fim",
  cancelado: "st-inativo",
};

/** Data de hoje no formato AAAA-MM-DD, no fuso do navegador. */
export const hojeIso = (agora = new Date()) => agora.toLocaleDateString("sv-SE");

/** PQ-R3: etapas concluídas ÷ total, arredondado; sem etapas = 0%. */
export function progresso(etapas: Pick<Etapa, "status">[]): number {
  if (!etapas.length) return 0;
  return Math.round((etapas.filter((e) => e.status === "done").length / etapas.length) * 100);
}

/** PQ-R4: a primeira etapa travada (é onde o projeto parou). */
export const etapaTravada = (p: Pick<Projeto, "etapas">) => ordenar(p.etapas).find((e) => e.status === "blocked") ?? null;

/** Onde o projeto está: a primeira etapa que não foi concluída. */
export const etapaAtual = (p: Pick<Projeto, "etapas">) => ordenar(p.etapas).find((e) => e.status !== "done") ?? null;

export const ordenar = (etapas: Etapa[]) => [...etapas].sort((a, b) => a.posicao - b.posicao);

/** Ids dos tipos "Responsabilidade técnica": o serviço da RT aparece pela própria RT (rts), não pela lista de serviços. */
export const idsDeRt = (servicos: Pick<TipoServico, "id" | "ehRt">[]) => new Set(servicos.filter((s) => s.ehRt).map((s) => s.id));

/** Proposta comercial (aguardando o cliente ou recusada): ainda não é serviço contratado. */
export const ehProposta = (p: Pick<Projeto, "status">) => p.status === "proposal" || p.status === "declined";

/**
 * Serviços que não vêm de uma RT (a RT contratada aparece pelos dados dela). A proposta de RT fica: ela ainda não tem
 * RT e só existe como serviço.
 */
export const semRt = (projetos: Projeto[], servicos: Pick<TipoServico, "id" | "ehRt">[]) => {
  const rt = idsDeRt(servicos);
  return projetos.filter((p) => !rt.has(p.servicoId) || ehProposta(p));
};

export function statusServico(p: Pick<Projeto, "status" | "recorrente" | "prazo" | "etapas">, hoje = hojeIso()): StatusServico {
  if (p.status === "proposal") return "proposta";
  if (p.status === "declined") return "recusada";
  if (p.status === "canceled") return "cancelado";
  if (p.status === "done") return p.recorrente ? "encerrado" : "concluido";
  if (etapaTravada(p)) return "travado";
  if (!p.recorrente && p.prazo && p.prazo < hoje) return "atrasado";
  return "ativo";
}

/**
 * A RT mostra o status do serviço dela: em vigor é Ativo (o "pendente" é a comunicação ao CRQ, marcada à parte).
 * Vencida (a vigência passou, RTQ-16) pede ação: renovar a vigência ou encerrar.
 */
export function statusDaRt(rt: Pick<RT, "status">): StatusServico {
  // RT encerrada (Cancelada na RT) vira o serviço recorrente encerrado (done), como qualquer recorrente
  if (rt.status === "Cancelada") return "encerrado";
  if (rt.status === "Vencida") return "vencida";
  return "ativo";
}

/** Dias inteiros entre duas datas (AAAA-MM-DD ou ISO); positivo quando `ate` é depois de `de`. */
export function diasEntre(de: string, ate: string): number {
  const d = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((d(ate) - d(de)) / 86_400_000);
}

/** Etapas ainda abertas com prazo até `dias` dias a partir de hoje (inclui as vencidas), mais urgentes primeiro. */
export function etapasComPrazo(projetos: Projeto[], dias = 7, hoje = hojeIso()) {
  return projetos
    .filter((p) => p.status === "active")
    .flatMap((p) => p.etapas.filter((e) => e.status !== "done" && e.prazo && diasEntre(hoje, e.prazo) <= dias).map((e) => ({ projeto: p, etapa: e, dias: diasEntre(hoje, e.prazo!) })))
    .sort((a, b) => a.dias - b.dias);
}

/** Pode concluir o projeto? Só com todas as etapas concluídas (o banco confere de novo). */
export const podeConcluir = (p: Pick<Projeto, "etapas">) => p.etapas.every((e) => e.status === "done");

export const rtEmVigor = (rt: Pick<RT, "status">) => rt.status === "Ativa" || rt.status === "Pendente";

/**
 * Regra do CRQ: quantas empresas (clientes distintos) têm RT em vigor do químico. Duas RTs da mesma empresa contam
 * uma vez. RT sem cliente (modo demonstração antigo) conta pela empresa digitada.
 */
export function empresasComRt(rts: RT[], responsavelId?: string | null): number {
  const minhas = rts.filter((rt) => rtEmVigor(rt) && (!responsavelId || !rt.responsavelId || rt.responsavelId === responsavelId));
  return new Set(minhas.map((rt) => rt.clienteId ?? `empresa:${rt.empresa.trim().toLowerCase()}`)).size;
}

export interface ResumoServicos {
  /** Recorrente por mês: honorários das RTs ativas + serviços recorrentes ativos */
  recorrenteMensal: number;
  /** Serviços recorrentes ativos que não são RT (consultoria, assessoria...) */
  recorrentesAtivos: number;
  /** RTs ativas sem honorário informado */
  rtsSemHonorario: number;
  /** Valor dos serviços não recorrentes em andamento */
  emAndamento: number;
  /** Serviços não recorrentes em andamento (inclui travados e atrasados) */
  andamentoAtivos: number;
  travados: number;
  atrasados: number;
}

/**
 * Os dois números do Painel: o que entra todo mês (RT + recorrentes) e o valor dos serviços não recorrentes em
 * andamento. `projetos` não deve trazer o serviço da RT (use semRt): a RT conta pelo honorário dela.
 */
export function resumoServicos(rts: RT[], projetos: Projeto[], hoje = hojeIso()): ResumoServicos {
  const ativas = rts.filter((rt) => rt.status === "Ativa");
  const recorrentes = projetos.filter((p) => p.status === "active" && p.recorrente);
  const ativos = projetos.filter((p) => p.status === "active" && !p.recorrente);
  return {
    recorrenteMensal: ativas.reduce((s, rt) => s + (rt.honorarioMensal ?? 0), 0) + recorrentes.reduce((s, p) => s + (p.valor ?? 0), 0),
    recorrentesAtivos: recorrentes.length,
    rtsSemHonorario: ativas.filter((rt) => rt.honorarioMensal == null).length,
    emAndamento: ativos.reduce((s, p) => s + (p.valor ?? 0), 0),
    andamentoAtivos: ativos.length,
    travados: ativos.filter((p) => statusServico(p, hoje) === "travado").length,
    atrasados: ativos.filter((p) => statusServico(p, hoje) === "atrasado").length,
  };
}

/** Um item de "O que fazer agora" no painel: sempre aponta para a ficha de um serviço (a RT inclusa). */
export interface Pendencia {
  chave: string;
  tipo: "travado" | "crq" | "etapa" | "prazo" | "termino" | "proposta";
  /** Serviço a abrir; null só para RT antiga sem serviço */
  servicoId: string | null;
  titulo: string;
  /** Cliente (cinza, ao lado do título) e, quando ajuda, o contexto: "Rota Sul · prazo do serviço" */
  detalhe: string;
  /** O prazo, à direita da linha: "vencida há 3 dias", "em 17 dias", "até 24 h" */
  quando: string;
  /** Vermelho: travado, atrasado ou vencido */
  urgente: boolean;
  /** Para ordenar dentro do grupo: dias até o prazo (negativo = já passou) */
  dias: number;
}

const nDias = (n: number) => (n === 1 ? "1 dia" : `${n} dias`);
/** "vencida há 3 dias" · "hoje" · "em 17 dias" (`passou` conjuga o que já aconteceu: "vencida", "terminou") */
const quandoEm = (dias: number, passou: string) => (dias < 0 ? `${passou} há ${nDias(-dias)}` : dias === 0 ? "hoje" : `em ${nDias(dias)}`);

/**
 * O que pede ação, de todos os serviços, numa lista só: travados, comunicação ao CRQ pendente (RT), etapas e prazos
 * da semana, contratos ou vigências que terminam em até 30 dias e propostas cuja validade acaba na semana. `projetos` sem o serviço da RT (use semRt): a RT
 * entra pelos dados dela. Ordem: travado, CRQ, o que já venceu, depois o mais próximo.
 */
export function pendencias({ rts, projetos, clientes = [], hoje = hojeIso(), agora = Date.now(), diasPrazo = 7, diasTermino = 30 }: {
  rts: RT[]; projetos: Projeto[]; clientes?: Pick<Cliente, "id" | "nome" | "nomeFantasia">[]; hoje?: string; agora?: number; diasPrazo?: number; diasTermino?: number;
}): Pendencia[] {
  const cliente = (id: string) => nomeCliente(clientes.find((c) => c.id === id));
  const ativos = projetos.filter((p) => p.status === "active");
  const itens: Array<Pendencia & { grupo: number }> = [];

  for (const p of ativos) {
    const travada = etapaTravada(p);
    if (travada) itens.push({ grupo: 0, chave: `travado-${p.id}`, tipo: "travado", servicoId: p.id, titulo: p.titulo, detalhe: `${cliente(p.clienteId)} · ${travada.nome}: ${travada.motivoTrava ?? "sem motivo registrado"}`, quando: "travado", urgente: true, dias: 0 });
  }
  for (const rt of rts) {
    const etapa = etapaCrq(rt);
    if (etapa !== "comunicar-inicio" && etapa !== "comunicar-encerramento") continue;
    const atraso = etapa === "comunicar-inicio" ? diasSemComunicar(rt, agora) : null;
    const detalhe = etapa === "comunicar-inicio" ? "Comunicar o início ao CRQ" : "Comunicar o encerramento ao CRQ";
    const quando = etapa === "comunicar-encerramento" ? "pendente" : atraso !== null && atraso >= 1 ? `atrasada há ${nDias(atraso)}` : "até 24 h";
    itens.push({ grupo: 1, chave: `crq-${rt.id}`, tipo: "crq", servicoId: rt.servicoId ?? null, titulo: `Responsabilidade técnica: ${rt.empresa}`, detalhe, quando, urgente: etapa === "comunicar-encerramento" || (atraso ?? 0) >= 1, dias: -(atraso ?? 0) });
  }
  for (const { projeto, etapa, dias } of etapasComPrazo(ativos, diasPrazo, hoje)) {
    itens.push({ grupo: dias < 0 ? 2 : 3, chave: `etapa-${etapa.id}`, tipo: "etapa", servicoId: projeto.id, titulo: etapa.nome, detalhe: `${projeto.titulo} · etapa`, quando: quandoEm(dias, "vencida"), urgente: dias < 0, dias });
  }
  for (const p of ativos) {
    if (!p.prazo) continue;
    const dias = diasEntre(hoje, p.prazo);
    if (p.recorrente) {
      if (dias <= diasTermino) itens.push({ grupo: dias < 0 ? 2 : 3, chave: `termino-${p.id}`, tipo: "termino", servicoId: p.id, titulo: p.titulo, detalhe: `${cliente(p.clienteId)} · fim do contrato`, quando: quandoEm(dias, "terminou"), urgente: dias < 0, dias });
    } else if (dias <= diasPrazo) {
      itens.push({ grupo: dias < 0 ? 2 : 3, chave: `prazo-${p.id}`, tipo: "prazo", servicoId: p.id, titulo: p.titulo, detalhe: `${cliente(p.clienteId)} · prazo do serviço`, quando: quandoEm(dias, "vencido"), urgente: dias < 0, dias });
    }
  }
  for (const p of projetos) {
    if (p.status !== "proposal" || !p.validade) continue;
    const dias = diasEntre(hoje, p.validade);
    if (dias <= diasPrazo) itens.push({ grupo: dias < 0 ? 2 : 3, chave: `proposta-${p.id}`, tipo: "proposta", servicoId: p.id, titulo: `Proposta: ${p.titulo}`, detalhe: `${cliente(p.clienteId)} · proposta sem resposta`, quando: quandoEm(dias, "vencida"), urgente: dias < 0, dias });
  }
  for (const rt of rts) {
    // Vencida (RTQ-16) continua aqui até o químico renovar a vigência ou encerrar a RT
    const vencida = rt.status === "Vencida";
    if ((!rtEmVigor(rt) && !vencida) || !rt.vigenciaIso) continue;
    const dias = diasEntre(hoje, rt.vigenciaIso);
    const detalhe = `${rt.documento} ${rt.numero} · ${vencida ? "vigência vencida: renove ou encerre" : "fim da vigência"}`;
    if (vencida || dias <= diasTermino) itens.push({ grupo: vencida || dias < 0 ? 2 : 3, chave: `vigencia-${rt.id}`, tipo: "termino", servicoId: rt.servicoId ?? null, titulo: `Responsabilidade técnica: ${rt.empresa}`, detalhe, quando: quandoEm(dias, "terminou"), urgente: vencida || dias < 0, dias });
  }
  return itens.sort((a, b) => a.grupo - b.grupo || a.dias - b.dias || a.titulo.localeCompare(b.titulo, "pt-BR"));
}

/** Nome que aparece nas listas: o fantasia quando há, senão o nome/razão social. */
export const nomeCliente = (c: Pick<Cliente, "nome" | "nomeFantasia"> | null | undefined) => c ? (c.nomeFantasia?.trim() || c.nome) : "Cliente removido";

/** Documento como se lê: CNPJ 00.000.000/0000-00 (também o alfanumérico), CPF 000.000.000-00. */
export function formatarDocumento(doc: string | null | undefined): string {
  if (!doc) return "";
  const d = doc.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  if (d.length === 14) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
  if (d.length === 11) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  return d;
}

/** Só letras e dígitos, em maiúsculas (o mesmo que public.normalize_document no banco). */
export const normalizarDocumento = (doc: string) => doc.replace(/[^0-9A-Za-z]/g, "").toUpperCase() || null;

/** Lista de etapas digitada uma por linha: tira linhas vazias, espaços e repetidas seguidas. */
export function etapasDoTexto(texto: string): string[] {
  const linhas = texto.split("\n").map((l) => l.replace(/^\s*(\d+[.)-]|[-*•])\s*/, "").trim()).filter(Boolean);
  return linhas.filter((l, i) => l !== linhas[i - 1]).slice(0, 40);
}
