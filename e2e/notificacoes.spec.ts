// Notificações push da Agenda (docs/PLANO_AGENDA.md, fase 3), pela tela, num escritório descartável.
// O navegador de teste não fala com o serviço de push de verdade, então a permissão e o PushManager são simulados por um
// script de página (a inscrição falsa vai para o banco pela RPC de verdade). O que chega ao aparelho é conferido em
// supabase/functions/lembretes-agenda (teste de integração e Vitest); aqui: o painel do Perfil e o acesso da Agenda.
// Cobre: ativar, estado, antecedência dos prazos (salva e volta), aviso de teste (com a resposta da function simulada),
// desativar com confirmação, e os estados bloqueado, iPhone sem instalar e navegador sem suporte.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { aviso, confirmarNoSistema, entrar } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let esc: EscritorioE2E;
let db: Awaited<ReturnType<typeof bancoComo>>;
let page: Page;
const erros: string[] = [];
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";

/** Permissão e PushManager de mentira, guardados no localStorage para sobreviver ao recarregar a página. */
const PUSH_SIMULADO = () => {
  const ler = (k: string) => localStorage.getItem(k);
  Object.defineProperty(Notification, "permission", { get: () => ler("e2e-permissao") ?? "default", configurable: true });
  Notification.requestPermission = async () => { localStorage.setItem("e2e-permissao", "granted"); return "granted"; };
  const inscricao = () => {
    const endpoint = ler("e2e-endpoint");
    return endpoint ? { endpoint, options: { applicationServerKey: null }, toJSON: () => ({ endpoint, keys: { p256dh: "BE2E-p256dh-simulado", auth: "e2e-auth-simulado" } }), unsubscribe: async () => { localStorage.removeItem("e2e-endpoint"); return true; } } : null;
  };
  PushManager.prototype.getSubscription = async () => inscricao() as unknown as PushSubscription | null;
  PushManager.prototype.subscribe = async () => {
    localStorage.setItem("e2e-endpoint", `https://fcm.googleapis.com/fcm/send/e2e-${Math.random().toString(36).slice(2)}`);
    return inscricao() as unknown as PushSubscription;
  };
};

async function novaPaginaCom(browser: Browser, opcoes: Parameters<Browser["newContext"]>[0] = {}, antes?: () => void) {
  const contexto = await browser.newContext(opcoes);
  await contexto.addInitScript(() => localStorage.setItem("rtq-aviso-cookies", "2:recusado"));
  if (antes) await contexto.addInitScript(antes);
  const p = await contexto.newPage();
  p.on("pageerror", (e) => erros.push(e.message));
  return p;
}

const painel = (p: Page) => p.locator("article.notificacoes");
const aparelhos = async () => (await db.from("push_subscriptions").select("endpoint, user_id").eq("user_id", esc.userId)).data ?? [];

test.beforeAll(async ({ browser }) => {
  esc = await criarEscritorioE2E("Notificacoes");
  db = await bancoComo(esc.email);
  page = await novaPaginaCom(browser, {}, PUSH_SIMULADO);
  await entrar(page, esc.email);
});

test.afterEach(async () => {
  expect(erros, "nenhum erro de JavaScript na página").toEqual([]);
});

test.afterAll(async () => {
  await page?.context().close();
  await esc?.apagar();
});

test("Perfil: o painel Notificações oferece ativar neste aparelho; ativar grava o aparelho e mostra o status", async () => {
  await page.goto("/configuracoes");
  await expect(painel(page).getByRole("heading", { name: "Notificações" })).toBeVisible();
  await expect(painel(page)).not.toContainText("Situação");
  expect(await aparelhos()).toHaveLength(0);

  await painel(page).getByRole("button", { name: "Ativar notificações neste aparelho" }).click();
  await expect(aviso(page)).toContainText("Notificações ativadas neste aparelho.");
  await expect(painel(page)).toContainText("Status: ativas neste aparelho");
  await expect(painel(page).getByRole("button", { name: "Enviar aviso de teste" })).toBeVisible();
  await expect(painel(page).getByRole("button", { name: "Desativar neste aparelho" })).toBeVisible();
  await expect(painel(page).getByRole("button", { name: "Ativar notificações neste aparelho" })).toHaveCount(0);

  const salvos = await aparelhos();
  expect(salvos).toHaveLength(1);
  expect(salvos[0].endpoint).toMatch(/^https:\/\/fcm\.googleapis\.com\/fcm\/send\/e2e-/);

  // O aparelho continua ativo depois de recarregar
  await page.reload();
  await expect(painel(page)).toContainText("Status: ativas neste aparelho");
});

test("antecedência dos prazos: começa em 1 dia antes, salva ao marcar e volta depois de recarregar", async () => {
  const opcao = (nome: string) => painel(page).getByLabel(nome, { exact: true });
  await expect(opcao("1 dia antes")).toBeChecked();
  await expect(opcao("No dia, às 8h")).not.toBeChecked();
  await expect(opcao("3 dias antes")).not.toBeChecked();
  await expect(opcao("7 dias antes")).not.toBeChecked();
  await expect(painel(page)).toContainText("Prazos de dia inteiro são avisados às 8h");

  await opcao("3 dias antes").check();
  await expect(aviso(page)).toContainText("Antecedência salva.");
  await expect.poll(async () => (await db.from("push_preferences").select("deadline_offsets").eq("user_id", esc.userId).maybeSingle()).data?.deadline_offsets).toEqual([4320, 1440]);

  await opcao("1 dia antes").uncheck();
  await expect.poll(async () => (await db.from("push_preferences").select("deadline_offsets").eq("user_id", esc.userId).maybeSingle()).data?.deadline_offsets).toEqual([4320]);

  await page.reload();
  await expect(opcao("3 dias antes")).toBeChecked();
  await expect(opcao("1 dia antes")).not.toBeChecked();
});

test("Enviar aviso de teste chama a function com o aparelho e mostra o resultado", async () => {
  const pedidos: unknown[] = [];
  await page.route("**/functions/v1/lembretes-agenda", async (rota) => {
    if (rota.request().method() === "OPTIONS") return rota.fallback();
    pedidos.push(rota.request().postDataJSON());
    await rota.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ enviado: true }) });
  });
  await painel(page).getByRole("button", { name: "Enviar aviso de teste" }).click();
  await expect(aviso(page)).toContainText("Aviso de teste enviado.");
  expect(pedidos).toEqual([{ acao: "teste", endpoint: (await aparelhos())[0].endpoint }]);

  // A function diz que a inscrição venceu: a mensagem dela aparece
  await page.unroute("**/functions/v1/lembretes-agenda");
  await page.route("**/functions/v1/lembretes-agenda", async (rota) => {
    if (rota.request().method() === "OPTIONS") return rota.fallback();
    await rota.fulfill({ status: 410, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ erro: "O navegador cancelou a inscrição deste aparelho. Ative as notificações de novo." }) });
  });
  await painel(page).getByRole("button", { name: "Enviar aviso de teste" }).click();
  await expect(aviso(page)).toContainText("O navegador cancelou a inscrição deste aparelho.");
  await page.unroute("**/functions/v1/lembretes-agenda");
});

test("Agenda: o sino ao lado das ações abre as notificações; a Agenda continua com os mesmos botões", async () => {
  await page.goto("/agenda");
  const acoes = page.locator(".page-heading");
  await expect(acoes.getByRole("button", { name: /Registrar ação|Novo compromisso/ })).toHaveText([/Registrar ação/, /Novo compromisso/]);
  const sino = acoes.getByRole("button", { name: "Notificações" });
  await expect(sino).toBeVisible();
  await sino.click();
  const janela = page.getByRole("dialog", { name: "Notificações" });
  await expect(janela).toContainText("Status: ativas neste aparelho");
  await expect(janela.getByRole("button", { name: "Enviar aviso de teste" })).toBeVisible();
  await janela.getByRole("button", { name: "Fechar" }).click();
  await expect(janela).toBeHidden();
});

test("sair da conta solta o aparelho; entrar de novo liga o aparelho a quem entrou", async () => {
  await page.locator(".profile-button").click();
  await page.locator(".menu-conta-painel").getByRole("menuitem", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect.poll(async () => (await aparelhos()).length).toBe(0);
  await entrar(page, esc.email);
  await expect.poll(async () => (await aparelhos()).length).toBe(1);
  await page.goto("/configuracoes");
  await expect(painel(page)).toContainText("Status: ativas neste aparelho");
});

test("Desativar pede confirmação (Voltar não muda), apaga o aparelho e volta o botão de ativar", async () => {
  await page.goto("/configuracoes");
  await painel(page).getByRole("button", { name: "Desativar neste aparelho" }).click();
  await confirmarNoSistema(page, "Desativar", { titulo: "Desativar as notificações neste aparelho?", voltar: true });
  expect(await aparelhos()).toHaveLength(1);
  await expect(painel(page)).toContainText("Status: ativas neste aparelho");

  await painel(page).getByRole("button", { name: "Desativar neste aparelho" }).click();
  await confirmarNoSistema(page, "Desativar", { titulo: "Desativar as notificações neste aparelho?" });
  await expect(aviso(page)).toContainText("Notificações desativadas neste aparelho.");
  await expect(painel(page).getByRole("button", { name: "Ativar notificações neste aparelho" })).toBeVisible();
  await expect(painel(page)).not.toContainText("Status: ativas");
  expect(await aparelhos()).toHaveLength(0);
});

test("bloqueado pelo navegador: explica como liberar e não oferece ativar", async ({ browser }) => {
  const p = await novaPaginaCom(browser, {}, () => Object.defineProperty(Notification, "permission", { get: () => "denied", configurable: true }));
  await entrar(p, esc.email);
  await p.goto("/configuracoes");
  await expect(painel(p)).toContainText("Status: bloqueadas pelo navegador");
  await expect(painel(p)).toContainText("Libere nas configurações do site");
  await expect(painel(p).getByRole("button")).toHaveCount(0);
  await p.context().close();
});

test("iPhone no Safari: explica que precisa instalar na tela inicial", async ({ browser }) => {
  const p = await novaPaginaCom(browser, { userAgent: IPHONE, viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  await entrar(p, esc.email);
  await p.goto("/configuracoes");
  await expect(painel(p)).toContainText("só funcionam com o RTQuímico instalado na tela inicial");
  await expect(painel(p)).toContainText("Adicionar à Tela de Início");
  await expect(painel(p).getByRole("button")).toHaveCount(0);
  await p.context().close();
});

test("navegador sem suporte a push: avisa e não oferece ativar", async ({ browser }) => {
  const p = await novaPaginaCom(browser, {}, () => { Reflect.deleteProperty(window, "PushManager"); });
  await entrar(p, esc.email);
  await p.goto("/configuracoes");
  await expect(painel(p)).toContainText("Este navegador não aceita notificações");
  await expect(painel(p).getByRole("button")).toHaveCount(0);
  await p.context().close();
});
