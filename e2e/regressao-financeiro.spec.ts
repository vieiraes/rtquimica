// Regressão do Financeiro pela tela, num escritório descartável (criarEscritorioE2E) com uma RT ativa criada pelo banco.
// Honorários: modal fecha sem gravar, valor obrigatório, lançamento ligado ao cliente e à RT (com IR retido), pagador
// sem cadastro (pessoa física) vencido que vira "Em atraso" (card, alerta nas outras abas e badge do menu), honorário já recebido,
// marcar como recebido e os 4 totais batendo com os lançamentos. Despesas: com comprovante (vai para o storage e abre
// por link assinado), dedutível × não dedutível e os totais. Carnê-leão do mês e resumo do IR (planilha CSV e guia em
// PDF baixam). Excluir pede confirmação: cancelar não apaga; confirmar apaga do banco e o comprovante do storage.
// A tela não tem edição de lançamento (só marcar como recebido e excluir), então isso não é testado aqui.
// Em todo teste: nenhum erro de JavaScript na página.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { acaoDoMenu, aviso, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let esc: EscritorioE2E;
let db: Awaited<ReturnType<typeof bancoComo>>;
let page: Page;
let rtId = "";
const erros: string[] = [];
const marca = Date.now().toString(36);
const ALFA = `E2E Cliente Alfa ${marca}`;
const CNPJ_ALFA = "11.222.333/0001-81";
const SITIO = `E2E Sítio Boa Água ${marca}`;
const ANUIDADE = `E2E Anuidade CRQ ${marca}`;
const COMBUSTIVEL = `E2E Combustível ${marca}`;

const iso = (d: Date) => d.toLocaleDateString("sv-SE");
const hoje = () => iso(new Date());
const emDias = (n: number) => iso(new Date(Date.now() + n * 86_400_000));
const dataBr = (s: string) => s.split("-").reverse().join("/");
/** "R$ 1.500,00" com o espaço que o toLocaleString usa (não separável) */
const reais = (texto: string) => new RegExp(`R\\$\\s${texto.replace(/\./g, "\\.")}`);

const PDF_MINIMO = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

const dialogo = (p: Page) => p.getByRole("dialog");
const card = (p: Page, rotulo: string) => p.locator(".stat-card").filter({ has: p.locator("span", { hasText: new RegExp(`^${rotulo}$`) }) });
const linha = (p: Page, texto: string) => p.locator(".fin-table > div").filter({ hasText: texto });
const aba = (p: Page, nome: string) => p.getByRole("tablist", { name: "Seções do financeiro" }).getByRole("tab", { name: nome });
const menuFinanceiro = (p: Page) => p.locator(".sidebar").getByRole("button", { name: /^Financeiro/ });
const lancamentos = async () => (await db.from("financial_entries").select("*").eq("tenant_id", esc.tenantId).order("created_at")).data ?? [];

async function novoHonorario(campos: { empresa?: string; pagador?: string; quemPaga?: "pj" | "pf"; documento?: string; descricao?: string; valor: string; vencimento: string; retido?: string; recebido?: boolean }) {
  await page.getByRole("button", { name: "Novo honorário" }).click();
  const d = dialogo(page);
  await expect(d.getByRole("heading", { name: "Novo honorário" })).toBeVisible();
  if (campos.empresa) await d.getByRole("combobox", { name: /^Cliente/ }).selectOption({ label: campos.empresa });
  if (campos.pagador) {
    await d.getByRole("combobox", { name: /^Cliente/ }).selectOption("outro");
    await d.getByLabel("Nome do pagador").fill(campos.pagador);
  }
  if (campos.quemPaga) await d.getByRole("combobox", { name: /^Quem paga/ }).selectOption(campos.quemPaga);
  if (campos.documento) await d.getByLabel(campos.quemPaga === "pf" ? "CPF" : "CNPJ", { exact: true }).fill(campos.documento);
  if (campos.descricao) await d.getByLabel("Descrição").fill(campos.descricao);
  await d.getByLabel("Valor (R$)").fill(campos.valor);
  await d.getByLabel("Vencimento").fill(campos.vencimento);
  if (campos.retido) await d.getByLabel("IR retido pela empresa (R$)").fill(campos.retido);
  if (campos.recebido) await d.getByLabel("Já recebi este valor").check();
  await d.getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(page)).toContainText("Honorário registrado.");
  await expect(dialogo(page)).toHaveCount(0);
}

test.beforeAll(async ({ browser }) => {
  esc = await criarEscritorioE2E("Financeiro");
  db = await bancoComo(esc.email);
  const { data, error } = await db.from("technical_responsibilities").insert({
    tenant_id: esc.tenantId,
    user_id: esc.userId,
    company_name: ALFA,
    company_cnpj: CNPJ_ALFA,
    document_type: "TRT",
    start_date: hoje(),
    end_date: emDias(200),
    status: "active",
    crq_region: "CRQ-IV",
  }).select("id").single();
  if (error) throw error;
  rtId = data.id;
  page = await novaPagina(browser);
  await page.setViewportSize({ width: 1440, height: 900 });
  page.on("pageerror", (e) => erros.push(e.message));
  await entrar(page, esc.email);
  await menuFinanceiro(page).click();
  await expect(page).toHaveURL(/\/financeiro$/);
  await expect(page.locator(".loading-strip")).toHaveCount(0);
});

test.afterEach(async () => {
  expect(erros, "nenhum erro de JavaScript na página").toEqual([]);
});

test.afterAll(async () => {
  // Rede de segurança: o escritório descartável sai inteiro (lançamentos e comprovantes no storage)
  try {
    await page?.context().close();
  } finally {
    await esc?.apagar();
  }
});

test("abre na aba Honorários, sem lançamentos e com os quatro totais zerados", async () => {
  await expect(aba(page, "Honorários")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Nenhum honorário lançado ainda.")).toBeVisible();
  for (const rotulo of ["Recebido no mês", "A receber", "Em atraso", "Recebido no ano"]) {
    await expect(card(page, rotulo).locator("strong")).toHaveText(reais("0,00"));
  }
  await expect(menuFinanceiro(page).locator(".nav-badge")).toHaveCount(0);
});

test("o modal de honorário fecha com Esc, Cancelar, Fechar e clique fora sem gravar", async () => {
  const fechamentos = [
    () => page.keyboard.press("Escape"),
    () => dialogo(page).getByRole("button", { name: "Cancelar" }).click(),
    () => dialogo(page).getByRole("button", { name: "Fechar" }).click(),
    () => page.mouse.click(8, 8),
  ];
  for (const fechar of fechamentos) {
    await page.getByRole("button", { name: "Novo honorário" }).click();
    // O cliente da RT vem escolhido, e o honorário já vem como referente à RT dele
    await expect(dialogo(page).getByRole("combobox", { name: /^Cliente/ }).locator("option:checked")).toHaveText(ALFA);
    await expect(dialogo(page).getByRole("combobox", { name: /^Referente a/ })).toHaveValue(`rt:${rtId}`);
    await dialogo(page).getByLabel("Valor (R$)").fill("999,00");
    await fechar();
    await expect(dialogo(page)).toHaveCount(0);
  }
  expect(await lancamentos()).toHaveLength(0);
});

test("valor vazio ou zero não salva o honorário", async () => {
  await page.getByRole("button", { name: "Novo honorário" }).click();
  const valor = dialogo(page).getByLabel("Valor (R$)");
  await dialogo(page).getByRole("button", { name: "Salvar" }).click();
  await expect(dialogo(page)).toBeVisible();
  expect(await valor.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
  await valor.fill("0,00");
  await dialogo(page).getByRole("button", { name: "Salvar" }).click();
  await expect(dialogo(page)).toBeVisible();
  expect(await lancamentos()).toHaveLength(0);
  await page.keyboard.press("Escape");
});

test("lança honorário ligado à RT, em aberto, com IR retido: aparece na lista, soma em A receber e grava no banco", async () => {
  const vencimento = emDias(10);
  await novoHonorario({ empresa: ALFA, descricao: `Honorários mensais ${marca}`, valor: "1.500,00", vencimento, retido: "22,50" });
  const l = linha(page, `Honorários mensais ${marca}`);
  await expect(l).toContainText(ALFA);
  await expect(l).toContainText(dataBr(vencimento));
  await expect(l.locator(".fin-valor")).toHaveText(reais("1.500,00"));
  await expect(l.locator(".status")).toHaveText("Em aberto");
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(card(page, "Em atraso").locator("strong")).toHaveText(reais("0,00"));

  const [salvo] = await lancamentos();
  // O lançamento da RT fica ligado ao serviço da RT (a RT é um dos serviços)
  const { data: rt } = await db.from("technical_responsibilities").select("client_id, service_id").eq("id", rtId).single();
  expect(rt!.service_id).toBeTruthy();
  expect(salvo).toMatchObject({
    kind: "receita", rt_id: rtId, client_id: rt!.client_id, service_id: rt!.service_id, payer_type: "pj", payer_name: ALFA, payer_document: CNPJ_ALFA,
    amount_cents: 150000, withheld_tax_cents: 2250, due_date: vencimento, paid_on: null, user_id: esc.userId,
  });
});

test("honorário vencido de pessoa física sem RT fica Em atraso: card, alerta nas outras abas e badge no menu", async () => {
  const vencimento = emDias(-15);
  await novoHonorario({ pagador: SITIO, quemPaga: "pf", documento: "123.456.789-09", valor: "800,00", vencimento });
  const l = linha(page, SITIO);
  await expect(l).toContainText("pessoa física");
  await expect(l.locator(".status")).toHaveText("Em atraso");
  await expect(card(page, "Em atraso").locator("strong")).toHaveText(reais("800,00"));
  await expect(card(page, "Em atraso").locator("small")).toHaveText("1 cobrança");
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(menuFinanceiro(page).locator(".nav-badge")).toHaveText("1");

  await aba(page, "Despesas").click();
  const alerta = page.locator(".fin-alerta");
  await expect(alerta).toContainText("1 honorário em atraso");
  await expect(alerta).toContainText(reais("800,00"));
  await alerta.click();
  await expect(aba(page, "Honorários")).toHaveAttribute("aria-selected", "true");

  const sitio = (await lancamentos()).find((x) => x.payer_name === SITIO);
  expect(sitio).toMatchObject({ rt_id: null, payer_type: "pf", payer_document: "123.456.789-09", amount_cents: 80000, withheld_tax_cents: 0, paid_on: null, description: "Serviço avulso", client_id: null });
});

test("honorário já recebido entra como Recebido no mês e no ano, com a data do recebimento", async () => {
  await novoHonorario({ empresa: ALFA, descricao: `Honorários pagos ${marca}`, valor: "2.000,00", vencimento: hoje(), retido: "30,00", recebido: true });
  const l = linha(page, `Honorários pagos ${marca}`);
  await expect(l.locator(".status")).toHaveText("Recebido");
  await expect(l).toContainText(`recebido em ${dataBr(hoje())}`);
  await expect(card(page, "Recebido no mês").locator("strong")).toHaveText(reais("2.000,00"));
  await expect(card(page, "Recebido no ano").locator("strong")).toHaveText(reais("2.000,00"));
  // O menu ⋮ de quem já recebeu não oferece "Marcar como recebido"
  await page.getByRole("button", { name: `Mais detalhes: ${ALFA} ${dataBr(hoje())}`, exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Marcar como recebido" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("marcar como recebido tira do atraso, soma no recebido, apaga o badge e grava a data no banco", async () => {
  await acaoDoMenu(page, `${SITIO} ${dataBr(emDias(-15))}`, "Marcar como recebido");
  await expect(aviso(page)).toContainText("Marcado como recebido.");
  const l = linha(page, SITIO);
  await expect(l.locator(".status")).toHaveText("Recebido");
  await expect(l).toContainText(`recebido em ${dataBr(hoje())}`);
  await expect(card(page, "Em atraso").locator("strong")).toHaveText(reais("0,00"));
  await expect(card(page, "Recebido no mês").locator("strong")).toHaveText(reais("2.800,00"));
  await expect(card(page, "Recebido no ano").locator("strong")).toHaveText(reais("2.800,00"));
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(menuFinanceiro(page).locator(".nav-badge")).toHaveCount(0);
  expect((await lancamentos()).find((x) => x.payer_name === SITIO)?.paid_on).toBe(hoje());
});

test("despesa dedutível com comprovante: grava no banco, o arquivo vai para o storage e abre por link assinado", async () => {
  await aba(page, "Despesas").click();
  await expect(page.getByText("Nenhuma despesa lançada ainda.")).toBeVisible();
  await page.getByRole("button", { name: "Nova despesa" }).click();
  const d = dialogo(page);
  await expect(d.getByRole("combobox", { name: /^Categoria/ })).toHaveValue("anuidade_crq");
  await expect(d.getByLabel("Dedutível no livro-caixa")).toBeChecked();
  await d.getByLabel("Descrição").fill(ANUIDADE);
  await d.getByLabel("Valor (R$)").fill("450,00");
  await d.getByLabel("Comprovante").setInputFiles({ name: "boleto-crq.pdf", mimeType: "application/pdf", buffer: PDF_MINIMO });
  await expect(d.getByRole("button", { name: "Ler valores da foto" })).toHaveCount(0); // PDF não tem leitura por foto
  await d.getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(page)).toContainText("Despesa registrada.");
  await expect(dialogo(page)).toHaveCount(0);

  const l = linha(page, ANUIDADE);
  await expect(l).toContainText("Anuidade do CRQ");
  await expect(l.locator(".status")).toHaveText("Dedutível");
  await expect(l.locator(".fin-valor")).toHaveText(reais("450,00"));
  await expect(card(page, "Despesas no mês").locator("strong")).toHaveText(reais("450,00"));
  await expect(card(page, "Dedutíveis no ano").locator("strong")).toHaveText(reais("450,00"));

  const despesa = (await lancamentos()).find((x) => x.description === ANUIDADE)!;
  expect(despesa).toMatchObject({ kind: "despesa", category: "anuidade_crq", deductible: true, amount_cents: 45000, paid_on: hoje(), rt_id: null });
  expect(despesa.receipt_path.startsWith(`${esc.userId}/`)).toBe(true);
  const { data: arquivos } = await db.storage.from("financeiro").list(esc.userId);
  expect((arquivos ?? []).map((o) => `${esc.userId}/${o.name}`)).toContain(despesa.receipt_path);

  // A aba nova vai para o link assinado; o Chromium sem tela baixa o PDF em vez de mostrar, então confere o pedido e baixa o link
  const pedido = page.context().waitForEvent("request", (r) => /\/storage\/v1\/object\/sign\/financeiro\/.*[?&]token=/.test(r.url()));
  const abriu = page.waitForEvent("popup");
  await l.getByRole("button", { name: "ver comprovante" }).click();
  const link = (await pedido).url();
  const resposta = await page.request.get(link);
  expect(resposta.status(), `${link} -> ${await resposta.text()}`).toBe(200);
  expect((await resposta.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await (await abriu).close();
});

test("despesa de deslocamento já vem como não dedutível e não soma no livro-caixa", async () => {
  await page.getByRole("button", { name: "Nova despesa" }).click();
  const d = dialogo(page);
  await d.getByRole("combobox", { name: /^Categoria/ }).selectOption({ label: "Deslocamento e combustível" });
  await expect(d.getByLabel("Dedutível no livro-caixa")).not.toBeChecked();
  await d.getByLabel("Descrição").fill(COMBUSTIVEL);
  await d.getByLabel("Valor (R$)").fill("120,00");
  await d.getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(page)).toContainText("Despesa registrada.");

  const l = linha(page, COMBUSTIVEL);
  await expect(l.locator(".status")).toHaveText("Não dedutível");
  await expect(l).toContainText("sem comprovante");
  await expect(card(page, "Despesas no mês").locator("strong")).toHaveText(reais("570,00"));
  await expect(card(page, "Dedutíveis no ano").locator("strong")).toHaveText(reais("450,00"));
  expect((await lancamentos()).find((x) => x.description === COMBUSTIVEL)).toMatchObject({ category: "deslocamento", deductible: false, receipt_path: null });
});

test("o carnê-leão do mês soma só o recebido de pessoa física e desconta o livro-caixa", async () => {
  await aba(page, "Carnê-leão").click();
  await expect(page.getByText('Informe em "Perfil e configurações"', { exact: false })).toBeVisible(); // regime ainda não informado
  await expect(page.getByLabel("Mês")).toHaveValue(hoje().slice(0, 7));
  const calc = page.locator(".fin-calc");
  await expect(calc.locator("div", { hasText: "Recebido de pessoas físicas" }).locator("dd")).toHaveText(reais("800,00"));
  // R$ 800 de PF: entra o desconto simplificado (maior que o livro-caixa de R$ 450) e a base fica na faixa isenta
  await expect(calc.locator("div", { hasText: "Desconto simplificado" }).locator("dt")).toContainText(reais("450,00"));
  await expect(calc.locator("div", { hasText: "Base de cálculo" }).locator("dd")).toHaveText(reais("192,80"));
  await expect(calc.locator("div.total dd")).toHaveText(reais("0,00"));
  await expect(page.locator(".fin-darf")).toContainText("Sem imposto a pagar neste mês.");
});

test("o resumo do IR lista a empresa com o IR retido e o livro-caixa; planilha e guia em PDF baixam", async () => {
  await aba(page, "Imposto de renda").click();
  const ano = hoje().slice(0, 4);
  const empresas = page.locator("article.panel", { has: page.getByRole("heading", { name: "Rendimentos de empresas" }) });
  const fonte = empresas.locator(".fin-table > div").filter({ hasText: ALFA });
  await expect(fonte).toHaveCount(1);
  await expect(fonte).toContainText(CNPJ_ALFA);
  await expect(fonte.locator(".fin-valor")).toHaveText(reais("2.000,00")); // só o recebido; o de R$ 1.500 está em aberto
  await expect(fonte).toContainText(reais("30,00"));
  const livro = page.locator("article.panel", { has: page.getByRole("heading", { name: "Livro-caixa" }) });
  await expect(livro.locator(".fin-table > div")).toHaveCount(1);
  await expect(livro.locator(".fin-table > div")).toContainText("Anuidade do CRQ");
  await expect(livro.locator(".fin-valor")).toHaveText(reais("450,00"));

  const baixouCsv = page.waitForEvent("download");
  await page.getByRole("button", { name: "Planilha" }).click();
  const csv = await baixouCsv;
  expect(csv.suggestedFilename()).toBe(`rtquimico-resumo-ir-${ano}.csv`);
  const texto = readFileSync(await csv.path(), "utf8");
  expect(texto).toContain(`"Rendimentos de pessoa jurídica";"${ALFA}";"${CNPJ_ALFA}";"2000.00";"30.00"`);
  expect(texto).toContain(`"Livro-caixa (dedutível)";"Anuidade do CRQ";"";"450.00";""`);

  const baixouPdf = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar guia do IR (PDF)" }).click();
  const pdf = await baixouPdf;
  expect(pdf.suggestedFilename()).toMatch(/\.pdf$/);
  expect(readFileSync(await pdf.path()).subarray(0, 5).toString()).toBe("%PDF-");
  await expect(page.getByText("Não consegui gerar o guia em PDF.")).toHaveCount(0);
});

test("os lançamentos e os totais continuam iguais depois de recarregar", async () => {
  await page.reload();
  await expect(page.locator(".loading-strip")).toHaveCount(0);
  await expect(page.locator(".fin-table > div")).toHaveCount(3);
  await expect(card(page, "Recebido no mês").locator("strong")).toHaveText(reais("2.800,00"));
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(card(page, "Em atraso").locator("strong")).toHaveText(reais("0,00"));
  await aba(page, "Despesas").click();
  await expect(page.locator(".fin-table > div")).toHaveCount(2);
});

test("excluir pede confirmação: cancelar mantém; confirmar apaga do banco e o comprovante do storage", async () => {
  // Cancelar a confirmação não apaga
  page.removeAllListeners("dialog");
  page.once("dialog", (d) => void d.dismiss());
  await acaoDoMenu(page, ANUIDADE, "Excluir");
  await expect(linha(page, ANUIDADE)).toHaveCount(1);
  expect((await lancamentos()).some((x) => x.description === ANUIDADE)).toBe(true);
  page.on("dialog", (d) => void d.accept());

  const caminho = (await lancamentos()).find((x) => x.description === ANUIDADE)!.receipt_path as string;
  await acaoDoMenu(page, ANUIDADE, "Excluir");
  await expect(aviso(page)).toContainText("Lançamento excluído.");
  await expect(linha(page, ANUIDADE)).toHaveCount(0);
  await expect(card(page, "Despesas no mês").locator("strong")).toHaveText(reais("120,00"));
  await expect(card(page, "Dedutíveis no ano").locator("strong")).toHaveText(reais("0,00"));
  expect((await lancamentos()).some((x) => x.description === ANUIDADE)).toBe(false);
  const { data: arquivos } = await db.storage.from("financeiro").list(esc.userId);
  expect((arquivos ?? []).map((o) => `${esc.userId}/${o.name}`)).not.toContain(caminho);

  // Excluir o honorário em aberto zera o A receber
  await aba(page, "Honorários").click();
  await acaoDoMenu(page, `${ALFA} ${dataBr(emDias(10))}`, "Excluir");
  await expect(aviso(page)).toContainText("Lançamento excluído.");
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("0,00"));
  await expect(page.locator(".fin-table > div")).toHaveCount(2);
  expect(await lancamentos()).toHaveLength(3);
});
