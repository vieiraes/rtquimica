// Regressão da Equipe, de ponta a ponta pela tela: o titular de um escritório descartável convida um químico pela tela
// Equipe. O convite cria o acesso e manda o e-mail de "criar senha" pelo SMTP do Auth; no ambiente local esse SMTP é o
// real (Brevo), então o link não chega a uma caixa que o teste leia. Para a pessoa entrar, o teste usa o caminho que o
// produto oferece sem e-mail: a gestão do produto (superadmin) gera uma senha temporária em Clientes e contas, e a
// pessoa troca na tela "Troque a senha temporária". Ela entra no escritório certo e vê só o menu do papel dela (sem
// Equipe; Assinatura só com o status). Quem muda o papel é a gestão do produto: a pessoa vira titular e passa a ver a
// Equipe, depois volta. Por fim o titular desativa o acesso (o login é recusado) e reativa. O escritório, a pessoa
// convidada e a RT de apoio são apagados no fim (afterAll), mesmo se algum teste parar no meio.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { abaDaGestao, aceitarTermosSeAparecer, acaoDoMenu, aviso, confirmarNoSistema, entrar, novaPagina, preencherLogin, SENHA_SEED, SUPERADMIN } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

const marca = Date.now().toString(36);
// O convite manda e-mail de verdade (o Auth local usa o SMTP da Brevo): vai para a caixa de teste do Bruno, com "+"
const convidado = { nome: `E2E Convidada ${marca}`, email: `vieira.es+rtq-e2e-convite-${marca}@gmail.com` };
const empresaDoEscritorio = `E2E Empresa Equipe ${marca}`;

test.describe.configure({ mode: "serial" });

let esc: EscritorioE2E;
let titular: Page;
let gestao: Page;
let errosJs: string[] = [];

async function pagina(browser: Browser) {
  const page = await novaPagina(browser);
  page.on("pageerror", (e) => errosJs.push(`${page.url()}: ${e.message}`));
  return page;
}

/** Abre o menu da conta (nome no canto superior direito) e devolve os itens. */
async function menuConta(page: Page) {
  await page.locator(".profile-button").click();
  return page.locator(".menu-conta-painel");
}

const linhaDa = (page: Page, nome: string) => page.locator(".user-table > div", { hasText: nome });

test.beforeAll(async ({ browser }) => {
  esc = await criarEscritorioE2E("Equipe");
  // RT do escritório criada pelo titular: a pessoa convidada tem de vê-la (é a prova de que entrou no escritório certo)
  const db = await bancoComo(esc.email);
  const { error } = await db.from("technical_responsibilities").insert({
    tenant_id: esc.tenantId, user_id: esc.userId, company_name: empresaDoEscritorio, company_cnpj: "00.000.000/0001-00",
    document_type: "TRT", start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 200 * 86_400_000).toISOString().slice(0, 10), status: "active", crq_region: "CRQ-IV",
  });
  if (error) throw error;
  await db.auth.signOut({ scope: "local" });
  titular = await pagina(browser);
  await entrar(titular, esc.email);
  gestao = await pagina(browser);
  await entrar(gestao, SUPERADMIN);
  await expect(gestao).toHaveURL(/\/plataforma$/);
});

test.afterEach(() => {
  const erros = errosJs;
  errosJs = [];
  expect(erros, "erros de JavaScript na página").toEqual([]);
});

test.afterAll(async () => {
  // Rede de segurança: o escritório (e todas as pessoas dele, inclusive a convidada) sai do banco local
  // (apaga antes de fechar as páginas: fechar pode falhar ao gravar o trace e não pode impedir a limpeza)
  await esc?.apagar();
  await titular?.context().close().catch(() => undefined);
  await gestao?.context().close().catch(() => undefined);
});

test("titular abre a Equipe pelo menu da conta, se vê na lista sem ações e convida um químico", async () => {
  const menu = await menuConta(titular);
  await menu.getByRole("menuitem", { name: "Equipe" }).click();
  await expect(titular).toHaveURL(/\/equipe$/);
  await expect(titular.getByRole("heading", { name: "Pessoas do escritório" })).toBeVisible();
  await expect(linhaDa(titular, esc.nome)).toContainText("Responsável técnico · titular");
  // O titular não mexe no próprio acesso: a linha dele não tem o menu ⋮
  await expect(titular.getByRole("button", { name: `Mais detalhes: ${esc.nome}`, exact: true })).toHaveCount(0);

  await titular.getByRole("button", { name: "Convidar químico" }).click();
  const modal = titular.getByRole("dialog");
  await modal.getByLabel("Nome completo").fill(convidado.nome);
  await modal.getByLabel("E-mail").fill(convidado.email);
  await modal.getByRole("button", { name: "Enviar convite" }).click();
  await expect(aviso(titular)).toContainText(`Convite enviado para ${convidado.email}.`);
  await expect(modal).toBeHidden();
  await expect(linhaDa(titular, convidado.nome)).toContainText("Responsável técnico · equipe");

  // No banco: a pessoa está no escritório do titular, como equipe
  const db = await bancoComo(esc.email);
  const { data } = await db.from("profiles").select("tenant_id, role, active").eq("email", convidado.email).single();
  expect(data).toMatchObject({ tenant_id: esc.tenantId, role: "tenant_member" });
  await db.auth.signOut({ scope: "local" });
});

test("convidar de novo um e-mail que já tem conta é recusado com aviso", async () => {
  await titular.getByRole("button", { name: "Convidar químico" }).click();
  const modal = titular.getByRole("dialog");
  await modal.getByLabel("Nome completo").fill(convidado.nome);
  await modal.getByLabel("E-mail").fill(convidado.email);
  await modal.getByRole("button", { name: "Enviar convite" }).click();
  await expect(aviso(titular)).toContainText("Esse e-mail já tem conta no RTQuímico.");
  await modal.getByRole("button", { name: "Cancelar" }).click();
  await expect(linhaDa(titular, convidado.nome)).toHaveCount(1);
});

test("a pessoa convidada recebe uma senha temporária da gestão, troca no primeiro login e entra no escritório certo", async ({ browser }) => {
  await gestao.reload();
  await abaDaGestao(gestao, "Contas");
  await gestao.getByLabel("Buscar usuário").fill(convidado.email);
  await expect(linhaDa(gestao, convidado.nome)).toContainText(esc.escritorio);
  await acaoDoMenu(gestao, convidado.nome, "Gerar senha temporária");
  const campoSenha = gestao.getByTestId("senha-temporaria");
  await expect(campoSenha).toBeVisible();
  const temporaria = (await campoSenha.textContent())?.trim() ?? "";
  expect(temporaria.length).toBeGreaterThanOrEqual(8);
  await gestao.getByRole("button", { name: "Pronto" }).click();

  const page = await pagina(browser);
  await preencherLogin(page, convidado.email, temporaria);
  await expect(page.getByRole("heading", { name: "Troque a senha temporária" })).toBeVisible();
  // Validação da tela antes de salvar
  await page.getByLabel("Nova senha").fill(SENHA_SEED);
  await page.getByLabel("Repita a senha").fill("654321");
  await page.getByRole("button", { name: "Salvar senha e entrar" }).click();
  await expect(page.getByRole("alert")).toContainText("As duas senhas não são iguais.");
  await page.getByLabel("Nova senha").fill(SENHA_SEED);
  await page.getByLabel("Repita a senha").fill(SENHA_SEED);
  await page.getByRole("button", { name: "Salvar senha e entrar" }).click();
  await expect(page).toHaveURL(/\/painel$/);
  await aceitarTermosSeAparecer(page);
  // Não pode voltar para a troca de senha depois de salvar (corrida conhecida: ver o BUG em regressao-perfil-isolamento)
  await expect(page.getByRole("heading", { name: "Troque a senha temporária" }), "voltou para a troca de senha depois de salvar").toHaveCount(0);
  await expect(page.locator(".profile-button")).toContainText(convidado.nome);
  await expect(page.locator(".profile-button")).toContainText("Responsável técnico · equipe");

  // Vê as RTs do escritório do titular (o endereço antigo abre Serviços já filtrado pela RT)
  await page.goto("/responsabilidades");
  await expect(page.getByText(empresaDoEscritorio).first()).toBeVisible();

  // Sai; a senha temporária não vale mais e a nova entra
  await (await menuConta(page)).getByRole("menuitem", { name: "Sair da conta" }).click();
  await expect(page.locator(".app-shell")).toHaveCount(0);
  await preencherLogin(page, convidado.email, temporaria);
  await expect(aviso(page)).toContainText("E-mail ou senha incorretos.");
  await entrar(page, convidado.email);
  await expect(page).toHaveURL(/\/painel$/);
  await page.context().close();
});

test("quem é da equipe vê o menu do químico, mas não a Equipe; a Assinatura só mostra o status", async ({ browser }) => {
  const page = await pagina(browser);
  await entrar(page, convidado.email);
  const sidebar = page.locator(".sidebar");
  for (const item of ["Dashboard", "Clientes", "Serviços", "Diário e agenda", "Financeiro"]) await expect(sidebar.getByRole("button", { name: new RegExp(`^${item}`) })).toBeVisible();
  for (const antigo of ["RT", "Projetos", "Conformidade"]) await expect(sidebar.getByRole("button", { name: new RegExp(`^${antigo}$`) })).toHaveCount(0);
  await expect(sidebar.getByText("Clientes e contas")).toHaveCount(0);

  const menu = await menuConta(page);
  await expect(menu.getByRole("menuitem", { name: "Perfil e configurações" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Assinatura" })).toBeVisible();
  await expect(menu.getByRole("menuitem", { name: "Equipe" })).toHaveCount(0);
  await menu.getByRole("menuitem", { name: "Assinatura" }).click();
  await expect(page).toHaveURL(/\/assinatura$/);
  await expect(page.locator(".assinatura-status")).toContainText("Teste grátis");
  await expect(page.getByText("Quem assina é o titular do escritório.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Assinar por/ })).toHaveCount(0);

  // Digitar a URL da Equipe ou da gestão leva de volta ao painel
  await page.goto("/equipe");
  await expect(page).toHaveURL(/\/painel$/);
  await expect(page.getByRole("heading", { name: "Pessoas do escritório" })).toHaveCount(0);
  await page.goto("/plataforma");
  await expect(page).toHaveURL(/\/painel$/);
  await page.context().close();

  // Pela API também: a equipe não convida, e não consegue se promover nem trocar de escritório no próprio perfil
  const db = await bancoComo(convidado.email);
  const { error: erroConvite } = await db.functions.invoke("equipe", { body: { acao: "convidar", nome: "E2E Intrusa", email: `e2e-intrusa-${marca}@rtquimico.local` } });
  expect((erroConvite as { context?: Response } | null)?.context?.status).toBe(403);
  const { data: eu } = await db.auth.getUser();
  const { error: erroPapel } = await db.from("profiles").update({ role: "tenant_admin" }).eq("id", eu.user!.id);
  expect(erroPapel, "a equipe não pode mudar o próprio papel").not.toBeNull();
  const { error: erroTenant } = await db.from("profiles").update({ tenant_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" }).eq("id", eu.user!.id);
  expect(erroTenant, "a equipe não pode trocar de escritório").not.toBeNull();
  const { data: perfil } = await db.from("profiles").select("role, tenant_id").eq("id", eu.user!.id).single();
  expect(perfil).toMatchObject({ role: "tenant_member", tenant_id: esc.tenantId });
  await db.auth.signOut({ scope: "local" });
});

test("o titular não muda papéis; a gestão do produto torna a pessoa titular (ela passa a ver a Equipe) e depois devolve à equipe", async ({ browser }) => {
  // Pela função, o titular recebe 403 ao tentar mudar o papel
  const dbTitular = await bancoComo(esc.email);
  const { data: alvo } = await dbTitular.from("profiles").select("id").eq("email", convidado.email).single();
  const { error } = await dbTitular.functions.invoke("equipe", { body: { acao: "mudar_papel", user_id: alvo!.id, papel: "tenant_admin" } });
  expect((error as { context?: Response } | null)?.context?.status).toBe(403);

  await abaDaGestao(gestao, "Contas");
  await gestao.getByLabel("Buscar usuário").fill(convidado.email);
  await acaoDoMenu(gestao, convidado.nome, "Tornar titular do escritório");
  await expect(aviso(gestao)).toContainText(`${convidado.nome} agora é titular.`);
  await expect.poll(async () => (await dbTitular.from("profiles").select("role").eq("id", alvo!.id).single()).data?.role).toBe("tenant_admin");

  const page = await pagina(browser);
  await entrar(page, convidado.email);
  await expect((await menuConta(page)).getByRole("menuitem", { name: "Equipe" })).toBeVisible();
  await page.goto("/equipe");
  await expect(page.getByRole("heading", { name: "Pessoas do escritório" })).toBeVisible();

  await acaoDoMenu(gestao, convidado.nome, "Tornar químico da equipe");
  await expect(aviso(gestao)).toContainText(`${convidado.nome} agora é da equipe.`);
  await expect.poll(async () => (await dbTitular.from("profiles").select("role").eq("id", alvo!.id).single()).data?.role).toBe("tenant_member");
  await page.reload();
  await expect(page).toHaveURL(/\/painel$/);
  await expect((await menuConta(page)).getByRole("menuitem", { name: "Equipe" })).toHaveCount(0);

  await dbTitular.auth.signOut({ scope: "local" });
  await page.context().close();
});

test("titular desativa o acesso: o login da pessoa é recusado; reativar devolve o acesso", async ({ browser }) => {
  await titular.reload();
  await expect(linhaDa(titular, convidado.nome)).toBeVisible();
  await acaoDoMenu(titular, convidado.nome, "Desativar acesso");
  await confirmarNoSistema(titular, "Desativar acesso");
  await expect(aviso(titular)).toContainText(`Acesso de ${convidado.nome} desativado.`);
  await expect(linhaDa(titular, convidado.nome)).toContainText("Acesso desativado");
  const db = await bancoComo(esc.email);
  expect((await db.from("profiles").select("active").eq("email", convidado.email).single()).data?.active).toBe(false);

  const page = await pagina(browser);
  await preencherLogin(page, convidado.email, SENHA_SEED);
  await expect(aviso(page)).toContainText("Seu acesso foi desativado");
  await expect(page.locator(".app-shell")).toHaveCount(0);

  await acaoDoMenu(titular, convidado.nome, "Reativar acesso");
  await expect(aviso(titular)).toContainText(`Acesso de ${convidado.nome} reativado.`);
  await expect(linhaDa(titular, convidado.nome)).not.toContainText("Acesso desativado");
  expect((await db.from("profiles").select("active").eq("email", convidado.email).single()).data?.active).toBe(true);
  await db.auth.signOut({ scope: "local" });

  await entrar(page, convidado.email);
  await expect(page).toHaveURL(/\/painel$/);
  await page.context().close();
});

// Regressão de segurança: desativar bane o login no Auth, mas o token já emitido vale até 1 h. As políticas de RLS
// passam por current_user_tenant()/current_user_role(), que devolvem nulo para quem está desativado, excluído ou é de
// escritório arquivado (migration 20261208090000): a sessão aberta perde o acesso na hora.
test("quem já estava logado perde o acesso aos dados do escritório quando o titular desativa", async () => {
  const sessaoAberta = await bancoComo(convidado.email);
  expect((await sessaoAberta.from("technical_responsibilities").select("id").eq("company_name", empresaDoEscritorio)).data).toHaveLength(1);

  const dbTitular = await bancoComo(esc.email);
  const { data: alvo } = await dbTitular.from("profiles").select("id").eq("email", convidado.email).single();
  const { error } = await dbTitular.functions.invoke("equipe", { body: { acao: "desativar", user_id: alvo!.id } });
  expect(error).toBeNull();

  // Com o token que já tinha, a pessoa desativada não pode continuar lendo nem gravando no escritório
  const lida = await sessaoAberta.from("technical_responsibilities").select("id").eq("company_name", empresaDoEscritorio);
  expect(lida.data ?? [], "RTs ainda visíveis para a sessão da pessoa desativada").toHaveLength(0);
});
