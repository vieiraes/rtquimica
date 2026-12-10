// Peças comuns dos E2E: login pela tela, contexto limpo por pessoa e acesso ao Supabase local (só para conferir e limpar).
import { readFileSync } from "node:fs";
import { expect, type Browser, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/** Logins do seed local (senha 123456). */
export const SENHA_SEED = "123456";
export const SUPERADMIN = "superadmin@rtquimico.local";
export const MARIANA = "mariana@rtquimico.local";
export const CARLA = "carla@rtquimico.local";

function lerEnvLocal() {
  const texto = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  const valor = (chave: string) => texto.match(new RegExp(`^${chave}=(.*)$`, "m"))?.[1]?.trim().replace(/^["']|["']$/g, "") ?? "";
  return { url: valor("VITE_SUPABASE_URL"), anon: valor("VITE_SUPABASE_ANON_KEY") };
}

/** Os E2E só rodam contra o Supabase local: nunca contra a produção. */
export function supabaseLocal() {
  const { url, anon } = lerEnvLocal();
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) throw new Error(`E2E só roda no Supabase local (VITE_SUPABASE_URL=${url})`);
  return createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Página nova, sem sessão, com o aviso de cookies já respondido (para não cobrir os botões). */
export async function novaPagina(browser: Browser) {
  const contexto = await browser.newContext();
  await contexto.addInitScript(() => localStorage.setItem("rtq-aviso-cookies", "2:recusado"));
  const page = await contexto.newPage();
  page.on("dialog", (d) => void d.accept());
  return page;
}

export async function preencherLogin(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(senha);
  await page.locator("form").getByRole("button", { name: "Entrar", exact: true }).click();
}

/** Entra e espera o painel (aceita os termos se o modal aparecer). */
export async function entrar(page: Page, email: string, senha = SENHA_SEED) {
  await preencherLogin(page, email, senha);
  await expect(page.locator(".app-shell, .definir-senha")).toBeVisible();
  await aceitarTermosSeAparecer(page);
}

export async function aceitarTermosSeAparecer(page: Page) {
  const aceite = page.getByRole("heading", { name: "Termos de Uso e Privacidade" });
  // O modal entra depois que o perfil carrega: espera um pouco antes de concluir que não veio
  if (await aceite.waitFor({ state: "visible", timeout: 3_000 }).then(() => true, () => false)) {
    await page.locator(".modal input[type=checkbox]").check();
    await page.getByRole("button", { name: /Aceitar e continuar/ }).click();
    await expect(aceite).toBeHidden();
  }
}

/**
 * Abre o menu ⋮ de uma linha e clica na ação. O menu fecha quando a página rola (de propósito), e a rolagem que o
 * Playwright faz para mostrar o botão pode chegar depois do clique: se o menu fechou, abre de novo.
 */
export async function acaoDoMenu(page: Page, rotulo: string, acao: string) {
  const item = page.getByRole("menuitem", { name: acao, exact: true });
  await expect(async () => {
    if (!(await item.isVisible())) await page.getByRole("button", { name: `Mais detalhes: ${rotulo}`, exact: true }).first().click();
    await item.click({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
}

export const aviso = (page: Page) => page.locator(".toast");

/** Gestão do produto (/plataforma): troca de aba (Clientes, Contas, Planos ou IA) e espera a aba ficar selecionada. */
export async function abaDaGestao(page: Page, aba: "Clientes" | "Contas" | "Planos" | "Serviços" | "IA") {
  const botao = page.getByRole("tablist", { name: "Seções da gestão" }).getByRole("tab", { name: new RegExp(`^${aba}\\b`) });
  await botao.click();
  await expect(botao).toHaveAttribute("aria-selected", "true");
}
