import {
  Bell,
  Building2,
  CalendarDays,
  Briefcase,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Radar,
  Settings,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, LifeBuoy, MessageSquareText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar, Brand, VersaoSistema } from "./primitives";
import { ehQuimico, PAGINAS_DA_AGENDA, PAGINAS_DE_SERVICOS, paginasDoPapel, type Papel } from "../lib/papeis";
import type { Alert, Cliente, Page, Projeto, RT, TechnicalAction } from "../types";
import { BuscaGeral } from "./busca-geral";

const nav: Array<{ id: Page; label: string; icon: typeof Bell }> = [
  { id: "plataforma", label: "Clientes e contas", icon: UsersRound },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "clientes", label: "Clientes", icon: Building2 },
  { id: "servicos", label: "Serviços", icon: Briefcase },
  { id: "agenda", label: "Diário e agenda", icon: CalendarDays },
  { id: "financeiro", label: "Financeiro", icon: Wallet },
];
// Ficam no menu do nome (canto superior direito), não no menu lateral
const navConta: Array<{ id: Page; label: string; icon: typeof Bell }> = [
  { id: "perfil", label: "Perfil e configurações", icon: Settings },
  { id: "equipe", label: "Equipe", icon: UsersRound },
  { id: "assinatura", label: "Assinatura", icon: CreditCard },
];

// Título de cada página. Sem descrição embaixo nem breadcrumb (docs/UIUX.md §3.0): a ajuda fica no menu do nome.
const TITULO: Record<Page, string> = {
  dashboard: "",
  clientes: "Clientes",
  servicos: "Serviços",
  projetos: "Serviços",
  rts: "Serviços",
  alertas: "Alertas e notificações",
  acoes: "Diário e agenda",
  agenda: "Diário e agenda",
  checklist: "Serviços",
  pops: "Biblioteca de POPs",
  radar: "Radar regulatório",
  assinatura: "Assinatura",
  financeiro: "Financeiro",
  plataforma: "Clientes e contas",
  equipe: "Equipe",
  perfil: "Perfil e configurações",
  ajuda: "Central de ajuda",
};

function saudacao(nome: string) {
  const hora = new Date().getHours();
  const periodo = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  return `${periodo}, ${nome.split(" ")[0]}`;
}

export function Sidebar({
  page,
  open,
  onNavigate,
  onClose,
  atrasados,
  radarNovas,
  papel,
  restringir,
}: {
  page: Page;
  open: boolean;
  onNavigate: (page: Page) => void;
  onClose: () => void;
  atrasados: number;
  radarNovas: number;
  papel: Papel | null;
  /** Assinatura bloqueada: só estas páginas aparecem no menu */
  restringir?: Page[];
}) {
  const permitidas = paginasDoPapel(papel).filter((p) => !restringir || restringir.includes(p));
  const temConsulta = permitidas.includes("radar") || permitidas.includes("pops");
  // Recolhido por padrão; abre sozinho quando a página aberta é do grupo
  const [consultaAberta, setConsultaAberta] = useState(page === "radar" || page === "pops");
  useEffect(() => { if (page === "radar" || page === "pops") setConsultaAberta(true); }, [page]);
  const item = ({ id, label, icon: Icon }: (typeof nav)[number]) => (
    <button key={id} className={page === id || (id === "servicos" && PAGINAS_DE_SERVICOS.includes(page)) || (id === "agenda" && PAGINAS_DA_AGENDA.includes(page)) ? "active" : ""} onClick={() => onNavigate(id)}>
      <Icon size={19} />
      <span>{label}</span>
      {id === "financeiro" && atrasados > 0 && <b className="nav-badge" title="Honorários em atraso">{atrasados}</b>}
    </button>
  );
  return (
    <>
      {open && <button className="sidebar-backdrop" onClick={onClose} aria-label="Fechar menu" />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-brand"><Brand /><button className="mobile-close" onClick={onClose} aria-label="Fechar menu"><X size={20} /></button></div>
        <nav className="nav-list">
          {nav.filter((n) => permitidas.includes(n.id)).map(item)}
        </nav>
        {temConsulta && (
          // Radar e Biblioteca de POPs são material de consulta, não áreas de trabalho: ficam num grupo recolhido
          <div className={`menu-consulta ${consultaAberta ? "aberta" : ""}`}>
            <button type="button" className="menu-consulta-botao" onClick={() => setConsultaAberta((v) => !v)} aria-expanded={consultaAberta} aria-controls="menu-consulta-itens">
              <span>Consulta</span>
              {!consultaAberta && radarNovas > 0 && <b className="menu-consulta-novas" title="Novidades do Radar regulatório para ler">{radarNovas > 99 ? "99+" : radarNovas}</b>}
              <ChevronDown size={16} className="menu-consulta-seta" />
            </button>
            {consultaAberta && (
              <div id="menu-consulta-itens">
            {permitidas.includes("radar") && (
              <button className={`radar-destaque ${page === "radar" ? "active" : ""} ${radarNovas > 0 ? "tem-novidade" : ""}`} onClick={() => onNavigate("radar")}>
                <span className="radar-destaque-icone"><Radar size={19} />{radarNovas > 0 && <i />}</span>
                <span>
                  <small>Leitura do dia</small>
                  <b>Radar regulatório</b>
                  <em>{radarNovas > 0 ? `${radarNovas > 99 ? "99+" : radarNovas} ${radarNovas === 1 ? "novidade para ler" : "novidades para ler"}` : "Tudo lido por hoje"}</em>
                </span>
              </button>
            )}
            {permitidas.includes("pops") && (
              <button className={`radar-destaque pops-destaque ${page === "pops" ? "active" : ""}`} onClick={() => onNavigate("pops")}>
                <span className="radar-destaque-icone"><FileText size={19} /></span>
                <span>
                  <small>Consulta</small>
                  <b>Biblioteca de POPs</b>
                  <em>Modelos prontos</em>
                </span>
              </button>
            )}
              </div>
            )}
          </div>
        )}
        <VersaoSistema className="no-menu" />
      </aside>
    </>
  );
}

export function Header({
  onMenu,
  onNavigate,
  restringir,
  onLogout,
  email,
  tenantId,
  rts,
  actions,
  clientes = [],
  projetos = [],
  onBuscaAbrir,
  alerts,
  onMarkRead,
  onAlerts,
  onAjuda,
  name,
  subtitle,
  initials,
  foto,
  papel,
}: {
  onMenu: () => void;
  onNavigate: (page: Page) => void;
  restringir?: Page[];
  onLogout: () => void;
  email: string;
  tenantId?: string;
  rts: RT[];
  actions: TechnicalAction[];
  clientes?: Cliente[];
  projetos?: Projeto[];
  onBuscaAbrir: (pagina: Page, termo?: string) => void;
  alerts: Alert[];
  onMarkRead: (ids?: Array<string | number>) => Promise<void>;
  onAlerts: () => void;
  /** Abre a Central de ajuda no assunto da tela atual */
  onAjuda: () => void;
  name: string;
  subtitle: string;
  initials: string;
  foto: string | null;
  papel: Papel | null;
}) {
  const quimico = ehQuimico(papel);
  const permitidas = paginasDoPapel(papel).filter((p) => !restringir || restringir.includes(p));
  const itensConta = navConta.filter((n) => permitidas.includes(n.id));
  return (
    <header className="topbar">
      <button className="icon-button menu-button" onClick={onMenu} aria-label="Abrir menu"><Menu size={21} /></button>
      <BuscaGeral papel={papel} tenantId={tenantId} rts={rts} actions={actions} alerts={alerts} clientes={clientes} projetos={projetos} onAbrir={onBuscaAbrir} />
      <div className="topbar-actions">
        {quimico && <SinoAlertas alerts={alerts} onMarkRead={onMarkRead} onVerTodos={onAlerts} />}
        <MenuConta name={name} subtitle={subtitle} email={email} initials={initials} foto={foto} itens={itensConta} onNavigate={onNavigate} onAjuda={permitidas.includes("ajuda") ? onAjuda : undefined} onLogout={onLogout} />
      </div>
    </header>
  );
}

export function PageHeading({ page, name, onPrimary }: { page: Page; name: string; onPrimary: () => void }) {
  const titulo = page === "dashboard" ? saudacao(name) : TITULO[page];
  // Diário e agenda põe os botões dela pelo AcoesDaPagina (Novo compromisso e Registrar ação)
  const hasPrimary = page === "servicos" || page === "projetos" || page === "rts" || page === "checklist";
  return (
    <div className="page-heading">
      <h1>{titulo}</h1>
      <div className="page-heading-acoes" id="acoes-da-pagina">
        {hasPrimary && <button className="button primary heading-primaria" onClick={onPrimary}><Plus size={18} /> Novo serviço</button>}
      </div>
    </div>
  );
}

/** Sininho do topo: o número de alertas não lidos, balança enquanto houver algum e abre a lista. */
function SinoAlertas({ alerts, onMarkRead, onVerTodos }: { alerts: Alert[]; onMarkRead: (ids?: Array<string | number>) => Promise<void>; onVerTodos: () => void }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useFechaAoClicarFora(aberto, () => setAberto(false));
  const naoLidos = alerts.filter((a) => !a.read);
  const lista = [...naoLidos, ...alerts.filter((a) => a.read)].slice(0, 6);

  return (
    <div className="sino" ref={caixa}>
      <button
        className={`icon-button notification-button ${naoLidos.length ? "tem-alerta" : ""}`}
        onClick={() => setAberto((v) => !v)}
        aria-label={naoLidos.length ? `Alertas: ${naoLidos.length} não ${naoLidos.length === 1 ? "lido" : "lidos"}` : "Alertas"}
        aria-expanded={aberto}
      >
        <Bell size={19} />
        {naoLidos.length > 0 && <b className="sino-contador">{naoLidos.length > 99 ? "99+" : naoLidos.length}</b>}
      </button>
      {aberto && (
        <div className="sino-painel" role="dialog" aria-label="Alertas">
          <header>
            <b>Alertas</b>
            <small>{naoLidos.length ? `${naoLidos.length} não ${naoLidos.length === 1 ? "lido" : "lidos"}` : "Tudo lido"}</small>
            {naoLidos.length > 0 && <button onClick={() => void onMarkRead()}>Marcar todos como lidos</button>}
          </header>
          <div className="sino-lista">
            {lista.length === 0 && <p>Nenhum alerta por enquanto.</p>}
            {lista.map((alert) => (
              <button key={alert.id} className={alert.read ? "read" : ""} onClick={() => !alert.read && void onMarkRead([alert.id])} title={alert.read ? "" : "Clique para marcar como lido"}>
                <span className={`alert-symbol ${alert.level}`}>{alert.level === "success" ? <CheckCircle2 size={17} /> : alert.level === "info" ? <MessageSquareText size={17} /> : <AlertTriangle size={17} />}</span>
                <span><b>{alert.title}</b><small>{alert.text}</small><time>{alert.time}</time></span>
                {!alert.read && <i className="unread-dot" />}
              </button>
            ))}
          </div>
          <footer><button onClick={() => { setAberto(false); onVerTodos(); }}>Ver todos os alertas</button></footer>
        </div>
      )}
    </div>
  );
}

/** Clique no nome (canto superior direito): menu com o perfil, a Central de ajuda e o Sair. */
function MenuConta({ name, subtitle, email, initials, foto, itens, onNavigate, onAjuda, onLogout }: { name: string; subtitle: string; email: string; initials: string; foto: string | null; itens: typeof navConta; onNavigate: (page: Page) => void; onAjuda?: () => void; onLogout: () => void }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useFechaAoClicarFora(aberto, () => setAberto(false));
  return (
    <div className="menu-conta" ref={caixa}>
      <button className="profile-button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-haspopup="menu">
        <Avatar foto={foto} iniciais={initials} />
        <span><b>{name}</b><small>{subtitle}</small></span>
        <ChevronDown size={16} className="menu-conta-seta" />
      </button>
      {aberto && (
        <div className="menu-conta-painel" role="menu">
          <div className="menu-conta-quem"><Avatar foto={foto} iniciais={initials} /><span><b>{name}</b><small>{email}</small></span></div>
          {itens.map(({ id, label, icon: Icon }) => <button key={id} role="menuitem" onClick={() => { setAberto(false); onNavigate(id); }}><Icon size={17} /> {label}</button>)}
          {onAjuda && <button role="menuitem" onClick={() => { setAberto(false); onAjuda(); }}><LifeBuoy size={17} /> Central de ajuda</button>}
          <button role="menuitem" className="logout" onClick={() => { setAberto(false); onLogout(); }}><LogOut size={17} /> Sair da conta</button>
        </div>
      )}
    </div>
  );
}

/** Fecha um painel suspenso ao clicar fora dele ou apertar Esc */
function useFechaAoClicarFora(aberto: boolean, fechar: () => void) {
  const caixa = useRef<HTMLDivElement>(null);
  const fecharRef = useRef(fechar);
  useEffect(() => { fecharRef.current = fechar; });
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) fecharRef.current(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") fecharRef.current(); };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fora); document.removeEventListener("keydown", esc); };
  }, [aberto]);
  return caixa;
}

/** Botão flutuante no canto inferior direito: aparece depois de rolar a página e volta ao topo */
export function VoltarAoTopo() {
  const [visivel, setVisivel] = useState(false);
  useEffect(() => {
    const ver = () => setVisivel(window.scrollY > 500);
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);
  if (!visivel) return null;
  return (
    <button className="voltar-topo" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Voltar ao topo" title="Voltar ao topo">
      <ChevronUp size={22} />
    </button>
  );
}
