// Estrutura das telas do redesenho (docs/UIUX.md): menu lateral com o grupo "Consulta", cabeçalho sem breadcrumb nem
// descrição, rodapé do painel sem CNPJ, Clientes (status, chips, Lista | Funil, botões na linha do título, logo, ficha sem
// botões repetidos) e Serviços (chips, Lista | Quadro, status Ativo, "Novo serviço" que pergunta Contratado ou Proposta,
// cancelar pelo modal do sistema). Usa um escritório descartável; o fluxo de dados de cada tela tem o spec dele.
import { expect, test, type Page } from "@playwright/test";
import { acaoDoMenu, aviso, confirmarNoSistema, entrar, irParaConsulta, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

const PNG_1PX = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

let escritorio: EscritorioE2E;
let pagina: Page;
const erros: string[] = [];
const marca = Date.now().toString(36);
const CLIENTE = `Fábrica Redesenho ${marca}`;
const SERVICO = `Consultoria mensal: ${CLIENTE}`;
const LICENCA = `Licença sanitária: ${CLIENTE}`;
const menu = (rotulo: string) => pagina.locator(".sidebar").getByRole("button", { name: new RegExp(`^${rotulo}`) });
const chips = (p: Page) => p.locator(".filter-tabs button");
const linhaDoCliente = (p: Page) => p.getByRole("table", { name: "Clientes" }).locator(".pq-linha", { hasText: CLIENTE });

test.beforeAll(async ({ browser }) => {
  escritorio = await criarEscritorioE2E("Redesenho");
  pagina = await novaPagina(browser);
  pagina.on("pageerror", (e) => erros.push(e.message));
  await entrar(pagina, escritorio.email);
});

test.afterEach(async () => {
  expect(erros, "nenhum erro de JavaScript na página").toEqual([]);
});

test.afterAll(async () => {
  await pagina?.context().close();
  await escritorio?.apagar();
});

test("menu lateral: sem rótulo GESTÃO; Radar e POPs ficam no grupo Consulta, recolhido, e abrem sozinhos em /pops", async () => {
  const lateral = pagina.locator(".sidebar");
  await expect(lateral).not.toContainText(/gest[ãa]o/i);
  const grupo = pagina.locator(".sidebar .menu-consulta-botao");
  await expect(grupo).toContainText("Consulta");
  await expect(grupo).toHaveAttribute("aria-expanded", "false");
  await expect(lateral.getByRole("button", { name: /Radar regulatório/ })).toHaveCount(0);
  await expect(lateral.getByRole("button", { name: /Biblioteca de POPs/ })).toHaveCount(0);
  // As áreas de trabalho continuam à vista, acima do grupo
  for (const rotulo of ["Dashboard", "Serviços", "Clientes", "Diário e agenda", "Financeiro"]) await expect(menu(rotulo)).toBeVisible();

  await grupo.click();
  await expect(grupo).toHaveAttribute("aria-expanded", "true");
  await expect(lateral.getByRole("button", { name: /Radar regulatório/ })).toBeVisible();
  await expect(lateral.getByRole("button", { name: /Biblioteca de POPs/ })).toBeVisible();
  await grupo.click();
  await expect(grupo).toHaveAttribute("aria-expanded", "false");

  await irParaConsulta(pagina, "Biblioteca de POPs");
  await expect(pagina).toHaveURL(/\/pops$/);
  await pagina.reload();
  await expect(grupo).toHaveAttribute("aria-expanded", "true"); // a página atual é do grupo: abre sozinho
  await pagina.goto("/radar");
  await expect(grupo).toHaveAttribute("aria-expanded", "true");
  await pagina.goto("/painel");
  await expect(grupo).toHaveAttribute("aria-expanded", "false");
});

test("cabeçalho da página: só o título e os botões (sem breadcrumb, descrição, \"Como usar\" nem \"?\"); o rodapé do painel não traz o CNPJ", async () => {
  for (const rota of ["/servicos", "/clientes", "/financeiro", "/agenda", "/diario"]) {
    await pagina.goto(rota);
    await expect(pagina.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(pagina.locator(".page-heading > *"), `${rota}: o cabeçalho só tem o título e os botões`).toHaveCount(2);
    await expect(pagina.locator(".page-heading p")).toHaveCount(0);
    await expect(pagina.getByText("Como usar esta tela")).toHaveCount(0);
    await expect(pagina.locator(".topbar").getByRole("button", { name: /^(\?|Ajuda)/ })).toHaveCount(0);
  }
  // A ajuda é um item do menu do nome
  await pagina.locator(".profile-button").click();
  await expect(pagina.getByRole("menuitem", { name: "Central de ajuda" })).toBeVisible();
  await pagina.keyboard.press("Escape");

  await expect(pagina.locator(".rodape-legal")).toContainText("RTQuímico");
  await expect(pagina.locator(".rodape-legal")).not.toContainText("CNPJ");
});

test("Clientes: cadastro pela linha do título, status Sem serviço ativo, chips, Lista | Funil e logo na ficha", async () => {
  await menu("Clientes").click();
  await expect(pagina).toHaveURL(/\/clientes$/);
  await expect(chips(pagina)).toHaveText([/^Todos/, /^Ativos/, /^Prospecção/, /^Sem serviço ativo/, /^Desativados/]);
  await expect(pagina.getByRole("tab")).toHaveText(["Lista", "Funil"]);
  // Os botões ficam na linha do título, não na barra da lista; sem coluna RT
  await expect(pagina.locator("#acoes-da-pagina").getByRole("button", { name: "Novo cliente" })).toBeVisible();
  await expect(pagina.locator(".toolbar").getByRole("button", { name: "Novo cliente" })).toHaveCount(0);
  await expect(pagina.getByRole("columnheader")).toHaveText(["Cliente", "Status", "Serviços", "Recorrente /mês", "Contato"]);

  await pagina.locator("#acoes-da-pagina").getByRole("button", { name: "Novo cliente" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByLabel("Tipo de documento").selectOption("none");
  await modal.getByLabel("Razão social").fill(CLIENTE);
  await modal.getByRole("button", { name: "Cadastrar cliente" }).click();
  await expect(modal).toHaveCount(0);
  await expect(pagina).toHaveURL(/\/clientes\?id=/);

  // Logo: um botão na ficha envia a imagem na hora
  await pagina.locator(".logo-da-ficha input[type=file]").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG_1PX });
  await expect(aviso(pagina)).toContainText("Imagem do cliente atualizada.");
  await expect(pagina.getByRole("button", { name: `Trocar o logo de ${CLIENTE}` })).toBeVisible();

  // A ficha não repete botões: um só "Novo serviço" (o do alto) e nenhum "Novo serviço para X"
  await expect(pagina.getByRole("button", { name: /^Novo serviço para/ })).toHaveCount(0);
  await pagina.getByRole("tab", { name: /^Serviços/ }).click();
  await expect(pagina.getByRole("button", { name: "Novo serviço" })).toHaveCount(1);
  await pagina.getByRole("tab", { name: /^Histórico/ }).click();
  await expect(pagina.getByRole("button", { name: "Registrar", exact: true })).toHaveCount(0);

  await pagina.locator(".pq-voltar").click();
  await expect(linhaDoCliente(pagina).locator(".status")).toHaveText("Sem serviço ativo");
  await chips(pagina).filter({ hasText: /^Sem serviço ativo/ }).click();
  await expect(linhaDoCliente(pagina)).toHaveCount(1);
  await chips(pagina).filter({ hasText: /^Ativos/ }).click();
  await expect(linhaDoCliente(pagina)).toHaveCount(0);
  await chips(pagina).filter({ hasText: /^Todos/ }).click();

  // Prospecção troca o botão; o Funil traz os dois botões de pré-venda e também ficam na linha do título
  await chips(pagina).filter({ hasText: /^Prospecção/ }).click();
  await expect(pagina.locator("#acoes-da-pagina").getByRole("button", { name: "Nova empresa em prospecção" })).toBeVisible();
  await pagina.getByRole("tab", { name: "Funil" }).click();
  await expect(pagina.locator("#acoes-da-pagina").getByRole("button", { name: "Nova empresa", exact: true })).toBeVisible();
  await expect(pagina.locator("#acoes-da-pagina").getByRole("button", { name: "Nova proposta" })).toBeVisible();
  await expect(pagina.getByRole("region", { name: /Funil/ })).toBeVisible();
  await pagina.getByRole("tab", { name: "Lista" }).click();
  await chips(pagina).filter({ hasText: /^Todos/ }).click();
});

test("Serviços: chips, Novo serviço pergunta Contratado ou Proposta, status Ativo e Lista | Quadro", async () => {
  await menu("Serviços").click();
  await expect(pagina).toHaveURL(/\/servicos$/);
  await expect(chips(pagina)).toHaveText([/^Ativos/, /^Propostas/, /^Travados/, /^Concluídos \d/, /^Cancelados/, /^Todos/]);
  await expect(pagina.getByRole("tab")).toHaveText(["Lista", "Quadro"]);
  await expect(pagina.getByRole("columnheader")).toHaveText(["Serviço", "Andamento", "Valor", "Prazo", "Status"]);
  // Não há "Nova proposta" na lista: o formulário de Novo serviço é quem pergunta
  await expect(pagina.getByRole("button", { name: "Nova proposta" })).toHaveCount(0);

  await pagina.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  const modal = pagina.getByRole("dialog");
  await expect(modal.getByRole("radio", { name: /^Contratado/ })).toBeChecked();
  await expect(modal.getByRole("radio", { name: /^Proposta/ })).not.toBeChecked();
  await modal.getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: CLIENTE });
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Consultoria mensal" });
  await modal.getByLabel("Valor por mês (opcional)").fill("1.200,00");
  await modal.getByRole("button", { name: "Criar serviço" }).click();
  await expect(modal).toHaveCount(0);
  await expect(pagina).toHaveURL(/\/servicos\?id=/);
  await expect(pagina.getByRole("heading", { level: 2, name: new RegExp(SERVICO) })).toContainText("Ativo");

  await menu("Serviços").click();
  const linha = pagina.locator(".pq-linha", { hasText: SERVICO });
  await expect(linha.locator(".status")).toHaveText("Ativo");
  await expect(chips(pagina).filter({ hasText: /^Ativos/ }).locator("small")).toHaveText("1");

  // O quadro é a segunda visão da mesma lista: endereço próprio, só contratados (recorrente só com o chip)
  await pagina.getByRole("tab", { name: "Quadro" }).click();
  await expect(pagina).toHaveURL(/\/servicos\?visao=quadro/);
  await expect(pagina.getByRole("region", { name: "Quadro de serviços" })).toBeVisible();
  await expect(pagina.locator(".quadro-coluna")).toHaveCount(4);
  await expect(pagina.locator(".quadro-coluna .quadro-cartao, .quadro-coluna article").filter({ hasText: SERVICO })).toHaveCount(0);
  await pagina.getByRole("button", { name: "Incluir recorrentes" }).click();
  await expect(pagina.locator(".quadro-coluna").filter({ hasText: SERVICO })).toHaveCount(1);
  await pagina.getByRole("tab", { name: "Lista" }).click();
  await expect(pagina).not.toHaveURL(/visao=quadro/);

  // Na lista, a coluna e o filtro dizem Status e não Situação
  await expect(pagina.getByText(/situação/i)).toHaveCount(0);
});

test("cancelar serviço (não recorrente) pede confirmação no modal do sistema: Voltar mantém Ativo; confirmar leva para Cancelados", async () => {
  await menu("Serviços").click();
  await pagina.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: CLIENTE });
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Licença sanitária" });
  await modal.getByRole("button", { name: "Criar serviço" }).click();
  await expect(modal).toHaveCount(0);
  await menu("Serviços").click();
  const linha = pagina.locator(".pq-linha", { hasText: LICENCA });
  await expect(linha.locator(".status")).toHaveText("Ativo");

  await acaoDoMenu(pagina, `${CLIENTE} · ${LICENCA}`, "Cancelar serviço");
  await confirmarNoSistema(pagina, "Cancelar serviço", { titulo: "Cancelar o serviço?", voltar: true });
  await expect(linha.locator(".status")).toHaveText("Ativo");

  await acaoDoMenu(pagina, `${CLIENTE} · ${LICENCA}`, "Cancelar serviço");
  await confirmarNoSistema(pagina, "Cancelar serviço", { titulo: "Cancelar o serviço?" });
  await expect(linha).toHaveCount(0); // saiu de Ativos
  await chips(pagina).filter({ hasText: /^Cancelados/ }).click();
  await expect(linha.locator(".status")).toHaveText("Cancelado");
  await expect(pagina.locator(".pq-linha", { hasText: SERVICO })).toHaveCount(0); // o recorrente segue ativo, fora deste filtro

  // O cliente segue Ativo: ainda tem o serviço recorrente
  await menu("Clientes").click();
  await expect(linhaDoCliente(pagina).locator(".status")).toHaveText("Ativo");
});

test("Dashboard: \"Ver todos\" do O que fazer agora abre Serviços filtrado nos mesmos serviços", async () => {
  // 9 serviços não recorrentes com prazo amanhã: passa das 8 linhas do Dashboard e aparece o "Ver todos"
  const db = await bancoComo(escritorio.email);
  const { data: cli } = await db.from("clients").select("id").eq("name", CLIENTE).single();
  const { data: tipo } = await db.from("service_types").select("id").eq("name", "Licença sanitária").single();
  const amanha = new Date(Date.now() + 86_400_000).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const prazos = Array.from({ length: 9 }, (_, i) => `Prazo ${i + 1}: ${CLIENTE}`);
  const { error } = await db.from("services").insert(prazos.map((title) => ({
    tenant_id: escritorio.tenantId, user_id: escritorio.userId, client_id: cli!.id, service_type_id: tipo!.id,
    title, status: "active", recurring: false, start_date: "2026-01-01", due_date: amanha,
  })));
  expect(error).toBeNull();

  await menu("Dashboard").click();
  await pagina.reload();
  await expect(pagina.locator(".dash-fazer .dash-link")).toHaveCount(8);
  await pagina.getByRole("button", { name: "Ver todos" }).click();
  await expect(pagina).toHaveURL(/\/servicos\?filtro=acao$/);
  const chip = chips(pagina).filter({ hasText: /^O que fazer agora/ });
  await expect(chip).toHaveClass(/active/);
  await expect(chip.locator("small")).toHaveText("9");
  await expect(pagina.locator(".pq-linha")).toHaveCount(9);
  // O recorrente sem prazo não pede ação: fica fora deste filtro
  await expect(pagina.locator(".pq-linha", { hasText: SERVICO })).toHaveCount(0);

  // O filtro fica na URL: sobrevive ao F5 e some ao voltar para Ativos
  await pagina.reload();
  await expect(chips(pagina).filter({ hasText: /^O que fazer agora/ })).toHaveClass(/active/);
  await chips(pagina).filter({ hasText: /^Ativos/ }).click();
  await expect(pagina).toHaveURL(/\/servicos$/);
  await expect(pagina.locator(".pq-linha", { hasText: SERVICO })).toHaveCount(1);
});
