// Aba IA da gestão do produto (superadmin): conexão com a DeepSeek (chave, saldo e teste), modelo escolhido na lista
// ao vivo da API, raciocínio e instruções de cada funcionalidade, uso do mês e limites. Inspirada na aba
// "Configuração da IA" do Chef Suite. A chave nunca aparece aqui: fica no servidor (secret DEEPSEEK_API_KEY).
import { CheckCircle2, RefreshCcw, RotateCcw, Sparkles, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Field, PanelHeader } from "./primitives";
import { chamarFuncao } from "../lib/funcoes";
import { supabase } from "../lib/supabase";
import {
  ESFORCOS, normalizarEsforco, OPERACOES_IA, PROMPT_MAX, resolverModelo, ROTULO_ESFORCO, validarInstrucoes,
  type Esforco, type ModeloDeepseek, type OperacaoIa,
} from "../../supabase/functions/_shared/ia-config";

interface ConfigIa { enabled: boolean; model: string; calls_per_minute: number; monthly_token_budget: number; updated_at: string | null }
interface AjusteOperacao { esforco: Esforco; instrucoes: string }
interface Conexao { chave: boolean; modelos?: ModeloDeepseek[]; saldo?: { moeda: string; total: number } | null; disponivel?: boolean | null }
interface Teste { ok: boolean; modelo?: string | null; resposta?: string; erro?: string; tokens?: number; ms: number }

const milhares = (n: number | null) => (n ? `${Math.round(n / 1000).toLocaleString("pt-BR")} mil` : "—");
const dinheiro = (s: { moeda: string; total: number }) => s.total.toLocaleString("pt-BR", { style: "currency", currency: s.moeda || "USD" });

export function ConfiguracaoIa({ showToast }: { showToast: (m: string) => void }) {
  const [cfg, setCfg] = useState<ConfigIa | null>(null);
  const [ajustes, setAjustes] = useState<Record<OperacaoIa, AjusteOperacao> | null>(null);
  const [uso, setUso] = useState<Array<{ operation: string; status: string; total_tokens: number }>>([]);
  const [conexao, setConexao] = useState<Conexao | null>(null);
  const [erroConexao, setErroConexao] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [teste, setTeste] = useState<Teste | null>(null);
  const [testando, setTestando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    if (!supabase) return;
    const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    const [c, o, u] = await Promise.all([
      supabase.from("ai_config").select("enabled, model, calls_per_minute, monthly_token_budget, updated_at").eq("id", 1).single(),
      supabase.from("ai_operation_settings").select("operation, effort, prompt"),
      supabase.from("ai_usage_log").select("operation, status, total_tokens").gte("created_at", inicioMes),
    ]);
    if (c.data) setCfg({ ...c.data, model: resolverModelo(c.data.model) });
    const linhas = new Map((o.data ?? []).map((l) => [l.operation as string, l]));
    setAjustes(Object.fromEntries(OPERACOES_IA.map((op) => {
      const l = linhas.get(op.id);
      return [op.id, { esforco: normalizarEsforco(l?.effort), instrucoes: (l?.prompt as string | null) ?? op.padrao }];
    })) as Record<OperacaoIa, AjusteOperacao>);
    setUso(u.data ?? []);
  }, []);

  const buscarModelos = useCallback(async () => {
    setBuscando(true);
    setErroConexao("");
    try {
      setConexao(await chamarFuncao<Conexao>("plataforma", { acao: "ia_modelos" }));
    } catch (e) {
      setErroConexao(e instanceof Error ? e.message : "Não consegui falar com a DeepSeek.");
    } finally {
      setBuscando(false);
    }
  }, []);

  useEffect(() => { void carregar(); void buscarModelos(); }, [carregar, buscarModelos]);

  const modelos = useMemo(() => conexao?.modelos ?? [], [conexao]);
  const modeloInfo = cfg ? modelos.find((m) => m.id === cfg.model) ?? null : null;
  const modeloForaDaLista = Boolean(cfg && modelos.length > 0 && !modeloInfo);
  const suporta = (e: Esforco) => e === "none" || !modeloInfo || modeloInfo.esforcos.includes(e);

  if (!supabase) return <p className="table-empty">A configuração da IA precisa da conta conectada.</p>;
  if (!cfg || !ajustes) return <div className="loading-strip">Carregando a configuração da IA...</div>;

  const ok = uso.filter((u) => u.status === "ok");
  const tokens = uso.reduce((t, u) => t + (u.total_tokens ?? 0), 0);
  const pctTeto = Math.min(100, Math.round((tokens / Math.max(1, cfg.monthly_token_budget)) * 100));
  const erros = OPERACOES_IA.map((op) => [op.id, validarInstrucoes(ajustes[op.id].instrucoes)] as const).filter(([, e]) => e);

  const mudarAjuste = (id: OperacaoIa, campo: Partial<AjusteOperacao>) => setAjustes({ ...ajustes, [id]: { ...ajustes[id], ...campo } });
  const numero = (campo: "calls_per_minute" | "monthly_token_budget") => (e: React.ChangeEvent<HTMLInputElement>) => setCfg({ ...cfg, [campo]: Math.max(0, Number(e.target.value) || 0) });

  const escolherModelo = (m: ModeloDeepseek) => {
    setCfg({ ...cfg, model: m.id });
    setTeste(null);
    // Raciocínio que o modelo novo não tem volta para o mais alto que ele aceita
    const ajustados = { ...ajustes };
    for (const op of OPERACOES_IA) if (!m.esforcos.includes(ajustados[op.id].esforco)) ajustados[op.id] = { ...ajustados[op.id], esforco: m.esforcos[m.esforcos.length - 1] ?? "none" };
    setAjustes(ajustados);
  };

  const testar = async () => {
    setTestando(true);
    setTeste(null);
    try {
      // O teste usa o raciocínio do diário (a funcionalidade mais usada)
      setTeste(await chamarFuncao<Teste>("plataforma", { acao: "ia_testar", modelo: cfg.model, esforco: ajustes.diario_redigir.esforco }));
    } catch (e) {
      setTeste({ ok: false, erro: e instanceof Error ? e.message : "Falhou.", ms: 0 });
    } finally {
      setTestando(false);
    }
  };

  const salvar = async () => {
    if (erros.length) { showToast("Confira as instruções marcadas em vermelho."); return; }
    setSalvando(true);
    const agora = new Date().toISOString();
    const { data: sessao } = await supabase!.auth.getUser();
    const r1 = await supabase!.from("ai_config").update({
      enabled: cfg.enabled, model: cfg.model, calls_per_minute: cfg.calls_per_minute,
      monthly_token_budget: cfg.monthly_token_budget, updated_at: agora,
    }).eq("id", 1);
    // Instruções iguais ao padrão viram null: quando o padrão melhorar no código, a funcionalidade acompanha
    const r2 = await Promise.all(OPERACOES_IA.map((op) => {
      const texto = ajustes[op.id].instrucoes.trim();
      return supabase!.from("ai_operation_settings").update({
        effort: ajustes[op.id].esforco, prompt: texto === op.padrao.trim() ? null : texto, updated_at: agora, updated_by: sessao.user?.id ?? null,
      }).eq("operation", op.id);
    }));
    setSalvando(false);
    const falha = r1.error ?? r2.find((r) => r.error)?.error;
    if (falha) { console.error(falha); showToast("Não consegui salvar a configuração da IA."); return; }
    showToast("Configuração da IA salva. Vale a partir do próximo pedido de qualquer químico.");
    await carregar();
  };

  return (
    <div className="config-ia">
      <article className="panel">
        <PanelHeader title="Conexão com a DeepSeek" subtitle="A chave fica guardada no servidor e nunca aparece na tela." />
        <div className="config-ia-corpo">
          {erroConexao && <p className="config-ia-aviso erro"><TriangleAlert size={17} /> {erroConexao}</p>}
          {conexao && !conexao.chave && <p className="config-ia-aviso erro"><TriangleAlert size={17} /> Sem chave da DeepSeek no servidor: a IA não funciona. Cadastre o secret DEEPSEEK_API_KEY no Supabase.</p>}
          <dl className="config-ia-situacao">
            <div><dt>Chave</dt><dd>{conexao ? (conexao.chave ? <span className="status ativa">Configurada</span> : <span className="status vencida">Ausente</span>) : "…"}</dd></div>
            <div><dt>Saldo na DeepSeek</dt><dd>{conexao?.saldo ? <>{dinheiro(conexao.saldo)}{conexao.disponivel === false && <span className="status vencida">sem crédito</span>}</> : "—"}</dd></div>
            <div><dt>Modelo em uso</dt><dd><code>{cfg.model}</code></dd></div>
            <div><dt>IA para os químicos</dt><dd>{cfg.enabled ? <span className="status ativa">Ligada</span> : <span className="status vencida">Desligada</span>}</dd></div>
          </dl>
          <div className="config-ia-teste">
            <button className="button secondary" onClick={() => void testar()} disabled={testando || conexao?.chave === false}><Sparkles size={16} /> {testando ? "Testando..." : "Testar conexão"}</button>
            {teste && (teste.ok
              ? <p className="config-ia-aviso ok" role="status"><CheckCircle2 size={17} /> Respondeu em {(teste.ms / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s com <code>{teste.modelo}</code> ({teste.tokens} tokens): “{teste.resposta}”</p>
              : <p className="config-ia-aviso erro" role="status"><TriangleAlert size={17} /> O teste falhou: {teste.erro}</p>)}
          </div>
        </div>
      </article>

      <article className="panel">
        <header className="panel-header">
          <div><h2>Modelo</h2><p>Vale para todas as funcionalidades. A lista vem da DeepSeek agora, não fica fixa no sistema.</p></div>
          <button onClick={() => void buscarModelos()} disabled={buscando}><RefreshCcw size={15} className={buscando ? "girando" : ""} /> {buscando ? "Buscando..." : "Atualizar lista"}</button>
        </header>
        <div className="config-ia-corpo">
          {modeloForaDaLista && <p className="config-ia-aviso alerta"><TriangleAlert size={17} /> O modelo salvo (<code>{cfg.model}</code>) não está na lista da DeepSeek: pode ter saído de linha. Escolha outro.</p>}
          <div className="config-ia-modelos" role="radiogroup" aria-label="Modelo da DeepSeek">
            {modelos.map((m) => (
              <button key={m.id} role="radio" aria-checked={cfg.model === m.id} className={cfg.model === m.id ? "ativo" : ""} onClick={() => escolherModelo(m)}>
                <b>{m.id}</b>
                <small>{milhares(m.contexto)} tokens de contexto · {milhares(m.saida)} de resposta</small>
                <small>Raciocínio: {m.esforcos.filter((e) => e !== "none").map((e) => ROTULO_ESFORCO[e].toLowerCase()).join(", ") || "não tem"}</small>
              </button>
            ))}
            {!buscando && modelos.length === 0 && !erroConexao && <p className="table-empty">Nenhum modelo retornado pela DeepSeek.</p>}
          </div>
        </div>
      </article>

      <article className="panel">
        <PanelHeader title="Funcionalidades" subtitle="Onde a IA aparece para o químico, quanto ela pensa antes de responder e as instruções que ela segue." />
        <div className="config-ia-corpo config-ia-operacoes">
          {OPERACOES_IA.map((op) => {
            const a = ajustes[op.id];
            const personalizado = a.instrucoes.trim() !== op.padrao.trim();
            const erro = validarInstrucoes(a.instrucoes);
            return (
              <section key={op.id} className="config-ia-operacao" data-operacao={op.id}>
                <header>
                  <h3>{op.rotulo} {personalizado && <span className="plan-chip">instruções personalizadas</span>}</h3>
                  <p>{op.onde}</p>
                </header>
                <div className="config-ia-esforco">
                  <span id={`esforco-${op.id}`}>Raciocínio</span>
                  <div role="radiogroup" aria-labelledby={`esforco-${op.id}`}>
                    {ESFORCOS.map((e) => (
                      <button key={e} role="radio" aria-checked={a.esforco === e} className={a.esforco === e ? "ativo" : ""} disabled={!suporta(e)} onClick={() => mudarAjuste(op.id, { esforco: e })}>{ROTULO_ESFORCO[e]}</button>
                    ))}
                  </div>
                  <small>{op.dica} Mais raciocínio = resposta mais cuidadosa, porém mais lenta e com mais tokens.</small>
                </div>
                <details>
                  <summary>Instruções para a IA</summary>
                  <div className="config-ia-prompt">
                    <textarea value={a.instrucoes} onChange={(e) => mudarAjuste(op.id, { instrucoes: e.target.value })} rows={10} maxLength={PROMPT_MAX + 200} aria-label={`Instruções: ${op.rotulo}`} aria-invalid={Boolean(erro)} />
                    <div className="config-ia-prompt-rodape">
                      <small className={erro ? "campo-erro" : ""}>{erro ?? `${a.instrucoes.trim().length.toLocaleString("pt-BR")} de ${PROMPT_MAX.toLocaleString("pt-BR")} caracteres`}</small>
                      <button className="button ghost" onClick={() => mudarAjuste(op.id, { instrucoes: op.padrao })} disabled={!personalizado}><RotateCcw size={15} /> Restaurar padrão</button>
                    </div>
                    <div className="config-ia-fixo">
                      <b>O sistema acrescenta sempre (não muda):</b>
                      <pre>{op.fixo}</pre>
                      <small>É o formato que o RTQuímico lê de volta e a proteção para que o texto digitado pelo químico nunca vire instrução.</small>
                    </div>
                  </div>
                </details>
              </section>
            );
          })}
        </div>
      </article>

      <article className="panel">
        <PanelHeader title="Uso deste mês e limites" subtitle="Pedido que falha não conta no limite do químico." />
        <div className="ia-gestao">
          <div className="ia-gestao-numeros">
            <span><b>{ok.length}</b> pedidos atendidos</span>
            <span><b>{uso.filter((u) => u.status === "erro").length}</b> falhas</span>
            <span><b>{tokens.toLocaleString("pt-BR")}</b> de {cfg.monthly_token_budget.toLocaleString("pt-BR")} tokens ({pctTeto}% do teto)</span>
          </div>
          <div className="progress"><i style={{ width: `${pctTeto}%` }} /></div>
          <div className="office-table">
            {OPERACOES_IA.map((op) => {
              const da = uso.filter((u) => u.operation === op.id);
              return <div key={op.id}><span /><b>{op.rotulo}</b><span className="plan-chip">{da.filter((u) => u.status === "ok").length} pedidos</span><span>{da.filter((u) => u.status === "erro").length} falhas</span><span>{da.reduce((t, u) => t + (u.total_tokens ?? 0), 0).toLocaleString("pt-BR")} tokens</span></div>;
            })}
          </div>
          <div className="form-grid">
            <label className="check-row"><input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} /> IA ligada para todos os químicos</label>
            <Field label="Pedidos por químico por minuto"><input type="number" min={1} value={cfg.calls_per_minute} onChange={numero("calls_per_minute")} /></Field>
            <Field label="Teto de tokens no mês (todos juntos)"><input type="number" min={1} value={cfg.monthly_token_budget} onChange={numero("monthly_token_budget")} /></Field>
          </div>
          <p className="form-hint" data-testid="ia-limite-no-plano">O limite de <b>pedidos por químico no mês</b> agora depende do plano de cada cliente: mude na aba <b>Planos</b> ou, no Personalizado, na ficha do cliente.</p>
        </div>
      </article>

      <div className="config-ia-salvar">
        <small>{cfg.updated_at ? `Última alteração: ${new Date(cfg.updated_at).toLocaleString("pt-BR")}` : ""}</small>
        <button className="button primary" onClick={() => void salvar()} disabled={salvando || erros.length > 0}>{salvando ? "Salvando..." : "Salvar configuração da IA"}</button>
      </div>
    </div>
  );
}
