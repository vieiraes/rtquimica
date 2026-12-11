// Central de ajuda (/ajuda): só leitura, com os logins do seed local (nada é gravado no banco).
import { expect, test, type Browser, type Page } from "@playwright/test";
import { CARLA, entrar, MARIANA, novaPagina, SUPERADMIN } from "./ajuda";

async function entrarComo(browser: Browser, email: string) {
  const page = await novaPagina(browser);
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await entrar(page, email);
  return { page, erros };
}

test("primeiro acesso: o aviso do Dashboard abre os Primeiros passos e some depois de usado", async ({ browser }) => {
  const { page, erros } = await entrarComo(browser, MARIANA);
  await page.goto("/painel");
  const aviso = page.getByRole("note").filter({ hasText: "Primeira vez aqui?" });
  await expect(aviso).toBeVisible();
  await aviso.getByRole("button", { name: "Ver os primeiros passos" }).click();
  await expect(page).toHaveURL(/\/ajuda\?topico=primeiros-passos$/);
  await expect(page.getByRole("heading", { level: 2, name: /Primeiros passos/ })).toBeVisible();
  await page.goto("/painel");
  await expect(page.getByText("Primeira vez aqui?")).toHaveCount(0);
  expect(erros).toEqual([]);
});

test("\"Agora não\" dispensa o aviso sem abrir a ajuda", async ({ browser }) => {
  const { page } = await entrarComo(browser, MARIANA);
  await page.goto("/painel");
  await page.getByRole("button", { name: "Agora não" }).click();
  await expect(page.getByText("Primeira vez aqui?")).toHaveCount(0);
  await expect(page).toHaveURL(/\/painel$/);
  await page.reload();
  await expect(page.locator(".app-shell")).toBeVisible();
  await expect(page.getByText("Primeira vez aqui?")).toHaveCount(0);
});

/** A Central de ajuda fica no menu do nome (canto superior direito) e abre no assunto da tela atual */
async function abrirAjudaPeloMenu(page: Page) {
  await page.locator(".profile-button").click();
  await page.getByRole("menuitem", { name: "Central de ajuda" }).click();
}

test("o menu do nome abre a Central de ajuda no assunto da tela; não há link nas páginas nem no menu lateral; o voltar funciona", async ({ browser }) => {
  const { page, erros } = await entrarComo(browser, MARIANA);
  await page.goto("/financeiro");
  await expect(page.getByRole("button", { name: "Como usar esta tela" })).toHaveCount(0);
  await expect(page.locator(".sidebar").getByRole("button", { name: "Central de ajuda" })).toHaveCount(0);
  await abrirAjudaPeloMenu(page);
  await expect(page).toHaveURL(/\/ajuda\?topico=financeiro$/);
  await expect(page.getByRole("heading", { level: 2, name: /Financeiro/ })).toBeVisible();

  // O endereço antigo da RT abre Serviços (filtrado pela RT); a ajuda da tela é a de Serviços
  await page.goto("/responsabilidades");
  await abrirAjudaPeloMenu(page);
  await expect(page).toHaveURL(/\/ajuda\?topico=servicos$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/responsabilidades$/);
  expect(erros).toEqual([]);
});

test("assunto: passo a passo, tabela, imagem que amplia, perguntas e \"Abrir a tela\"", async ({ browser }) => {
  const { page } = await entrarComo(browser, MARIANA);
  await page.goto("/ajuda?topico=cadastrar-rt");
  const artigo = page.locator("article.ajuda-artigo");
  await expect(artigo.locator(".ajuda-passos li").first()).toBeVisible();
  await expect(artigo.locator(".ajuda-tabela table").first()).toBeVisible();

  const imagem = artigo.locator(".ajuda-tela img").first();
  await imagem.scrollIntoViewIfNeeded();
  await expect.poll(() => imagem.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(0);
  await artigo.getByRole("button", { name: /^Ampliar imagem/ }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Fechar imagem" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  const pergunta = artigo.locator(".ajuda-perguntas details").first();
  await pergunta.locator("summary").click();
  await expect(pergunta.locator("p")).toBeVisible();

  await artigo.getByRole("button", { name: /^Abrir a tela Serviços/ }).click();
  await expect(page).toHaveURL(/\/responsabilidades$/);
});

test("busca acha sem acento, mostra o trecho e avisa quando não acha nada", async ({ browser }) => {
  const { page } = await entrarComo(browser, MARIANA);
  await page.goto("/ajuda");
  const busca = page.getByRole("searchbox", { name: "Buscar na ajuda" });
  await busca.fill("comunicacao crq");
  const resultados = page.getByRole("region", { name: "Resultados da busca" });
  await expect(resultados.getByRole("button", { name: /Comunicar início e encerramento ao CRQ/ })).toBeVisible();
  await resultados.getByRole("button", { name: /Comunicar início e encerramento ao CRQ/ }).click();
  await expect(page).toHaveURL(/topico=comunicar-crq/);
  await expect(busca).toHaveValue("");

  await busca.fill("xyzpalavraquenaoexiste");
  await expect(resultados.getByText("Nada encontrado")).toBeVisible();
});

test("químico da equipe não vê o assunto da Equipe; a gestão vê só os assuntos dela", async ({ browser }) => {
  const carla = (await entrarComo(browser, CARLA)).page;
  await carla.goto("/ajuda");
  await expect(carla.getByRole("button", { name: /Cadastrar uma RT/ }).first()).toBeVisible();
  await expect(carla.locator(".ajuda-menu").getByRole("button", { name: /^Equipe/ })).toHaveCount(0);

  const adm = (await entrarComo(browser, SUPERADMIN)).page;
  await adm.goto("/plataforma");
  await abrirAjudaPeloMenu(adm);
  await expect(adm).toHaveURL(/topico=gestao-clientes/);
  await expect(adm.locator(".ajuda-menu").getByRole("button", { name: /Cadastrar uma RT/ })).toHaveCount(0);
  // O Perfil da gestão não tem assunto: a Central abre no início, em vez de num assunto que ela não vê
  await adm.goto("/configuracoes");
  await abrirAjudaPeloMenu(adm);
  await expect(adm).toHaveURL(/\/ajuda$/);
});

test("celular: lista de assuntos, artigo com \"Todos os assuntos\" e nada vaza para os lados", async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await contexto.addInitScript(() => localStorage.setItem("rtq-aviso-cookies", "2:recusado"));
  const page = await contexto.newPage();
  await entrar(page, MARIANA);
  await page.goto("/ajuda");
  await page.getByRole("button", { name: /Cadastrar uma RT/ }).first().click();
  await expect(page.getByRole("heading", { level: 2, name: "Cadastrar uma RT" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Todos os assuntos" }).click();
  await expect(page).toHaveURL(/\/ajuda$/);
  await contexto.close();
});
