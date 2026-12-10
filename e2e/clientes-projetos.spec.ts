// Portal do químico consultor: cliente sem RT cadastrado pela tela, projeto avulso com etapas montadas pelo químico
// (e guardadas como modelo do serviço), etapa travada com motivo aparecendo no painel, histórico ligado ao projeto,
// trava do banco para concluir com etapa aberta e conclusão. Usa um escritório descartável (não mexe no seed).
import { expect, test, type Page } from "@playwright/test";
import { aviso, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let escritorio: EscritorioE2E;
let pagina: Page;
const marca = Date.now().toString(36);
const CLIENTE = `Sítio Boa Água ${marca}`;
const PROJETO = `Licença sanitária: ${CLIENTE}`;
const menu = (rotulo: string) => pagina.locator(".sidebar").getByRole("button", { name: new RegExp(`^${rotulo}`) });

/** Menu ⋮ da etapa. Ele fecha quando a página rola (de propósito); se o fechamento de um modal ainda estiver rolando
 * a página, abre de novo. */
async function acaoDaEtapa(etapa: string, acao: string) {
  await expect(async () => {
    const item = pagina.getByRole("menuitem", { name: acao, exact: true });
    if (!(await item.isVisible())) await pagina.getByRole("button", { name: `Mais detalhes: ${etapa}`, exact: true }).click();
    await item.click({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
}

test.beforeAll(async ({ browser }) => {
  escritorio = await criarEscritorioE2E("Portal");
  pagina = await novaPagina(browser);
  await entrar(pagina, escritorio.email);
});

test.afterAll(async () => {
  await pagina?.context().close();
  await escritorio?.apagar();
});

test("cadastra um cliente sem documento e abre a ficha dele", async () => {
  await menu("Clientes").click();
  await expect(pagina).toHaveURL(/\/clientes/);
  await pagina.getByRole("button", { name: "Novo cliente" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByLabel("Tipo de documento").selectOption("none");
  await expect(modal.getByLabel("CNPJ", { exact: true })).toHaveCount(0); // sem documento, o campo some
  await modal.getByLabel("Razão social").fill(CLIENTE);
  await modal.getByLabel("Cidade").fill("Brasília");
  await modal.getByLabel("UF").fill("DF");
  await modal.getByLabel("Observações").fill("Poço artesiano; o caseiro abre o portão.");
  await modal.getByRole("button", { name: "Cadastrar cliente" }).click();
  await expect(modal).toHaveCount(0);
  await expect(pagina).toHaveURL(/\/clientes\?id=/);
  await expect(pagina.getByRole("heading", { level: 2, name: CLIENTE })).toBeVisible();
  await expect(pagina.getByRole("tab", { name: "IA do cliente" })).toBeVisible();
});

test("cria um projeto com as etapas do químico e guarda como modelo do serviço", async () => {
  await pagina.getByRole("tab", { name: "Projetos" }).click();
  await pagina.getByRole("button", { name: "Novo projeto" }).first().click();
  const modal = pagina.getByRole("dialog");
  await expect(modal.getByLabel("Cliente")).toHaveValue(/.+/); // já vem com o cliente da ficha
  await modal.getByLabel("Serviço").selectOption({ label: "Licença sanitária" });
  await expect(modal.getByLabel("Nome do projeto")).toHaveValue(PROJETO);
  await modal.getByLabel("Etapas, uma por linha, na ordem").fill("1. Levantar documentos\n2. Protocolar na vigilância\n3. Vistoria");
  await modal.getByLabel("Valor combinado (opcional)").fill("2.400,00");
  await modal.getByRole("checkbox", { name: /Guardar estas etapas como modelo de Licença sanitária/ }).check();
  await modal.getByRole("button", { name: "Criar projeto" }).click();
  await expect(modal).toHaveCount(0);
  await expect(pagina).toHaveURL(/\/projetos\?id=/);
  await expect(pagina.getByRole("heading", { level: 2, name: new RegExp(PROJETO) })).toBeVisible();
  await expect(pagina.getByLabel("0% concluído")).toBeVisible();

  const db = await bancoComo(escritorio.email);
  const { data: modelo } = await db.from("service_stage_templates").select("stages").eq("tenant_id", escritorio.tenantId).single();
  expect(modelo?.stages).toEqual(["Levantar documentos", "Protocolar na vigilância", "Vistoria"]);
});

test("marca a primeira etapa, trava a segunda com o motivo e o painel mostra onde parou", async () => {
  await pagina.getByRole("button", { name: "Marcar Levantar documentos como concluída" }).click();
  await expect(pagina.getByLabel("33% concluído")).toBeVisible();

  await acaoDaEtapa("Protocolar na vigilância", "Travar (dizer o motivo)");
  const modal = pagina.getByRole("dialog", { name: "Travar etapa" });
  await modal.getByLabel("Por que travou?").fill("Aguardando o laudo da água");
  await modal.getByRole("button", { name: "Travar etapa" }).click();
  await expect(aviso(pagina)).toContainText("Etapa travada: o motivo aparece no painel.");
  await expect(pagina.locator(".pq-motivo")).toContainText("Aguardando o laudo da água");

  // O banco não deixa concluir com etapa aberta, nem pela API
  const db = await bancoComo(escritorio.email);
  const { data: projeto } = await db.from("projects").select("id").eq("tenant_id", escritorio.tenantId).single();
  const { error } = await db.from("projects").update({ status: "done" }).eq("id", projeto!.id);
  expect(error?.message).toContain("Ainda há 2 etapas para concluir");
  await expect(pagina.getByRole("button", { name: "Concluir projeto" })).toBeDisabled();

  await menu("Dashboard").click();
  const travados = pagina.locator(".panel", { has: pagina.getByRole("heading", { name: "Projetos travados" }) });
  await expect(travados).toContainText("Protocolar na vigilância: Aguardando o laudo da água");
  await expect(pagina.locator(".renda-card.variavel")).toContainText("R$ 2.400,00");
  await travados.getByRole("button", { name: new RegExp(PROJETO) }).click();
  await expect(pagina).toHaveURL(/\/projetos\?id=/);
});

test("registra no histórico do projeto, destrava, conclui e o projeto sai dos travados", async () => {
  await pagina.getByRole("button", { name: "Registrar no histórico" }).click();
  const registro = pagina.getByRole("dialog");
  await registro.getByLabel("Descrição da ação").fill("Coletei a amostra do poço para o laudo de potabilidade.");
  await registro.getByRole("button", { name: "Salvar no diário" }).click();
  await expect(registro).toHaveCount(0);
  const historico = pagina.locator(".panel", { has: pagina.getByRole("heading", { name: "Histórico do projeto" }) });
  await expect(historico).toContainText("Coletei a amostra do poço");

  await acaoDaEtapa("Protocolar na vigilância", "Destravar");
  await expect(aviso(pagina)).toContainText("Etapa destravada.");
  await pagina.getByRole("button", { name: "Marcar Protocolar na vigilância como concluída" }).click();
  await pagina.getByRole("button", { name: "Marcar Vistoria como concluída" }).click();
  await expect(pagina.getByLabel("100% concluído")).toBeVisible();
  await pagina.getByRole("button", { name: "Concluir projeto" }).click();
  await expect(aviso(pagina)).toContainText("Projeto concluído.");
  await expect(pagina.getByRole("heading", { level: 2, name: new RegExp(PROJETO) })).toContainText("Concluído");

  await menu("Dashboard").click();
  await expect(pagina.getByText("Nenhum projeto travado.")).toBeVisible();
});

test("o próximo projeto do mesmo serviço já começa com as etapas do modelo", async () => {
  await menu("Projetos").click();
  await pagina.getByRole("button", { name: "Novo projeto" }).first().click();
  const modal = pagina.getByRole("dialog");
  await modal.getByLabel("Serviço").selectOption({ label: "Licença sanitária" });
  await expect(modal.getByLabel("Etapas, uma por linha, na ordem")).toHaveValue("Levantar documentos\nProtocolar na vigilância\nVistoria");
  await modal.getByRole("button", { name: "Cancelar" }).click();
});
