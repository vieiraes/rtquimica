// Página "Diário e agenda": /agenda (calendário: Semana, Mês, Lista e, no celular, Dia) e /diario (Diário técnico).
// Itens: prazos do sistema, compromissos e registros do diário (src/lib/agenda.ts). docs/PLANO_AGENDA.md, fases 1 e 2
// (ao abrir, traz o que mudou no Google Agenda antes de mostrar).
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { BookOpen, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { AcoesDaPagina, AlternanciaVisao } from "./erp";
import { Field, MenuAcoes, Modal } from "./primitives";
import { confirmar } from "./confirmar";
import { TechnicalDiary } from "./pages";
import { AcessoNotificacoes } from "./notificacoes";
import type { Movimento } from "./agenda-calendario";
import { abrirFicha, navegar, ROTAS } from "../lib/rotas";
import { supabase } from "../lib/supabase";
import { diasEntre, nomeCliente } from "../lib/portal";
import {
  alvoDaUrl, andarPeriodo, avisoDaSincronizacao, compromissoMovido, diaDeBrasilia, horaDeBrasilia, horarioDoItem, intervaloDaVisao, itensDaAgenda, LEMBRETES, listaPorDia,
  periodoDoFormulario, ROTULO_TIPO_COMPROMISSO, somarDias, ROTULO_TIPO_ITEM, rotuloDoDia, rotuloDoPeriodo, rotuloLembrete, textoMudancaDePrazo, TIPOS_AGENDA,
  TIPOS_COMPROMISSO, lerDoGoogle, urlDaVisao, visaoDaUrl, type HonorarioDaAgenda, type ItemAgenda, type VisaoAgenda,
} from "../lib/agenda";
import type { Portal } from "../lib/portal-dados";
import type { Compromisso, CompromissoPayload, Projeto, RT, TechnicalAction, TipoCompromisso } from "../types";
import "../styles/agenda.css";

const CalendarioAgenda = lazy(() => import("./agenda-calendario"));

const CELULAR = "(max-width: 600px)";
const ehCelular = () => typeof window !== "undefined" && window.matchMedia?.(CELULAR).matches === true;

function useCelular() {
  const [celular, setCelular] = useState(ehCelular);
  useEffect(() => {
    const m = window.matchMedia?.(CELULAR);
    if (!m) return;
    const mudar = () => setCelular(m.matches);
    m.addEventListener("change", mudar);
    return () => m.removeEventListener("change", mudar);
  }, []);
  return celular;
}

/** Honorários a receber de quem está logado (o Financeiro é pessoal: o RLS só devolve os do próprio químico) */
function useHonorarios() {
  const [lista, setLista] = useState<HonorarioDaAgenda[]>([]);
  useEffect(() => {
    if (!supabase) return;
    void supabase.from("financial_entries").select("id, payer_name, description, amount_cents, due_date, paid_on").eq("kind", "receita").is("paid_on", null)
      .then(({ data }) => setLista((data ?? []).map((h) => ({ id: h.id, pagador: h.payer_name, descricao: h.description, valor: h.amount_cents, vencimento: h.due_date, recebidoEm: h.paid_on }))));
  }, []);
  return lista;
}

/** Nomes da equipe, para mostrar de quem é o compromisso de outra pessoa */
function useNomesDaEquipe(tenantId: string | undefined) {
  const [nomes, setNomes] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!supabase || !tenantId) return;
    void supabase.from("profiles").select("id, name").eq("tenant_id", tenantId)
      .then(({ data }) => setNomes(Object.fromEntries((data ?? []).map((p) => [p.id, p.name ?? "Químico da equipe"]))));
  }, [tenantId]);
  return nomes;
}

const ROTULO_VISAO: Record<VisaoAgenda, string> = { dia: "Dia", semana: "Semana", mes: "Mês", lista: "Lista", diario: "Diário técnico" };
const dataBr = (dia: string) => dia.slice(0, 10).split("-").reverse().join("/");

export interface PropsAgenda {
  page: "agenda" | "acoes";
  portal: Portal;
  rts: RT[];
  actions: TechnicalAction[];
  /** Serviços sem o da RT (a RT entra pelos dados dela) */
  projetos: Projeto[];
  userId?: string;
  tenantId?: string;
  titular: boolean;
  /** Recebe no CPF: o carnê-leão entra na agenda */
  carneLeao: boolean;
  quimico: { nome: string; crq: string | null };
  showToast: (m: string) => void;
  /** Abre "Registrar ação técnica" (vazio ou já preenchido a partir de um compromisso) */
  onRegistrar: (compromisso?: Compromisso) => void;
  /** Abre "Acrescentar correção" para um registro do diário */
  onCorrigir?: (original: TechnicalAction) => void;
  /** Registro automático no histórico do serviço (mudança de prazo arrastando) */
  onHistorico: (dados: { clienteId: string; projetoId: string; descricao: string }) => Promise<void>;
  /** Recarrega os dados depois que a leitura do Google Agenda mudou algo (compromissos, prazos, histórico) */
  onAtualizadoPeloGoogle?: () => Promise<void>;
}

export function Agenda(props: PropsAgenda) {
  const { page, portal, rts, actions, projetos, userId, tenantId, titular, carneLeao, quimico, showToast, onRegistrar, onCorrigir, onHistorico, onAtualizadoPeloGoogle } = props;
  const celular = useCelular();
  const [visao, setVisao] = useState<VisaoAgenda>(() => visaoDaUrl(window.location.pathname, window.location.search, ehCelular()));
  const hoje = diaDeBrasilia(Date.now());
  const [dia, setDia] = useState(hoje);
  const [aberto, setAberto] = useState<ItemAgenda | null>(null);
  const [formulario, setFormulario] = useState<{ compromisso?: Compromisso; dia?: string; hora?: string | null } | null>(null);
  const [desfazer, setDesfazer] = useState<{ texto: string; fazer: () => Promise<void> } | null>(null);
  const honorarios = useHonorarios();
  const nomes = useNomesDaEquipe(tenantId);
  const portalRef = useRef(portal);
  portalRef.current = portal;

  // /diario ↔ /agenda pelo menu, pelo voltar do navegador ou pela busca: a visão segue a URL
  useEffect(() => {
    const seguirUrl = () => setVisao(visaoDaUrl(window.location.pathname, window.location.search, ehCelular()));
    seguirUrl();
    window.addEventListener("popstate", seguirUrl);
    return () => window.removeEventListener("popstate", seguirUrl);
  }, [page]);
  // Link de lembrete push (/agenda?dia=…&abrir=<item>): mostra o dia do item e abre os detalhes dele quando ele aparece
  const alvoAbrir = useRef<string | null>(null);
  useEffect(() => {
    const seguirAlvo = () => {
      const alvo = alvoDaUrl(window.location.search);
      if (!alvo) return;
      if (alvo.dia) setDia(alvo.dia);
      alvoAbrir.current = alvo.abrir;
      // Sai da URL: recarregar a página não reabre o item
      if (!alvo.abrir) window.history.replaceState(null, "", urlDaVisao(visaoDaUrl(window.location.pathname, window.location.search, ehCelular()), ehCelular()));
    };
    seguirAlvo();
    window.addEventListener("popstate", seguirAlvo);
    return () => window.removeEventListener("popstate", seguirAlvo);
  }, [page]);
  // Visão Dia é do celular: no computador vira Semana
  useEffect(() => { if (!celular && visao === "dia") setVisao("semana"); }, [celular, visao]);

  useEffect(() => {
    if (!desfazer) return;
    const t = window.setTimeout(() => setDesfazer(null), 8000);
    return () => window.clearTimeout(t);
  }, [desfazer]);

  // Última visão do calendário, para a aba Agenda voltar a ela depois do Diário técnico
  const ultimaVisao = useRef<VisaoAgenda | null>(null);
  useEffect(() => { if (visao !== "diario") ultimaVisao.current = visao; }, [visao]);

  // Ao abrir: traz o que mudou no Google Agenda (compromissos e prazos) e, se mudou algo, recarrega e avisa
  const recarregarRef = useRef(onAtualizadoPeloGoogle);
  recarregarRef.current = onAtualizadoPeloGoogle;
  const avisarRef = useRef(showToast);
  avisarRef.current = showToast;
  useEffect(() => {
    let aberta = true;
    void lerDoGoogle().then(async (resultado) => {
      const aviso = avisoDaSincronizacao(resultado);
      if (!aberta || !aviso) return;
      await recarregarRef.current?.();
      if (aberta) avisarRef.current(aviso);
    });
    return () => { aberta = false; };
  }, []);

  const trocarVisao = (v: VisaoAgenda) => {
    setVisao(v);
    const url = urlDaVisao(v, celular);
    if ((v === "diario") !== (page === "acoes")) navegar(url);
    else window.history.replaceState(null, "", url);
  };

  const podeMexer = (c: Compromisso) => titular || !userId || c.responsavelId === userId;
  const { de, ate } = intervaloDaVisao(visao === "diario" ? "dia" : visao, dia);
  const itens = useMemo(() => itensDaAgenda({
    rts, projetos, clientes: portal.clientes, compromissos: portal.compromissos, acoes: actions, honorarios, carneLeao,
    // Uma folga de uma semana para os lados: o mês mostra dias do mês vizinho
    de: andarPeriodo("semana", de, -1), ate: andarPeriodo("semana", ate, 1), hoje, podeMexer,
  }), [rts, projetos, portal.clientes, portal.compromissos, actions, honorarios, carneLeao, de, ate, hoje, titular, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!alvoAbrir.current) return;
    const item = itens.find((i) => i.id === alvoAbrir.current);
    if (!item) return;
    alvoAbrir.current = null;
    setAberto(item);
    window.history.replaceState(null, "", urlDaVisao(visao, celular));
  }, [itens, visao, celular]);

  const tentar = async (fazer: () => Promise<void>, ok?: string) => {
    try { await fazer(); if (ok) showToast(ok); return true; } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui salvar."); return false; }
  };

  const compromissoDe = (it: ItemAgenda) => portal.compromissos.find((c) => c.id === it.compromissoId);

  /** Arrastar no calendário: compromisso muda na hora (com Desfazer); prazo de etapa ou do serviço pede confirmação e vai para o histórico */
  const mover = async (it: ItemAgenda, para: Movimento): Promise<boolean> => {
    if (it.tipo === "compromisso") {
      const c = compromissoDe(it);
      if (!c) return false;
      const novo = compromissoMovido(c, para);
      const antes = { inicio: c.inicio, fim: c.fim, diaInteiro: c.diaInteiro };
      const quando = novo.diaInteiro ? rotuloDoDia(diaDeBrasilia(novo.inicio)) : `${rotuloDoDia(diaDeBrasilia(novo.inicio))}, ${horaDeBrasilia(novo.inicio).slice(11, 16)}`;
      return tentar(async () => {
        await portal.mudarCompromisso(c.id, novo);
        setDesfazer({ texto: `Compromisso movido para ${quando}.`, fazer: () => portalRef.current.mudarCompromisso(c.id, antes) });
      });
    }
    const novoDia = para.inicio.slice(0, 10);
    const projeto = portal.projetos.find((p) => p.id === it.servicoId);
    if (!projeto || novoDia === it.inicio) return false;
    if (it.tipo === "etapa") {
      const etapa = projeto.etapas.find((e) => e.id === it.etapaId);
      if (!etapa) return false;
      if (!(await confirmar({ titulo: `Mudar o prazo da etapa para ${dataBr(novoDia)}?`, texto: `"${etapa.nome}" (${projeto.titulo}). A mudança fica no histórico do serviço.`, acao: "Mudar prazo" }))) return false;
      return tentar(async () => {
        await portal.editarEtapa(etapa, { prazo: novoDia });
        await onHistorico({ clienteId: projeto.clienteId, projetoId: projeto.id, descricao: textoMudancaDePrazo({ tipo: "etapa", nome: etapa.nome, de: etapa.prazo, para: novoDia }) });
      }, "Prazo da etapa mudado e registrado no histórico do serviço.");
    }
    if (it.tipo === "prazo") {
      if (novoDia < projeto.inicio) { showToast("O prazo não pode ser antes do início do serviço."); return false; }
      if (!(await confirmar({ titulo: `Mudar o prazo do serviço para ${dataBr(novoDia)}?`, texto: `"${projeto.titulo}". A mudança fica no histórico do serviço.`, acao: "Mudar prazo" }))) return false;
      return tentar(async () => {
        await portal.editarProjeto(projeto.id, {
          clienteId: projeto.clienteId, servicoId: projeto.servicoId, recorrente: projeto.recorrente, titulo: projeto.titulo, valor: projeto.valor, cobranca: projeto.cobranca,
          inicio: projeto.inicio, prazo: novoDia, observacoes: projeto.observacoes, escopo: projeto.escopo, condicoes: projeto.condicoes, validade: projeto.validade,
        });
        await onHistorico({ clienteId: projeto.clienteId, projetoId: projeto.id, descricao: textoMudancaDePrazo({ tipo: "prazo", nome: projeto.titulo, de: projeto.prazo, para: novoDia }) });
      }, "Prazo do serviço mudado e registrado no histórico.");
    }
    return false;
  };

  const marcarFeito = (c: Compromisso) => void tentar(() => portal.mudarCompromisso(c.id, { status: "done" }), "Compromisso marcado como feito.");
  const cancelar = async (c: Compromisso) => {
    if (!(await confirmar({ titulo: "Cancelar o compromisso?", texto: `"${c.titulo}" sai da agenda (e da sua Google Agenda, se estiver conectada).`, acao: "Cancelar compromisso", perigo: true }))) return;
    if (await tentar(() => portal.mudarCompromisso(c.id, { status: "canceled" }), "Compromisso cancelado.")) setAberto(null);
  };

  /** Ações de um item: as mesmas no painel de detalhes e no menu ⋮ da Lista */
  const acoesDo = (it: ItemAgenda): Array<{ texto: string; perigo?: boolean; fazer: () => void }> => {
    const c = it.tipo === "compromisso" ? compromissoDe(it) : undefined;
    if (c) {
      const mexe = podeMexer(c);
      return [
        ...(!c.acaoId ? [{ texto: "Registrar no diário", fazer: () => { setAberto(null); onRegistrar(c); } }] : []),
        ...(mexe && c.status === "scheduled" ? [{ texto: "Marcar como feito", fazer: () => { setAberto(null); marcarFeito(c); } }] : []),
        ...(mexe ? [{ texto: "Editar", fazer: () => { setAberto(null); setFormulario({ compromisso: c }); } }] : []),
        ...(c.projetoId ? [{ texto: "Abrir o serviço", fazer: () => abrirFicha("servicos", c.projetoId) }] : c.clienteId ? [{ texto: "Abrir o cliente", fazer: () => abrirFicha("clientes", c.clienteId) }] : []),
        ...(mexe ? [{ texto: "Cancelar compromisso", perigo: true, fazer: () => void cancelar(c) }] : []),
      ];
    }
    if (it.tipo === "honorario" || it.tipo === "carne-leao") return [{ texto: "Abrir o Financeiro", fazer: () => navegar(ROTAS.financeiro) }];
    if (it.tipo === "registro") {
      return [
        { texto: "Ver no Diário técnico", fazer: () => { setAberto(null); trocarVisao("diario"); } },
        ...(it.clienteId ? [{ texto: "Abrir o cliente", fazer: () => abrirFicha("clientes", it.clienteId ?? null) }] : []),
      ];
    }
    return [
      ...(it.servicoId ? [{ texto: it.tipo === "vigencia" || it.tipo === "crq" ? "Abrir a RT" : "Abrir o serviço", fazer: () => abrirFicha("servicos", it.servicoId ?? null) }] : []),
      ...(it.clienteId ? [{ texto: "Abrir o cliente", fazer: () => abrirFicha("clientes", it.clienteId ?? null) }] : []),
    ];
  };

  const calendario = visao === "semana" || visao === "mes" || visao === "dia";
  const opcoes = (celular ? ["dia", "semana", "mes", "lista"] : ["semana", "mes", "lista"]) as VisaoAgenda[];
  // Duas abas grandes: Agenda (calendário) e Diário técnico; a Agenda volta à última visão usada
  const noDiario = visao === "diario";
  const abrirAgenda = () => trocarVisao(ultimaVisao.current ?? (celular ? "dia" : "semana"));

  return (
    <section className="agenda">
      <AcoesDaPagina>
        <AcessoNotificacoes showToast={showToast} />
        <button type="button" className="button secondary" onClick={() => onRegistrar()} aria-label="Registrar ação"><Plus size={17} /> <span className="ag-rotulo-longo">Registrar ação</span><span className="ag-rotulo-curto">Registrar</span></button>
        <button type="button" className="button primary" onClick={() => setFormulario({ dia: dia < hoje ? hoje : dia })}><CalendarPlus size={17} /> <span className="ag-rotulo-longo">Novo compromisso</span><span className="ag-rotulo-curto">Novo</span></button>
      </AcoesDaPagina>
      <div className="ag-abas" role="tablist" aria-label="Diário e agenda">
        <button type="button" role="tab" aria-selected={!noDiario} className={noDiario ? "" : "ativa"} onClick={() => noDiario && abrirAgenda()}><CalendarDays size={18} /> Agenda</button>
        <button type="button" role="tab" aria-selected={noDiario} className={noDiario ? "ativa" : ""} onClick={() => !noDiario && trocarVisao("diario")}><BookOpen size={18} /> Diário técnico</button>
      </div>
      {!noDiario && <div className="ag-barra">
        {(
          <div className="ag-periodo">
            <button type="button" className="icon-button" onClick={() => setDia(andarPeriodo(visao, dia, -1))} aria-label="Período anterior"><ChevronLeft size={18} /></button>
            <button type="button" className="button secondary ag-hoje" onClick={() => setDia(hoje)}>Hoje</button>
            <button type="button" className="icon-button" onClick={() => setDia(andarPeriodo(visao, dia, 1))} aria-label="Próximo período"><ChevronRight size={18} /></button>
            <h2 className="ag-rotulo" aria-live="polite">{rotuloDoPeriodo(visao, dia)}</h2>
          </div>
        )}
        <AlternanciaVisao rotulo="Visão da agenda" valor={visao} onChange={trocarVisao} opcoes={opcoes.map((id) => ({ id, rotulo: ROTULO_VISAO[id] }))} />
      </div>}

      {visao === "diario" && <TechnicalDiary actions={actions} quimico={quimico} onCorrigir={onCorrigir} />}

      {calendario && (
        <div className="panel ag-painel">
          <Suspense fallback={<p className="ag-carregando">Abrindo o calendário...</p>}>
            <CalendarioAgenda visao={visao} dia={dia} itens={itens} celular={celular} onClicar={setAberto} onMover={mover}
              onNovo={(d, hora) => setFormulario({ dia: d, hora })} />
          </Suspense>
        </div>
      )}

      {visao === "lista" && <ListaAgenda itens={listaPorDia(itens, de, ate)} hoje={hoje} acoesDo={acoesDo} onAbrir={setAberto} />}

      {visao !== "diario" && (
        <ul className="ag-legenda" aria-label="Legenda">
          {TIPOS_AGENDA.filter((t) => t.tipo !== "carne-leao" || carneLeao).map((t) => <li key={t.tipo}><i className={`ag-cor ag-${t.tipo}`} />{t.rotulo}</li>)}
        </ul>
      )}

      {aberto && (
        <DetalhesDoItem item={aberto} compromisso={compromissoDe(aberto)} portal={portal} nomes={nomes} userId={userId} acoes={acoesDo(aberto)} onClose={() => setAberto(null)} />
      )}
      {formulario && (
        <CompromissoModal
          portal={portal}
          compromisso={formulario.compromisso}
          diaInicial={formulario.dia ?? hoje}
          horaInicial={formulario.hora ?? null}
          onClose={() => setFormulario(null)}
          onSalvar={async (dados) => {
            const editando = formulario.compromisso;
            if (await tentar(async () => { await portal.salvarCompromisso(dados, editando?.id); }, editando ? "Compromisso atualizado." : "Compromisso criado.")) {
              setFormulario(null);
              setDia(diaDeBrasilia(dados.inicio));
            }
          }}
        />
      )}
      {desfazer && (
        <div className="ag-desfazer" role="status">
          <span>{desfazer.texto}</span>
          <button type="button" onClick={() => { const d = desfazer; setDesfazer(null); void tentar(d.fazer, "Desfeito."); }}>Desfazer</button>
        </div>
      )}
    </section>
  );
}

/** Lista: o que vem pela frente, agrupado por dia (como a Programação do Google Agenda), com o menu ⋮ em cada item */
function ListaAgenda({ itens, hoje, acoesDo, onAbrir }: { itens: Array<{ dia: string; itens: ItemAgenda[] }>; hoje: string; acoesDo: (it: ItemAgenda) => Array<{ texto: string; perigo?: boolean; fazer: () => void }>; onAbrir: (it: ItemAgenda) => void }) {
  if (!itens.length) return <div className="panel ag-lista"><p className="ag-vazio">Nada marcado neste período.</p></div>;
  return (
    <div className="panel ag-lista" role="list" aria-label="Lista da agenda">
      {itens.map(({ dia, itens: doDia }) => (
        <section key={dia} className="ag-lista-dia" role="listitem" aria-label={rotuloDoDia(dia)}>
          <h3 className={`ag-lista-cab${dia === hoje ? " hoje" : ""}`}>{rotuloDoDia(dia)}{dia === hoje && <span> · hoje</span>}</h3>
          <ul>
            {doDia.map((it) => (
              <li key={`${dia}-${it.id}`} className={`ag-lista-linha${it.vencido ? " vencido" : ""}${it.feito && it.tipo === "compromisso" ? " feito" : ""}`}>
                <button type="button" className="ag-lista-abrir" onClick={() => onAbrir(it)}>
                  <span className={`ag-lista-hora${it.diaInteiro ? " dia-inteiro" : ""}`}>{horarioDoItem(it)}</span>
                  <i className={`ag-cor ag-${it.tipo}`} aria-hidden />
                  <span className="ag-lista-texto">
                    <b>{it.titulo}</b>
                    <small>{[ROTULO_TIPO_ITEM[it.tipo], it.detalhe].filter(Boolean).join(" · ")}{it.vencido ? " · vencido" : ""}{it.feito && it.tipo === "compromisso" ? " · feito" : ""}</small>
                  </span>
                </button>
                <MenuAcoes rotulo={it.titulo} acoes={[{ texto: "Mais detalhes", fazer: () => onAbrir(it) }, ...acoesDo(it)]} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Painel de detalhes do item: o que é, quando, de quem e as ações conforme o tipo */
function DetalhesDoItem({ item, compromisso, portal, nomes, userId, acoes, onClose }: {
  item: ItemAgenda; compromisso?: Compromisso; portal: Portal; nomes: Record<string, string>; userId?: string;
  acoes: Array<{ texto: string; perigo?: boolean; fazer: () => void }>; onClose: () => void;
}) {
  const cliente = item.clienteId ? portal.clientes.find((c) => c.id === item.clienteId) : undefined;
  const servico = item.servicoId ? portal.projetos.find((p) => p.id === item.servicoId) : undefined;
  const dia = item.inicio.slice(0, 10);
  const quando = `${rotuloDoDia(dia)} de ${dia.slice(0, 4)}${item.diaInteiro ? "" : `, ${horarioDoItem(item)}`}`;
  const linhas: Array<[string, string]> = [
    ["Quando", quando],
    ...(cliente ? [["Cliente", nomeCliente(cliente)] as [string, string]] : []),
    ...(servico && !item.titulo.includes(servico.titulo) ? [["Serviço", servico.titulo] as [string, string]] : []),
    ...(compromisso?.local ? [["Local", compromisso.local] as [string, string]] : []),
    ...(compromisso ? [["Status", compromisso.status === "done" ? (compromisso.acaoId ? "Feito, registrado no diário" : "Feito") : "Agendado"] as [string, string]] : []),
    ...(compromisso ? [["Lembretes", compromisso.lembretes.length ? compromisso.lembretes.map(rotuloLembrete).join(", ") : "Nenhum"] as [string, string]] : []),
    ...(compromisso && userId && compromisso.responsavelId !== userId ? [["Responsável", nomes[compromisso.responsavelId] ?? "Outra pessoa da equipe"] as [string, string]] : []),
    ...(compromisso?.observacoes ? [["Observações", compromisso.observacoes] as [string, string]] : []),
    ...(!compromisso && item.detalhe && item.tipo !== "compromisso" ? [["Detalhe", item.detalhe] as [string, string]] : []),
    ...(item.vencido ? [["Prazo", "Vencido"] as [string, string]] : []),
  ];
  const principal = acoes.find((a) => !a.perigo);
  const outras = acoes.filter((a) => a !== principal);
  return (
    <Modal title={item.titulo} subtitle={compromisso ? ROTULO_TIPO_COMPROMISSO[compromisso.tipo] : ROTULO_TIPO_ITEM[item.tipo]} onClose={onClose}>
      <div className="ag-detalhes">
        <dl>{linhas.map(([rotulo, valor]) => <div key={rotulo} className={rotulo === "Prazo" ? "vencido" : ""}><dt>{rotulo}</dt><dd>{valor}</dd></div>)}</dl>
        {item.arrastavel && item.tipo !== "compromisso" && <p className="ag-dica">Para mudar o prazo, arraste para outro dia no calendário ou mude na ficha do serviço.</p>}
        <footer>
          {outras.map((a) => <button key={a.texto} type="button" className={`button ${a.perigo ? "danger" : "secondary"}`} onClick={() => { a.fazer(); if (!a.perigo) onClose(); }}>{a.texto}</button>)}
          {principal && <button type="button" className="button primary" onClick={() => { principal.fazer(); onClose(); }}>{principal.texto}</button>}
        </footer>
      </div>
    </Modal>
  );
}

/** Novo compromisso / Editar compromisso */
function CompromissoModal({ portal, compromisso, diaInicial, horaInicial, onClose, onSalvar }: {
  portal: Portal; compromisso?: Compromisso; diaInicial: string; horaInicial: string | null; onClose: () => void; onSalvar: (dados: CompromissoPayload) => Promise<void>;
}) {
  const somarHora = (h: string, n: number) => { const [a, b] = h.split(":").map(Number); const t = Math.min(23 * 60 + 59, a * 60 + b + n); return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; };
  const [titulo, setTitulo] = useState(compromisso?.titulo ?? "");
  const [tipo, setTipo] = useState<TipoCompromisso>(compromisso?.tipo ?? "visit");
  const [clienteId, setClienteId] = useState(compromisso?.clienteId ?? "");
  const [projetoId, setProjetoId] = useState(compromisso?.projetoId ?? "");
  const [dia, setDia] = useState(compromisso ? diaDeBrasilia(compromisso.inicio) : diaInicial);
  // Último dia: o compromisso pode durar vários dias ou passar da meia-noite (comum nos que vêm do Google).
  const [diaFim, setDiaFim] = useState(compromisso ? diaDeBrasilia(compromisso.fim) : diaInicial);
  const [diaInteiro, setDiaInteiro] = useState(compromisso?.diaInteiro ?? false);
  const [horaInicio, setHoraInicio] = useState(compromisso && !compromisso.diaInteiro ? horaDeBrasilia(compromisso.inicio).slice(11, 16) : horaInicial ?? "09:00");
  const [horaFim, setHoraFim] = useState(compromisso && !compromisso.diaInteiro ? horaDeBrasilia(compromisso.fim).slice(11, 16) : somarHora(horaInicial ?? "09:00", 60));
  const [local, setLocal] = useState(compromisso?.local ?? "");
  const [observacoes, setObservacoes] = useState(compromisso?.observacoes ?? "");
  const [lembretes, setLembretes] = useState<number[]>(compromisso?.lembretes ?? [1440, 60]);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const clientes = portal.clientes.filter((c) => c.ativo || c.id === clienteId);
  const servicos = portal.projetos.filter((p) => p.clienteId === clienteId && (p.status === "active" || p.status === "proposal" || p.id === projetoId));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (salvando) return;
    const periodo = periodoDoFormulario({ dia, diaFim, diaInteiro, horaInicio, horaFim });
    if ("erro" in periodo) { setErro(periodo.erro); return; }
    if (titulo.trim().length < 2) { setErro("Escreva o título do compromisso."); return; }
    setErro("");
    setSalvando(true);
    try {
      await onSalvar({ titulo, tipo, clienteId: clienteId || null, projetoId: projetoId || null, observacoes: observacoes || null, local: local || null, inicio: periodo.inicio, fim: periodo.fim, diaInteiro, lembretes });
    } finally { setSalvando(false); }
  };

  return (
    <Modal title={compromisso ? "Editar compromisso" : "Novo compromisso"} subtitle="Visita, reunião ou treinamento, com lembrete." onClose={onClose}>
      <form onSubmit={submit} className="ag-form">
        <Field label="Título"><input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={160} placeholder="Ex.: Visita técnica mensal" required /></Field>
        <div className="form-grid">
          <Field label="Tipo">
            <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoCompromisso)}>{TIPOS_COMPROMISSO.map((t) => <option key={t} value={t}>{ROTULO_TIPO_COMPROMISSO[t]}</option>)}</select>
          </Field>
          <Field label="Cliente">
            <select value={clienteId} onChange={(e) => { setClienteId(e.target.value); setProjetoId(""); }}>
              <option value="">Sem cliente</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{nomeCliente(c)}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Serviço do cliente">
          <select value={projetoId} onChange={(e) => setProjetoId(e.target.value)} disabled={!clienteId}>
            <option value="">{clienteId ? "Nenhum serviço" : "Escolha o cliente primeiro"}</option>
            {servicos.map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}
          </select>
        </Field>
        <div className="form-grid ag-form-quando">
          <Field label="Dia"><input type="date" value={dia} onChange={(e) => {
            // Mudar o dia leva o dia final junto, mantendo quantos dias o compromisso dura.
            const novo = e.target.value;
            if (/^\d{4}-\d{2}-\d{2}$/.test(novo) && /^\d{4}-\d{2}-\d{2}$/.test(dia) && diaFim >= dia) setDiaFim(somarDias(novo, diasEntre(dia, diaFim)));
            else if (novo) setDiaFim(novo);
            setDia(novo);
          }} required /></Field>
          <Field label="Até o dia"><input type="date" value={diaFim} min={dia} onChange={(e) => setDiaFim(e.target.value)} required /></Field>
        </div>
        <label className="ag-dia-inteiro"><input type="checkbox" checked={diaInteiro} onChange={(e) => setDiaInteiro(e.target.checked)} /> Dia inteiro</label>
        {!diaInteiro && (
          <div className="form-grid">
            <Field label="Início"><input type="time" value={horaInicio} onChange={(e) => { const novo = e.target.value; if (novo && diaFim === dia && horaFim <= novo) setHoraFim(somarHora(novo, 60)); setHoraInicio(novo); }} required /></Field>
            <Field label="Fim"><input type="time" value={horaFim} onChange={(e) => setHoraFim(e.target.value)} required /></Field>
          </div>
        )}
        <Field label="Local"><input value={local} onChange={(e) => setLocal(e.target.value)} maxLength={200} placeholder="Endereço, sala ou Online" /></Field>
        <Field label="Observações"><textarea rows={3} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={2000} placeholder="O que levar, com quem falar..." /></Field>
        <fieldset className="ag-lembretes">
          <legend>Lembretes</legend>
          {LEMBRETES.map((l) => (
            <label key={l.minutos}>
              <input type="checkbox" checked={lembretes.includes(l.minutos)} onChange={(e) => setLembretes((atual) => (e.target.checked ? [...atual, l.minutos] : atual.filter((m) => m !== l.minutos)).sort((a, b) => b - a))} />
              {l.rotulo}
            </label>
          ))}
        </fieldset>
        {erro && <p className="ag-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}>{salvando ? "Salvando..." : compromisso ? "Salvar alterações" : "Salvar compromisso"}</button></footer>
      </form>
    </Modal>
  );
}
