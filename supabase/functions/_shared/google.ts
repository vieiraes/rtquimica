// OAuth e Calendar do Google para as Edge Functions. Sincronização nos dois sentidos (docs/PLANO_AGENDA.md, fase 2):
// atualizarComGoogle lê o que mudou no Google (agenda-leitura.ts), aplica no banco e depois grava no Google o que
// o RTQuímico tem. Avisos do Google (events.watch) chegam em google-aviso. Os endereços vêm do ambiente para o local apontar para o mock
// (scripts/mock-google.mjs); sem variável, valem os do Google.
// GOOGLE_AUTH_URL é aberto pelo navegador; os demais são chamados pelo servidor.
import { admin, cors, env } from "./comum.ts";
import { eventosDaAgenda, idDoEvento, idDoEventoDoCompromisso, type EventoGoogle } from "./agenda-eventos.ts";
import {
  decidirLeitura, ehIdDoRtquimico, lerMudancas, mesmoConteudo, textoMudancaDePrazo,
  type AcaoDaLeitura, type CompromissoDaLeitura, type ContextoLeitura, type EventoRecebido, type PrazoDaLeitura,
} from "./agenda-leitura.ts";

const funcoesUrl = () => env("PUBLIC_FUNCTIONS_URL", `${Deno.env.get("SUPABASE_URL")}/functions/v1`);

export const google = {
  authUrl: () => env("GOOGLE_AUTH_URL", "https://accounts.google.com/o/oauth2/v2/auth"),
  tokenUrl: () => env("GOOGLE_TOKEN_URL", "https://oauth2.googleapis.com/token"),
  revokeUrl: () => env("GOOGLE_REVOKE_URL", "https://oauth2.googleapis.com/revoke"),
  userinfoUrl: () => env("GOOGLE_USERINFO_URL", "https://openidconnect.googleapis.com/v1/userinfo"),
  calendarUrl: () => env("GOOGLE_CALENDAR_URL", "https://www.googleapis.com/calendar/v3"),
  clientId: () => env("GOOGLE_CLIENT_ID"),
  clientSecret: () => env("GOOGLE_CLIENT_SECRET"),
  // Endereço público das functions (no local o SUPABASE_URL de dentro do container não é o que o navegador vê)
  retorno: () => `${funcoesUrl()}/google-retorno`,
  // Para onde o Google manda os avisos de mudança (events.watch). Só https: no local o Google não alcança o localhost
  aviso: () => env("GOOGLE_AVISO_URL", `${funcoesUrl()}/google-aviso`),
  appUrl: () => env("APP_URL", "https://rtquimico.web.app"),
};

// Agenda própria do app: o químico vê e apaga à vontade, e o RTQuímico não toca nas outras agendas dele
export const ESCOPO_AGENDA = "https://www.googleapis.com/auth/calendar.app.created";
export const ESCOPOS = ["openid", "email", ESCOPO_AGENDA];

const tempo = () => AbortSignal.timeout(15000);

async function pedir(url: string, init: RequestInit & { token?: string } = {}) {
  const headers = new Headers(init.headers);
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);
  if (init.body && typeof init.body === "string") headers.set("Content-Type", "application/json");
  return await fetch(url, { ...init, headers, signal: tempo() });
}

async function json<T>(resposta: Response, contexto: string): Promise<T> {
  if (!resposta.ok) throw new Error(`${contexto}: HTTP ${resposta.status} ${(await resposta.text()).slice(0, 200)}`);
  return await resposta.json() as T;
}

export async function trocarCodigo(code: string) {
  const r = await fetch(google.tokenUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: google.clientId(), client_secret: google.clientSecret(), redirect_uri: google.retorno(), grant_type: "authorization_code" }),
    signal: tempo(),
  });
  return await json<{ access_token: string; refresh_token?: string; scope?: string }>(r, "troca do código");
}

export async function tokenDeAcesso(refreshToken: string) {
  const r = await fetch(google.tokenUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ refresh_token: refreshToken, client_id: google.clientId(), client_secret: google.clientSecret(), grant_type: "refresh_token" }),
    signal: tempo(),
  });
  return (await json<{ access_token: string }>(r, "renovação do acesso")).access_token;
}

export async function emailDaConta(accessToken: string) {
  return (await json<{ email?: string }>(await pedir(google.userinfoUrl(), { token: accessToken }), "e-mail da conta")).email ?? null;
}

export async function criarAgenda(accessToken: string) {
  const r = await pedir(`${google.calendarUrl()}/calendars`, {
    method: "POST", token: accessToken,
    body: JSON.stringify({ summary: "RTQuímico", description: "Prazos, compromissos, honorários e carnê-leão, mantidos pelo RTQuímico.", timeZone: "America/Sao_Paulo" }),
  });
  return (await json<{ id: string }>(r, "criação da agenda")).id;
}

/** A agenda ainda existe no Google? (o químico pode ter apagado) */
export async function agendaExiste(accessToken: string, calendarId: string) {
  const r = await pedir(`${google.calendarUrl()}/calendars/${encodeURIComponent(calendarId)}`, { token: accessToken });
  if (r.ok) return true;
  if (r.status === 404 || r.status === 410) return false;
  throw new Error(`consulta da agenda: HTTP ${r.status}`);
}

/** Desconectar apaga a agenda "RTQuímico" (o app só mexe nela) e revoga o acesso. */
export async function apagarAgenda(refreshToken: string, calendarId: string) {
  const token = await tokenDeAcesso(refreshToken).catch(() => null);
  if (token) await pedir(`${google.calendarUrl()}/calendars/${encodeURIComponent(calendarId)}`, { method: "DELETE", token }).catch(() => {});
}

export async function revogar(token: string) {
  await fetch(google.revokeUrl(), { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token }), signal: tempo() }).catch(() => {});
}

type Db = ReturnType<typeof admin>;
const DIA_MS = 86_400_000;
const eventosUrl = (calendarId: string) => `${google.calendarUrl()}/calendars/${encodeURIComponent(calendarId)}/events`;

type Cliente = { name: string; trade_name: string | null } | null;
const nomeDoCliente = (c: unknown) => { const x = c as Cliente; return x ? x.trade_name?.trim() || x.name : null; };

/**
 * O que o RTQuímico tem para a agenda do químico: os eventos que devem estar no Google e o contexto da leitura
 * (compromissos dele em qualquer status, etapas e prazos de serviço com a data da última mudança).
 * Prazos do escritório (RTs e serviços, como na Agenda da tela); honorários e compromissos são só do químico conectado.
 */
/** Linhas por página nas leituras (o PostgREST corta em 1000) */
const PAGINA = 1000;

/**
 * Todas as linhas de uma consulta, em páginas ordenadas por id. Sem isso, o que passasse de 1000 linhas ficaria de
 * fora da leitura e a gravação apagaria do Google os eventos desses itens.
 */
async function todasAsLinhas<T>(pagina: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await pagina(de, de + PAGINA - 1);
    if (error) throw error;
    linhas.push(...(data ?? []));
    if ((data?.length ?? 0) < PAGINA) return linhas;
  }
}

async function carregarDados(db: Db, userId: string) {
  const { data: perfil, error: e1 } = await db.from("profiles").select("tenant_id, tax_regime, role").eq("id", userId).single();
  if (e1) throw e1;
  // Só químico (o mesmo que a tela exige): quem deixou de ser químico não tem prazos lidos nem gravados
  if (perfil.role !== "tenant_admin" && perfil.role !== "tenant_member") throw new Error("a Google Agenda é só para químicos");
  const [rts, honorarios, servicos, linhas] = await Promise.all([
    todasAsLinhas((de, ate) => db.from("technical_responsibilities").select("id, company_name, document_type, document_number, end_date, status, created_at, crq_start_communicated_at, crq_end_communicated_at")
      .eq("tenant_id", perfil.tenant_id).order("id").range(de, ate)),
    todasAsLinhas((de, ate) => db.from("financial_entries").select("id, payer_name, description, amount_cents, due_date, paid_on").eq("user_id", userId).eq("kind", "receita")
      .order("id").range(de, ate)),
    todasAsLinhas((de, ate) => db.from("services").select("id, title, status, recurring, due_date, valid_until, start_date, updated_at, client_id, clients(name, trade_name), service_types(is_rt), service_stages(id, name, status, due_date, updated_at)")
      .eq("tenant_id", perfil.tenant_id).in("status", ["active", "proposal"]).order("id").range(de, ate)),
    todasAsLinhas((de, ate) => db.from("appointments").select("id, title, kind, notes, location, starts_at, ends_at, all_day, reminders, status, google_event_id, origin, updated_at, clients(name, trade_name)")
      .eq("user_id", userId).eq("tenant_id", perfil.tenant_id).order("id").range(de, ate)),
  ]);

  // O serviço da RT segue a RT (vigência); a proposta de RT ainda não tem RT e entra pela validade
  const servicosDaAgenda = servicos.filter((s) => !(s.service_types as { is_rt?: boolean } | null)?.is_rt || s.status === "proposal");
  const compromissos: CompromissoDaLeitura[] = linhas.map((c) => ({ ...c, client_name: nomeDoCliente(c.clients) }));
  const desejados = eventosDaAgenda({
    rts, honorarios, carneLeao: perfil.tax_regime === "pf", userId,
    servicos: servicosDaAgenda.map((s) => ({ id: s.id, title: s.title, status: s.status, recurring: s.recurring, due_date: s.due_date, valid_until: s.valid_until, client_name: nomeDoCliente(s.clients), stages: s.service_stages ?? [] })),
    compromissos,
  });

  const etapas = new Map<string, PrazoDaLeitura>();
  const prazos = new Map<string, PrazoDaLeitura>();
  for (const s of servicosDaAgenda) {
    if (s.status !== "active") continue;
    for (const e of s.service_stages ?? []) {
      if (e.status !== "done" && e.due_date) etapas.set(e.id, { id: e.id, nome: e.name, servicoId: s.id, clienteId: s.client_id, due_date: e.due_date, updated_at: e.updated_at });
    }
    if (!s.recurring && s.due_date) prazos.set(s.id, { id: s.id, nome: s.title, servicoId: s.id, clienteId: s.client_id, due_date: s.due_date, updated_at: s.updated_at, inicio: s.start_date });
  }
  const ctx: ContextoLeitura = { desejados: new Map(desejados.map((e) => [e.id, e])), compromissos, etapas, servicos: prazos };
  return { tenantId: perfil.tenant_id as string, desejados, ctx };
}

/** Aplica no banco uma decisão da leitura. Devolve true quando mudou algo no RTQuímico. */
async function aplicar(db: Db, userId: string, tenantId: string, a: AcaoDaLeitura, base: string, token: string): Promise<boolean> {
  switch (a.tipo) {
    case "criar_compromisso": {
      // Único por (dono, evento): duas leituras ao mesmo tempo não criam o compromisso duas vezes
      const { data, error } = await db.from("appointments")
        .upsert({ tenant_id: tenantId, user_id: userId, kind: "other", status: "scheduled", origin: "google", google_event_id: a.eventoId, ...a.dados },
          { onConflict: "user_id,google_event_id", ignoreDuplicates: true })
        .select("id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    }
    case "atualizar_compromisso": {
      const { data, error } = await db.from("appointments").update(a.dados).eq("id", a.compromissoId).eq("user_id", userId).eq("tenant_id", tenantId).select("id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    }
    case "cancelar_compromisso": {
      const { data, error } = await db.from("appointments").update({ status: "canceled" }).eq("id", a.compromissoId).eq("user_id", userId).eq("tenant_id", tenantId).select("id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    }
    case "reabrir_compromisso": {
      // Só se ainda está cancelado: o químico pode ter mexido no compromisso enquanto a leitura rodava
      const { data, error } = await db.from("appointments").update({ ...a.dados, status: "scheduled" })
        .eq("id", a.compromissoId).eq("user_id", userId).eq("tenant_id", tenantId).eq("status", "canceled").select("id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    }
    case "mudar_prazo": {
      // Só se o prazo ainda é o lido: duas leituras ao mesmo tempo não gravam o histórico duas vezes
      const alterar = db.from(a.alvo === "etapa" ? "service_stages" : "services").update({ due_date: a.para }).eq("id", a.id).eq("tenant_id", tenantId);
      const { data, error } = await (a.de ? alterar.eq("due_date", a.de) : alterar.is("due_date", null)).select("id");
      if (error) throw error;
      if (!data?.length) return false;
      // O mesmo registro que a Agenda grava ao arrastar: fica no histórico do serviço (diário, categoria Outro)
      const { error: e2 } = await db.from("technical_actions").insert({
        tenant_id: tenantId, client_id: a.clienteId, service_id: a.servicoId, category: "outro",
        description: textoMudancaDePrazo({ tipo: a.alvo === "etapa" ? "etapa" : "prazo", nome: a.nome, de: a.de, para: a.para, origem: "google" }),
      });
      if (e2) console.error("histórico da mudança de prazo", e2);
      return true;
    }
    case "regravar_ocorrencia":
      await gravarEvento(base, token, a.evento);
      return false;
    default:
      // ignorar e regravar: a gravação logo depois deixa o evento como no RTQuímico
      return false;
  }
}

/** Google → RTQuímico: lê o que mudou desde o último syncToken e aplica as regras A4. */
async function lerDoGoogle(db: Db, userId: string, tenantId: string, link: { calendar_id: string; sync_token: string | null }, token: string, ctx: ContextoLeitura) {
  const base = eventosUrl(link.calendar_id);
  const lido = await lerMudancas((url) => pedir(url, { token }), base, link.sync_token);
  const { acoes, desfeitas } = decidirLeitura(lido.eventos, ctx);
  let mudancas = 0;
  let falhas = 0;
  for (const a of acoes) {
    try {
      if (await aplicar(db, userId, tenantId, a, base, token)) mudancas += 1;
    } catch (erro) {
      // Uma mudança que o banco recusa (gatilho, limite) não trava as outras: a gravação desfaz no Google
      falhas += 1;
      console.error("mudança do Google não aplicada", a.tipo, a.eventoId, erro);
    }
  }
  // Com falha, o token não avança: a próxima leitura traz as mesmas mudanças de novo (as ações são idempotentes). Sem isso,
  // um evento criado no Google cuja criação falhou nunca viraria compromisso (a gravação não apaga evento de fora do RTQuímico)
  if (falhas === 0) {
    const { error } = await db.from("google_calendar_links").update({ sync_token: lido.syncToken }).eq("user_id", userId);
    if (error) throw error;
  }
  return { mudancas, desfeitas: desfeitas + falhas, lidos: lido.eventos.length };
}

/** RTQuímico → Google: grava o que falta ou mudou e apaga os eventos do RTQuímico que não existem mais. */
async function gravarNoGoogle(db: Db, link: { calendar_id: string }, token: string, desejados: EventoGoogle[], compromissos: CompromissoDaLeitura[]) {
  const base = eventosUrl(link.calendar_id);
  const existentes = new Map<string, EventoRecebido>();
  let pagina: string | undefined;
  do {
    const r = await pedir(`${base}?showDeleted=false&maxResults=2500${pagina ? `&pageToken=${encodeURIComponent(pagina)}` : ""}`, { token });
    if (r.status === 404) throw new Error("a agenda RTQuímico foi apagada no Google; desconecte e conecte de novo");
    const lista = await json<{ items?: EventoRecebido[]; nextPageToken?: string }>(r, "lista de eventos");
    for (const e of lista.items ?? []) if (e.status !== "cancelled") existentes.set(e.id, e);
    pagina = lista.nextPageToken;
  } while (pagina);

  let gravados = 0;
  for (const e of desejados) {
    const atual = existentes.get(e.id);
    existentes.delete(e.id);
    // Já está igual: não grava de novo (menos chamadas e nenhum aviso do Google à toa)
    if (atual && mesmoConteudo(atual, e)) continue;
    await gravarEvento(base, token, e);
    gravados += 1;
  }
  // Só apaga o que é do RTQuímico: um evento criado no Google que a leitura não trouxe (série repetida) fica
  const dosCompromissos = new Set(compromissos.map(idDoEvento));
  let removidos = 0;
  for (const id of existentes.keys()) {
    if (!ehIdDoRtquimico(id) && !dosCompromissos.has(id)) continue;
    const r = await pedir(`${base}/${encodeURIComponent(id)}`, { method: "DELETE", token });
    if (!r.ok && r.status !== 404 && r.status !== 410) throw new Error(`remoção de evento: HTTP ${r.status}`);
    removidos += 1;
  }

  // Guarda o id do evento dos compromissos criados no RTQuímico (os que nasceram no Google já têm o id de lá)
  for (const c of compromissos.filter((x) => !x.google_event_id && x.status !== "canceled")) {
    await db.from("appointments").update({ google_event_id: idDoEventoDoCompromisso(c.id) }).eq("id", c.id).is("google_event_id", null);
  }
  return { gravados, removidos };
}

export interface ResultadoDaSincronizacao {
  conectado: boolean;
  mudancas?: number;
  desfeitas?: number;
  gravados?: number;
  removidos?: number;
}

/**
 * Sincroniza nos dois sentidos: primeiro traz do Google (sem isso, a gravação apagaria um compromisso recém-criado lá),
 * depois grava no Google. `gravarSempre: false` (aviso do Google) só grava se a leitura mudou ou desfez algo.
 */
export async function atualizarComGoogle(userId: string, { gravarSempre = true } = {}): Promise<ResultadoDaSincronizacao> {
  const db = admin();
  const { data: link } = await db.from("google_calendar_links").select("calendar_id, refresh_token, sync_token").eq("user_id", userId).maybeSingle();
  if (!link) return { conectado: false };

  try {
    let dados = await carregarDados(db, userId);
    const token = await tokenDeAcesso(link.refresh_token);
    const lido = await lerDoGoogle(db, userId, dados.tenantId, link, token, dados.ctx);
    let gravados = 0;
    let removidos = 0;
    if (gravarSempre || lido.mudancas || lido.desfeitas) {
      if (lido.mudancas) dados = await carregarDados(db, userId);
      ({ gravados, removidos } = await gravarNoGoogle(db, link, token, dados.desejados, dados.ctx.compromissos));
    }
    await db.from("google_calendar_links").update({ last_sync_at: new Date().toISOString(), last_error: null }).eq("user_id", userId);
    return { conectado: true, mudancas: lido.mudancas, desfeitas: lido.desfeitas, gravados, removidos };
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro);
    await db.from("google_calendar_links").update({ last_error: mensagem.slice(0, 300) }).eq("user_id", userId);
    throw erro;
  }
}

/** Nome antigo: a sincronização agora é nos dois sentidos. */
export const sincronizar = (userId: string) => atualizarComGoogle(userId);

// Atualiza pelo id; se o evento ainda não existe, cria com o mesmo id. Um evento apagado no Google volta pelo PUT
// com status "confirmed" (prazos que não se apagam pelo Google).
async function gravarEvento(base: string, token: string, e: EventoGoogle) {
  const corpo = JSON.stringify({ ...e, status: "confirmed" });
  const r = await pedir(`${base}/${encodeURIComponent(e.id)}`, { method: "PUT", token, body: corpo });
  if (r.ok) return;
  if (r.status !== 404) throw new Error(`gravação de evento: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  await json(await pedir(base, { method: "POST", token, body: corpo }), "criação de evento");
}

// ---------------------------------------------------------------------------------------------------------------
// Canal de avisos do Google (events.watch). O Google avisa google-aviso a cada mudança na agenda RTQuímico; o canal
// expira (pedimos 7 dias) e é renovado pela reserva quando falta menos de 1 dia.

const VALIDADE_DO_CANAL_S = 7 * 24 * 3600;
const RENOVAR_ANTES_MS = DIA_MS;
/** Quanto tempo a reserva trabalha numa rodada (abaixo do limite de duração das Edge Functions) */
const ORCAMENTO_DA_RESERVA_MS = 100_000;

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function pararCanal(accessToken: string, id: string, resourceId: string) {
  await pedir(`${google.calendarUrl()}/channels/stop`, { method: "POST", token: accessToken, body: JSON.stringify({ id, resourceId }) }).catch(() => {});
}

/** Abre (ou troca) o canal de avisos do químico. Sem endereço https (local), não abre e devolve false. */
export async function abrirCanal(userId: string): Promise<boolean> {
  const endereco = google.aviso();
  if (!endereco.startsWith("https://")) return false;
  const db = admin();
  const { data: link } = await db.from("google_calendar_links").select("calendar_id, refresh_token, channel_id, channel_resource_id").eq("user_id", userId).maybeSingle();
  if (!link) return false;
  const token = await tokenDeAcesso(link.refresh_token);
  const id = crypto.randomUUID();
  const segredo = hex(crypto.getRandomValues(new Uint8Array(32)));
  const r = await pedir(`${eventosUrl(link.calendar_id)}/watch`, {
    method: "POST", token,
    body: JSON.stringify({ id, type: "web_hook", address: endereco, token: segredo, params: { ttl: String(VALIDADE_DO_CANAL_S) } }),
  });
  const canal = await json<{ resourceId: string; expiration?: string }>(r, "abertura do canal de avisos");
  const expira = canal.expiration ? new Date(Number(canal.expiration)) : new Date(Date.now() + VALIDADE_DO_CANAL_S * 1000);
  const { error } = await db.from("google_calendar_links").update({
    channel_id: id, channel_resource_id: canal.resourceId, channel_token: segredo, channel_expires_at: expira.toISOString(),
  }).eq("user_id", userId);
  if (error) throw error;
  if (link.channel_id && link.channel_resource_id) await pararCanal(token, link.channel_id, link.channel_resource_id);
  return true;
}

/** O canal precisa ser aberto ou renovado? (nunca aberto ou vence em menos de 1 dia) */
export const canalPrecisaRenovar = (expiraEm: string | null, agora = Date.now()) => !expiraEm || new Date(expiraEm).getTime() - agora < RENOVAR_ANTES_MS;

/** Desconectar: para o canal de avisos, apaga a agenda "RTQuímico" (o app só mexe nela) e revoga o acesso. */
export async function encerrarLigacao(link: { refresh_token: string; calendar_id: string; channel_id: string | null; channel_resource_id: string | null }) {
  const token = await tokenDeAcesso(link.refresh_token).catch(() => null);
  if (token && link.channel_id && link.channel_resource_id) await pararCanal(token, link.channel_id, link.channel_resource_id);
  await apagarAgenda(link.refresh_token, link.calendar_id);
  await revogar(link.refresh_token);
}

/** Reserva (agendamento a cada 10 minutos): sincroniza todos os conectados e renova os canais perto de vencer. */
export async function reservaDeTodos() {
  const db = admin();
  // Quem está há mais tempo sem sincronizar vem primeiro e há um orçamento de tempo: com muitos conectados, a rodada para a
  // tempo (a Edge Function tem limite de duração) e a próxima continua de onde esta parou, sem deixar sempre os mesmos de fora
  const { data: links, error } = await db.from("google_calendar_links").select("user_id, channel_expires_at").order("last_sync_at", { ascending: true, nullsFirst: true });
  if (error) throw error;
  const limite = Date.now() + ORCAMENTO_DA_RESERVA_MS;
  let sincronizados = 0;
  let falhas = 0;
  let canais = 0;
  for (const l of links ?? []) {
    if (Date.now() > limite) break;
    try {
      await atualizarComGoogle(l.user_id);
      sincronizados += 1;
    } catch (erro) {
      falhas += 1;
      console.error("reserva: sincronização", l.user_id, erro);
    }
    if (canalPrecisaRenovar(l.channel_expires_at)) {
      try { if (await abrirCanal(l.user_id)) canais += 1; } catch (erro) { console.error("reserva: canal de avisos", l.user_id, erro); }
    }
  }
  return { sincronizados, falhas, canais };
}

export { admin, cors };
