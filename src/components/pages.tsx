import { Activity, AlertTriangle, Bell, Briefcase, Building2, CalendarClock, Camera, Check, CheckCircle2, ClipboardCheck, FileText, Hourglass, MessageSquareText, Paperclip, Plus, Repeat, Search, Send, ShieldCheck } from "lucide-react";
import { abrirFicha } from "../lib/rotas";
import { nomeCliente, pendencias, resumoServicos, rtEmVigor } from "../lib/portal";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { Avatar, Empty, Field, PanelHeader } from "./primitives";
import { supabase } from "../lib/supabase";
import { termoDaUrl } from "../lib/rotas";
import { checklistItems } from "../data/mock";
import { etapaCrq } from "../lib/comunicacao-crq";
import type { Alert, Cliente, Page, Projeto, RT, TechnicalAction, TipoServico } from "../types";
export type { AcoesRt } from "../lib/acoes-rt";
import { formatarCelular } from "../../supabase/functions/_shared/celular";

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

  const stats = [
    { label: "Clientes ativos", value: clientesAtivos.length, detail: `${comServico.size} com serviço ativo${emProspeccao ? ` · ${emProspeccao} em prospecção` : ""}`, icon: Building2, tone: "blue" },
    { label: "Serviços ativos", value: recorrentes + naoRecorrentes, detail: `${recorrentes} ${recorrentes === 1 ? "recorrente" : "recorrentes"} · ${naoRecorrentes} ${naoRecorrentes === 1 ? "não recorrente" : "não recorrentes"}`, icon: Briefcase, tone: "green" },
    { label: "Recorrente por mês", value: reais(resumo.recorrenteMensal), detail: semValor ? `${semValor} ${semValor === 1 ? "serviço" : "serviços"} sem valor informado` : `${recorrentes} ${recorrentes === 1 ? "serviço recorrente" : "serviços recorrentes"}`, icon: Repeat, tone: "blue" },
    { label: "Em andamento", value: reais(resumo.emAndamento), detail: [`${resumo.andamentoAtivos} ${resumo.andamentoAtivos === 1 ? "serviço não recorrente" : "serviços não recorrentes"}`, resumo.travados ? `${resumo.travados} ${resumo.travados === 1 ? "travado" : "travados"}` : null, resumo.atrasados ? `${resumo.atrasados} ${resumo.atrasados === 1 ? "atrasado" : "atrasados"}` : null].filter(Boolean).join(" · "), icon: Hourglass, tone: "amber" },
  ];
  const ICONE = { travado: AlertTriangle, crq: Send, etapa: CalendarClock, prazo: CalendarClock, termino: CalendarClock, proposta: FileText } as const;
  return (
    <>
      <section className="stat-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return <article className="stat-card" key={stat.label}><div className={`stat-icon ${stat.tone}`}><Icon size={21} /></div><span>{stat.label}</span><strong>{stat.value}</strong><small>{stat.detail}</small></article>;
        })}
      </section>
      <section className="dashboard-grid">
        <article className="panel attention-panel dash-fazer">
          <PanelHeader title="O que fazer agora" subtitle="Travados, comunicação ao CRQ, prazos da semana, propostas sem resposta e o que termina em 30 dias" />
          <div className="attention-list">
            {fazer.length === 0 && <p className="dash-vazio">Nada pendente: nenhum serviço travado, prazo nesta semana ou comunicação ao CRQ.</p>}
            {fazer.slice(0, 8).map((item) => {
              const Icon = ICONE[item.tipo];
              return (
                <button type="button" className="dash-link" key={item.chave} disabled={!item.servicoId} onClick={() => item.servicoId && abrirFicha("servicos", item.servicoId)}>
                  <span className={`alert-symbol ${item.urgente ? "danger" : "warning"}`}><Icon size={17} /></span>
                  <span><b>{item.titulo}</b><small>{item.detalhe}</small></span>
                </button>
              );
            })}
            {fazer.length > 8 && <p className="dash-vazio">E mais {fazer.length - 8} {fazer.length - 8 === 1 ? "item" : "itens"}: veja em Serviços.</p>}
          </div>
        </article>
        <article className="panel">
          <PanelHeader title="Serviços por tipo" subtitle="Ativos agora" />
          <ul className="dash-tipos">
            {porTipo.length === 0 && <li className="dash-vazio">Nenhum serviço ativo.</li>}
            {porTipo.map(({ tipo, n }) => (
              <li key={tipo.id}><span>{tipo.nome}</span><b>{n}</b><i style={{ width: `${Math.round((n / maior) * 100)}%` }} /></li>
            ))}
          </ul>
        </article>
        <article className="panel">
          <PanelHeader title="Honorários" subtitle={`${new Date().toLocaleDateString("pt-BR", { month: "long" })} de ${new Date().getFullYear()}`} />
          <dl className="dash-numeros">
            <div><dt>Recebido no mês</dt><dd>{financeiro ? reais(financeiro.recebidoMes) : "—"}</dd></div>
            <div><dt>A receber até o fim do mês</dt><dd>{financeiro ? reais(financeiro.aReceberMes) : "—"}</dd></div>
            <div className={financeiro?.atrasados ? "alerta" : ""}><dt>Em atraso</dt><dd>{financeiro ? (financeiro.atrasados ? `${reais(financeiro.atrasadoValor)} (${financeiro.atrasados})` : "Nenhum") : "—"}</dd></div>
            <div><dt>Recebido no ano</dt><dd>{financeiro ? reais(financeiro.recebidoAno) : "—"}</dd></div>
          </dl>
        </article>
        <article className="panel">
          <PanelHeader title="Diário técnico" subtitle="Últimos 30 dias" />
          <dl className="dash-numeros">
            <div><dt>Registros</dt><dd>{recentes.length}</dd></div>
            <div><dt>Último registro</dt><dd>{ultimo ? `${ultimo.company} · ${ultimo.dataIso ? new Date(ultimo.dataIso).toLocaleDateString("pt-BR") : ultimo.date}` : "Nenhum ainda"}</dd></div>
            <div className={semRegistro.length ? "alerta" : ""}><dt>Clientes com serviço ativo sem registro</dt><dd>{semRegistro.length}</dd></div>
          </dl>
          {semRegistro.length > 0 && <p className="dash-dica"><FileText size={15} /> {semRegistro.slice(0, 3).map((c) => nomeCliente(c)).join(", ")}{semRegistro.length > 3 ? ` e mais ${semRegistro.length - 3}` : ""}</p>}
        </article>
      </section>
    </>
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
          <li><b>Na sua Google Agenda</b><small>Vencimentos com lembrete 28 e 7 dias antes, honorários e carnê-leão.</small><button className="button secondary" onClick={() => onNavigate("perfil")}>Conectar ou ver a agenda</button></li>
          <li><b>Radar regulatório</b><small>Novidades do CFQ, CRQ, CONAMA, MMA e Ibama.</small><button className="button ghost" onClick={() => onNavigate("radar")}>Abrir o radar</button></li>
        </ul>
      </aside>
    </section>
  );
}

const PERIODOS: Array<[string, string, number | null]> = [["30", "Últimos 30 dias", 30], ["90", "Últimos 90 dias", 90], ["365", "Últimos 12 meses", 365], ["tudo", "Todo o histórico", null]];

export function TechnicalDiary({ actions, onNew, quimico }: { actions: TechnicalAction[]; onNew: () => void; quimico: { nome: string; crq: string | null } }) {
  const [busca, setBusca] = useState(termoDaUrl);
  const [periodo, setPeriodo] = useState("tudo");
  const dias = PERIODOS.find(([id]) => id === periodo)?.[2] ?? null;
  const limite = dias ? Date.now() - dias * 86_400_000 : null;
  const termo = busca.trim().toLowerCase();
  const visiveis = actions.filter((a) =>
    (!limite || !a.dataIso || new Date(a.dataIso).getTime() >= limite) &&
    (!termo || `${a.company} ${a.category} ${a.description}`.toLowerCase().includes(termo)));
  const ultimos30 = actions.filter((a) => a.dataIso && new Date(a.dataIso).getTime() >= Date.now() - 30 * 86_400_000).length;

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
    estilo.textContent = "body{font:14px/1.55 Georgia,serif;max-width:760px;margin:40px auto;color:#111}h1{font-size:22px;margin:0 0 4px}.meta{color:#555;margin:0 0 24px}article{border-top:1px solid #ccc;padding:12px 0;break-inside:avoid}article b{display:block}small{color:#555}";
    d.head.appendChild(estilo);
    const h1 = d.createElement("h1"); h1.textContent = "Diário técnico"; d.body.appendChild(h1);
    const meta = d.createElement("p"); meta.className = "meta";
    meta.textContent = `${quimico.nome}${quimico.crq ? ` · CRQ ${quimico.crq}` : ""} · ${PERIODOS.find(([id]) => id === periodo)?.[1]}${termo ? ` · busca "${busca.trim()}"` : ""} · ${visiveis.length} registros · emitido em ${new Date().toLocaleString("pt-BR")}`;
    d.body.appendChild(meta);
    for (const a of visiveis) {
      const art = d.createElement("article");
      const t = d.createElement("b"); t.textContent = `${a.date} · ${a.company} · ${a.category}`;
      const p = d.createElement("p"); p.textContent = a.description;
      art.append(t, p);
      if (a.evidence) { const ev = d.createElement("small"); ev.textContent = `Evidências: ${(a.anexos ?? []).map((x) => x.name).join(", ") || a.evidence}`; art.append(ev); }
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
          <button className="button primary so-celular" onClick={onNew}><Plus size={17} /> Registrar ação</button>
        </div>
        {visiveis.length === 0 && <p className="table-empty">{actions.length ? "Nenhum registro com esse filtro." : "Nenhuma ação registrada ainda."}</p>}
        <div className="timeline">
          {visiveis.map((action) => (
            <div className="timeline-item" key={action.id}>
              <span className="timeline-icon"><Activity size={18} /></span>
              <div className="timeline-card">
                <div><span className="category">{action.category}</span><time>{action.date}</time></div>
                <h3>{action.company}</h3><p>{action.description}</p>
                {action.anexos && action.anexos.length > 0
                  ? <span className="evidence">{action.anexos.map((x) => <button key={x.path} type="button" onClick={() => void abrirAnexo(x.path)}><Paperclip size={14} /> {x.name}</button>)}</span>
                  : action.evidence > 0 && <span className="evidence"><Paperclip size={15} /> {action.evidence} {action.evidence === 1 ? "evidência" : "evidências"}</span>}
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
