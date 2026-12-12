// Gestão do produto (superadmin): clientes (escritórios ou químicos independentes) e contas. Cria cliente com senha
// temporária, edita, pausa e reativa a assinatura, arquiva e restaura (soft delete) e exclui de vez (LGPD).
// Tudo que muda dado passa pela Edge Function `plataforma`; a tela só lê pelo RLS do superadmin.
// Cinco abas (?aba= na URL): Clientes (escritórios), Contas (os logins dentro de cada cliente), Planos (limites de
// cada plano e a regra do CRQ; o Personalizado fica na ficha do cliente), Serviços (catálogo dos projetos e etapas
// padrão) e IA (DeepSeek).
// Celular (WhatsApp) de cada químico: link que abre a conversa e "Enviar pelo WhatsApp" do acesso (onboarding).
import { Bot, Building2, Copy, FolderKanban, Gauge, KeyRound, MessageCircle, Plus, Search, ShieldCheck, UsersRound } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Field, MenuAcoes, Modal, PanelHeader } from "./primitives";
import { TabelaUsuarios, type Acao, type UsuarioPlataforma } from "./gestao";
import { ConfiguracaoIa } from "./gestao-ia";
import { ConfiguracaoServicos } from "./gestao-servicos";
import { ConfiguracaoPlanos, PlanoDoCliente, type LinhaPlano } from "./gestao-planos";
import { dataCurta, iniciais, plural, rotuloPapel, ROTULO_PLANO } from "../lib/contas";
import { chamarFuncao } from "../lib/funcoes";
import { supabase } from "../lib/supabase";
import { termoDaUrl } from "../lib/rotas";
import { papelDe } from "../lib/papeis";
import { usuariosDemo } from "../data/mock";
import { CampoCelular, LinkWhatsapp } from "./whatsapp";
import { EmailCopiavel } from "./copiar";
import { erroCelular, formatarCelular, linkWhatsapp, mensagemDeAcesso } from "../../supabase/functions/_shared/celular";
import {
  combina, FILTROS_CLIENTE, FILTROS_CONTA, paraCampoData, passaFiltroCliente, passaFiltroConta, rotuloSituacao, tomSituacao,
  type Escritorio, type FiltroCliente, type FiltroConta,
} from "../lib/plataforma";
import { confirmaExclusao, ROTULO_SITUACAO, SITUACOES } from "../../supabase/functions/_shared/plataforma";
import { confirmar } from "./confirmar";
import { enderecoEmUmaLinha, type LinhaTitular } from "../lib/cadastro-titular";
import { formatarDocumento } from "../lib/portal";

interface RtResumo { id: string; tenant_id: string; company_name: string; status: string; end_date: string; user_id: string | null }
interface Pagamento { id: string; event_type: string; status: string; created_at: string }
interface SenhaGerada { titulo: string; nome: string; email: string; senha: string; celular: string | null }

const ROTULO_PAGAMENTO: Record<string, string> = { aplicado: "aplicado", ignorado: "ignorado", sem_escritorio: "sem escritório", cobranca_manual: "cobrança manual (não aplicado)" };
const ROTULO_RT: Record<string, string> = { active: "Ativa", pending: "Pendente", expired: "Vencida", canceled: "Encerrada" };
const TOM_RT: Record<string, string> = { active: "ativa", pending: "pendente", expired: "vencida", canceled: "neutro" };

type Aba = "clientes" | "contas" | "planos" | "servicos" | "ia";
const ABAS: Aba[] = ["clientes", "contas", "planos", "servicos", "ia"];
/** Aba da URL; vindo da busca geral (?q=), abre Contas, que é onde a busca procura. */
const abaDaUrl = (): Aba => {
  const p = new URLSearchParams(window.location.search);
  const aba = p.get("aba") as Aba | null;
  return aba && ABAS.includes(aba) ? aba : p.get("q") ? "contas" : "clientes";
};

export function Plataforma({ showToast }: { showToast: (m: string) => void }) {
  const [usuarios, setUsuarios] = useState<UsuarioPlataforma[]>(supabase ? [] : usuariosDemo);
  const [escritorios, setEscritorios] = useState<Escritorio[]>([]);
  const [rts, setRts] = useState<RtResumo[]>([]);
  const [planos, setPlanos] = useState<LinhaPlano[]>([]);
  const [carregando, setCarregando] = useState(Boolean(supabase));
  const [erro, setErro] = useState("");
  const [filtroCliente, setFiltroCliente] = useState<FiltroCliente>("ativos");
  const [buscaCliente, setBuscaCliente] = useState("");
  const [filtroConta, setFiltroConta] = useState<FiltroConta>("todos");
  const [buscaConta, setBuscaConta] = useState(termoDaUrl);
  const [criando, setCriando] = useState(false);
  const [fichaId, setFichaId] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState<Escritorio | null>(null);
  const [editandoConta, setEditandoConta] = useState<UsuarioPlataforma | null>(null);
  const [senha, setSenha] = useState<SenhaGerada | null>(null);
  const [aba, setAba] = useState<Aba>(abaDaUrl);
  const trocarAba = (nova: Aba) => {
    setAba(nova);
    window.history.replaceState(null, "", `${window.location.pathname}?aba=${nova}`);
  };

  const carregar = useCallback(async () => {
    if (!supabase) return;
    const [perfis, tenants, todasRts, limites] = await Promise.all([
      supabase.from("profiles").select("id, name, email, phone, role, crq_number, crq_state, created_at, active, deleted_at, must_change_password, tenant_id, tenants(name, plan)").order("created_at", { ascending: false }),
      supabase.from("tenants").select("id, name, plan, subscription_status, trial_ends_at, paid_until, billing_email, paused_at, archived_at, created_at, limit_ai_calls_month, limit_chemists, manual_billing").order("name"),
      supabase.from("technical_responsibilities").select("id, tenant_id, company_name, status, end_date, user_id").order("company_name"),
      supabase.from("plan_limits").select("plan, ai_calls_month, chemists, updated_at"),
    ]);
    const falha = perfis.error ?? tenants.error ?? todasRts.error ?? limites.error;
    if (falha) {
      console.error(falha);
      setErro("Não consegui carregar os clientes da plataforma.");
    } else {
      setErro("");
      setUsuarios((perfis.data ?? []) as unknown as UsuarioPlataforma[]);
      setEscritorios((tenants.data ?? []) as Escritorio[]);
      setRts((todasRts.data ?? []) as RtResumo[]);
      setPlanos((limites.data ?? []) as LinhaPlano[]);
    }
    setCarregando(false);
  }, []);
  useEffect(() => { void carregar(); }, [carregar]);

  /** Chama a função e recarrega; devolve a resposta (ou null, com o erro no aviso). */
  const agir = async <T,>(corpo: Record<string, unknown>, ok?: string): Promise<T | null> => {
    try {
      const resposta = await chamarFuncao<T>("plataforma", corpo);
      if (ok) showToast(ok);
      await carregar();
      return resposta;
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Não consegui concluir.");
      return null;
    }
  };

  // O escritório da gestão do produto (onde mora o superadmin) não é cliente
  const idsGestao = useMemo(() => new Set(usuarios.filter((u) => papelDe(u.role) === "superadmin").map((u) => u.tenant_id)), [usuarios]);
  const clientes = useMemo(() => escritorios.filter((e) => !idsGestao.has(e.id)), [escritorios, idsGestao]);
  const pessoasDe = useCallback((id: string) => usuarios.filter((u) => u.tenant_id === id), [usuarios]);
  const titularDe = useCallback((id: string) => usuarios.find((u) => u.tenant_id === id && u.role === "tenant_admin" && !u.deleted_at), [usuarios]);

  const clientesVisiveis = clientes.filter((e) => passaFiltroCliente(e, filtroCliente) && combina(buscaCliente, e.name, e.billing_email, titularDe(e.id)?.name, titularDe(e.id)?.email));
  const contasVisiveis = usuarios.filter((u) => passaFiltroConta(papelDe(u.role), Boolean(u.deleted_at), filtroConta) && combina(buscaConta, u.name, u.email));

  const emUso = clientes.filter((e) => !e.archived_at);
  const quimicos = usuarios.filter((u) => !u.deleted_at && (u.role === "tenant_admin" || u.role === "tenant_member")).length;
  const rtsAtivas = rts.filter((r) => r.status === "active").length;

  const acoesCliente = (e: Escritorio): Acao[] => {
    const lista: Acao[] = [{ texto: "Abrir ficha do cliente", fazer: () => setFichaId(e.id) }];
    if (e.archived_at) {
      lista.push({ texto: "Restaurar cliente", fazer: () => void agir({ acao: "restaurar", tenant_id: e.id }, `${e.name} restaurado.`) });
      lista.push({ texto: "Excluir de vez", perigo: true, fazer: () => setExcluindo(e) });
      return lista;
    }
    lista.push(e.subscription_status === "paused"
      ? { texto: "Reativar assinatura", fazer: () => void agir({ acao: "reativar", tenant_id: e.id }, `Assinatura de ${e.name} reativada.`) }
      : { texto: "Pausar assinatura", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: `Pausar a assinatura de ${e.name}?`, texto: "Os químicos só vão ver Assinatura e Configurações até o pagamento entrar ou você reativar.", acao: "Pausar assinatura", perigo: true })) await agir({ acao: "pausar", tenant_id: e.id }, `Assinatura de ${e.name} pausada.`); })() });
    lista.push({ texto: "Arquivar cliente", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: `Arquivar ${e.name}?`, texto: "Ninguém do escritório consegue entrar, e os dados ficam guardados para restaurar.", acao: "Arquivar cliente", perigo: true })) await agir({ acao: "arquivar", tenant_id: e.id }, `${e.name} arquivado.`); })() });
    return lista;
  };

  const acoesConta = (u: UsuarioPlataforma): Acao[] => {
    const p = papelDe(u.role);
    if (p !== "tenant_admin" && p !== "tenant_member") return [];
    if (u.deleted_at) return [{ texto: "Restaurar conta", fazer: () => void agir({ acao: "restaurar_quimico", user_id: u.id }, `Conta de ${u.name} restaurada.`) }];
    return [
      { texto: "Editar nome, e-mail e celular", fazer: () => setEditandoConta(u) },
      { texto: "Gerar senha temporária", fazer: async () => {
        const r = await agir<{ email: string; senha_temporaria: string; celular?: string | null }>({ acao: "senha_temporaria", user_id: u.id });
        if (r) setSenha({ titulo: `Nova senha temporária de ${u.name}`, nome: u.name, email: r.email, senha: r.senha_temporaria, celular: r.celular ?? u.phone ?? null });
      } },
      p === "tenant_member"
        ? { texto: "Tornar titular do escritório", fazer: () => void chamarEquipe({ acao: "mudar_papel", user_id: u.id, papel: "tenant_admin" }, `${u.name} agora é titular.`) }
        : { texto: "Tornar químico da equipe", fazer: () => void chamarEquipe({ acao: "mudar_papel", user_id: u.id, papel: "tenant_member" }, `${u.name} agora é da equipe.`) },
      u.active === false
        ? { texto: "Reativar acesso", fazer: () => void chamarEquipe({ acao: "ativar", user_id: u.id }, `Acesso de ${u.name} reativado.`) }
        : { texto: "Desativar acesso", fazer: () => void (async () => { if (await confirmar({ titulo: `Desativar o acesso de ${u.name}?`, texto: "Os dados ficam guardados.", acao: "Desativar acesso", perigo: true })) await chamarEquipe({ acao: "desativar", user_id: u.id }, `Acesso de ${u.name} desativado.`); })() },
      { texto: "Excluir conta", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: `Excluir a conta de ${u.name}?`, texto: "O login é bloqueado e os registros ficam guardados (dá para restaurar em \"Excluídos\").", acao: "Excluir conta", perigo: true })) await agir({ acao: "excluir_quimico", user_id: u.id }, `Conta de ${u.name} excluída.`); })() },
    ];
  };

  // Papel e acesso continuam na função equipe (a mesma usada pelo titular)
  const chamarEquipe = async (corpo: Record<string, unknown>, ok: string) => {
    try {
      await chamarFuncao("equipe", corpo);
      showToast(ok);
      await carregar();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Não consegui concluir.");
    }
  };

  const ficha = fichaId ? clientes.find((e) => e.id === fichaId) ?? null : null;

  return (
    <>
      {carregando && <div className="loading-strip">Carregando clientes da plataforma...</div>}
      {erro && <div className="loading-strip erro">{erro}</div>}
      <div className="rt-visoes abas-gestao" role="tablist" aria-label="Seções da gestão">
        <button role="tab" id="aba-clientes" aria-selected={aba === "clientes"} aria-controls="painel-gestao" className={aba === "clientes" ? "active" : ""} onClick={() => trocarAba("clientes")}><Building2 size={17} /> Clientes <small>{emUso.length}</small></button>
        <button role="tab" id="aba-contas" aria-selected={aba === "contas"} aria-controls="painel-gestao" className={aba === "contas" ? "active" : ""} onClick={() => trocarAba("contas")}><KeyRound size={17} /> Contas <small>{usuarios.filter((u) => !u.deleted_at).length}</small></button>
        <button role="tab" id="aba-planos" aria-selected={aba === "planos"} aria-controls="painel-gestao" className={aba === "planos" ? "active" : ""} onClick={() => trocarAba("planos")}><Gauge size={17} /> Planos</button>
        <button role="tab" id="aba-servicos" aria-selected={aba === "servicos"} aria-controls="painel-gestao" className={aba === "servicos" ? "active" : ""} onClick={() => trocarAba("servicos")}><FolderKanban size={17} /> Serviços</button>
        <button role="tab" id="aba-ia" aria-selected={aba === "ia"} aria-controls="painel-gestao" className={aba === "ia" ? "active" : ""} onClick={() => trocarAba("ia")}><Bot size={17} /> IA</button>
      </div>
      <div id="painel-gestao" role="tabpanel" aria-labelledby={`aba-${aba}`}>
      {aba === "clientes" && <>
      <section className="stat-grid">
        {([
          ["Clientes", emUso.length, "escritórios e independentes", Building2],
          ["Químicos", quimicos, "titulares e equipe", UsersRound],
          ["Pausados", emUso.filter((e) => e.subscription_status === "paused").length, "sem acesso até pagar", ShieldCheck],
          ["RTs ativas", rtsAtivas, "em todos os clientes", ShieldCheck],
        ] as const).map(([rotulo, valor, detalhe, Icone]) => (
          <article className="stat-card" key={rotulo}><div className="stat-icon blue"><Icone size={21} /></div><span>{rotulo}</span><strong>{valor}</strong><small>{detalhe}</small></article>
        ))}
      </section>

      <article className="panel table-panel">
        <header className="panel-header cabecalho-clientes">
          <div><h2>Clientes</h2><p>Cada cliente é um escritório: com equipe ou um químico independente sozinho.</p></div>
          {supabase && <button className="button primary" onClick={() => setCriando(true)}><Plus size={17} /> Novo cliente</button>}
        </header>
        <div className="toolbar">
          <label className="search-field"><Search size={17} /><input value={buscaCliente} onChange={(e) => setBuscaCliente(e.target.value)} placeholder="Buscar por escritório, titular ou e-mail" aria-label="Buscar cliente" /></label>
          <div className="filter-tabs">
            {FILTROS_CLIENTE.map(([id, rotulo]) => <button key={id} className={filtroCliente === id ? "active" : ""} aria-pressed={filtroCliente === id} onClick={() => setFiltroCliente(id)}>{rotulo}</button>)}
          </div>
        </div>
        {clientesVisiveis.length === 0 ? <p className="table-empty">Nenhum cliente aqui.</p> : (
          <div className="office-table clientes-table">
            {clientesVisiveis.map((e) => {
              const pessoas = pessoasDe(e.id).filter((u) => !u.deleted_at);
              const titular = titularDe(e.id);
              const rtsDele = rts.filter((r) => r.tenant_id === e.id);
              return (
                <div key={e.id}>
                  <span className="avatar small">{iniciais(e.name)}</span>
                  <button className="cliente-nome" onClick={() => setFichaId(e.id)}><b>{e.name}</b><small>{titular ? `${titular.name} · ${titular.email}` : "Sem titular"}</small></button>
                  <i className={`status ${tomSituacao(e)}`}>{rotuloSituacao(e)}</i>
                  <span>{ROTULO_PLANO[e.plan] ?? e.plan} · {pessoas.length <= 1 ? "Independente" : plural(pessoas.length, "químico", "químicos")}</span>
                  <span>{rtsDele.filter((r) => r.status === "active").length} de {rtsDele.length} RTs ativas</span>
                  {supabase ? <MenuAcoes rotulo={e.name} acoes={acoesCliente(e)} /> : <span />}
                </div>
              );
            })}
          </div>
        )}
      </article>
      </>}

      {aba === "contas" && (
      <article className="panel table-panel">
        <PanelHeader title="Contas" subtitle="Cada conta é um login dentro de um cliente: o químico titular e quem ele pôs na equipe." />
        <div className="toolbar">
          <label className="search-field"><Search size={17} /><input value={buscaConta} onChange={(e) => setBuscaConta(e.target.value)} placeholder="Buscar por nome ou e-mail" aria-label="Buscar usuário" /></label>
          <div className="filter-tabs">
            {FILTROS_CONTA.map(([id, rotulo]) => <button key={id} className={filtroConta === id ? "active" : ""} aria-pressed={filtroConta === id} onClick={() => setFiltroConta(id)}>{rotulo}</button>)}
          </div>
        </div>
        <TabelaUsuarios usuarios={contasVisiveis} mostrarEscritorio acoesDe={supabase ? acoesConta : undefined} />
      </article>
      )}

      {aba === "planos" && <ConfiguracaoPlanos planos={planos} showToast={showToast} onSalvo={carregar}
        clientesPorPlano={emUso.reduce<Record<string, number>>((conta, e) => ({ ...conta, [e.plan]: (conta[e.plan] ?? 0) + 1 }), {})} />}

      {aba === "servicos" && <ConfiguracaoServicos showToast={showToast} />}

      {aba === "ia" && <ConfiguracaoIa showToast={showToast} />}
      </div>

      {criando && <NovoClienteModal onClose={() => setCriando(false)} onCriar={async (dados) => {
        const r = await agir<{ email: string; senha_temporaria: string; celular: string | null }>({ acao: "criar_cliente", ...dados }, `Cliente ${dados.escritorio || dados.nome} criado.`);
        if (!r) return;
        setCriando(false);
        setSenha({ titulo: "Cliente criado", nome: dados.nome, email: r.email, senha: r.senha_temporaria, celular: r.celular });
      }} />}

      {ficha && <FichaCliente
        escritorio={ficha}
        planos={planos}
        onSalvarPlano={(corpo) => agir(corpo, "Plano e limites do cliente salvos.")}
        pessoas={pessoasDe(ficha.id)}
        rts={rts.filter((r) => r.tenant_id === ficha.id)}
        onClose={() => setFichaId(null)}
        onSalvar={(campos) => agir({ acao: "editar_escritorio", tenant_id: ficha.id, ...campos }, "Dados do cliente salvos.")}
        acoes={acoesCliente(ficha).filter((a) => a.texto !== "Abrir ficha do cliente")}
      />}

      {excluindo && <ExcluirClienteModal escritorio={excluindo} onClose={() => setExcluindo(null)} onExcluir={async (confirmacao) => {
        const r = await agir({ acao: "excluir_escritorio", tenant_id: excluindo.id, confirmacao }, `${excluindo.name} excluído de vez.`);
        if (r) { setExcluindo(null); setFichaId(null); }
      }} />}

      {editandoConta && <EditarContaModal conta={editandoConta} onClose={() => setEditandoConta(null)} onSalvar={async (nome, email, celular) => {
        const r = await agir({ acao: "editar_quimico", user_id: editandoConta.id, nome, email, celular }, `Dados de ${nome} salvos.`);
        if (r) setEditandoConta(null);
      }} />}

      {senha && <SenhaTemporariaModal {...senha} onClose={() => setSenha(null)} onCopiar={() => showToast("Copiado.")} />}
    </>
  );
}

interface DadosNovoCliente { escritorio: string; nome: string; email: string; email_cobranca: string; celular: string }

function NovoClienteModal({ onClose, onCriar }: { onClose: () => void; onCriar: (dados: DadosNovoCliente) => Promise<void> }) {
  const [dados, setDados] = useState<DadosNovoCliente>({ escritorio: "", nome: "", email: "", email_cobranca: "", celular: "" });
  const erro = erroCelular(dados.celular);
  const [enviando, setEnviando] = useState(false);
  const campo = (nome: keyof DadosNovoCliente) => ({ value: dados[nome], onChange: (e: { target: { value: string } }) => setDados({ ...dados, [nome]: e.target.value }) });
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (erro) return;
    setEnviando(true);
    try { await onCriar(dados); } finally { setEnviando(false); }
  };
  return (
    <Modal title="Novo cliente" subtitle="Cria o escritório e o login do químico titular. Ele entra com uma senha temporária e troca no primeiro acesso." onClose={onClose}>
      <form onSubmit={enviar}>
        <div className="form-grid">
          <Field label="Nome do químico titular"><input {...campo("nome")} required minLength={2} autoComplete="off" autoFocus /></Field>
          <Field label="E-mail de login do titular"><input type="email" {...campo("email")} required autoComplete="off" /></Field>
          <CampoCelular rotulo="Celular do titular (WhatsApp, opcional)" valor={dados.celular} onChange={(v) => setDados({ ...dados, celular: v })} erro={erro} />
          <Field label="Nome do escritório"><input {...campo("escritorio")} placeholder="Vazio = nome do químico (independente)" autoComplete="off" /></Field>
          <Field label="E-mail de cobrança (opcional)"><input type="email" {...campo("email_cobranca")} placeholder="Vazio = e-mail do titular" autoComplete="off" /></Field>
        </div>
        <p className="form-hint">O cliente começa com 7 dias de teste grátis. Você pode mudar o status e as datas na ficha dele.</p>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={enviando || Boolean(erro)}>{enviando ? "Criando..." : "Criar cliente"}</button></footer>
      </form>
    </Modal>
  );
}

function SenhaTemporariaModal({ titulo, nome, email, senha, celular, onClose, onCopiar }: SenhaGerada & { onClose: () => void; onCopiar: () => void }) {
  const texto = mensagemDeAcesso({ nome, email, senha, endereco: `${window.location.origin}/entrar` });
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); onCopiar(); } catch { /* sem permissão de área de transferência: o texto está na tela */ }
  };
  return (
    <Modal title={titulo} subtitle="Esta senha aparece só agora. Passe ao cliente; no primeiro login ele cria a própria." onClose={onClose}>
      <dl className="fin-calc senha-temporaria">
        <div><dt>E-mail</dt><dd><EmailCopiavel email={email} /></dd></div>
        <div><dt>Senha temporária</dt><dd><code data-testid="senha-temporaria">{senha}</code></dd></div>
        {celular && <div><dt>Celular</dt><dd>{formatarCelular(celular)}</dd></div>}
      </dl>
      {!celular && <p className="form-hint">Sem celular cadastrado. Para mandar o acesso pelo WhatsApp, cadastre em Contas › ⋮ › Editar nome, e-mail e celular.</p>}
      <footer>
        <button type="button" className="button secondary" onClick={() => void copiar()}><Copy size={16} /> Copiar acesso</button>
        {celular && <a className="button secondary" href={linkWhatsapp(celular, texto)} target="_blank" rel="noopener noreferrer"><MessageCircle size={16} /> Enviar pelo WhatsApp</a>}
        <button className="button primary" onClick={onClose}>Pronto</button>
      </footer>
    </Modal>
  );
}

function EditarContaModal({ conta, onClose, onSalvar }: { conta: UsuarioPlataforma; onClose: () => void; onSalvar: (nome: string, email: string, celular: string) => Promise<void> }) {
  const [nome, setNome] = useState(conta.name);
  const [email, setEmail] = useState(conta.email);
  const [celular, setCelular] = useState(formatarCelular(conta.phone));
  const erro = erroCelular(celular);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (erro) return;
    setEnviando(true);
    try { await onSalvar(nome, email, celular); } finally { setEnviando(false); }
  };
  return (
    <Modal title="Editar conta" subtitle={`${rotuloPapel(conta.role)} · ${conta.tenants?.name ?? "sem escritório"}. O novo e-mail passa a ser o login.`} onClose={onClose}>
      <form onSubmit={enviar}>
        <div className="form-grid">
          <Field label="Nome completo"><input value={nome} onChange={(e) => setNome(e.target.value)} required minLength={2} autoFocus /></Field>
          <Field label="E-mail de login"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          <CampoCelular rotulo="Celular (WhatsApp, opcional)" valor={celular} onChange={setCelular} erro={erro} />
        </div>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={enviando || Boolean(erro)}>{enviando ? "Salvando..." : "Salvar"}</button></footer>
      </form>
    </Modal>
  );
}

function ExcluirClienteModal({ escritorio, onClose, onExcluir }: { escritorio: Escritorio; onClose: () => void; onExcluir: (confirmacao: string) => Promise<void> }) {
  const [digitado, setDigitado] = useState("");
  const [enviando, setEnviando] = useState(false);
  const ok = confirmaExclusao(digitado, escritorio.name);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    setEnviando(true);
    try { await onExcluir(digitado); } finally { setEnviando(false); }
  };
  return (
    <Modal title="Excluir cliente de vez" subtitle="Use só para pedido de eliminação de dados (LGPD). Apaga logins, RTs, diário, POPs, financeiro e arquivos. Não tem volta." onClose={onClose}>
      <form onSubmit={enviar}>
        <Field label={`Digite "${escritorio.name}" para confirmar`}><input value={digitado} onChange={(e) => setDigitado(e.target.value)} autoComplete="off" aria-label="Nome do escritório para confirmar" autoFocus /></Field>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button danger" disabled={!ok || enviando}>{enviando ? "Excluindo..." : "Excluir de vez"}</button></footer>
      </form>
    </Modal>
  );
}

function FichaCliente({ escritorio, planos, onSalvarPlano, pessoas, rts, acoes, onClose, onSalvar }: {
  escritorio: Escritorio;
  planos: LinhaPlano[];
  onSalvarPlano: (corpo: Record<string, unknown>) => Promise<unknown>;
  pessoas: UsuarioPlataforma[];
  rts: RtResumo[];
  acoes: Acao[];
  onClose: () => void;
  onSalvar: (campos: Record<string, unknown>) => Promise<unknown>;
}) {
  const [form, setForm] = useState({
    nome: escritorio.name,
    email_cobranca: escritorio.billing_email ?? "",
    situacao: escritorio.subscription_status ?? "trial",
    fim_teste: paraCampoData(escritorio.trial_ends_at),
    pago_ate: paraCampoData(escritorio.paid_until),
  });
  const [salvando, setSalvando] = useState(false);
  const [pagamentos, setPagamentos] = useState<Pagamento[] | null>(supabase ? null : []);
  const [cadastro, setCadastro] = useState<Partial<LinhaTitular> | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    if (!supabase) return;
    void supabase.from("billing_events").select("id, event_type, status, created_at").eq("tenant_id", escritorio.id).order("created_at", { ascending: false }).limit(20)
      .then(({ data }) => setPagamentos((data ?? []) as Pagamento[]));
    void supabase.from("tenant_kyc").select("*").eq("tenant_id", escritorio.id).maybeSingle()
      .then(({ data }) => setCadastro((data ?? null) as Partial<LinhaTitular> | null));
  }, [escritorio.id]);

  const campo = (nome: keyof typeof form) => ({ value: form[nome], onChange: (e: { target: { value: string } }) => setForm({ ...form, [nome]: e.target.value }) });
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try { await onSalvar(form); } finally { setSalvando(false); }
  };

  return (
    <Modal title={escritorio.name} subtitle={`${rotuloSituacao(escritorio)}${escritorio.created_at ? ` · cliente desde ${dataCurta(escritorio.created_at)}` : ""}`} onClose={onClose}>
      {acoes.length > 0 && (
        <div className="ficha-acoes">
          {acoes.map((a) => <button key={a.texto} type="button" className={`button ${a.perigo ? "danger-ghost" : "secondary"}`} onClick={a.fazer}>{a.texto}</button>)}
        </div>
      )}

      <form onSubmit={salvar}>
        <h3 className="ficha-titulo">Dados e assinatura</h3>
        <div className="form-grid">
          <Field label="Nome do escritório"><input {...campo("nome")} required minLength={2} /></Field>
          <Field label="E-mail de cobrança"><input type="email" {...campo("email_cobranca")} /></Field>
          <Field label="Status da assinatura">
            <select {...campo("situacao")}>{SITUACOES.map((s) => <option key={s} value={s}>{ROTULO_SITUACAO[s]}</option>)}</select>
          </Field>
          <Field label="Fim do teste grátis"><input type="date" {...campo("fim_teste")} /></Field>
          <Field label="Pago até"><input type="date" {...campo("pago_ate")} /></Field>
        </div>
        <div className="ficha-salvar"><button className="button primary" disabled={salvando}>{salvando ? "Salvando..." : "Salvar dados"}</button></div>
      </form>

      <h3 className="ficha-titulo">Cadastro do titular</h3>
      {cadastro === undefined ? <p className="table-empty">Carregando...</p> : !cadastro || !Object.entries(cadastro).some(([k, v]) => v && !["tenant_id", "updated_at", "updated_by"].includes(k)) ? (
        <p className="table-empty">O titular ainda não preencheu os dados de cadastro (é opcional por enquanto).</p>
      ) : (
        <dl className="ficha-cadastro">
          <dt>Tipo</dt><dd>{cadastro.person_kind === "pj" ? "Empresa" : cadastro.person_kind === "pf" ? "Pessoa física" : "—"}</dd>
          <dt>{cadastro.person_kind === "pj" ? "CNPJ" : "CPF"}</dt><dd>{cadastro.document ? formatarDocumento(cadastro.document) : "—"}</dd>
          <dt>{cadastro.person_kind === "pj" ? "Razão social" : "Nome"}</dt><dd>{cadastro.legal_name ?? "—"}{cadastro.trade_name ? ` (${cadastro.trade_name})` : ""}</dd>
          {cadastro.municipal_registration && <><dt>Inscrição municipal</dt><dd>{cadastro.municipal_registration}</dd></>}
          {cadastro.person_kind === "pj" && <><dt>Responsável legal</dt><dd>{[cadastro.legal_rep_name, cadastro.legal_rep_cpf ? `CPF ${formatarDocumento(cadastro.legal_rep_cpf)}` : null].filter(Boolean).join(" · ") || "—"}</dd></>}
          <dt>Endereço</dt><dd>{enderecoEmUmaLinha(cadastro) || "—"}</dd>
        </dl>
      )}

      <PlanoDoCliente escritorio={escritorio} planos={planos} onSalvar={onSalvarPlano}
        quimicosAtivos={pessoas.filter((u) => !u.deleted_at && u.active !== false && (u.role === "tenant_admin" || u.role === "tenant_member")).length}
        maiorRtsPorQuimico={Math.max(0, ...Object.values(rts.filter((r) => (r.status === "active" || r.status === "pending") && r.user_id)
          .reduce<Record<string, number>>((conta, r) => ({ ...conta, [r.user_id!]: (conta[r.user_id!] ?? 0) + 1 }), {})))} />

      <h3 className="ficha-titulo">Pessoas ({pessoas.length})</h3>
      <ul className="ficha-lista">
        {pessoas.map((u) => (
          <li key={u.id}>
            <span><b>{u.name}</b><small><EmailCopiavel email={u.email} /></small>{u.phone && <LinkWhatsapp celular={u.phone} nome={u.name} />}</span>
            <span>{rotuloPapel(u.role)}</span>
            <i className={`status ${u.deleted_at || u.active === false ? "vencida" : "ativa"}`}>{u.deleted_at ? "Excluído" : u.active === false ? "Desativado" : "Com acesso"}</i>
          </li>
        ))}
      </ul>

      <h3 className="ficha-titulo">RTs ({rts.length})</h3>
      {rts.length === 0 ? <p className="table-empty">Nenhuma RT cadastrada.</p> : (
        <ul className="ficha-lista">
          {rts.map((r) => (
            <li key={r.id}>
              <span><b>{r.company_name}</b><small>Vigência até {new Date(`${r.end_date}T12:00:00`).toLocaleDateString("pt-BR")}</small></span>
              <span>{pessoas.find((p) => p.id === r.user_id)?.name ?? "—"}</span>
              <i className={`status ${TOM_RT[r.status] ?? "neutro"}`}>{ROTULO_RT[r.status] ?? r.status}</i>
            </li>
          ))}
        </ul>
      )}

      <h3 className="ficha-titulo">Pagamentos na Kiwify</h3>
      {pagamentos === null ? <p className="table-empty">Carregando...</p> : pagamentos.length === 0 ? <p className="table-empty">Nenhum aviso de pagamento recebido.</p> : (
        <ul className="ficha-lista">
          {pagamentos.map((p) => (
            <li key={p.id}>
              <span><b>{p.event_type}</b><small>{new Date(p.created_at).toLocaleString("pt-BR")}</small></span>
              <span />
              <i className={`status ${p.status === "aplicado" ? "ativa" : "neutro"}`}>{ROTULO_PAGAMENTO[p.status] ?? p.status}</i>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
