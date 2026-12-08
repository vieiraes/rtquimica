// Aba IA da gestão do produto (superadmin): mudar o raciocínio e as instruções de uma funcionalidade, salvar,
// conferir no banco, e restaurar o padrão. Não chama a IA (o "Testar conexão" gasta crédito na DeepSeek).
// No fim (ou no afterAll, se parar no meio) a configuração volta a ser a de fábrica: sem raciocínio e instruções padrão.
import { expect, test, type Page } from "@playwright/test";
import { abaDaGestao, aviso, entrar, novaPagina, SENHA_SEED, SUPERADMIN, supabaseLocal } from "./ajuda";

test.describe.configure({ mode: "serial" });

const MINHAS = "Escreva sempre na terceira pessoa, em tom formal e com frases curtas. Teste E2E.";
let page: Page;

async function bancoDaGestao() {
  const db = supabaseLocal();
  await db.auth.signInWithPassword({ email: SUPERADMIN, password: SENHA_SEED });
  return db;
}

async function ajusteDoDiario() {
  const db = await bancoDaGestao();
  const { data } = await db.from("ai_operation_settings").select("effort, prompt").eq("operation", "diario_redigir").single();
  return data;
}

const diario = () => page.locator('.config-ia-operacao[data-operacao="diario_redigir"]');

test.beforeAll(async ({ browser }) => {
  page = await novaPagina(browser);
  await entrar(page, SUPERADMIN);
  await abaDaGestao(page, "IA");
  await expect(diario()).toBeVisible();
});

test.afterAll(async () => {
  await page?.context().close();
  const db = await bancoDaGestao();
  await db.from("ai_operation_settings").update({ effort: "none", prompt: null }).eq("operation", "diario_redigir");
});

test("instruções curtas demais ficam em vermelho e seguram o salvar", async () => {
  await diario().getByText("Instruções para a IA").click();
  const campo = diario().getByLabel("Instruções: Redigir o diário");
  await campo.fill("curto");
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(diario().getByText(/Escreva pelo menos 20 caracteres/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar configuração da IA" })).toBeDisabled();
});

test("salva raciocínio Alto e instruções próprias; a tela e o banco guardam depois de recarregar", async () => {
  const campo = diario().getByLabel("Instruções: Redigir o diário");
  await campo.fill(MINHAS);
  await expect(campo).toHaveAttribute("aria-invalid", "false");
  await diario().getByRole("radio", { name: "Alto" }).click();
  await expect(diario().getByRole("radio", { name: "Alto" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Salvar configuração da IA" }).click();
  await expect(aviso(page)).toContainText("Configuração da IA salva.");

  expect(await ajusteDoDiario()).toEqual({ effort: "high", prompt: MINHAS });

  await page.reload();
  await expect(diario().getByRole("radio", { name: "Alto" })).toHaveAttribute("aria-checked", "true");
  await expect(diario().getByText("instruções personalizadas")).toBeVisible();
  await diario().getByText("Instruções para a IA").click();
  await expect(diario().getByLabel("Instruções: Redigir o diário")).toHaveValue(MINHAS);
});

test("\"Restaurar padrão\" e sem raciocínio: o banco volta a guardar vazio (segue o padrão do sistema)", async () => {
  await diario().getByRole("button", { name: "Restaurar padrão" }).click();
  await expect(diario().getByText("instruções personalizadas")).toHaveCount(0);
  await expect(diario().getByRole("button", { name: "Restaurar padrão" })).toBeDisabled();
  await diario().getByRole("radio", { name: "Sem raciocínio" }).click();
  await page.getByRole("button", { name: "Salvar configuração da IA" }).click();
  await expect(aviso(page)).toContainText("Configuração da IA salva.");
  expect(await ajusteDoDiario()).toEqual({ effort: "none", prompt: null });
});

test("químico não lê nem muda a configuração da IA pelo banco", async () => {
  const db = supabaseLocal();
  await db.auth.signInWithPassword({ email: "mariana@rtquimico.local", password: SENHA_SEED });
  const { data } = await db.from("ai_operation_settings").select("operation");
  expect(data ?? []).toEqual([]);
  const { data: mudou } = await db.from("ai_operation_settings").update({ effort: "max" }).eq("operation", "diario_redigir").select();
  expect(mudou ?? []).toEqual([]);
  expect((await ajusteDoDiario())?.effort).toBe("none");
});
