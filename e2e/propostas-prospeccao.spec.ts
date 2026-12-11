// Proposta comercial e prospecção: empresa em prospecção cadastrada com segmento e necessidade (fica só no filtro
// Prospecção), proposta aberta pela sugestão do segmento, proposta na lista de Serviços (filtro Propostas) e o PDF,
// aceite (vira serviço ativo e a empresa vira cliente), recusa e reabertura, e a proposta de RT: não conta no limite
// do CRQ e, no aceite, vira a RT pelo formulário da RT, aproveitando o mesmo serviço.
// Usa um escritório descartável (não mexe no seed).
import { expect, test, type Page } from "@playwright/test";
import { acaoDoMenu, aviso, confirmarNoSistema, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let escritorio: EscritorioE2E;
let pagina: Page;
const marca = Date.now().toString(36);
const SANEANTE = `Limpeza Clara ${marca}`;
const CONDOMINIO = `Condomínio Lago Azul ${marca}`;
const AFE = `AFE Anvisa: ${SANEANTE}`;
const TREINAMENTO = `Treinamento de equipe: ${SANEANTE}`;
const RT = `Responsabilidade técnica: ${CONDOMINIO}`;
const menu = (rotulo: string) => pagina.locator(".sidebar").getByRole("button", { name: new RegExp(`^${rotulo}`) });
const filtro = (rotulo: string) => pagina.locator(".filter-tabs").getByRole("button", { name: new RegExp(`^${rotulo}`) });
const daquiA = (dias: number) => { const d = new Date(); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10); };

async function servicoNoBanco(titulo: string) {
  const db = await bancoComo(escritorio.email);
  const { data, error } = await db.from("services").select("id, status, scope, conditions, valid_until, accepted_at, declined_at, recurring, price_cents, client_id").eq("title", titulo).single();
  if (error) throw error;
  return data;
}

async function clienteNoBanco(nome: string) {
  const db = await bancoComo(escritorio.email);
  const { data, error } = await db.from("clients").select("id, prospect, segment, need").eq("name", nome).single();
  if (error) throw error;
  return data;
}

async function abrirServicos(filtroDaLista: string) {
  await menu("Serviços").click();
  await expect(pagina).toHaveURL(/\/servicos/);
  await filtro(filtroDaLista).click();
}

test.beforeAll(async ({ browser }) => {
  escritorio = await criarEscritorioE2E("Propostas");
  pagina = await novaPagina(browser);
  await entrar(pagina, escritorio.email);
});

test.afterAll(async () => {
  await pagina?.context().close();
  await escritorio?.apagar();
});

test("cadastra empresa em prospecção com segmento e necessidade; ela fica só no filtro Prospecção", async () => {
  await menu("Clientes").click();
  await filtro("Prospecção").click();
  await pagina.getByRole("button", { name: "Nova empresa em prospecção" }).click();
  const modal = pagina.getByRole("dialog");
  await expect(modal.getByRole("heading", { name: "Nova empresa em prospecção" })).toBeVisible();
  await expect(modal.getByRole("checkbox", { name: /Em prospecção/ })).toBeChecked();
  await modal.getByLabel("Tipo de documento").selectOption("none");
  await modal.getByLabel("Razão social").fill(SANEANTE);
  await modal.getByLabel("Segmento").fill("Saneantes e produtos de limpeza");
  await modal.getByLabel("Necessidade da empresa").fill("Vai fabricar desinfetante e precisa de AFE e rótulos.");
  await modal.getByRole("button", { name: "Cadastrar empresa" }).click();
  await expect(modal).toHaveCount(0);

  await expect(pagina.getByRole("heading", { level: 2, name: SANEANTE })).toContainText("Em prospecção");
  const painel = pagina.getByRole("article", { name: "Prospecção" });
  await expect(painel).toContainText("Vai fabricar desinfetante");
  await expect(painel.getByRole("button", { name: "Propor AFE Anvisa" })).toBeVisible();
  await expect(painel.getByRole("button", { name: "Propor RT" })).toBeVisible();

  const c = await clienteNoBanco(SANEANTE);
  expect(c).toMatchObject({ prospect: true, segment: "Saneantes e produtos de limpeza" });

  await pagina.locator(".pq-voltar").click(); // volta da ficha
  await filtro("Ativos").click();
  await expect(pagina.getByRole("table", { name: "Clientes" })).not.toContainText(SANEANTE);
  await filtro("Prospecção").click();
  await expect(pagina.getByRole("table", { name: "Clientes" })).toContainText(SANEANTE);
});

test("faz a proposta pela sugestão do segmento, com escopo, valor, condições e validade", async () => {
  await pagina.getByRole("table", { name: "Clientes" }).getByText(SANEANTE).first().click();
  await pagina.getByRole("article", { name: "Prospecção" }).getByRole("button", { name: "Propor AFE Anvisa" }).click();
  const modal = pagina.getByRole("dialog");
  await expect(modal.getByRole("heading", { name: "Nova proposta" })).toBeVisible();
  await expect(modal.getByRole("radio", { name: /Proposta/ })).toBeChecked();
  await expect(modal.getByLabel("Nome do serviço")).toHaveValue(AFE);
  await modal.getByLabel("O que será entregue").fill("Levantamento dos documentos\nPetição de AFE na Anvisa");
  await modal.getByLabel("Valor do serviço (opcional)").fill("5.200,00");
  await modal.getByLabel("Condições (opcional)").fill("Taxas da Anvisa por conta do cliente.");
  await modal.getByLabel("Proposta válida até (opcional)").fill(daquiA(10));
  await modal.getByRole("button", { name: "Criar proposta" }).click();
  await expect(modal).toHaveCount(0);
  await expect(aviso(pagina)).toContainText("Proposta criada");

  // Criada, abre a ficha da proposta
  await expect(pagina.getByRole("heading", { level: 2, name: AFE })).toContainText("Proposta");
  await expect(pagina.getByRole("article", { name: "Proposta comercial" })).toContainText("Petição de AFE");

  const s = await servicoNoBanco(AFE);
  expect(s).toMatchObject({ status: "proposal", recurring: false, price_cents: 520000, valid_until: daquiA(10), conditions: "Taxas da Anvisa por conta do cliente." });
  expect(s.scope).toContain("Petição de AFE");
});

test("a proposta aparece em Serviços no filtro Propostas e baixa o PDF", async () => {
  await abrirServicos("Ativos");
  await expect(pagina.getByRole("table", { name: "Serviços" })).not.toContainText(AFE);
  await filtro("Propostas").click();
  const tabela = pagina.getByRole("table", { name: "Serviços" });
  await expect(tabela).toContainText(AFE);
  await expect(tabela).toContainText("Aguardando o cliente");

  await acaoDoMenu(pagina, `${SANEANTE} · ${AFE}`, "Abrir proposta");
  await expect(pagina.getByRole("heading", { level: 2, name: AFE })).toContainText("Proposta");
  await expect(pagina.getByRole("article", { name: "Proposta comercial" })).toContainText("Taxas da Anvisa");
  const [download] = await Promise.all([
    pagina.waitForEvent("download"),
    pagina.getByRole("button", { name: "Baixar PDF da proposta" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^proposta-.+\.pdf$/);
});

test("cliente aceitou: a proposta vira serviço ativo e a empresa vira cliente", async () => {
  await pagina.getByRole("button", { name: "Cliente aceitou" }).click();
  await confirmarNoSistema(pagina, "Cliente aceitou", { titulo: "O cliente aceitou a proposta?" });
  await expect(aviso(pagina)).toContainText("Proposta aceita");
  await expect(pagina.getByRole("button", { name: "Cliente aceitou" })).toHaveCount(0);

  const s = await servicoNoBanco(AFE);
  expect(s.status).toBe("active");
  expect(s.accepted_at).not.toBeNull();
  expect((await clienteNoBanco(SANEANTE)).prospect).toBe(false);
});

test("proposta recusada sai das abertas e pode ser reaberta", async () => {
  await abrirServicos("Propostas");
  await pagina.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click(); // o formulário pergunta Contratado ou Proposta
  const modal = pagina.getByRole("dialog");
  await modal.getByRole("radio", { name: /^Proposta/ }).check();
  await expect(modal.getByRole("heading", { name: "Nova proposta" })).toBeVisible();
  await modal.getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: SANEANTE });
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Treinamento" });
  await modal.getByLabel("Nome do serviço").fill(TREINAMENTO);
  await modal.getByLabel("O que será entregue").fill("Treinamento de manuseio seguro para a equipe");
  await modal.getByRole("button", { name: "Criar proposta" }).click();
  await expect(modal).toHaveCount(0);
  await abrirServicos("Propostas");

  await acaoDoMenu(pagina, `${SANEANTE} · ${TREINAMENTO}`, "Cliente recusou");
  const recusa = pagina.getByRole("dialog", { name: "Marcar como recusada?" });
  await recusa.getByLabel("Motivo da recusa (opcional)").fill("Achou caro");
  await recusa.getByRole("button", { name: "Marcar como recusada" }).click();
  await expect(aviso(pagina)).toContainText("recusada");
  let s = await servicoNoBanco(TREINAMENTO);
  expect(s.status).toBe("declined");
  expect(s.declined_at).not.toBeNull();

  await acaoDoMenu(pagina, `${SANEANTE} · ${TREINAMENTO}`, "Reabrir proposta");
  await expect(aviso(pagina)).toContainText("Proposta reaberta");
  s = await servicoNoBanco(TREINAMENTO);
  expect(s.status).toBe("proposal");
});

test("proposta de RT não conta no limite e, no aceite, vira a RT pelo formulário da RT", async () => {
  await menu("Clientes").click();
  await filtro("Prospecção").click();
  await pagina.getByRole("button", { name: "Nova empresa em prospecção" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByRole("textbox", { name: "CNPJ" }).fill("11222333000181");
  await expect(pagina.locator(".cnpj-consulta")).not.toContainText("Buscando");
  await modal.getByLabel("Razão social").fill(CONDOMINIO);
  await modal.getByLabel("Nome fantasia (como você chama)").fill(CONDOMINIO);
  await modal.getByLabel("Segmento").fill("Piscina e condomínio");
  await modal.getByRole("button", { name: "Cadastrar empresa" }).click();
  await expect(modal).toHaveCount(0);

  await pagina.getByRole("article", { name: "Prospecção" }).getByRole("button", { name: "Propor RT" }).click();
  await expect(modal.getByText("Ela não conta no limite do CRQ")).toBeVisible();
  await expect(modal.getByLabel("Nome do serviço")).toHaveValue(RT);
  await modal.getByLabel("O que será entregue").fill("Responsabilidade técnica pela piscina e pelos produtos");
  await modal.getByLabel("Valor por mês (opcional)").fill("900,00");
  await modal.getByRole("button", { name: "Criar proposta" }).click();
  await expect(modal).toHaveCount(0);

  let s = await servicoNoBanco(RT);
  expect(s).toMatchObject({ status: "proposal", recurring: true, price_cents: 90000 });
  const db = await bancoComo(escritorio.email);
  const { count: antes } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true });
  expect(antes).toBe(0); // a proposta ainda não é RT

  await abrirServicos("Propostas");
  await acaoDoMenu(pagina, `${CONDOMINIO} · ${RT}`, "Abrir proposta");
  await pagina.getByRole("button", { name: "Cliente aceitou" }).click();
  // Proposta de RT não pede confirmação: vai direto para o formulário da RT
  await expect(modal.getByRole("heading", { name: "RT da proposta aceita" })).toBeVisible();
  await expect(modal.getByRole("textbox", { name: "CNPJ" })).toHaveValue("11.222.333/0001-81");
  await expect(modal.getByLabel("Honorário mensal (opcional)")).toHaveValue(/900/);
  await modal.getByRole("button", { name: "Cadastrar RT" }).click();
  await expect(modal).toHaveCount(0);
  await expect(aviso(pagina)).toContainText("Proposta aceita");

  s = await servicoNoBanco(RT); // o mesmo serviço, agora ativo (não nasceu outro)
  expect(s.status).toBe("active");
  expect(s.accepted_at).not.toBeNull();
  const { data: daRt } = await db.from("services").select("id").eq("client_id", s.client_id);
  expect(daRt).toHaveLength(1);
  const { count: depois } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true });
  expect(depois).toBe(1);
  expect((await clienteNoBanco(CONDOMINIO)).prospect).toBe(false);
});
