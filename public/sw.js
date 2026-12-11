// Service worker do RTQuímico: deixa o app instalável no celular (PWA), abre a casca do painel mais rápido e mostra as
// notificações push da Agenda (lembretes de compromissos e prazos).
// Não guarda dados: Supabase, Google, Kiwify e qualquer outro endereço de fora vão sempre direto pela rede.
// Mudou a estratégia de cache? Troque CACHE: na ativação as caches antigas são apagadas.
const CACHE = "rtq-v1";

// Em desenvolvimento o service worker é registrado como /sw.js?dev=1 (src/lib/notificacoes.ts) só para o push: sem cache
// e sem interceptar pedidos, para não atrapalhar o recarregamento do Vite.
const MODO_DEV = new URL(self.location.href).searchParams.get("dev") === "1";

self.addEventListener("install", (evento) => {
  if (!MODO_DEV) evento.waitUntil(caches.open(CACHE).then((cache) => cache.add("/app.html")));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  if (MODO_DEV) return;
  const pedido = evento.request;
  const url = new URL(pedido.url);
  if (pedido.method !== "GET" || url.origin !== self.location.origin) return;

  // JS e CSS do build têm o hash no nome: a cópia guardada nunca fica velha
  if (url.pathname.startsWith("/assets/")) {
    evento.respondWith(
      caches.match(pedido).then((guardado) => guardado ?? fetch(pedido).then((resposta) => {
        if (resposta.ok) {
          const copia = resposta.clone();
          void caches.open(CACHE).then((cache) => cache.put(pedido, copia));
        }
        return resposta;
      })),
    );
    return;
  }

  // Páginas: sempre a versão nova da rede; sem rede, a casca do painel guardada
  if (pedido.mode === "navigate") {
    evento.respondWith(fetch(pedido).catch(() => caches.match("/app.html")));
  }
});

// ---------------------------------------------------------------------------------------------------------------
// Notificações push (function lembretes-agenda). O corpo do push é um JSON { title, body, link, tag }; o link é sempre uma
// rota interna do app (supabase/functions/_shared/lembretes.ts, linkSeguro).

/** Só rota interna ("/agenda?..."): nada de "//outro-site" nem de endereço de fora; o resto vira /agenda. */
function linkSeguro(link) {
  if (typeof link !== "string" || !link.startsWith("/") || link.startsWith("//") || link.includes("\\")) return "/agenda";
  return link;
}

self.addEventListener("push", (evento) => {
  let dados = {};
  try {
    dados = evento.data ? evento.data.json() : {};
  } catch {
    dados = { body: evento.data ? evento.data.text() : "" };
  }
  const titulo = typeof dados.title === "string" && dados.title ? dados.title : "RTQuímico";
  // O Safari exige uma notificação visível para cada push, então ela sempre aparece (o Chrome também aceita assim)
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: typeof dados.body === "string" ? dados.body : "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: typeof dados.tag === "string" && dados.tag ? dados.tag : undefined,
    data: { link: linkSeguro(dados.link) },
  }));
});

// Toque na notificação: foca o app se já estiver aberto (e manda a rota por mensagem, que a página segue sem recarregar)
// ou abre o app direto na rota do item.
self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const link = linkSeguro(evento.notification.data && evento.notification.data.link);
  evento.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const aberta = janelas.find((j) => new URL(j.url).origin === self.location.origin);
    if (aberta) {
      try { await aberta.focus(); } catch { /* sem permissão de foco: a mensagem ainda leva ao lugar certo */ }
      aberta.postMessage({ tipo: "rtq-abrir", link });
      return;
    }
    await self.clients.openWindow(link);
  })());
});
