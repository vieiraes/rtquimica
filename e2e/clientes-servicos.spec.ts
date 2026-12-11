// Clientes e serviços: cliente sem RT cadastrado pela tela, serviço não recorrente com etapas montadas pelo químico
// (e guardadas como modelo do tipo), etapa travada com motivo aparecendo no painel, histórico ligado ao serviço, trava
// do banco para concluir com etapa aberta e conclusão; serviço recorrente (valor por mês, encerra sem etapas); a RT
// como um dos serviços (o serviço dela nasce da RT e o formulário "Novo serviço" leva à "Nova RT").
// Usa um escritório descartável (não mexe no seed).
import { expect, test, type Page } from "@playwright/test";
import { aviso, confirmarNoSistema, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let escritorio: EscritorioE2E;
let pagina: Page;
const cartao = (rotulo: string) => pagina.locator(".resumo-celula", { hasText: rotulo });
const marca = Date.now().toString(36);
const CLIENTE = `Sítio Boa Água ${marca}`;
const SERVICO = `Licença sanitária: ${CLIENTE}`;
const CONSULTORIA = `Consultoria mensal: ${CLIENTE}`;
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

test("cria um serviço não recorrente com as etapas do químico e guarda como modelo do tipo", async () => {
  await pagina.getByRole("tab", { name: /^Serviços/ }).click();
  await pagina.getByRole("button", { name: "Novo serviço" }).first().click();
  const modal = pagina.getByRole("dialog");
  await expect(modal.getByRole("combobox", { name: "Cliente", exact: true })).toHaveValue(/.+/); // já vem com o cliente da ficha
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Licença sanitária" });
  await expect(modal.getByLabel("Nome do serviço")).toHaveValue(SERVICO);
  await expect(modal.getByRole("checkbox", { name: /^Recorrente/ })).not.toBeChecked(); // licença não é recorrente
  await modal.getByLabel("Etapas (opcional), uma por linha, na ordem").fill("1. Levantar documentos\n2. Protocolar na vigilância\n3. Vistoria");
  await modal.getByLabel("Valor do serviço (opcional)").fill("2.400,00");
  await modal.getByRole("checkbox", { name: /Guardar estas etapas como modelo de Licença sanitária/ }).check();
  await modal.getByRole("button", { name: "Criar serviço" }).click();
  await expect(modal).toHaveCount(0);
  await expect(pagina).toHaveURL(/\/servicos\?id=/);
  await expect(pagina.getByRole("heading", { level: 2, name: new RegExp(SERVICO) })).toBeVisible();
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
  const { data: servico } = await db.from("services").select("id").eq("tenant_id", escritorio.tenantId).single();
  const { error } = await db.from("services").update({ status: "done" }).eq("id", servico!.id);
  expect(error?.message).toContain("Ainda há 2 etapas para concluir");
  await expect(pagina.getByRole("button", { name: "Concluir serviço" })).toBeDisabled();

  await menu("Dashboard").click();
  // O travado sobe para o topo do "O que fazer agora", com o motivo
  const travado = pagina.locator(".dash-fazer .dash-link", { hasText: SERVICO });
  await expect(travado.locator(".dash-link-detalhe")).toContainText("Protocolar na vigilância: Aguardando o laudo da água");
  await expect(travado.locator(".dash-link-quando")).toHaveText("travado");
  await expect(cartao("Não recorrentes ativos").locator("strong")).toHaveText(/R\$\s2\.400,00/);
  await expect(cartao("Não recorrentes ativos")).toContainText("1 travado");
  await travado.click();
  await expect(pagina).toHaveURL(/\/servicos\?id=/);
});

test("registra no histórico do serviço, destrava, conclui e o serviço sai dos travados", async () => {
  await pagina.getByRole("button", { name: "Registrar no histórico" }).click();
  const registro = pagina.getByRole("dialog");
  await registro.getByLabel("Descrição da ação").fill("Coletei a amostra do poço para o laudo de potabilidade.");
  await registro.getByRole("button", { name: "Salvar no diário" }).click();
  await expect(registro).toHaveCount(0);
  const historico = pagina.locator(".panel", { has: pagina.getByRole("heading", { name: "Histórico do serviço" }) });
  await expect(historico).toContainText("Coletei a amostra do poço");

  await acaoDaEtapa("Protocolar na vigilância", "Destravar");
  await expect(aviso(pagina)).toContainText("Etapa destravada.");
  await pagina.getByRole("button", { name: "Marcar Protocolar na vigilância como concluída" }).click();
  await pagina.getByRole("button", { name: "Marcar Vistoria como concluída" }).click();
  await expect(pagina.getByLabel("100% concluído")).toBeVisible();
  await pagina.getByRole("button", { name: "Concluir serviço" }).click();
  await expect(aviso(pagina)).toContainText("Serviço concluído.");
  await expect(pagina.getByRole("heading", { level: 2, name: new RegExp(SERVICO) })).toContainText("Concluído");

  await menu("Dashboard").click();
  await expect(pagina.locator(".dash-fazer .dash-link", { hasText: SERVICO })).toHaveCount(0);
  await expect(cartao("Não recorrentes ativos")).not.toContainText("travado");
});

test("o próximo serviço do mesmo tipo já começa com as etapas do modelo", async () => {
  await menu("Serviços").click();
  await expect(pagina).toHaveURL(/\/servicos$/);
  await pagina.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Licença sanitária" });
  await expect(modal.getByLabel("Etapas (opcional), uma por linha, na ordem")).toHaveValue("Levantar documentos\nProtocolar na vigilância\nVistoria");
  await modal.getByRole("button", { name: "Cancelar" }).click();
});

test("serviço recorrente: valor por mês no painel, encerra sem etapas e sai do recorrente", async () => {
  await menu("Serviços").click();
  await pagina.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: CLIENTE });
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Consultoria mensal" });
  await expect(modal.getByRole("checkbox", { name: /^Recorrente/ })).toBeChecked(); // o tipo já vem recorrente
  await expect(modal.getByLabel("Nome do serviço")).toHaveValue(CONSULTORIA);
  await modal.getByLabel("Valor por mês (opcional)").fill("1.200,00");
  await modal.getByLabel("Como vai cobrar (opcional)").fill("Todo dia 10");
  await modal.getByRole("button", { name: "Criar serviço" }).click();
  await expect(modal).toHaveCount(0);
  await expect(pagina).toHaveURL(/\/servicos\?id=/);
  const titulo = pagina.getByRole("heading", { level: 2, name: new RegExp(CONSULTORIA) });
  await expect(titulo).toContainText("Ativo");
  await expect(pagina.locator(".pq-ficha-topo")).toContainText("R$ 1.200,00/mês");

  await menu("Dashboard").click();
  await expect(cartao("Recorrente por mês").locator("strong")).toHaveText(/R\$\s1\.200,00/);
  await expect(cartao("Serviços ativos").locator("strong")).toHaveText("1");
  await expect(cartao("Serviços ativos")).toContainText("0 não recorrentes");

  await menu("Serviços").click();
  const linha = pagina.locator(".pq-linha", { hasText: CONSULTORIA });
  await expect(linha).toContainText("R$ 1.200,00/mês"); // o "/mês" no valor é o que marca o recorrente
  await expect(linha).toContainText("Ativo");
  await linha.locator("button.pq-nome").click();
  await pagina.getByRole("button", { name: "Encerrar serviço" }).click();
  await confirmarNoSistema(pagina, "Encerrar serviço", { titulo: "Encerrar o serviço?" });
  await expect(aviso(pagina)).toContainText("Serviço encerrado.");
  await expect(titulo).toContainText("Encerrado");

  await menu("Dashboard").click();
  await expect(cartao("Recorrente por mês").locator("strong")).toHaveText(/R\$\s0,00/);
});

test("a RT é um dos serviços: o serviço dela nasce da RT e o banco não deixa criar um por fora", async () => {
  const db = await bancoComo(escritorio.email);
  const { data: cliente } = await db.from("clients").select("id").eq("tenant_id", escritorio.tenantId).eq("name", CLIENTE).single();
  const hoje = new Date().toISOString().slice(0, 10);
  const daqui = new Date(Date.now() + 300 * 86_400_000).toISOString().slice(0, 10);
  const { data: rt, error } = await db.from("technical_responsibilities").insert({
    tenant_id: escritorio.tenantId, user_id: escritorio.userId, client_id: cliente!.id, company_name: CLIENTE, company_cnpj: "",
    document_type: "TRT", document_number: `TRT-${marca}`, start_date: hoje, end_date: daqui, crq_region: "CRQ-XII", monthly_fee_cents: 150000,
  }).select("service_id").single();
  expect(error).toBeNull();
  const { data: servico } = await db.from("services").select("title, recurring, price_cents, client_id").eq("id", rt!.service_id).single();
  expect(servico).toEqual({ title: `Responsabilidade técnica (TRT-${marca})`, recurring: true, price_cents: 150000, client_id: cliente!.id });

  const { data: tipoRt } = await db.from("service_types").select("id").eq("is_rt", true).single();
  const porFora = await db.from("services").insert({ tenant_id: escritorio.tenantId, client_id: cliente!.id, service_type_id: tipoRt!.id, title: "RT por fora", start_date: hoje });
  expect(porFora.error?.message).toContain("formulário da RT");
  const mexer = await db.from("services").update({ price_cents: 1 }).eq("id", rt!.service_id);
  expect(mexer.error?.message).toContain("vêm da RT");

  await pagina.reload();
  await menu("Serviços").click();
  const linha = pagina.locator(".pq-linha", { hasText: `Responsabilidade técnica (TRT-${marca})` });
  await expect(linha).toContainText("R$ 1.500,00");
  await expect(linha).toContainText("CRQ: comunicar início");
});

test("Novo serviço › Responsabilidade técnica leva ao formulário da RT com o cliente", async () => {
  await pagina.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: CLIENTE });
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Responsabilidade técnica (RT)" });
  await modal.getByRole("button", { name: "Continuar no formulário da RT" }).click();
  await expect(pagina.getByRole("dialog").getByRole("heading", { name: "Nova RT" })).toBeVisible();
  await pagina.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
  await expect(pagina.getByRole("dialog")).toHaveCount(0);
});
