// Serviços: tudo o que o químico vende aos clientes (RT, consultoria, licença, AFE, parecer, FDS...). Todo serviço é
// recorrente (valor todo mês, fica ativo até ser encerrado) ou não (valor do serviço inteiro, conclui); as etapas são
// opcionais em qualquer um e quem monta é o químico. A RT é um tipo de serviço como os outros, com regras a mais (CRQ,
// vigência, conformidade) que ficam na ficha dela: os dados vêm de `rts` e ela se cadastra pelo formulário da RT.
// Lista única (filtro por tipo) em /servicos; a ficha abre em /servicos?id=.
import { ArrowLeft, Briefcase, CheckCircle2, Circle, CircleDot, FileText, Lock, MessageSquareText, Plus, Search, Send, Sparkles, ThumbsUp } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import "../styles/servicos.css";
import { abrirFicha, termoDaUrl, useIdDaUrl } from "../lib/rotas";
import { diasEntre, ehProposta, etapaAtual, etapaTravada, etapasDoTexto, hojeIso, idsDeRt, nomeCliente, ordenar, pendencias, podeConcluir, progresso, CLASSE_STATUS, ROTULO_ETAPA, ROTULO_STATUS, rtEmVigor, statusDaRt, statusServico } from "../lib/portal";
import { montarProposta, type QuimicoDaProposta } from "../lib/proposta";
import { diasSemComunicar, etapaCrq } from "../lib/comunicacao-crq";
import type { Portal } from "../lib/portal-dados";
import { lerReais } from "../lib/valor";
import { ROTULO_COLUNA_SERVICO, colunaDoServico, contextoDoServico, motivoBloqueioExecucao, transicaoExecucao, type ColunaServico, type ContextoExecucao } from "../lib/quadro-servicos";
import { Empty, Field, MenuAcoes, Modal } from "./primitives";
import { AcoesDaPagina, AlternanciaVisao } from "./erp";
import { Quadro, type ColunaQuadro } from "./quadro";
import { confirmar } from "./confirmar";
import { pedirMotivoDaRecusa } from "./recusar-proposta";
import { DocumentosCliente } from "./documentos-cliente";
import { ConversaIa } from "./conversa-ia";
import { Compliance, CrqChip } from "./pages";
import { acoesDaRt, type AcoesRt } from "../lib/acoes-rt";
import type { Cliente, Etapa, Page, Projeto, ProjetoPayload, RT, TechnicalAction } from "../types";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBr = (iso: string | null | undefined) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
const centavosEmTexto = (c: number | null) => (c == null ? "" : (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

// ---------------------------------------------------------------------------------------------------------------
// Uma linha da lista: um serviço do banco ou uma RT (com o serviço dela, quando já existe)

type Linha =
  | { chave: string; tipo: "rt"; rt: RT; projeto: Projeto | null; clienteId: string | null }
  | { chave: string; tipo: "servico"; projeto: Projeto; clienteId: string };

/** Situação para filtrar e ordenar: travado e atrasado primeiro; "fim" junta concluído e encerrado. */
type Grupo = "proposta" | "recusada" | "travado" | "atrasado" | "ativo" | "fim" | "cancelado";

function grupoDa(l: Linha, hoje: string): Grupo {
  if (l.tipo === "rt") return l.rt.status === "Cancelada" ? "fim" : l.rt.status === "Vencida" ? "atrasado" : "ativo";
  const p = l.projeto;
  if (p.status === "proposal") return "proposta";
  if (p.status === "declined") return "recusada";
  if (p.status === "canceled") return "cancelado";
  if (p.status === "done") return "fim";
  if (etapaTravada(p)) return "travado";
  if (!p.recorrente && p.prazo && p.prazo < hoje) return "atrasado";
  return "ativo";
}
const PESO: Record<Grupo, number> = { travado: 0, atrasado: 1, ativo: 2, proposta: 3, fim: 4, recusada: 5, cancelado: 6 };

/** Todas as linhas: os serviços (menos o da RT contratada, que vem pela RT), as propostas (a de RT inclusa) e as RTs. */
function linhasDeServico(portal: Portal, rts: RT[], clienteId?: string): Linha[] {
  const tiposRt = idsDeRt(portal.servicos);
  const servicos: Linha[] = portal.projetos
    .filter((p) => (!tiposRt.has(p.servicoId) || ehProposta(p)) && (!clienteId || p.clienteId === clienteId))
    .map((p) => ({ chave: p.id, tipo: "servico", projeto: p, clienteId: p.clienteId }));
  const deRt: Linha[] = rts
    .filter((rt) => !clienteId || rt.clienteId === clienteId)
    .map((rt) => ({ chave: `rt-${rt.id}`, tipo: "rt", rt, projeto: rt.servicoId ? portal.projetos.find((p) => p.id === rt.servicoId) ?? null : null, clienteId: rt.clienteId ?? null }));
  return [...deRt, ...servicos];
}

const tituloDa = (l: Linha) => (l.tipo === "rt" ? l.projeto?.titulo ?? `Responsabilidade técnica (${l.rt.numero})` : l.projeto.titulo);
const nomeDoCliente = (portal: Portal, l: Linha) => (l.tipo === "rt" && !l.clienteId ? l.rt.empresa : nomeCliente(portal.clientes.find((c) => c.id === l.clienteId)));
const abrirLinha = (l: Linha, onNavigate: (p: Page) => void) => {
  if (l.tipo === "servico") abrirFicha("servicos", l.projeto.id);
  else if (l.rt.servicoId) abrirFicha("servicos", l.rt.servicoId);
  else onNavigate("servicos");
};

function StatusDa({ l, hoje }: { l: Linha; hoje: string }) {
  const s = l.tipo === "rt" ? statusDaRt(l.rt) : statusServico(l.projeto, hoje);
  return <span className={`status ${CLASSE_STATUS[s]}`}>{ROTULO_STATUS[s]}</span>;
}

function OndeEsta({ l }: { l: Linha }) {
  if (l.tipo === "rt") return <><b>{l.rt.documento} {l.rt.numeroDocumento ?? ""}</b><CrqChip rt={l.rt} /></>;
  const p = l.projeto;
  if (p.status === "proposal") return <><b>Aguardando o cliente</b><small>{p.propostaEm ? `Proposta de ${new Date(p.propostaEm).toLocaleDateString("pt-BR")}` : "Proposta"}</small></>;
  if (p.status === "declined") return <small className="pq-fraco">{p.recusadaEm ? `Recusada em ${new Date(p.recusadaEm).toLocaleDateString("pt-BR")}` : "Recusada"}</small>;
  const travada = etapaTravada(p);
  const atual = etapaAtual(p);
  if (travada) return <><b className="pq-travada"><Lock size={13} /> {travada.nome}</b><small>{travada.motivoTrava}</small></>;
  if (atual) return <><b>{atual.nome}</b><small>{ROTULO_ETAPA[atual.status]} · {progresso(p.etapas)}%</small></>;
  if (p.recorrente) return <small className="pq-fraco">Recorrente{p.etapas.length ? " · etapas concluídas" : ""}</small>;
  return <small className="pq-fraco">{p.etapas.length ? "Etapas concluídas" : "Sem etapas"}</small>;
}

function Valor({ l }: { l: Linha }) {
  const valor = l.tipo === "rt" ? l.rt.honorarioMensal ?? null : l.projeto.valor;
  const mensal = l.tipo === "rt" || l.projeto.recorrente;
  if (valor == null) return <small className="pq-fraco">—</small>;
  return <b>{reais(valor)}{mensal && <small>/mês</small>}</b>;
}

/** "em 19 dias", "hoje" ou "há 3 dias" */
const relativo = (dias: number) => (dias < 0 ? `há ${plural(-dias, "dia", "dias")}` : dias === 0 ? "hoje" : `em ${plural(dias, "dia", "dias")}`);

/** Só vale mostrar o tempo relativo até 30 dias ou quando já venceu */
const importa = (dias: number) => dias <= 30;

function Prazo({ l, hoje }: { l: Linha; hoje: string }) {
  if (l.tipo === "servico" && ehProposta(l.projeto)) {
    const v = l.projeto.validade;
    if (!v) return <small className="pq-fraco">—</small>;
    const dias = diasEntre(hoje, v);
    return <><b>{dataBr(v)}</b>{l.projeto.status === "proposal" && importa(dias) && <small className={`prazo-rel${dias < 0 ? " pq-vermelho" : ""}`}>{relativo(dias)}</small>}</>;
  }
  const ativo = l.tipo === "rt" ? rtEmVigor(l.rt) || l.rt.status === "Vencida" : l.projeto.status === "active";
  const fim = l.tipo === "rt" ? l.rt.vigenciaIso ?? null : l.projeto.prazo;
  if (!fim) return <small className="pq-fraco">—</small>;
  const dias = diasEntre(hoje, fim);
  return <><b>{dataBr(fim)}</b>{ativo && importa(dias) && <small className={`prazo-rel${dias < 0 ? " pq-vermelho" : ""}`}>{relativo(dias)}</small>}</>;
}

/** Dia e mês ("03/12") de um carimbo de data e hora */
const diaMes = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

/** Mini barra de 4 px com o percentual ao lado */
function BarraMini({ pct }: { pct: number }) {
  return <span className="mini-barra" aria-label={`${pct}% concluído`}><span className="progress"><i style={{ width: `${pct}%` }} /></span><small>{pct}%</small></span>;
}

/** Coluna Andamento da lista: onde o serviço está, sem repetir o que o cabeçalho já diz */
function Andamento({ l }: { l: Linha }) {
  if (l.tipo === "rt") return <><b>{l.rt.documento} {l.rt.numeroDocumento ?? ""}</b><CrqChip rt={l.rt} /></>;
  const p = l.projeto;
  if (p.status === "proposal") return <><b>Aguardando o cliente</b>{p.propostaEm && <small>enviada {diaMes(p.propostaEm)}</small>}</>;
  if (p.status === "declined") return <small className="pq-fraco">{p.recusadaEm ? `recusada ${diaMes(p.recusadaEm)}` : "—"}</small>;
  const travada = etapaTravada(p);
  if (travada) return <><b className="pq-travada"><Lock size={13} /> {travada.nome}</b><small className="pq-ambar">{travada.motivoTrava}</small></>;
  if (!p.etapas.length) return <small className="pq-fraco">—</small>;
  const atual = etapaAtual(p);
  return <>{atual && <b className="pq-uma-linha">{atual.nome}</b>}<BarraMini pct={progresso(p.etapas)} /></>;
}

/** O Andamento tem algo urgente para mostrar no celular (etapa travada ou comunicação ao CRQ)? */
const andamentoUrgente = (l: Linha) => (l.tipo === "rt" ? true : Boolean(etapaTravada(l.projeto)));

/** O título já traz o nome do cliente ("Licença sanitária: Cliente X")? Então a 2ª linha não repete. */
const tituloTemCliente = (titulo: string, cliente: string) => Boolean(cliente) && titulo.toLowerCase().includes(cliente.toLowerCase());

type Visao = "lista" | "quadro";
/** A visão escolhida vem da URL (?visao=quadro): F5 e o voltar do navegador (da ficha para a lista) a mantêm. */
const visaoDaUrl = (): Visao => (new URLSearchParams(window.location.search).get("visao") === "quadro" ? "quadro" : "lista");

type Filtro = "ativos" | "acao" | "propostas" | "travados" | "fim" | "cancelados" | "todos";
const FILTROS: Filtro[] = ["ativos", "acao", "propostas", "travados", "fim", "cancelados", "todos"];
/** O filtro vem da URL (?filtro=acao abre "O que fazer agora", pelo "Ver todos" do Dashboard); sem ele, Ativos */
const filtroDaUrl = (): Filtro => {
  const f = new URLSearchParams(window.location.search).get("filtro");
  return FILTROS.includes(f as Filtro) ? (f as Filtro) : "ativos";
};
/** Id do serviço da linha (a RT pelo serviço dela) */
const servicoDaLinha = (l: Linha) => (l.tipo === "rt" ? l.rt.servicoId ?? l.projeto?.id ?? null : l.projeto.id);
type Recorrencia = "" | "sim" | "nao";

/** Abrir o Novo serviço já como proposta e, se vier de uma sugestão do segmento, com o tipo escolhido */
export interface OpcoesNovoServico { proposta?: boolean; servicoId?: string }

export function Servicos({ portal, rts, actions, tenantId, userId, acoesRt, tipoInicial = "", crq, quimico, onConformidadeSalva, onNavigate, onAceitarRt, onRegistrar, showToast }: {
  portal: Portal;
  /** Filtro de tipo já escolhido (os endereços antigos da RT abrem a lista filtrada) */
  tipoInicial?: string;
  /** Regra do CRQ de quem está logado: empresas com RT em vigor e quantas o CRQ permite (null = sem limite) */
  crq: { minhas: number; limite: number | null };
  /** Quem assina a proposta comercial (PDF) */
  quimico: QuimicoDaProposta;
  onConformidadeSalva: (rtId: RT["id"], progresso: number) => void;
  rts: RT[];
  actions: TechnicalAction[];
  tenantId: string | null | undefined;
  userId: string | null | undefined;
  acoesRt: AcoesRt;
  onNavigate: (p: Page) => void;
  /** Proposta de RT aceita: abre o formulário da RT, que ocupa o serviço da proposta */
  onAceitarRt: (proposta: Projeto) => void;
  onRegistrar: (clienteId: string, projetoId?: string | null, rtId?: string | number | null) => void;
  showToast: (m: string) => void;
}) {
  const id = useIdDaUrl();
  const [verIa, setVerIa] = useState(false);
  const aberto = id ? portal.projetos.find((p) => p.id === id) : undefined;
  if (id && aberto) {
    const rt = rts.find((r) => r.servicoId === aberto.id) ?? null;
    return <FichaServico projeto={aberto} rt={rt} portal={portal} actions={actions} tenantId={tenantId} userId={userId} acoesRt={acoesRt} crq={crq} quimico={quimico} onConformidadeSalva={onConformidadeSalva} onAceitarRt={onAceitarRt} onRegistrar={onRegistrar} showToast={showToast} />;
  }
  if (id && !portal.carregando) {
    return <article className="panel"><Empty title="Serviço não encontrado" text="Ele pode ter sido excluído." /><p className="pq-centro"><button className="button secondary" onClick={() => abrirFicha("servicos", null)}><ArrowLeft size={16} /> Voltar para Serviços</button></p></article>;
  }
  return (
    <>
      <ListaServicos portal={portal} rts={rts} acoesRt={acoesRt} tipoInicial={tipoInicial} quimico={quimico} onNavigate={onNavigate} onAceitarRt={onAceitarRt} onVerIa={() => setVerIa((v) => !v)} verIa={verIa} showToast={showToast} />
      {verIa && <article className="panel pq-pad pq-ia-carteira"><ConversaIa clienteId={null} nome="carteira" showToast={showToast} /></article>}
    </>
  );
}

function ListaServicos({ portal, rts, acoesRt, tipoInicial, quimico, onNavigate, onAceitarRt, onVerIa, verIa, showToast }: {
  portal: Portal; rts: RT[]; acoesRt: AcoesRt; tipoInicial: string; quimico: QuimicoDaProposta; onNavigate: (p: Page) => void;
  onAceitarRt: (p: Projeto) => void; onVerIa: () => void; verIa: boolean; showToast: (m: string) => void;
}) {
  const [busca, setBusca] = useState(termoDaUrl);
  const [filtro, setFiltroEstado] = useState<Filtro>(filtroDaUrl);
  const [tipoId, setTipoId] = useState(tipoInicial);
  const [recorrencia, setRecorrencia] = useState<Recorrencia>("");
  const [visao, setVisao] = useState<Visao>(visaoDaUrl);
  const [incluirRecorrentes, setIncluirRecorrentes] = useState(false);
  const hoje = hojeIso();
  const tiposRt = idsDeRt(portal.servicos);
  const todas = linhasDeServico(portal, rts).map((l) => ({ l, g: grupoDa(l, hoje) }));
  // "O que fazer agora": os mesmos serviços da lista do Dashboard
  const comPendencia = new Set(pendencias({ rts, projetos: portal.projetos, clientes: portal.clientes }).map((x) => x.servicoId).filter(Boolean));
  const setFiltro = (f: Filtro) => {
    setFiltroEstado(f);
    const url = new URL(window.location.href);
    if (f === "ativos") url.searchParams.delete("filtro"); else url.searchParams.set("filtro", f);
    window.history.replaceState(null, "", url.pathname + url.search);
  };
  const passaGrupo = (g: Grupo, f: Filtro) => f === "todos" || (f === "ativos" ? g === "travado" || g === "atrasado" || g === "ativo" : f === "propostas" ? g === "proposta" || g === "recusada" : f === "travados" ? g === "travado" : f === "fim" ? g === "fim" : g === "cancelado");
  const passa = ({ l, g }: { l: Linha; g: Grupo }, f: Filtro) => (f === "acao" ? comPendencia.has(servicoDaLinha(l)) : passaGrupo(g, f));
  const termo = busca.trim().toLowerCase();
  const tipoDa = (l: Linha) => (l.tipo === "rt" ? [...tiposRt][0] ?? "rt" : l.projeto.servicoId);
  const recorrente = (l: Linha) => l.tipo === "rt" || l.projeto.recorrente;
  const nomeTipo = (l: Linha) => (l.tipo === "rt" ? "Responsabilidade técnica" : portal.servicos.find((s) => s.id === l.projeto.servicoId)?.nome ?? "Serviço");
  const lista = todas
    .filter((x) => passa(x, filtro))
    .filter(({ l }) => !tipoId || tipoDa(l) === tipoId || (tipoId === "rt" && l.tipo === "rt"))
    .filter(({ l }) => !recorrencia || recorrente(l) === (recorrencia === "sim"))
    .filter(({ l }) => !termo || [tituloDa(l), nomeDoCliente(portal, l), nomeTipo(l), l.tipo === "rt" ? `${l.rt.empresa} ${l.rt.numero}` : ""].some((t) => t.toLowerCase().includes(termo)))
    .sort((a, b) => PESO[a.g] - PESO[b.g] || nomeDoCliente(portal, a.l).localeCompare(nomeDoCliente(portal, b.l), "pt-BR") || tituloDa(a.l).localeCompare(tituloDa(b.l), "pt-BR"));
  const conta = (f: Filtro) => todas.filter((x) => passa(x, f)).length;
  const tiposUsados = portal.servicos.filter((s) => s.ehRt ? rts.length > 0 || portal.projetos.some((p) => p.servicoId === s.id) : s.ativo || portal.projetos.some((p) => p.servicoId === s.id));

  const mudar = async (p: Projeto, status: Projeto["status"], ok: string, motivo?: string | null) => {
    try { await portal.mudarStatusProjeto(p.id, status, motivo); showToast(ok); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar o serviço."); }
  };
  const aceitar = async (p: Projeto) => {
    if (tiposRt.has(p.servicoId)) { onAceitarRt(p); return; }
    const prospeccao = portal.clientes.find((c) => c.id === p.clienteId)?.prospeccao;
    if (await confirmar({ titulo: "O cliente aceitou a proposta?", texto: `"${p.titulo}" vira serviço ativo${prospeccao ? " e a empresa passa de prospecção para cliente" : ""}.`, acao: "Cliente aceitou" })) await mudar(p, "active", "Proposta aceita: o serviço está ativo.");
  };
  const acoesDoServico = (p: Projeto) => ehProposta(p) ? [
    { texto: "Abrir proposta", fazer: () => abrirFicha("servicos", p.id) },
    { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", p.clienteId) },
    { texto: "Baixar PDF da proposta", fazer: () => void baixarProposta(portal, p, quimico, showToast) },
    ...(p.status === "proposal"
      ? [
          { texto: "Cliente aceitou", fazer: () => void aceitar(p) },
          { texto: "Cliente recusou", fazer: () => void (async () => { const r = await pedirMotivoDaRecusa({ titulo: `"${p.titulo}"` }); if (r) await mudar(p, "declined", "Proposta marcada como recusada.", r.motivo); })() },
        ]
      : [{ texto: "Reabrir proposta", fazer: () => void mudar(p, "proposal", "Proposta reaberta.") }]),
  ] : [
    { texto: "Abrir serviço", fazer: () => abrirFicha("servicos", p.id) },
    { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", p.clienteId) },
    ...(p.status === "active"
      ? p.recorrente
        ? [{ texto: "Encerrar serviço", fazer: () => void (async () => { if (await confirmar({ titulo: "Encerrar o serviço?", texto: `"${p.titulo}" sai do recorrente por mês; dá para reativar.`, acao: "Encerrar serviço" })) await mudar(p, "done", "Serviço encerrado."); })() }]
        : [
            ...(podeConcluir(p) ? [{ texto: "Concluir serviço", fazer: () => void mudar(p, "done", "Serviço concluído.") }] : []),
            { texto: "Cancelar serviço", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: "Cancelar o serviço?", texto: `"${p.titulo}" sai da lista de ativos; dá para reabrir.`, acao: "Cancelar serviço", perigo: true })) await mudar(p, "canceled", "Serviço cancelado."); })() },
          ]
      : [{ texto: p.recorrente ? "Reativar serviço" : "Reabrir serviço", fazer: () => void mudar(p, "active", p.recorrente ? "Serviço reativado." : "Serviço reaberto.") }]),
  ];

  const trocarVisao = (v: Visao) => {
    setVisao(v);
    const url = new URL(window.location.href);
    if (v === "quadro") url.searchParams.set("visao", "quadro"); else url.searchParams.delete("visao");
    window.history.replaceState(null, "", url.pathname + url.search);
  };
  const noQuadro = visao === "quadro";

  // Quadro: só contratados; recorrentes e RT só quando o chip pede; busca e tipo valem
  const itensQuadro: ItemQuadro[] = portal.projetos
    .filter((p) => !ehProposta(p))
    .map((p): ItemQuadro | null => {
      const ehRt = tiposRt.has(p.servicoId);
      const rt = ehRt ? rts.find((r) => r.servicoId === p.id) ?? null : null;
      // A RT encerrada (Cancelada) já é "concluída" aqui, mesmo antes de o serviço dela ser atualizado
      const efetivo: Projeto = rt?.status === "Cancelada" && p.status === "active" ? { ...p, status: "done" } : p;
      const coluna = colunaDoServico(efetivo, hoje);
      if (!coluna) return null;
      return { chave: p.id, projeto: efetivo, rt, ehRt, coluna, ctx: contextoDoServico(efetivo, ehRt) };
    })
    .filter((x): x is ItemQuadro => x !== null)
    .filter((x) => incluirRecorrentes || !(x.projeto.recorrente || x.ehRt))
    .filter((x) => !tipoId || x.projeto.servicoId === tipoId)
    .filter((x) => !termo || [x.projeto.titulo, nomeCliente(portal.clientes.find((c) => c.id === x.projeto.clienteId)), portal.servicos.find((s) => s.id === x.projeto.servicoId)?.nome ?? "", x.rt ? `${x.rt.empresa} ${x.rt.numero}` : ""].some((t) => t.toLowerCase().includes(termo)));

  return (
    <article className="panel table-panel">
      <AcoesDaPagina><button className="button secondary pq-perguntar-ia" onClick={onVerIa} aria-expanded={verIa} aria-label="Perguntar à IA"><Sparkles size={16} /> <span className="pq-perguntar-rotulo">Perguntar à IA</span></button></AcoesDaPagina>
      <div className="toolbar pq-barra-servicos">
        <div className="search-field"><Search size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por serviço, cliente ou número da RT..." aria-label="Buscar serviço" /></div>
        <div className="pq-filtros-servico">
        {noQuadro ? (
          <button type="button" className={`chip-incluir${incluirRecorrentes ? " ativo" : ""}`} aria-pressed={incluirRecorrentes} onClick={() => setIncluirRecorrentes((v) => !v)}>Incluir recorrentes</button>
        ) : (
          <div className="filter-tabs">
            {([["ativos", "Ativos"], ...(comPendencia.size > 0 || filtro === "acao" ? [["acao", "O que fazer agora"]] : []), ["propostas", "Propostas"], ["travados", "Travados"], ["fim", "Concluídos"], ["cancelados", "Cancelados"], ["todos", "Todos"]] as Array<[Filtro, string]>).map(([f, r]) => <button key={f} className={filtro === f ? "active" : ""} onClick={() => setFiltro(f)}>{r} <small>{conta(f)}</small></button>)}
          </div>
        )}
        <select className="pq-filtro-servico" value={tipoId} onChange={(e) => setTipoId(e.target.value)} aria-label="Filtrar por tipo de serviço">
          <option value="">Todos os tipos</option>
          {tiposUsados.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
        </select>
        {!noQuadro && (
          <select className="pq-filtro-servico" value={recorrencia} onChange={(e) => setRecorrencia(e.target.value as Recorrencia)} aria-label="Filtrar por recorrência">
            <option value="">Recorrentes e não recorrentes</option>
            <option value="sim">Só recorrentes</option>
            <option value="nao">Só não recorrentes</option>
          </select>
        )}
        </div>
        <AlternanciaVisao rotulo="Visão dos serviços" valor={visao} onChange={trocarVisao} opcoes={[{ id: "lista", rotulo: "Lista" }, { id: "quadro", rotulo: "Quadro" }]} />
      </div>
      {noQuadro ? (
        <QuadroDeServicos portal={portal} acoesRt={acoesRt} itens={itensQuadro} hoje={hoje} showToast={showToast} />
      ) : (
        <>
          <div className="pq-tabela pq-tabela-servicos" role="table" aria-label="Serviços">
            <div className="pq-cabeca" role="row"><span role="columnheader">Serviço</span><span role="columnheader">Andamento</span><span role="columnheader" className="pq-c-valor">Valor</span><span role="columnheader" title="Prazo de entrega, fim do contrato ou validade da proposta">Prazo</span><span role="columnheader">Status</span><span /></div>
            {lista.map(({ l }) => {
              const cliente = nomeDoCliente(portal, l);
              const valor = l.tipo === "rt" ? l.rt.honorarioMensal ?? null : l.projeto.valor;
              const fim = l.tipo === "rt" ? l.rt.vigenciaIso ?? null : l.projeto.status === "proposal" ? l.projeto.validade : l.projeto.prazo;
              return (
                <div className="pq-linha" role="row" key={l.chave}>
                  <button type="button" className="pq-nome" onClick={() => abrirLinha(l, onNavigate)}>
                    <span><b>{tituloDa(l)}</b>{!tituloTemCliente(tituloDa(l), cliente) && <small>{cliente}</small>}</span>
                  </button>
                  <span role="cell" className={`pq-onde pq-c-andamento${andamentoUrgente(l) ? " urgente" : ""}`}><Andamento l={l} /></span>
                  <span role="cell" className={`pq-c-valor${valor == null ? " vazio" : ""}`}><Valor l={l} /></span>
                  <span role="cell" className={`pq-c-prazo${fim ? "" : " vazio"}`}><Prazo l={l} hoje={hoje} /></span>
                  <span role="cell" className="pq-c-status"><StatusDa l={l} hoje={hoje} /></span>
                  <MenuAcoes rotulo={`${cliente} · ${tituloDa(l)}`} acoes={l.tipo === "rt"
                    ? [
                        ...(l.rt.servicoId ? [{ texto: "Abrir serviço", fazer: () => abrirFicha("servicos", l.rt.servicoId!) }] : []),
                        ...(l.clienteId ? [{ texto: "Abrir cliente", fazer: () => abrirFicha("clientes", l.clienteId!) }] : []),
                        ...acoesDaRt(l.rt, acoesRt),
                      ]
                    : acoesDoServico(l.projeto)} />
                </div>
              );
            })}
          </div>
          {lista.length === 0 && <Empty title={portal.carregando ? "Carregando serviços..." : "Nenhum serviço aqui"} text={todas.length ? "Ajuste a busca ou o filtro." : "Crie o primeiro em \"Novo serviço\": RT, consultoria, licença sanitária, AFE, parecer..."} />}
        </>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Quadro de serviços (docs/UIUX.md §2.2): o que preciso entregar. As colunas saem do status, das etapas e das datas;
// quem decide se um movimento vale é `transicaoExecucao` (src/lib/quadro-servicos.ts). Aqui ficam os modais e a gravação.

interface ItemQuadro { chave: string; projeto: Projeto; rt: RT | null; ehRt: boolean; coluna: ColunaServico; ctx: ContextoExecucao }

const COLUNAS_DO_QUADRO: Array<Pick<ColunaQuadro<ColunaServico>, "id" | "titulo" | "tom">> = [
  { id: "iniciar", titulo: ROTULO_COLUNA_SERVICO.iniciar, tom: "neutro" },
  { id: "andamento", titulo: ROTULO_COLUNA_SERVICO.andamento, tom: "azul" },
  { id: "travado", titulo: ROTULO_COLUNA_SERVICO.travado, tom: "ambar" },
  { id: "concluido", titulo: ROTULO_COLUNA_SERVICO.concluido, tom: "verde" },
];

const valorDoItem = (i: ItemQuadro) => (i.rt ? i.rt.honorarioMensal ?? null : i.projeto.valor);
const mensalDoItem = (i: ItemQuadro) => i.ehRt || i.projeto.recorrente;

/** Soma do valor da coluna. Os recorrentes somam o mensal; se houver dos dois tipos, mostra os dois totais. */
function totalDaColuna(itens: ItemQuadro[]): ReactNode {
  const avulso = itens.filter((i) => !mensalDoItem(i)).reduce((t, i) => t + (valorDoItem(i) ?? 0), 0);
  const mensal = itens.filter(mensalDoItem).reduce((t, i) => t + (valorDoItem(i) ?? 0), 0);
  if (!avulso && !mensal) return null;
  if (avulso && mensal) return <span className="qs-totais"><span>{reais(avulso)}</span><span>{reais(mensal)}/mês</span></span>;
  return mensal ? `${reais(mensal)}/mês` : reais(avulso);
}

const payloadDe = (p: Projeto, extra: Partial<Omit<ProjetoPayload, "etapas" | "salvarModelo">> = {}): Omit<ProjetoPayload, "etapas" | "salvarModelo"> => ({
  clienteId: p.clienteId, servicoId: p.servicoId, recorrente: p.recorrente, titulo: p.titulo, valor: p.valor, cobranca: p.cobranca, inicio: p.inicio,
  prazo: p.prazo, observacoes: p.observacoes, escopo: p.escopo, condicoes: p.condicoes, validade: p.validade, ...extra,
});

function QuadroDeServicos({ portal, acoesRt, itens, hoje, showToast }: { portal: Portal; acoesRt: AcoesRt; itens: ItemQuadro[]; hoje: string; showToast: (m: string) => void }) {
  const [travando, setTravando] = useState<ItemQuadro | null>(null);
  const [encerrando, setEncerrando] = useState<ItemQuadro | null>(null);
  const [editando, setEditando] = useState<Projeto | null>(null);
  const [desfazer, setDesfazer] = useState<{ texto: string; fazer: () => Promise<void> } | null>(null);
  // O portal muda de objeto a cada leitura: o que roda depois de um `await` precisa do mais recente
  const portalRef = useRef(portal);
  portalRef.current = portal;

  useEffect(() => {
    if (!desfazer) return;
    const t = window.setTimeout(() => setDesfazer(null), 8000);
    return () => window.clearTimeout(t);
  }, [desfazer]);

  const tentar = async (fazer: () => Promise<void>, ok?: string) => {
    try { await fazer(); if (ok) showToast(ok); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui salvar."); }
  };

  /** Depois de `adicionarEtapa` a etapa nova só aparece no portal na próxima leitura: espera até 3 s por ela */
  const esperarEtapaNova = async (projetoId: string, antes: Set<string>): Promise<Etapa | null> => {
    for (let i = 0; i < 60; i++) {
      const nova = portalRef.current.projetos.find((p) => p.id === projetoId)?.etapas.find((e) => !antes.has(e.id));
      if (nova) return nova;
      await new Promise((r) => window.setTimeout(r, 50));
    }
    return null;
  };

  const mover = async (it: ItemQuadro, para: ColunaServico) => {
    const r = transicaoExecucao(it.coluna, para, it.ctx);
    if (!r.ok) {
      if (!r.abrirFicha) { showToast(r.motivo); return; }
      if (await confirmar({ titulo: "Ainda não dá para concluir", texto: r.motivo, acao: "Abrir ficha", voltar: "Fechar" })) abrirFicha("servicos", it.projeto.id);
      return;
    }
    const p = it.projeto;
    switch (r.acao) {
      case "iniciar-hoje": {
        const antes = p.inicio;
        await tentar(async () => {
          await portal.editarProjeto(p.id, payloadDe(p, { inicio: hoje }));
          setDesfazer({ texto: "Início ajustado para hoje.", fazer: () => portalRef.current.editarProjeto(p.id, payloadDe(p, { inicio: antes })) });
        });
        return;
      }
      case "travar":
        setTravando(it);
        return;
      case "destravar": {
        const travadas = p.etapas.filter((e) => e.status === "blocked");
        const texto = travadas.length === 1 ? `A etapa "${travadas[0].nome}" volta para Em andamento.` : "As etapas travadas voltam para Em andamento.";
        if (await confirmar({ titulo: "Destravar o serviço?", texto, acao: "Destravar" })) await tentar(async () => { for (const e of travadas) await portalRef.current.editarEtapa(e, { status: "doing" }); }, "Serviço destravado.");
        return;
      }
      case "concluir":
        if (await confirmar({ titulo: "Concluir o serviço?", texto: `"${p.titulo}" vai para Concluído e todas as etapas estão feitas.`, acao: "Concluir serviço" })) await tentar(() => portal.mudarStatusProjeto(p.id, "done"), "Serviço concluído.");
        return;
      case "encerrar":
        setEncerrando(it);
        return;
      case "encerrar-rt":
        // RN-022: a RT não muda direto; o fluxo de Encerrar RT confirma e abre a comunicação ao CRQ
        if (it.rt) acoesRt.onEncerrar(it.rt);
        else showToast("Abra a ficha e use Encerrar RT no menu ⋮.");
        return;
      case "reativar":
        if (await confirmar({ titulo: "Reativar o serviço?", texto: `"${p.titulo}" volta para Em andamento.`, acao: "Reativar serviço" })) await tentar(() => portal.mudarStatusProjeto(p.id, "active"), "Serviço reativado.");
        return;
    }
  };

  const acoesDoCartao = (it: ItemQuadro, destinos: ColunaQuadro<ColunaServico>[]) => {
    const p = it.projeto;
    return [
      ...destinos.map((d) => ({ texto: `Mover para "${d.titulo}"`, fazer: () => void mover(it, d.id) })),
      { texto: "Abrir ficha", fazer: () => abrirFicha("servicos", p.id) },
      { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", p.clienteId) },
      ...(it.rt
        ? acoesDaRt(it.rt, acoesRt)
        : it.ehRt
        ? []
        : [
            { texto: "Editar serviço", fazer: () => setEditando(p) },
            ...(p.status === "active" && !p.recorrente
              ? [{ texto: "Cancelar serviço", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: "Cancelar o serviço?", texto: `"${p.titulo}" sai do quadro; dá para reabrir pela lista.`, acao: "Cancelar serviço", perigo: true })) await tentar(() => portal.mudarStatusProjeto(p.id, "canceled"), "Serviço cancelado."); })() }]
              : []),
          ]),
    ];
  };

  const cartao = (it: ItemQuadro, destinos: ColunaQuadro<ColunaServico>[]) => {
    const p = it.projeto;
    const cliente = nomeCliente(portal.clientes.find((c) => c.id === p.clienteId));
    const valor = valorDoItem(it);
    const travada = etapaTravada(p);
    const atual = etapaAtual(p);
    const vencido = !p.recorrente && !it.ehRt && Boolean(p.prazo) && p.prazo! < hoje && (it.coluna === "andamento" || it.coluna === "travado");
    return (
      <>
        <div className="qc-topo">
          <button type="button" className="qc-titulo" title={p.titulo} onClick={() => abrirFicha("servicos", p.id)}>{p.titulo}</button>
          <MenuAcoes rotulo={`${cliente} · ${p.titulo}`} acoes={acoesDoCartao(it, destinos)} />
        </div>
        <span className="qc-cliente">{cliente}</span>
        {it.coluna === "iniciar" && <span className="qc-detalhe">Começa em {dataBr(p.inicio)}</span>}
        {it.coluna === "andamento" && (p.etapas.length > 0
          ? <span className="qc-detalhe">{atual && <span className="qc-etapa">{atual.nome}</span>}<BarraMini pct={progresso(p.etapas)} /></span>
          : null)}
        {it.coluna === "travado" && travada && (
          <span className="qc-detalhe">
            <span className="qc-etapa pq-travada"><Lock size={13} /> {travada.nome}</span>
            {travada.motivoTrava && <span className="qc-motivo">{travada.motivoTrava}</span>}
            {travada.travadaEm && <small>travado {relativo(-Math.max(0, diasEntre(travada.travadaEm.slice(0, 10), hoje)))}</small>}
          </span>
        )}
        {it.coluna === "concluido" && p.concluidoEm && <span className="qc-detalhe">{p.recorrente || it.ehRt ? "Encerrado" : "Concluído"} em {dataBr(p.concluidoEm.slice(0, 10))}</span>}
        <div className="qc-rodape">
          <span className="qc-valor">{valor != null ? <>{reais(valor)}{mensalDoItem(it) && <small>/mês</small>}</> : <small className="pq-fraco">—</small>}</span>
          {vencido
            ? <span className="qc-prazo pq-vermelho"><span className="status st-atraso">Atrasado</span> {dataBr(p.prazo)}</span>
            : (it.coluna === "andamento" || it.coluna === "travado") && p.prazo && !p.recorrente && <span className="qc-prazo">{dataBr(p.prazo)}</span>}
        </div>
      </>
    );
  };

  const colunas: ColunaQuadro<ColunaServico>[] = COLUNAS_DO_QUADRO.map((c) => ({ ...c, total: totalDaColuna(itens.filter((i) => i.coluna === c.id)) }));

  return (
    <div className="pq-quadro-servicos">
      <Quadro<ItemQuadro, ColunaServico>
        rotulo="Quadro de serviços"
        colunas={colunas}
        itens={itens}
        chave={(i) => i.chave}
        colunaDe={(i) => i.coluna}
        motivoBloqueio={(i, para) => motivoBloqueioExecucao(i.coluna, para, i.ctx)}
        onMover={(i, para) => void mover(i, para)}
        onRecusado={showToast}
        cartao={cartao}
      />
      {travando && (
        <TravarServicoModal
          projeto={travando.projeto}
          onClose={() => setTravando(null)}
          onTravar={async (etapaId, nome, motivo) => {
            const p = travando.projeto;
            if (etapaId) {
              const e = p.etapas.find((x) => x.id === etapaId);
              if (!e) throw new Error("Escolha a etapa.");
              await portal.editarEtapa(e, { status: "blocked", motivoTrava: motivo });
            } else {
              const antes = new Set(p.etapas.map((e) => e.id));
              await portal.adicionarEtapa(p.id, nome);
              const nova = await esperarEtapaNova(p.id, antes);
              if (!nova) throw new Error("Não consegui criar a etapa.");
              await portalRef.current.editarEtapa(nova, { status: "blocked", motivoTrava: motivo });
            }
            setTravando(null);
            showToast("Serviço travado: o motivo aparece no painel.");
          }}
        />
      )}
      {encerrando && (
        <EncerrarServicoModal
          projeto={encerrando.projeto}
          hoje={hoje}
          onClose={() => setEncerrando(null)}
          onEncerrar={async (dataFim) => {
            const p = encerrando.projeto;
            await portal.editarProjeto(p.id, payloadDe(p, { prazo: dataFim }));
            await portalRef.current.mudarStatusProjeto(p.id, "done");
            setEncerrando(null);
            showToast("Serviço encerrado.");
          }}
        />
      )}
      {editando && <ServicoModal portal={portal} projeto={editando} onClose={() => setEditando(null)} onSalvo={() => { setEditando(null); showToast("Serviço atualizado."); }} />}
      {desfazer && (
        <div className="qs-desfazer" role="status">
          <span>{desfazer.texto}</span>
          <button type="button" onClick={() => { const d = desfazer; setDesfazer(null); void tentar(d.fazer, "Desfeito."); }}>Desfazer</button>
        </div>
      )}
    </div>
  );
}

/** Modal "Travar serviço": a etapa que travou (ou o nome de uma etapa nova, se o serviço não tem etapa aberta) e o motivo. */
function TravarServicoModal({ projeto, onClose, onTravar }: { projeto: Projeto; onClose: () => void; onTravar: (etapaId: string | null, nomeNovaEtapa: string, motivo: string) => Promise<void> }) {
  const abertas = ordenar(projeto.etapas).filter((e) => e.status === "todo" || e.status === "doing");
  const [etapaId, setEtapaId] = useState(abertas.find((e) => e.status === "doing")?.id ?? abertas[0]?.id ?? "");
  const [nome, setNome] = useState("");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!motivo.trim() || (abertas.length === 0 && !nome.trim())) return;
    setSalvando(true);
    setErro("");
    try { await onTravar(abertas.length ? etapaId : null, nome.trim(), motivo.trim()); } catch (x) { setErro(x instanceof Error ? x.message : "Não consegui salvar."); setSalvando(false); }
  };
  return (
    <Modal title="Travar serviço" subtitle={projeto.titulo} onClose={onClose}>
      <form onSubmit={submit}>
        {abertas.length > 0 ? (
          <Field label="Qual etapa travou?">
            <select autoFocus value={etapaId} onChange={(e) => setEtapaId(e.target.value)}>
              {abertas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select>
          </Field>
        ) : (
          <Field label="Nome da etapa que travou"><input autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Aguardando o alvará do cliente" maxLength={160} required /></Field>
        )}
        <Field label="Por que travou?"><textarea rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: Aguardando o cliente enviar o alvará atualizado" required maxLength={500} /></Field>
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando || !motivo.trim() || (abertas.length === 0 && !nome.trim())}><Lock size={15} /> Travar serviço</button></footer>
      </form>
    </Modal>
  );
}

/** Modal "Encerrar serviço" (recorrente que vai para Concluído): a data em que o contrato termina. */
function EncerrarServicoModal({ projeto, hoje, onClose, onEncerrar }: { projeto: Projeto; hoje: string; onClose: () => void; onEncerrar: (dataFim: string) => Promise<void> }) {
  const [dataFim, setDataFim] = useState(hoje < projeto.inicio ? projeto.inicio : hoje);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!dataFim) return;
    setSalvando(true);
    setErro("");
    try { await onEncerrar(dataFim); } catch (x) { setErro(x instanceof Error ? x.message : "Não consegui salvar."); setSalvando(false); }
  };
  return (
    <Modal title="Encerrar serviço" subtitle={`${projeto.titulo}. Ele sai do recorrente por mês; dá para reativar.`} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Data de fim"><input autoFocus type="date" value={dataFim} min={projeto.inicio} onChange={(e) => setDataFim(e.target.value)} required /></Field>
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando || !dataFim}>Encerrar serviço</button></footer>
      </form>
    </Modal>
  );
}

/** Monta e baixa o PDF da proposta comercial (jsPDF só carrega aqui). */
export async function baixarProposta(portal: Portal, p: Projeto, quimico: QuimicoDaProposta, showToast: (m: string) => void) {
  try {
    const tipo = portal.servicos.find((s) => s.id === p.servicoId);
    const proposta = montarProposta({ projeto: p, cliente: portal.clientes.find((c) => c.id === p.clienteId), tipo: tipo?.nome ?? "Serviço", ehRt: Boolean(tipo?.ehRt), quimico });
    const { gerarPdfProposta } = await import("../lib/proposta-pdf");
    (await gerarPdfProposta(proposta)).salvar();
  } catch (e) {
    console.error(e);
    showToast("Não consegui gerar o PDF da proposta. Tente de novo.");
  }
}

/** Lista curta dos serviços de um cliente (ficha do cliente). */
export function ServicosDoCliente({ portal, rts, clienteId, onNavigate, soAtivos = false }: { portal: Portal; rts: RT[]; clienteId: string; onNavigate: (p: Page) => void; soAtivos?: boolean }) {
  const hoje = hojeIso();
  const linhas = linhasDeServico(portal, rts, clienteId)
    .map((l) => ({ l, g: grupoDa(l, hoje) }))
    .filter(({ g }) => !soAtivos || g === "travado" || g === "atrasado" || g === "ativo")
    .sort((a, b) => PESO[a.g] - PESO[b.g] || tituloDa(a.l).localeCompare(tituloDa(b.l), "pt-BR"));
  const nomeTipo = (l: Linha) => (l.tipo === "rt" ? "Responsabilidade técnica" : portal.servicos.find((s) => s.id === l.projeto.servicoId)?.nome ?? "Serviço");
  return (
    <ul className="pq-projetos-curtos">
      {linhas.map(({ l }) => {
        const pct = l.tipo === "servico" && l.projeto.etapas.length ? progresso(l.projeto.etapas) : null;
        return (
          <li key={l.chave}>
            <button type="button" onClick={() => abrirLinha(l, onNavigate)}>
              <span className="pq-pc-titulo"><b>{tituloDa(l)}</b><small>{nomeTipo(l)}{l.tipo === "rt" || l.projeto.recorrente ? " · recorrente" : ""}</small></span>
              <span className="pq-pc-etapa"><OndeEsta l={l} /></span>
              <span className="pq-pc-pct">{pct !== null ? <><span className="progress"><i style={{ width: `${pct}%` }} /></span><b>{pct}%</b></> : <Valor l={l} />}</span>
              <StatusDa l={l} hoje={hoje} />
            </button>
          </li>
        );
      })}
      {linhas.length === 0 && <li className="dash-vazio pq-pad">{soAtivos ? "Nenhum serviço ativo." : "Nenhum serviço ainda."}</li>}
    </ul>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// O que a RT tem a mais, na ficha do serviço dela: o documento, a comunicação ao CRQ e a conformidade.

const quando = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");

function PaineisDaRt({ rt, acoesRt, crq, tenantId, onConformidadeSalva, showToast }: {
  rt: RT; acoesRt: AcoesRt; crq: { minhas: number; limite: number | null }; tenantId: string | null | undefined;
  onConformidadeSalva: (rtId: RT["id"], progresso: number) => void; showToast: (m: string) => void;
}) {
  const etapa = etapaCrq(rt);
  const atraso = etapa === "comunicar-inicio" ? diasSemComunicar(rt) : null;
  const encerrada = rt.status === "Cancelada";
  const vencida = rt.status === "Vencida";
  return (
    <>
      <div className="pq-rt-paineis">
        <article className="panel pq-pad pq-rt-resumo">
          <h2 className="pq-h2">Responsabilidade técnica</h2>
          <dl>
            <div><dt>Documento</dt><dd>{rt.documento} {rt.numeroDocumento ?? "sem número"}</dd></div>
            <div><dt>Regional</dt><dd>{rt.regional}</dd></div>
            <div><dt>Vigência</dt><dd>{rt.inicio} a {rt.vigencia}</dd></div>
            <div><dt>Honorário</dt><dd>{rt.honorarioMensal != null ? `${reais(rt.honorarioMensal)}/mês` : "Não informado"}</dd></div>
            <div><dt>Regra do CRQ</dt><dd>{crq.limite === null ? `Você é RT de ${plural(crq.minhas, "empresa", "empresas")}` : `Você é RT de ${crq.minhas} de ${crq.limite} empresas que o CRQ permite`}</dd></div>
          </dl>
        </article>
        <article className="panel pq-pad pq-crq" aria-label="Comunicação ao CRQ">
          <h2 className="pq-h2">Comunicação ao CRQ</h2>
          <ol className="pq-crq-passos">
            <li className={rt.crqInicioEm ? "feito" : "pendente"}>
              <span className="pq-crq-marca">{rt.crqInicioEm ? <CheckCircle2 size={18} /> : <Send size={16} />}</span>
              <div>
                <b>Início</b>
                <small>{rt.crqInicioEm
                  ? `Comunicado em ${quando(rt.crqInicioEm)}${rt.crqInicioProtocolo ? ` · protocolo ${rt.crqInicioProtocolo}` : ""}`
                  : atraso !== null && atraso >= 1 ? `Pendente: atrasada há ${plural(atraso, "dia", "dias")}` : "Pendente: comunique em até 24 h após o cadastro"}</small>
              </div>
              {etapa === "comunicar-inicio" && <button className="button primary" onClick={() => acoesRt.onComunicar(rt, "inicio")}><Send size={15} /> Comunicar início</button>}
            </li>
            <li className={rt.crqFimEm ? "feito" : encerrada ? "pendente" : "futuro"}>
              <span className="pq-crq-marca">{rt.crqFimEm ? <CheckCircle2 size={18} /> : <Send size={16} />}</span>
              <div>
                <b>Encerramento</b>
                <small>{rt.crqFimEm
                  ? `Comunicado em ${quando(rt.crqFimEm)}${rt.crqFimProtocolo ? ` · protocolo ${rt.crqFimProtocolo}` : ""}`
                  : encerrada ? "Pendente: a RT foi encerrada, comunique a baixa" : vencida ? `A vigência terminou em ${rt.vigencia}: renove em Editar RT ou use Encerrar RT no menu ⋮` : "Quando a RT terminar, use Encerrar RT no menu ⋮"}</small>
              </div>
              {etapa === "comunicar-encerramento" && <button className="button primary" onClick={() => acoesRt.onComunicar(rt, "encerramento")}><Send size={15} /> Comunicar encerramento</button>}
            </li>
          </ol>
        </article>
      </div>
      {!encerrada && <Compliance rts={[rt]} fixa={rt} tenantId={tenantId ?? undefined} showToast={showToast} onSalvo={onConformidadeSalva} />}
    </>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Ficha do serviço: a mesma para qualquer tipo. Etapas quando houver; os dados da RT quando o serviço é RT.

export function FichaServico({ projeto, rt, portal, actions, tenantId, userId, acoesRt, crq, quimico, onConformidadeSalva, onAceitarRt, onRegistrar, showToast }: {
  projeto: Projeto; rt: RT | null; portal: Portal; actions: TechnicalAction[]; tenantId: string | null | undefined; userId: string | null | undefined;
  acoesRt: AcoesRt; crq: { minhas: number; limite: number | null }; quimico: QuimicoDaProposta; onConformidadeSalva: (rtId: RT["id"], progresso: number) => void;
  onAceitarRt: (proposta: Projeto) => void;
  onRegistrar: (clienteId: string, projetoId?: string | null, rtId?: string | number | null) => void; showToast: (m: string) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [travando, setTravando] = useState<Etapa | null>(null);
  const [renomeando, setRenomeando] = useState<Etapa | null>(null);
  const [nova, setNova] = useState("");
  const cliente = portal.clientes.find((c) => c.id === projeto.clienteId);
  const servico = rt ? "Responsabilidade técnica" : portal.servicos.find((x) => x.id === projeto.servicoId)?.nome ?? "Serviço";
  const recorrente = projeto.recorrente;
  const s = rt ? statusDaRt(rt) : statusServico(projeto);
  const pct = progresso(projeto.etapas);
  const etapas = ordenar(projeto.etapas);
  const historico = actions.filter((a) => a.projetoId === projeto.id || (rt && a.rtId === rt.id)).sort((a, b) => (b.dataIso ?? "").localeCompare(a.dataIso ?? ""));
  const ativo = projeto.status === "active";
  const proposta = ehProposta(projeto);
  const aguardando = projeto.status === "proposal";
  // Na proposta, as etapas se montam (é o roteiro proposto), mas ainda não se marcam
  const montaEtapas = ativo || aguardando;
  const tipoEhRt = Boolean(portal.servicos.find((x) => x.id === projeto.servicoId)?.ehRt);
  const valor = rt ? rt.honorarioMensal ?? null : projeto.valor;
  const aceitar = async () => {
    if (tipoEhRt) { onAceitarRt(projeto); return; }
    if (await confirmar({ titulo: "O cliente aceitou a proposta?", texto: `"${projeto.titulo}" vira serviço ativo${cliente?.prospeccao ? " e a empresa passa de prospecção para cliente" : ""}.`, acao: "Cliente aceitou" })) await tentar(() => portal.mudarStatusProjeto(projeto.id, "active"), "Proposta aceita: o serviço está ativo.");
  };

  const tentar = async (fazer: () => Promise<void>, ok?: string) => {
    try { await fazer(); if (ok) showToast(ok); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui salvar."); }
  };
  const marcar = (e: Etapa) => tentar(() => portal.editarEtapa(e, { status: e.status === "done" ? "todo" : "done" }));
  const adicionar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!nova.trim()) return;
    await tentar(() => portal.adicionarEtapa(projeto.id, nova));
    setNova("");
  };
  const abertas = etapas.filter((e) => e.status !== "done").length;

  return (
    <div className="pq-ficha">
      <button type="button" className="pq-voltar" onClick={() => abrirFicha("servicos", null)}><ArrowLeft size={16} /> Serviços</button>
      <article className="panel pq-ficha-topo">
        <div className="pq-ficha-titulo">
          <span className="pq-icone-servico grande"><Briefcase size={24} /></span>
          <div>
            <h2>{projeto.titulo} <span className={`status ${CLASSE_STATUS[s]} pq-mini`}>{ROTULO_STATUS[s]}</span></h2>
            <p><button type="button" className="link-botao" onClick={() => abrirFicha("clientes", projeto.clienteId)}>{nomeCliente(cliente)}</button> · {servico} · {recorrente ? "recorrente" : "não recorrente"}{valor != null ? ` · ${reais(valor)}${recorrente ? "/mês" : ""}` : ""}{projeto.cobranca ? ` (${projeto.cobranca})` : ""}</p>
            {proposta
              ? <p className="pq-nota">{[
                  projeto.propostaEm ? `Proposta de ${new Date(projeto.propostaEm).toLocaleDateString("pt-BR")}` : "Proposta",
                  projeto.validade ? `válida até ${dataBr(projeto.validade)}` : null,
                  `início previsto ${dataBr(projeto.inicio)}`,
                  projeto.prazo ? `${recorrente ? "até" : "prazo"} ${dataBr(projeto.prazo)}` : null,
                  projeto.recusadaEm ? `recusada em ${new Date(projeto.recusadaEm).toLocaleDateString("pt-BR")}` : null,
                ].filter(Boolean).join(" · ")}</p>
              : rt
              ? <p className="pq-nota">{rt.documento} {rt.numeroDocumento ?? ""} · CRQ {rt.regional} · vigência de {rt.inicio} a {rt.vigencia}</p>
              : recorrente
                ? <p className="pq-nota">Desde {dataBr(projeto.inicio)}{projeto.prazo ? ` · até ${dataBr(projeto.prazo)}` : ""}{projeto.concluidoEm ? ` · encerrado em ${new Date(projeto.concluidoEm).toLocaleDateString("pt-BR")}` : ""}{projeto.canceladoEm ? ` · cancelado em ${new Date(projeto.canceladoEm).toLocaleDateString("pt-BR")}` : ""}</p>
                : <p className="pq-nota">Início {dataBr(projeto.inicio)}{projeto.prazo ? ` · prazo ${dataBr(projeto.prazo)}` : ""}{projeto.concluidoEm ? ` · concluído em ${new Date(projeto.concluidoEm).toLocaleDateString("pt-BR")}` : ""}{projeto.canceladoEm ? ` · cancelado em ${new Date(projeto.canceladoEm).toLocaleDateString("pt-BR")}` : ""}</p>}
          </div>
        </div>
        <div className="pq-ficha-acoes">
          {proposta && <button className="button secondary" onClick={() => void baixarProposta(portal, projeto, quimico, showToast)}><FileText size={16} /> Baixar PDF da proposta</button>}
          {aguardando && <button className="button primary" onClick={() => void aceitar()}><ThumbsUp size={16} /> Cliente aceitou</button>}
          {rt && <button className="button secondary" onClick={() => acoesRt.onEditar(rt)}>Editar RT</button>}
          {!rt && ativo && recorrente && <button className="button secondary" onClick={() => void (async () => { if (await confirmar({ titulo: "Encerrar o serviço?", texto: `"${projeto.titulo}" sai do recorrente por mês; dá para reativar depois.`, acao: "Encerrar serviço" })) await tentar(() => portal.mudarStatusProjeto(projeto.id, "done"), "Serviço encerrado."); })()}><CheckCircle2 size={16} /> Encerrar serviço</button>}
          {!rt && ativo && !recorrente && (
            <>
              <button className={`button ${abertas === 0 ? "primary" : "secondary"}`} disabled={abertas > 0} aria-describedby={abertas > 0 ? "pq-falta-concluir" : undefined} onClick={() => void tentar(() => portal.mudarStatusProjeto(projeto.id, "done"), "Serviço concluído.")}><CheckCircle2 size={16} /> Concluir serviço</button>
              {abertas > 0 && <small id="pq-falta-concluir" className="pq-falta">{`Falta${abertas === 1 ? "" : "m"} ${plural(abertas, "etapa", "etapas")} para concluir.`}</small>}
            </>
          )}
          {!proposta && <button className="button secondary" onClick={() => onRegistrar(projeto.clienteId, rt ? null : projeto.id, rt?.id ?? null)}><MessageSquareText size={16} /> Registrar no histórico</button>}
          <MenuAcoes rotulo={projeto.titulo} acoes={proposta
            ? [
                { texto: "Editar proposta", fazer: () => setEditando(true) },
                { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", projeto.clienteId) },
                { texto: "Registrar no histórico", fazer: () => onRegistrar(projeto.clienteId, projeto.id, null) },
                aguardando
                  ? { texto: "Cliente recusou", fazer: () => void (async () => { const r = await pedirMotivoDaRecusa({ titulo: `"${projeto.titulo}"` }); if (r) await tentar(() => portal.mudarStatusProjeto(projeto.id, "declined", r.motivo), "Proposta marcada como recusada."); })() }
                  : { texto: "Reabrir proposta", fazer: () => void tentar(() => portal.mudarStatusProjeto(projeto.id, "proposal"), "Proposta reaberta.") },
                { texto: "Excluir proposta", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: "Excluir a proposta?", texto: "O histórico e os documentos continuam no cliente.", acao: "Excluir proposta", perigo: true })) await tentar(async () => { await portal.excluirProjeto(projeto.id); abrirFicha("servicos", null); }, "Proposta excluída."); })() },
              ]
            : rt
            ? [
                { texto: "Mudar o nome do serviço", fazer: () => setEditando(true) },
                { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", projeto.clienteId) },
                ...acoesDaRt(rt, acoesRt).filter((a) => a.texto !== "Editar RT"),
              ]
            : [
                { texto: "Editar serviço", fazer: () => setEditando(true) },
                { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", projeto.clienteId) },
                ...(etapas.length ? [{ texto: "Salvar etapas como modelo do tipo", fazer: () => void tentar(() => portal.salvarModelo(projeto.servicoId, etapas.map((e) => e.nome)), `Modelo de ${servico} salvo: os próximos serviços deste tipo já começam com estas etapas.`) }] : []),
                ...(ativo
                  ? (recorrente ? [] : [{ texto: "Cancelar serviço", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: "Cancelar o serviço?", texto: "Ele sai da lista de ativos; dá para reabrir depois.", acao: "Cancelar serviço", perigo: true })) await tentar(() => portal.mudarStatusProjeto(projeto.id, "canceled"), "Serviço cancelado."); })() }])
                  : [{ texto: recorrente ? "Reativar serviço" : "Reabrir serviço", fazer: () => void tentar(() => portal.mudarStatusProjeto(projeto.id, "active"), recorrente ? "Serviço reativado." : "Serviço reaberto.") }]),
                { texto: "Excluir serviço", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: "Excluir o serviço?", texto: "As etapas somem; o histórico e os documentos continuam no cliente.", acao: "Excluir serviço", perigo: true })) await tentar(async () => { await portal.excluirProjeto(projeto.id); abrirFicha("servicos", null); }, "Serviço excluído."); })() },
              ]} />
        </div>
        {etapas.length > 0 && (
          <div className="pq-progresso-grande" aria-label={`${pct}% concluído`}>
            <div className="progress"><i style={{ width: `${pct}%` }} /></div>
            <b>{pct}%</b><small>{projeto.etapas.filter((e) => e.status === "done").length} de {plural(projeto.etapas.length, "etapa", "etapas")}</small>
          </div>
        )}
      </article>

      {proposta && (
        <article className="panel pq-pad pq-proposta" aria-label="Proposta comercial">
          <h2 className="pq-h2">Proposta comercial</h2>
          <dl className="pq-proposta-dados">
            <div><dt>O que será entregue</dt><dd>{projeto.escopo?.trim() ? <span className="pq-obs">{projeto.escopo}</span> : <span className="pq-fraco">Não escrito. Use Editar proposta para dizer o que o cliente recebe.</span>}</dd></div>
            <div><dt>Valor</dt><dd>{valor != null ? `${reais(valor)}${recorrente ? " por mês" : " pelo serviço"}` : "A combinar"}{projeto.cobranca ? ` · ${projeto.cobranca}` : ""}</dd></div>
            <div><dt>Condições</dt><dd>{projeto.condicoes?.trim() ? <span className="pq-obs">{projeto.condicoes}</span> : <span className="pq-fraco">Nenhuma escrita.</span>}</dd></div>
            {projeto.status === "declined" && projeto.motivoRecusa && <div><dt>Motivo da recusa</dt><dd><span className="pq-obs">{projeto.motivoRecusa}</span></dd></div>}
          </dl>
          {aguardando && <p className="pq-nota">{tipoEhRt ? "Quando o cliente aceitar, a RT é cadastrada pelo formulário da RT: o limite do CRQ é conferido e o prazo de 24 h para comunicar começa." : "Quando o cliente aceitar, a proposta vira serviço ativo e as etapas passam a ser marcadas."}</p>}
        </article>
      )}

      {rt && <PaineisDaRt rt={rt} acoesRt={acoesRt} crq={crq} tenantId={tenantId} onConformidadeSalva={onConformidadeSalva} showToast={showToast} />}

      <div className="pq-ficha-colunas">
        <article className="panel">
          <header className="panel-header"><div><h2>Etapas</h2><p>{proposta ? "O roteiro que vai na proposta. Depois do aceite, você marca o que foi feito." : etapas.length || !recorrente ? "Marque o que foi feito. Travou? Diga o motivo: ele aparece no painel e a IA usa." : "Opcional: use se este serviço tiver um roteiro (implantação, visitas, entregas)."}</p></div></header>
          <ol className="pq-etapas">
            {etapas.map((e, i) => (
              <li key={e.id} className={`pq-etapa ${e.status}`}>
                <button type="button" className="pq-check" onClick={() => void marcar(e)} disabled={!ativo} aria-label={e.status === "done" ? `Desmarcar ${e.nome}` : `Marcar ${e.nome} como concluída`} aria-pressed={e.status === "done"}>
                  {e.status === "done" ? <CheckCircle2 size={22} /> : e.status === "blocked" ? <Lock size={20} /> : e.status === "doing" ? <CircleDot size={22} /> : <Circle size={22} />}
                </button>
                <div className="pq-etapa-corpo">
                  <b>{e.nome}</b>
                  <small>{ROTULO_ETAPA[e.status]}{e.prazo ? ` · prazo ${dataBr(e.prazo)}` : ""}{e.concluidaEm && e.status === "done" ? ` · em ${new Date(e.concluidaEm).toLocaleDateString("pt-BR")}` : ""}</small>
                  {e.status === "blocked" && <p className="pq-motivo"><Lock size={13} /> {e.motivoTrava}{e.travadaEm ? ` (desde ${new Date(e.travadaEm).toLocaleDateString("pt-BR")})` : ""}</p>}
                </div>
                <label className="pq-prazo-etapa"><span className="sr-only">Prazo de {e.nome}</span><input type="date" value={e.prazo ?? ""} disabled={!montaEtapas} onChange={(ev) => void tentar(() => portal.editarEtapa(e, { prazo: ev.target.value || null }))} /></label>
                {montaEtapas && <MenuAcoes rotulo={e.nome} acoes={[
                  ...(ativo && e.status === "todo" ? [{ texto: "Começar esta etapa", fazer: () => void tentar(() => portal.editarEtapa(e, { status: "doing" })) }] : []),
                  ...(ativo && e.status !== "blocked" && e.status !== "done" ? [{ texto: "Travar (dizer o motivo)", fazer: () => setTravando(e) }] : []),
                  ...(e.status === "blocked" ? [{ texto: "Destravar", fazer: () => void tentar(() => portal.editarEtapa(e, { status: "doing" }), "Etapa destravada.") }] : []),
                  { texto: "Renomear", fazer: () => setRenomeando(e) },
                  ...(i > 0 ? [{ texto: "Mover para cima", fazer: () => void tentar(() => portal.moverEtapa(e, -1)) }] : []),
                  ...(i < etapas.length - 1 ? [{ texto: "Mover para baixo", fazer: () => void tentar(() => portal.moverEtapa(e, 1)) }] : []),
                  { texto: "Remover etapa", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: "Remover a etapa?", texto: `"${e.nome}" some do serviço.`, acao: "Remover etapa", perigo: true })) await tentar(() => portal.removerEtapa(e)); })() },
                ]} />}
              </li>
            ))}
          </ol>
          {etapas.length === 0 && <p className="dash-vazio pq-pad">Sem etapas. {montaEtapas ? "Se quiser acompanhar o andamento, adicione abaixo, na ordem em que o trabalho acontece." : ""}</p>}
          {montaEtapas && (
            <form className="pq-nova-etapa" onSubmit={(ev) => void adicionar(ev)}>
              <label className="sr-only" htmlFor="nova-etapa">Nova etapa</label>
              <input id="nova-etapa" value={nova} onChange={(ev) => setNova(ev.target.value)} placeholder="Nova etapa, ex.: Protocolar na vigilância" maxLength={160} />
              <button className="button secondary" disabled={!nova.trim()}><Plus size={16} /> Adicionar etapa</button>
            </form>
          )}
        </article>
        <div className="pq-coluna-lado">
          <article className="panel">
            <header className="panel-header"><div><h2>Histórico do serviço</h2></div></header>
            {historico.length === 0 ? <p className="dash-vazio pq-pad">Nada registrado. Use "Registrar no histórico".</p> : (
              <ul className="pq-historico">{historico.map((a) => <li key={a.id}><span className="pq-h-data">{a.dataIso ? new Date(a.dataIso).toLocaleDateString("pt-BR") : a.date}</span><span><b>{a.corrigeId ? `Correção · ${a.category}` : a.category}</b><p>{a.description}</p></span></li>)}</ul>
            )}
          </article>
          <article className="panel pq-pad">
            <h2 className="pq-h2">Documentos do serviço</h2>
            <DocumentosCliente tenantId={tenantId} userId={userId} clienteId={projeto.clienteId} projetoId={projeto.id} showToast={showToast} />
          </article>
          {projeto.observacoes && <article className="panel pq-pad"><b>Observações</b><p className="pq-obs">{projeto.observacoes}</p></article>}
        </div>
      </div>

      {editando && <ServicoModal portal={portal} projeto={projeto} soNome={Boolean(rt)} onClose={() => setEditando(false)} onSalvo={() => { setEditando(false); showToast(proposta ? "Proposta atualizada." : "Serviço atualizado."); }} />}
      {travando && <TravarModal etapa={travando} onClose={() => setTravando(null)} onTravar={async (motivo) => { await portal.editarEtapa(travando, { status: "blocked", motivoTrava: motivo }); setTravando(null); showToast("Etapa travada: o motivo aparece no painel."); }} />}
      {renomeando && <RenomearModal etapa={renomeando} onClose={() => setRenomeando(null)} onSalvar={async (nome) => { await portal.editarEtapa(renomeando, { nome }); setRenomeando(null); }} />}
    </div>
  );
}

function TravarModal({ etapa, onClose, onTravar }: { etapa: Etapa; onClose: () => void; onTravar: (motivo: string) => Promise<void> }) {
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!motivo.trim()) return;
    try { await onTravar(motivo.trim()); } catch (x) { setErro(x instanceof Error ? x.message : "Não consegui salvar."); }
  };
  return (
    <Modal title="Travar etapa" subtitle={etapa.nome} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Por que travou?"><textarea autoFocus rows={3} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: Aguardando o cliente enviar o alvará atualizado" required maxLength={500} /></Field>
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={!motivo.trim()}><Lock size={15} /> Travar etapa</button></footer>
      </form>
    </Modal>
  );
}

function RenomearModal({ etapa, onClose, onSalvar }: { etapa: Etapa; onClose: () => void; onSalvar: (nome: string) => Promise<void> }) {
  const [nome, setNome] = useState(etapa.nome);
  return (
    <Modal title="Renomear etapa" subtitle="O nome aparece na ficha, no painel e para a IA." onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (nome.trim()) void onSalvar(nome.trim()); }}>
        <Field label="Nome da etapa"><input autoFocus value={nome} onChange={(e) => setNome(e.target.value)} maxLength={160} required /></Field>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary">Salvar</button></footer>
      </form>
    </Modal>
  );
}

/**
 * Novo serviço (sem `projeto`) ou edição. Escolhido o tipo, o recorrente vem marcado como o tipo manda e o químico
 * pode mudar. Responsabilidade técnica leva ao formulário da RT (onEscolherRt). As etapas são opcionais: vêm do modelo
 * do escritório ou da plataforma, quando houver, e o químico edita.
 */
export function ServicoModal({ portal, projeto, clienteInicial, propostaInicial = false, tipoInicial, soNome = false, onEscolherRt, onClose, onSalvo }: {
  portal: Portal;
  projeto?: Projeto;
  clienteInicial?: string | null;
  /** Abre já como proposta comercial (o cliente ainda vai aceitar) */
  propostaInicial?: boolean;
  /** Tipo já escolhido (sugestão do segmento na ficha da empresa) */
  tipoInicial?: string;
  /** Serviço de RT: só o nome muda aqui; o resto vem da RT */
  soNome?: boolean;
  /** RT: segue para o formulário da RT; sem cliente (null) a empresa se cadastra lá, pelo CNPJ */
  onEscolherRt?: (clienteId: string | null) => void;
  onClose: () => void;
  onSalvo: (p?: Projeto) => void;
}) {
  const ativos = portal.clientes.filter((c) => c.ativo || c.id === projeto?.clienteId || c.id === clienteInicial);
  const editandoProposta = Boolean(projeto && ehProposta(projeto));
  const [proposta, setProposta] = useState(projeto ? editandoProposta : propostaInicial);
  // A RT entra como proposta (na criação ou na edição da proposta) ou segue para o formulário da RT
  const tipos = portal.servicos.filter((s) => (s.ativo || s.id === projeto?.servicoId) && (!s.ehRt || s.id === projeto?.servicoId || (!projeto && onEscolherRt)));
  const modeloInicial = (sid: string) => portal.modelos.find((m) => m.servicoId === sid && !m.daPlataforma) ?? portal.modelos.find((m) => m.servicoId === sid && m.daPlataforma);
  const tipoDoInicio = !projeto && tipoInicial ? portal.servicos.find((s) => s.id === tipoInicial) : undefined;
  const clienteDoInicio = portal.clientes.find((c) => c.id === (projeto?.clienteId ?? clienteInicial));
  const [clienteId, setClienteId] = useState(projeto?.clienteId ?? clienteInicial ?? "");
  const [servicoId, setServicoId] = useState(projeto?.servicoId ?? tipoDoInicio?.id ?? "");
  const [recorrente, setRecorrente] = useState(projeto?.recorrente ?? tipoDoInicio?.recorrente ?? false);
  const [titulo, setTitulo] = useState(projeto?.titulo ?? (tipoDoInicio ? `${tipoDoInicio.nome}${clienteDoInicio ? `: ${nomeCliente(clienteDoInicio)}` : ""}` : ""));
  const [tituloMexido, setTituloMexido] = useState(Boolean(projeto));
  const [escopo, setEscopo] = useState(projeto?.escopo ?? "");
  const [condicoes, setCondicoes] = useState(projeto?.condicoes ?? "");
  const [validade, setValidade] = useState(projeto?.validade ?? "");
  const [valor, setValor] = useState(centavosEmTexto(projeto?.valor ?? null));
  const [cobranca, setCobranca] = useState(projeto?.cobranca ?? "");
  const [inicio, setInicio] = useState(projeto?.inicio ?? hojeIso());
  const [prazo, setPrazo] = useState(projeto?.prazo ?? "");
  const [obs, setObs] = useState(projeto?.observacoes ?? "");
  const [etapasTexto, setEtapasTexto] = useState(() => (tipoDoInicio ? modeloInicial(tipoDoInicio.id)?.etapas.join("\n") ?? "" : ""));
  const [salvarModelo, setSalvarModelo] = useState(false);
  const [novoTipo, setNovoTipo] = useState<{ nome: string; recorrente: boolean } | null>(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const leituraValor = lerReais(valor, { obrigatorio: false, permitirZero: true });
  const tipoEscolhido = portal.servicos.find((s) => s.id === servicoId);
  const tipoRt = Boolean(tipoEscolhido?.ehRt);
  // RT contratada vai para o formulário da RT; a proposta de RT fica aqui
  const ehRt = tipoRt && !projeto && !proposta;

  const modeloDe = modeloInicial;
  const nomeTipo = (sid: string) => portal.servicos.find((s) => s.id === sid)?.nome ?? "";
  const sugerirTitulo = (sid: string, cid: string) => {
    if (tituloMexido) return;
    const c = portal.clientes.find((x) => x.id === cid);
    setTitulo(sid ? `${nomeTipo(sid)}${c ? `: ${nomeCliente(c)}` : ""}` : "");
  };
  const escolherTipo = (sid: string) => {
    if (sid === "__novo") { setNovoTipo({ nome: "", recorrente: false }); return; }
    setServicoId(sid);
    sugerirTitulo(sid, clienteId);
    if (!projeto) {
      const t = portal.servicos.find((s) => s.id === sid);
      setRecorrente(Boolean(t?.recorrente));
      const m = modeloDe(sid);
      setEtapasTexto(m ? m.etapas.join("\n") : "");
      setSalvarModelo(false);
    }
  };
  const criarTipo = async () => {
    try {
      const s = await portal.criarServico(novoTipo?.nome ?? "", novoTipo?.recorrente ?? false);
      setNovoTipo(null);
      escolherTipo(s.id);
      setRecorrente(s.recorrente);
    } catch (e) { setErro(e instanceof Error ? e.message : "Não consegui criar o tipo de serviço."); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    if (ehRt) { onEscolherRt?.(clienteId || null); return; }
    if (!clienteId) { setErro("Escolha o cliente."); return; }
    if (!servicoId) { setErro("Escolha o serviço."); return; }
    if (titulo.trim().length < 2) { setErro("Escreva o nome do serviço."); return; }
    if (!leituraValor.ok) { setErro(leituraValor.erro); return; }
    if (prazo && prazo < inicio) { setErro(recorrente ? "O fim não pode ser antes do início." : "O prazo não pode ser antes do início."); return; }
    const dados: ProjetoPayload = {
      clienteId, servicoId, recorrente: tipoRt ? true : recorrente, titulo, valor: valor.trim() ? Math.round(leituraValor.valor * 100) : null, cobranca: cobranca || null,
      inicio, prazo: prazo || null, observacoes: obs || null, escopo: escopo || null, condicoes: condicoes || null, validade: proposta ? validade || null : projeto?.validade ?? null,
    };
    setSalvando(true);
    try {
      if (projeto) {
        await portal.editarProjeto(projeto.id, soNome ? { ...dados, clienteId: projeto.clienteId, servicoId: projeto.servicoId, recorrente: projeto.recorrente, valor: projeto.valor, inicio: projeto.inicio, prazo: projeto.prazo } : dados);
        onSalvo();
      } else {
        const etapas = etapasDoTexto(etapasTexto);
        const p = await portal.criarProjeto({ ...dados, proposta, etapas, salvarModelo: salvarModelo && etapas.length > 0 });
        onSalvo(p);
      }
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não consegui salvar o serviço.");
    } finally {
      setSalvando(false);
    }
  };

  const modelo = servicoId ? modeloDe(servicoId) : undefined;
  const ordenados = [...tipos].sort((a, b) => Number(b.ehRt) - Number(a.ehRt) || a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR"));
  if (soNome) {
    return (
      <Modal title="Nome do serviço" subtitle="Os demais dados vêm da RT: mude em Editar RT." onClose={onClose}>
        <form onSubmit={submit}>
          <Field label="Nome do serviço"><input autoFocus value={titulo} onChange={(e) => { setTitulo(e.target.value); setTituloMexido(true); }} maxLength={160} required /></Field>
          <Field label="Observações"><textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="O que vale lembrar sobre este serviço. A IA também lê." /></Field>
          {erro && <p className="campo-erro" role="alert">{erro}</p>}
          <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</button></footer>
        </form>
      </Modal>
    );
  }
  return (
    <Modal
      title={projeto ? (editandoProposta ? "Editar proposta" : "Editar serviço") : proposta ? "Nova proposta" : "Novo serviço"}
      subtitle={projeto ? "As etapas mudam na própria ficha." : proposta ? "O que você vai entregar, por quanto e em que condições. Quando o cliente aceitar, a proposta vira serviço ativo." : "Escolha o cliente e o serviço. Recorrente cobra todo mês; não recorrente tem um valor pelo serviço inteiro."}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        {!projeto && (
          <fieldset className="pq-escolha" aria-label="O cliente já contratou?">
            <label className={proposta ? "" : "ativo"}><input type="radio" name="situacao-novo" checked={!proposta} onChange={() => setProposta(false)} /><span><b>Contratado</b>O cliente já fechou: o serviço começa ativo.</span></label>
            <label className={proposta ? "ativo" : ""}><input type="radio" name="situacao-novo" checked={proposta} onChange={() => setProposta(true)} /><span><b>Proposta</b>Ainda vai mandar ao cliente: escopo, valor, condições e PDF.</span></label>
          </fieldset>
        )}
        <div className="form-grid">
          <Field label="Cliente">
            <select value={clienteId} onChange={(e) => { setClienteId(e.target.value); sugerirTitulo(servicoId, e.target.value); }} required={!ehRt} autoFocus={!clienteInicial && !projeto}>
              <option value="">{ehRt ? "Empresa nova (cadastrar pelo CNPJ)" : "Escolha o cliente"}</option>
              {ativos.sort((a, b) => nomeCliente(a).localeCompare(nomeCliente(b), "pt-BR")).map((c: Cliente) => <option key={c.id} value={c.id}>{nomeCliente(c)}{c.prospeccao ? " (prospecção)" : ""}</option>)}
            </select>
          </Field>
          {novoTipo === null ? (
            <Field label="Serviço">
              <select value={servicoId} onChange={(e) => escolherTipo(e.target.value)} required>
                <option value="">Escolha o serviço</option>
                {ordenados.map((s) => <option key={s.id} value={s.id}>{s.ehRt ? "Responsabilidade técnica (RT)" : s.nome}{s.daPlataforma ? "" : " (seu)"}</option>)}
                <option value="__novo">+ Outro serviço (adicionar ao seu catálogo)</option>
              </select>
            </Field>
          ) : (
            <Field label="Nome do novo serviço">
              <span className="pq-linha-campo"><input autoFocus value={novoTipo.nome} onChange={(e) => setNovoTipo({ ...novoTipo, nome: e.target.value })} placeholder="Ex.: Laudo de potabilidade" maxLength={80} /><button type="button" className="button secondary" onClick={() => void criarTipo()}>Adicionar</button><button type="button" className="button ghost" onClick={() => setNovoTipo(null)}>Voltar</button></span>
              <label className="caixa-marcar compacta"><input type="checkbox" checked={novoTipo.recorrente} onChange={(e) => setNovoTipo({ ...novoTipo, recorrente: e.target.checked })} /><span>Normalmente é recorrente (cobra todo mês)</span></label>
            </Field>
          )}
        </div>
        {ativos.length === 0 && !ehRt && <p className="pq-nota">Cadastre o cliente antes, na tela <b>Clientes</b>.</p>}
        {ehRt ? (
          <p className="pq-nota">A responsabilidade técnica tem regras do CRQ (documento, vigência, comunicação e o limite de empresas). Continue no formulário da RT. Se a empresa ainda não é cliente, deixe "Empresa nova": o formulário cadastra pelo CNPJ.</p>
        ) : (
          <>
            <Field label="Nome do serviço"><input value={titulo} onChange={(e) => { setTitulo(e.target.value); setTituloMexido(true); }} placeholder="Ex.: AFE Anvisa: Transportadora Rota Sul" maxLength={160} required /></Field>
            {tipoRt ? (
              <p className="pq-nota">Proposta de responsabilidade técnica: recorrente, com honorário por mês. Ela não conta no limite do CRQ; quando o cliente aceitar, você cadastra a RT e aí o limite e o prazo de 24 h passam a valer.</p>
            ) : (
              <label className="caixa-marcar">
                <input type="checkbox" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} />
                <span><b>Recorrente</b>{recorrente ? "Cobra todo mês e fica ativo até você encerrar." : "Desmarcado: um valor pelo serviço inteiro, que termina quando é concluído."}</span>
              </label>
            )}
            <Field label={proposta ? "O que será entregue" : "O que será entregue (opcional)"}><textarea rows={3} value={escopo} onChange={(e) => setEscopo(e.target.value)} maxLength={4000} required={proposta} placeholder={"Ex.:\nLevantamento dos documentos da empresa\nElaboração do manual de boas práticas\nProtocolo do pedido na vigilância sanitária"} /></Field>
            <div className="form-grid">
              <Field label={recorrente ? "Valor por mês (opcional)" : "Valor do serviço (opcional)"}><input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder={recorrente ? "Ex.: 1.200,00" : "Ex.: 4.800,00"} aria-invalid={!leituraValor.ok} /></Field>
              <Field label="Como vai cobrar (opcional)"><input value={cobranca} onChange={(e) => setCobranca(e.target.value)} placeholder={recorrente ? "Ex.: todo dia 10, por boleto" : "Ex.: 50% na entrada, 50% na entrega"} maxLength={200} /></Field>
              <Field label="Início"><input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} required /></Field>
              <Field label={recorrente ? "Fim do contrato (opcional)" : "Prazo de entrega (opcional)"}><input type="date" value={prazo} min={inicio || undefined} onChange={(e) => setPrazo(e.target.value)} /></Field>
              {proposta && <Field label="Proposta válida até (opcional)"><input type="date" value={validade} onChange={(e) => setValidade(e.target.value)} /></Field>}
            </div>
            <Field label="Condições (opcional)"><textarea rows={2} value={condicoes} onChange={(e) => setCondicoes(e.target.value)} maxLength={2000} placeholder="Ex.: visitas mensais incluídas; deslocamento fora da cidade cobrado à parte; taxas dos órgãos por conta do cliente" /></Field>
            {!projeto && (
              <>
                <Field label="Etapas (opcional), uma por linha, na ordem">
                  <textarea rows={5} value={etapasTexto} onChange={(e) => setEtapasTexto(e.target.value)} placeholder={"Ex.:\nLevantar documentos da empresa\nElaborar o manual\nProtocolar o pedido\nAcompanhar a inspeção"} />
                </Field>
                <p className="pq-nota">{modelo ? (modelo.daPlataforma ? `Etapas sugeridas para ${nomeTipo(servicoId)}. Confira e mude o que for diferente no seu caso.` : `Etapas do seu modelo de ${nomeTipo(servicoId)}. Mude o que precisar.`) : "Sem etapas, o serviço fica só com valor, datas e histórico."} Dá para mudar as etapas depois, na ficha.</p>
                {servicoId && etapasDoTexto(etapasTexto).length > 0 && (!modelo || modelo.daPlataforma || modelo.etapas.join("\n") !== etapasDoTexto(etapasTexto).join("\n")) && (
                  <label className="caixa-marcar">
                    <input type="checkbox" checked={salvarModelo} onChange={(e) => setSalvarModelo(e.target.checked)} />
                    <span><b>Guardar estas etapas como modelo de {nomeTipo(servicoId)}</b>O próximo serviço deste tipo já começa com elas.</span>
                  </label>
                )}
              </>
            )}
            <Field label="Observações"><textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="O que vale lembrar sobre este serviço. A IA também lê." /></Field>
          </>
        )}
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}>{salvando ? "Salvando..." : projeto ? "Salvar alterações" : ehRt ? "Continuar no formulário da RT" : proposta ? "Criar proposta" : "Criar serviço"}</button></footer>
      </form>
    </Modal>
  );
}


