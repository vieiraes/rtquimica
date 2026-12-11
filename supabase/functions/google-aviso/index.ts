// Avisos para ler a Google Agenda (fase 2 de docs/PLANO_AGENDA.md). Pública (verify_jwt = false), com duas origens:
// 1. O Google (events.watch): manda X-Goog-Channel-ID e X-Goog-Channel-Token, conferidos contra google_calendar_links.
//    Responde 200 na hora e lê a agenda daquele químico em segundo plano.
// 2. A reserva do banco (pg_cron + pg_net a cada 10 minutos, migration 20261211140000): manda x-rtquimico-reserva com o
//    segredo guardado no Vault, conferido pela função google_agenda_confere_reserva. Sincroniza todos os conectados e
//    renova os canais perto de vencer.
import { admin, atualizarComGoogle, reservaDeTodos } from "../_shared/google.ts";

const resposta = (status: number, corpo: unknown = { ok: status < 300 }) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

/** Comparação de segredo em tempo constante. */
function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i += 1) diferenca |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diferenca === 0;
}

/** Continua depois da resposta (EdgeRuntime.waitUntil); fora do Supabase, espera terminar. */
async function emSegundoPlano(tarefa: () => Promise<unknown>) {
  const p = tarefa().catch((erro) => console.error("google-aviso", erro));
  const runtime = (globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime;
  if (runtime) runtime.waitUntil(p);
  else await p;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return resposta(405);
  const db = admin();

  const segredoDaReserva = req.headers.get("x-rtquimico-reserva");
  if (segredoDaReserva) {
    const { data: confere, error } = await db.rpc("google_agenda_confere_reserva", { segredo: segredoDaReserva });
    if (error) console.error("reserva: conferência do segredo", error);
    if (!confere) return resposta(401);
    await emSegundoPlano(async () => console.log("reserva da Google Agenda", JSON.stringify(await reservaDeTodos())));
    return resposta(202);
  }

  const canal = req.headers.get("x-goog-channel-id");
  const tokenDoCanal = req.headers.get("x-goog-channel-token") ?? "";
  const estado = req.headers.get("x-goog-resource-state");
  const recurso = req.headers.get("x-goog-resource-id");
  if (!canal) return resposta(400);

  const { data: link } = await db.from("google_calendar_links").select("user_id, channel_token, channel_resource_id").eq("channel_id", canal).maybeSingle();
  // Canal desconhecido ou trocado (o antigo ainda pode avisar até vencer): 404, que o Google não repete
  if (!link?.channel_token || !iguais(link.channel_token, tokenDoCanal) || (recurso && link.channel_resource_id && recurso !== link.channel_resource_id)) {
    return resposta(404);
  }
  // "sync" é o primeiro aviso, logo depois de abrir o canal: não há mudança para ler
  if (estado === "sync") return resposta(200);
  await emSegundoPlano(() => atualizarComGoogle(link.user_id, { gravarSempre: false }));
  return resposta(200);
});
