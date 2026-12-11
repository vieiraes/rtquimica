// Gestão de clientes pelo superadmin, de ponta a ponta: cria o cliente com senha temporária, o titular troca a senha
// no primeiro login, edição na ficha e na conta, pausa e reativação, arquivamento e restauração, exclusão lógica da
// conta, nova senha temporária e, no fim, exclusão definitiva. O cliente criado aqui é apagado no fim (ou no afterAll).
import { expect, test, type Page } from "@playwright/test";
import { abaDaGestao, aceitarTermosSeAparecer, acaoDoMenu, aviso, confirmarNoSistema, entrar, novaPagina, preencherLogin, SENHA_SEED, SUPERADMIN, supabaseLocal } from "./ajuda";

const marca = Date.now().toString(36);
const emailTitular = `e2e-titular-${marca}@rtquimico.local`;
let nomeEscritorio = `E2E Escritório ${marca}`;
let nomeTitular = `E2E Titular ${marca}`;
let senhaTemporaria = "";

test.describe.configure({ mode: "serial" });

let gestao: Page;

const painelClientes = (page: Page) => page.locator("article.panel", { has: page.getByRole("heading", { name: "Clientes", exact: true }) });
const painelContas = (page: Page) => page.locator("article.panel", { has: page.getByRole("heading", { name: "Contas", exact: true }) });

async function filtrarClientes(page: Page, filtro: string) {
  await abaDaGestao(page, "Clientes");
  await painelClientes(page).getByRole("button", { name: filtro, exact: true }).click();
}

async function filtrarContas(page: Page, filtro: string) {
  await abaDaGestao(page, "Contas");
  await painelContas(page).getByRole("button", { name: filtro, exact: true }).click();
}

/** O titular entra, troca a senha temporária (se pedir) e chega ao painel. */
async function titularEntraETroca(senha: string) {
  const page = await novaPagina(gestao.context().browser()!);
  await preencherLogin(page, emailTitular, senha);
  await expect(page.getByRole("heading", { name: "Troque a senha temporária" })).toBeVisible();
  await page.getByLabel("Nova senha").fill(SENHA_SEED);
  await page.getByLabel("Repita a senha").fill(SENHA_SEED);
  await page.getByRole("button", { name: "Salvar senha e entrar" }).click();
  await expect(page).toHaveURL(/\/painel$/);
  await aceitarTermosSeAparecer(page);
  await page.context().close();
}

test.beforeAll(async ({ browser }) => {
  gestao = await novaPagina(browser);
  await entrar(gestao, SUPERADMIN);
  await expect(gestao).toHaveURL(/\/plataforma$/);
});

test.afterAll(async () => {
  // Rede de segurança: se algum teste parou no meio, o cliente E2E não fica no banco local
  await gestao?.context().close();
  const db = supabaseLocal();
  await db.auth.signInWithPassword({ email: SUPERADMIN, password: SENHA_SEED });
  const { data } = await db.from("tenants").select("id, name").like("name", `E2E Escritório ${marca}%`);
  for (const t of data ?? []) {
    await db.functions.invoke("plataforma", { body: { acao: "arquivar", tenant_id: t.id } });
    await db.functions.invoke("plataforma", { body: { acao: "excluir_escritorio", tenant_id: t.id, confirmacao: t.name } });
  }
});

test("superadmin cria um cliente e recebe a senha temporária, que aparece uma vez", async () => {
  await gestao.getByRole("button", { name: "Novo cliente" }).click();
  await gestao.getByLabel("Nome do químico titular").fill(nomeTitular);
  await gestao.getByLabel("E-mail de login do titular").fill(emailTitular);
  await gestao.getByLabel("Nome do escritório").fill(nomeEscritorio);
  await gestao.getByRole("button", { name: "Criar cliente" }).click();

  const senha = gestao.getByTestId("senha-temporaria");
  await expect(senha).toBeVisible();
  senhaTemporaria = (await senha.textContent())?.trim() ?? "";
  expect(senhaTemporaria).toMatch(/^[A-Za-z2-9]{12}$/);
  await expect(gestao.getByRole("dialog").getByText(emailTitular)).toBeVisible();
  await gestao.getByRole("button", { name: "Pronto" }).click();

  const linha = painelClientes(gestao).locator(".clientes-table > div", { hasText: nomeEscritorio });
  await expect(linha).toContainText("Teste grátis até");
  await expect(linha).toContainText("Independente");
  await filtrarContas(gestao, "Químicos");
  await expect(painelContas(gestao).getByText(nomeTitular)).toBeVisible();
  await expect(painelContas(gestao).locator(".user-table > div", { hasText: nomeTitular })).toContainText("Senha temporária");
});

test("titular entra com a senha temporária e é obrigado a trocar antes de usar o painel", async () => {
  await titularEntraETroca(senhaTemporaria);
  // A senha temporária não vale mais
  const page = await novaPagina(gestao.context().browser()!);
  await preencherLogin(page, emailTitular, senhaTemporaria);
  await expect(aviso(page)).toBeVisible();
  await expect(page).not.toHaveURL(/\/painel$/);
  await page.context().close();
});

test("superadmin edita o cliente na ficha e o nome da conta do titular", async () => {
  await gestao.reload();
  await abaDaGestao(gestao, "Clientes");
  await painelClientes(gestao).locator(".cliente-nome", { hasText: nomeEscritorio }).click();
  const ficha = gestao.getByRole("dialog");
  await expect(ficha.getByRole("heading", { name: nomeEscritorio })).toBeVisible();
  await expect(ficha.getByText("Nenhum aviso de pagamento recebido.")).toBeVisible();
  await expect(ficha.getByText(emailTitular)).toBeVisible();

  nomeEscritorio = `${nomeEscritorio} Ltda`;
  await ficha.getByLabel("Nome do escritório").fill(nomeEscritorio);
  await ficha.getByLabel("Status da assinatura").selectOption("active");
  await ficha.getByLabel("Pago até").fill("2030-01-31");
  await ficha.getByRole("button", { name: "Salvar dados" }).click();
  await expect(aviso(gestao)).toContainText("Dados do cliente salvos.");
  await ficha.getByRole("button", { name: "Fechar" }).click();
  await expect(painelClientes(gestao).locator(".clientes-table > div", { hasText: nomeEscritorio })).toContainText("Ativa até 31/01/2030");

  await filtrarContas(gestao, "Químicos");
  await acaoDoMenu(gestao, nomeTitular, "Editar nome, e-mail e celular");
  nomeTitular = `${nomeTitular} Silva`;
  await gestao.getByRole("dialog").getByLabel("Nome completo").fill(nomeTitular);
  await gestao.getByRole("dialog").getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(gestao)).toContainText(`Dados de ${nomeTitular} salvos.`);
  await expect(painelContas(gestao).getByText(nomeTitular, { exact: true })).toBeVisible();
});

test("pausar a assinatura deixa o titular só com Assinatura e Configurações; reativar devolve o painel", async () => {
  await abaDaGestao(gestao, "Clientes");
  await acaoDoMenu(gestao, nomeEscritorio, "Pausar assinatura");
  await confirmarNoSistema(gestao, "Pausar assinatura");
  await expect(aviso(gestao)).toContainText(`Assinatura de ${nomeEscritorio} pausada.`);
  await filtrarClientes(gestao, "Pausados");
  await expect(painelClientes(gestao).locator(".clientes-table > div", { hasText: nomeEscritorio })).toContainText("Pausada");

  const titular = await novaPagina(gestao.context().browser()!);
  await entrar(titular, emailTitular);
  await expect(titular).toHaveURL(/\/assinatura$/);
  await expect(titular.locator(".assinatura-status")).toContainText("Pausada");
  await expect(titular.locator(".sidebar").getByText("Diário e agenda")).toHaveCount(0);

  await acaoDoMenu(gestao, nomeEscritorio, "Reativar assinatura");
  await expect(aviso(gestao)).toContainText(`Assinatura de ${nomeEscritorio} reativada.`);
  await titular.goto("/painel");
  await expect(titular).toHaveURL(/\/painel$/);
  await titular.context().close();
  await filtrarClientes(gestao, "Em uso");
});

test("arquivar o cliente bloqueia o login de todos; restaurar devolve o acesso", async () => {
  await abaDaGestao(gestao, "Clientes");
  await acaoDoMenu(gestao, nomeEscritorio, "Arquivar cliente");
  await confirmarNoSistema(gestao, "Arquivar cliente");
  await expect(aviso(gestao)).toContainText(`${nomeEscritorio} arquivado.`);
  await expect(painelClientes(gestao).getByText(nomeEscritorio)).toHaveCount(0);

  const titular = await novaPagina(gestao.context().browser()!);
  await preencherLogin(titular, emailTitular, SENHA_SEED);
  await expect(aviso(titular)).toContainText("acesso foi desativado");

  await filtrarClientes(gestao, "Arquivados");
  await expect(painelClientes(gestao).locator(".clientes-table > div", { hasText: nomeEscritorio })).toContainText("Arquivado");
  await acaoDoMenu(gestao, nomeEscritorio, "Restaurar cliente");
  await expect(aviso(gestao)).toContainText(`${nomeEscritorio} restaurado.`);

  await entrar(titular, emailTitular);
  await expect(titular).toHaveURL(/\/painel$/);
  await titular.context().close();
  await filtrarClientes(gestao, "Em uso");
});

test("excluir a conta do químico é soft delete: some da lista, perde o login e pode ser restaurada", async () => {
  await filtrarContas(gestao, "Químicos");
  await acaoDoMenu(gestao, nomeTitular, "Excluir conta");
  await confirmarNoSistema(gestao, "Excluir conta");
  await expect(aviso(gestao)).toContainText(`Conta de ${nomeTitular} excluída.`);
  await expect(painelContas(gestao).getByText(nomeTitular, { exact: true })).toHaveCount(0);

  const titular = await novaPagina(gestao.context().browser()!);
  await preencherLogin(titular, emailTitular, SENHA_SEED);
  await expect(aviso(titular)).toContainText("acesso foi desativado");

  await filtrarContas(gestao, "Excluídos");
  await expect(painelContas(gestao).locator(".user-table > div", { hasText: nomeTitular })).toContainText("Excluído");
  await acaoDoMenu(gestao, nomeTitular, "Restaurar conta");
  await expect(aviso(gestao)).toContainText(`Conta de ${nomeTitular} restaurada.`);

  await entrar(titular, emailTitular);
  await expect(titular).toHaveURL(/\/painel$/);
  await titular.context().close();
});

test("superadmin gera uma nova senha temporária e o titular troca de novo no login", async () => {
  await filtrarContas(gestao, "Químicos");
  await acaoDoMenu(gestao, nomeTitular, "Gerar senha temporária");
  const senha = gestao.getByTestId("senha-temporaria");
  await expect(senha).toBeVisible();
  const nova = (await senha.textContent())?.trim() ?? "";
  expect(nova).not.toBe(senhaTemporaria);
  await gestao.getByRole("button", { name: "Pronto" }).click();
  await titularEntraETroca(nova);
});

test("excluir de vez só depois de arquivar e digitando o nome; o login some", async () => {
  // Cliente em uso não oferece a exclusão definitiva
  await filtrarClientes(gestao, "Em uso");
  await gestao.getByRole("button", { name: `Mais detalhes: ${nomeEscritorio}`, exact: true }).click();
  await expect(gestao.getByRole("menuitem", { name: "Excluir de vez" })).toHaveCount(0);
  await gestao.keyboard.press("Escape");

  await acaoDoMenu(gestao, nomeEscritorio, "Arquivar cliente");

  await confirmarNoSistema(gestao, "Arquivar cliente");
  await expect(aviso(gestao)).toContainText(`${nomeEscritorio} arquivado.`);
  await filtrarClientes(gestao, "Arquivados");
  await acaoDoMenu(gestao, nomeEscritorio, "Excluir de vez");

  const dialogo = gestao.getByRole("dialog");
  const botao = dialogo.getByRole("button", { name: "Excluir de vez" });
  await dialogo.getByLabel("Nome do escritório para confirmar").fill("outro nome");
  await expect(botao).toBeDisabled();
  await dialogo.getByLabel("Nome do escritório para confirmar").fill(nomeEscritorio.toLowerCase());
  await botao.click();
  await expect(aviso(gestao)).toContainText(`${nomeEscritorio} excluído de vez.`);

  await filtrarClientes(gestao, "Todos");
  await expect(painelClientes(gestao).getByText(nomeEscritorio)).toHaveCount(0);

  const titular = await novaPagina(gestao.context().browser()!);
  await preencherLogin(titular, emailTitular, SENHA_SEED);
  await expect(aviso(titular)).toBeVisible();
  await expect(titular).not.toHaveURL(/\/painel$/);
  await titular.context().close();
});
