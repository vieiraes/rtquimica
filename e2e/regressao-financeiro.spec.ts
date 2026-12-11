// Regressão do Financeiro pela tela, num escritório descartável (criarEscritorioE2E) com uma RT ativa criada pelo banco.
// Honorários (extrato por dia, período = mês): modal fecha sem gravar, valor obrigatório, lançamento ligado ao cliente e à
// RT (com IR retido), pagador sem cadastro (pessoa física) vencido que vira "Em atraso" (célula do resumo, chip nas outras
// abas e badge do menu), honorário já recebido, marcar como recebido (modal com a data), seleção em lote, editar lançamento
// e as 4 células do resumo batendo com os lançamentos. Despesas: com comprovante (vai para o storage e abre por link
// assinado), dedutível × não dedutível, trocar e tirar o comprovante na edição e o resumo. Honorário recebido em mês
// anterior: Editar avisa o carnê-leão daquele mês e o menu ⋮ desfaz o recebimento (RTQ-25). Carnê-leão do mês e resumo
// do IR (planilha CSV e guia em PDF baixam).
// Excluir pede confirmação (modal do sistema): voltar não apaga; confirmar apaga do banco e o comprovante do storage.
// Em todo teste: nenhum erro de JavaScript na página.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { acaoDoMenu, aviso, confirmarNoSistema, entrar, novaPagina } from "./ajuda";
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
/** Célula da faixa de resumo (.resumo-celula) pelo rótulo exato */
const card = (p: Page, rotulo: string) => p.locator(".resumo-celula").filter({ has: p.locator(".resumo-rotulo", { hasText: new RegExp(`^${rotulo}$`) }) });
/** Linha do extrato (.ext-linha) pelo texto (cliente, descrição ou categoria) */
const linha = (p: Page, texto: string) => p.locator(".ext-linha").filter({ hasText: texto });
/** O botão da linha do título da página (o do estado vazio repete o nome) */
const botaoDaPagina = (p: Page, nome: string) => p.locator("#acoes-da-pagina").getByRole("button", { name: nome });
/** Chip de filtro da lista de honorários (Todos, A receber, Em atraso, Recebidos) */
const filtrarHonorarios = async (p: Page, chip: "Todos" | "A receber" | "Em atraso" | "Recebidos") => {
  const botao = p.getByRole("group", { name: "Filtrar honorários" }).getByRole("button", { name: new RegExp(`^${chip}`) });
  await botao.click();
  await expect(botao).toHaveAttribute("aria-pressed", "true");
};
/** A lista é por mês: o vencimento "a receber" fica no mês atual (até 10 dias à frente, no máximo o último dia do mês). */
const vencimentoNoMes = () => {
  const d = new Date(Date.now() + 10 * 86_400_000);
  const hojeData = new Date();
  if (d.getMonth() !== hojeData.getMonth()) return iso(new Date(hojeData.getFullYear(), hojeData.getMonth() + 1, 0));
  return iso(d);
};
const statusDoVencimento = (venc: string) => (venc === hoje() ? "Vence hoje" : "A receber");
const aba = (p: Page, nome: string) => p.getByRole("tablist", { name: "Seções do financeiro" }).getByRole("tab", { name: nome });
const menuFinanceiro = (p: Page) => p.locator(".sidebar").getByRole("button", { name: /^Financeiro/ });
const lancamentos = async () => (await db.from("financial_entries").select("*").eq("tenant_id", esc.tenantId).order("created_at")).data ?? [];

async function novoHonorario(campos: { empresa?: string; pagador?: string; quemPaga?: "pj" | "pf"; documento?: string; descricao?: string; valor: string; vencimento: string; retido?: string; recebido?: boolean }) {
  await botaoDaPagina(page, "Novo honorário").click();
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


/** Menu ⋮ da linha escolhida pelo texto (quando o rótulo "cliente + data" repete); o menu fecha ao rolar, então reabre se preciso */
async function acaoDaLinha(p: Page, texto: string, acao: string) {
  const item = p.getByRole("menuitem", { name: acao, exact: true });
  await expect(async () => {
    if (!(await item.isVisible())) await linha(p, texto).getByRole("button", { name: /^Mais detalhes: / }).click();
    await item.click({ timeout: 2000 });
  }).toPass({ timeout: 15000 });
}

test("abre na aba Honorários, sem lançamentos e com o resumo zerado", async () => {
  await expect(aba(page, "Honorários")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Nenhum honorário lançado ainda.")).toBeVisible();
  for (const rotulo of ["Recebido", "A receber", "Em atraso", "Total do período"]) {
    await expect(card(page, rotulo).locator("strong")).toHaveText(reais("0,00"));
  }
  await expect(card(page, "Em atraso").locator("small")).toHaveText("0 cobranças");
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
    await botaoDaPagina(page, "Novo honorário").click();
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
  await botaoDaPagina(page, "Novo honorário").click();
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

test("lança honorário ligado à RT, a receber, com IR retido: aparece no extrato do dia, soma em A receber e grava no banco", async () => {
  const vencimento = vencimentoNoMes();
  await novoHonorario({ empresa: ALFA, descricao: `Honorários mensais ${marca}`, valor: "1.500,00", vencimento, retido: "22,50" });
  const l = linha(page, `Honorários mensais ${marca}`);
  await expect(l).toContainText(ALFA);
  await expect(l.locator(".ext-origem")).toHaveText("Recorrente");
  await expect(l.locator(".ext-valor")).toHaveText(reais("1.500,00"));
  await expect(l.locator(".status")).toHaveText(statusDoVencimento(vencimento));
  // O extrato agrupa por dia: a linha fica sob o cabeçalho do dia do vencimento
  await expect(page.locator("section.ext-dia", { has: l }).locator(".ext-dia-cab")).toContainText(new RegExp(`\\b${Number(vencimento.slice(8))} de `));
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(card(page, "Total do período").locator("strong")).toHaveText(reais("1.500,00"));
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

test("honorário vencido de pessoa física sem RT fica Em atraso: resumo, chip nas outras abas e badge no menu", async () => {
  const vencimento = emDias(-15);
  await novoHonorario({ pagador: SITIO, quemPaga: "pf", documento: "123.456.789-09", valor: "800,00", vencimento });
  // O vencimento pode cair no mês passado (a lista é por mês): o atraso olha tudo, então o chip Em atraso mostra a linha
  await expect(card(page, "Em atraso").locator("strong")).toHaveText(reais("800,00"));
  await expect(card(page, "Em atraso").locator("small")).toHaveText("1 cobrança");
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(menuFinanceiro(page).locator(".nav-badge")).toHaveText("1");
  await filtrarHonorarios(page, "Em atraso");
  const l = linha(page, SITIO);
  await expect(l.locator(".marca-pf")).toHaveText("PF");
  await expect(l.locator(".status")).toHaveText("Em atraso");
  await expect(l.locator(".ext-status small")).toHaveText("há 15 dias");
  await expect(l.locator(".ext-origem")).toHaveText("Avulso");
  await expect(page.locator(".ext-rodape")).toContainText("Total em atraso");

  await aba(page, "Despesas").click();
  const chip = page.locator(".fin-chip-atraso");
  await expect(chip).toContainText("Em atraso");
  await expect(chip.locator("b")).toHaveText("1");
  await chip.click();
  await expect(aba(page, "Honorários")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("group", { name: "Filtrar honorários" }).getByRole("button", { name: /^Em atraso/ })).toHaveAttribute("aria-pressed", "true");

  const sitio = (await lancamentos()).find((x) => x.payer_name === SITIO);
  expect(sitio).toMatchObject({ rt_id: null, payer_type: "pf", payer_document: "123.456.789-09", amount_cents: 80000, withheld_tax_cents: 0, paid_on: null, description: "Serviço avulso", client_id: null });
});

test("honorário já recebido entra em Recebido, com a data do recebimento", async () => {
  await filtrarHonorarios(page, "Todos");
  await novoHonorario({ empresa: ALFA, descricao: `Honorários pagos ${marca}`, valor: "2.000,00", vencimento: hoje(), retido: "30,00", recebido: true });
  const l = linha(page, `Honorários pagos ${marca}`);
  await expect(l.locator(".status")).toHaveText("Recebido");
  await expect(l.locator(".ext-valor")).toHaveText(reais("2.000,00"));
  await expect(card(page, "Recebido").locator("strong")).toHaveText(reais("2.000,00"));
  await expect(card(page, "Total do período").locator("strong")).toHaveText(reais("3.500,00"));
  // Quem já recebeu não tem caixa de seleção; o menu ⋮ não oferece "Marcar como recebido"
  await expect(l.getByRole("checkbox")).toHaveCount(0);
  await l.getByRole("button", { name: /^Mais detalhes: / }).click();
  await expect(page.getByRole("menuitem", { name: "Marcar como recebido" })).toHaveCount(0);
  await expect(page.getByRole("menuitem", { name: "Editar" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  const salvo = (await lancamentos()).find((x) => x.description === `Honorários pagos ${marca}`);
  expect(salvo?.paid_on).toBe(hoje());
});

test("marcar como recebido pede a data, tira do atraso, soma no recebido, apaga o badge e grava a data no banco", async () => {
  await filtrarHonorarios(page, "Em atraso");
  await acaoDoMenu(page, `${SITIO} ${dataBr(emDias(-15))}`, "Marcar como recebido");
  const d = dialogo(page);
  await expect(d.getByRole("heading", { name: "Marcar como recebido?" })).toBeVisible();
  await expect(d.getByLabel("Data do recebimento")).toHaveValue(hoje());
  await d.getByRole("button", { name: "Marcar como recebido" }).click();
  await expect(aviso(page)).toContainText("Marcado como recebido.");
  await expect(dialogo(page)).toHaveCount(0);
  await expect(page.getByText("Nenhum honorário neste filtro.")).toBeVisible(); // saiu do atraso
  await expect(card(page, "Em atraso").locator("strong")).toHaveText(reais("0,00"));
  await expect(card(page, "Recebido").locator("strong")).toHaveText(reais("2.800,00"));
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(menuFinanceiro(page).locator(".nav-badge")).toHaveCount(0);
  await filtrarHonorarios(page, "Recebidos");
  await expect(linha(page, SITIO).locator(".status")).toHaveText("Recebido");
  await filtrarHonorarios(page, "Todos");
  expect((await lancamentos()).find((x) => x.payer_name === SITIO)?.paid_on).toBe(hoje());
});

test("seleção em lote marca vários como recebidos e Editar corrige o lançamento (valores de apoio saem do banco no fim)", async () => {
  const vencimento = vencimentoNoMes();
  const L1 = `Lote um ${marca}`;
  const L2 = `Lote dois ${marca}`;
  await novoHonorario({ empresa: ALFA, descricao: L1, valor: "100,00", vencimento });
  await novoHonorario({ empresa: ALFA, descricao: L2, valor: "50,00", vencimento });

  // Editar: o clique na linha abre o formulário preenchido
  await linha(page, L2).locator(".ext-principal").click();
  const edicao = dialogo(page);
  await expect(edicao.getByRole("heading", { name: "Editar honorário" })).toBeVisible();
  await expect(edicao.getByLabel("Descrição")).toHaveValue(L2);
  await edicao.getByLabel("Valor (R$)").fill("75,00");
  await edicao.getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(page)).toContainText("Lançamento atualizado.");
  await expect(linha(page, L2).locator(".ext-valor")).toHaveText(reais("75,00"));
  expect((await lancamentos()).find((x) => x.description === L2)?.amount_cents).toBe(7500);

  // Lote: marca os dois em aberto e confirma a data uma vez só
  await linha(page, L1).getByRole("checkbox").check();
  await linha(page, L2).getByRole("checkbox").check();
  const lote = page.locator(".fin-lote");
  await expect(lote).toContainText("2 selecionados");
  await lote.getByRole("button", { name: "Marcar como recebidos" }).click();
  await expect(dialogo(page).getByRole("heading", { name: "Marcar 2 honorários como recebidos?" })).toBeVisible();
  await dialogo(page).getByRole("button", { name: "Marcar como recebidos" }).click();
  await expect(aviso(page)).toContainText("2 honorários marcados como recebidos.");
  await expect(linha(page, L1).locator(".status")).toHaveText("Recebido");
  await expect(linha(page, L2).locator(".status")).toHaveText("Recebido");
  await expect(page.locator(".fin-lote")).toHaveCount(0);
  const feitos = (await lancamentos()).filter((x) => x.description === L1 || x.description === L2);
  expect(feitos.map((x) => x.paid_on)).toEqual([hoje(), hoje()]);

  // Limpa o apoio para os totais dos próximos testes ficarem como antes
  await db.from("financial_entries").delete().in("description", [L1, L2]);
  await page.reload();
  await expect(page.locator(".loading-strip")).toHaveCount(0);
  await expect(card(page, "Recebido").locator("strong")).toHaveText(reais("2.800,00"));
});

test("honorário recebido no mês passado: Editar avisa o carnê-leão daquele mês; Desfazer recebimento volta para a receber (RTQ-25)", async () => {
  const VELHO = `Recebido no mês passado ${marca}`;
  const agora = new Date();
  const diaPassado = new Date(agora.getFullYear(), agora.getMonth() - 1, 15);
  const mesPassado = iso(diaPassado);
  const nomeMes = `${diaPassado.toLocaleDateString("pt-BR", { month: "long" })} de ${diaPassado.getFullYear()}`;
  const ins = await db.from("financial_entries").insert({
    tenant_id: esc.tenantId, kind: "receita", payer_type: "pf", payer_name: VELHO, description: VELHO, amount_cents: 30000, due_date: mesPassado, paid_on: mesPassado,
  }).select("id").single();
  expect(ins.error).toBeNull();
  try {
    await page.reload();
    await expect(page.locator(".loading-strip")).toHaveCount(0);
    await page.getByRole("button", { name: "Mês anterior" }).click();
    await filtrarHonorarios(page, "Todos");
    await expect(linha(page, VELHO).locator(".status")).toHaveText("Recebido");

    // Editar: aviso amarelo de que muda o carnê-leão daquele mês (sem trava)
    await linha(page, VELHO).locator(".ext-principal").click();
    const d = dialogo(page);
    await expect(d.getByRole("heading", { name: "Editar honorário" })).toBeVisible();
    await expect(d.getByRole("note")).toContainText(`Recebido em ${nomeMes}: mudar o valor, o IR retido ou a data do recebimento muda o carnê-leão de ${nomeMes}`);
    await d.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialogo(page)).toHaveCount(0);

    // Menu ⋮: Desfazer recebimento (confirma) e o honorário volta para a receber; vencido, fica Em atraso
    await acaoDaLinha(page, VELHO, "Desfazer recebimento");
    await confirmarNoSistema(page, "Desfazer recebimento", { titulo: "Desfazer o recebimento?" });
    await expect(aviso(page)).toContainText("Recebimento desfeito: o honorário voltou para a receber.");
    await expect(linha(page, VELHO).locator(".status")).toHaveText("Em atraso");
    expect((await lancamentos()).find((x) => x.description === VELHO)?.paid_on).toBeNull();
  } finally {
    // Limpa o apoio e volta ao mês atual, para os totais dos próximos testes ficarem como antes
    await db.from("financial_entries").delete().eq("id", ins.data!.id);
    await page.reload();
    await expect(page.locator(".loading-strip")).toHaveCount(0);
  }
  await expect(page.getByLabel("Escolher o mês")).toHaveValue(hoje().slice(0, 7));
  await expect(card(page, "Recebido").locator("strong")).toHaveText(reais("2.800,00"));
});

test("despesa dedutível com comprovante: grava no banco, o arquivo vai para o storage e abre por link assinado", async () => {
  await aba(page, "Despesas").click();
  await expect(page.getByText("Nenhuma despesa lançada ainda.")).toBeVisible();
  await botaoDaPagina(page, "Nova despesa").click();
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
  await expect(l.locator(".ext-valor")).toHaveText(reais("450,00"));
  await expect(card(page, "Pagas no período").locator("strong")).toHaveText(reais("450,00"));
  await expect(card(page, "Dedutíveis").locator("strong")).toHaveText(reais("450,00"));
  await expect(card(page, "Sem comprovante").locator("strong")).toHaveText("0");

  const despesa = (await lancamentos()).find((x) => x.description === ANUIDADE)!;
  expect(despesa).toMatchObject({ kind: "despesa", category: "anuidade_crq", deductible: true, amount_cents: 45000, paid_on: hoje(), rt_id: null });
  expect(despesa.receipt_path.startsWith(`${esc.userId}/`)).toBe(true);
  const { data: arquivos } = await db.storage.from("financeiro").list(esc.userId);
  expect((arquivos ?? []).map((o) => `${esc.userId}/${o.name}`)).toContain(despesa.receipt_path);

  // A aba nova vai para o link assinado; o Chromium sem tela baixa o PDF em vez de mostrar, então confere o pedido e baixa o link
  const pedido = page.context().waitForEvent("request", (r) => /\/storage\/v1\/object\/sign\/financeiro\/.*[?&]token=/.test(r.url()));
  const abriu = page.waitForEvent("popup");
  await l.getByRole("button", { name: /^Ver comprovante/ }).click();
  const link = (await pedido).url();
  const resposta = await page.request.get(link);
  expect(resposta.status(), `${link} -> ${await resposta.text()}`).toBe(200);
  expect((await resposta.body()).subarray(0, 5).toString()).toBe("%PDF-");
  await (await abriu).close();
});

test("despesa de deslocamento já vem como não dedutível e não soma no livro-caixa", async () => {
  await botaoDaPagina(page, "Nova despesa").click();
  const d = dialogo(page);
  await d.getByRole("combobox", { name: /^Categoria/ }).selectOption({ label: "Deslocamento e combustível" });
  await expect(d.getByLabel("Dedutível no livro-caixa")).not.toBeChecked();
  await d.getByLabel("Descrição").fill(COMBUSTIVEL);
  await d.getByLabel("Valor (R$)").fill("120,00");
  await d.getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(page)).toContainText("Despesa registrada.");

  const l = linha(page, COMBUSTIVEL);
  await expect(l.locator(".status")).toHaveText("Não dedutível");
  await expect(card(page, "Pagas no período").locator("strong")).toHaveText(reais("570,00"));
  await expect(card(page, "Dedutíveis").locator("strong")).toHaveText(reais("450,00"));
  expect((await lancamentos()).find((x) => x.description === COMBUSTIVEL)).toMatchObject({ category: "deslocamento", deductible: false, receipt_path: null });
});

test("editar despesa: põe um comprovante e depois tira, sem pôr outro (o arquivo sai do storage)", async () => {
  await linha(page, COMBUSTIVEL).locator(".ext-principal").click();
  let d = dialogo(page);
  await expect(d.getByRole("heading", { name: "Editar despesa" })).toBeVisible();
  await expect(d.getByRole("note")).toHaveCount(0); // paga neste mês: sem aviso
  await expect(d.getByLabel("Tirar o comprovante (sem pôr outro)")).toHaveCount(0);
  await d.getByLabel("Comprovante").setInputFiles({ name: "posto.pdf", mimeType: "application/pdf", buffer: PDF_MINIMO });
  await d.getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(page)).toContainText("Lançamento atualizado.");
  const caminho = (await lancamentos()).find((x) => x.description === COMBUSTIVEL)?.receipt_path as string;
  expect(caminho?.startsWith(`${esc.userId}/`)).toBe(true);

  await linha(page, COMBUSTIVEL).locator(".ext-principal").click();
  d = dialogo(page);
  await expect(d.getByLabel("Trocar o comprovante")).toBeVisible();
  await d.getByLabel("Tirar o comprovante (sem pôr outro)").check();
  await d.getByRole("button", { name: "Salvar" }).click();
  await expect(aviso(page)).toContainText("Lançamento atualizado.");
  expect((await lancamentos()).find((x) => x.description === COMBUSTIVEL)?.receipt_path).toBeNull();
  const { data: arquivos } = await db.storage.from("financeiro").list(esc.userId);
  expect((arquivos ?? []).map((o) => `${esc.userId}/${o.name}`)).not.toContain(caminho);
  await expect(card(page, "Pagas no período").locator("strong")).toHaveText(reais("570,00"));
});

test("o carnê-leão do mês soma só o recebido de pessoa física e desconta o livro-caixa", async () => {
  await aba(page, "Carnê-leão").click();
  await expect(page.getByText("Informe se você recebe no CPF ou pela empresa.")).toBeVisible(); // regime ainda não informado
  await expect(page.getByLabel("Escolher o mês")).toHaveValue(hoje().slice(0, 7));
  const calc = page.locator(".fin-demo");
  await expect(calc.locator("div", { hasText: "Recebido de pessoas físicas" }).locator("dd")).toHaveText(reais("800,00"));
  // R$ 800 de PF: entra o desconto simplificado (maior que o livro-caixa de R$ 450) e a base fica na faixa isenta
  await expect(calc.locator("div", { hasText: "Desconto simplificado" }).locator("dt")).toContainText(reais("450,00"));
  await expect(calc.locator("div", { hasText: "Base de cálculo" }).locator("dd")).toHaveText(reais("192,80"));
  await expect(calc.locator("div.total dd")).toHaveText(reais("0,00"));
  await expect(card(page, "Base de cálculo").locator("strong")).toHaveText(reais("192,80"));
  await expect(card(page, "Imposto estimado").locator("strong")).toHaveText(reais("0,00"));
  await expect(card(page, "DARF vence em").locator("strong")).toHaveText("sem imposto");
});

test("o resumo do IR lista a empresa com o IR retido e o livro-caixa; planilha e guia em PDF baixam", async () => {
  await aba(page, "Imposto de renda").click();
  const ano = hoje().slice(0, 4);
  await expect(card(page, "Recebido de empresas").locator("strong")).toHaveText(reais("2.000,00"));
  await expect(card(page, "Recebido de pessoas físicas").locator("strong")).toHaveText(reais("800,00"));
  await expect(card(page, "IR retido").locator("strong")).toHaveText(reais("30,00"));
  await expect(card(page, "Despesas dedutíveis").locator("strong")).toHaveText(reais("450,00"));
  const empresas = page.locator("section.fin-tabela-bloco", { has: page.getByRole("heading", { name: "Rendimentos de empresas" }) });
  const fonte = empresas.locator("tbody tr").filter({ hasText: ALFA });
  await expect(fonte).toHaveCount(1);
  await expect(fonte).toContainText(CNPJ_ALFA);
  await expect(fonte.locator("td").nth(2)).toHaveText(reais("2.000,00")); // só o recebido; o de R$ 1.500 está a receber
  await expect(fonte.locator("td").nth(3)).toHaveText(reais("30,00"));
  const livro = page.locator("section.fin-tabela-bloco", { has: page.getByRole("heading", { name: "Livro-caixa" }) });
  await expect(livro.locator("tbody tr")).toHaveCount(1);
  await expect(livro.locator("tbody tr")).toContainText("Anuidade do CRQ");
  await expect(livro.locator("tbody td.num")).toHaveText(reais("450,00"));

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

test("os lançamentos e o resumo continuam iguais depois de recarregar", async () => {
  await page.reload();
  await expect(page.locator(".loading-strip")).toHaveCount(0);
  await expect(page.locator(".ext-linha")).toHaveCount(3);
  await expect(card(page, "Recebido").locator("strong")).toHaveText(reais("2.800,00"));
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("1.500,00"));
  await expect(card(page, "Em atraso").locator("strong")).toHaveText(reais("0,00"));
  await aba(page, "Despesas").click();
  await expect(page.locator(".ext-linha")).toHaveCount(2);
});

test("excluir pede confirmação: voltar mantém; confirmar apaga do banco e o comprovante do storage", async () => {
  // Voltar na confirmação não apaga
  await acaoDoMenu(page, ANUIDADE, "Excluir");
  await confirmarNoSistema(page, "Excluir", { titulo: "Excluir lançamento?", voltar: true });
  await expect(linha(page, ANUIDADE)).toHaveCount(1);
  expect((await lancamentos()).some((x) => x.description === ANUIDADE)).toBe(true);

  const caminho = (await lancamentos()).find((x) => x.description === ANUIDADE)!.receipt_path as string;
  await acaoDoMenu(page, ANUIDADE, "Excluir");
  await confirmarNoSistema(page, "Excluir", { titulo: "Excluir lançamento?" });
  await expect(aviso(page)).toContainText("Lançamento excluído.");
  await expect(linha(page, ANUIDADE)).toHaveCount(0);
  await expect(card(page, "Pagas no período").locator("strong")).toHaveText(reais("120,00"));
  await expect(card(page, "Dedutíveis").locator("strong")).toHaveText(reais("0,00"));
  expect((await lancamentos()).some((x) => x.description === ANUIDADE)).toBe(false);
  const { data: arquivos } = await db.storage.from("financeiro").list(esc.userId);
  expect((arquivos ?? []).map((o) => `${esc.userId}/${o.name}`)).not.toContain(caminho);

  // Excluir o honorário a receber zera o A receber
  await aba(page, "Honorários").click();
  await acaoDaLinha(page, `Honorários mensais ${marca}`, "Excluir");
  await confirmarNoSistema(page, "Excluir", { titulo: "Excluir lançamento?" });
  await expect(aviso(page)).toContainText("Lançamento excluído.");
  await expect(card(page, "A receber").locator("strong")).toHaveText(reais("0,00"));
  await expect(page.locator(".ext-linha")).toHaveCount(2);
  expect(await lancamentos()).toHaveLength(3);
});
