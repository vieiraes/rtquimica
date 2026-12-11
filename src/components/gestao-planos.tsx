// Planos e limites (gestão do produto): a aba Planos, com os limites de Básico, Profissional e Empresarial, e a
// seção "Plano e limites" da ficha do cliente (plano, limites próprios do Personalizado e cobrança manual).
// Regras e textos em supabase/functions/_shared/planos.ts (as mesmas do servidor); quem grava é a função plataforma.
import { useEffect, useState } from "react";
import { Field, PanelHeader } from "./primitives";
import { chamarFuncao } from "../lib/funcoes";
import { supabase } from "../lib/supabase";
import {
  CAMPOS_LIMITE, CRQ_EMPRESAS_PADRAO, CRQ_FAIXA, descreverMudanca, FAIXA, LIMITES_PADRAO, PLANO_A_VENDA, PLANOS, PLANOS_PADRAO, PRECO_A_VENDA, ROTULO_PLANO, textoLimite, validarLimites,
  type CampoLimite, type EstadoLimites, type Limites, type Plano,
} from "../../supabase/functions/_shared/planos";

/** Linha de plan_limits como vem do banco. */
export interface LinhaPlano { plan: string; ai_calls_month: number | null; chemists: number | null; updated_at?: string }
const limitesDaLinha = (l: LinhaPlano | undefined): Limites =>
  l ? { ia_pedidos_mes: l.ai_calls_month, quimicos: l.chemists } : LIMITES_PADRAO;

interface Mudanca { id: string; tenant_id: string | null; plan: string | null; changed_by_name: string | null; before: EstadoLimites; after: EstadoLimites; created_at: string }

/** Rascunho de um limite na tela: o texto digitado e a caixa "Sem limite". */
type Rascunho = Record<CampoLimite, { texto: string; sem: boolean }>;
const paraRascunho = (l: Limites): Rascunho =>
  Object.fromEntries(CAMPOS_LIMITE.map((c) => [c, { texto: l[c] === null ? "" : String(l[c]), sem: l[c] === null }])) as Rascunho;
const doRascunho = (r: Rascunho) => Object.fromEntries(CAMPOS_LIMITE.map((c) => [c, r[c].sem ? null : r[c].texto.trim()]));

function CamposLimite({ rascunho, onChange, prefixo }: { rascunho: Rascunho; onChange: (r: Rascunho) => void; prefixo: string }) {
  return (
    <div className="limites-campos">
      {CAMPOS_LIMITE.map((c) => (
        <div className="limite-campo" key={c}>
          <Field label={FAIXA[c].rotulo}>
            <input type="number" inputMode="numeric" min={FAIXA[c].min} max={FAIXA[c].max} step={1} value={rascunho[c].sem ? "" : rascunho[c].texto}
              disabled={rascunho[c].sem} placeholder={rascunho[c].sem ? "Sem limite" : ""}
              onChange={(e) => onChange({ ...rascunho, [c]: { ...rascunho[c], texto: e.target.value } })} />
          </Field>
          <label className="check-row">
            <input type="checkbox" checked={rascunho[c].sem} aria-label={`Sem limite: ${FAIXA[c].rotulo} (${prefixo})`}
              onChange={(e) => onChange({ ...rascunho, [c]: { texto: rascunho[c].texto || String(LIMITES_PADRAO[c] ?? FAIXA[c].min), sem: e.target.checked } })} /> Sem limite
          </label>
        </div>
      ))}
    </div>
  );
}

function Historico({ itens }: { itens: Mudanca[] }) {
  if (!itens.length) return <p className="table-empty">Nenhuma mudança registrada.</p>;
  return (
    <ul className="ficha-lista limites-historico">
      {itens.map((m) => (
        <li key={m.id}>
          <span><b>{descreverMudanca(m.before, m.after).join(" · ") || "Sem diferença"}</b><small>{m.tenant_id === null && m.plan ? `Plano ${ROTULO_PLANO[m.plan]} · ` : ""}{new Date(m.created_at).toLocaleString("pt-BR")}{m.changed_by_name ? ` · por ${m.changed_by_name}` : ""}</small></span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Regra do CRQ: até quantas empresas cada químico pode ser RT ao mesmo tempo. Vale para todos os planos e é conferida
 * no banco (gatilho rt_crq_limit); fica em platform_settings, que só o superadmin altera.
 */
function RegraCrq({ showToast }: { showToast: (m: string) => void }) {
  const [gravado, setGravado] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    if (!supabase) { setGravado(CRQ_EMPRESAS_PADRAO); setTexto(String(CRQ_EMPRESAS_PADRAO)); return; }
    void supabase.from("platform_settings").select("value").eq("key", "crq_max_active_rts").maybeSingle().then(({ data }) => {
      const n = typeof data?.value === "number" ? data.value : CRQ_EMPRESAS_PADRAO;
      setGravado(n);
      setTexto(String(n));
    });
  }, []);
  const n = Number(texto);
  const erro = !/^\d+$/.test(texto.trim()) || n < CRQ_FAIXA.min || n > CRQ_FAIXA.max ? `Digite um número de ${CRQ_FAIXA.min} a ${CRQ_FAIXA.max}.` : null;
  const salvar = async () => {
    if (erro || !supabase) return;
    setSalvando(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("platform_settings").update({ value: n, updated_at: new Date().toISOString(), updated_by: u.user?.id ?? null }).eq("key", "crq_max_active_rts");
    setSalvando(false);
    if (error) { showToast("Não consegui salvar a regra do CRQ."); return; }
    setGravado(n);
    showToast(`Regra do CRQ salva: até ${n} ${n === 1 ? "empresa" : "empresas"} com RT por químico.`);
  };
  return (
    <article className="panel">
      <PanelHeader title="Regra do CRQ" subtitle="Até quantas empresas cada químico pode ser responsável técnico ao mesmo tempo. Vale para todos os planos; clientes e os demais serviços não contam." />
      <div className="config-ia-corpo regra-crq">
        <Field label="Empresas com RT em vigor por químico">
          <input type="number" inputMode="numeric" min={CRQ_FAIXA.min} max={CRQ_FAIXA.max} step={1} value={texto} onChange={(e) => setTexto(e.target.value)} />
        </Field>
        <button type="button" className="button primary" disabled={salvando || Boolean(erro) || gravado === null || n === gravado} onClick={() => void salvar()}>{salvando ? "Salvando..." : "Salvar regra do CRQ"}</button>
        {erro ? <p className="campo-erro" role="alert">{erro}</p> : <p className="form-hint">Hoje o CRQ permite {CRQ_EMPRESAS_PADRAO}. Mude só se a regra do conselho mudar: o site, o contador do menu e a trava do cadastro passam a usar o número novo na hora. Baixar o número não encerra nenhuma RT.</p>}
      </div>
    </article>
  );
}

/** Aba Planos: os limites de cada plano, quantos clientes estão em cada um e o histórico. */
export function ConfiguracaoPlanos({ planos, clientesPorPlano, onSalvo, showToast }: {
  planos: LinhaPlano[];
  clientesPorPlano: Record<string, number>;
  onSalvo: () => Promise<void>;
  showToast: (m: string) => void;
}) {
  const inicial = () => Object.fromEntries(PLANOS_PADRAO.map((p) => [p, paraRascunho(limitesDaLinha(planos.find((l) => l.plan === p)))])) as Record<string, Rascunho>;
  const [rascunhos, setRascunhos] = useState(inicial);
  const [salvando, setSalvando] = useState(false);
  const [historico, setHistorico] = useState<Mudanca[]>([]);
  // Recarregou do banco (depois de salvar): a tela mostra o que ficou gravado
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setRascunhos(inicial()); }, [planos]);
  useEffect(() => {
    if (!supabase) return;
    void supabase.from("limit_changes").select("id, tenant_id, plan, changed_by_name, before, after, created_at").is("tenant_id", null).order("created_at", { ascending: false }).limit(10)
      .then(({ data }) => setHistorico((data ?? []) as Mudanca[]));
  }, [planos]);

  const erros = PLANOS_PADRAO.flatMap((p) => { const r = validarLimites(doRascunho(rascunhos[p])); return r.ok ? [] : [`${ROTULO_PLANO[p]}: ${r.erro}`]; });

  const salvar = async () => {
    if (erros.length) { showToast(erros[0]); return; }
    setSalvando(true);
    try {
      await chamarFuncao("plataforma", { acao: "salvar_planos", planos: Object.fromEntries(PLANOS_PADRAO.map((p) => [p, doRascunho(rascunhos[p])])) });
      showToast("Limites dos planos salvos. Valem na hora para os clientes desses planos.");
      await onSalvo();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Não consegui salvar os limites.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="config-planos">
      <RegraCrq showToast={showToast} />
      <article className="panel">
        <PanelHeader title="Limites de cada plano" subtitle="Mudou aqui, vale na hora para todos os clientes do plano. Baixar um limite não apaga nada: quem já passou dele só não cadastra mais." />
        <div className="planos-grade">
          {PLANOS_PADRAO.map((p) => (
            <section key={p} className="plano-cartao" aria-labelledby={`plano-${p}`}>
              <header>
                <h3 id={`plano-${p}`}>{ROTULO_PLANO[p]}</h3>
                {p === PLANO_A_VENDA && <span className="plan-chip">À venda no site · {PRECO_A_VENDA}/mês</span>}
                <small>{clientesPorPlano[p] ?? 0} {(clientesPorPlano[p] ?? 0) === 1 ? "cliente" : "clientes"}</small>
              </header>
              <CamposLimite prefixo={ROTULO_PLANO[p]} rascunho={rascunhos[p]} onChange={(r) => setRascunhos({ ...rascunhos, [p]: r })} />
            </section>
          ))}
        </div>
        <p className="form-hint planos-nota">
          <b>Personalizado</b> ({clientesPorPlano.custom ?? 0} {(clientesPorPlano.custom ?? 0) === 1 ? "cliente" : "clientes"}): não tem limites aqui. Na ficha do cliente, em <b>Plano e limites</b>, você escolhe Personalizado e preenche os limites combinados com ele.
          {" "}O plano <b>{ROTULO_PLANO[PLANO_A_VENDA]}</b> é o que aparece no site, e os limites dele são mostrados lá.
        </p>
        {erros.length > 0 && <p className="campo-erro planos-erro" role="alert">{erros[0]}</p>}
      </article>

      <article className="panel">
        <PanelHeader title="Histórico dos planos" subtitle="As últimas mudanças nos limites de cada plano." />
        <div className="config-ia-corpo"><Historico itens={historico} /></div>
      </article>

      <div className="config-ia-salvar">
        <small>Os limites são conferidos no banco: químicos ao convidar ou reativar, IA a cada pedido.</small>
        <button className="button primary" onClick={() => void salvar()} disabled={salvando || erros.length > 0}>{salvando ? "Salvando..." : "Salvar limites dos planos"}</button>
      </div>
    </div>
  );
}

export interface PlanoDoEscritorio {
  id: string;
  plan: string;
  limit_ai_calls_month?: number | null;
  limit_chemists?: number | null;
  manual_billing?: boolean | null;
}

/** Ficha do cliente: plano, limites (próprios no Personalizado), uso atual e histórico. */
export function PlanoDoCliente({ escritorio, planos, quimicosAtivos, maiorRtsPorQuimico, onSalvar }: {
  escritorio: PlanoDoEscritorio;
  planos: LinhaPlano[];
  quimicosAtivos: number;
  maiorRtsPorQuimico: number;
  onSalvar: (corpo: Record<string, unknown>) => Promise<unknown>;
}) {
  const proprios: Limites = { ia_pedidos_mes: escritorio.limit_ai_calls_month ?? null, quimicos: escritorio.limit_chemists ?? null };
  const doPlano = (p: string) => limitesDaLinha(planos.find((l) => l.plan === p));
  const [plano, setPlano] = useState<Plano>((escritorio.plan as Plano) ?? PLANO_A_VENDA);
  const [rascunho, setRascunho] = useState<Rascunho>(paraRascunho(escritorio.plan === "custom" ? proprios : doPlano(escritorio.plan)));
  const [manual, setManual] = useState(Boolean(escritorio.manual_billing));
  const [salvando, setSalvando] = useState(false);
  const [historico, setHistorico] = useState<Mudanca[]>([]);

  const carregarHistorico = () => {
    if (!supabase) return;
    void supabase.from("limit_changes").select("id, tenant_id, plan, changed_by_name, before, after, created_at").eq("tenant_id", escritorio.id).order("created_at", { ascending: false }).limit(10)
      .then(({ data }) => setHistorico((data ?? []) as Mudanca[]));
  };
  useEffect(carregarHistorico, [escritorio.id]);

  const trocarPlano = (novo: Plano) => {
    // Ao passar para o Personalizado, os campos começam com os limites que o cliente tem hoje
    if (novo === "custom" && plano !== "custom") setRascunho(paraRascunho(doPlano(plano)));
    setPlano(novo);
  };

  const validacao = plano === "custom" ? validarLimites(doRascunho(rascunho)) : null;
  const vigentes: Limites = plano === "custom" ? (validacao?.ok ? validacao.valor : proprios) : doPlano(plano);
  const acima = [
    vigentes.quimicos !== null && quimicosAtivos > vigentes.quimicos ? `o escritório tem ${quimicosAtivos} químicos com acesso` : null,
  ].filter(Boolean);

  const salvar = async () => {
    if (validacao && !validacao.ok) return;
    setSalvando(true);
    try {
      await onSalvar({ acao: "editar_plano", tenant_id: escritorio.id, plano, cobranca_manual: manual, ...(plano === "custom" ? { limites: doRascunho(rascunho) } : {}) });
      carregarHistorico();
    } finally {
      setSalvando(false);
    }
  };

  return (
    <section className="ficha-plano" aria-labelledby="ficha-plano-titulo">
      <h3 className="ficha-titulo" id="ficha-plano-titulo">Plano e limites</h3>
      <div className="ficha-plano-corpo">
        <Field label="Plano">
          <select value={plano} onChange={(e) => trocarPlano(e.target.value as Plano)}>
            {PLANOS.map((p) => <option key={p} value={p}>{ROTULO_PLANO[p]}{p === PLANO_A_VENDA ? " (vendido no site)" : ""}</option>)}
          </select>
        </Field>
        {plano === "custom" ? (
          <>
            <p className="form-hint">Limites combinados com este cliente. Valem só para ele.</p>
            <CamposLimite prefixo="este cliente" rascunho={rascunho} onChange={setRascunho} />
            {validacao && !validacao.ok && <p className="campo-erro" role="alert">{validacao.erro}</p>}
          </>
        ) : (
          <ul className="limites-resumo" aria-label={`Limites do plano ${ROTULO_PLANO[plano]}`}>
            {CAMPOS_LIMITE.map((c) => <li key={c}>{textoLimite(c, vigentes[c])}</li>)}
            <li className="form-hint">Os limites deste plano mudam na aba <b>Planos</b> (valem para todos os clientes dele).</li>
          </ul>
        )}
        <p className="limites-uso" data-testid="limites-uso">Hoje: {quimicosAtivos} {quimicosAtivos === 1 ? "químico" : "químicos"} com acesso · o químico com mais RTs tem {maiorRtsPorQuimico} em vigor.</p>
        {acima.length > 0 && <p className="fin-aviso" role="status">Acima do limite: {acima.join(" e ")}. Nada é apagado; só não dá para cadastrar ou convidar além do limite.</p>}
        <label className="check-row"><input type="checkbox" checked={manual} onChange={(e) => setManual(e.target.checked)} /> Cobrança manual: a Kiwify não altera a situação nem a data de pagamento deste cliente</label>
        <div className="ficha-salvar sem-margem"><button type="button" className="button primary" disabled={salvando || Boolean(validacao && !validacao.ok)} onClick={() => void salvar()}>{salvando ? "Salvando..." : "Salvar plano e limites"}</button></div>
        <h4 className="limites-historico-titulo">Histórico</h4>
        <Historico itens={historico} />
      </div>
    </section>
  );
}
