// Gera as capturas da Central de ajuda (public/ajuda/<tela>.webp) com os dados do seed local.
// Uso: npm run ajuda:telas   (app local em http://localhost:5308, pelo portal da infraestrutura-local; outro endereço: AJUDA_BASE_URL,
// ex.: AJUDA_BASE_URL=http://localhost:5173 node scripts/ajuda-telas.mjs)
// Só abre telas e janelas, sem salvar nada. Roda só contra o Supabase local. Depois de mudar uma tela, rode de novo.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";

const RAIZ = path.resolve(import.meta.dirname, "..");
const BASE = process.env.AJUDA_BASE_URL ?? "http://localhost:5308";
const SENHA = "123456";
const env = readFileSync(path.join(RAIZ, ".env.local"), "utf8");
const urlSupabase = env.match(/^VITE_SUPABASE_URL=(.*)$/m)?.[1]?.trim() ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(urlSupabase)) throw new Error(`Só roda no Supabase local (VITE_SUPABASE_URL=${urlSupabase})`);

const SAIDA = path.join(RAIZ, "public/ajuda");
const TEMP = path.join(tmpdir(), `ajuda-telas-${process.pid}`);
mkdirSync(SAIDA, { recursive: true });
mkdirSync(TEMP, { recursive: true });
const so = process.argv.slice(2); // nomes de telas para gerar só algumas

// --lang e LANG: sem eles o campo de data aparece no formato americano (12/08/2026) mesmo com locale pt-BR
const browser = await chromium.launch({ args: ["--lang=pt-BR"], env: { ...process.env, LANG: "pt_BR.UTF-8", LANGUAGE: "pt_BR:pt" } });

async function contexto(opcoes = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, locale: "pt-BR", ...opcoes });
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

/** Rola até o elemento ficar logo abaixo da barra do topo (fixa), sem ficar escondido por ela */
async function rolarAte(page, alvo) {
  await alvo.waitFor();
  await alvo.evaluate((el) => {
    const topo = document.querySelector(".topbar")?.getBoundingClientRect().height ?? 0;
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - topo - 12, behavior: "instant" });
  });
  await page.waitForTimeout(400);
}

let feitas = 0;
async function capturar(page, nome) {
  if (so.length && !so.includes(nome)) return;
  await page.waitForTimeout(500);
  const png = path.join(TEMP, `${nome}.png`);
  await page.screenshot({ path: png });
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", png, "-c:v", "libwebp", "-quality", "80", path.join(SAIDA, `${nome}.webp`)]);
  feitas += 1;
  console.log(`ok  ${nome}`);
}

try {
  // Químico titular (Mariana, escritório com RTs, diário e financeiro)
  const ctx = await contexto();
  const page = await entrar(ctx, "mariana@rtquimico.local");

  await ir(page, "/painel"); await capturar(page, "painel");
  await page.getByRole("combobox", { name: "Buscar em tudo" }).fill("bio");
  await page.waitForTimeout(900); await capturar(page, "busca");

  // Serviços: lista única; a RT é um serviço e o cadastro dela passa pelo "Novo serviço"
  await ir(page, "/servicos"); await capturar(page, "servicos-lista");
  // Quadro de serviços: colunas A iniciar, Em andamento, Travado e Concluído, com os recorrentes incluídos
  await ir(page, "/servicos?visao=quadro");
  await page.getByRole("region", { name: "Quadro de serviços" }).waitFor();
  await page.locator(".chip-incluir").click(); await capturar(page, "servicos-quadro");
  await ir(page, "/servicos");
  await page.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  await page.getByRole("dialog").getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Responsabilidade técnica (RT)" });
  await capturar(page, "novo-servico");
  await page.getByRole("dialog").getByRole("button", { name: "Continuar no formulário da RT" }).click();
  await page.getByRole("dialog").getByRole("heading", { name: "Nova RT" }).waitFor(); await capturar(page, "nova-rt");
  // /responsabilidades abre a lista já filtrada pela RT
  await ir(page, "/responsabilidades");
  await page.locator(".pq-linha").first().getByRole("button", { name: /^Mais detalhes: / }).click(); await capturar(page, "rts-menu");
  await page.getByRole("menuitem", { name: "Comunicação ao CRQ", exact: true }).click();
  await page.getByRole("dialog").waitFor(); await capturar(page, "comunicar-crq");
  await ir(page, "/responsabilidades");
  await page.locator(".pq-linha").first().locator("button.pq-nome").click();
  await page.getByRole("article", { name: "Comunicação ao CRQ" }).waitFor(); await capturar(page, "servico-rt-ficha");
  await rolarAte(page, page.getByRole("region", { name: "Conformidade" })); await capturar(page, "conformidade");

  // Clientes: lista e funil de prospecção (a forma de ver fica guardada na aba; volta para Lista no fim)
  await ir(page, "/clientes"); await capturar(page, "clientes-lista");
  await page.getByRole("tablist", { name: "Forma de ver os clientes" }).getByRole("tab", { name: "Funil" }).click();
  await page.getByRole("region", { name: "Funil de prospecção" }).waitFor(); await capturar(page, "funil");
  await page.getByRole("tablist", { name: "Forma de ver os clientes" }).getByRole("tab", { name: "Lista" }).click();

  // Prospecção e proposta comercial: empresa do seed em prospecção (Limpa Bem) e a proposta de AFE dela
  await ir(page, "/clientes");
  await page.locator(".filter-tabs").getByRole("button", { name: /^Prospecção/ }).click();
  await page.locator(".pq-linha", { hasText: "Limpa Bem" }).locator("button.pq-nome").click();
  await rolarAte(page, page.getByRole("article", { name: "Prospecção" })); await capturar(page, "prospeccao");
  await page.getByRole("article", { name: "Prospecção" }).getByRole("button", { name: "Propor GHS e rotulagem" }).click();
  await page.getByRole("dialog").getByRole("heading", { name: "Nova proposta" }).waitFor(); await capturar(page, "nova-proposta");
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
  await ir(page, "/servicos");
  await page.locator(".filter-tabs").getByRole("button", { name: /^Propostas/ }).click();
  await page.locator(".pq-linha", { hasText: "AFE Anvisa: Limpa Bem" }).locator("button.pq-nome").click();
  await page.getByRole("article", { name: "Proposta comercial" }).waitFor(); await capturar(page, "proposta-ficha");

  await ir(page, "/alertas"); await capturar(page, "alertas");
  // Diário e agenda: /agenda abre o calendário (Semana no computador) e /diario a visão Diário técnico
  await ir(page, "/agenda");
  await page.locator(".ag-painel .fc-view").waitFor(); await capturar(page, "agenda-semana");
  await page.locator(".ag-painel .fc-event", { hasText: "Visita técnica mensal" }).first().click();
  await page.getByRole("dialog").waitFor(); await capturar(page, "agenda-detalhes");
  await ir(page, "/agenda?visao=lista");
  await page.getByRole("list", { name: "Lista da agenda" }).waitFor(); await capturar(page, "agenda-lista");
  await page.locator(".page-heading").getByRole("button", { name: "Novo compromisso" }).click();
  await page.getByRole("dialog").getByRole("heading", { name: "Novo compromisso" }).waitFor(); await capturar(page, "novo-compromisso");
  await ir(page, "/diario"); await capturar(page, "diario");
  await page.locator(".page-heading").getByRole("button", { name: "Registrar ação" }).click(); await capturar(page, "registrar-acao");
  // Correção (adendo): o registro do seed com a DBO corrigida
  await ir(page, "/diario");
  await page.locator(".loading-strip").waitFor({ state: "detached" }).catch(() => {});
  const comCorrecao = page.locator(".timeline-item").filter({ has: page.locator(".correcoes") }).first();
  await comCorrecao.scrollIntoViewIfNeeded();
  await comCorrecao.getByRole("button", { name: /^Mais detalhes/ }).click();
  await page.getByRole("menuitem", { name: "Acrescentar correção" }).click();
  await page.getByRole("dialog", { name: "Acrescentar correção" }).waitFor(); await capturar(page, "acrescentar-correcao");
  await ir(page, "/pops"); await capturar(page, "pops");
  await ir(page, "/radar"); await capturar(page, "radar");
  await ir(page, "/financeiro"); await capturar(page, "financeiro");
  await page.getByRole("button", { name: "Novo honorário" }).click(); await capturar(page, "financeiro-novo");
  await ir(page, "/financeiro");
  await page.getByRole("tab", { name: "Carnê-leão" }).click(); await capturar(page, "financeiro-carne");
  await page.getByRole("tab", { name: "Imposto de renda" }).click(); await capturar(page, "financeiro-ir");
  await ir(page, "/configuracoes"); await capturar(page, "perfil");
  await ir(page, "/equipe"); await capturar(page, "equipe");
  await ir(page, "/assinatura"); await capturar(page, "assinatura");
  await ctx.close();

  // Celular
  const ctxCel = await contexto({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const cel = await entrar(ctxCel, "mariana@rtquimico.local");
  await ir(cel, "/painel"); await capturar(cel, "celular");
  await ctxCel.close();

  // Gestão do produto
  const ctxAdm = await contexto();
  const adm = await entrar(ctxAdm, "superadmin@rtquimico.local");
  await ir(adm, "/plataforma"); await capturar(adm, "plataforma");
  await ir(adm, "/plataforma?aba=contas"); await capturar(adm, "plataforma-contas");
  await ir(adm, "/plataforma?aba=ia");
  await adm.locator(".config-ia-modelos [role=radio]").first().waitFor().catch(() => {});
  await capturar(adm, "plataforma-ia");
  const diario = adm.locator('.config-ia-operacao[data-operacao="diario_redigir"]');
  await diario.getByText("Instruções para a IA").click();
  await diario.scrollIntoViewIfNeeded();
  await adm.evaluate(() => window.scrollBy(0, -90)); // o topo fixo não cobre o título
  await capturar(adm, "plataforma-ia-instrucoes");
  await ir(adm, "/plataforma?aba=planos");
  await adm.locator(".plano-cartao").first().waitFor();
  await capturar(adm, "plataforma-planos");
  await ir(adm, "/plataforma?aba=clientes");
  await adm.locator(".clientes-table > div", { hasText: "Assessoria Mariana Tavares" }).locator(".cliente-nome").click();
  const fichaPlano = adm.locator(".ficha-plano");
  await fichaPlano.scrollIntoViewIfNeeded();
  await capturar(adm, "plataforma-ficha-plano");
  await ctxAdm.close();
} finally {
  await browser.close();
  rmSync(TEMP, { recursive: true, force: true });
}
console.log(`${feitas} capturas em public/ajuda/`);
