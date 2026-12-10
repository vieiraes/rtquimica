// Projetos: a renda variável do químico (licença sanitária, AFE, parecer, FDS, água de poço, piscina...).
// Cada projeto é um serviço do catálogo para um cliente e anda por etapas que o próprio químico monta; o % e o
// "travado" saem das etapas. A ficha abre em /projetos?id=.
import { ArrowLeft, CheckCircle2, Circle, CircleDot, FolderKanban, Lock, MessageSquareText, Plus, Search, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { abrirFicha, termoDaUrl, useIdDaUrl } from "../lib/rotas";
import { diasEntre, etapaAtual, etapaTravada, etapasDoTexto, hojeIso, nomeCliente, ordenar, podeConcluir, progresso, ROTULO_ETAPA, ROTULO_SITUACAO, situacao, type SituacaoProjeto } from "../lib/portal";
import type { Portal } from "../lib/portal-dados";
import { lerReais } from "../lib/valor";
import { Empty, Field, MenuAcoes, Modal } from "./primitives";
import { DocumentosCliente } from "./documentos-cliente";
import { ConversaIa } from "./conversa-ia";
import type { Cliente, Etapa, Projeto, ProjetoPayload, TechnicalAction } from "../types";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBr = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
const centavosEmTexto = (c: number | null) => (c == null ? "" : (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));

type Filtro = "andamento" | "travado" | "concluido" | "cancelado" | "todos";

export function Projetos({ portal, actions, tenantId, userId, onNovoProjeto, onRegistrar, showToast }: {
  portal: Portal;
  actions: TechnicalAction[];
  tenantId: string | null | undefined;
  userId: string | null | undefined;
  onNovoProjeto: (clienteId?: string | null) => void;
  onRegistrar: (clienteId: string, projetoId?: string | null) => void;
  showToast: (m: string) => void;
}) {
  const id = useIdDaUrl();
  const [verIa, setVerIa] = useState(false);
  const aberto = id ? portal.projetos.find((p) => p.id === id) : undefined;
  if (id && aberto) return <FichaProjeto projeto={aberto} portal={portal} actions={actions} tenantId={tenantId} userId={userId} onRegistrar={onRegistrar} showToast={showToast} />;
  if (id && !portal.carregando) {
    return <article className="panel"><Empty title="Projeto não encontrado" text="Ele pode ter sido excluído." /><p className="pq-centro"><button className="button secondary" onClick={() => abrirFicha("projetos", null)}><ArrowLeft size={16} /> Voltar para Projetos</button></p></article>;
  }
  return (
    <>
      <ListaProjetos portal={portal} onNovo={() => onNovoProjeto(null)} onVerIa={() => setVerIa((v) => !v)} verIa={verIa} showToast={showToast} />
      {verIa && <article className="panel pq-pad pq-ia-carteira"><ConversaIa clienteId={null} nome="carteira" showToast={showToast} /></article>}
    </>
  );
}

function ListaProjetos({ portal, onNovo, onVerIa, verIa, showToast }: { portal: Portal; onNovo: () => void; onVerIa: () => void; verIa: boolean; showToast: (m: string) => void }) {
  const [busca, setBusca] = useState(termoDaUrl);
  const [filtro, setFiltro] = useState<Filtro>("andamento");
  const [servicoId, setServicoId] = useState("");
  const hoje = hojeIso();
  const cliente = (cid: string) => portal.clientes.find((c) => c.id === cid);
  const servico = (sid: string) => portal.servicos.find((s) => s.id === sid)?.nome ?? "Serviço";
  const termo = busca.trim().toLowerCase();
  const daSituacao = (p: Projeto, s: SituacaoProjeto) =>
    filtro === "todos" || (filtro === "andamento" ? p.status === "active" : filtro === "travado" ? s === "travado" : filtro === s);
  const lista = portal.projetos
    .map((p) => ({ p, s: situacao(p, hoje) }))
    .filter(({ p, s }) => daSituacao(p, s))
    .filter(({ p }) => !servicoId || p.servicoId === servicoId)
    .filter(({ p }) => !termo || [p.titulo, nomeCliente(cliente(p.clienteId)), servico(p.servicoId)].some((t) => t.toLowerCase().includes(termo)))
    // Travados e atrasados primeiro; depois o prazo mais perto
    .sort((a, b) => peso(a.s) - peso(b.s) || (a.p.prazo ?? "9999").localeCompare(b.p.prazo ?? "9999"));
  const conta = (f: Filtro) => portal.projetos.filter((p) => { const s = situacao(p, hoje); return f === "andamento" ? p.status === "active" : f === "travado" ? s === "travado" : f === "todos" || s === f; }).length;

  const mudar = async (p: Projeto, status: Projeto["status"], ok: string) => {
    try { await portal.mudarStatusProjeto(p.id, status); showToast(ok); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar o projeto."); }
  };

  return (
    <article className="panel table-panel">
      <div className="toolbar">
        <div className="search-field"><Search size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por projeto, cliente ou serviço..." aria-label="Buscar projeto" /></div>
        <div className="filter-tabs">
          {([["andamento", "Em andamento"], ["travado", "Travados"], ["concluido", "Concluídos"], ["cancelado", "Cancelados"], ["todos", "Todos"]] as Array<[Filtro, string]>).map(([f, r]) => <button key={f} className={filtro === f ? "active" : ""} onClick={() => setFiltro(f)}>{r} <small>{conta(f)}</small></button>)}
        </div>
        <select className="pq-filtro-servico" value={servicoId} onChange={(e) => setServicoId(e.target.value)} aria-label="Filtrar por serviço">
          <option value="">Todos os serviços</option>
          {portal.servicos.filter((s) => s.ativo || portal.projetos.some((p) => p.servicoId === s.id)).map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
        </select>
        <button className="button secondary" onClick={onVerIa} aria-expanded={verIa}><Sparkles size={16} /> Perguntar à IA</button>
        <button className="button primary" onClick={onNovo}><Plus size={17} /> Novo projeto</button>
      </div>
      <div className="pq-tabela pq-tabela-projetos" role="table" aria-label="Projetos">
        <div className="pq-cabeca" role="row"><span role="columnheader">Projeto</span><span role="columnheader">Onde está</span><span role="columnheader">Concluído</span><span role="columnheader">Prazo</span><span role="columnheader">Situação</span><span /></div>
        {lista.map(({ p, s }) => {
          const travada = etapaTravada(p);
          const atual = etapaAtual(p);
          const pct = progresso(p.etapas);
          const dias = p.prazo ? diasEntre(hoje, p.prazo) : null;
          return (
            <div className="pq-linha" role="row" key={p.id}>
              <button type="button" className="pq-nome" onClick={() => abrirFicha("projetos", p.id)}>
                <span className="pq-icone-servico"><FolderKanban size={18} /></span>
                <span><b>{p.titulo}</b><small>{nomeCliente(cliente(p.clienteId))} · {servico(p.servicoId)}</small></span>
              </button>
              <span role="cell" data-rotulo="Onde está" className="pq-onde">{travada ? <><b className="pq-travada"><Lock size={13} /> {travada.nome}</b><small>{travada.motivoTrava}</small></> : atual ? <><b>{atual.nome}</b><small>{ROTULO_ETAPA[atual.status]}</small></> : <small className="pq-fraco">{p.etapas.length ? "Etapas concluídas" : "Sem etapas"}</small>}</span>
              <span role="cell" data-rotulo="Concluído" className="compliance-cell"><span><b>{pct}%</b></span><div className="progress"><i style={{ width: `${pct}%` }} /></div></span>
              <span role="cell" data-rotulo="Prazo">{p.prazo ? <><b>{dataBr(p.prazo)}</b>{p.status === "active" && dias !== null && <small className={dias < 0 ? "pq-vermelho" : ""}>{dias < 0 ? `atrasado ${-dias} ${dias === -1 ? "dia" : "dias"}` : dias === 0 ? "hoje" : `faltam ${dias} ${dias === 1 ? "dia" : "dias"}`}</small>}</> : <small className="pq-fraco">Sem prazo</small>}</span>
              <span role="cell" data-rotulo="Situação"><span className={`status pq-sit-${s}`}>{ROTULO_SITUACAO[s]}</span></span>
              <MenuAcoes rotulo={p.titulo} acoes={[
                { texto: "Abrir projeto", fazer: () => abrirFicha("projetos", p.id) },
                { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", p.clienteId) },
                ...(p.status === "active" && podeConcluir(p) ? [{ texto: "Concluir projeto", fazer: () => void mudar(p, "done", "Projeto concluído.") }] : []),
                ...(p.status === "active" ? [{ texto: "Cancelar projeto", perigo: true, fazer: () => window.confirm(`Cancelar "${p.titulo}"? Ele sai da lista em andamento; dá para reabrir.`) && void mudar(p, "canceled", "Projeto cancelado.") }] : [{ texto: "Reabrir projeto", fazer: () => void mudar(p, "active", "Projeto reaberto.") }]),
              ]} />
            </div>
          );
        })}
      </div>
      {lista.length === 0 && <Empty title={portal.carregando ? "Carregando projetos..." : "Nenhum projeto aqui"} text={portal.projetos.length ? "Ajuste a busca ou o filtro." : "Crie o primeiro em \"Novo projeto\": licença sanitária, AFE, parecer, FDS..."} />}
    </article>
  );
}

const peso = (s: SituacaoProjeto) => ({ travado: 0, atrasado: 1, andamento: 2, concluido: 3, cancelado: 4 })[s];

function FichaProjeto({ projeto, portal, actions, tenantId, userId, onRegistrar, showToast }: {
  projeto: Projeto; portal: Portal; actions: TechnicalAction[]; tenantId: string | null | undefined; userId: string | null | undefined;
  onRegistrar: (clienteId: string, projetoId?: string | null) => void; showToast: (m: string) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [travando, setTravando] = useState<Etapa | null>(null);
  const [renomeando, setRenomeando] = useState<Etapa | null>(null);
  const [nova, setNova] = useState("");
  const cliente = portal.clientes.find((c) => c.id === projeto.clienteId);
  const servico = portal.servicos.find((s) => s.id === projeto.servicoId)?.nome ?? "Serviço";
  const s = situacao(projeto);
  const pct = progresso(projeto.etapas);
  const etapas = ordenar(projeto.etapas);
  const historico = actions.filter((a) => a.projetoId === projeto.id).sort((a, b) => (b.dataIso ?? "").localeCompare(a.dataIso ?? ""));
  const ativo = projeto.status === "active";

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

  return (
    <div className="pq-ficha">
      <button type="button" className="pq-voltar" onClick={() => abrirFicha("projetos", null)}><ArrowLeft size={16} /> Projetos</button>
      <article className="panel pq-ficha-topo">
        <div className="pq-ficha-titulo">
          <span className="pq-icone-servico grande"><FolderKanban size={24} /></span>
          <div>
            <h2>{projeto.titulo} <span className={`status pq-sit-${s} pq-mini`}>{ROTULO_SITUACAO[s]}</span></h2>
            <p><button type="button" className="link-botao" onClick={() => abrirFicha("clientes", projeto.clienteId)}>{nomeCliente(cliente)}</button> · {servico}{projeto.valor != null ? ` · ${reais(projeto.valor)}` : ""}{projeto.cobranca ? ` (${projeto.cobranca})` : ""}</p>
            <p className="pq-nota">Início {dataBr(projeto.inicio)}{projeto.prazo ? ` · prazo ${dataBr(projeto.prazo)}` : ""}{projeto.concluidoEm ? ` · concluído em ${new Date(projeto.concluidoEm).toLocaleDateString("pt-BR")}` : ""}{projeto.canceladoEm ? ` · cancelado em ${new Date(projeto.canceladoEm).toLocaleDateString("pt-BR")}` : ""}</p>
          </div>
        </div>
        <div className="pq-ficha-acoes">
          {ativo && (() => {
            const pronto = podeConcluir(projeto) && etapas.length > 0;
            const abertas = etapas.filter((e) => e.status !== "done").length;
            return (
              <>
                <button className={`button ${pronto ? "primary" : "secondary"}`} disabled={!pronto} aria-describedby={pronto ? undefined : "pq-falta-concluir"} onClick={() => void tentar(() => portal.mudarStatusProjeto(projeto.id, "done"), "Projeto concluído.")}><CheckCircle2 size={16} /> Concluir projeto</button>
                {!pronto && <small id="pq-falta-concluir" className="pq-falta">{etapas.length ? `Falta${abertas === 1 ? "" : "m"} ${abertas} ${abertas === 1 ? "etapa" : "etapas"} para concluir.` : "Adicione as etapas do projeto."}</small>}
              </>
            );
          })()}
          <button className="button secondary" onClick={() => onRegistrar(projeto.clienteId, projeto.id)}><MessageSquareText size={16} /> Registrar no histórico</button>
          <MenuAcoes rotulo={projeto.titulo} acoes={[
            { texto: "Editar projeto", fazer: () => setEditando(true) },
            { texto: "Abrir cliente", fazer: () => abrirFicha("clientes", projeto.clienteId) },
            ...(etapas.length ? [{ texto: "Salvar etapas como modelo do serviço", fazer: () => void tentar(() => portal.salvarModelo(projeto.servicoId, etapas.map((e) => e.nome)), `Modelo de ${servico} salvo: os próximos projetos já começam com estas etapas.`) }] : []),
            ...(ativo ? [{ texto: "Cancelar projeto", perigo: true, fazer: () => window.confirm("Cancelar este projeto? Dá para reabrir depois.") && void tentar(() => portal.mudarStatusProjeto(projeto.id, "canceled"), "Projeto cancelado.") }] : [{ texto: "Reabrir projeto", fazer: () => void tentar(() => portal.mudarStatusProjeto(projeto.id, "active"), "Projeto reaberto.") }]),
            { texto: "Excluir projeto", perigo: true, fazer: () => { if (window.confirm("Excluir o projeto e as etapas? O histórico e os documentos continuam no cliente.")) void tentar(async () => { await portal.excluirProjeto(projeto.id); abrirFicha("projetos", null); }, "Projeto excluído."); } },
          ]} />
        </div>
        <div className="pq-progresso-grande" aria-label={`${pct}% concluído`}>
          <div className="progress"><i style={{ width: `${pct}%` }} /></div>
          <b>{pct}%</b><small>{projeto.etapas.filter((e) => e.status === "done").length} de {projeto.etapas.length} {projeto.etapas.length === 1 ? "etapa" : "etapas"}</small>
        </div>
      </article>

      <div className="pq-ficha-colunas">
        <article className="panel">
          <header className="panel-header"><div><h2>Etapas</h2><p>Marque o que foi feito. Travou? Diga o motivo: ele aparece no painel e a IA usa.</p></div></header>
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
          {etapas.length === 0 && <p className="dash-vazio pq-pad">Sem etapas ainda. Adicione abaixo, na ordem em que o trabalho acontece.</p>}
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
            <header className="panel-header"><div><h2>Histórico do projeto</h2><p>Registros do diário ligados a este projeto</p></div></header>
            {historico.length === 0 ? <p className="dash-vazio pq-pad">Nada registrado. Use "Registrar no histórico".</p> : (
              <ul className="pq-historico">{historico.map((a) => <li key={a.id}><span className="pq-h-data">{a.dataIso ? new Date(a.dataIso).toLocaleDateString("pt-BR") : a.date}</span><span><b>{a.category}</b><p>{a.description}</p></span></li>)}</ul>
            )}
          </article>
          <article className="panel pq-pad">
            <h2 className="pq-h2">Documentos do projeto</h2>
            <DocumentosCliente tenantId={tenantId} userId={userId} clienteId={projeto.clienteId} projetoId={projeto.id} showToast={showToast} />
          </article>
          {projeto.observacoes && <article className="panel pq-pad"><b>Observações</b><p className="pq-obs">{projeto.observacoes}</p></article>}
        </div>
      </div>

      {editando && <ProjetoModal portal={portal} projeto={projeto} onClose={() => setEditando(false)} onSalvo={() => { setEditando(false); showToast("Projeto atualizado."); }} />}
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
 * Novo projeto (sem `projeto`) ou edição. Na criação, as etapas vêm do modelo do serviço (do escritório, ou o padrão
 * da plataforma quando houver) e o químico edita; sem modelo, ele escreve as dele e pode guardar como modelo.
 */
export function ProjetoModal({ portal, projeto, clienteInicial, onClose, onSalvo }: {
  portal: Portal;
  projeto?: Projeto;
  clienteInicial?: string | null;
  onClose: () => void;
  onSalvo: (p?: Projeto) => void;
}) {
  const ativos = portal.clientes.filter((c) => c.ativo || c.id === projeto?.clienteId || c.id === clienteInicial);
  const servicos = portal.servicos.filter((s) => s.ativo || s.id === projeto?.servicoId);
  const [clienteId, setClienteId] = useState(projeto?.clienteId ?? clienteInicial ?? "");
  const [servicoId, setServicoId] = useState(projeto?.servicoId ?? "");
  const [titulo, setTitulo] = useState(projeto?.titulo ?? "");
  const [tituloMexido, setTituloMexido] = useState(Boolean(projeto));
  const [valor, setValor] = useState(centavosEmTexto(projeto?.valor ?? null));
  const [cobranca, setCobranca] = useState(projeto?.cobranca ?? "");
  const [inicio, setInicio] = useState(projeto?.inicio ?? hojeIso());
  const [prazo, setPrazo] = useState(projeto?.prazo ?? "");
  const [obs, setObs] = useState(projeto?.observacoes ?? "");
  const [etapasTexto, setEtapasTexto] = useState("");
  const [salvarModelo, setSalvarModelo] = useState(false);
  const [novoServico, setNovoServico] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const leituraValor = lerReais(valor, { obrigatorio: false, permitirZero: true });

  const modeloDe = (sid: string) => portal.modelos.find((m) => m.servicoId === sid && !m.daPlataforma) ?? portal.modelos.find((m) => m.servicoId === sid && m.daPlataforma);
  const nomeServico = (sid: string) => portal.servicos.find((s) => s.id === sid)?.nome ?? "";
  const sugerirTitulo = (sid: string, cid: string) => {
    if (tituloMexido) return;
    const c = portal.clientes.find((x) => x.id === cid);
    setTitulo(sid ? `${nomeServico(sid)}${c ? `: ${nomeCliente(c)}` : ""}` : "");
  };
  const escolherServico = (sid: string) => {
    if (sid === "__novo") { setNovoServico(""); return; }
    setServicoId(sid);
    sugerirTitulo(sid, clienteId);
    if (!projeto) {
      const m = modeloDe(sid);
      setEtapasTexto(m ? m.etapas.join("\n") : "");
      setSalvarModelo(!m);
    }
  };
  const criarServico = async () => {
    try {
      const s = await portal.criarServico(novoServico ?? "");
      setNovoServico(null);
      escolherServico(s.id);
    } catch (e) { setErro(e instanceof Error ? e.message : "Não consegui criar o serviço."); }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    if (!clienteId) { setErro("Escolha o cliente."); return; }
    if (!servicoId) { setErro("Escolha o serviço."); return; }
    if (titulo.trim().length < 2) { setErro("Escreva o nome do projeto."); return; }
    if (!leituraValor.ok) { setErro(leituraValor.erro); return; }
    if (prazo && prazo < inicio) { setErro("O prazo não pode ser antes do início."); return; }
    const dados: ProjetoPayload = {
      clienteId, servicoId, titulo, valor: valor.trim() ? Math.round(leituraValor.valor * 100) : null, cobranca: cobranca || null,
      inicio, prazo: prazo || null, observacoes: obs || null,
    };
    setSalvando(true);
    try {
      if (projeto) {
        await portal.editarProjeto(projeto.id, dados);
        onSalvo();
      } else {
        const etapas = etapasDoTexto(etapasTexto);
        const p = await portal.criarProjeto({ ...dados, etapas, salvarModelo: salvarModelo && etapas.length > 0 });
        onSalvo(p);
      }
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não consegui salvar o projeto.");
    } finally {
      setSalvando(false);
    }
  };

  const modelo = servicoId ? modeloDe(servicoId) : undefined;
  return (
    <Modal title={projeto ? "Editar projeto" : "Novo projeto"} subtitle={projeto ? "As etapas mudam na própria ficha." : "Um serviço avulso para um cliente: escolha o serviço e monte as etapas."} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Cliente">
            <select value={clienteId} onChange={(e) => { setClienteId(e.target.value); sugerirTitulo(servicoId, e.target.value); }} required autoFocus={!clienteInicial && !projeto}>
              <option value="">Escolha o cliente</option>
              {ativos.sort((a, b) => nomeCliente(a).localeCompare(nomeCliente(b), "pt-BR")).map((c: Cliente) => <option key={c.id} value={c.id}>{nomeCliente(c)}</option>)}
            </select>
          </Field>
          {novoServico === null ? (
            <Field label="Serviço">
              <select value={servicoId} onChange={(e) => escolherServico(e.target.value)} required>
                <option value="">Escolha o serviço</option>
                {servicos.sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR")).map((s) => <option key={s.id} value={s.id}>{s.nome}{s.daPlataforma ? "" : " (seu)"}</option>)}
                <option value="__novo">+ Outro serviço (adicionar ao catálogo)</option>
              </select>
            </Field>
          ) : (
            <Field label="Nome do novo serviço">
              <span className="pq-linha-campo"><input autoFocus value={novoServico} onChange={(e) => setNovoServico(e.target.value)} placeholder="Ex.: Laudo de potabilidade" maxLength={80} /><button type="button" className="button secondary" onClick={() => void criarServico()}>Adicionar</button><button type="button" className="button ghost" onClick={() => setNovoServico(null)}>Voltar</button></span>
            </Field>
          )}
        </div>
        {ativos.length === 0 && <p className="pq-nota">Cadastre o cliente antes, na tela <b>Clientes</b>.</p>}
        <Field label="Nome do projeto"><input value={titulo} onChange={(e) => { setTitulo(e.target.value); setTituloMexido(true); }} placeholder="Ex.: AFE Anvisa: Transportadora Rota Sul" maxLength={160} required /></Field>
        <div className="form-grid">
          <Field label="Valor combinado (opcional)"><input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="Ex.: 4.800,00" aria-invalid={!leituraValor.ok} /></Field>
          <Field label="Como vai cobrar (opcional)"><input value={cobranca} onChange={(e) => setCobranca(e.target.value)} placeholder="Ex.: 50% na entrada, 50% na entrega" maxLength={200} /></Field>
          <Field label="Início"><input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} required /></Field>
          <Field label="Prazo de entrega (opcional)"><input type="date" value={prazo} min={inicio || undefined} onChange={(e) => setPrazo(e.target.value)} /></Field>
        </div>
        {!projeto && (
          <>
            <Field label="Etapas, uma por linha, na ordem">
              <textarea rows={6} value={etapasTexto} onChange={(e) => setEtapasTexto(e.target.value)} placeholder={"Ex.:\nLevantar documentos da empresa\nElaborar o manual\nProtocolar o pedido\nAcompanhar a inspeção"} />
            </Field>
            <p className="pq-nota">{modelo ? (modelo.daPlataforma ? `Etapas sugeridas pelo RTQuímico para ${nomeServico(servicoId)}. Confira e mude o que for diferente no seu caso.` : `Etapas do seu modelo de ${nomeServico(servicoId)}. Mude o que precisar.`) : servicoId ? `Ainda não há modelo de etapas para ${nomeServico(servicoId)}: escreva as suas.` : "Escolha o serviço: se você já tem um modelo, as etapas aparecem aqui."} Dá para mudar as etapas depois, na ficha.</p>
            {servicoId && etapasDoTexto(etapasTexto).length > 0 && (
              <label className="caixa-marcar">
                <input type="checkbox" checked={salvarModelo} onChange={(e) => setSalvarModelo(e.target.checked)} />
                <span><b>Guardar estas etapas como modelo de {nomeServico(servicoId)}</b>O próximo projeto deste serviço já começa com elas.</span>
              </label>
            )}
          </>
        )}
        <Field label="Observações"><textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="O que vale lembrar sobre este projeto. A IA também lê." /></Field>
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}>{salvando ? "Salvando..." : projeto ? "Salvar alterações" : "Criar projeto"}</button></footer>
      </form>
    </Modal>
  );
}

