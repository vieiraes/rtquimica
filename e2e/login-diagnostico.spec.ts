// Tela de entrar: diagnóstico do sistema (internet, servidor de login, banco) e a labelzinha da versão.
// A falha é simulada interceptando o pedido no navegador; nada muda no Supabase local.
import { expect, test } from "@playwright/test";
import { entrar, novaPagina, SUPERADMIN } from "./ajuda";

test("o diagnóstico roda ao abrir o login e mostra tudo no ar", async ({ browser }) => {
  const page = await novaPagina(browser);
  await page.goto("/entrar");
  const painel = page.getByTestId("status-sistema");
  await expect(page.getByTestId("status-sistema-titulo")).toHaveText("Sistema online: tudo certo para entrar");
  await expect(painel.getByTestId("status-sistema-internet")).toContainText("Conectado");
  await expect(painel.getByTestId("status-sistema-login")).toContainText(/Respondendo · \d+ ms/);
  await expect(painel.getByTestId("status-sistema-banco")).toContainText(/Respondendo · \d+ ms/);
  await page.context().close();
});

test("com o banco fora o painel avisa, o Verificar refaz o teste e o botão de entrar continua liberado", async ({ browser }) => {
  const page = await novaPagina(browser);
  let bancoFora = true;
  await page.route("**/rest/v1/profiles?select=id&limit=1", (rota) => (bancoFora ? rota.fulfill({ status: 503, body: "" }) : rota.continue()));
  await page.goto("/entrar");

  await expect(page.getByTestId("status-sistema-titulo")).toHaveText("Sistema instável: aguarde um instante e verifique de novo");
  await expect(page.getByTestId("status-sistema-banco")).toContainText("Erro 503 do servidor");
  await expect(page.getByTestId("status-sistema-login")).toContainText("Respondendo");
  await expect(page.locator("form").getByRole("button", { name: "Entrar", exact: true })).toBeEnabled();

  bancoFora = false;
  await page.getByTestId("status-sistema-verificar").click();
  await expect(page.getByTestId("status-sistema-titulo")).toHaveText("Sistema online: tudo certo para entrar");
  await page.context().close();
});

test("o diagnóstico aparece só no login, não no criar conta", async ({ browser }) => {
  const page = await novaPagina(browser);
  await page.goto("/criar-conta");
  await expect(page.getByRole("heading", { name: "Crie sua conta" })).toBeVisible();
  await expect(page.getByTestId("status-sistema")).toHaveCount(0);
  await page.context().close();
});

test("a versão do sistema aparece no login e no rodapé do menu, com o commit no tooltip", async ({ browser }) => {
  const page = await novaPagina(browser);
  await page.goto("/entrar");
  const noLogin = page.locator(".versao-sistema.no-login");
  await expect(noLogin).toHaveText(/^v\d+\.\d+\.\d+ · [0-9a-f]{7}\*?$/);
  await expect(noLogin).toHaveAttribute("title", /^RTQuímico v\d+\.\d+\.\d+ · commit [0-9a-f]{7}\*? · build de \d{2}\/\d{2}\/\d{4}/);

  await entrar(page, SUPERADMIN);
  const noMenu = page.locator(".sidebar .versao-sistema.no-menu");
  await expect(noMenu).toBeVisible();
  await expect(noMenu).toHaveText(/^v\d+\.\d+\.\d+ · [0-9a-f]{7}\*?$/);
  await page.context().close();
});
