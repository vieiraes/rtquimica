// Gera as fotos das telas da landing (public/telas/<tela>.webp) com os dados do seed local, logado como a Mariana.
// Uso: npm run landing:telas   (app local em http://localhost:5308; outro endereço: LANDING_BASE_URL)
//      npm run landing:telas -- agenda servico   (só algumas)
// Computador: janela de 1280×800 (a mesma da Central de ajuda) gravada em 2160×1350, para a moldura de navegador da
// landing; celular: 390×844 em escala 2.
// As telas da IA (IA do cliente e Diário) chamam a IA de verdade (DeepSeek do .env do Supabase local): a conversa do
// cliente é reaproveitada se já existir; o registro do diário é só redigido e cancelado, nada é salvo.
// Roda só contra o Supabase local. Depois de mudar uma tela que aparece na landing, rode de novo.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const RAIZ = path.resolve(import.meta.dirname, "..");
const BASE = process.env.LANDING_BASE_URL ?? "http://localhost:5308";
const SENHA = "123456";
const env = readFileSync(path.join(RAIZ, ".env.local"), "utf8");
const urlSupabase = env.match(/^VITE_SUPABASE_URL=(.*)$/m)?.[1]?.trim() ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(urlSupabase)) throw new Error(`Só roda no Supabase local (VITE_SUPABASE_URL=${urlSupabase})`);

const SAIDA = path.join(RAIZ, "public/telas");
const TEMP = path.join(tmpdir(), `landing-telas-${process.pid}`);
mkdirSync(SAIDA, { recursive: true });
mkdirSync(TEMP, { recursive: true });
const so = process.argv.slice(2);
const quer = (nome) => !so.length || so.includes(nome);
const IA_MS = 120_000;

// --lang e LANG: sem eles o campo de data aparece no formato americano mesmo com locale pt-BR
const browser = await chromium.launch({ args: ["--lang=pt-BR"], env: { ...process.env, LANG: "pt_BR.UTF-8", LANGUAGE: "pt_BR:pt" } });

async function contexto(opcoes = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2160 / 1280, locale: "pt-BR", ...opcoes });
  await ctx.addInitScript(() => {
    localStorage.setItem("rtq-aviso-cookies", "2:recusado");
    for (const id of ["11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"]) localStorage.setItem(`rtq-primeira-vez-${id}`, "capturas");
    // O número da versão muda a cada deploy: fica fora das imagens
    document.addEventListener("DOMContentLoaded", () => {
      const estilo = document.createElement("style");
      estilo.textContent = ".versao-sistema { visibility: hidden !important; }";
      document.head.appendChild(estilo);
    });
  });
  return ctx;
}

async function entrar(ctx, email) {
  const page = await ctx.newPage();
  page.on("dialog", (d) => void d.dismiss());
  await page.goto(`${BASE}/entrar`);
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(SENHA);
  await page.locator("form").getByRole("button", { name: "Entrar", exact: true }).click();
  await page.locator(".app-shell").waitFor();
  const aceite = page.getByRole("heading", { name: "Termos de Uso e Privacidade" });
  if (await aceite.waitFor({ timeout: 3000 }).then(() => true, () => false)) {
    await page.locator(".modal input[type=checkbox]").check();
    await page.getByRole("button", { name: /Aceitar e continuar/ }).click();
    await aceite.waitFor({ state: "hidden" });
  }
  return page;
}

async function ir(page, caminho) {
  await page.goto(`${BASE}${caminho}`);
  await page.locator(".app-shell").waitFor();
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.locator(".loading-strip").waitFor({ state: "hidden" }).catch(() => {});
  await page.waitForTimeout(700);
}

/** Rola até o elemento ficar logo abaixo da barra do topo (fixa); `folga` sobe mais um pouco (borda do cartão) */
async function rolarAte(page, alvo, folga = 12) {
  await alvo.waitFor();
  await alvo.evaluate((el, f) => {
    const topo = document.querySelector(".topbar")?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - topo - f, behavior: "instant" });
  }, folga);
  await page.waitForTimeout(400);
}

let feitas = 0;
async function capturar(page, nome) {
  await page.waitForTimeout(500);
  const png = path.join(TEMP, `${nome}.png`);
  await page.screenshot({ path: png });
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", png, "-c:v", "libwebp", "-quality", "82", path.join(SAIDA, `${nome}.webp`)]);
  feitas += 1;
  console.log(`ok  ${nome}`);
}

const SERVICO = "Licença sanitária: Transportadora Rota Sul";
async function abrirServico(page) {
  await ir(page, "/servicos");
  await page.locator(".pq-linha", { hasText: SERVICO }).first().locator("button.pq-nome").click();
  const titulo = page.getByRole("heading", { name: SERVICO });
  await rolarAte(page, titulo, 40);
}

try {
  const ctx = await contexto();
  const page = await entrar(ctx, "mariana@rtquimico.local");

  if (quer("dashboard")) { await ir(page, "/painel"); await capturar(page, "dashboard"); }

  if (quer("servico")) { await abrirServico(page); await capturar(page, "servico"); }

  if (quer("clientes") || quer("ia-cliente")) {
    await ir(page, "/clientes");
    await page.locator(".pq-linha", { hasText: "Transportadora Rota Sul" }).first().locator("button.pq-nome").click();
    await page.getByRole("heading", { name: "Transportadora Rota Sul" }).first().waitFor();
    await page.waitForTimeout(500);
    if (quer("clientes")) await capturar(page, "clientes");
    if (quer("ia-cliente")) {
      await page.getByRole("tab", { name: /IA do cliente/ }).click();
      await page.getByLabel("Sua pergunta").waitFor();
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.waitForTimeout(800);
      // Conversa limpa a cada foto: uma pergunta e a resposta (a conversa antiga é só do seed local)
      const apagar = page.getByRole("button", { name: "Apagar conversa" });
      if (await apagar.isVisible()) {
        await apagar.click();
        await page.getByRole("dialog").getByRole("button", { name: "Apagar conversa" }).click();
        await apagar.waitFor({ state: "hidden" });
      }
      await page.getByLabel("Sua pergunta").fill("Em que pé está a licença sanitária e o que falta para protocolar?");
      await page.getByRole("button", { name: "Perguntar", exact: true }).click();
      await page.locator(".pq-msg.assistant:not(.pensando)").first().waitFor({ timeout: IA_MS });
      await page.locator(".pq-msg.pensando").waitFor({ state: "hidden" });
      // O aviso "Conversa apagada." não entra na foto
      await page.getByText("Conversa apagada.").waitFor({ state: "hidden", timeout: 20_000 }).catch(() => {});
      // A partir das abas: o quadro da IA com a pergunta e a resposta
      await rolarAte(page, page.getByRole("tab", { name: /IA do cliente/ }), 16);
      await capturar(page, "ia-cliente");
    }
  }

  if (quer("rt-crq")) {
    await ir(page, "/responsabilidades");
    await page.locator(".pq-linha", { hasText: "ART-2025-0941" }).first().locator("button.pq-nome").click();
    await page.getByRole("article", { name: "Comunicação ao CRQ" }).waitFor();
    await rolarAte(page, page.getByRole("heading", { name: /ART-2025-0941/ }).first(), 40);
    await capturar(page, "rt-crq");
  }

  if (quer("agenda")) {
    await ir(page, "/agenda");
    await page.locator(".ag-painel .fc-view").waitFor();
    await capturar(page, "agenda");
  }

  if (quer("diario-ia")) {
    await ir(page, "/diario");
    await page.locator(".page-heading").getByRole("button", { name: "Registrar ação" }).click();
    const dialogo = page.getByRole("dialog");
    // O rótulo do Field envolve o campo, e o nome acessível leva junto o valor escolhido: busca pelo texto do <span>
    const campo = (rotulo, tipo = "select") => dialogo.locator("label.field").filter({ has: page.locator(":scope > span", { hasText: new RegExp(`^${rotulo}$`) }) }).locator(tipo);
    await campo("Cliente").selectOption({ label: "QuimNova Indústria" });
    const sobre = await campo("Sobre").locator("option", { hasText: "CRT-2025-2210" }).first().getAttribute("value");
    if (sobre) await campo("Sobre").selectOption(sobre);
    await campo("Categoria").selectOption("Visita técnica");
    await campo("Descrição da ação", "textarea").fill("visitei a quimnova hj, conferi o armazenamento dos reagentes no almoxarifado. orientei o encarregado a separar acidos das bases e a trocar o rotulo rasgado do frasco de hipoclorito");
    await dialogo.getByRole("button", { name: "Redigir com IA" }).click();
    await dialogo.getByRole("button", { name: /Redigir de novo/ }).waitFor({ timeout: IA_MS });
    await capturar(page, "diario-ia");
    await dialogo.getByRole("button", { name: "Cancelar" }).click();
  }

  if (quer("pops")) {
    await ir(page, "/pops");
    await page.getByRole("button", { name: /Água e efluentes/ }).first().click();
    await page.getByText("Controle da potabilidade e limpeza do reservatório").first().click();
    await page.waitForTimeout(500);
    await rolarAte(page, page.getByRole("button", { name: /^Todas/ }).first(), 20);
    await capturar(page, "pops");
  }

  if (quer("radar")) { await ir(page, "/radar"); await capturar(page, "radar"); }

  if (quer("financeiro-ir")) {
    await ir(page, "/financeiro");
    await page.getByRole("tab", { name: "Imposto de renda" }).click();
    await capturar(page, "financeiro-ir");
  }
  await ctx.close();

  if (quer("celular-servico")) {
    const ctxCel = await contexto({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const cel = await entrar(ctxCel, "mariana@rtquimico.local");
    await abrirServico(cel);
    await capturar(cel, "celular-servico");
    await ctxCel.close();
  }
} finally {
  await browser.close();
  rmSync(TEMP, { recursive: true, force: true });
}
console.log(`${feitas} fotos em public/telas/`);
