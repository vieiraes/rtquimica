// Notificações push da Agenda (docs/PLANO_AGENDA.md, fase 3; passo a passo e chaves em docs/NOTIFICACOES_PUSH.md).
// Este arquivo é o lado do navegador: o que o aparelho aceita, a permissão, a inscrição (que vai para push_subscriptions
// pela RPC register_push_subscription), a antecedência dos avisos de prazo (push_preferences) e o aviso de teste. O envio
// é da function lembretes-agenda e quem mostra a notificação é o service worker (public/sw.js). As regras puras ficam
// em funções pequenas para o Vitest.
import { chamarFuncao } from "./funcoes";
import { supabase } from "./supabase";
import { antecedenciasValidas, linkSeguro } from "../../supabase/functions/_shared/lembretes";

export { ANTECEDENCIAS_DOS_PRAZOS, antecedenciasValidas } from "../../supabase/functions/_shared/lembretes";

// ---------------------------------------------------------------------------------------------------------------
// Suporte e estado

/** O que o aparelho consegue fazer com push, antes de olhar a permissão. */
export type SuportePush = "suportado" | "ios-sem-instalar" | "nao-suportado";
/** Estado mostrado ao químico. */
export type EstadoPush = SuportePush | "sem-conta" | "sem-chave" | "negado" | "pode-ativar" | "ativo";

export interface AmbientePush {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  /** Aberto pelo ícone da tela inicial (app instalado) */
  standalone: boolean;
  temServiceWorker: boolean;
  temPushManager: boolean;
  temNotification: boolean;
}

export function lerAmbiente(): AmbientePush {
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  const standalone = (typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches === true)
    || (nav as (Navigator & { standalone?: boolean }) | undefined)?.standalone === true;
  return {
    userAgent: nav?.userAgent ?? "",
    platform: nav?.platform ?? "",
    maxTouchPoints: nav?.maxTouchPoints ?? 0,
    standalone,
    temServiceWorker: !!nav && "serviceWorker" in nav,
    temPushManager: typeof window !== "undefined" && "PushManager" in window,
    temNotification: typeof window !== "undefined" && "Notification" in window,
  };
}

/** iPhone, iPod e iPad (o iPad novo se apresenta como Mac, mas tem tela de toque). */
export const ehIos = (a: Pick<AmbientePush, "userAgent" | "platform" | "maxTouchPoints">) =>
  /iPhone|iPad|iPod/.test(a.userAgent) || (a.platform === "MacIntel" && a.maxTouchPoints > 1);

/**
 * No iPhone e no iPad o push só existe (iOS 16.4 ou mais novo) com o app instalado na tela inicial: no Safari comum não há
 * PushManager, então o caminho é ensinar a instalar.
 */
export function detectarSuporte(a: AmbientePush = lerAmbiente()): SuportePush {
  if (ehIos(a) && !a.standalone) return "ios-sem-instalar";
  if (!a.temServiceWorker || !a.temPushManager || !a.temNotification) return "nao-suportado";
  return "suportado";
}

export const permissaoAtual = (): NotificationPermission | "indisponivel" => (typeof window !== "undefined" && "Notification" in window ? Notification.permission : "indisponivel");

/** O estado que a tela mostra, a partir do que o aparelho diz (função pura, testada). */
export function estadoDoPush({ suporte, permissao, inscrito, temChave, temConta }: {
  suporte: SuportePush; permissao: NotificationPermission | "indisponivel"; inscrito: boolean; temChave: boolean; temConta: boolean;
}): EstadoPush {
  if (!temConta) return "sem-conta";
  if (suporte !== "suportado") return suporte;
  if (permissao === "denied") return "negado";
  if (permissao === "granted" && inscrito) return "ativo";
  return temChave ? "pode-ativar" : "sem-chave";
}

export const chavePublica = () => (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() || "";

/** Chave pública VAPID (base64 url-safe) → bytes, o formato que o pushManager.subscribe pede. */
export function chaveVapidParaBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const binario = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binario.length));
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

/** "Chrome no Android", "Safari no iPhone"... a partir do user agent. */
export function descreverAparelho(userAgent: string | null): string {
  const ua = userAgent ?? "";
  const sistema = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Linux|X11/.test(ua) ? "Linux" : null;
  const navegador = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : null;
  if (navegador && sistema) return `${navegador} no ${sistema}`;
  return navegador ?? sistema ?? "Aparelho";
}

export interface InscricaoSalva { endpoint: string; p256dh: string; auth: string }

/** Endereço e chaves de uma inscrição (ou do toJSON dela); null se faltar algo. */
export function dadosDaInscricao(inscricao: PushSubscription | PushSubscriptionJSON): InscricaoSalva | null {
  const json = "toJSON" in inscricao && typeof inscricao.toJSON === "function" ? inscricao.toJSON() : (inscricao as PushSubscriptionJSON);
  if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return null;
  return { endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth };
}

/** Rota interna para onde o toque na notificação leva (a mesma regra do service worker). */
export const destinoDoAviso = (link: unknown): string => linkSeguro(typeof link === "string" ? link : null);

// ---------------------------------------------------------------------------------------------------------------
// Inscrição no navegador

/** Disparado no window quando este aparelho ativa ou desativa o push (o painel do Perfil e o acesso da Agenda se atualizam juntos). */
export const EVENTO_PUSH_MUDOU = "rtq:push-mudou";
const avisarMudanca = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO_PUSH_MUDOU)); };

export type CodigoErroPush = "nao-suportado" | "negado" | "sem-chave" | "sem-service-worker" | "falha" | "servico-push-indisponivel";

export class ErroPush extends Error {
  codigo: CodigoErroPush;
  constructor(codigo: CodigoErroPush, mensagem: string) {
    super(mensagem);
    this.codigo = codigo;
  }
}

export const MENSAGEM_ERRO_PUSH: Record<CodigoErroPush, string> = {
  "nao-suportado": "Este aparelho não aceita notificações.",
  negado: "As notificações estão bloqueadas neste navegador. Libere nas configurações do site e tente de novo.",
  "sem-chave": "As notificações ainda não foram configuradas neste ambiente.",
  "sem-service-worker": "Não consegui preparar o aplicativo para receber avisos. Recarregue a página e tente de novo.",
  falha: "Não consegui ativar as notificações agora. Tente de novo.",
  "servico-push-indisponivel": "O serviço de avisos deste navegador não respondeu. Atualize o navegador ou use o Chrome.",
};

const nomeDoErro = (e: unknown) => (e && typeof e === "object" && "name" in e ? String((e as { name: unknown }).name) : "");

/** O navegador não alcançou o serviço de push dele (Brave com o serviço desligado, serviço fora do ar...). */
export const ehErroDoServicoDePush = (e: unknown) => nomeDoErro(e) === "AbortError" || /push service/i.test(e instanceof Error ? e.message : "");

/**
 * O service worker (public/sw.js) é registrado ao ligar o app no build; em desenvolvimento, e para quem ainda não tem
 * registro, é registrado aqui, na hora de ativar. Em desenvolvimento vai como /sw.js?dev=1: só o push, sem cache.
 */
export async function registrarServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!("serviceWorker" in navigator)) throw new ErroPush("nao-suportado", MENSAGEM_ERRO_PUSH["nao-suportado"]);
  const atual = await navigator.serviceWorker.getRegistration();
  if (atual) return atual;
  try {
    return await navigator.serviceWorker.register(import.meta.env.DEV ? "/sw.js?dev=1" : "/sw.js");
  } catch (e) {
    console.warn("[push] o service worker não registrou:", e);
    throw new ErroPush("sem-service-worker", MENSAGEM_ERRO_PUSH["sem-service-worker"]);
  }
}

async function registroDoSw(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

/** Inscrição push deste aparelho, se houver. */
export async function inscricaoDoAparelho(): Promise<PushSubscription | null> {
  try {
    const registro = await registroDoSw();
    return registro ? await registro.pushManager.getSubscription() : null;
  } catch {
    return null;
  }
}

/** Estado completo deste aparelho, para o painel. */
export async function lerEstado(): Promise<EstadoPush> {
  const suporte = detectarSuporte();
  const permissao = permissaoAtual();
  return estadoDoPush({
    suporte, permissao, temChave: Boolean(chavePublica()), temConta: Boolean(supabase),
    inscrito: suporte === "suportado" && permissao === "granted" ? Boolean(await inscricaoDoAparelho()) : false,
  });
}

/** Grava a inscrição no banco (a RPC vale também para o aparelho que trocou de usuário e preenche o escritório). */
async function salvarInscricao(inscricao: PushSubscription | PushSubscriptionJSON) {
  const dados = dadosDaInscricao(inscricao);
  if (!dados || !supabase) throw new ErroPush("falha", MENSAGEM_ERRO_PUSH.falha);
  const { error } = await supabase.rpc("register_push_subscription", {
    p_endpoint: dados.endpoint, p_p256dh: dados.p256dh, p_auth: dados.auth, p_user_agent: lerAmbiente().userAgent || null,
  });
  if (error) throw new ErroPush("falha", error.message);
}

/** A inscrição foi feita com esta chave VAPID? Sem a chave na inscrição (navegador antigo), considera que sim. */
export function inscricaoComMesmaChave(inscricao: PushSubscription, chave: Uint8Array): boolean {
  const atual = inscricao.options?.applicationServerKey;
  if (!atual) return true;
  const bytes = new Uint8Array(atual);
  return bytes.length === chave.length && bytes.every((b, i) => b === chave[i]);
}

/** Inscrição deste aparelho com a chave VAPID atual: a que foi feita com outra chave (o ambiente mudou) é cancelada e refeita. */
async function inscreverComAChaveAtual(registro: ServiceWorkerRegistration, chave: string): Promise<PushSubscription> {
  const bytes = chaveVapidParaBytes(chave);
  const opcoes: PushSubscriptionOptionsInit = { userVisibleOnly: true, applicationServerKey: bytes };
  const atual = await registro.pushManager.getSubscription();
  if (atual && inscricaoComMesmaChave(atual, bytes)) return atual;
  if (atual) await atual.unsubscribe();
  try {
    return await registro.pushManager.subscribe(opcoes);
  } catch (e) {
    if (nomeDoErro(e) !== "InvalidStateError") throw e;
    const presa = await registro.pushManager.getSubscription();
    if (presa) await presa.unsubscribe();
    return await registro.pushManager.subscribe(opcoes);
  }
}

/**
 * Ativa as notificações neste aparelho. Chamar direto do toque do botão: o iOS só deixa pedir a permissão dentro de um
 * gesto da pessoa, então nada de `await` antes de requestPermission.
 */
export async function ativarPush(): Promise<void> {
  if (!supabase) throw new ErroPush("falha", "Disponível só com a conta conectada.");
  if (detectarSuporte() !== "suportado") throw new ErroPush("nao-suportado", MENSAGEM_ERRO_PUSH["nao-suportado"]);
  const chave = chavePublica();
  if (!chave) throw new ErroPush("sem-chave", MENSAGEM_ERRO_PUSH["sem-chave"]);
  const permissao = await Notification.requestPermission();
  if (permissao !== "granted") throw new ErroPush("negado", MENSAGEM_ERRO_PUSH.negado);
  try {
    const registro = await registrarServiceWorker();
    await navigator.serviceWorker.ready;
    await salvarInscricao(await inscreverComAChaveAtual(registro, chave));
  } catch (e) {
    if (e instanceof ErroPush) throw e;
    console.warn("[push] a inscrição falhou:", e);
    throw ehErroDoServicoDePush(e) ? new ErroPush("servico-push-indisponivel", MENSAGEM_ERRO_PUSH["servico-push-indisponivel"]) : new ErroPush("falha", MENSAGEM_ERRO_PUSH.falha);
  }
  avisarMudanca();
}

/** Desativa as notificações neste aparelho: apaga a linha do banco e cancela a inscrição no navegador. */
export async function desativarPush(): Promise<void> {
  const inscricao = await inscricaoDoAparelho();
  if (!inscricao) return;
  if (supabase) {
    const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", inscricao.endpoint);
    if (error) throw new ErroPush("falha", error.message);
  }
  await inscricao.unsubscribe();
  avisarMudanca();
}

/**
 * Ao sair da conta: apaga a linha deste aparelho no banco, para os avisos de quem saiu não chegarem a quem usa o aparelho
 * depois (computador compartilhado). A inscrição do navegador fica: no próximo login, sincronizarInscricao() liga o aparelho
 * a quem entrou. Nunca lança (sair não pode falhar por causa do push).
 */
export async function esquecerInscricaoDesteAparelho(): Promise<void> {
  try {
    if (!supabase) return;
    const inscricao = await inscricaoDoAparelho();
    if (inscricao) await supabase.from("push_subscriptions").delete().eq("endpoint", inscricao.endpoint);
  } catch (e) {
    console.warn("[push] não apaguei a inscrição deste aparelho ao sair:", e);
  }
}

/** Se o aparelho já tem permissão e inscrição, garante que o banco a conhece (inscrição trocada pelo navegador, banco limpo...). */
export async function sincronizarInscricao(): Promise<void> {
  if (!supabase || detectarSuporte() !== "suportado" || permissaoAtual() !== "granted") return;
  const inscricao = await inscricaoDoAparelho();
  if (!inscricao) return;
  const chave = chavePublica();
  if (chave && !inscricaoComMesmaChave(inscricao, chaveVapidParaBytes(chave))) {
    const registro = await registroDoSw();
    if (registro) await salvarInscricao(await inscreverComAChaveAtual(registro, chave));
    return;
  }
  await salvarInscricao(inscricao);
}

/** Manda um aviso de teste a este aparelho (function lembretes-agenda). */
export async function enviarAvisoDeTeste(): Promise<void> {
  const inscricao = await inscricaoDoAparelho();
  if (!inscricao) throw new ErroPush("falha", "Este aparelho não está inscrito. Ative as notificações primeiro.");
  await chamarFuncao("lembretes-agenda", { acao: "teste", endpoint: inscricao.endpoint });
}

// ---------------------------------------------------------------------------------------------------------------
// Antecedência dos avisos de prazo (push_preferences)

/** Antecedências salvas do usuário logado (minutos antes; 0 = no dia, às 8h); sem preferência salva, o padrão do sistema. */
export async function carregarAntecedencias(): Promise<number[]> {
  if (!supabase) return antecedenciasValidas(null);
  const { data } = await supabase.from("push_preferences").select("deadline_offsets").maybeSingle();
  return antecedenciasValidas(data?.deadline_offsets, { vazioVale: true });
}

export async function salvarAntecedencias(valores: number[]): Promise<void> {
  if (!supabase) return;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Entre na sua conta para salvar.");
  const { data: perfil, error: erroPerfil } = await supabase.from("profiles").select("tenant_id").eq("id", user.id).single();
  if (erroPerfil || !perfil?.tenant_id) throw new Error("Não consegui salvar agora. Tente de novo.");
  const { error } = await supabase.from("push_preferences").upsert({ user_id: user.id, tenant_id: perfil.tenant_id, deadline_offsets: antecedenciasValidas(valores, { vazioVale: true }) }, { onConflict: "user_id" });
  if (error) throw new Error("Não consegui salvar agora. Tente de novo.");
}

/** Marca ou desmarca uma antecedência na lista, mantendo a ordem do maior para o menor. */
export const alternarAntecedencia = (atuais: number[], minutos: number, ligada: boolean): number[] =>
  [...new Set(ligada ? [...atuais, minutos] : atuais.filter((m) => m !== minutos))].sort((a, b) => b - a);
