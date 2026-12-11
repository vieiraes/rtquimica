// Rotas do painel: cada página tem uma URL própria (deep-link, F5 e voltar do navegador).
// History API nativa: são páginas planas; a ficha de um cliente ou projeto vai no ?id= (idDaUrl), sem router.
import { useCallback, useEffect, useState } from "react";
import type { Page } from "../types";

export const ROTAS: Record<Page, string> = {
  dashboard: "/painel",
  clientes: "/clientes",
  // Serviços: um menu só. /servicos lista todos e abre a ficha (?id=); a ficha da RT traz a comunicação ao CRQ e a
  // conformidade. /projetos, /responsabilidades e /conformidade são endereços antigos e abrem Serviços (os dois
  // últimos já filtrados pela RT).
  servicos: "/servicos",
  projetos: "/projetos",
  rts: "/responsabilidades",
  alertas: "/alertas",
  // Diário e agenda: /diario abre o Diário técnico e /agenda o calendário (mesma página, visões lado a lado)
  acoes: "/diario",
  agenda: "/agenda",
  checklist: "/conformidade",
  pops: "/pops",
  financeiro: "/financeiro",
  radar: "/radar",
  assinatura: "/assinatura",
  plataforma: "/plataforma",
  equipe: "/equipe",
  perfil: "/configuracoes",
  ajuda: "/ajuda",
};

/** Páginas públicas de acesso (fora do painel). */
export const ROTA_ENTRAR = "/entrar";
export const ROTA_CRIAR_CONTA = "/criar-conta";
/** Volta do e-mail de convite ou de "esqueci a senha" (sessão de recuperação do Auth). */
export const ROTA_DEFINIR_SENHA = "/definir-senha";
/** Páginas legais: abertas com ou sem login. */
export const ROTA_PRIVACIDADE = "/privacidade";
export const ROTA_TERMOS = "/termos";
export const ROTA_COOKIES = "/cookies";
export type TipoLegal = "privacidade" | "termos" | "cookies";

/** Páginas do site público: as únicas indexadas pelo Google e medidas pelo Analytics. O painel fica de fora. */
export const ROTAS_PUBLICAS = ["/", ROTA_ENTRAR, ROTA_CRIAR_CONTA, ROTA_PRIVACIDADE, ROTA_TERMOS, ROTA_COOKIES] as const;
export type RotaPublica = (typeof ROTAS_PUBLICAS)[number];

/** A URL é de uma página pública? Aceita a barra final ("/termos/"). */
export function rotaPublica(caminho: string): RotaPublica | null {
  const limpo = caminho.length > 1 ? caminho.replace(/\/+$/, "") : caminho;
  return (ROTAS_PUBLICAS as readonly string[]).includes(limpo) ? (limpo as RotaPublica) : null;
}

/** Qual página legal é a URL atual (null se não for uma). */
export function tipoLegal(caminho: string): TipoLegal | null {
  if (caminho === ROTA_PRIVACIDADE) return "privacidade";
  if (caminho === ROTA_TERMOS) return "termos";
  if (caminho === ROTA_COOKIES) return "cookies";
  return null;
}

/** Navega sem recarregar e avisa os hooks de rota (o mesmo evento do voltar do navegador). */
export function navegar(caminho: string, { substituir = false } = {}) {
  if (substituir) window.history.replaceState(null, "", caminho);
  else if (window.location.pathname !== caminho) window.history.pushState(null, "", caminho);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** Caminho atual da URL, atualizado no voltar/avançar e em `navegar`. */
export function useCaminho() {
  const [caminho, setCaminho] = useState(() => window.location.pathname);
  useEffect(() => {
    const aoMudar = () => setCaminho(window.location.pathname);
    window.addEventListener("popstate", aoMudar);
    return () => window.removeEventListener("popstate", aoMudar);
  }, []);
  return caminho;
}

const PAGINA_POR_ROTA = new Map<string, Page>(Object.entries(ROTAS).map(([pagina, rota]) => [rota, pagina as Page]));

/** Página da URL atual; `null` quando a URL não é de nenhuma página do painel (ex.: "/" da landing). */
export function paginaDaUrl(pathname: string): Page | null {
  const limpo = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return PAGINA_POR_ROTA.get(limpo) ?? null;
}

/** Página do painel sincronizada com a URL. `ir` empilha no histórico; `substituir` troca a entrada atual. */
export function usePagina(padrao: Page = "dashboard") {
  const [pagina, setPagina] = useState<Page>(() => paginaDaUrl(window.location.pathname) ?? padrao);

  useEffect(() => {
    const aoVoltar = () => setPagina(paginaDaUrl(window.location.pathname) ?? padrao);
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, [padrao]);

  const ir = useCallback((proxima: Page) => {
    if (window.location.pathname !== ROTAS[proxima]) window.history.pushState(null, "", ROTAS[proxima]);
    else if (window.location.search) {
      // Mesmo menu com uma ficha aberta (?id=): volta para a lista
      window.history.pushState(null, "", ROTAS[proxima]);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
    setPagina(proxima);
  }, []);

  const substituir = useCallback((proxima: Page) => {
    window.history.replaceState(null, "", ROTAS[proxima]);
    setPagina(proxima);
  }, []);

  return { pagina, ir, substituir };
}

/** Ficha aberta (?id=) em Clientes e Serviços */
export const idDaUrl = () => new URLSearchParams(window.location.search).get("id");

/** Abre a ficha de um cliente ou serviço (ou volta para a lista): empilha no histórico, como uma página */
export function abrirFicha(pagina: "clientes" | "servicos", id: string | null) {
  const destino = id ? `${ROTAS[pagina]}?id=${encodeURIComponent(id)}` : ROTAS[pagina];
  if (window.location.pathname + window.location.search !== destino) window.history.pushState(null, "", destino);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}

/** Abre a lista de uma página já com um filtro na URL (ex.: Serviços → ?filtro=acao, o "Ver todos" do Dashboard) */
export function abrirListaFiltrada(pagina: "clientes" | "servicos", filtro: string) {
  window.history.pushState(null, "", `${ROTAS[pagina]}?filtro=${encodeURIComponent(filtro)}`);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo(0, 0);
}

/** O ?id= atual, atualizado no voltar/avançar do navegador e em abrirFicha */
export function useIdDaUrl() {
  const [id, setId] = useState(idDaUrl);
  useEffect(() => {
    const aoMudar = () => setId(idDaUrl());
    window.addEventListener("popstate", aoMudar);
    return () => window.removeEventListener("popstate", aoMudar);
  }, []);
  return id;
}

/** Termo vindo da busca geral (?q=), para a página abrir já filtrada */
export const termoDaUrl = () => new URLSearchParams(window.location.search).get("q") ?? "";
