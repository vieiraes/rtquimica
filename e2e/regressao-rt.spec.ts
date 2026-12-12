// Regressão do fluxo da responsabilidade técnica (RT), que é um serviço como os outros: Dashboard de escritório novo
// (sem nada exclusivo da RT), cadastro pelo "Novo serviço" → RT (campos obrigatórios, CNPJ inválido, datas), a RT na
// lista única de Serviços, no "O que fazer agora" do Dashboard e na busca geral, comunicação ao CRQ pela ficha e pelo
// menu ⋮ (início e encerramento) e desfazer, encerrar a RT, conformidade salva na ficha da RT e, no fim, a regra do
// CRQ (6 empresas) mostrada no cadastro e na ficha e a 7ª empresa recusada pela tela.
// Tudo acontece num escritório descartável (criarEscritorioE2E), apagado no afterAll mesmo se algo falhar.
// A consulta de CNPJ (BrasilAPI e CNPJ.ws) é simulada aqui: o teste não depende de internet.
// Editar RT, desfazer encerramento e o status que segue a comunicação estão em rt-edicao.spec.ts.
import { expect, test, type Page, type Route } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { aviso, confirmarNoSistema, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

const marca = Date.now().toString(36);
const empresaA = `E2E RT Alfa ${marca}`;
const empresaB = `E2E RT Beta ${marca}`;
const CNPJ_A = "11.222.333/0001-81";
/** CNPJ válido que a consulta (simulada) diz não existir: o nome é digitado à mão */
const CNPJ_SEM_CADASTRO = "11.444.777/0001-61";
/** A regra do CRQ conta empresas distintas: cada RT de preenchimento ganha um CNPJ só dela (o banco não confere os dígitos). */
const cnpjDaVaga = (i: number) => `9${String(Date.now()).slice(-9)}${String(i).padStart(4, "0")}`;

const hojeIso = () => new Date().toLocaleDateString("sv-SE");
const diasDepois = (dias: number) => new Date(Date.now() + dias * 86_400_000).toLocaleDateString("sv-SE");

let esc: EscritorioE2E;
let page: Page;
let db: SupabaseClient;
const errosJs: string[] = [];

/** BrasilAPI e CNPJ.ws simuladas: só o CNPJ_A existe */
async function simularConsultaCnpj(route: Route) {
  const cors = { "access-control-allow-origin": "*" };
  const url = route.request().url();
  if (url.includes("brasilapi.com.br") && url.endsWith("11222333000181")) {
    await route.fulfill({
      status: 200, headers: cors, contentType: "application/json",
      body: JSON.stringify({
        cnpj: "11222333000181", razao_social: "E2E RT QUIMICA ALFA LTDA", nome_fantasia: empresaA,
        descricao_situacao_cadastral: "ATIVA", cnae_fiscal: 2013401, cnae_fiscal_descricao: "Fabricação de adubos e fertilizantes",
        municipio: "CAMPINAS", uf: "SP",
      }),
    });
    return;
  }
  await route.fulfill({ status: 404, headers: cors, contentType: "application/json", body: "{}" });
}

/** A linha da RT na lista de Serviços: o cliente (a empresa) aparece embaixo do título */
const linhaRt = (nome: string) => page.locator(".pq-linha", { hasText: nome });
const dialogo = () => page.getByRole("dialog");
const cartao = (rotulo: string) => page.locator(".resumo-celula", { hasText: rotulo });
const fazerAgora = (texto: string) => page.locator(".dash-fazer .dash-link", { hasText: texto });
const painelCrq = () => page.getByRole("article", { name: "Comunicação ao CRQ" });
const conformidade = () => page.getByRole("region", { name: "Conformidade" });

async function abrirServicos() {
  await page.goto("/servicos");
  await expect(page.getByRole("heading", { level: 1, name: "Serviços" })).toBeVisible();
}

/** Filtro da lista (Ativos, Concluídos...): a RT encerrada sai de "Ativos" */
async function filtrar(nome: string) {
  await page.locator(".filter-tabs").getByRole("button", { name: new RegExp(`^${nome}`) }).click();
}

/** Ação do menu ⋮ da linha da RT. O primeiro clique às vezes só tira o foco do que estava aberto. */
async function acaoDaRt(nome: string, acao: string) {
  const item = page.getByRole("menuitem", { name: acao, exact: true });
  await expect(async () => {
    if (!(await item.isVisible())) await linhaRt(nome).getByRole("button", { name: /^Mais detalhes: / }).click();
    await item.click({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
}

async function abrirFichaRt(nome: string) {
  await abrirServicos();
  await linhaRt(nome).locator("button.pq-nome").click();
  await expect(page).toHaveURL(/\/servicos\?id=/);
  await expect(painelCrq()).toBeVisible();
}

/** Nova RT pelo caminho de qualquer serviço: "Novo serviço" → tipo Responsabilidade técnica → formulário da RT */
async function abrirNovaRt() {
  await page.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  const d = dialogo();
  await expect(d.getByRole("heading", { name: "Novo serviço" })).toBeVisible();
  await d.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Responsabilidade técnica (RT)" });
  await expect(d.getByRole("combobox", { name: "Cliente" })).toHaveValue("");
  await expect(d.getByRole("combobox", { name: "Cliente" }).locator("option").first()).toHaveText("Empresa nova (cadastrar pelo CNPJ)");
  await d.getByRole("button", { name: "Continuar no formulário da RT" }).click();
  await expect(d.getByRole("heading", { name: "Nova RT" })).toBeVisible();
}

/** Preenche o formulário com um CNPJ sem cadastro na Receita (nome à mão) */
async function preencherRtManual(nome: string, inicio = hojeIso(), vigencia = diasDepois(365), cnpj = CNPJ_SEM_CADASTRO) {
  const d = dialogo();
  await d.getByLabel("CNPJ").fill(cnpj);
  await expect(d.getByText("Não achei esse CNPJ na Receita. Confira os números.")).toBeVisible();
  await d.getByLabel("Nome da empresa").fill(nome);
  await d.getByLabel("Data de início").fill(inicio);
  await d.getByLabel("Data de vigência").fill(vigencia);
}

async function rtsComNome(nome: string) {
  const { data, error } = await db.from("technical_responsibilities").select("*").eq("company_name", nome);
  expect(error).toBeNull();
  return data ?? [];
}

test.beforeAll(async ({ browser }) => {
  esc = await criarEscritorioE2E("RT");
  page = await novaPagina(browser);
  page.on("pageerror", (erro) => errosJs.push(erro.message));
  await page.context().route(/brasilapi\.com\.br|publica\.cnpj\.ws/, simularConsultaCnpj);
  await entrar(page, esc.email);
  db = await bancoComo(esc.email);
});

test.afterAll(async () => {
  // Rede de segurança: o escritório descartável sai do banco mesmo se algum teste parou no meio
  try {
    await page?.context().close();
  } finally {
    await esc?.apagar();
  }
});

test("Dashboard do escritório novo é por serviços: nada exclusivo da RT e nada pendente", async () => {
  await expect(page).toHaveURL(/\/painel$/);
  await expect(cartao("Clientes ativos").locator("strong")).toHaveText("0");
  await expect(cartao("Serviços ativos").locator("strong")).toHaveText("0");
  await expect(cartao("Recorrente por mês").locator("strong")).toHaveText(/R\$\s0,00/);
  await expect(cartao("Não recorrentes ativos").locator("strong")).toHaveText(/R\$\s0,00/);
  await expect(page.getByText("Nada pendente: nenhum serviço travado, prazo nesta semana ou comunicação ao CRQ.")).toBeVisible();
  // A RT não tem destaque: sem cartão de empresas com RT, sem contador no menu
  await expect(page.locator(".resumo-celula", { hasText: /RT/ })).toHaveCount(0);
  await expect(page.locator(".nav-uso")).toHaveCount(0);
});

test("Serviços é uma lista só, sem aba da RT; Nova RT sem CNPJ e sem nome não envia e Cancelar fecha sem gravar", async () => {
  await abrirServicos();
  await expect(page.getByRole("heading", { name: "Nenhum serviço aqui" })).toBeVisible();
  // Só as duas visões da lista (Lista | Quadro): nenhuma aba é da RT
  await expect(page.getByRole("tab")).toHaveText(["Lista", "Quadro"]);
  await abrirNovaRt();
  const d = dialogo();
  // A regra do CRQ aparece no cadastro da RT
  await expect(d.locator(".nova-rt-crq")).toHaveText("Regra do CRQ: você é RT de 0 de 6 empresas ao mesmo tempo.");
  // Datas já vêm preenchidas: hoje e daqui a um ano
  await expect(d.getByLabel("Data de início")).toHaveValue(hojeIso());
  await expect(d.getByLabel("Regional")).toHaveValue("CRQ-IV");

  await d.getByRole("button", { name: "Cadastrar RT" }).click();
  await expect(d).toBeVisible();
  expect(await d.getByLabel("CNPJ").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);

  await d.getByLabel("CNPJ").fill(CNPJ_SEM_CADASTRO);
  await d.getByRole("button", { name: "Cadastrar RT" }).click();
  await expect(d).toBeVisible();
  expect(await d.getByLabel("Nome da empresa").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);

  await d.getByRole("button", { name: "Cancelar" }).click();
  await expect(d).toBeHidden();
  const { count } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true });
  expect(count).toBe(0);
});

test("CNPJ com dígito verificador errado avisa que não é válido; o X fecha o modal", async () => {
  await abrirNovaRt();
  const d = dialogo();
  await d.getByLabel("CNPJ").fill("11222333000180");
  await expect(d.getByLabel("CNPJ")).toHaveValue("11.222.333/0001-80");
  await expect(d.getByText("Esse CNPJ não é válido. Confira os números.")).toBeVisible();
  await d.locator("header").getByRole("button", { name: "Fechar" }).click();
  await expect(d).toBeHidden();
});

test("vigência anterior à data de início é recusada no cadastro", async () => {
  // Regressão: o campo de vigência tem min = início (o navegador barra) e o banco tem o check end_date >= start_date.
  const nome = `E2E RT Datas ${marca}`;
  try {
    await abrirNovaRt();
    await preencherRtManual(nome, hojeIso(), diasDepois(-30));
    await dialogo().getByRole("button", { name: "Cadastrar RT" }).click();
    await page.waitForTimeout(1_500);
    expect(await rtsComNome(nome)).toHaveLength(0);
    await expect(dialogo()).toBeVisible();
  } finally {
    await db.from("technical_responsibilities").delete().eq("company_name", nome);
    if (await dialogo().isVisible()) await dialogo().getByRole("button", { name: "Cancelar" }).click();
    await page.reload();
  }
});

test("data de início apagada não chega ao banco e não mostra erro técnico", async () => {
  // Regressão: as datas são obrigatórias no formulário; antes o insert mandava start_date "" e o erro do Postgres
  // aparecia cru no aviso.
  const nome = `E2E RT Sem Data ${marca}`;
  try {
    await abrirNovaRt();
    await preencherRtManual(nome);
    await dialogo().getByLabel("Data de início").fill("");
    await dialogo().getByRole("button", { name: "Cadastrar RT" }).click();
    await expect(dialogo()).toBeVisible();
    expect(await dialogo().getByLabel("Data de início").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    await expect(aviso(page)).toBeHidden();
  } finally {
    await db.from("technical_responsibilities").delete().eq("company_name", nome);
    if (await dialogo().isVisible()) await dialogo().getByRole("button", { name: "Cancelar" }).click();
  }
});

test("cadastra a RT pelo CNPJ: a empresa vem da Receita e a RT entra pendente na lista de Serviços e no banco com o alerta do CRQ", async () => {
  await abrirServicos();
  await abrirNovaRt();
  const d = dialogo();
  await d.getByLabel("CNPJ").fill("11222333000181");
  await expect(d.getByLabel("CNPJ")).toHaveValue(CNPJ_A);
  await expect(d.getByText("E2E RT QUIMICA ALFA LTDA")).toBeVisible();
  await expect(d.locator(".cnpj-consulta")).toContainText("CAMPINAS/SP");
  await expect(d.getByLabel("Nome da empresa")).toHaveValue(empresaA);
  await d.getByLabel("Tipo de documento").selectOption("TRT");
  await d.getByLabel("Número do documento (opcional)").fill("TRT-E2E-001");
  await d.getByLabel("Regional").selectOption("CRQ-II");
  await d.getByLabel("Data de vigência").fill(diasDepois(20));
  await d.getByLabel("Observações").fill("RT criada pelo teste de regressão.");
  await d.getByRole("button", { name: "Cadastrar RT" }).click();

  await expect(aviso(page)).toContainText("RT cadastrada. Alerta de comunicação ao CRQ criado.");
  await expect(d).toBeHidden();
  // Na lista, a RT é uma linha de serviço como as outras: título, documento, chip do CRQ e Status Ativo (o "pendente" é o chip)
  const linha = linhaRt(empresaA);
  await expect(linha).toContainText("Responsabilidade técnica (TRT-E2E-001)");
  await expect(linha).toContainText("TRT TRT-E2E-001");
  await expect(linha).toContainText("CRQ: comunicar início");
  await expect(linha.locator(".status")).toHaveText("Ativo");

  const [rt] = await rtsComNome(empresaA);
  expect(rt).toMatchObject({
    status: "pending", user_id: esc.userId, tenant_id: esc.tenantId, company_cnpj: CNPJ_A, document_type: "TRT",
    document_number: "TRT-E2E-001", crq_region: "CRQ-II", start_date: hojeIso(), end_date: diasDepois(20),
    company_legal_name: "E2E RT QUIMICA ALFA LTDA", company_city: "CAMPINAS", company_state: "SP",
    notes: "RT criada pelo teste de regressão.", crq_start_communicated_at: null,
  });
  // A RT ganhou o serviço dela (recorrente), ligado ao cliente criado pelo CNPJ
  expect(rt.service_id).not.toBeNull();
  const { data: servico } = await db.from("services").select("recurring, status, client_id").eq("id", rt.service_id).single();
  expect(servico).toEqual({ recurring: true, status: "active", client_id: rt.client_id });
  const { data: alertas } = await db.from("alerts").select("type, is_read").eq("rt_id", rt.id);
  expect(alertas).toEqual([{ type: "comunicacao_pendente", is_read: false }]);

  // Persiste depois de recarregar
  await page.reload();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar início");
});

test("o Dashboard conta a RT como serviço e põe a comunicação ao CRQ e a vigência no \"O que fazer agora\"", async () => {
  await page.goto("/painel");
  await expect(cartao("Clientes ativos").locator("strong")).toHaveText("1");
  await expect(cartao("Serviços ativos").locator("strong")).toHaveText("1");
  await expect(cartao("Serviços ativos")).toContainText("0 não recorrentes");
  await expect(page.locator(".dash-tipos")).toContainText("Responsabilidade técnica");

  const titulo = `Responsabilidade técnica: ${empresaA}`;
  await expect(fazerAgora("Comunicar o início ao CRQ")).toContainText(titulo);
  await expect(fazerAgora("Comunicar o início ao CRQ").locator(".dash-link-quando")).toHaveText("até 24 h");
  await expect(fazerAgora("fim da vigência").locator(".dash-link-detalhe")).toHaveText("TRT TRT-E2E-001 · fim da vigência");
  await expect(fazerAgora("fim da vigência").locator(".dash-link-quando")).toHaveText(/em (19|20) dias/);
  await expect(page.locator(".resumo-celula", { hasText: /RT/ })).toHaveCount(0);

  // O item abre a ficha do serviço da RT
  await fazerAgora("Comunicar o início ao CRQ").click();
  await expect(page).toHaveURL(/\/servicos\?id=/);
  await expect(painelCrq()).toContainText("Pendente: comunique em até 24 h após o cadastro");
});

test("a busca geral acha a RT no grupo Serviços pelo nome e pelo CNPJ e abre a ficha dela", async () => {
  const busca = page.getByRole("combobox", { name: "Buscar em tudo" });
  await busca.fill(`alfa ${marca}`);
  // A empresa aparece também como cliente: aqui vale a opção da RT
  const opcao = page.getByRole("option", { name: new RegExp(empresaA) }).filter({ hasText: "TRT TRT-E2E-001" });
  await expect(opcao).toContainText("Responsabilidade técnica · TRT TRT-E2E-001 · Ativo");
  await opcao.click();
  await expect(page).toHaveURL(/\/servicos\?id=/);
  await expect(page.locator(".pq-ficha-topo")).toContainText(empresaA);
  await expect(painelCrq()).toBeVisible();
  // Por CNPJ só com dígitos também acha
  await busca.fill("11222333");
  await expect(page.getByRole("option", { name: new RegExp(empresaA) }).filter({ hasText: "TRT TRT-E2E-001" })).toBeVisible();
  await busca.press("Escape");
});

test("a ficha da RT mostra o documento e a regra do CRQ; comunicar o início por ela fecha o alerta e registra no diário", async () => {
  await abrirFichaRt(empresaA);
  const resumo = page.locator(".pq-rt-resumo");
  await expect(resumo).toContainText("TRT TRT-E2E-001");
  await expect(resumo).toContainText("CRQ-II");
  await expect(resumo).toContainText("Você é RT de 1 de 6 empresas que o CRQ permite");

  await painelCrq().getByRole("button", { name: "Comunicar início" }).click();
  const d = dialogo();
  await expect(d.getByRole("heading", { name: "Comunicação ao CRQ" })).toBeVisible();
  await expect(d.getByLabel("O que comunicar")).toHaveValue("inicio");
  await expect(d.getByLabel("Data do encerramento")).toBeHidden();
  await expect(d.getByLabel("Texto (revise e ajuste se precisar)")).toHaveValue(new RegExp(CNPJ_A.replace(/[./]/g, "\\$&")));
  await d.getByLabel("Número do protocolo (opcional)").fill("2026/E2E-INI");
  await d.getByRole("button", { name: "Marcar como comunicada" }).click();

  await expect(aviso(page)).toContainText("Comunicação registrada");
  await expect(d).toBeHidden();
  await expect(painelCrq()).toContainText("protocolo 2026/E2E-INI");
  await expect(painelCrq().getByRole("button", { name: "Comunicar início" })).toHaveCount(0);

  const [rt] = await rtsComNome(empresaA);
  expect(rt.crq_start_communicated_at).not.toBeNull();
  expect(rt.crq_start_protocol).toBe("2026/E2E-INI");
  const { data: alertas } = await db.from("alerts").select("is_read").eq("rt_id", rt.id);
  expect(alertas?.every((a) => a.is_read)).toBe(true);
  const { data: diario } = await db.from("technical_actions").select("description").eq("rt_id", rt.id);
  expect(diario?.map((x) => x.description)).toEqual([expect.stringContaining("Comunicação de início da responsabilidade técnica (TRT TRT-E2E-001) enviada ao CRQ-II, protocolo 2026/E2E-INI")]);
  // O registro aparece no histórico da ficha
  await expect(page.locator(".pq-historico")).toContainText("protocolo 2026/E2E-INI");

  await abrirServicos();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicado");
  await page.goto("/painel");
  await expect(fazerAgora("Comunicar o início ao CRQ")).toHaveCount(0);
});

test("desfazer a comunicação do início pelo menu ⋮ da lista devolve a RT para pendente e reabre o alerta", async () => {
  await abrirServicos();
  await acaoDaRt(empresaA, "Desfazer comunicação do início");
  await confirmarNoSistema(page, "Desfazer comunicação");
  await expect(aviso(page)).toContainText("Comunicação desfeita e anotada no diário: a RT volta a ficar pendente de comunicação ao CRQ.");
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar início");

  const [rt] = await rtsComNome(empresaA);
  expect(rt.crq_start_communicated_at).toBeNull();
  expect(rt.crq_start_protocol).toBeNull();
  const { data: alertas } = await db.from("alerts").select("is_read").eq("rt_id", rt.id);
  expect(alertas).toEqual([{ is_read: false }]);
  // RTQ-21: o diário não fica dizendo "enviada": o desfazer entra como correção do registro da comunicação
  const { data: diario } = await db.from("technical_actions").select("id, corrects_id, description").eq("rt_id", rt.id).order("created_at");
  expect(diario).toHaveLength(2);
  expect(diario![0].description).toContain("enviada ao CRQ-II, protocolo 2026/E2E-INI");
  expect(diario![1].corrects_id).toBe(diario![0].id);
  expect(diario![1].description).toMatch(/^Comunicação de início da responsabilidade técnica \(TRT TRT-E2E-001\) ao CRQ-II desfeita \(registrada em .+, protocolo 2026\/E2E-INI\)\. A RT volta a ficar pendente de comunicar o início ao CRQ\.$/);

  // Sem comunicação feita, o menu não oferece desfazer
  const comunicar = page.getByRole("menuitem", { name: "Comunicação ao CRQ" });
  await expect(async () => {
    if (!(await comunicar.isVisible())) await linhaRt(empresaA).getByRole("button", { name: /^Mais detalhes: / }).click();
    await expect(comunicar).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
  await expect(page.getByRole("menuitem", { name: "Desfazer comunicação do início" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar início");
});

test("encerrar a RT pelo menu ⋮ cancela a RT, cria o alerta e já abre a comunicação de encerramento", async () => {
  await acaoDaRt(empresaA, "Encerrar RT");
  await confirmarNoSistema(page, "Encerrar RT");
  const d = dialogo();
  await expect(d.getByRole("heading", { name: "Comunicação ao CRQ" })).toBeVisible();
  await expect(d.getByLabel("O que comunicar")).toHaveValue("encerramento");
  await expect(d.getByLabel("Data do encerramento")).toHaveValue(hojeIso());
  await expect(aviso(page)).toContainText("RT encerrada. Comunique o CRQ.");
  await d.locator("footer").getByRole("button", { name: "Fechar" }).click();
  await expect(d).toBeHidden();

  // Encerrada, ela sai dos ativos e fica em "Concluídos"
  await expect(linhaRt(empresaA)).toHaveCount(0);
  await filtrar("Concluídos");
  const linha = linhaRt(empresaA);
  await expect(linha).toContainText("Encerrado");
  await expect(linha).toContainText("CRQ: comunicar encerramento");
  const [rt] = await rtsComNome(empresaA);
  expect(rt.status).toBe("canceled");
  const { data: alertas } = await db.from("alerts").select("is_read").eq("rt_id", rt.id).eq("type", "comunicacao_pendente");
  expect(alertas?.filter((a) => !a.is_read).length).toBeGreaterThanOrEqual(1);

  // Encerrada: o menu não oferece encerrar de novo nem desfazer o início
  const comunicar = page.getByRole("menuitem", { name: "Comunicação ao CRQ" });
  await expect(async () => {
    if (!(await comunicar.isVisible())) await linha.getByRole("button", { name: /^Mais detalhes: / }).click();
    await expect(comunicar).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
  await expect(page.getByRole("menuitem", { name: "Encerrar RT" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.goto("/painel");
  await expect(cartao("Serviços ativos").locator("strong")).toHaveText("0");
  await expect(fazerAgora("Comunicar o encerramento ao CRQ")).toContainText(`Responsabilidade técnica: ${empresaA}`);
});

test("comunicar o encerramento pela ficha e desfazer pelo menu ⋮ da lista; a RT encerrada não tem conformidade", async () => {
  await abrirServicos();
  await filtrar("Concluídos");
  await linhaRt(empresaA).locator("button.pq-nome").click();
  await expect(painelCrq()).toContainText("Pendente: a RT foi encerrada, comunique a baixa");
  await expect(conformidade()).toHaveCount(0);
  await painelCrq().getByRole("button", { name: "Comunicar encerramento" }).click();
  const d = dialogo();
  await expect(d.getByLabel("O que comunicar")).toHaveValue("encerramento");
  await d.getByLabel("Número do protocolo (opcional)").fill("2026/E2E-FIM");
  await d.getByRole("button", { name: "Marcar como comunicada" }).click();
  await expect(aviso(page)).toContainText("Comunicação registrada");
  await expect(d).toBeHidden();
  await expect(painelCrq()).toContainText("protocolo 2026/E2E-FIM");
  let [rt] = await rtsComNome(empresaA);
  expect(rt.crq_end_communicated_at).not.toBeNull();
  expect(rt.crq_end_protocol).toBe("2026/E2E-FIM");

  await abrirServicos();
  await filtrar("Concluídos");
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicado");
  await acaoDaRt(empresaA, "Desfazer comunicação do encerramento");
  await confirmarNoSistema(page, "Desfazer comunicação");
  await expect(aviso(page)).toContainText("Comunicação desfeita");
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar encerramento");
  [rt] = await rtsComNome(empresaA);
  expect(rt.crq_end_communicated_at).toBeNull();
  expect(rt.crq_end_protocol).toBeNull();
  const { data: correcao } = await db.from("technical_actions").select("corrects_id, description").eq("rt_id", rt.id).like("description", "Comunicação de encerramento%desfeita%");
  expect(correcao).toHaveLength(1);
  expect(correcao![0].corrects_id).not.toBeNull();
  expect(correcao![0].description).toContain("protocolo 2026/E2E-FIM");
  await page.reload();
  await filtrar("Concluídos");
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar encerramento");
});

test("Conformidade na ficha da RT: marcar e desmarcar itens, acrescentar item próprio e salvar; o % persiste", async () => {
  const { error } = await db.from("technical_responsibilities").insert({
    tenant_id: esc.tenantId, user_id: esc.userId, company_name: empresaB, company_cnpj: CNPJ_SEM_CADASTRO,
    document_type: "ART", document_number: "ART-E2E-002", start_date: hojeIso(), end_date: diasDepois(200), status: "pending", crq_region: "CRQ-IV",
  });
  expect(error).toBeNull();

  await abrirFichaRt(empresaB);
  const c = conformidade();
  // Na ficha não há escolha de empresa: a revisão é desta RT
  await expect(c).toContainText(`Revisão das exigências da ${empresaB}`);
  await expect(c.getByRole("combobox", { name: "Empresa" })).toHaveCount(0);
  await expect(c.getByText("Esta empresa ainda não tem revisão salva.")).toBeVisible();
  await expect(c.getByText("0 de 6 em dia")).toBeVisible();

  const item = (nome: string) => c.locator(".checklist-list label", { hasText: nome });
  await item("Documento de RT (TRT, ART ou CRT) vigente e assinado").click();
  await item("Comunicação ao CRQ protocolada").click();
  await item("FISPQs dos produtos disponíveis para a equipe").click();
  await expect(c.getByText("3 de 6 em dia")).toBeVisible();
  await expect(c.locator(".score-ring")).toContainText("50%");
  await expect(item("Comunicação ao CRQ protocolada")).toHaveClass(/done/);

  await item("Comunicação ao CRQ protocolada").click();
  await expect(item("Comunicação ao CRQ protocolada")).not.toHaveClass(/done/);
  await expect(c.getByText("2 de 6 em dia")).toBeVisible();
  await expect(c.locator(".score-ring")).toContainText("33%");

  await c.getByRole("textbox", { name: "Novo item" }).fill("Licença da CETESB E2E");
  await c.getByRole("button", { name: "Acrescentar" }).click();
  await expect(item("Licença da CETESB E2E")).toContainText("item seu");
  await expect(c.getByText("2 de 7 em dia")).toBeVisible();
  await c.getByRole("button", { name: "Salvar revisão" }).click();
  await expect(aviso(page)).toContainText(`Revisão da ${empresaB} salva: 29% conforme.`);

  const [rtB] = await rtsComNome(empresaB);
  const { data: checklist } = await db.from("checklists").select("progress, status, items").eq("rt_id", rtB.id).single();
  expect(checklist).toMatchObject({ progress: 29, status: "pendente" });
  expect(checklist?.items).toHaveLength(7);
  expect(checklist?.items).toContainEqual({ name: "Licença da CETESB E2E", done: false, proprio: true });

  await page.reload();
  await expect(c.getByText("2 de 7 em dia")).toBeVisible();
  await expect(c.locator(".score-ring")).toContainText("29%");
  await expect(c.getByText(`Última revisão salva em ${new Date().toLocaleDateString("pt-BR")}.`)).toBeVisible();
  await expect(item("Documento de RT (TRT, ART ou CRT) vigente e assinado")).toHaveClass(/done/);
  await expect(item("Comunicação ao CRQ protocolada")).not.toHaveClass(/done/);
});

test("Conformidade com tudo marcado salva 100% como conforme", async () => {
  const c = conformidade();
  // Espera a revisão salva carregar antes de marcar o que falta
  await expect(c.getByText("2 de 7 em dia")).toBeVisible();
  const pendentes = c.locator(".checklist-list label:not(.done)");
  for (let i = 0; i < 10 && (await pendentes.count()) > 0; i++) await pendentes.first().click();
  await expect(c.getByText("7 de 7 em dia")).toBeVisible();
  await expect(c.getByRole("heading", { name: "Tudo em dia" })).toBeVisible();
  await c.getByRole("button", { name: "Salvar revisão" }).click();
  await expect(aviso(page)).toContainText(`Revisão da ${empresaB} salva: 100% conforme.`);
  const [rtB] = await rtsComNome(empresaB);
  const { data } = await db.from("checklists").select("progress, status").eq("rt_id", rtB.id).single();
  expect(data).toEqual({ progress: 100, status: "conforme" });
});

test("com 6 empresas com RT, o cadastro e a ficha da RT mostram o limite do CRQ; o Dashboard não", async () => {
  // Completa as vagas: as RTs ativas ou pendentes que sobraram dos testes anteriores também contam no limite
  // O CRQ conta empresas distintas (RTs da mesma empresa ocupam uma vaga só)
  const { data: emVigor } = await db.from("technical_responsibilities").select("client_id")
    .eq("user_id", esc.userId).in("status", ["active", "pending"]);
  const ativas = Array.from({ length: Math.max(0, 6 - new Set((emVigor ?? []).map((r) => r.client_id)).size) }, (_, i) => ({
    tenant_id: esc.tenantId, user_id: esc.userId, company_name: `E2E RT Ativa ${i + 1} ${marca}`, company_cnpj: cnpjDaVaga(i),
    document_type: "TRT", start_date: hojeIso(), end_date: diasDepois(300), status: "active", crq_region: "CRQ-IV",
  }));
  const { error } = await db.from("technical_responsibilities").insert(ativas);
  expect(error).toBeNull();

  await abrirFichaRt(empresaB);
  await expect(page.locator(".pq-rt-resumo")).toContainText("Você é RT de 6 de 6 empresas que o CRQ permite");

  await page.goto("/painel");
  await expect(cartao("Serviços ativos").locator("strong")).toHaveText("6");
  await expect(page.locator(".resumo-celula", { hasText: /RT|CRQ/ })).toHaveCount(0);
  await expect(page.locator(".nav-uso")).toHaveCount(0);
});

test("com 6 empresas com RT, a 7ª RT cadastrada pela tela é recusada com mensagem amigável", async () => {
  // Regressão: a tela cadastra a RT como "pending" e a regra do CRQ conta as empresas com RT ativa ou pendente
  // (gatilho rt_crq_limit); antes só as ativas contavam e a 7ª entrava sem aviso.
  const setima = `E2E RT Sétima ${marca}`;
  try {
    await abrirServicos();
    await abrirNovaRt();
    await expect(dialogo().locator(".nova-rt-crq")).toHaveText("Regra do CRQ: você é RT de 6 de 6 empresas ao mesmo tempo.");
    // CNPJ válido de outra empresa: com o mesmo CNPJ de uma RT em vigor, o CRQ contaria a mesma empresa e deixaria passar
    await preencherRtManual(setima, hojeIso(), diasDepois(365), "98.765.432/0001-98");
    await dialogo().getByRole("button", { name: "Cadastrar RT" }).click();
    await expect(aviso(page)).toContainText("O CRQ permite ser responsável técnico de até 6 empresas");
    await expect(aviso(page)).not.toContainText("RT cadastrada");
    await expect(dialogo()).toBeVisible();
    expect(await rtsComNome(setima)).toHaveLength(0);
  } finally {
    await db.from("technical_responsibilities").delete().eq("company_name", setima);
    if (await dialogo().isVisible()) await dialogo().getByRole("button", { name: "Cancelar" }).click();
  }
});

test("nenhum erro de JavaScript na página durante todo o fluxo", async () => {
  expect(errosJs).toEqual([]);
});
