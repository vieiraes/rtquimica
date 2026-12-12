// Cadastro do titular (KYC, RTQ-75): CPF ou CNPJ, endereço e responsável legal em Minha conta. Tudo opcional por
// enquanto (decisão do Bruno em 12/12/2026). Só o titular vê e grava; a Plataforma lê na ficha do escritório.
// As consultas de CEP e CNPJ são respondidas pelo próprio teste (page.route), sem chamar a internet.
import { expect, test, type Page } from "@playwright/test";
import { CARLA, SUPERADMIN, abaDaGestao, aviso, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let esc: EscritorioE2E;
test.beforeAll(async () => { esc = await criarEscritorioE2E("Cadastro titular"); });
test.afterAll(async () => { await esc?.apagar(); });

const painel = (page: Page) => page.locator("form.cadastro-titular");

async function respostasFalsas(page: Page) {
  await page.route("https://brasilapi.com.br/api/cep/v2/**", (r) => r.fulfill({ json: { cep: "01310100", street: "Avenida Paulista", neighborhood: "Bela Vista", city: "São Paulo", state: "SP" } }));
  await page.route("https://brasilapi.com.br/api/cnpj/v1/**", (r) => r.fulfill({ json: {
    cnpj: "11222333000181", razao_social: "LABORATORIO TESTE LTDA", nome_fantasia: "LAB TESTE", descricao_situacao_cadastral: "ATIVA",
    cnae_fiscal: 7120100, cnae_fiscal_descricao: "Testes e análises técnicas", municipio: "CAMPINAS", uf: "SP",
    cep: "13010000", descricao_tipo_de_logradouro: "RUA", logradouro: "BARAO DE JAGUARA", numero: "900", complemento: "SALA 2", bairro: "CENTRO",
  } }));
}

async function linhaNoBanco() {
  const db = await bancoComo(esc.email);
  const { data, error } = await db.from("tenant_kyc").select("*").eq("tenant_id", esc.tenantId).maybeSingle();
  if (error) throw error;
  return data;
}

test("nada é obrigatório, CPF errado não salva e pessoa física grava com o CEP preenchendo o endereço", async ({ browser }) => {
  const page = await novaPagina(browser);
  await respostasFalsas(page);
  await entrar(page, esc.email);
  await page.goto("/configuracoes");
  await expect(painel(page)).toContainText("Nenhum campo é obrigatório agora");

  // Vazio salva (nada obrigatório)
  await painel(page).getByRole("button", { name: "Salvar dados de cadastro" }).click();
  await expect(aviso(page)).toContainText("Dados de cadastro salvos.");

  await painel(page).getByLabel("Tipo de cadastro").selectOption("pf");
  await painel(page).getByLabel("CPF", { exact: true }).fill("52998224726");
  await painel(page).getByRole("button", { name: "Salvar dados de cadastro" }).click();
  await expect(painel(page).getByRole("alert")).toHaveText("CPF inválido. Confira os números.");
  expect((await linhaNoBanco())?.document ?? null).toBeNull();

  await painel(page).getByLabel("CPF", { exact: true }).fill("52998224725");
  await expect(painel(page).getByLabel("CPF", { exact: true })).toHaveValue("529.982.247-25");
  await painel(page).getByLabel("Nome completo (como no CPF)").fill("Químico Teste da Silva");
  await painel(page).getByLabel("CEP").fill("01310100");
  await expect(painel(page).getByLabel("Rua (logradouro)")).toHaveValue("Avenida Paulista");
  await expect(painel(page).getByLabel("Bairro")).toHaveValue("Bela Vista");
  await expect(painel(page).getByLabel("Cidade")).toHaveValue("São Paulo");
  await expect(painel(page).getByLabel("Estado (UF)")).toHaveValue("SP");
  await painel(page).getByLabel("Número").fill("1000");
  await painel(page).getByLabel("Complemento").fill("sala 5");
  await painel(page).getByRole("button", { name: "Salvar dados de cadastro" }).click();
  await expect(aviso(page)).toContainText("Dados de cadastro salvos.");

  expect(await linhaNoBanco()).toMatchObject({
    person_kind: "pf", document: "52998224725", legal_name: "Químico Teste da Silva", postal_code: "01310100",
    street: "Avenida Paulista", number: "1000", complement: "sala 5", district: "Bela Vista", city: "São Paulo", state: "SP", updated_by: esc.userId,
  });

  await page.reload();
  await expect(painel(page).getByLabel("CPF", { exact: true })).toHaveValue("529.982.247-25");
  await expect(painel(page)).not.toContainText("Nenhum campo é obrigatório agora");
  await page.close();
});

test("empresa: o CNPJ preenche razão social e endereço, e o responsável legal é gravado", async ({ browser }) => {
  const page = await novaPagina(browser);
  await respostasFalsas(page);
  await entrar(page, esc.email);
  await page.goto("/configuracoes");
  await painel(page).getByLabel("Tipo de cadastro").selectOption("pj");
  // A busca do CNPJ só preenche o que está vazio: limpa o que ficou do cadastro de pessoa física
  await painel(page).getByLabel("Razão social").fill("");
  await painel(page).getByLabel("Rua (logradouro)").fill("");
  await painel(page).getByLabel("Número").fill("");
  await painel(page).getByLabel("Complemento").fill("");
  await painel(page).getByLabel("Bairro").fill("");
  await painel(page).getByLabel("CEP").fill("");
  await painel(page).getByLabel("Cidade").fill("");
  await painel(page).getByLabel("Estado (UF)").fill("");
  await painel(page).getByLabel("CNPJ", { exact: true }).fill("11222333000181");
  await expect(painel(page)).toContainText("Achei: LABORATORIO TESTE LTDA");
  await expect(painel(page).getByLabel("Razão social")).toHaveValue("LABORATORIO TESTE LTDA");
  await expect(painel(page).getByLabel("Nome fantasia")).toHaveValue("LAB TESTE");
  await expect(painel(page).getByLabel("CEP")).toHaveValue("13010-000");
  await expect(painel(page).getByLabel("Rua (logradouro)")).toHaveValue("RUA BARAO DE JAGUARA");
  await expect(painel(page).getByLabel("Cidade")).toHaveValue("CAMPINAS");
  await painel(page).getByLabel("Responsável legal", { exact: true }).fill("Químico Teste da Silva");
  await painel(page).getByLabel("CPF do responsável legal").fill("52998224725");
  await painel(page).getByRole("button", { name: "Salvar dados de cadastro" }).click();
  await expect(aviso(page)).toContainText("Dados de cadastro salvos.");

  expect(await linhaNoBanco()).toMatchObject({
    person_kind: "pj", document: "11222333000181", legal_name: "LABORATORIO TESTE LTDA", trade_name: "LAB TESTE",
    legal_rep_name: "Químico Teste da Silva", legal_rep_cpf: "52998224725", postal_code: "13010000", number: "900", complement: "SALA 2", city: "CAMPINAS",
  });
  await page.close();
});

test("membro da equipe não vê o painel nem lê os dados; a Plataforma mostra na ficha do escritório", async ({ browser }) => {
  const membro = await novaPagina(browser);
  await entrar(membro, CARLA);
  await membro.goto("/configuracoes");
  await expect(membro.getByRole("heading", { name: "Dados profissionais" })).toBeVisible();
  await expect(painel(membro)).toHaveCount(0);
  const db = await bancoComo(CARLA);
  const { data } = await db.from("tenant_kyc").select("tenant_id");
  expect(data).toEqual([]);
  await membro.close();

  const gestao = await novaPagina(browser);
  await entrar(gestao, SUPERADMIN);
  await gestao.goto("/plataforma");
  await abaDaGestao(gestao, "Clientes");
  await gestao.getByPlaceholder("Buscar por escritório, titular ou e-mail").fill(esc.escritorio);
  await gestao.getByRole("button", { name: new RegExp(esc.escritorio) }).first().click();
  const ficha = gestao.locator("section.modal");
  await expect(ficha.getByRole("heading", { name: "Cadastro do titular" })).toBeVisible();
  await expect(ficha.locator(".ficha-cadastro")).toContainText("CNPJ11.222.333/0001-81");
  await expect(ficha.locator(".ficha-cadastro")).toContainText("LABORATORIO TESTE LTDA (LAB TESTE)");
  await expect(ficha.locator(".ficha-cadastro")).toContainText("Químico Teste da Silva · CPF 529.982.247-25");
  await expect(ficha.locator(".ficha-cadastro")).toContainText("CEP 13010-000");
  await gestao.close();
});
