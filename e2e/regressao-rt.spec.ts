// Regressão do fluxo do químico com as responsabilidades técnicas (RT), pela tela: Dashboard de escritório novo,
// cadastro da RT (campos obrigatórios, CNPJ inválido, datas), a RT na lista, no Dashboard e na busca geral,
// comunicação ao CRQ pelo menu ⋮ (início e encerramento) e desfazer, encerrar a RT, checklist de Conformidade
// salvo e refletido na RT e no Dashboard e, no fim, o limite de 6 RTs em vigor do plano tentado pela tela.
// Tudo acontece num escritório descartável (criarEscritorioE2E), apagado no afterAll mesmo se algo falhar.
// A consulta de CNPJ (BrasilAPI e CNPJ.ws) é simulada aqui: o teste não depende de internet.
// Editar RT, desfazer encerramento e o status que segue a comunicação estão em rt-edicao.spec.ts.
import { expect, test, type Page, type Route } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { acaoDoMenu, aviso, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

const marca = Date.now().toString(36);
const empresaA = `E2E RT Alfa ${marca}`;
const empresaB = `E2E RT Beta ${marca}`;
const CNPJ_A = "11.222.333/0001-81";
/** CNPJ válido que a consulta (simulada) diz não existir: o nome é digitado à mão */
const CNPJ_SEM_CADASTRO = "11.444.777/0001-61";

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

const linhaRt = (nome: string) => page.locator(".rt-row", { hasText: nome });
const dialogo = () => page.getByRole("dialog");
const cartao = (rotulo: string) => page.locator(".stat-card", { hasText: rotulo });

async function abrirResponsabilidades() {
  await page.goto("/responsabilidades");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function abrirNovaRt() {
  await page.locator(".page-heading").getByRole("button", { name: "Nova RT" }).click();
  await expect(dialogo().getByRole("heading", { name: "Nova RT" })).toBeVisible();
}

/** Preenche o formulário com um CNPJ sem cadastro na Receita (nome à mão) */
async function preencherRtManual(nome: string, inicio = hojeIso(), vigencia = diasDepois(365)) {
  const d = dialogo();
  await d.getByLabel("CNPJ").fill(CNPJ_SEM_CADASTRO);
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

test("Dashboard do escritório novo mostra 0 de 6 RTs, carteira vazia e nada a comunicar ao CRQ", async () => {
  await expect(page).toHaveURL(/\/painel$/);
  await expect(cartao("RTs ativas").locator("strong")).toHaveText("0 de 6");
  await expect(cartao("RTs ativas")).toContainText("Você ainda pode assumir 6 empresas");
  await expect(cartao("Conformidade média").locator("strong")).toHaveText("—");
  await expect(page.locator(".donut")).toContainText("0RTs na carteira");
  await expect(page.getByText("Nenhuma RT em andamento.")).toBeVisible();
  await expect(page.getByText("Todas as RTs estão comunicadas ao CRQ.")).toBeVisible();
  await expect(page.locator(".nav-uso")).toHaveText("0/6");
});

test("Nova RT sem CNPJ e sem nome não envia; Cancelar fecha o modal sem gravar nada", async () => {
  await abrirResponsabilidades();
  await expect(page.getByRole("heading", { name: "Nenhuma RT encontrada" })).toBeVisible();
  await abrirNovaRt();
  const d = dialogo();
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

test("cadastra a RT pelo CNPJ: a empresa vem da Receita, a RT entra pendente na lista e no banco com o alerta do CRQ", async () => {
  await abrirResponsabilidades();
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
  const linha = linhaRt(empresaA);
  await expect(linha).toContainText(CNPJ_A);
  await expect(linha).toContainText("TRT-E2E-001");
  await expect(linha).toContainText("Pendente");
  await expect(linha).toContainText("CRQ: comunicar início");
  await expect(linha).toContainText("Sem revisão");

  const [rt] = await rtsComNome(empresaA);
  expect(rt).toMatchObject({
    status: "pending", user_id: esc.userId, tenant_id: esc.tenantId, company_cnpj: CNPJ_A, document_type: "TRT",
    document_number: "TRT-E2E-001", crq_region: "CRQ-II", start_date: hojeIso(), end_date: diasDepois(20),
    company_legal_name: "E2E RT QUIMICA ALFA LTDA", company_city: "CAMPINAS", company_state: "SP",
    notes: "RT criada pelo teste de regressão.", crq_start_communicated_at: null,
  });
  const { data: alertas } = await db.from("alerts").select("type, is_read").eq("rt_id", rt.id);
  expect(alertas).toEqual([{ type: "comunicacao_pendente", is_read: false }]);

  // Persiste depois de recarregar
  await page.reload();
  await expect(linhaRt(empresaA)).toContainText("Pendente");
});

test("o Dashboard mostra a RT nova nos vencimentos, na carteira e na comunicação pendente ao CRQ", async () => {
  await page.goto("/painel");
  await expect(page.locator(".renewal-item", { hasText: empresaA })).toContainText(/TRT • faltam (19|20) dias/);
  await expect(page.locator(".donut")).toContainText("1RT na carteira");
  await expect(page.locator(".legend > div", { hasText: "Pendentes" })).toContainText("1");
  await expect(cartao("Vencem em 30 dias").locator("strong")).toHaveText("1");
  await expect(page.locator(".attention-list")).toContainText(`${empresaA}Comunicar início`);
  // A RT pendente (falta comunicar ao CRQ) já conta no limite do químico
  await expect(cartao("RTs ativas").locator("strong")).toHaveText("1 de 6");
});

test("a busca geral do topo acha a RT pelo nome e abre a lista já filtrada", async () => {
  const busca = page.getByRole("combobox", { name: "Buscar em tudo" });
  await busca.fill(`alfa ${marca}`);
  const opcao = page.getByRole("option", { name: new RegExp(empresaA) });
  await expect(opcao).toContainText("TRT TRT-E2E-001 · Pendente");
  await opcao.click();
  await expect(page).toHaveURL(/\/responsabilidades\?q=/);
  await expect(page.getByPlaceholder("Buscar por empresa...")).toHaveValue(empresaA);
  await expect(page.locator(".rt-row")).toHaveCount(1);
  // Por CNPJ só com dígitos também acha
  await busca.fill("11222333");
  await expect(page.getByRole("option", { name: new RegExp(empresaA) })).toBeVisible();
  await busca.press("Escape");
});

test("comunicar o início ao CRQ pelo menu ⋮ fecha o alerta, registra no diário e muda o chip da RT", async () => {
  await abrirResponsabilidades();
  await acaoDoMenu(page, empresaA, "Comunicação ao CRQ");
  const d = dialogo();
  await expect(d.getByRole("heading", { name: "Comunicação ao CRQ" })).toBeVisible();
  await expect(d.getByLabel("O que comunicar")).toHaveValue("inicio");
  await expect(d.getByLabel("Data do encerramento")).toBeHidden();
  await expect(d.getByLabel("Texto (revise e ajuste se precisar)")).toHaveValue(new RegExp(CNPJ_A.replace(/[./]/g, "\\$&")));
  await d.getByLabel("Número do protocolo (opcional)").fill("2026/E2E-INI");
  await d.getByRole("button", { name: "Marcar como comunicada" }).click();

  await expect(aviso(page)).toContainText("Comunicação registrada");
  await expect(d).toBeHidden();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicado");

  const [rt] = await rtsComNome(empresaA);
  expect(rt.crq_start_communicated_at).not.toBeNull();
  expect(rt.crq_start_protocol).toBe("2026/E2E-INI");
  const { data: alertas } = await db.from("alerts").select("is_read").eq("rt_id", rt.id);
  expect(alertas?.every((a) => a.is_read)).toBe(true);
  const { data: diario } = await db.from("technical_actions").select("description").eq("rt_id", rt.id);
  expect(diario?.map((x) => x.description)).toEqual([expect.stringContaining("Comunicação de início da responsabilidade técnica (TRT TRT-E2E-001) enviada ao CRQ-II, protocolo 2026/E2E-INI")]);

  await page.reload();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicado");
  await page.goto("/painel");
  await expect(page.getByText("Todas as RTs estão comunicadas ao CRQ.")).toBeVisible();
});

test("desfazer a comunicação do início pelo menu ⋮ devolve a RT para pendente e reabre o alerta", async () => {
  await abrirResponsabilidades();
  await acaoDoMenu(page, empresaA, "Desfazer comunicação do início");
  await expect(aviso(page)).toContainText("Comunicação desfeita: a RT voltou para a coluna de pendentes.");
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar início");

  const [rt] = await rtsComNome(empresaA);
  expect(rt.crq_start_communicated_at).toBeNull();
  expect(rt.crq_start_protocol).toBeNull();
  const { data: alertas } = await db.from("alerts").select("is_read").eq("rt_id", rt.id);
  expect(alertas).toEqual([{ is_read: false }]);

  // Sem comunicação feita, o menu não oferece desfazer
  await page.getByRole("button", { name: `Mais detalhes: ${empresaA}`, exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Desfazer comunicação do início" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar início");
});

test("encerrar a RT pelo menu ⋮ cancela a RT, cria o alerta e já abre a comunicação de encerramento", async () => {
  await acaoDoMenu(page, empresaA, "Encerrar RT");
  const d = dialogo();
  await expect(d.getByRole("heading", { name: "Comunicação ao CRQ" })).toBeVisible();
  await expect(d.getByLabel("O que comunicar")).toHaveValue("encerramento");
  await expect(d.getByLabel("Data do encerramento")).toHaveValue(hojeIso());
  await expect(aviso(page)).toContainText("RT encerrada. Comunique o CRQ.");
  await d.locator("footer").getByRole("button", { name: "Fechar" }).click();
  await expect(d).toBeHidden();

  const linha = linhaRt(empresaA);
  await expect(linha).toContainText("Cancelada");
  await expect(linha).toContainText("CRQ: comunicar encerramento");
  const [rt] = await rtsComNome(empresaA);
  expect(rt.status).toBe("canceled");
  const { data: alertas } = await db.from("alerts").select("is_read").eq("rt_id", rt.id).eq("type", "comunicacao_pendente");
  expect(alertas?.filter((a) => !a.is_read).length).toBeGreaterThanOrEqual(1);

  // Encerrada: o menu não oferece encerrar de novo nem desfazer o início
  await page.getByRole("button", { name: `Mais detalhes: ${empresaA}`, exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Encerrar RT" })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Comunicação ao CRQ" })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/painel");
  await expect(page.getByText("Nenhuma RT em andamento.")).toBeVisible();
  await expect(page.locator(".attention-list")).toContainText(`${empresaA}Comunicar encerramento`);
});

test("comunicar o encerramento pelo menu ⋮ e desfazer em seguida", async () => {
  await abrirResponsabilidades();
  await acaoDoMenu(page, empresaA, "Comunicação ao CRQ");
  const d = dialogo();
  await expect(d.getByLabel("O que comunicar")).toHaveValue("encerramento");
  await d.getByLabel("Número do protocolo (opcional)").fill("2026/E2E-FIM");
  await d.getByRole("button", { name: "Marcar como comunicada" }).click();
  await expect(aviso(page)).toContainText("Comunicação registrada");
  await expect(d).toBeHidden();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicado");
  let [rt] = await rtsComNome(empresaA);
  expect(rt.crq_end_communicated_at).not.toBeNull();
  expect(rt.crq_end_protocol).toBe("2026/E2E-FIM");

  await acaoDoMenu(page, empresaA, "Desfazer comunicação do encerramento");
  await expect(aviso(page)).toContainText("Comunicação desfeita");
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar encerramento");
  [rt] = await rtsComNome(empresaA);
  expect(rt.crq_end_communicated_at).toBeNull();
  expect(rt.crq_end_protocol).toBeNull();
  await page.reload();
  await expect(linhaRt(empresaA)).toContainText("CRQ: comunicar encerramento");
});

test("Conformidade: marcar e desmarcar itens, acrescentar item próprio e salvar; o % persiste e vai para a RT e o Dashboard", async () => {
  const { error } = await db.from("technical_responsibilities").insert({
    tenant_id: esc.tenantId, user_id: esc.userId, company_name: empresaB, company_cnpj: CNPJ_SEM_CADASTRO,
    document_type: "ART", document_number: "ART-E2E-002", start_date: hojeIso(), end_date: diasDepois(200), status: "pending", crq_region: "CRQ-IV",
  });
  expect(error).toBeNull();

  await page.goto("/conformidade");
  const empresa = page.getByRole("combobox", { name: "Empresa" });
  // A RT encerrada não entra na revisão
  await expect(empresa).toContainText(empresaB);
  await expect(empresa.locator("option", { hasText: empresaA })).toHaveCount(0);
  await expect(page.getByText("Esta empresa ainda não tem revisão salva.")).toBeVisible();
  await expect(page.getByText("0 de 6 em dia")).toBeVisible();

  const item = (nome: string) => page.locator(".checklist-list label", { hasText: nome });
  await item("Documento de RT (TRT, ART ou CRT) vigente e assinado").click();
  await item("Comunicação ao CRQ protocolada").click();
  await item("FISPQs dos produtos disponíveis para a equipe").click();
  await expect(page.getByText("3 de 6 em dia")).toBeVisible();
  await expect(page.locator(".score-ring")).toContainText("50%");
  await expect(item("Comunicação ao CRQ protocolada")).toHaveClass(/done/);

  await item("Comunicação ao CRQ protocolada").click();
  await expect(item("Comunicação ao CRQ protocolada")).not.toHaveClass(/done/);
  await expect(page.getByText("2 de 6 em dia")).toBeVisible();
  await expect(page.locator(".score-ring")).toContainText("33%");

  await page.getByRole("textbox", { name: "Novo item" }).fill("Licença da CETESB E2E");
  await page.getByRole("button", { name: "Acrescentar" }).click();
  await expect(item("Licença da CETESB E2E")).toContainText("item seu");
  await expect(page.getByText("2 de 7 em dia")).toBeVisible();
  await page.getByRole("button", { name: "Salvar revisão" }).click();
  await expect(aviso(page)).toContainText(`Revisão da ${empresaB} salva: 29% conforme.`);

  const [rtB] = await rtsComNome(empresaB);
  const { data: checklist } = await db.from("checklists").select("progress, status, items").eq("rt_id", rtB.id).single();
  expect(checklist).toMatchObject({ progress: 29, status: "pendente" });
  expect(checklist?.items).toHaveLength(7);
  expect(checklist?.items).toContainEqual({ name: "Licença da CETESB E2E", done: false, proprio: true });

  await page.reload();
  await expect(page.getByText("2 de 7 em dia")).toBeVisible();
  await expect(page.locator(".score-ring")).toContainText("29%");
  await expect(page.getByText(`Última revisão salva em ${new Date().toLocaleDateString("pt-BR")}.`)).toBeVisible();
  await expect(item("Documento de RT (TRT, ART ou CRT) vigente e assinado")).toHaveClass(/done/);
  await expect(item("Comunicação ao CRQ protocolada")).not.toHaveClass(/done/);

  await abrirResponsabilidades();
  await expect(linhaRt(empresaB).locator(".compliance-cell")).toContainText("29%");
  await page.goto("/painel");
  await expect(cartao("Conformidade média").locator("strong")).toHaveText("29%");
  await expect(cartao("Conformidade média")).toContainText("Todas as RTs revisadas");
});

test("Conformidade com tudo marcado salva 100% como conforme", async () => {
  await page.goto("/conformidade");
  // Espera a revisão salva carregar antes de marcar o que falta
  await expect(page.getByText("2 de 7 em dia")).toBeVisible();
  const pendentes = page.locator(".checklist-list label:not(.done)");
  for (let i = 0; i < 10 && (await pendentes.count()) > 0; i++) await pendentes.first().click();
  await expect(page.getByText("7 de 7 em dia")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tudo em dia" })).toBeVisible();
  await page.getByRole("button", { name: "Salvar revisão" }).click();
  await expect(aviso(page)).toContainText(`Revisão da ${empresaB} salva: 100% conforme.`);
  const [rtB] = await rtsComNome(empresaB);
  const { data } = await db.from("checklists").select("progress, status").eq("rt_id", rtB.id).single();
  expect(data).toEqual({ progress: 100, status: "conforme" });
});

test("com 6 RTs ativas o Dashboard e o menu avisam que o limite do plano foi atingido", async () => {
  // Completa as vagas: as RTs ativas ou pendentes que sobraram dos testes anteriores também contam no limite
  const { count: emVigor } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true })
    .eq("user_id", esc.userId).in("status", ["active", "pending"]);
  const ativas = Array.from({ length: 6 - (emVigor ?? 0) }, (_, i) => ({
    tenant_id: esc.tenantId, user_id: esc.userId, company_name: `E2E RT Ativa ${i + 1} ${marca}`, company_cnpj: CNPJ_SEM_CADASTRO,
    document_type: "TRT", start_date: hojeIso(), end_date: diasDepois(300), status: "active", crq_region: "CRQ-IV",
  }));
  const { error } = await db.from("technical_responsibilities").insert(ativas);
  expect(error).toBeNull();

  await page.goto("/painel");
  await expect(cartao("RTs ativas").locator("strong")).toHaveText("6 de 6");
  await expect(cartao("RTs ativas")).toContainText("Limite do plano atingido");
  await expect(page.locator(".legend > div", { hasText: "Vagas livres" })).toContainText("0");
  await expect(page.locator(".nav-uso")).toHaveText("6/6");
});

test("com 6 RTs ativas, a 7ª RT cadastrada pela tela é recusada com mensagem amigável", async () => {
  // Regressão: a tela cadastra a RT como "pending" e o limite do plano conta pendentes e ativas (gatilho
  // enforce_active_rt_limit, migration 20261208090000); antes só as ativas contavam e a 7ª entrava sem aviso.
  const setima = `E2E RT Sétima ${marca}`;
  try {
    await abrirResponsabilidades();
    await abrirNovaRt();
    await preencherRtManual(setima);
    await dialogo().getByRole("button", { name: "Cadastrar RT" }).click();
    await expect(aviso(page)).toContainText(/limite de 6/i);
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
