// Financeiro (docs/UIUX.md §3.3): título → abas → período → faixa de resumo → filtros → extrato agrupado por dia.
import { Download, FileText, Paperclip, Plus, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import "../styles/financeiro.css";
import { Field, MenuAcoes, Modal } from "./primitives";
import { AcoesDaPagina, ResumoFaixa, SeletorPeriodo, nomeDoMes, type ItemResumo } from "./erp";
import { confirmar } from "./confirmar";
import { FormularioLancamento, type DadosLancamento } from "./financeiro-form";
import { supabase } from "../lib/supabase";
import { calcularCarneLeao, DESCONTO_SIMPLIFICADO, vencimentoDarf } from "../lib/impostos";
import { lancamentosDemo } from "../data/mock";
import { nomeCliente } from "../lib/portal";
import { abrirFicha, navegar, ROTAS } from "../lib/rotas";
import { CELULAR_GUARDADO } from "../../supabase/functions/_shared/celular";
import {
  agruparPorDia, avisoMesAnterior, bateBusca, CATEGORIAS, CLASSE_COBRANCA, contarHonorarios, dataBr, dataReferencia, despesasDoFiltro, doMes, hojeIso, honorariosDoFiltro, limitarGrupos,
  linkCobranca, reais, ROTULO_COBRANCA, ROTULO_ORIGEM, rotuloDoDia, semComprovante, somaValores, statusCobranca, textoAtraso,
  type FiltroDespesa, type FiltroHonorario, type Lancamento, type OrigemHonorario,
} from "../lib/financeiro";
import type { Cliente, Projeto, RT } from "../types";

export type { Lancamento } from "../lib/financeiro";

interface Linha {
  id: string;
  kind: string;
  rt_id: string | null;
  client_id: string | null;
  service_id: string | null;
  payer_type: "pf" | "pj" | null;
  payer_name: string | null;
  payer_document: string | null;
  category: string | null;
  deductible: boolean;
  description: string;
  amount_cents: number;
  withheld_tax_cents: number;
  due_date: string;
  paid_on: string | null;
  receipt_path: string | null;
}

const daLinha = (l: Linha): Lancamento => ({
  id: l.id, kind: l.kind as Lancamento["kind"], rtId: l.rt_id, clienteId: l.client_id, projetoId: l.service_id, payerType: l.payer_type, payerName: l.payer_name, payerDocument: l.payer_document,
  category: l.category, deductible: l.deductible, description: l.description, valor: l.amount_cents / 100, retido: l.withheld_tax_cents / 100,
  vencimento: l.due_date, pagoEm: l.paid_on, comprovante: l.receipt_path,
});

const mesAtual = () => hojeIso().slice(0, 7);
const LINHAS_POR_PAGINA = 50;

type Aba = "honorarios" | "despesas" | "carne" | "ir";
const ABAS: Array<[Aba, string]> = [["honorarios", "Honorários"], ["despesas", "Despesas"], ["carne", "Carnê-leão"], ["ir", "Imposto de renda"]];

type EstadoModal = { tipo: "novo"; kind: Lancamento["kind"] } | { tipo: "editar"; lancamento: Lancamento } | null;

/** Chips de filtro com a contagem de cada um */
function Chips<V extends string>({ rotulo, opcoes, valor, onChange }: { rotulo: string; opcoes: Array<{ id: V; rotulo: string; total: number }>; valor: V; onChange: (v: V) => void }) {
  return (
    <div className="fin-chips" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.id} type="button" className={`fin-chip${valor === o.id ? " ativo" : ""}`} aria-pressed={valor === o.id} onClick={() => onChange(o.id)}>
          {o.rotulo} <b>{o.total}</b>
        </button>
      ))}
    </div>
  );
}

/** Busca: campo aberto no computador; no celular fica atrás do ícone */
function BuscaLista({ valor, onChange, rotulo }: { valor: string; onChange: (v: string) => void; rotulo: string }) {
  const [aberta, setAberta] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div className={`fin-busca${aberta || valor ? " aberta" : ""}`}>
      <button type="button" className="icon-button fin-busca-icone" aria-label="Abrir a busca" onClick={() => { setAberta(true); window.setTimeout(() => campo.current?.focus(), 0); }}><Search size={18} /></button>
      <Search size={16} className="fin-busca-lupa" aria-hidden="true" />
      <input ref={campo} type="search" value={valor} onChange={(e) => onChange(e.target.value)} onBlur={() => !valor && setAberta(false)} placeholder="Buscar" aria-label={rotulo} />
    </div>
  );
}

/** Pede a data do recebimento (hoje por padrão) para um honorário ou para vários de uma vez */
function RecebimentoModal({ quantidade, total, referencia, onClose, onConfirmar }: { quantidade: number; total: number; referencia: string; onClose: () => void; onConfirmar: (data: string) => Promise<void> }) {
  const [salvando, setSalvando] = useState(false);
  const enviar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = String(new FormData(event.currentTarget).get("data") ?? "");
    if (!data) return;
    setSalvando(true);
    try { await onConfirmar(data); } finally { setSalvando(false); }
  };
  const varios = quantidade > 1;
  return (
    <Modal title={varios ? `Marcar ${quantidade} honorários como recebidos?` : "Marcar como recebido?"} subtitle={varios ? `Soma de ${reais(total)}. A data vale para todos.` : `${referencia} · ${reais(total)}`} onClose={onClose}>
      <form onSubmit={enviar}>
        <div className="form-grid">
          <Field label="Data do recebimento"><input name="data" type="date" required max={hojeIso()} defaultValue={hojeIso()} autoFocus /></Field>
          <p className="form-hint">O valor entra no carnê-leão e no imposto de renda pela data do recebimento.</p>
        </div>
        <footer>
          <button type="button" className="button ghost" onClick={onClose}>Voltar</button>
          <button type="submit" className="button primary" disabled={salvando}>{salvando ? "Salvando..." : varios ? "Marcar como recebidos" : "Marcar como recebido"}</button>
        </footer>
      </form>
    </Modal>
  );
}

const pararClique = { onClick: (e: { stopPropagation: () => void }) => e.stopPropagation() };

/** Finanças pessoais do químico: só quem lançou vê (RLS por user_id). */
export function Financeiro({ rts, clientes = [], projetos = [], perfil, quimico, showToast, onMudou }: { rts: RT[]; clientes?: Cliente[]; projetos?: Projeto[]; perfil: { id: string; tenantId: string; regime: "pf" | "pj" | null } | null; quimico: { nome: string; crq: string | null }; showToast: (m: string) => void; onMudou?: () => void }) {
  const [lancamentos, setLancamentos] = useState<Lancamento[]>(supabase ? [] : lancamentosDemo);
  const [carregando, setCarregando] = useState(Boolean(supabase && perfil));
  const [aba, setAba] = useState<Aba>("honorarios");
  const [modal, setModal] = useState<EstadoModal>(null);
  const [mes, setMes] = useState(mesAtual);
  const [ano, setAno] = useState(() => Number(hojeIso().slice(0, 4)));
  const [filtroH, setFiltroH] = useState<FiltroHonorario>("todos");
  const [origemH, setOrigemH] = useState<"" | OrigemHonorario>("");
  const [buscaH, setBuscaH] = useState("");
  const [filtroD, setFiltroD] = useState<FiltroDespesa>("todas");
  const [categoriaD, setCategoriaD] = useState("");
  const [buscaD, setBuscaD] = useState("");
  const [limite, setLimite] = useState(LINHAS_POR_PAGINA);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [receber, setReceber] = useState<string[] | null>(null);
  const anexoRef = useRef<HTMLInputElement>(null);
  const alvoAnexo = useRef<Lancamento | null>(null);
  const regime = supabase ? perfil?.regime ?? null : "pf";
  const hoje = hojeIso();

  const carregar = useCallback(async () => {
    if (!supabase || !perfil) return;
    const { data, error } = await supabase.from("financial_entries").select("*").order("due_date", { ascending: false });
    if (error) {
      console.error(error);
      showToast("Não consegui carregar o financeiro.");
    } else setLancamentos((data as Linha[]).map(daLinha));
    setCarregando(false);
  }, [perfil, showToast]);

  useEffect(() => { void carregar(); }, [carregar]);

  // Trocar de período, aba ou filtro recomeça a lista e esquece a seleção
  useEffect(() => { setLimite(LINHAS_POR_PAGINA); setSelecionados(new Set()); }, [aba, mes, filtroH, origemH, buscaH, filtroD, categoriaD, buscaD]);

  const empresaDe = (l: Lancamento) => {
    const c = l.clienteId ? clientes.find((x) => x.id === l.clienteId) : undefined;
    return c ? nomeCliente(c) : l.payerName ?? rts.find((r) => String(r.id) === l.rtId)?.empresa ?? "—";
  };
  /** De serviço recorrente (a RT inclusa), de não recorrente ou avulso. O lançamento da RT também guarda o serviço dela. */
  const servicoDe = (l: Lancamento) => (l.projetoId && !l.rtId ? projetos.find((p) => p.id === l.projetoId) ?? null : null);
  const origem = (l: Lancamento): OrigemHonorario => (l.rtId ? "recorrente" : servicoDe(l) ? (servicoDe(l)!.recorrente ? "recorrente" : "pontual") : l.projetoId ? "pontual" : "avulsa");
  const tituloProjeto = (l: Lancamento) => (l.rtId ? null : l.projetoId ? servicoDe(l)?.titulo ?? "Serviço" : null);
  /** Serviço aberto pela ficha: o da RT (rt.servicoId) ou o do próprio lançamento */
  const servicoParaAbrir = (l: Lancamento) => (l.rtId ? rts.find((r) => String(r.id) === l.rtId)?.servicoId : null) ?? l.projetoId ?? null;
  const celularDe = (l: Lancamento) => {
    const c = l.clienteId ? clientes.find((x) => x.id === l.clienteId) : undefined;
    return c?.contatoCelular && CELULAR_GUARDADO.test(c.contatoCelular) ? { celular: c.contatoCelular, nome: c.contatoNome ?? c.nome } : null;
  };

  // ---- Gravação ----
  const novoCaminho = (arquivo: File) => `${perfil!.id}/${crypto.randomUUID()}-${arquivo.name.normalize("NFD").replace(/[^\w.-]+/g, "_")}`;
  const enviarComprovante = async (arquivo: File): Promise<string | null> => {
    const caminho = novoCaminho(arquivo);
    const envio = await supabase!.storage.from("financeiro").upload(caminho, arquivo);
    if (envio.error) { console.error(envio.error); showToast("Não consegui enviar o comprovante."); return null; }
    return caminho;
  };

  const salvar = async (novo: DadosLancamento, arquivo: File | null) => {
    if (!supabase || !perfil) {
      setLancamentos((atual) => [{ ...novo, id: String(Date.now()), comprovante: arquivo ? arquivo.name : null }, ...atual]);
    } else {
      let caminho: string | null = null;
      if (arquivo) { caminho = await enviarComprovante(arquivo); if (!caminho) return; }
      const { error } = await supabase.from("financial_entries").insert({
        tenant_id: perfil.tenantId, kind: novo.kind, rt_id: novo.rtId, client_id: novo.clienteId ?? null, service_id: novo.projetoId ?? null, payer_type: novo.payerType, payer_name: novo.payerName, payer_document: novo.payerDocument,
        category: novo.category, deductible: novo.deductible, description: novo.description, amount_cents: Math.round(novo.valor * 100),
        withheld_tax_cents: Math.round(novo.retido * 100), due_date: novo.vencimento, paid_on: novo.pagoEm, receipt_path: caminho,
      });
      if (error) { console.error(error); showToast("Não consegui salvar o lançamento."); return; }
      await carregar();
      onMudou?.();
    }
    setModal(null);
    showToast(novo.kind === "receita" ? "Honorário registrado." : "Despesa registrada.");
  };

  /** Editar lançamento: mesmo formulário do novo; grava por cima do que já existe (a RLS "Own financial entries" já cobre o update). */
  const atualizar = async (antes: Lancamento, novo: DadosLancamento, arquivo: File | null, tirarComprovante = false) => {
    // Arquivo novo troca o comprovante; "Tirar o comprovante" sem arquivo novo deixa o lançamento sem
    const tirar = tirarComprovante && !arquivo;
    let caminho = tirar ? null : antes.comprovante;
    if (!supabase || !perfil) {
      setLancamentos((atual) => atual.map((x) => (x.id === antes.id ? { ...x, ...novo, comprovante: arquivo ? arquivo.name : tirar ? null : x.comprovante } : x)));
    } else {
      if (arquivo) { caminho = await enviarComprovante(arquivo); if (!caminho) return; }
      const { error } = await supabase.from("financial_entries").update({
        rt_id: novo.rtId, client_id: novo.clienteId ?? null, service_id: novo.projetoId ?? null, payer_type: novo.payerType, payer_name: novo.payerName, payer_document: novo.payerDocument,
        category: novo.category, deductible: novo.deductible, description: novo.description, amount_cents: Math.round(novo.valor * 100),
        withheld_tax_cents: Math.round(novo.retido * 100), due_date: novo.vencimento, paid_on: novo.pagoEm, receipt_path: caminho,
      }).eq("id", antes.id);
      if (error) { console.error(error); showToast("Não consegui salvar as alterações."); return; }
      if ((arquivo || tirar) && antes.comprovante) await supabase.storage.from("financeiro").remove([antes.comprovante]);
      await carregar();
      onMudou?.();
    }
    setModal(null);
    showToast("Lançamento atualizado.");
  };

  const anexar = async (l: Lancamento, arquivo: File) => {
    if (!supabase || !perfil) {
      setLancamentos((atual) => atual.map((x) => (x.id === l.id ? { ...x, comprovante: arquivo.name } : x)));
      showToast("Comprovante anexado.");
      return;
    }
    const caminho = await enviarComprovante(arquivo);
    if (!caminho) return;
    const { error } = await supabase.from("financial_entries").update({ receipt_path: caminho }).eq("id", l.id);
    if (error) { console.error(error); await supabase.storage.from("financeiro").remove([caminho]); showToast("Não consegui anexar o comprovante."); return; }
    if (l.comprovante) await supabase.storage.from("financeiro").remove([l.comprovante]);
    await carregar();
    onMudou?.();
    showToast("Comprovante anexado.");
  };

  const marcarRecebidos = async (ids: string[], data: string) => {
    if (supabase) {
      const { error } = await supabase.from("financial_entries").update({ paid_on: data }).in("id", ids);
      if (error) { console.error(error); showToast("Não consegui atualizar."); return; }
      onMudou?.();
    }
    setLancamentos((atual) => atual.map((x) => (ids.includes(x.id) ? { ...x, pagoEm: data } : x)));
    setSelecionados(new Set());
    setReceber(null);
    showToast(ids.length === 1 ? "Marcado como recebido." : `${ids.length} honorários marcados como recebidos.`);
  };

  // Desfazer recebimento (marcou por engano): o honorário volta a "a receber" e sai do carnê-leão daquele mês
  const desfazerRecebimento = async (l: Lancamento) => {
    const aviso = avisoMesAnterior(l, regime, hoje);
    if (!(await confirmar({ titulo: "Desfazer o recebimento?", texto: `${empresaDe(l)}, ${reais(l.valor)}, recebido em ${dataBr(l.pagoEm!)}. Ele volta para a receber.${aviso ? ` ${aviso}` : ""}`, acao: "Desfazer recebimento" }))) return;
    if (supabase) {
      const { error } = await supabase.from("financial_entries").update({ paid_on: null }).eq("id", l.id);
      if (error) { console.error(error); showToast("Não consegui desfazer o recebimento."); return; }
      onMudou?.();
    }
    setLancamentos((atual) => atual.map((x) => (x.id === l.id ? { ...x, pagoEm: null } : x)));
    showToast("Recebimento desfeito: o honorário voltou para a receber.");
  };

  const excluir = async (l: Lancamento) => {
    const quem = l.kind === "receita" ? `${empresaDe(l)}, ${l.description}` : l.description;
    if (!(await confirmar({ titulo: "Excluir lançamento?", texto: `${quem}, ${reais(l.valor)}. O valor sai do extrato, do carnê-leão e do imposto de renda, e não dá para desfazer.`, acao: "Excluir", perigo: true }))) return;
    if (supabase) {
      const { error } = await supabase.from("financial_entries").delete().eq("id", l.id);
      if (error) { console.error(error); showToast("Não consegui excluir."); return; }
      if (l.comprovante) await supabase.storage.from("financeiro").remove([l.comprovante]);
      onMudou?.();
    }
    setLancamentos((atual) => atual.filter((x) => x.id !== l.id));
    showToast("Lançamento excluído.");
  };

  // A aba abre no clique (antes do await), senão o navegador bloqueia como pop-up; o link assinado chega depois
  const verComprovante = async (l: Lancamento) => {
    if (!supabase || !l.comprovante) { showToast("Comprovante disponível só com a conta conectada."); return; }
    const aba = window.open("", "_blank");
    const { data, error } = await supabase.storage.from("financeiro").createSignedUrl(l.comprovante, 120);
    if (error || !data) { aba?.close(); showToast("Não consegui abrir o comprovante."); return; }
    if (aba) { aba.opener = null; aba.location.href = data.signedUrl; } else window.location.assign(data.signedUrl);
  };

  const cobrar = (l: Lancamento) => {
    const c = celularDe(l);
    if (!c) return;
    window.open(linkCobranca({ celular: c.celular, nome: c.nome, descricao: tituloProjeto(l) ?? l.description, valor: l.valor, vencimento: l.vencimento, hoje }), "_blank", "noopener,noreferrer");
  };

  // ---- Dados das abas ----
  const receitas = useMemo(() => lancamentos.filter((l) => l.kind === "receita"), [lancamentos]);
  const despesas = useMemo(() => lancamentos.filter((l) => l.kind === "despesa"), [lancamentos]);
  const noAno = (iso: string | null, a: number) => Boolean(iso?.startsWith(String(a)));
  const atrasados = receitas.filter((l) => statusCobranca(l, hoje) === "atraso");

  // Honorários: o resumo olha tudo; filtros, busca e chips só mexem na lista
  const baseH = receitas.filter((l) => (!origemH || origem(l) === origemH) && bateBusca(buscaH, empresaDe(l), l.description, tituloProjeto(l)));
  const contagemH = contarHonorarios(baseH, mes, hoje);
  const listaH = honorariosDoFiltro(baseH, filtroH, mes, hoje);
  const gruposH = agruparPorDia(listaH, dataReferencia, (l) => l.valor);
  const selecionaveis = listaH.filter((l) => !l.pagoEm);
  const marcados = selecionaveis.filter((l) => selecionados.has(l.id));

  const resumoH: ItemResumo[] = [
    { id: "recebido", rotulo: "Recebido", valor: reais(somaValores(receitas.filter((l) => l.pagoEm && doMes(l.pagoEm, mes)))), ativo: filtroH === "recebidos", onClick: () => setFiltroH("recebidos") },
    { id: "receber", rotulo: "A receber", valor: reais(somaValores(honorariosDoFiltro(receitas, "receber", mes, hoje))), ativo: filtroH === "receber", onClick: () => setFiltroH("receber") },
    { id: "atraso", rotulo: "Em atraso", valor: reais(somaValores(atrasados)), tom: atrasados.length > 0 ? "atraso" : undefined, sub: `${atrasados.length} ${atrasados.length === 1 ? "cobrança" : "cobranças"}`, ativo: filtroH === "atraso", onClick: () => setFiltroH("atraso") },
    { id: "total", rotulo: "Total do período", valor: reais(somaValores(honorariosDoFiltro(receitas, "todos", mes, hoje))), ativo: filtroH === "todos", onClick: () => setFiltroH("todos") },
  ];

  // Despesas: no período pela data do pagamento
  const despesasDoMes = despesas.filter((l) => doMes(dataReferencia({ vencimento: l.vencimento, pagoEm: l.pagoEm }), mes));
  const baseD = despesasDoMes.filter((l) => bateBusca(buscaD, l.description, CATEGORIAS[l.category ?? "outros"]?.rotulo));
  const contagemD = (f: FiltroDespesa) => despesasDoFiltro(baseD, f, categoriaD).length;
  const listaD = despesasDoFiltro(baseD, filtroD, categoriaD);
  const gruposD = agruparPorDia(listaD, (l) => l.pagoEm ?? l.vencimento, (l) => l.valor);
  const faltaComprovante = despesasDoMes.filter(semComprovante).length;
  const resumoD: ItemResumo[] = [
    { id: "pagas", rotulo: "Pagas no período", valor: reais(somaValores(despesasDoMes)), ativo: filtroD === "todas", onClick: () => setFiltroD("todas") },
    { id: "dedutiveis", rotulo: "Dedutíveis", valor: reais(somaValores(despesasDoMes.filter((l) => l.deductible))), ativo: filtroD === "dedutiveis", onClick: () => setFiltroD("dedutiveis") },
    { id: "sem", rotulo: "Sem comprovante", valor: faltaComprovante, tom: faltaComprovante > 0 ? "alerta" : undefined, ativo: filtroD === "sem", onClick: () => setFiltroD("sem") },
  ];

  // Carnê-leão: dinheiro de pessoa física recebido no mês; livro-caixa: despesas dedutíveis pagas no mês
  const carne = useMemo(() => {
    const rec = receitas.filter((l) => l.payerType === "pf" && l.pagoEm && doMes(l.pagoEm, mes));
    const ded = despesas.filter((l) => l.deductible && l.pagoEm && doMes(l.pagoEm, mes));
    const [a, m] = mes.split("-").map(Number);
    return { rec, ded, calculo: calcularCarneLeao(somaValores(rec), somaValores(ded)), darf: vencimentoDarf(a, m - 1) };
  }, [receitas, despesas, mes]);

  // Resumo anual
  const resumo = useMemo(() => {
    const recAno = receitas.filter((l) => noAno(l.pagoEm, ano));
    const porFonte = new Map<string, { nome: string; documento: string | null; total: number; retido: number }>();
    for (const l of recAno.filter((x) => x.payerType === "pj")) {
      const chave = l.payerDocument ?? empresaDe(l);
      const f = porFonte.get(chave) ?? { nome: empresaDe(l), documento: l.payerDocument, total: 0, retido: 0 };
      f.total += l.valor;
      f.retido += l.retido;
      porFonte.set(chave, f);
    }
    const pf = recAno.filter((x) => x.payerType === "pf");
    const meses = Array.from(new Set(pf.map((l) => l.pagoEm!.slice(0, 7)))).sort();
    const carneAno = meses.map((m) => {
      const recM = pf.filter((l) => l.pagoEm!.startsWith(m));
      const dedM = despesas.filter((l) => l.deductible && l.pagoEm && doMes(l.pagoEm, m));
      return { mes: m, ...calcularCarneLeao(somaValores(recM), somaValores(dedM)) };
    });
    const porCategoria = new Map<string, number>();
    for (const l of despesas.filter((x) => x.deductible && noAno(x.pagoEm, ano))) porCategoria.set(l.category ?? "outros", (porCategoria.get(l.category ?? "outros") ?? 0) + l.valor);
    return { fontes: [...porFonte.values()].sort((a, b) => b.total - a.total), carneAno, porCategoria: [...porCategoria.entries()], totalPf: somaValores(pf) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receitas, despesas, ano, rts]);

  const baixarResumo = () => {
    const linhas: string[][] = [["Seção", "Item", "Documento", "Valor", "IR retido"]];
    for (const f of resumo.fontes) linhas.push(["Rendimentos de pessoa jurídica", f.nome, f.documento ?? "", f.total.toFixed(2), f.retido.toFixed(2)]);
    for (const c of resumo.carneAno) linhas.push(["Carnê-leão (pessoa física)", nomeDoMes(c.mes), "", c.rendimentos.toFixed(2), c.imposto.toFixed(2)]);
    for (const [cat, v] of resumo.porCategoria) linhas.push(["Livro-caixa (dedutível)", CATEGORIAS[cat]?.rotulo ?? cat, "", v.toFixed(2), ""]);
    const csv = linhas.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `rtquimico-resumo-ir-${ano}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const [gerandoGuia, setGerandoGuia] = useState(false);
  // Guia em PDF: onde clicar e o que digitar no programa da Receita, com os valores do ano
  const baixarGuia = async () => {
    setGerandoGuia(true);
    try {
      const { montarGuiaIr } = await import("../lib/guia-ir");
      const { gerarPdfGuiaIr } = await import("../lib/guia-ir-pdf");
      const guia = montarGuiaIr({ ano, regime, quimico, lancamentos: lancamentos.map((l) => ({ ...l, payerName: l.payerName ?? empresaDe(l) })) });
      (await gerarPdfGuiaIr(guia)).salvar();
    } catch (erro) {
      console.error(erro);
      showToast("Não consegui gerar o guia em PDF.");
    } finally {
      setGerandoGuia(false);
    }
  };

  const alternar = (id: string) => setSelecionados((atual) => { const novo = new Set(atual); if (novo.has(id)) novo.delete(id); else novo.add(id); return novo; });
  const todosMarcados = selecionaveis.length > 0 && marcados.length === selecionaveis.length;
  const abrirRecebimento = (ids: string[]) => setReceber(ids);
  const paraReceber = receber ? lancamentos.filter((l) => receber.includes(l.id)) : [];
  const verAtrasados = () => { setAba("honorarios"); setFiltroH("atraso"); };

  const periodoMes = <SeletorPeriodo tipo="mes" valor={mes} atual={mesAtual()} onChange={setMes} />;
  const cabecalhoDia = (dia: string, subtotal: number) => (
    <h3 className="ext-dia-cab"><span>{rotuloDoDia(dia, hoje)}</span><b>{reais(subtotal)}</b></h3>
  );

  return (
    <div className="financeiro">
      {carregando && <div className="loading-strip">Carregando o financeiro...</div>}

      <div className="fin-linha-abas">
        <div className="fin-abas" role="tablist" aria-label="Seções do financeiro">
          {ABAS.map(([id, rotulo]) => <button key={id} role="tab" aria-selected={aba === id} className={aba === id ? "ativa" : ""} onClick={(e) => { setAba(id); e.currentTarget.scrollIntoView?.({ inline: "nearest", block: "nearest" }); }}>{rotulo}</button>)}
        </div>
        {atrasados.length > 0 && aba !== "honorarios" && (
          <button type="button" className="fin-chip-atraso" onClick={verAtrasados} title="Ver os honorários em atraso">Em atraso <b>{atrasados.length}</b></button>
        )}
        {(aba === "honorarios" || aba === "despesas") && (
          <AcoesDaPagina>
          <button className="button primary fin-novo" onClick={() => setModal({ tipo: "novo", kind: aba === "honorarios" ? "receita" : "despesa" })}>
            <Plus size={18} aria-hidden="true" />
            <span className="so-pc">{aba === "honorarios" ? "Novo honorário" : "Nova despesa"}</span>
            <span className="so-celular" aria-hidden="true">Novo</span>
          </button>
          </AcoesDaPagina>
        )}
      </div>

      {aba === "honorarios" && (
        <>
          <div className="fin-periodo">{periodoMes}</div>
          <ResumoFaixa rotulo="Resumo dos honorários" itens={resumoH} />
          <div className="fin-filtros">
            <Chips<FiltroHonorario> rotulo="Filtrar honorários" valor={filtroH} onChange={setFiltroH} opcoes={[
              { id: "todos", rotulo: "Todos", total: contagemH.todos }, { id: "receber", rotulo: "A receber", total: contagemH.receber },
              { id: "atraso", rotulo: "Em atraso", total: contagemH.atraso }, { id: "recebidos", rotulo: "Recebidos", total: contagemH.recebidos },
            ]} />
            <select className="fin-select" value={origemH} onChange={(e) => setOrigemH(e.target.value as "" | OrigemHonorario)} aria-label="Origem do honorário" data-testid="fin-origem">
              <option value="">Todas as origens</option>
              {(Object.keys(ROTULO_ORIGEM) as OrigemHonorario[]).map((o) => <option key={o} value={o}>{ROTULO_ORIGEM[o]}</option>)}
            </select>
            <BuscaLista valor={buscaH} onChange={setBuscaH} rotulo="Buscar por cliente ou descrição" />
          </div>

          {marcados.length > 0 && (
            <div className="fin-lote" role="status">
              <span><b>{marcados.length}</b> {marcados.length === 1 ? "selecionado" : "selecionados"}</span>
              <button type="button" className="button primary" onClick={() => abrirRecebimento(marcados.map((l) => l.id))}>Marcar como recebidos</button>
              <button type="button" className="button ghost" onClick={() => setSelecionados(new Set())}>Limpar seleção</button>
            </div>
          )}

          {receitas.length === 0 ? (
            <article className="ext-painel"><div className="ext-vazio"><p>Nenhum honorário lançado ainda.</p><button className="button primary" onClick={() => setModal({ tipo: "novo", kind: "receita" })}><Plus size={18} aria-hidden="true" /> Novo honorário</button></div></article>
          ) : listaH.length === 0 ? (
            <article className="ext-painel"><div className="ext-vazio"><p>Nenhum honorário neste filtro.</p></div></article>
          ) : (
            <article className="ext-painel">
              <div className="ext-colunas ext-honor">
                <span className="ext-sel">
                  {selecionaveis.length > 0 && <input type="checkbox" aria-label="Selecionar todos os honorários em aberto" title="Selecionar todos os honorários em aberto" checked={todosMarcados} onChange={() => setSelecionados(todosMarcados ? new Set() : new Set(selecionaveis.map((l) => l.id)))} />}
                </span>
                <span>Cliente</span><span className="ext-origem">Origem</span><span>Status</span><span className="ext-valor">Valor</span><span />
              </div>
              {limitarGrupos(gruposH, limite).map((g) => (
                <section key={g.dia} className="ext-dia" aria-label={rotuloDoDia(g.dia, hoje)}>
                  {cabecalhoDia(g.dia, g.subtotal)}
                  {g.itens.map((l) => {
                    const st = statusCobranca(l, hoje);
                    const atraso = st === "atraso" ? textoAtraso(l.vencimento, hoje) : null;
                    const pessoaFisica = l.payerType === "pf";
                    const servico = servicoParaAbrir(l);
                    return (
                      <div key={l.id} className={`ext-linha ext-honor${selecionados.has(l.id) ? " marcada" : ""}`} onClick={() => setModal({ tipo: "editar", lancamento: l })}>
                        <span className="ext-sel" {...pararClique}>
                          {!l.pagoEm && <input type="checkbox" aria-label={`Selecionar ${empresaDe(l)}, ${reais(l.valor)}`} checked={selecionados.has(l.id)} onChange={() => alternar(l.id)} />}
                        </span>
                        <span className="ext-principal"><b>{empresaDe(l)}{pessoaFisica && <span className="marca-pf" title="Pessoa física">PF</span>}</b><small>{tituloProjeto(l) ?? l.description}</small></span>
                        <span className="ext-origem">{ROTULO_ORIGEM[origem(l)]}</span>
                        <span className="ext-status"><span className={`status ${CLASSE_COBRANCA[st]}`}>{ROTULO_COBRANCA[st]}</span>{atraso && <small>{atraso}</small>}</span>
                        <span className={`ext-valor${st === "atraso" ? " atraso" : ""}`}>{reais(l.valor)}</span>
                        <span className="ext-menu" {...pararClique}>
                          <MenuAcoes rotulo={`${empresaDe(l)} ${dataBr(l.vencimento)}`} acoes={[
                            ...(l.pagoEm ? [{ texto: "Desfazer recebimento", fazer: () => void desfazerRecebimento(l) }] : [{ texto: "Marcar como recebido", fazer: () => abrirRecebimento([l.id]) }]),
                            ...(!l.pagoEm && celularDe(l) ? [{ texto: "Cobrar pelo WhatsApp", fazer: () => cobrar(l) }] : []),
                            ...(servico ? [{ texto: "Abrir serviço", fazer: () => abrirFicha("servicos", servico) }] : []),
                            { texto: "Editar", fazer: () => setModal({ tipo: "editar", lancamento: l }) },
                            { texto: "Excluir", perigo: true, fazer: () => void excluir(l) },
                          ]} />
                        </span>
                      </div>
                    );
                  })}
                </section>
              ))}
              <footer className="ext-rodape">
                <span>{filtroH === "atraso" ? "Total em atraso" : "Total do período"}</span>
                <b>{reais(somaValores(listaH))}</b>
              </footer>
              {listaH.length > limite && <div className="ext-mais"><button type="button" className="button secondary" onClick={() => setLimite((n) => n + LINHAS_POR_PAGINA)}>Carregar mais</button></div>}
            </article>
          )}
        </>
      )}

      {aba === "despesas" && (
        <>
          <div className="fin-periodo">{periodoMes}</div>
          <ResumoFaixa rotulo="Resumo das despesas" itens={resumoD} />
          <div className="fin-filtros">
            <Chips<FiltroDespesa> rotulo="Filtrar despesas" valor={filtroD} onChange={setFiltroD} opcoes={[
              { id: "todas", rotulo: "Todas", total: contagemD("todas") }, { id: "dedutiveis", rotulo: "Dedutíveis", total: contagemD("dedutiveis") },
              { id: "nao", rotulo: "Não dedutíveis", total: contagemD("nao") }, { id: "sem", rotulo: "Sem comprovante", total: contagemD("sem") },
            ]} />
            <select className="fin-select" value={categoriaD} onChange={(e) => setCategoriaD(e.target.value)} aria-label="Categoria da despesa">
              <option value="">Todas as categorias</option>
              {Object.entries(CATEGORIAS).map(([id, c]) => <option key={id} value={id}>{c.rotulo}</option>)}
            </select>
            <BuscaLista valor={buscaD} onChange={setBuscaD} rotulo="Buscar por descrição ou categoria" />
          </div>
          {despesas.length === 0 ? (
            <article className="ext-painel"><div className="ext-vazio"><p>Nenhuma despesa lançada ainda.</p><button className="button primary" onClick={() => setModal({ tipo: "novo", kind: "despesa" })}><Plus size={18} aria-hidden="true" /> Nova despesa</button></div></article>
          ) : listaD.length === 0 ? (
            <article className="ext-painel"><div className="ext-vazio"><p>Nenhuma despesa neste filtro.</p></div></article>
          ) : (
            <article className="ext-painel">
              <div className="ext-colunas ext-desp" aria-hidden="true">
                <span>Descrição</span><span>Status</span><span /><span className="ext-valor">Valor</span><span />
              </div>
              {limitarGrupos(gruposD, limite).map((g) => (
                <section key={g.dia} className="ext-dia" aria-label={rotuloDoDia(g.dia, hoje)}>
                  {cabecalhoDia(g.dia, g.subtotal)}
                  {g.itens.map((l) => {
                    const falta = semComprovante(l);
                    return (
                      <div key={l.id} className="ext-linha ext-desp" onClick={() => setModal({ tipo: "editar", lancamento: l })}>
                        <span className="ext-principal"><b>{l.description}</b><small>{CATEGORIAS[l.category ?? "outros"]?.rotulo ?? l.category}</small></span>
                        <span className="ext-status"><span className={`status ${falta ? "st-alerta" : l.deductible ? "st-ok" : "st-fim"}`}>{falta ? "Sem comprovante" : l.deductible ? "Dedutível" : "Não dedutível"}</span></span>
                        <span className="ext-clipe" {...pararClique}>
                          {l.comprovante && <button type="button" className="icon-button" aria-label={`Ver comprovante: ${l.description}`} title="Ver comprovante" onClick={() => void verComprovante(l)}><Paperclip size={16} /></button>}
                        </span>
                        <span className="ext-valor">{reais(l.valor)}</span>
                        <span className="ext-menu" {...pararClique}>
                          <MenuAcoes rotulo={l.description} acoes={[
                            ...(l.comprovante ? [{ texto: "Ver comprovante", fazer: () => void verComprovante(l) }] : [{ texto: "Anexar comprovante", fazer: () => { alvoAnexo.current = l; anexoRef.current?.click(); } }]),
                            { texto: "Editar", fazer: () => setModal({ tipo: "editar", lancamento: l }) },
                            { texto: "Excluir", perigo: true, fazer: () => void excluir(l) },
                          ]} />
                        </span>
                      </div>
                    );
                  })}
                </section>
              ))}
              <footer className="ext-rodape"><span>Total do período</span><b>{reais(somaValores(listaD))}</b></footer>
              {listaD.length > limite && <div className="ext-mais"><button type="button" className="button secondary" onClick={() => setLimite((n) => n + LINHAS_POR_PAGINA)}>Carregar mais</button></div>}
            </article>
          )}
          <input ref={anexoRef} type="file" hidden accept="image/*,application/pdf" aria-label="Anexar comprovante" onChange={(e) => { const arquivo = e.target.files?.[0]; const alvo = alvoAnexo.current; e.target.value = ""; if (arquivo && alvo) void anexar(alvo, arquivo); }} />
        </>
      )}

      {aba === "carne" && (
        regime === "pj" ? (
          <p className="fin-faixa">Você recebe pela empresa: o carnê-leão não se aplica.</p>
        ) : (
          <>
            {regime === null && (
              <div className="fin-faixa">
                <span>Informe se você recebe no CPF ou pela empresa. A conta abaixo vale para quem recebe no CPF.</span>
                <button type="button" className="button secondary" onClick={() => navegar(ROTAS.perfil)}>Informar regime</button>
              </div>
            )}
            <div className="fin-periodo">{periodoMes}</div>
            <ResumoFaixa rotulo="Resumo do carnê-leão" itens={[
              { id: "rec", rotulo: "Recebido de pessoas físicas", valor: reais(carne.calculo.rendimentos) },
              { id: "base", rotulo: "Base de cálculo", valor: reais(carne.calculo.base) },
              { id: "imposto", rotulo: "Imposto estimado", valor: reais(carne.calculo.imposto) },
              { id: "darf", rotulo: "DARF vence em", valor: carne.calculo.imposto > 0 ? carne.darf.toLocaleDateString("pt-BR") : "sem imposto" },
            ]} />
            <article className="ext-painel fin-demo">
              <dl>
                <div><dt>Recebido de pessoas físicas</dt><dd>{reais(carne.calculo.rendimentos)}</dd></div>
                <div><dt>{carne.calculo.usouSimplificado ? `Desconto simplificado (maior que o livro-caixa de ${reais(somaValores(carne.ded))})` : "Livro-caixa (despesas dedutíveis pagas no mês)"}</dt><dd>− {reais(carne.calculo.deducoes)}</dd></div>
                <div><dt>Base de cálculo</dt><dd>{reais(carne.calculo.base)}</dd></div>
                <div><dt>Imposto pela tabela</dt><dd>{reais(carne.calculo.impostoTabela)}</dd></div>
                {carne.calculo.reducao > 0 && <div><dt>Redução de 2026 (rendimento até R$ 7.350)</dt><dd>− {reais(carne.calculo.reducao)}</dd></div>}
                <div className="total"><dt>Imposto estimado</dt><dd>{reais(carne.calculo.imposto)}</dd></div>
              </dl>
            </article>
            <details className="fin-detalhes">
              <summary>Como é calculado</summary>
              <p>Estimativa para você se planejar; o valor oficial é o do Carnê-Leão Web, no e-CAC da Receita, onde o DARF é emitido até a data de vencimento{carne.calculo.imposto > 0 ? "" : " (mesmo sem imposto, lance os recebimentos até essa data)"}.</p>
              <p>Recebimentos de empresa não entram aqui: a empresa é quem retém o imposto. O desconto simplificado (até {reais(DESCONTO_SIMPLIFICADO)}) entra no lugar das deduções quando é maior que o livro-caixa.</p>
            </details>
          </>
        )
      )}

      {aba === "ir" && (
        <>
          <div className="fin-periodo fin-periodo-ir">
            <SeletorPeriodo tipo="ano" valor={String(ano)} atual={hoje.slice(0, 4)} max={hoje.slice(0, 4)} onChange={(v) => setAno(Number(v))} />
            <div className="fin-ir-botoes">
              <button className="button primary" onClick={() => void baixarGuia()} disabled={gerandoGuia}><FileText size={17} aria-hidden="true" /> {gerandoGuia ? "Gerando..." : "Baixar guia do IR (PDF)"}</button>
              <button className="button secondary" onClick={baixarResumo}><Download size={17} aria-hidden="true" /> Planilha</button>
            </div>
          </div>
          <ResumoFaixa rotulo={`Resumo de ${ano}`} itens={[
            { id: "pj", rotulo: "Recebido de empresas", valor: reais(somaValores(resumo.fontes.map((f) => ({ valor: f.total })))) },
            { id: "pf", rotulo: "Recebido de pessoas físicas", valor: reais(resumo.totalPf) },
            { id: "retido", rotulo: "IR retido", valor: reais(somaValores(resumo.fontes.map((f) => ({ valor: f.retido })))) },
            { id: "ded", rotulo: "Despesas dedutíveis", valor: reais(somaValores(resumo.porCategoria.map(([, v]) => ({ valor: v })))) },
          ]} />
          <section className="fin-tabela-bloco">
            <h3>Rendimentos de empresas</h3>
            {resumo.fontes.length === 0 ? <p className="fin-tabela-vazio">Nada recebido de empresas em {ano}.</p> : (
              <table className="fin-tabela">
                <thead><tr><th>Fonte pagadora</th><th>CNPJ</th><th className="num">Rendimento</th><th className="num">IR retido</th></tr></thead>
                <tbody>{resumo.fontes.map((f) => <tr key={f.nome}><td>{f.nome}</td><td>{f.documento ?? "Não informado"}</td><td className="num">{reais(f.total)}</td><td className="num">{reais(f.retido)}</td></tr>)}</tbody>
                <tfoot><tr><td colSpan={2}>Total</td><td className="num">{reais(somaValores(resumo.fontes.map((f) => ({ valor: f.total }))))}</td><td className="num">{reais(somaValores(resumo.fontes.map((f) => ({ valor: f.retido }))))}</td></tr></tfoot>
              </table>
            )}
          </section>
          <section className="fin-tabela-bloco">
            <h3>Carnê-leão</h3>
            {resumo.carneAno.length === 0 ? <p className="fin-tabela-vazio">Nada recebido de pessoas físicas em {ano}.</p> : (
              <table className="fin-tabela">
                <thead><tr><th>Mês</th><th className="num">Rendimentos</th><th className="num">Base</th><th className="num">Imposto estimado</th></tr></thead>
                <tbody>{resumo.carneAno.map((c) => <tr key={c.mes}><td>{nomeDoMes(c.mes)}</td><td className="num">{reais(c.rendimentos)}</td><td className="num">{reais(c.base)}</td><td className="num">{reais(c.imposto)}</td></tr>)}</tbody>
                <tfoot><tr><td>Total</td><td className="num">{reais(somaValores(resumo.carneAno.map((c) => ({ valor: c.rendimentos }))))}</td><td className="num">{reais(somaValores(resumo.carneAno.map((c) => ({ valor: c.base }))))}</td><td className="num">{reais(somaValores(resumo.carneAno.map((c) => ({ valor: c.imposto }))))}</td></tr></tfoot>
              </table>
            )}
          </section>
          <section className="fin-tabela-bloco">
            <h3>Livro-caixa</h3>
            {resumo.porCategoria.length === 0 ? <p className="fin-tabela-vazio">Nenhuma despesa dedutível em {ano}.</p> : (
              <table className="fin-tabela">
                <thead><tr><th>Categoria</th><th className="num">Valor</th></tr></thead>
                <tbody>{resumo.porCategoria.map(([cat, v]) => <tr key={cat}><td>{CATEGORIAS[cat]?.rotulo ?? cat}</td><td className="num">{reais(v)}</td></tr>)}</tbody>
                <tfoot><tr><td>Total</td><td className="num">{reais(somaValores(resumo.porCategoria.map(([, v]) => ({ valor: v }))))}</td></tr></tfoot>
              </table>
            )}
          </section>
          <p className="fin-nota">
            {regime === "pj"
              ? "Recebimentos da sua empresa no ano: o pró-labore e os lucros distribuídos que o contador informar entram na sua declaração."
              : `Declaração de ${ano}, entregue em ${ano + 1}. Se um valor for diferente do informe de rendimentos da empresa, vale o do informe.`}
          </p>
        </>
      )}

      {modal?.tipo === "novo" && <FormularioLancamento kind={modal.kind} rts={rts} clientes={clientes} projetos={projetos} onClose={() => setModal(null)} onSave={salvar} />}
      {modal?.tipo === "editar" && <FormularioLancamento key={modal.lancamento.id} kind={modal.lancamento.kind} inicial={modal.lancamento} aviso={avisoMesAnterior(modal.lancamento, regime, hoje)} rts={rts} clientes={clientes} projetos={projetos} onClose={() => setModal(null)} onSave={(dados, arquivo, tirar) => atualizar(modal.lancamento, dados, arquivo, tirar)} />}
      {receber && paraReceber.length > 0 && <RecebimentoModal quantidade={paraReceber.length} total={somaValores(paraReceber)} referencia={empresaDe(paraReceber[0])} onClose={() => setReceber(null)} onConfirmar={(data) => marcarRecebidos(paraReceber.map((l) => l.id), data)} />}
    </div>
  );
}
