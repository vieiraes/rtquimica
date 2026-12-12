import { CheckCircle2, LifeBuoy } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { initialActions, initialAlerts, initialRts } from "./data/mock";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import { enviarFoto, removerFoto } from "./lib/foto-perfil";
import { desde, formatDate, formatDateTime } from "./lib/format";
import { categoryToDb, mapAction, mapAlert, mapRt, statusToUi } from "./lib/mappers";
import { mudancasRt, regrasEdicao, textoDiarioEdicao } from "./lib/edicao-rt";
import { navegar, paginaDaUrl, ROTA_CRIAR_CONTA, ROTA_DEFINIR_SENHA, ROTAS, tipoLegal, useCaminho, usePagina } from "./lib/rotas";
import { Brand } from "./components/primitives";
import { ComunicacaoModal, CorrecaoModal, NewActionModal, NewRtModal } from "./components/modals";
import type { TipoComunicacao } from "./lib/comunicacao-crq";
import { Pops } from "./components/pops";
import { Header, PageHeading, Sidebar, VoltarAoTopo } from "./components/layout";
import { Ajuda } from "./components/ajuda";
import { TOPICOS } from "./lib/ajuda";
import { topicoDaPagina } from "./lib/ajuda/busca";
import { NOME_DA_PAGINA } from "./lib/ajuda/nomes";
import { Landing } from "./components/landing";
import { AceiteTermos, PaginaLegal } from "./components/legal";
import { AvisoCookies } from "./components/aviso-cookies";
import { InstalarApp } from "./components/instalar-app";
import { RodapeLegal } from "./components/site-footer";
import { PrivacidadeDados } from "./components/privacidade-dados";
import { VERSAO_TERMOS } from "./lib/legal";
import { aplicarCabecalho } from "./lib/seo";
import { registrarVisita } from "./lib/analytics";
import { AuthPage, DefinirSenha } from "./components/auth-page";
import { traduzirErroAuth } from "./lib/auth-erros";
import { Alerts, Dashboard, Profile, type AcoesRt, type PerfilEditavel } from "./components/pages";
import { Financeiro } from "./components/financeiro";
import { Clientes } from "./components/clientes";
import { RecusaDeProposta } from "./components/recusar-proposta";
import { ServicoModal, Servicos } from "./components/servicos";
import { usePortal } from "./lib/portal-dados";
import { empresasComRt, idsDeRt, nomeCliente, semRt } from "./lib/portal";
import { abrirFicha } from "./lib/rotas";
import { CadastroTitular } from "./components/cadastro-titular";
import { GoogleAgenda } from "./components/google-agenda";
import { NotificacoesAgenda } from "./components/notificacoes";
import { esquecerInscricaoDesteAparelho, sincronizarInscricao } from "./lib/notificacoes";
import { Radar } from "./components/radar";
import { Assinatura } from "./components/assinatura";
import { LIMITES_INICIAIS, lerMeusLimites, type MeusLimites } from "./lib/limites";
import { acessoBloqueado, cobrancaAtiva, situacao, type Assinatura as DadosAssinatura } from "./lib/assinatura";
import { atualizarAgendaEmSegundoPlano, categoriaDoDiario, textoDoDiario } from "./lib/agenda";
import { Agenda } from "./components/agenda";
import { Equipe } from "./components/gestao";
import { Plataforma } from "./components/plataforma";
import { acessoDesligado, ehQuimico, PAGINAS_SEM_ASSINATURA, papelDe, paginaInicial, paginasDoPapel, ROTULO_PAPEL } from "./lib/papeis";
import { normalizarCelular } from "../supabase/functions/_shared/celular";
import type { ActionInsertPayload, Alert, AuthPayload, Cliente, Page, Projeto, RT, RtInsertPayload, TechnicalAction } from "./types";
import type { Session } from "@supabase/supabase-js";
import { confirmar } from "./components/confirmar";

interface Profile {
  id: string;
  tenant_id: string;
  role: string;
  email: string;
  name: string;
  crq_number: string | null;
  crq_state: string | null;
  /** Celular (WhatsApp): 55 + DDD + número */
  phone: string | null;
  tax_regime: "pf" | "pj" | null;
  avatar_url: string | null;
  terms_version: string | null;
  terms_accepted_at: string | null;
  /** Senha temporária criada pela gestão do produto: troca obrigatória antes de usar o painel */
  must_change_password?: boolean;
}

function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  /** Quem acabou de trocar a senha temporária nesta aba (id): ver o recarregamento do perfil abaixo. */
  const trocaConcluida = useRef<string | null>(null);
  // booting: primeira leitura da sessão; authLoading: um login/cadastro em andamento
  const [booting, setBooting] = useState(isSupabaseConfigured);
  const [authLoading, setAuthLoading] = useState(false);
  const caminho = useCaminho();
  const [dataLoading, setDataLoading] = useState(false);
  const { pagina: page, ir, substituir } = usePagina();
  // Título e descrição de cada página e a visita no Analytics (só página pública e com consentimento: src/lib/analytics.ts).
  // Lê a URL da janela: o painel troca de página sem avisar o useCaminho.
  useEffect(() => {
    aplicarCabecalho(window.location.pathname);
    registrarVisita(window.location.pathname);
  }, [caminho, page]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [rts, setRts] = useState<RT[]>(isSupabaseConfigured ? [] : initialRts);
  const [alerts, setAlerts] = useState<Alert[]>(isSupabaseConfigured ? [] : initialAlerts);
  const [actions, setActions] = useState<TechnicalAction[]>(isSupabaseConfigured ? [] : initialActions);
  const [modal, setModal] = useState<"rt" | "action" | "projeto" | null>(null);
  // Modais abertos a partir da ficha do cliente ou do projeto: já vêm com o cliente (e o projeto) escolhidos
  const [rtDoCliente, setRtDoCliente] = useState<Cliente | null>(null);
  // "Registrar no diário" de um compromisso: já vem com cliente, serviço, categoria e texto, e o registro fica ligado a ele
  const [registroInicial, setRegistroInicial] = useState<{ clienteId?: string | null; projetoId?: string | null; rtId?: string | number | null; descricao?: string; categoria?: string; compromissoId?: string; dataAtuacao?: string | null } | undefined>(undefined);
  const [corrigindo, setCorrigindo] = useState<TechnicalAction | null>(null);
  const [projetoDoCliente, setProjetoDoCliente] = useState<string | null>(null);
  // Novo serviço já como proposta (e com o tipo escolhido, quando vem de uma sugestão do segmento)
  const [opcoesServico, setOpcoesServico] = useState<{ proposta?: boolean; servicoId?: string }>({});
  // Proposta de RT aceita: o formulário da RT ocupa o serviço dela
  const [propostaRt, setPropostaRt] = useState<Projeto | null>(null);
  const [comunicacao, setComunicacao] = useState<{ rt: RT; tipo: TipoComunicacao } | null>(null);
  const [editandoRt, setEditandoRt] = useState<RT | null>(null);
  const [toast, setToast] = useState("");
  // Estável: Financeiro e Google Agenda dependem dela para carregar (recriada a cada render, recarregavam a cada aviso)
  const showToast = useCallback((message: string) => setToast(message), []);
  const [perfilFalhou, setPerfilFalhou] = useState(false);
  const [honorariosAtrasados, setHonorariosAtrasados] = useState(isSupabaseConfigured ? 0 : 1);
  const [radarNovas, setRadarNovas] = useState(isSupabaseConfigured ? 0 : 3);
  const [assinatura, setAssinatura] = useState<DadosAssinatura | null>(null);
  const [limites, setLimites] = useState<MeusLimites>(LIMITES_INICIAIS);

  // Objeto estável: o Financeiro recarrega quando o perfil muda, não a cada render do App
  const perfilFinanceiro = useMemo(
    () => (profile ? { id: profile.id, tenantId: profile.tenant_id, regime: profile.tax_regime } : null),
    [profile],
  );

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!supabase) {
      setBooting(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setBooting(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // Aparelho com notificações ativas: liga a inscrição a quem entrou (e refaz se o navegador a trocou)
  useEffect(() => {
    if (session?.user.id) void sincronizarInscricao().catch(() => {});
  }, [session?.user.id]);

  useEffect(() => {
    if (!supabase || !session?.user) return;
    const client = supabase;

    // Perfil primeiro: o papel decide o que carregar (superadmin e empresa não carregam RTs)
    const loadData = async () => {
      setDataLoading(true);
      setPerfilFalhou(false);
      try {
        const profileResult = await client.from("profiles").select("*").eq("id", session.user.id).single();
        if (profileResult.error) throw profileResult.error;
        const perfil = profileResult.data as Profile;
        // A troca da senha temporária dispara USER_UPDATED e este recarregamento corre junto com o rpc que desliga o
        // aviso: se a leitura chegar atrasada, não pode trazer a tela de troca de volta
        if (trocaConcluida.current === perfil.id) perfil.must_change_password = false;
        setProfile(perfil);
        const papel = papelDe(perfil.role);
        if (!ehQuimico(papel)) return;
        void carregarAssinatura(perfil.tenant_id);

        const [rtsResult, checklistsResult] = await Promise.all([
          client.from("technical_responsibilities").select("*").order("created_at", { ascending: false }),
          client.from("checklists").select("rt_id, progress"),
        ]);
        if (rtsResult.error) throw rtsResult.error;
        const progressoPorRt = new Map((checklistsResult.data ?? []).map((c) => [c.rt_id, c.progress as number]));
        setRts((rtsResult.data ?? []).map((row) => ({ ...mapRt(row), progresso: progressoPorRt.get(row.id) ?? null })));

        const [alertsResult, actionsResult] = await Promise.all([
          client.from("alerts").select("*").order("created_at", { ascending: false }),
          client
            .from("technical_actions")
            .select("*, technical_responsibilities(company_name), clients(name, trade_name)")
            .order("action_date", { ascending: false }),
        ]);
        if (alertsResult.error) throw alertsResult.error;
        if (actionsResult.error) throw actionsResult.error;
        setAlerts((alertsResult.data ?? []).map((row) => mapAlert(row)));
        setActions((actionsResult.data ?? []).map((row) => mapAction(row)));
        await Promise.all([contarAtrasados(), contarRadar(session.user.id)]);
      } catch (error) {
        console.error(error);
        setPerfilFalhou(true);
        showToast("Não consegui carregar seus dados. Tente de novo em instantes.");
      } finally {
        setDataLoading(false);
      }
    };

    void loadData();
  }, [session, showToast]);

  // Assinatura do escritório (Kiwify): situação, fim do teste e até quando está pago
  // e os limites do plano (contador de RTs, Equipe, Assinatura)
  async function carregarAssinatura(tenantId: string) {
    if (!supabase) return;
    const [{ data }, { data: meus }] = await Promise.all([
      supabase.from("tenants").select("subscription_status, trial_ends_at, paid_until").eq("id", tenantId).maybeSingle(),
      supabase.rpc("meus_limites").maybeSingle<MeusLimites>(),
    ]);
    if (data) setAssinatura({ status: data.subscription_status, trialEndsAt: data.trial_ends_at, paidUntil: data.paid_until });
    setLimites(lerMeusLimites(meus));
  }

  // Honorários vencidos e não recebidos: badge no menu Financeiro
  async function contarAtrasados() {
    if (!supabase) return;
    const { count } = await supabase
      .from("financial_entries")
      .select("id", { count: "exact", head: true })
      .eq("kind", "receita")
      .is("paid_on", null)
      .lt("due_date", new Date().toLocaleDateString("sv-SE"));
    setHonorariosAtrasados(count ?? 0);
  }

  // Novidades do radar dos últimos 30 dias que a pessoa ainda não leu: badge no menu
  async function contarRadar(userId: string) {
    if (!supabase) return;
    const [itens, lidos] = await Promise.all([
      supabase.from("regulatory_items").select("id").gte("published_at", desde(30)),
      supabase.from("regulatory_reads").select("item_id").eq("user_id", userId),
    ]);
    const jaLidos = new Set((lidos.data ?? []).map((r) => r.item_id));
    setRadarNovas((itens.data ?? []).filter((i) => !jaLidos.has(i.id)).length);
  }

  // Resultado da busca geral: abre a página com o termo na URL (?q=); a chave remonta a página para ela ler o termo
  const [chaveBusca, setChaveBusca] = useState(0);
  const abrirDaBusca = (pagina: Page, termo?: string) => {
    goTo(pagina);
    if (termo) window.history.replaceState(null, "", `${ROTAS[pagina]}?q=${encodeURIComponent(termo)}`);
    setChaveBusca((n) => n + 1);
  };

  const goTo = (next: Page) => {
    ir(next);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Central de ajuda num assunto (/ajuda?topico=…); o popstate avisa a página de ajuda se ela já estiver aberta
  const abrirAjuda = (topico?: string) => {
    goTo("ajuda");
    window.history.replaceState(null, "", topico ? `${ROTAS.ajuda}?topico=${encodeURIComponent(topico)}` : ROTAS.ajuda);
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  // Aviso "Primeira vez aqui?" no Dashboard até a pessoa abrir o guia ou dispensar (guardado por login, neste aparelho)
  const chavePrimeiraVez = `rtq-primeira-vez-${session?.user.id ?? "demo"}`;
  const [primeiraVezDispensada, setPrimeiraVezDispensada] = useState<string | null>(null);
  const mostrarPrimeiraVez = primeiraVezDispensada !== chavePrimeiraVez && (() => { try { return !localStorage.getItem(chavePrimeiraVez); } catch { return false; } })();
  const dispensarPrimeiraVez = () => {
    try { localStorage.setItem(chavePrimeiraVez, new Date().toISOString()); } catch { /* sem armazenamento: some só nesta sessão */ }
    setPrimeiraVezDispensada(chavePrimeiraVez);
  };


  // Foto do perfil: arquivo novo envia (já reduzida), null remove
  const trocarFoto = async (arquivo: File | null) => {
    if (!profile) return;
    try {
      const url = arquivo ? await enviarFoto(profile.id, arquivo) : null;
      if (!arquivo) await removerFoto(profile.id);
      setProfile({ ...profile, avatar_url: url });
      showToast(arquivo ? "Foto do perfil atualizada." : "Foto removida.");
    } catch (erro) {
      showToast(erro instanceof Error ? erro.message : "Não consegui trocar a foto.");
    }
  };

  const displayName = profile?.name ?? session?.user.email?.split("@")[0] ?? "Mariana Tavares";
  const crq = isSupabaseConfigured ? profile?.crq_number ?? null : "04289123";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "RT";
  const loggedIn = isSupabaseConfigured ? Boolean(session) : authenticated;
  const papel = papelDe(profile?.role);
  const quimico = ehQuimico(papel);
  const subtitulo = !isSupabaseConfigured ? "Modo demonstração" : quimico && crq ? `CRQ ${crq}` : papel ? ROTULO_PAPEL[papel] : "";
  const perfilCarregado = !isSupabaseConfigured || profile !== null;
  // Cobrança só vale com o checkout da Kiwify configurado (a pausa da gestão vale sempre); sem pagamento, só Assinatura e Configurações
  const estadoAssinatura = situacao(assinatura);
  const bloqueado = ehQuimico(papel) && acessoBloqueado(assinatura);
  // Limite do plano: conta as RTs em vigor de quem está logado (no escritório com equipe, cada químico tem o seu)
  // Para o limite, a RT cadastrada e ainda pendente de comunicação já é do químico (o banco conta igual)
  // Regra do CRQ: empresas (clientes distintos) com RT em vigor de quem está logado
  const minhasRtsAtivas = empresasComRt(rts, session?.user.id);
  const portal = usePortal(quimico, profile?.tenant_id, session?.user.id);
  // Cada RT tem o seu serviço (cliente, honorário, vigência e situação vêm da RT por gatilho): mudou a RT, relê os serviços
  const recarregarServicos = portal.recarregar;
  useEffect(() => { void recarregarServicos().catch((e) => console.error(e)); }, [rts, recarregarServicos]);

  // Página fora do papel (ex.: superadmin em /painel, empresa em /diario) vai para a inicial do papel;
  // logado numa URL que não é do painel (ex.: "/" da landing), fixa a URL da página atual.
  useEffect(() => {
    if (!loggedIn || !perfilCarregado || caminho === ROTA_DEFINIR_SENHA) return;
    if (!paginasDoPapel(papel).includes(page)) substituir(paginaInicial(papel));
    else if (bloqueado && !PAGINAS_SEM_ASSINATURA.includes(page)) substituir("assinatura");
    else if (paginaDaUrl(window.location.pathname) === null) substituir(page);
  }, [loggedIn, page, perfilCarregado, papel, substituir, caminho, bloqueado]);

  // Entrar ou criar conta com o Google: o Supabase Auth faz o OAuth e volta para o painel já logado.
  // Na primeira vez a conta e o escritório nascem pelo trigger handle_new_user (nome e foto do Google).
  const entrarComGoogle = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${ROTAS.dashboard}`, queryParams: { prompt: "select_account" } },
    });
    if (error) showToast(traduzirErroAuth(error.message));
  };

  const handleAuth = async (payload: AuthPayload) => {
    if (!supabase) {
      setAuthenticated(true);
      return;
    }

    setAuthLoading(true);
    try {
      const result = payload.mode === "login"
        ? await supabase.auth.signInWithPassword({
          email: payload.email,
          password: payload.password,
        })
        : await supabase.auth.signUp({
          email: payload.email,
          password: payload.password,
          options: {
            data: {
              nome: payload.name,
              numero_crq: payload.crq,
              crq_estado: "SP",
              // o formulário só envia com a caixa "Li e aceito" marcada; o banco grava a hora do servidor
              aceite_termos: VERSAO_TERMOS,
            },
          },
        });

      if (result.error) throw result.error;
      // Com confirmação de e-mail ligada (produção), o cadastro volta sem sessão até a pessoa clicar no link
      if (payload.mode === "signup" && !result.data.session) showToast("Conta criada. Confirme pelo link que enviamos para o seu e-mail.");
      else showToast(payload.mode === "login" ? "Login realizado." : "Conta criada e conectada.");
    } catch (error) {
      console.error(error);
      showToast(traduzirErroAuth(error instanceof Error ? error.message : undefined));
    } finally {
      setAuthLoading(false);
    }
  };

  const esqueciSenha = async (email: string) => {
    if (!supabase) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showToast("Digite o seu e-mail no campo acima e clique de novo."); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}${ROTA_DEFINIR_SENHA}` });
    showToast(error ? traduzirErroAuth(error.message) : `Se ${email} tiver conta, chega um e-mail com o link para criar uma nova senha.`);
  };

  const definirSenha = async (senha: string) => {
    if (!supabase) return;
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) throw new Error(traduzirErroAuth(error.message));
    // Quem entrou com a senha temporária da gestão: a troca está feita
    if (profile?.must_change_password) {
      const { error: erroAviso } = await supabase.rpc("concluir_troca_de_senha");
      if (erroAviso) throw new Error("A senha foi salva, mas não consegui concluir. Tente de novo.");
      trocaConcluida.current = profile.id;
      setProfile({ ...profile, must_change_password: false });
    }
    showToast("Senha salva. Bem-vindo ao RTQuímico.");
    navegar(ROTAS[paginaInicial(papel)], { substituir: true });
  };

  const handleLogout = async () => {
    if (supabase) {
      await esquecerInscricaoDesteAparelho();
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      setRts([]);
      setAlerts([]);
      setActions([]);
    }
    setAuthenticated(false);
    navegar("/", { substituir: true });
  };

  const refreshAlerts = async () => {
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase
      .from("alerts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    setAlerts((data ?? []).map((row) => mapAlert(row)));
  };

  const saveRt = async (payload: RtInsertPayload) => {
    if (!supabase || !session?.user) {
      const rt: RT = {
        id: Date.now(),
        empresa: payload.empresa,
        cnpj: payload.cnpj,
        documento: payload.documento,
        numero: payload.numero || "Sem número",
        inicio: formatDate(payload.inicio),
        vigencia: formatDate(payload.vigencia),
        status: "Pendente",
        regional: payload.regional,
        progresso: null,
        clienteId: payload.clienteId ?? null,
        honorarioMensal: payload.honorarioMensal ?? null,
      };
      setRts((current) => [rt, ...current]);
      setAlerts((current) => [
        { id: Date.now(), level: "warning", title: "Comunicação ao CRQ pendente", text: `Comunique a nova RT de ${rt.empresa} em até 24 horas.`, time: "Agora", read: false },
        ...current,
      ]);
      return;
    }

    const { data, error } = await supabase
      .from("technical_responsibilities")
      .insert({
        tenant_id: profile?.tenant_id,
        user_id: session.user.id,
        company_name: payload.empresa,
        company_cnpj: payload.cnpj,
        document_type: payload.documento,
        document_number: payload.numero || null,
        start_date: payload.inicio,
        end_date: payload.vigencia,
        // O status segue a comunicação (gatilho no banco): já comunicada nasce Ativa e sem o alerta de 24 h
        status: "pending",
        crq_start_communicated_at: payload.jaComunicada ? new Date(`${payload.inicio}T12:00:00`).toISOString() : null,
        crq_region: payload.regional,
        notes: payload.observacoes,
        // Da ficha do cliente vai o cliente; do formulário da RT, o banco acha ou cria o cliente pelo CNPJ
        client_id: payload.clienteId ?? null,
        // Proposta de RT aceita: o gatilho aproveita o serviço da proposta em vez de criar outro
        service_id: payload.propostaId ?? null,
        monthly_fee_cents: payload.honorarioMensal ?? null,
        company_legal_name: payload.empresaDados?.razaoSocial ?? null,
        company_cnae: payload.empresaDados?.cnae ?? null,
        company_cnae_description: payload.empresaDados?.cnaeDescricao ?? null,
        company_city: payload.empresaDados?.municipio ?? null,
        company_state: payload.empresaDados?.uf ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    setRts((current) => [mapRt(data), ...current]);
    // RT de CNPJ novo cria o cliente no banco, e a proposta aceita muda de situação: as listas precisam saber
    if (payload.propostaId || !portal.clientes.some((c) => c.id === data.client_id)) void portal.recarregar();
    await refreshAlerts();
    atualizarAgendaEmSegundoPlano();
  };

  const saveAction = async (payload: ActionInsertPayload): Promise<TechnicalAction> => {
    if (!supabase || !session?.user) {
      const nova: TechnicalAction = {
        id: Date.now(),
        rtId: payload.rtId ?? null,
        clienteId: payload.clienteId ?? rts.find((rt) => rt.id === payload.rtId)?.clienteId ?? null,
        projetoId: payload.projetoId ?? null,
        category: payload.category,
        company: payload.company,
        description: payload.description,
        date: payload.dataAtuacao ? formatDateTime(payload.dataAtuacao) : "agora",
        dataIso: payload.dataAtuacao ?? new Date().toISOString(),
        registradoEm: new Date().toISOString(),
        corrigeId: payload.corrigeId ?? null,
        evidence: payload.arquivos?.length ?? 0,
      };
      setActions((current) => [nova, ...current]);
      return nova;
    }

    // Evidências primeiro: vão para a pasta do escritório no bucket documentos (o RLS do Storage exige o tenant na pasta)
    const anexos: Array<{ path: string; name: string; size: number; type: string }> = [];
    for (const arquivo of payload.arquivos ?? []) {
      const path = `${profile?.tenant_id}/diario/${crypto.randomUUID()}-${arquivo.name.normalize("NFD").replace(/[^\w.-]+/g, "_")}`;
      const { error: erroEnvio } = await supabase.storage.from("documentos").upload(path, arquivo);
      if (erroEnvio) {
        if (anexos.length) await supabase.storage.from("documentos").remove(anexos.map((x) => x.path));
        throw new Error(`Não consegui enviar ${arquivo.name}.`);
      }
      anexos.push({ path, name: arquivo.name, size: arquivo.size, type: arquivo.type });
    }

    const { data, error } = await supabase
      .from("technical_actions")
      .insert({
        tenant_id: profile?.tenant_id,
        rt_id: payload.rtId ?? null,
        client_id: payload.clienteId ?? null,
        service_id: payload.projetoId ?? null,
        category: categoryToDb[payload.category] ?? "outro",
        description: payload.description,
        attachments: anexos,
        // Sem data escolhida, o banco grava agora; a correção sempre leva a data de agora (o banco garante)
        ...(payload.dataAtuacao && !payload.corrigeId ? { action_date: payload.dataAtuacao } : {}),
        ...(payload.corrigeId ? { corrects_id: payload.corrigeId } : {}),
      })
      .select("*, technical_responsibilities(company_name), clients(name, trade_name)")
      .single();

    if (error) throw error;
    const nova = mapAction(data);
    // Data da atuação no passado: o registro entra no lugar dele na linha do tempo, não no topo
    setActions((current) => [nova, ...current].sort((a, b) => (b.dataIso ?? "").localeCompare(a.dataIso ?? "")));
    return nova;
  };

  // A leitura do Google Agenda mudou compromissos, prazos ou o histórico dos serviços: recarrega o que a Agenda mostra
  const recarregarDepoisDoGoogle = async () => {
    await portal.recarregar();
    if (!supabase) return;
    const { data } = await supabase
      .from("technical_actions")
      .select("*, technical_responsibilities(company_name), clients(name, trade_name)")
      .order("action_date", { ascending: false });
    if (data) setActions(data.map((row) => mapAction(row)));
  };

  // Registro automático no histórico do serviço (o prazo mudou arrastando na Agenda): categoria Outro, sem anexos
  const registrarNoHistorico = async ({ clienteId, projetoId, descricao }: { clienteId: string; projetoId: string; descricao: string }) => {
    const empresa = nomeCliente(portal.clientes.find((c) => c.id === clienteId));
    await saveAction({ clienteId, projetoId, category: "Outro", company: empresa, description: descricao });
  };

  const saveProfile = async (dados: PerfilEditavel) => {
    const celular = normalizarCelular(dados.celular);
    if (!celular.ok) { showToast(celular.erro); return; }
    if (supabase && profile) {
      const { data, error } = await supabase
        .from("profiles")
        .update({ name: dados.name, phone: celular.valor, crq_number: dados.crq, crq_state: dados.crqState?.toUpperCase() ?? null, tax_regime: dados.regime })
        .eq("id", profile.id)
        .select()
        .single();
      if (error) {
        console.error(error);
        showToast("Não consegui salvar. Tente de novo.");
        return;
      }
      setProfile(data as Profile);
    }
    showToast("Alterações salvas.");
  };

  /** Registro automático no diário técnico (a RT continua com o texto da ação de quem fez). */
  const registrarNoDiario = async (rt: RT, descricao: string) => {
    if (!supabase || !session?.user) {
      setActions((atual) => [{ id: Date.now(), rtId: rt.id, clienteId: rt.clienteId ?? null, category: "Outro", company: rt.empresa, description: descricao, date: "agora", evidence: 0 }, ...atual]);
      return;
    }
    const { data, error } = await supabase.from("technical_actions")
      .insert({ tenant_id: profile?.tenant_id, rt_id: rt.id, category: "outro", description: descricao, attachments: [] })
      .select("*, technical_responsibilities(company_name), clients(name, trade_name)").single();
    if (error) throw error;
    setActions((atual) => [mapAction(data), ...atual]);
  };

  // Editar a RT: regras por campo em lib/edicao-rt; depois da comunicação ao CRQ, o antes → depois vai para o diário
  const atualizarRt = async (rt: RT, payload: RtInsertPayload) => {
    const mudancas = mudancasRt(rt, payload);
    const honorarioMudou = (payload.honorarioMensal ?? null) !== (rt.honorarioMensal ?? null);
    if (!mudancas.length && !honorarioMudou) return;
    const regras = regrasEdicao(rt, mudancas);
    const coluna: Record<string, string> = { cnpj: "company_cnpj", empresa: "company_name", documento: "document_type", numero: "document_number", regional: "crq_region", inicio: "start_date", vigencia: "end_date", observacoes: "notes" };
    const valor: Record<string, string | null> = { cnpj: payload.cnpj, empresa: payload.empresa, documento: payload.documento, numero: payload.numero || null, regional: payload.regional, inicio: payload.inicio, vigencia: payload.vigencia, observacoes: payload.observacoes.trim() || null };
    const campos: Record<string, unknown> = Object.fromEntries(mudancas.map((m) => [coluna[m.campo], valor[m.campo]]));
    // Honorário é combinado comercial: muda sem ir para o diário (que é prova da atuação técnica)
    if (honorarioMudou) campos.monthly_fee_cents = payload.honorarioMensal ?? null;
    // CNPJ trocado: os dados da Receita acompanham (ou somem, se a consulta não respondeu)
    if (mudancas.some((m) => m.campo === "cnpj")) {
      const e = payload.empresaDados;
      Object.assign(campos, { company_legal_name: e?.razaoSocial ?? null, company_cnae: e?.cnae ?? null, company_cnae_description: e?.cnaeDescricao ?? null, company_city: e?.municipio ?? null, company_state: e?.uf ?? null });
    }
    if (supabase && session?.user) {
      const { data, error } = await supabase.from("technical_responsibilities").update(campos).eq("id", rt.id).select().single();
      if (error) throw error;
      const atualizada = { ...mapRt(data), progresso: rt.progresso };
      setRts((atual) => atual.map((x) => (x.id === rt.id ? atualizada : x)));
      // Vigência nova numa vencida (ou vigência que já passou): o banco muda o status e abre ou fecha o alerta
      if (atualizada.status !== rt.status) await refreshAlerts();
      if (regras.paraDiario.length) await registrarNoDiario(atualizada, textoDiarioEdicao(rt, regras.paraDiario));
      atualizarAgendaEmSegundoPlano();
    }
  };

  // Desfazer o encerramento (encerrou por engano): só enquanto a baixa não foi comunicada ao CRQ. Volta Ativa ou
  // Pendente conforme a comunicação do início, respeita o limite de RTs e fecha o alerta do encerramento.
  const reabrirRt = async (rt: RT) => {
    if (rt.status !== "Cancelada" || rt.crqFimEm) { showToast("O encerramento já foi comunicado ao CRQ: para assumir a empresa de novo, cadastre uma nova RT."); return; }
    if (!(await confirmar({ titulo: `Desfazer o encerramento da RT da ${rt.empresa}?`, texto: "Ela volta para as RTs em vigor e o alerta de comunicar o encerramento é fechado.", acao: "Desfazer encerramento" }))) return;
    if (!supabase || !session?.user) return;
    const { data, error } = await supabase.from("technical_responsibilities").update({ status: "pending" }).eq("id", rt.id).select().single();
    if (error) {
      showToast(/limite|CRQ permite/i.test(error.message) ? error.message : "Não consegui desfazer o encerramento.");
      return;
    }
    // O alerta mais recente em aberto desta RT é o do encerramento
    const { data: aberto } = await supabase.from("alerts").select("id").eq("rt_id", rt.id).eq("type", "comunicacao_pendente").eq("is_read", false)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (aberto) await supabase.from("alerts").update({ is_read: true }).eq("id", aberto.id);
    const reaberta = { ...mapRt(data), progresso: rt.progresso };
    setRts((atual) => atual.map((x) => (x.id === rt.id ? reaberta : x)));
    try {
      await registrarNoDiario(reaberta, `Encerramento da responsabilidade técnica desfeito (${rt.documento} ${rt.numero}): a RT foi encerrada por engano e a baixa não tinha sido comunicada ao ${rt.regional}.`);
    } catch { /* o registro no diário não desfaz a reabertura */ }
    await refreshAlerts();
    atualizarAgendaEmSegundoPlano();
    showToast(`Encerramento desfeito: a RT voltou como ${reaberta.status}.`);
  };

  // Encerrar a RT: o trigger do banco cria o alerta de comunicação do encerramento; em seguida abre a comunicação
  const encerrarRt = async (rt: RT, abrirComunicacao = true) => {
    if (!(await confirmar({ titulo: `Encerrar a RT da ${rt.empresa}?`, texto: "Ela sai das RTs ativas e fica o alerta para comunicar o CRQ.", acao: "Encerrar RT", perigo: true }))) return;
    if (supabase && session?.user) {
      const { data, error } = await supabase.from("technical_responsibilities").update({ status: "canceled" }).eq("id", rt.id).select().single();
      if (error) { showToast("Não consegui encerrar a RT."); return; }
      const atualizada = { ...mapRt(data), progresso: rt.progresso };
      setRts((atual) => atual.map((x) => (x.id === rt.id ? atualizada : x)));
      await refreshAlerts();
      atualizarAgendaEmSegundoPlano();
      if (abrirComunicacao) setComunicacao({ rt: atualizada, tipo: "encerramento" });
    } else {
      const atualizada = { ...rt, status: "Cancelada" as const };
      setRts((atual) => atual.map((x) => (x.id === rt.id ? atualizada : x)));
      if (abrirComunicacao) setComunicacao({ rt: atualizada, tipo: "encerramento" });
    }
    showToast("RT encerrada. Comunique o CRQ.");
  };

  // Comunicação feita: fecha o alerta pendente da RT e deixa o registro (com protocolo) no diário técnico
  const registrarComunicacao = async (rt: RT, { tipo, protocolo }: { tipo: TipoComunicacao; protocolo: string; data: string }) => {
    const agora = new Date().toISOString();
    const campos = tipo === "inicio"
      ? { crq_start_communicated_at: agora, crq_start_protocol: protocolo || null }
      : { crq_end_communicated_at: agora, crq_end_protocol: protocolo || null };
    const naTela: Partial<RT> = tipo === "inicio" ? { crqInicioEm: agora, crqInicioProtocolo: protocolo || null } : { crqFimEm: agora, crqFimProtocolo: protocolo || null };
    const descricao = `Comunicação de ${tipo === "inicio" ? "início" : "encerramento"} da responsabilidade técnica (${rt.documento} ${rt.numero}) enviada ao ${rt.regional}${protocolo ? `, protocolo ${protocolo}` : ""}.`;
    if (supabase && session?.user) {
      const [{ error: e1 }, { data, error: e2 }, { data: linha, error: e3 }] = await Promise.all([
        supabase.from("alerts").update({ is_read: true }).eq("rt_id", rt.id).eq("type", "comunicacao_pendente"),
        supabase.from("technical_actions").insert({ tenant_id: profile?.tenant_id, rt_id: rt.id, category: "outro", description: descricao, attachments: [] }).select("*, technical_responsibilities(company_name), clients(name, trade_name)").single(),
        supabase.from("technical_responsibilities").update(campos).eq("id", rt.id).select("status").single(),
      ]);
      if (e1 || e2 || e3) { showToast("Não consegui registrar a comunicação."); return; }
      setActions((atual) => [mapAction(data), ...atual]);
      // Comunicar o início deixa a RT Ativa (gatilho no banco)
      naTela.status = statusToUi[linha.status as keyof typeof statusToUi] ?? rt.status;
      await refreshAlerts();
    } else {
      setActions((atual) => [{ id: Date.now(), rtId: rt.id, clienteId: rt.clienteId ?? null, category: "Outro", company: rt.empresa, description: descricao, date: "agora", evidence: 0 }, ...atual]);
    }
    setRts((atual) => atual.map((x) => (x.id === rt.id ? { ...x, ...naTela } : x)));
    setComunicacao(null);
    showToast("Comunicação registrada na ficha da RT e no diário técnico.");
  };

  // RTQ-21: desfazer a comunicação deixa a trilha no diário (que é imutável). Se o registro "Comunicação ... enviada"
  // existe, o desfazer entra como correção dele (aparece logo abaixo do original); se não existe (RT cadastrada já
  // comunicada), entra como registro avulso da RT.
  const registrarDesfazerNoDiario = async (rt: RT, tipo: TipoComunicacao) => {
    const etapa = tipo === "inicio" ? "início" : "encerramento";
    const quando = tipo === "inicio" ? rt.crqInicioEm : rt.crqFimEm;
    const protocolo = tipo === "inicio" ? rt.crqInicioProtocolo : rt.crqFimProtocolo;
    const antes = [quando ? `registrada em ${formatDateTime(quando)}` : null, protocolo ? `protocolo ${protocolo}` : null].filter(Boolean).join(", ");
    const descricao = `Comunicação de ${etapa} da responsabilidade técnica (${rt.documento} ${rt.numero}) ao ${rt.regional} desfeita${antes ? ` (${antes})` : ""}. `
      + `A RT volta a ficar pendente de comunicar o ${etapa} ao CRQ.`;
    if (!supabase || !session?.user) {
      setActions((atual) => [{ id: Date.now(), rtId: rt.id, clienteId: rt.clienteId ?? null, category: "Outro", company: rt.empresa, description: descricao, date: "agora", evidence: 0 }, ...atual]);
      return;
    }
    const { data: original } = await supabase.from("technical_actions").select("id")
      .eq("rt_id", rt.id).is("corrects_id", null).like("description", `Comunicação de ${etapa} da responsabilidade técnica%`)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (!original) { await registrarNoDiario(rt, descricao); return; }
    const { data, error } = await supabase.from("technical_actions")
      .insert({ tenant_id: profile?.tenant_id, corrects_id: original.id, category: "outro", description: descricao, attachments: [] })
      .select("*, technical_responsibilities(company_name), clients(name, trade_name)").single();
    if (error) throw error;
    setActions((atual) => [mapAction(data), ...atual]);
  };

  // Desfazer (menu ⋮ da lista ou da ficha): a RT volta a "comunicar" e o alerta pendente reabre
  const desfazerComunicacao = async (rt: RT, tipo: TipoComunicacao) => {
    if (!(await confirmar({ titulo: `Desfazer a comunicação do ${tipo === "inicio" ? "início" : "encerramento"}?`, texto: `A RT da ${rt.empresa} volta para "Comunicar ${tipo === "inicio" ? "início" : "encerramento"}".`, acao: "Desfazer comunicação" }))) return;
    const campos = tipo === "inicio" ? { crq_start_communicated_at: null, crq_start_protocol: null } : { crq_end_communicated_at: null, crq_end_protocol: null };
    if (supabase && session?.user) {
      const [{ data: linha, error }] = await Promise.all([
        supabase.from("technical_responsibilities").update(campos).eq("id", rt.id).select("status").single(),
        supabase.from("alerts").update({ is_read: false }).eq("rt_id", rt.id).eq("type", "comunicacao_pendente"),
      ]);
      if (error) { showToast("Não consegui desfazer a comunicação."); return; }
      await refreshAlerts();
      // Desfazer a comunicação do início devolve a RT para Pendente (gatilho no banco)
      const status = statusToUi[linha.status as keyof typeof statusToUi] ?? rt.status;
      try {
        await registrarDesfazerNoDiario(rt, tipo);
      } catch { /* o registro no diário não desfaz a volta da RT */ }
      setRts((atual) => atual.map((x) => (x.id === rt.id ? { ...x, status, ...(tipo === "inicio" ? { crqInicioEm: null, crqInicioProtocolo: null } : { crqFimEm: null, crqFimProtocolo: null }) } : x)));
      showToast("Comunicação desfeita e anotada no diário: a RT volta a ficar pendente de comunicação ao CRQ.");
      return;
    }
    void registrarDesfazerNoDiario(rt, tipo);
    setRts((atual) => atual.map((x) => (x.id === rt.id ? { ...x, ...(tipo === "inicio" ? { crqInicioEm: null, crqInicioProtocolo: null } : { crqFimEm: null, crqFimProtocolo: null }) } : x)));
    showToast("Comunicação desfeita e anotada no diário: a RT volta a ficar pendente de comunicação ao CRQ.");
  };

  const markAlertsRead = async (ids?: Array<string | number>) => {
    if (!supabase || !session?.user) {
      setAlerts((current) => current.map((alert) => ids && !ids.includes(alert.id) ? alert : { ...alert, read: true }));
      return;
    }

    const query = supabase.from("alerts").update({ is_read: true });
    const { error } = ids?.length ? await query.in("id", ids as string[]) : await query.eq("tenant_id", profile?.tenant_id);
    if (error) throw error;
    setAlerts((current) => current.map((alert) => ids && !ids.includes(alert.id) ? alert : { ...alert, read: true }));
  };

  // Páginas legais: abertas com ou sem login
  const legal = tipoLegal(caminho);

  if (booting) {
    // Landing e páginas legais não esperam a sessão: o HTML pré-renderizado segue na tela, sem piscar o "Conectando..."
    if (legal) return <PaginaLegal tipo={legal} logado={false} />;
    if (caminho === "/") return <Landing />;
    return <div className="boot-screen"><Brand /><span>Conectando...</span></div>;
  }

  if (legal) {
    return <><PaginaLegal tipo={legal} logado={loggedIn} /><AvisoCookies /></>;
  }

  const aviso = toast && (
    <div className="toast" role="status">
      <CheckCircle2 size={19} />
      {toast}
    </div>
  );

  if (!loggedIn) {
    return (
      <>
        {/* Landing só na raiz; /entrar, /criar-conta e qualquer página do painel pedem login */}
        {caminho === "/" || (paginaDaUrl(caminho) === null && !caminho.startsWith("/entrar") && caminho !== ROTA_CRIAR_CONTA)
          ? <Landing />
          : <AuthPage mode={caminho === ROTA_CRIAR_CONTA ? "signup" : "login"} onAuth={handleAuth} onGoogle={() => void entrarComGoogle()} loading={authLoading} onDemo={() => setAuthenticated(true)} onEsqueci={(email) => void esqueciSenha(email)} />}
        <AvisoCookies />
        {aviso}
      </>
    );
  }

  // Atendimento só a químicos: conta de empresa contratante existe no banco, mas não entra no painel
  if (perfilCarregado && acessoDesligado(papel)) {
    return (
      <div className="boot-screen">
        <Brand />
        <span>O acesso de empresas contratantes está desligado por enquanto. Fale com a sua responsável técnica.</span>
        <button className="button secondary" onClick={handleLogout}>Sair</button>
        {aviso}
      </div>
    );
  }

  if (!perfilCarregado) {
    return (
      <div className="boot-screen">
        <Brand />
        <span>{perfilFalhou ? "Não consegui abrir seu perfil." : "Carregando seu painel..."}</span>
        {perfilFalhou && <button className="button secondary" onClick={handleLogout}>Sair e tentar de novo</button>}
        {aviso}
      </div>
    );
  }

  // Chegou pelo link do convite ou de "esqueci a senha": cria a senha antes de usar o painel
  if (caminho === ROTA_DEFINIR_SENHA) {
    return <><DefinirSenha onDefinir={definirSenha} />{aviso}</>;
  }

  // Entrou com a senha temporária que a gestão do produto passou: troca antes de usar o painel
  if (profile?.must_change_password) {
    return <><DefinirSenha onDefinir={definirSenha} temporaria />{aviso}</>;
  }

  // A RT é um dos serviços: o mesmo menu ⋮ na aba RT, na lista de Serviços e na ficha do serviço
  const acoesRt: AcoesRt = {
    onComunicar: (rt, tipo) => setComunicacao({ rt, tipo: tipo ?? (rt.status === "Cancelada" ? "encerramento" : "inicio") }),
    onEncerrar: (rt, abrir) => void encerrarRt(rt, abrir),
    onDesfazerCrq: (rt, tipo) => void desfazerComunicacao(rt, tipo),
    onEditar: setEditandoRt,
    onReabrir: (rt) => void reabrirRt(rt),
    onAviso: showToast,
  };
  const registrar = (clienteId: string, projetoId?: string | null, rtId?: string | number | null) => {
    setRegistroInicial({ clienteId, projetoId: projetoId ?? null, rtId: rtId ?? null });
    setModal("action");
  };
  // O serviço da RT aparece pela própria RT: painel, financeiro, busca e diário usam os demais
  const servicosSemRt = semRt(portal.projetos, portal.servicos);
  // /responsabilidades e /conformidade (endereços antigos) abrem Serviços filtrado pelo tipo RT
  const tipoDaRota = page === "rts" || page === "checklist" ? [...idsDeRt(portal.servicos)][0] ?? "" : "";

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        open={sidebarOpen}
        onNavigate={goTo}
        onClose={() => setSidebarOpen(false)}
        atrasados={honorariosAtrasados}
        radarNovas={radarNovas}
        restringir={bloqueado ? PAGINAS_SEM_ASSINATURA : undefined}
        papel={papel}
      />
      <div className="main-column">
        <Header
          onMenu={() => setSidebarOpen(true)}
          onNavigate={goTo}
          restringir={bloqueado ? PAGINAS_SEM_ASSINATURA : undefined}
          tenantId={profile?.tenant_id}
          rts={rts}
          actions={actions}
          clientes={portal.clientes}
          projetos={servicosSemRt}
          onBuscaAbrir={abrirDaBusca}
          onLogout={handleLogout}
          email={profile?.email ?? session?.user.email ?? ""}
          alerts={alerts}
          onMarkRead={markAlertsRead}
          onAlerts={() => goTo("alertas")}
          onAjuda={() => abrirAjuda(topicoDaPagina(TOPICOS, page, papel) ?? undefined)}
          name={displayName}
          subtitle={subtitulo}
          initials={initials}
          foto={profile?.avatar_url ?? null}
          papel={papel}
        />
        <main className="page" key={chaveBusca}>
          {dataLoading && <div className="loading-strip">Sincronizando seus dados...</div>}
          {cobrancaAtiva() && ehQuimico(papel) && page !== "assinatura" && (estadoAssinatura.diasTeste !== null || assinatura?.status === "past_due") && (
            <button className="faixa-assinatura" onClick={() => goTo("assinatura")}>{estadoAssinatura.mensagem} {papel === "tenant_admin" ? "Assinar agora" : "Fale com o titular"}</button>
          )}
          {quimico && isSupabaseConfigured && profile && !profile.crq_number && page !== "perfil" && (
            <button className="faixa-assinatura faixa-crq" onClick={() => goTo("perfil")}>Falta o seu número do CRQ: ele vai na comunicação ao CRQ, no diário e nos relatórios. Informar agora</button>
          )}
          <InstalarApp />
          <PageHeading page={page} name={displayName} onPrimary={() => { setProjetoDoCliente(null); setModal("projeto"); }} />
          {page === "dashboard" && quimico && mostrarPrimeiraVez && (
            <div className="primeira-vez" role="note">
              <LifeBuoy size={26} aria-hidden />
              <p><b>Primeira vez aqui?</b> Em poucos minutos o guia mostra o que a plataforma faz e o roteiro do primeiro dia: perfil, clientes, serviços (a RT inclusa), diário e honorários.</p>
              <div className="acoes">
                <button className="button primary" onClick={() => { dispensarPrimeiraVez(); abrirAjuda("primeiros-passos"); }}>Ver os primeiros passos</button>
                <button className="button secondary" onClick={dispensarPrimeiraVez}>Agora não</button>
              </div>
            </div>
          )}
          {page === "dashboard" && <Dashboard rts={rts} actions={actions} projetos={servicosSemRt} clientes={portal.clientes} tipos={portal.servicos} />}
          {page === "clientes" && <Clientes portal={portal} rts={rts} actions={actions} tenantId={profile?.tenant_id} userId={session?.user.id} showToast={showToast} onNavigate={goTo} acoes={{
            onNovoServico: (cid, opcoes) => { setProjetoDoCliente(cid); setOpcoesServico(opcoes ?? {}); setModal("projeto"); },
            onRegistrar: registrar,
            onAceitarRt: (p) => { setPropostaRt(p); setRtDoCliente(portal.clientes.find((c) => c.id === p.clienteId) ?? null); setModal("rt"); },
            quimico: { nome: displayName, crq: crq || null, email: profile?.email ?? session?.user.email ?? null, celular: profile?.phone ?? null },
          }} />}
          {(page === "servicos" || page === "projetos" || page === "rts" || page === "checklist") && (
            // Os endereços antigos da RT (/responsabilidades, /conformidade) abrem a lista já filtrada pelo tipo
            <Servicos key={`${page}-${tipoDaRota}`} portal={portal} rts={rts} actions={actions} tenantId={profile?.tenant_id} userId={session?.user.id} acoesRt={acoesRt}
              tipoInicial={tipoDaRota}
              crq={{ minhas: minhasRtsAtivas, limite: limites.crq_empresas }}
              quimico={{ nome: displayName, crq: crq || null, email: profile?.email ?? session?.user.email ?? null, celular: profile?.phone ?? null }}
              onConformidadeSalva={(rtId, progresso) => setRts((atual) => atual.map((r) => (r.id === rtId ? { ...r, progresso } : r)))}
              onNavigate={goTo} showToast={showToast} onRegistrar={registrar}
              onAceitarRt={(p) => { setPropostaRt(p); setRtDoCliente(portal.clientes.find((c) => c.id === p.clienteId) ?? null); setModal("rt"); }} />
          )}
          {page === "alertas" && <Alerts alerts={alerts} onMarkRead={markAlertsRead} onNavigate={goTo} />}
          {(page === "acoes" || page === "agenda") && (
            <Agenda page={page} portal={portal} rts={rts} actions={actions} projetos={servicosSemRt} userId={session?.user.id} tenantId={profile?.tenant_id}
              titular={papel === "tenant_admin"} carneLeao={isSupabaseConfigured ? profile?.tax_regime === "pf" : true} quimico={{ nome: displayName, crq }} showToast={showToast}
              onHistorico={registrarNoHistorico}
              onAtualizadoPeloGoogle={recarregarDepoisDoGoogle}
              onCorrigir={setCorrigindo}
              onRegistrar={(c) => {
                // Compromisso que já começou: a data da atuação vem com o início dele
                setRegistroInicial(c ? { clienteId: c.clienteId, projetoId: c.projetoId, descricao: textoDoDiario(c), categoria: categoriaDoDiario(c.tipo), compromissoId: c.id, dataAtuacao: new Date(c.inicio).getTime() < Date.now() ? c.inicio : null } : undefined);
                setModal("action");
              }} />
          )}
          {page === "pops" && <Pops rts={rts} tenantId={profile?.tenant_id} showToast={showToast} />}
          {page === "financeiro" && <Financeiro rts={rts} clientes={portal.clientes} projetos={servicosSemRt} perfil={perfilFinanceiro} quimico={{ nome: displayName, crq }} showToast={showToast} onMudou={() => { void contarAtrasados(); atualizarAgendaEmSegundoPlano(); }} />}
          {page === "radar" && <Radar userId={session?.user.id} showToast={showToast} onMudou={() => session && void contarRadar(session.user.id)} />}
          {page === "assinatura" && <Assinatura assinatura={assinatura} limites={limites} titular={papel === "tenant_admin"} email={profile?.email ?? null} tenantId={profile?.tenant_id} onAtualizar={() => { if (profile) void carregarAssinatura(profile.tenant_id).then(() => showToast("Status atualizado.")); }} />}
          {page === "plataforma" && <Plataforma showToast={showToast} />}
          {page === "ajuda" && <Ajuda topicos={TOPICOS} papel={papel} onNavigate={goTo} nomeDaPagina={(p) => NOME_DA_PAGINA[p]} />}
          {page === "equipe" && <Equipe tenantId={profile?.tenant_id} euId={profile?.id} limiteQuimicos={limites.quimicos} showToast={showToast} />}
          {page === "perfil" && (
            <Profile
              dados={{ name: displayName, email: profile?.email ?? session?.user.email ?? "", crq, crqState: profile?.crq_state ?? null, celular: profile?.phone ?? null, papel: papel ? ROTULO_PAPEL[papel] : "Responsável técnico", quimico, regime: profile?.tax_regime ?? null, foto: profile?.avatar_url ?? null }}
              onSave={saveProfile}
              onFoto={trocarFoto}
            />
          )}
          {page === "perfil" && papel === "tenant_admin" && <CadastroTitular tenantId={profile?.tenant_id} regime={profile?.tax_regime ?? null} showToast={showToast} />}
          {page === "perfil" && quimico && <GoogleAgenda showToast={showToast} onMudou={recarregarDepoisDoGoogle} />}
          {page === "perfil" && quimico && <NotificacoesAgenda showToast={showToast} />}
          {page === "perfil" && <PrivacidadeDados email={profile?.email ?? session?.user.email ?? ""} tenantId={profile?.tenant_id} titular={papel === "tenant_admin"} aceiteEm={profile?.terms_accepted_at ?? null} showToast={showToast} />}
          <RodapeLegal painel />
        </main>
        <VoltarAoTopo />
      </div>
      <AvisoCookies />
      {supabase && profile && profile.terms_version !== VERSAO_TERMOS && (
        <AceiteTermos
          onSair={() => void handleLogout()}
          onAceitar={async () => {
            const { error } = await supabase!.rpc("aceitar_termos", { p_versao: VERSAO_TERMOS });
            if (error) {
              console.error(error);
              showToast("Não consegui registrar o aceite. Tente de novo.");
              return;
            }
            setProfile({ ...profile, terms_version: VERSAO_TERMOS, terms_accepted_at: new Date().toISOString() });
            showToast("Obrigado. Aceite registrado.");
          }}
        />
      )}
      <RecusaDeProposta />
      {modal === "projeto" && (
        <ServicoModal
          portal={portal}
          clienteInicial={projetoDoCliente}
          propostaInicial={opcoesServico.proposta}
          tipoInicial={opcoesServico.servicoId}
          onEscolherRt={(cid) => { setProjetoDoCliente(null); setOpcoesServico({}); setRtDoCliente(cid ? portal.clientes.find((c) => c.id === cid) ?? null : null); setModal("rt"); }}
          onClose={() => { setModal(null); setProjetoDoCliente(null); setOpcoesServico({}); }}
          onSalvo={(p) => {
            setModal(null);
            setProjetoDoCliente(null);
            setOpcoesServico({});
            showToast(p?.status === "proposal" ? "Proposta criada. Baixe o PDF na ficha para mandar ao cliente." : "Serviço criado.");
            if (p) abrirFicha("servicos", p.id);
          }}
        />
      )}
      {modal === "rt" && (
        <NewRtModal
          cliente={rtDoCliente}
          proposta={propostaRt ? { id: propostaRt.id, valor: propostaRt.valor } : null}
          aviso={limites.crq_empresas === null ? null : `Regra do CRQ: você é RT de ${minhasRtsAtivas} de ${limites.crq_empresas} empresas ao mesmo tempo.`}
          onClose={() => { setModal(null); setRtDoCliente(null); setPropostaRt(null); }}
          onSave={async (rt) => {
            try {
              await saveRt(rt);
              setModal(null);
              setRtDoCliente(null);
              setPropostaRt(null);
              showToast(rt.propostaId ? "Proposta aceita: a RT foi cadastrada. Alerta de comunicação ao CRQ criado." : rt.jaComunicada ? "RT cadastrada como Ativa: o início já foi comunicado ao CRQ." : "RT cadastrada. Alerta de comunicação ao CRQ criado.");
            } catch (error) {
              console.error(error);
              const mensagem = (error as { message?: string } | null)?.message;
              showToast(mensagem && !/syntax|violates|constraint/i.test(mensagem) ? mensagem : "Falha ao salvar RT. Confira os dados e tente de novo.");
            }
          }}
        />
      )}
      {editandoRt && (
        <NewRtModal
          rt={editandoRt}
          onClose={() => setEditandoRt(null)}
          onSave={async (dados) => {
            try {
              const vaiParaDiario = regrasEdicao(editandoRt, mudancasRt(editandoRt, dados)).paraDiario.length > 0;
              await atualizarRt(editandoRt, dados);
              setEditandoRt(null);
              showToast(vaiParaDiario ? "RT atualizada. As mudanças foram registradas no diário técnico." : "RT atualizada.");
            } catch (error) {
              console.error(error);
              const mensagem = (error as { message?: string } | null)?.message;
              showToast(mensagem && !/syntax|violates|constraint/i.test(mensagem) ? mensagem : "Não consegui salvar a RT. Confira os dados e tente de novo.");
            }
          }}
        />
      )}
      {modal === "action" && (
        <NewActionModal
          rts={rts}
          clientes={portal.clientes}
          projetos={servicosSemRt}
          inicial={registroInicial}
          onClose={() => { setModal(null); setRegistroInicial(undefined); }}
          onSave={async (action) => {
            try {
              const nova = await saveAction(action);
              const compromissoId = registroInicial?.compromissoId;
              setModal(null);
              setRegistroInicial(undefined);
              if (compromissoId) {
                // O compromisso aconteceu: fica feito e ligado ao registro
                await portal.mudarCompromisso(compromissoId, { acaoId: String(nova.id), status: "done" }).catch((e) => console.error(e));
                showToast("Ação registrada no diário e compromisso marcado como feito.");
              } else showToast("Ação técnica registrada no diário.");
            } catch (error) {
              console.error(error);
              showToast(error instanceof Error ? error.message : "Falha ao salvar ação técnica.");
            }
          }}
        />
      )}
      {corrigindo && (
        <CorrecaoModal
          original={corrigindo}
          onClose={() => setCorrigindo(null)}
          onSave={async (correcao) => {
            try {
              await saveAction(correcao);
              setCorrigindo(null);
              showToast("Correção registrada no diário. O registro original continua como estava.");
            } catch (error) {
              console.error(error);
              showToast(error instanceof Error ? error.message : "Não consegui salvar a correção.");
            }
          }}
        />
      )}
      {comunicacao && (
        <ComunicacaoModal
          rt={comunicacao.rt}
          tipoInicial={comunicacao.tipo}
          quimico={{ nome: displayName, crq }}
          onClose={() => setComunicacao(null)}
          onFeita={(dados) => registrarComunicacao(comunicacao.rt, dados)}
        />
      )}
      {aviso}
    </div>
  );
}

export default App;
