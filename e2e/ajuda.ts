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
  // Não há janela do navegador (window.confirm): se alguma voltar, o Playwright a descarta e o teste falha. Confirmações
  // são modais do sistema: use confirmarNoSistema().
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

/**
 * Confirma o modal do sistema (src/components/confirmar.tsx): espera o diálogo aparecer e clica no botão com o verbo da
 * ação ("Cancelar serviço", "Excluir", "Encerrar RT"...). Com `voltar: true`, clica em "Voltar" (desiste) em vez disso.
 * `titulo` (a pergunta do modal) restringe a qual diálogo responder. Espera o modal fechar ao fim.
 */
export async function confirmarNoSistema(page: Page, acao: string, opcoes: { titulo?: string | RegExp; voltar?: boolean } = {}) {
  const dialogo = opcoes.titulo ? page.getByRole("dialog", { name: opcoes.titulo }) : page.getByRole("dialog");
  await expect(dialogo.getByRole("button", { name: opcoes.voltar ? "Voltar" : acao, exact: true })).toBeVisible();
  await dialogo.getByRole("button", { name: opcoes.voltar ? "Voltar" : acao, exact: true }).click();
  await expect(dialogo).toBeHidden();
}

/**
 * Abre um item do grupo "Consulta" do menu lateral (Radar regulatório, Biblioteca de POPs). O grupo vem recolhido, exceto
 * quando a página atual é /radar ou /pops: abre se estiver fechado e clica no item.
 */
export async function irParaConsulta(page: Page, item: "Radar regulatório" | "Biblioteca de POPs") {
  const grupo = page.locator(".sidebar .menu-consulta-botao"); // o nome acessível leva o contador de novidades do Radar
  if ((await grupo.getAttribute("aria-expanded")) !== "true") await grupo.click();
  await expect(grupo).toHaveAttribute("aria-expanded", "true");
  await page.locator(".sidebar").getByRole("button", { name: new RegExp(item) }).click();
}

export const aviso = (page: Page) => page.locator(".toast");

/** Gestão do produto (/plataforma): troca de aba (Clientes, Contas, Planos ou IA) e espera a aba ficar selecionada. */
export async function abaDaGestao(page: Page, aba: "Clientes" | "Contas" | "Planos" | "Serviços" | "IA") {
  const botao = page.getByRole("tablist", { name: "Seções da gestão" }).getByRole("tab", { name: new RegExp(`^${aba}\\b`) });
  await botao.click();
  await expect(botao).toHaveAttribute("aria-selected", "true");
}
