import { Activity, AlertTriangle, Bell, Camera, Check, CheckCircle2, ClipboardCheck, FileText, MessageSquareText, Paperclip, Plus, Search, ShieldCheck } from "lucide-react";
import { abrirFicha, abrirListaFiltrada, navegar, ROTAS } from "../lib/rotas";
import { ResumoFaixa, type ItemResumo } from "./erp";
import "../styles/dashboard.css";
import { nomeCliente, pendencias, resumoServicos, rtEmVigor } from "../lib/portal";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { Avatar, Empty, Field, MenuAcoes, PanelHeader } from "./primitives";
import { agruparCorrecoes, diaDoRegistro, registradoEmOutroDia } from "../lib/diario";
import { formatDateTime } from "../lib/format";
import { supabase } from "../lib/supabase";
import { termoDaUrl } from "../lib/rotas";
import { checklistItems } from "../data/mock";
import { etapaCrq } from "../lib/comunicacao-crq";
import type { Alert, Cliente, Page, Projeto, RT, TechnicalAction, TipoServico } from "../types";
export type { AcoesRt } from "../lib/acoes-rt";
import { formatarCelular } from "../../supabase/functions/_shared/celular";

const MES_CURTO = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** Linhas visíveis em "O que fazer agora"; o resto fica em Serviços, no filtro "O que fazer agora" ("Ver todos") */
const LINHAS_FAZER = 8;
const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

interface ResumoFinanceiro { recebidoMes: number; aReceberMes: number; atrasados: number; atrasadoValor: number; recebidoAno: number }

/** Honorários do ano corrente para o dashboard (só leitura) */
function useResumoFinanceiro() {
  const [resumo, setResumo] = useState<ResumoFinanceiro | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const agora = new Date();
    const hoje = agora.toLocaleDateString("sv-SE");
    const inicioMes = hoje.slice(0, 8) + "01";
    const fimMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0).toLocaleDateString("sv-SE");
    void supabase
      .from("financial_entries")
      .select("amount_cents, due_date, paid_on")
      .eq("kind", "receita")
      .or(`paid_on.gte.${agora.getFullYear()}-01-01,paid_on.is.null`)
      .then(({ data }) => {
        const r: ResumoFinanceiro = { recebidoMes: 0, aReceberMes: 0, atrasados: 0, atrasadoValor: 0, recebidoAno: 0 };
        for (const e of data ?? []) {
          if (e.paid_on) {
            r.recebidoAno += e.amount_cents;
            if (e.paid_on >= inicioMes) r.recebidoMes += e.amount_cents;
          } else if (e.due_date < hoje) {
            r.atrasados += 1;
            r.atrasadoValor += e.amount_cents;
          } else if (e.due_date <= fimMes) r.aReceberMes += e.amount_cents;
        }
        setResumo(r);
      });
  }, []);
  return resumo;
}

/** Só informação, por serviços (a RT é um deles): as ações ficam nas fichas, no Diário e no Financeiro. */
export function Dashboard({ rts, actions, projetos = [], clientes = [], tipos = [] }: { rts: RT[]; actions: TechnicalAction[]; projetos?: Projeto[]; clientes?: Cliente[]; tipos?: TipoServico[] }) {
  const financeiro = useResumoFinanceiro();
  const resumo = resumoServicos(rts, projetos);
  const fazer = pendencias({ rts, projetos, clientes });
  const rtsEmVigor = rts.filter(rtEmVigor);
  const ativos = projetos.filter((p) => p.status === "active");
  const recorrentes = rtsEmVigor.length + ativos.filter((p) => p.recorrente).length;
  const naoRecorrentes = ativos.filter((p) => !p.recorrente).length;
  const clientesAtivos = clientes.filter((c) => c.ativo && !c.prospeccao);
  const emProspeccao = clientes.filter((c) => c.ativo && c.prospeccao).length;
  const comServico = new Set([...rtsEmVigor.map((rt) => rt.clienteId), ...ativos.map((p) => p.clienteId)].filter(Boolean) as string[]);
  const semValor = resumo.rtsSemHonorario + ativos.filter((p) => p.recorrente && p.valor == null).length;

  // Serviços ativos por tipo (a RT conta pelas RTs em vigor)
  const porTipo = tipos
    .map((t) => ({ tipo: t, n: t.ehRt ? rtsEmVigor.length : ativos.filter((p) => p.servicoId === t.id).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.tipo.nome.localeCompare(b.tipo.nome, "pt-BR"));
  const maior = Math.max(1, ...porTipo.map((x) => x.n));

  // Diário: registros recentes e clientes com serviço ativo sem registro nos últimos 30 dias
  const limite30 = Date.now() - 30 * 86_400_000;
  const recentes = actions.filter((a) => a.dataIso && new Date(a.dataIso).getTime() >= limite30);
  const comRegistro = new Set(recentes.map((a) => a.clienteId).filter(Boolean));
  const semRegistro = clientes.filter((c) => comServico.has(c.id) && !comRegistro.has(c.id));
  const ultimo = [...actions].sort((a, b) => (b.dataIso ?? "").localeCompare(a.dataIso ?? ""))[0];

  const faixa: ItemResumo[] = [
    { id: "clientes", rotulo: "Clientes ativos", valor: clientesAtivos.length, sub: emProspeccao ? `${emProspeccao} em prospecção` : undefined },
    { id: "servicos", rotulo: "Serviços ativos", valor: recorrentes + naoRecorrentes, sub: `${naoRecorrentes} ${naoRecorrentes === 1 ? "não recorrente" : "não recorrentes"}` },
    { id: "recorrente", rotulo: "Recorrente por mês", valor: reais(resumo.recorrenteMensal), sub: semValor ? `${semValor} sem valor` : undefined },
    { id: "nao-recorrentes", rotulo: "Não recorrentes ativos", valor: reais(resumo.emAndamento), sub: [resumo.travados ? `${resumo.travados} ${resumo.travados === 1 ? "travado" : "travados"}` : null, resumo.atrasados ? `${resumo.atrasados} ${resumo.atrasados === 1 ? "atrasado" : "atrasados"}` : null].filter(Boolean).join(" · ") || undefined },
  ];
  const agora = new Date();
  const mesAno = `${MES_CURTO[agora.getMonth()]}/${agora.getFullYear()}`;
  const nomesSemRegistro = semRegistro.slice(0, 3).map((c) => nomeCliente(c)).join(", ") + (semRegistro.length > 3 ? ` e mais ${semRegistro.length - 3}` : "");
  return (
    <div className="dash">
      <ResumoFaixa itens={faixa} rotulo="Resumo dos serviços" />
      <section className="panel dash-fazer" aria-labelledby="dash-fazer-titulo">
        <header className="dash-cab">
          <h2 id="dash-fazer-titulo">O que fazer agora{fazer.length > 0 && <span className="dash-cab-conta"> · {fazer.length}</span>}</h2>
          {fazer.length > LINHAS_FAZER && <button type="button" className="dash-ver-todos" onClick={() => abrirListaFiltrada("servicos", "acao")}>Ver todos</button>}
        </header>
        {fazer.length === 0 && <p className="dash-vazio">Nada pendente: nenhum serviço travado, prazo nesta semana ou comunicação ao CRQ.</p>}
        {fazer.length > 0 && (
          <ul className="dash-fazer-lista">
            {fazer.slice(0, LINHAS_FAZER).map((item) => (
              <li key={item.chave}>
                <button type="button" className={`dash-link ${item.urgente ? "urgente" : "normal"}`} disabled={!item.servicoId} onClick={() => item.servicoId && abrirFicha("servicos", item.servicoId)}>
                  <b className="dash-link-titulo">{item.titulo}</b>
                  <span className="dash-link-detalhe">{item.detalhe}</span>
                  <span className="dash-link-quando">{item.quando}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="dash-paineis">
        <article className="panel">
          <header className="dash-cab">
            <h2>Honorários</h2>
            <span className="dash-cab-info">{mesAno}</span>
            <button type="button" className="dash-ver-todos" onClick={() => navegar(ROTAS.financeiro)}>Abrir</button>
          </header>
          <dl className="dash-numeros">
            <div><dt>Recebido</dt><dd>{financeiro ? reais(financeiro.recebidoMes) : "—"}</dd></div>
            <div><dt>A receber</dt><dd>{financeiro ? reais(financeiro.aReceberMes) : "—"}</dd></div>
            <div className={financeiro?.atrasados ? "alerta" : ""}><dt>Em atraso</dt><dd>{financeiro ? (financeiro.atrasados ? `${reais(financeiro.atrasadoValor)} (${financeiro.atrasados})` : "Nenhum") : "—"}</dd></div>
            <div><dt>No ano</dt><dd>{financeiro ? reais(financeiro.recebidoAno) : "—"}</dd></div>
          </dl>
        </article>
        <article className="panel">
          <header className="dash-cab"><h2>Serviços por tipo</h2></header>
          <ul className="dash-tipos">
            {porTipo.length === 0 && <li className="dash-vazio">Nenhum serviço ativo.</li>}
            {porTipo.map(({ tipo, n }) => (
              <li key={tipo.id}><span>{tipo.nome}</span><b>{n}</b><i style={{ width: `${Math.round((n / maior) * 100)}%` }} /></li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <header className="dash-cab">
            <h2>Diário técnico</h2>
            <span className="dash-cab-info">30 dias</span>
          </header>
          <dl className="dash-numeros">
            <div><dt>Registros</dt><dd>{recentes.length}</dd></div>
            <div><dt>Último</dt><dd>{ultimo ? `${ultimo.dataIso ? new Date(ultimo.dataIso).toLocaleDateString("pt-BR") : ultimo.date} · ${ultimo.company}` : "Nenhum ainda"}</dd></div>
          </dl>
          {semRegistro.length > 0 && <button type="button" className="dash-sem-registro" onClick={() => navegar(ROTAS.acoes)}>Sem registro: {nomesSemRegistro}</button>}
        </article>
      </div>
    </div>
  );
}

/** Situação da comunicação ao CRQ na linha da RT */
export function CrqChip({ rt }: { rt: RT }) {
  const etapa = etapaCrq(rt);
  const pendente = etapa === "comunicar-inicio" || etapa === "comunicar-encerramento";
  return <small className={`crq-chip ${pendente ? "pendente" : ""}`}>{pendente ? (etapa === "comunicar-inicio" ? "CRQ: comunicar início" : "CRQ: comunicar encerramento") : "CRQ: comunicado"}</small>;
}

export function Alerts({ alerts, onMarkRead, onNavigate }: { alerts: Alert[]; onMarkRead: (ids?: Array<string | number>) => Promise<void>; onNavigate: (page: Page) => void }) {
  const unread = alerts.filter((alert) => !alert.read).length;
  const urgentes = alerts.filter((alert) => !alert.read && alert.level === "danger").length;
  return (
    <section className="content-grid alerts-layout">
      <article className="panel">
        <div className="alert-summary">
          <div><span className="stat-icon red"><Bell size={21} /></span><span><b>{unread} {unread === 1 ? "pendente" : "pendentes"}</b><small>{urgentes ? `${urgentes} ${urgentes === 1 ? "aviso urgente" : "avisos urgentes"}` : "Nada urgente agora"}</small></span></div>
          <button className="button secondary" onClick={() => void onMarkRead()} disabled={unread === 0}><Check size={17} /> Marcar todos como lidos</button>
        </div>
        <div className="full-alert-list">
          {alerts.map((alert) => (
            <button key={alert.id} className={alert.read ? "read" : ""} disabled={alert.read} title={alert.read ? "" : "Clique para marcar como lido"} onClick={() => void onMarkRead([alert.id])}>
              <span className={`alert-symbol ${alert.level}`}>{alert.level === "success" ? <CheckCircle2 size={19} /> : alert.level === "info" ? <MessageSquareText size={19} /> : <AlertTriangle size={19} />}</span>
              <span><b>{alert.title}</b><small>{alert.text}</small><time>{alert.time}</time></span>
              {!alert.read && <i className="unread-dot" />}
            </button>
          ))}
        </div>
      </article>
      <aside className="panel notification-settings">
        <PanelHeader title="Como você é avisado" subtitle="Onde os prazos aparecem" />
        <ul className="canais-aviso">
          <li><b>Aqui no painel</b><small>Comunicação ao CRQ pendente, vencimentos e o número no menu.</small></li>
          <li><b>Na sua Google Agenda</b><small>Compromissos, prazos dos serviços, vencimentos das RTs, honorários e carnê-leão, com lembrete.</small><button className="button secondary" onClick={() => onNavigate("perfil")}>Conectar ou ver a agenda</button></li>
          <li><b>Radar regulatório</b><small>Novidades do CFQ, CRQ, CONAMA, MMA e Ibama.</small><button className="button ghost" onClick={() => onNavigate("radar")}>Abrir o radar</button></li>
        </ul>
      </aside>
    </section>
  );
}

const PERIODOS: Array<[string, string, number | null]> = [["30", "Últimos 30 dias", 30], ["90", "Últimos 90 dias", 90], ["365", "Últimos 12 meses", 365], ["tudo", "Todo o histórico", null]];

/**
 * O "Registrar ação" fica no título da página Diário e agenda. Cada registro traz as correções logo abaixo (RTQ-20)
 * e, quando foi anotado em outro dia, também quando foi registrado (RTQ-23).
 */
export function TechnicalDiary({ actions, quimico, onCorrigir }: { actions: TechnicalAction[]; quimico: { nome: string; crq: string | null }; onCorrigir?: (original: TechnicalAction) => void }) {
  const [busca, setBusca] = useState(termoDaUrl);
  const [periodo, setPeriodo] = useState("tudo");
  const dias = PERIODOS.find(([id]) => id === periodo)?.[2] ?? null;
  const limite = dias ? Date.now() - dias * 86_400_000 : null;
  const termo = busca.trim().toLowerCase();
  const casa = (a: TechnicalAction) => `${a.company} ${a.category} ${a.description}`.toLowerCase().includes(termo);
  // O período vale pela data da atuação do original; a busca acha o registro também pelo texto da correção
  const visiveis = agruparCorrecoes(actions).filter((a) =>
    (!limite || !a.dataIso || new Date(a.dataIso).getTime() >= limite) &&
    (!termo || casa(a) || a.correcoes.some(casa)));
  const ultimos30 = actions.filter((a) => !a.corrigeId && a.dataIso && new Date(a.dataIso).getTime() >= Date.now() - 30 * 86_400_000).length;
  const quandoCorrigiu = (c: TechnicalAction) => formatDateTime(c.registradoEm ?? c.dataIso);

  const abrirAnexo = async (path: string) => {
    if (!supabase) return;
    const aba = window.open("", "_blank");
    const { data } = await supabase.storage.from("documentos").createSignedUrl(path, 120);
    if (data && aba) { aba.opener = null; aba.location.href = data.signedUrl; } else aba?.close();
  };

  // Relatório para imprimir ou salvar em PDF pelo navegador (o que está filtrado na tela)
  const exportar = () => {
    const janela = window.open("", "_blank");
    if (!janela) return;
    const d = janela.document;
    d.title = `Diário técnico - ${quimico.nome}`;
    const estilo = d.createElement("style");
    estilo.textContent = "body{font:14px/1.55 Georgia,serif;max-width:760px;margin:40px auto;color:#111}h1{font-size:22px;margin:0 0 4px}.meta{color:#555;margin:0 0 24px}article{border-top:1px solid #ccc;padding:12px 0;break-inside:avoid}article b{display:block}small{color:#555}small.registrado{display:block}.correcao{margin:8px 0 0 14px;padding-left:12px;border-left:3px solid #999}.correcao p{margin:4px 0}";
    d.head.appendChild(estilo);
    const h1 = d.createElement("h1"); h1.textContent = "Diário técnico"; d.body.appendChild(h1);
    const meta = d.createElement("p"); meta.className = "meta";
    meta.textContent = `${quimico.nome}${quimico.crq ? ` · CRQ ${quimico.crq}` : ""} · ${PERIODOS.find(([id]) => id === periodo)?.[1]}${termo ? ` · busca "${busca.trim()}"` : ""} · ${visiveis.length} registros · emitido em ${new Date().toLocaleString("pt-BR")}`;
    d.body.appendChild(meta);
    const evidencias = (a: TechnicalAction) => {
      const ev = d.createElement("small");
      ev.textContent = `Evidências: ${(a.anexos ?? []).map((x) => x.name).join(", ") || a.evidence}`;
      return ev;
    };
    for (const a of visiveis) {
      const art = d.createElement("article");
      const t = d.createElement("b"); t.textContent = `${a.date} · ${a.company} · ${a.category}`;
      art.append(t);
      if (registradoEmOutroDia(a)) { const r = d.createElement("small"); r.className = "registrado"; r.textContent = `Registrado em ${formatDateTime(a.registradoEm)}`; art.append(r); }
      const p = d.createElement("p"); p.textContent = a.description;
      art.append(p);
      if (a.evidence) art.append(evidencias(a));
      // A correção sai junto, logo abaixo do original (que não muda)
      for (const c of a.correcoes) {
        const bloco = d.createElement("div"); bloco.className = "correcao";
        const tc = d.createElement("b"); tc.textContent = `Correção do registro de ${diaDoRegistro(a.dataIso)} · registrada em ${quandoCorrigiu(c)}`;
        const pc = d.createElement("p"); pc.textContent = c.description;
        bloco.append(tc, pc);
        if (c.evidence) bloco.append(evidencias(c));
        art.append(bloco);
      }
      d.body.appendChild(art);
    }
    janela.print();
  };

  return (
    <section className="content-grid diary-layout">
      <article className="panel">
        <div className="toolbar">
          <div className="search-field"><Search size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar no diário..." aria-label="Buscar no diário" /></div>
          <select className="diario-periodo" value={periodo} onChange={(e) => setPeriodo(e.target.value)} aria-label="Período">
            {PERIODOS.map(([id, rotulo]) => <option key={id} value={id}>{rotulo}</option>)}
          </select>
        </div>
        {visiveis.length === 0 && <p className="table-empty">{actions.length ? "Nenhum registro com esse filtro." : "Nenhuma ação registrada ainda."}</p>}
        <div className="timeline">
          {visiveis.map((action) => (
            <div className="timeline-item" key={action.id}>
              <span className="timeline-icon"><Activity size={18} /></span>
              <div className="timeline-card">
                <div>
                  <span className="category">{action.category}</span>
                  <span className="timeline-quando">
                    <time dateTime={action.dataIso}>{action.date}</time>
                    {onCorrigir && <MenuAcoes rotulo={`${action.category}, ${action.company}, ${action.date}`} acoes={[{ texto: "Acrescentar correção", fazer: () => onCorrigir(action) }]} />}
                  </span>
                </div>
                <h3>{action.company}</h3>
                {registradoEmOutroDia(action) && <small className="registrado-em">Registrado em {formatDateTime(action.registradoEm)}</small>}
                <p>{action.description}</p>
                {action.anexos && action.anexos.length > 0
                  ? <span className="evidence">{action.anexos.map((x) => <button key={x.path} type="button" onClick={() => void abrirAnexo(x.path)}><Paperclip size={14} /> {x.name}</button>)}</span>
                  : action.evidence > 0 && <span className="evidence"><Paperclip size={15} /> {action.evidence} {action.evidence === 1 ? "evidência" : "evidências"}</span>}
                {action.correcoes.length > 0 && (
                  <ol className="correcoes" aria-label={`Correções do registro de ${diaDoRegistro(action.dataIso)}`}>
                    {action.correcoes.map((c) => (
                      <li key={c.id}>
                        <div><b>Correção do registro de {diaDoRegistro(action.dataIso)}</b><time dateTime={c.registradoEm ?? c.dataIso}>{quandoCorrigiu(c)}</time></div>
                        <p>{c.description}</p>
                        {c.anexos && c.anexos.length > 0 && <span className="evidence">{c.anexos.map((x) => <button key={x.path} type="button" onClick={() => void abrirAnexo(x.path)}><Paperclip size={14} /> {x.name}</button>)}</span>}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          ))}
        </div>
      </article>
      <aside className="panel legal-card">
        <span className="legal-icon"><ShieldCheck size={26} /></span>
        <h3>Seu histórico técnico é sua proteção</h3>
        <p>Registros consistentes demonstram diligência, orientações e decisões ao longo da atuação.</p>
        <button className="button secondary full" onClick={exportar} disabled={!visiveis.length}><FileText size={17} /> Exportar relatório (PDF)</button>
        <div className="record-count"><b>{ultimos30}</b><span>ações registradas<br />nos últimos 30 dias</span></div>
      </aside>
    </section>
  );
}

const CHECKLIST_PADRAO = [
  "Documento de RT (TRT, ART ou CRT) vigente e assinado",
  "Comunicação ao CRQ protocolada",
  "Documentos cadastrais da empresa (CNPJ, alvará e licenças)",
  "FISPQs dos produtos disponíveis para a equipe",
  "POPs disponíveis e revisados",
  "Livro de ocorrências ou diário técnico atualizado",
];
type ItemChecklist = { name: string; done: boolean; proprio?: boolean };

/** Checklist de conformidade por RT, salvo em checklists (um por RT). O % alimenta a lista de RTs e o painel. */
/** `fixa`: a conformidade de uma RT só, dentro da ficha do serviço (sem escolher a empresa). */
export function Compliance({ rts, fixa, tenantId, showToast, onSalvo }: { rts: RT[]; fixa?: RT; tenantId?: string; showToast: (message: string) => void; onSalvo: (rtId: RT["id"], progresso: number) => void }) {
  const ativas = fixa ? [fixa] : rts.filter((rt) => rt.status !== "Cancelada");
  // As RTs podem chegar depois da tela montar (link direto): sem escolha válida, vale a primeira ativa
  const [escolhida, setRtId] = useState("");
  const rtId = ativas.some((r) => String(r.id) === escolhida) ? escolhida : ativas[0] ? String(ativas[0].id) : "";
  const [items, setItems] = useState<ItemChecklist[]>([]);
  const [revisadoEm, setRevisadoEm] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [novoItem, setNovoItem] = useState("");
  const rt = ativas.find((r) => String(r.id) === rtId);

  useEffect(() => {
    if (!rtId) return;
    if (!supabase) {
      setItems(checklistItems.map((i) => ({ ...i })));
      return;
    }
    setCarregando(true);
    void supabase.from("checklists").select("items, updated_at").eq("rt_id", rtId).maybeSingle().then(({ data }) => {
      const salvos = Array.isArray(data?.items) ? (data.items as ItemChecklist[]) : null;
      setItems(salvos ?? CHECKLIST_PADRAO.map((name) => ({ name, done: false })));
      setRevisadoEm(data?.updated_at ?? null);
      setCarregando(false);
    });
  }, [rtId]);

  if (!rt) {
    return <article className="panel"><Empty title="Nenhuma RT ativa" text={'Cadastre uma RT (Serviços, botão "Novo serviço", tipo Responsabilidade técnica) para revisar a conformidade da empresa.'} /></article>;
  }
  const feitos = items.filter((i) => i.done).length;
  const progress = items.length ? Math.round((feitos / items.length) * 100) : 0;
  const pendentes = items.filter((i) => !i.done);

  const salvar = async () => {
    setSalvando(true);
    try {
      if (supabase && tenantId) {
        const { data, error } = await supabase.from("checklists").upsert(
          { tenant_id: tenantId, rt_id: rt.id, status: progress === 100 ? "conforme" : "pendente", items, progress, updated_at: new Date().toISOString() },
          { onConflict: "rt_id" },
        ).select("updated_at").single();
        if (error) { showToast("Não consegui salvar a revisão."); return; }
        setRevisadoEm(data.updated_at);
      }
      onSalvo(rt.id, progress);
      showToast(`Revisão da ${rt.empresa} salva: ${progress}% conforme.`);
    } finally {
      setSalvando(false);
    }
  };

  const adicionarItem = () => {
    const nome = novoItem.trim();
    if (!nome || items.some((i) => i.name.toLowerCase() === nome.toLowerCase())) return;
    setItems((atual) => [...atual, { name: nome, done: false, proprio: true }]);
    setNovoItem("");
  };

  return (
    <section className={`compliance-layout${fixa ? " na-ficha" : ""}`} aria-label={fixa ? "Conformidade" : undefined}>
      <article className="panel compliance-hero">
        {fixa ? (
          <div className="compliance-titulo"><h2 className="pq-h2">Conformidade</h2><small>Revisão das exigências da {rt.empresa}</small></div>
        ) : (
          <label className="company-selector">
            <span className="company-logo">{rt.empresa.slice(0, 2).toUpperCase()}</span>
            <span><small>EMPRESA</small>
              <select value={rtId} onChange={(e) => setRtId(e.target.value)} aria-label="Empresa">
                {ativas.map((r) => <option key={r.id} value={String(r.id)}>{r.empresa}</option>)}
              </select>
            </span>
          </label>
        )}
        <div className="score-ring" style={{ "--score": `${progress * 3.6}deg` } as CSSProperties}><div><b>{progress}%</b><span>conforme</span></div></div>
        <div><span className="eyebrow">NÍVEL DE CONFORMIDADE</span><h2>{progress === 100 ? "Tudo em dia" : progress >= 80 ? "Ótimo andamento" : "Precisa de atenção"}</h2><p>{revisadoEm ? `Última revisão salva em ${new Date(revisadoEm).toLocaleDateString("pt-BR")}.` : "Esta empresa ainda não tem revisão salva."} Marque o que está em dia e salve.</p></div>
      </article>
      <article className="panel checklist-panel">
        <PanelHeader title="Itens da revisão" subtitle={`${feitos} de ${items.length} em dia`} />
        {carregando ? <p className="table-empty">Carregando...</p> : (
          <div className="checklist-list">
            {items.map((item, index) => (
              <label key={item.name} className={item.done ? "done" : ""}>
                <input type="checkbox" checked={item.done} onChange={() => setItems((current) => current.map((entry, itemIndex) => itemIndex === index ? { ...entry, done: !entry.done } : entry))} />
                <span className="custom-check">{item.done && <Check size={16} />}</span>
                <span><b>{item.name}</b>{(item.done || item.proprio) && <small>{item.done ? "Em dia" : ""}{item.done && item.proprio ? " · " : ""}{item.proprio ? "item seu" : ""}</small>}</span>
                {!item.done && <span className="priority">Pendente</span>}
              </label>
            ))}
          </div>
        )}
        <div className="checklist-novo">
          <input value={novoItem} onChange={(e) => setNovoItem(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); adicionarItem(); } }} placeholder="Acrescentar item (ex.: Licença da CETESB)" aria-label="Novo item" maxLength={140} />
          <button type="button" className="button ghost" onClick={adicionarItem} disabled={!novoItem.trim()}><Plus size={16} /> Acrescentar</button>
          <button type="button" className="button primary" onClick={salvar} disabled={salvando || carregando}>{salvando ? "Salvando..." : "Salvar revisão"}</button>
        </div>
      </article>
      <aside className="panel suggestions">
        <span className="stat-icon amber"><ClipboardCheck size={21} /></span><h3>Como revisar</h3>
        <p>{pendentes.length ? `Faltam ${pendentes.length} ${pendentes.length === 1 ? "item" : "itens"} na ${rt.empresa}.` : `Nenhuma pendência na ${rt.empresa}.`}</p>
        <ol>
          <li>Marque o que está em dia.</li>
          <li>Acrescente itens próprios da empresa, se precisar.</li>
          <li>Clique em "Salvar revisão": a porcentagem fica na ficha do serviço.</li>
        </ol>
      </aside>
    </section>
  );
}

const iniciaisDe = (nome: string) => nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

export interface DadosPerfil {
  name: string;
  email: string;
  crq: string | null;
  crqState: string | null;
  /** Celular (WhatsApp) guardado: 55 + DDD + número */
  celular: string | null;
  papel: string;
  quimico: boolean;
  regime: "pf" | "pj" | null;
  foto: string | null;
}

export interface PerfilEditavel {
  name: string;
  /** Como a pessoa digitou; o App valida e guarda só os dígitos */
  celular: string;
  crq: string | null;
  crqState: string | null;
  regime: "pf" | "pj" | null;
}

export function Profile({ dados, onSave, onFoto }: { dados: DadosPerfil; onSave: (dados: PerfilEditavel) => Promise<void>; onFoto: (arquivo: File | null) => Promise<void> }) {
  const [salvando, setSalvando] = useState(false);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const trocarFoto = async (arquivo: File | null) => {
    setEnviandoFoto(true);
    await onFoto(arquivo);
    setEnviandoFoto(false);
  };
  const salvar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const texto = (campo: string) => String(form.get(campo) ?? "").trim() || null;
    setSalvando(true);
    try {
      await onSave({ name: texto("name") ?? dados.name, celular: String(form.get("celular") ?? ""), crq: dados.quimico ? texto("crq") : dados.crq, crqState: dados.quimico ? texto("crqState") : dados.crqState, regime: dados.quimico ? (texto("regime") as "pf" | "pj" | null) : dados.regime });
    } finally {
      setSalvando(false);
    }
  };
  return (
    <section className="profile-grid">
      <article className="panel profile-card">
        <Avatar className="xlarge" foto={dados.foto} iniciais={iniciaisDe(dados.name) || "RT"} />
        <h2>{dados.name}</h2><p>{dados.papel}</p>
        {dados.quimico && dados.crq && <span className="verified"><ShieldCheck size={15} /> CRQ {dados.crq}</span>}
        <div className="foto-acoes">
          <label className={`button secondary ${enviandoFoto ? "disabled" : ""}`}>
            <Camera size={16} /> {enviandoFoto ? "Enviando..." : dados.foto ? "Trocar foto" : "Adicionar foto"}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={enviandoFoto} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void trocarFoto(f); }} />
          </label>
          {dados.foto && !enviandoFoto && <button type="button" className="button ghost" onClick={() => void trocarFoto(null)}>Remover foto</button>}
          <small>JPG, PNG ou WebP. A foto é cortada em quadrado, pelo centro.</small>
        </div>
      </article>
      <form className="panel settings-form" onSubmit={salvar}>
        <PanelHeader title={dados.quimico ? "Dados profissionais" : "Dados da conta"} subtitle={dados.quimico ? "Informações usadas em relatórios e documentos" : "Nome e contato da conta"} />
        <div className="form-grid">
          <Field label="Nome completo"><input name="name" defaultValue={dados.name} required /></Field>
          <Field label="E-mail"><input defaultValue={dados.email} disabled /></Field>
          <Field label="Celular (WhatsApp)"><input name="celular" type="tel" inputMode="tel" autoComplete="tel-national" defaultValue={formatarCelular(dados.celular)} placeholder="(11) 98765-4321" /></Field>
          {dados.quimico && <Field label="Número CRQ"><input name="crq" defaultValue={dados.crq ?? ""} /></Field>}
          {dados.quimico && <Field label="Estado do registro"><input name="crqState" defaultValue={dados.crqState ?? ""} maxLength={2} placeholder="SP" /></Field>}
          {dados.quimico && (
            <Field label="Como você recebe pela RT">
              <select name="regime" defaultValue={dados.regime ?? ""}>
                <option value="">Ainda não informei</option>
                <option value="pf">No meu CPF (autônomo, pessoa física)</option>
                <option value="pj">Pela minha empresa (CNPJ, pessoa jurídica)</option>
              </select>
            </Field>
          )}
        </div>
        <div className="form-actions"><button className="button primary" type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar alterações"}</button></div>
      </form>
    </section>
  );
}
