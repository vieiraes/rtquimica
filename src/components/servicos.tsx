// Serviços: tudo o que o químico vende aos clientes (RT, consultoria, licença, AFE, parecer, FDS...). Todo serviço é
// recorrente (valor todo mês, fica ativo até ser encerrado) ou não (valor do serviço inteiro, conclui); as etapas são
// opcionais em qualquer um e quem monta é o químico. A RT é um tipo de serviço como os outros, com regras a mais (CRQ,
// vigência, conformidade) que ficam na ficha dela: os dados vêm de `rts` e ela se cadastra pelo formulário da RT.
// Lista única (filtro por tipo) em /servicos; a ficha abre em /servicos?id=.
import { ArrowLeft, Briefcase, CheckCircle2, Circle, CircleDot, Lock, MessageSquareText, Plus, Search, Send, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { abrirFicha, termoDaUrl, useIdDaUrl } from "../lib/rotas";
import { diasEntre, etapaAtual, etapaTravada, etapasDoTexto, hojeIso, idsDeRt, nomeCliente, ordenar, podeConcluir, progresso, ROTULO_ETAPA, ROTULO_RECORRENTE, ROTULO_SITUACAO, rtEmVigor, situacao } from "../lib/portal";
import { diasSemComunicar, etapaCrq } from "../lib/comunicacao-crq";
import type { Portal } from "../lib/portal-dados";
import { lerReais } from "../lib/valor";
import { Empty, Field, MenuAcoes, Modal } from "./primitives";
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
type Grupo = "travado" | "atrasado" | "ativo" | "fim" | "cancelado";

function grupoDa(l: Linha, hoje: string): Grupo {
  if (l.tipo === "rt") return l.rt.status === "Cancelada" ? "fim" : "ativo";
  const p = l.projeto;
  if (p.status === "canceled") return "cancelado";
  if (p.status === "done") return "fim";
  if (etapaTravada(p)) return "travado";
  if (!p.recorrente && p.prazo && p.prazo < hoje) return "atrasado";
  return "ativo";
}
const PESO: Record<Grupo, number> = { travado: 0, atrasado: 1, ativo: 2, fim: 3, cancelado: 4 };

/** Todas as linhas: os serviços (menos o da RT, que vem pela RT) e as RTs. */
function linhasDeServico(portal: Portal, rts: RT[], clienteId?: string): Linha[] {
  const tiposRt = idsDeRt(portal.servicos);
  const servicos: Linha[] = portal.projetos
    .filter((p) => !tiposRt.has(p.servicoId) && (!clienteId || p.clienteId === clienteId))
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

function SituacaoDa({ l, hoje }: { l: Linha; hoje: string }) {
  if (l.tipo === "rt") return <span className={`status ${l.rt.status.toLowerCase()}`}>{l.rt.status}</span>;
  const p = l.projeto;
  if (p.recorrente) return <span className={`status pq-sit-${p.status === "active" ? (etapaTravada(p) ? "travado" : "andamento") : p.status === "done" ? "concluido" : "cancelado"}`}>{p.status === "active" && etapaTravada(p) ? "Travado" : ROTULO_RECORRENTE[p.status]}</span>;
  const s = situacao(p, hoje);
  return <span className={`status pq-sit-${s}`}>{ROTULO_SITUACAO[s]}</span>;
}

function OndeEsta({ l }: { l: Linha }) {
  if (l.tipo === "rt") return <><b>{l.rt.documento} {l.rt.numeroDocumento ?? ""}</b><CrqChip rt={l.rt} /></>;
  const p = l.projeto;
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
  if (valor == null) return <small className="pq-fraco">Não informado</small>;
  return <b>{reais(valor)}{mensal && <small>/mês</small>}</b>;
}

function Prazo({ l, hoje }: { l: Linha; hoje: string }) {
  const ativo = l.tipo === "rt" ? rtEmVigor(l.rt) : l.projeto.status === "active";
  const fim = l.tipo === "rt" ? l.rt.vigenciaIso ?? null : l.projeto.prazo;
  const rotulo = l.tipo === "rt" ? "vigência" : l.projeto.recorrente ? "até" : "prazo";
  if (!fim) return <small className="pq-fraco">{l.tipo === "servico" && l.projeto.recorrente ? "Sem data de fim" : "Sem prazo"}</small>;
  const dias = diasEntre(hoje, fim);
  const fala = l.tipo === "servico" && !l.projeto.recorrente
    ? (dias < 0 ? `atrasado ${plural(-dias, "dia", "dias")}` : dias === 0 ? "hoje" : `faltam ${plural(dias, "dia", "dias")}`)
    : (dias < 0 ? `terminou há ${plural(-dias, "dia", "dias")}` : dias === 0 ? "termina hoje" : `termina em ${plural(dias, "dia", "dias")}`);
  return <><b><small>{rotulo} </small>{dataBr(fim)}</b>{ativo && <small className={dias < 0 ? "pq-vermelho" : ""}>{fala}</small>}</>;
}

type Filtro = "ativos" | "travados" | "fim" | "cancelados" | "todos";
type Recorrencia = "" | "sim" | "nao";

export function Servicos({ portal, rts, actions, tenantId, userId, acoesRt, tipoInicial = "", crq, onConformidadeSalva, onNavigate, onNovoServico, onRegistrar, showToast }: {
  portal: Portal;
  /** Filtro de tipo já escolhido (os endereços antigos da RT abrem a lista filtrada) */
  tipoInicial?: string;
  /** Regra do CRQ de quem está logado: empresas com RT em vigor e quantas o CRQ permite (null = sem limite) */
  crq: { minhas: number; limite: number | null };
  onConformidadeSalva: (rtId: RT["id"], progresso: number) => void;
  rts: RT[];
  actions: TechnicalAction[];
  tenantId: string | null | undefined;
  userId: string | null | undefined;
  acoesRt: AcoesRt;
  onNavigate: (p: Page) => void;
  onNovoServico: (clienteId?: string | null) => void;
  onRegistrar: (clienteId: string, projetoId?: string | null, rtId?: string | number | null) => void;
  showToast: (m: string) => void;
}) {
  const id = useIdDaUrl();
  const [verIa, setVerIa] = useState(false);
  const aberto = id ? portal.projetos.find((p) => p.id === id) : undefined;
  if (id && aberto) {
    const rt = rts.find((r) => r.servicoId === aberto.id) ?? null;
    return <FichaServico projeto={aberto} rt={rt} portal={portal} actions={actions} tenantId={tenantId} userId={userId} acoesRt={acoesRt} crq={crq} onConformidadeSalva={onConformidadeSalva} onRegistrar={onRegistrar} showToast={showToast} />;
  }
  if (id && !portal.carregando) {
    return <article className="panel"><Empty title="Serviço não encontrado" text="Ele pode ter sido excluído." /><p className="pq-centro"><button className="button secondary" onClick={() => abrirFicha("servicos", null)}><ArrowLeft size={16} /> Voltar para Serviços</button></p></article>;
  }
  return (
    <>
      <ListaServicos portal={portal} rts={rts} acoesRt={acoesRt} tipoInicial={tipoInicial} onNavigate={onNavigate} onNovo={() => onNovoServico(null)} onVerIa={() => setVerIa((v) => !v)} verIa={verIa} showToast={showToast} />
      {verIa && <article className="panel pq-pad pq-ia-carteira"><ConversaIa clienteId={null} nome="carteira" showToast={showToast} /></article>}
    </>
  );
}

function ListaServicos({ portal, rts, acoesRt, tipoInicial, onNavigate, onNovo, onVerIa, verIa, showToast }: {
  portal: Portal; rts: RT[]; acoesRt: AcoesRt; tipoInicial: string; onNavigate: (p: Page) => void; onNovo: () => void; onVerIa: () => void; verIa: boolean; showToast: (m: string) => void;
}) {
  const [busca, setBusca] = useState(termoDaUrl);
  const [filtro, setFiltro] = useState<Filtro>("ativos");
  const [tipoId, setTipoId] = useState(tipoInicial);
  const [recorrencia, setRecorrencia] = useState<Recorrencia>("");
  const hoje = hojeIso();
  const tiposRt = idsDeRt(portal.servicos);
  const todas = linhasDeServico(portal, rts).map((l) => ({ l, g: grupoDa(l, hoje) }));
  const passa = (g: Grupo, f: Filtro) => f === "todos" || (f === "ativos" ? g === "travado" || g === "atrasado" || g === "ativo" : f === "travados" ? g === "travado" : f === "fim" ? g === "fim" : g === "cancelado");
  const termo = busca.trim().toLowerCase();
  const tipoDa = (l: Linha) => (l.tipo === "rt" ? [...tiposRt][0] ?? "rt" : l.projeto.servicoId);
  const recorrente = (l: Linha) => l.tipo === "rt" || l.projeto.recorrente;
  const nomeTipo = (l: Linha) => (l.tipo === "rt" ? "Responsabilidade técnica" : portal.servicos.find((s) => s.id === l.projeto.servicoId)?.nome ?? "Serviço");
  const lista = todas
    .filter(({ g }) => passa(g, filtro))
    .filter(({ l }) => !tipoId || tipoDa(l) === tipoId || (tipoId === "rt" && l.tipo === "rt"))
    .filter(({ l }) => !recorrencia || recorrente(l) === (recorrencia === "sim"))
    .filter(({ l }) => !termo || [tituloDa(l), nomeDoCliente(portal, l), nomeTipo(l), l.tipo === "rt" ? `${l.rt.empresa} ${l.rt.numero}` : ""].some((t) => t.toLowerCase().includes(termo)))
    .sort((a, b) => PESO[a.g] - PESO[b.g] || nomeDoCliente(portal, a.l).localeCompare(nomeDoCliente(portal, b.l), "pt-BR") || tituloDa(a.l).localeCompare(tituloDa(b.l), "pt-BR"));
  const conta = (f: Filtro) => todas.filter(({ g }) => passa(g, f)).length;
  const tiposUsados = portal.servicos.filter((s) => s.ehRt ? rts.length > 0 : s.ativo || portal.projetos.some((p) => p.servicoId === s.id));

  const mudar = async (p: Projeto, status: Projeto["status"], ok: string) => {
    try { await portal.mudarStatusProjeto(p.id, status); showToast(ok); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar o serviço."); }
  };
  const acoesDoServico = (p: Projeto) => [
    { texto: "Abrir serviço", fazer: () => abrirFicha("servicos", p.id) },
    { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", p.clienteId) },
    ...(p.status === "active"
      ? p.recorrente
        ? [{ texto: "Encerrar serviço", fazer: () => window.confirm(`Encerrar "${p.titulo}"? Ele sai do recorrente por mês; dá para reativar.`) && void mudar(p, "done", "Serviço encerrado.") }]
        : [
            ...(podeConcluir(p) ? [{ texto: "Concluir serviço", fazer: () => void mudar(p, "done", "Serviço concluído.") }] : []),
            { texto: "Cancelar serviço", perigo: true, fazer: () => window.confirm(`Cancelar "${p.titulo}"? Ele sai da lista de ativos; dá para reabrir.`) && void mudar(p, "canceled", "Serviço cancelado.") },
          ]
      : [{ texto: p.recorrente ? "Reativar serviço" : "Reabrir serviço", fazer: () => void mudar(p, "active", p.recorrente ? "Serviço reativado." : "Serviço reaberto.") }]),
  ];

  return (
    <article className="panel table-panel">
      <div className="toolbar">
        <div className="search-field"><Search size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por serviço, cliente ou número da RT..." aria-label="Buscar serviço" /></div>
        <div className="filter-tabs">
          {([["ativos", "Ativos"], ["travados", "Travados"], ["fim", "Concluídos e encerrados"], ["cancelados", "Cancelados"], ["todos", "Todos"]] as Array<[Filtro, string]>).map(([f, r]) => <button key={f} className={filtro === f ? "active" : ""} onClick={() => setFiltro(f)}>{r} <small>{conta(f)}</small></button>)}
        </div>
        <select className="pq-filtro-servico" value={tipoId} onChange={(e) => setTipoId(e.target.value)} aria-label="Filtrar por tipo de serviço">
          <option value="">Todos os tipos</option>
          {tiposUsados.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
        </select>
        <select className="pq-filtro-servico" value={recorrencia} onChange={(e) => setRecorrencia(e.target.value as Recorrencia)} aria-label="Filtrar por recorrência">
          <option value="">Recorrentes e não recorrentes</option>
          <option value="sim">Só recorrentes</option>
          <option value="nao">Só não recorrentes</option>
        </select>
        <button className="button secondary" onClick={onVerIa} aria-expanded={verIa}><Sparkles size={16} /> Perguntar à IA</button>
        <button className="button primary so-celular" onClick={onNovo}><Plus size={17} /> Novo serviço</button>
      </div>
      <div className="pq-tabela pq-tabela-servicos" role="table" aria-label="Serviços">
        <div className="pq-cabeca" role="row"><span role="columnheader">Serviço</span><span role="columnheader">Onde está</span><span role="columnheader">Valor</span><span role="columnheader">Prazo</span><span role="columnheader">Situação</span><span /></div>
        {lista.map(({ l }) => (
          <div className="pq-linha" role="row" key={l.chave}>
            <button type="button" className="pq-nome" onClick={() => abrirLinha(l, onNavigate)}>
              <span className="pq-icone-servico"><Briefcase size={18} /></span>
              <span><b>{tituloDa(l)}</b><small>{nomeDoCliente(portal, l)} · {nomeTipo(l)}{recorrente(l) ? " · recorrente" : ""}</small></span>
            </button>
            <span role="cell" data-rotulo="Onde está" className="pq-onde"><OndeEsta l={l} /></span>
            <span role="cell" data-rotulo="Valor"><Valor l={l} /></span>
            <span role="cell" data-rotulo="Prazo"><Prazo l={l} hoje={hoje} /></span>
            <span role="cell" data-rotulo="Situação"><SituacaoDa l={l} hoje={hoje} /></span>
            <MenuAcoes rotulo={`${nomeDoCliente(portal, l)} · ${tituloDa(l)}`} acoes={l.tipo === "rt"
              ? [
                  ...(l.rt.servicoId ? [{ texto: "Abrir serviço", fazer: () => abrirFicha("servicos", l.rt.servicoId!) }] : []),
                  ...(l.clienteId ? [{ texto: "Abrir cliente", fazer: () => abrirFicha("clientes", l.clienteId!) }] : []),
                  ...acoesDaRt(l.rt, acoesRt),
                ]
              : acoesDoServico(l.projeto)} />
          </div>
        ))}
      </div>
      {lista.length === 0 && <Empty title={portal.carregando ? "Carregando serviços..." : "Nenhum serviço aqui"} text={todas.length ? "Ajuste a busca ou o filtro." : "Crie o primeiro em \"Novo serviço\": RT, consultoria, licença sanitária, AFE, parecer..."} />}
    </article>
  );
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
              <SituacaoDa l={l} hoje={hoje} />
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
                  : encerrada ? "Pendente: a RT foi encerrada, comunique a baixa" : "Quando a RT terminar, use Encerrar RT no menu ⋮"}</small>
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

export function FichaServico({ projeto, rt, portal, actions, tenantId, userId, acoesRt, crq, onConformidadeSalva, onRegistrar, showToast }: {
  projeto: Projeto; rt: RT | null; portal: Portal; actions: TechnicalAction[]; tenantId: string | null | undefined; userId: string | null | undefined;
  acoesRt: AcoesRt; crq: { minhas: number; limite: number | null }; onConformidadeSalva: (rtId: RT["id"], progresso: number) => void;
  onRegistrar: (clienteId: string, projetoId?: string | null, rtId?: string | number | null) => void; showToast: (m: string) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [travando, setTravando] = useState<Etapa | null>(null);
  const [renomeando, setRenomeando] = useState<Etapa | null>(null);
  const [nova, setNova] = useState("");
  const cliente = portal.clientes.find((c) => c.id === projeto.clienteId);
  const servico = rt ? "Responsabilidade técnica" : portal.servicos.find((x) => x.id === projeto.servicoId)?.nome ?? "Serviço";
  const recorrente = projeto.recorrente;
  const s = situacao(projeto);
  const pct = progresso(projeto.etapas);
  const etapas = ordenar(projeto.etapas);
  const historico = actions.filter((a) => a.projetoId === projeto.id || (rt && a.rtId === rt.id)).sort((a, b) => (b.dataIso ?? "").localeCompare(a.dataIso ?? ""));
  const ativo = projeto.status === "active";
  const valor = rt ? rt.honorarioMensal ?? null : projeto.valor;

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
            <h2>{projeto.titulo} {rt
              ? <span className={`status ${rt.status.toLowerCase()} pq-mini`}>{rt.status}</span>
              : recorrente
                ? <span className={`status pq-sit-${ativo ? "andamento" : projeto.status === "done" ? "concluido" : "cancelado"} pq-mini`}>{ROTULO_RECORRENTE[projeto.status]}</span>
                : <span className={`status pq-sit-${s} pq-mini`}>{ROTULO_SITUACAO[s]}</span>}</h2>
            <p><button type="button" className="link-botao" onClick={() => abrirFicha("clientes", projeto.clienteId)}>{nomeCliente(cliente)}</button> · {servico} · {recorrente ? "recorrente" : "não recorrente"}{valor != null ? ` · ${reais(valor)}${recorrente ? "/mês" : ""}` : ""}{projeto.cobranca ? ` (${projeto.cobranca})` : ""}</p>
            {rt
              ? <p className="pq-nota">{rt.documento} {rt.numeroDocumento ?? ""} · CRQ {rt.regional} · vigência de {rt.inicio} a {rt.vigencia}</p>
              : recorrente
                ? <p className="pq-nota">Desde {dataBr(projeto.inicio)}{projeto.prazo ? ` · até ${dataBr(projeto.prazo)}` : ""}{projeto.concluidoEm ? ` · encerrado em ${new Date(projeto.concluidoEm).toLocaleDateString("pt-BR")}` : ""}{projeto.canceladoEm ? ` · cancelado em ${new Date(projeto.canceladoEm).toLocaleDateString("pt-BR")}` : ""}</p>
                : <p className="pq-nota">Início {dataBr(projeto.inicio)}{projeto.prazo ? ` · prazo ${dataBr(projeto.prazo)}` : ""}{projeto.concluidoEm ? ` · concluído em ${new Date(projeto.concluidoEm).toLocaleDateString("pt-BR")}` : ""}{projeto.canceladoEm ? ` · cancelado em ${new Date(projeto.canceladoEm).toLocaleDateString("pt-BR")}` : ""}</p>}
          </div>
        </div>
        <div className="pq-ficha-acoes">
          {rt && <button className="button secondary" onClick={() => acoesRt.onEditar(rt)}>Editar RT</button>}
          {!rt && ativo && recorrente && <button className="button secondary" onClick={() => window.confirm(`Encerrar "${projeto.titulo}"? Ele sai do recorrente por mês; dá para reativar depois.`) && void tentar(() => portal.mudarStatusProjeto(projeto.id, "done"), "Serviço encerrado.")}><CheckCircle2 size={16} /> Encerrar serviço</button>}
          {!rt && ativo && !recorrente && (
            <>
              <button className={`button ${abertas === 0 ? "primary" : "secondary"}`} disabled={abertas > 0} aria-describedby={abertas > 0 ? "pq-falta-concluir" : undefined} onClick={() => void tentar(() => portal.mudarStatusProjeto(projeto.id, "done"), "Serviço concluído.")}><CheckCircle2 size={16} /> Concluir serviço</button>
              {abertas > 0 && <small id="pq-falta-concluir" className="pq-falta">{`Falta${abertas === 1 ? "" : "m"} ${plural(abertas, "etapa", "etapas")} para concluir.`}</small>}
            </>
          )}
          <button className="button secondary" onClick={() => onRegistrar(projeto.clienteId, rt ? null : projeto.id, rt?.id ?? null)}><MessageSquareText size={16} /> Registrar no histórico</button>
          <MenuAcoes rotulo={projeto.titulo} acoes={rt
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
                  ? (recorrente ? [] : [{ texto: "Cancelar serviço", perigo: true, fazer: () => window.confirm("Cancelar este serviço? Dá para reabrir depois.") && void tentar(() => portal.mudarStatusProjeto(projeto.id, "canceled"), "Serviço cancelado.") }])
                  : [{ texto: recorrente ? "Reativar serviço" : "Reabrir serviço", fazer: () => void tentar(() => portal.mudarStatusProjeto(projeto.id, "active"), recorrente ? "Serviço reativado." : "Serviço reaberto.") }]),
                { texto: "Excluir serviço", perigo: true, fazer: () => { if (window.confirm("Excluir o serviço e as etapas? O histórico e os documentos continuam no cliente.")) void tentar(async () => { await portal.excluirProjeto(projeto.id); abrirFicha("servicos", null); }, "Serviço excluído."); } },
              ]} />
        </div>
        {etapas.length > 0 && (
          <div className="pq-progresso-grande" aria-label={`${pct}% concluído`}>
            <div className="progress"><i style={{ width: `${pct}%` }} /></div>
            <b>{pct}%</b><small>{projeto.etapas.filter((e) => e.status === "done").length} de {plural(projeto.etapas.length, "etapa", "etapas")}</small>
          </div>
        )}
      </article>

      {rt && <PaineisDaRt rt={rt} acoesRt={acoesRt} crq={crq} tenantId={tenantId} onConformidadeSalva={onConformidadeSalva} showToast={showToast} />}

      <div className="pq-ficha-colunas">
        <article className="panel">
          <header className="panel-header"><div><h2>Etapas</h2><p>{etapas.length || !recorrente ? "Marque o que foi feito. Travou? Diga o motivo: ele aparece no painel e a IA usa." : "Opcional: use se este serviço tiver um roteiro (implantação, visitas, entregas)."}</p></div></header>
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
                <label className="pq-prazo-etapa"><span className="sr-only">Prazo de {e.nome}</span><input type="date" value={e.prazo ?? ""} disabled={!ativo} onChange={(ev) => void tentar(() => portal.editarEtapa(e, { prazo: ev.target.value || null }))} /></label>
                {ativo && <MenuAcoes rotulo={e.nome} acoes={[
                  ...(e.status === "todo" ? [{ texto: "Começar esta etapa", fazer: () => void tentar(() => portal.editarEtapa(e, { status: "doing" })) }] : []),
                  ...(e.status !== "blocked" && e.status !== "done" ? [{ texto: "Travar (dizer o motivo)", fazer: () => setTravando(e) }] : []),
                  ...(e.status === "blocked" ? [{ texto: "Destravar", fazer: () => void tentar(() => portal.editarEtapa(e, { status: "doing" }), "Etapa destravada.") }] : []),
                  { texto: "Renomear", fazer: () => setRenomeando(e) },
                  ...(i > 0 ? [{ texto: "Mover para cima", fazer: () => void tentar(() => portal.moverEtapa(e, -1)) }] : []),
                  ...(i < etapas.length - 1 ? [{ texto: "Mover para baixo", fazer: () => void tentar(() => portal.moverEtapa(e, 1)) }] : []),
                  { texto: "Remover etapa", perigo: true, fazer: () => window.confirm(`Remover a etapa "${e.nome}"?`) && void tentar(() => portal.removerEtapa(e)) },
                ]} />}
              </li>
            ))}
          </ol>
          {etapas.length === 0 && <p className="dash-vazio pq-pad">Sem etapas. {ativo ? "Se quiser acompanhar o andamento, adicione abaixo, na ordem em que o trabalho acontece." : ""}</p>}
          {ativo && (
            <form className="pq-nova-etapa" onSubmit={(ev) => void adicionar(ev)}>
              <label className="sr-only" htmlFor="nova-etapa">Nova etapa</label>
              <input id="nova-etapa" value={nova} onChange={(ev) => setNova(ev.target.value)} placeholder="Nova etapa, ex.: Protocolar na vigilância" maxLength={160} />
              <button className="button secondary" disabled={!nova.trim()}><Plus size={16} /> Adicionar etapa</button>
            </form>
          )}
        </article>
        <div className="pq-coluna-lado">
          <article className="panel">
            <header className="panel-header"><div><h2>Histórico do serviço</h2><p>Registros do diário ligados a este serviço</p></div></header>
            {historico.length === 0 ? <p className="dash-vazio pq-pad">Nada registrado. Use "Registrar no histórico".</p> : (
              <ul className="pq-historico">{historico.map((a) => <li key={a.id}><span className="pq-h-data">{a.dataIso ? new Date(a.dataIso).toLocaleDateString("pt-BR") : a.date}</span><span><b>{a.category}</b><p>{a.description}</p></span></li>)}</ul>
            )}
          </article>
          <article className="panel pq-pad">
            <h2 className="pq-h2">Documentos do serviço</h2>
            <DocumentosCliente tenantId={tenantId} userId={userId} clienteId={projeto.clienteId} projetoId={projeto.id} showToast={showToast} />
          </article>
          {projeto.observacoes && <article className="panel pq-pad"><b>Observações</b><p className="pq-obs">{projeto.observacoes}</p></article>}
        </div>
      </div>

      {editando && <ServicoModal portal={portal} projeto={projeto} soNome={Boolean(rt)} onClose={() => setEditando(false)} onSalvo={() => { setEditando(false); showToast("Serviço atualizado."); }} />}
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
export function ServicoModal({ portal, projeto, clienteInicial, soNome = false, onEscolherRt, onClose, onSalvo }: {
  portal: Portal;
  projeto?: Projeto;
  clienteInicial?: string | null;
  /** Serviço de RT: só o nome muda aqui; o resto vem da RT */
  soNome?: boolean;
  /** RT: segue para o formulário da RT; sem cliente (null) a empresa se cadastra lá, pelo CNPJ */
  onEscolherRt?: (clienteId: string | null) => void;
  onClose: () => void;
  onSalvo: (p?: Projeto) => void;
}) {
  const ativos = portal.clientes.filter((c) => c.ativo || c.id === projeto?.clienteId || c.id === clienteInicial);
  const tipos = portal.servicos.filter((s) => (s.ativo || s.id === projeto?.servicoId) && (!s.ehRt || (!projeto && onEscolherRt)));
  const [clienteId, setClienteId] = useState(projeto?.clienteId ?? clienteInicial ?? "");
  const [servicoId, setServicoId] = useState(projeto?.servicoId ?? "");
  const [recorrente, setRecorrente] = useState(projeto?.recorrente ?? false);
  const [titulo, setTitulo] = useState(projeto?.titulo ?? "");
  const [tituloMexido, setTituloMexido] = useState(Boolean(projeto));
  const [valor, setValor] = useState(centavosEmTexto(projeto?.valor ?? null));
  const [cobranca, setCobranca] = useState(projeto?.cobranca ?? "");
  const [inicio, setInicio] = useState(projeto?.inicio ?? hojeIso());
  const [prazo, setPrazo] = useState(projeto?.prazo ?? "");
  const [obs, setObs] = useState(projeto?.observacoes ?? "");
  const [etapasTexto, setEtapasTexto] = useState("");
  const [salvarModelo, setSalvarModelo] = useState(false);
  const [novoTipo, setNovoTipo] = useState<{ nome: string; recorrente: boolean } | null>(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const leituraValor = lerReais(valor, { obrigatorio: false, permitirZero: true });
  const tipoEscolhido = portal.servicos.find((s) => s.id === servicoId);
  const ehRt = Boolean(tipoEscolhido?.ehRt) && !projeto;

  const modeloDe = (sid: string) => portal.modelos.find((m) => m.servicoId === sid && !m.daPlataforma) ?? portal.modelos.find((m) => m.servicoId === sid && m.daPlataforma);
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
      clienteId, servicoId, recorrente, titulo, valor: valor.trim() ? Math.round(leituraValor.valor * 100) : null, cobranca: cobranca || null,
      inicio, prazo: prazo || null, observacoes: obs || null,
    };
    setSalvando(true);
    try {
      if (projeto) {
        await portal.editarProjeto(projeto.id, soNome ? { ...dados, clienteId: projeto.clienteId, servicoId: projeto.servicoId, recorrente: projeto.recorrente, valor: projeto.valor, inicio: projeto.inicio, prazo: projeto.prazo } : dados);
        onSalvo();
      } else {
        const etapas = etapasDoTexto(etapasTexto);
        const p = await portal.criarProjeto({ ...dados, etapas, salvarModelo: salvarModelo && etapas.length > 0 });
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
    <Modal title={projeto ? "Editar serviço" : "Novo serviço"} subtitle={projeto ? "As etapas mudam na própria ficha." : "Escolha o cliente e o serviço. Recorrente cobra todo mês; não recorrente tem um valor pelo serviço inteiro."} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Cliente">
            <select value={clienteId} onChange={(e) => { setClienteId(e.target.value); sugerirTitulo(servicoId, e.target.value); }} required={!ehRt} autoFocus={!clienteInicial && !projeto}>
              <option value="">{ehRt ? "Empresa nova (cadastrar pelo CNPJ)" : "Escolha o cliente"}</option>
              {ativos.sort((a, b) => nomeCliente(a).localeCompare(nomeCliente(b), "pt-BR")).map((c: Cliente) => <option key={c.id} value={c.id}>{nomeCliente(c)}</option>)}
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
            <label className="caixa-marcar">
              <input type="checkbox" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} />
              <span><b>Recorrente</b>{recorrente ? "Cobra todo mês e fica ativo até você encerrar." : "Desmarcado: um valor pelo serviço inteiro, que termina quando é concluído."}</span>
            </label>
            <div className="form-grid">
              <Field label={recorrente ? "Valor por mês (opcional)" : "Valor do serviço (opcional)"}><input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder={recorrente ? "Ex.: 1.200,00" : "Ex.: 4.800,00"} aria-invalid={!leituraValor.ok} /></Field>
              <Field label="Como vai cobrar (opcional)"><input value={cobranca} onChange={(e) => setCobranca(e.target.value)} placeholder={recorrente ? "Ex.: todo dia 10, por boleto" : "Ex.: 50% na entrada, 50% na entrega"} maxLength={200} /></Field>
              <Field label="Início"><input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} required /></Field>
              <Field label={recorrente ? "Fim do contrato (opcional)" : "Prazo de entrega (opcional)"}><input type="date" value={prazo} min={inicio || undefined} onChange={(e) => setPrazo(e.target.value)} /></Field>
            </div>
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
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}>{salvando ? "Salvando..." : projeto ? "Salvar alterações" : ehRt ? "Continuar no formulário da RT" : "Criar serviço"}</button></footer>
      </form>
    </Modal>
  );
}


