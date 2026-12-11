// Regras do envio Web Push que não dependem do Deno (testadas em src/lib/lembretes.test.ts).

// Serviços de push dos navegadores (FCM do Chrome/Edge/Samsung, Mozilla, Apple, Windows). A inscrição vem do aparelho,
// então o endereço dela é dado de usuário: sem esta lista, qualquer login faria o servidor chamar um endereço qualquer.
const SERVICOS_DE_PUSH = [
  "fcm.googleapis.com",
  "android.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
];

/** https de um serviço de push conhecido. No ambiente local (`local`), qualquer http(s), para o servidor falso dos testes. */
export function endpointPermitido(endpoint: string, local = false): boolean {
  let url: URL;
  try { url = new URL(endpoint); } catch { return false; }
  if (local) return url.protocol === "https:" || url.protocol === "http:";
  if (url.protocol !== "https:" || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  return SERVICOS_DE_PUSH.some((s) => host === s || host.endsWith(`.${s}`));
}

/** 404 e 410: o navegador cancelou a inscrição, ela nunca mais vai funcionar. */
export const inscricaoVenceu = (status: number): boolean => status === 404 || status === 410;

/** Comparação de segredo sem vazar, pelo tempo, onde ela diverge. */
export function segredoConfere(recebido: string | null | undefined, esperado: string | null | undefined): boolean {
  if (!recebido || !esperado) return false;
  const a = new TextEncoder().encode(recebido);
  const b = new TextEncoder().encode(esperado);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}
