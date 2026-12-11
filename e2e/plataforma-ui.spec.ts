// UI/UX da tela "Clientes e contas" (superadmin): abas (Clientes, Contas, IA), layout no desktop e no celular, busca, filtros, menu ⋮, modais
// (abrir, fechar por botão, Esc e clique fora), validação do formulário, teclado e nomes acessíveis.
// Só lê: nenhum teste aqui cria ou altera dado (o fluxo que muda dado está em gestao-clientes.spec.ts).
import { expect, test, type Page } from "@playwright/test";
import { abaDaGestao, entrar, novaPagina, SUPERADMIN } from "./ajuda";

const MARIANA_ESCRITORIO = "Assessoria Mariana Tavares";
const JOAO_ESCRITORIO = "João Química Ltda";
const GESTAO = "RTQuímico (gestão do produto)";

const painelClientes = (page: Page) => page.locator("article.panel", { has: page.getByRole("heading", { name: "Clientes", exact: true }) });
const painelContas = (page: Page) => page.locator("article.panel", { has: page.getByRole("heading", { name: "Contas", exact: true }) });
const linhaCliente = (page: Page, nome: string) => painelClientes(page).locator(".clientes-table > div", { hasText: nome });

/** Nada passa da largura da tela (sem rolagem lateral). */
async function semRolagemLateral(page: Page) {
  const { largura, conteudo } = await page.evaluate(() => ({ largura: window.innerWidth, conteudo: document.documentElement.scrollWidth }));
  expect(conteudo, "a página não pode rolar para o lado").toBeLessThanOrEqual(largura);
}

async function abrirComoSuperadmin(page: Page) {
  await entrar(page, SUPERADMIN);
  await expect(page).toHaveURL(/\/plataforma$/);
  await expect(page.locator(".loading-strip")).toHaveCount(0);
}

test.describe("desktop", () => {
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await novaPagina(browser);
    await page.setViewportSize({ width: 1440, height: 900 });
    await abrirComoSuperadmin(page);
  });
  test.afterAll(async () => { await page.context().close(); });
  test.afterEach(async () => {
    // Cada teste começa com a tela limpa: sem modal aberto, sem busca e no filtro padrão
    if (await page.getByRole("dialog").count()) await page.getByRole("dialog").getByRole("button", { name: "Fechar" }).click();
    await abaDaGestao(page, "Clientes");
    await painelClientes(page).getByLabel("Buscar cliente").fill("");
    await painelClientes(page).getByRole("button", { name: "Em uso", exact: true }).click();
  });

  test("a tela abre com título, os 4 indicadores e os clientes do seed (sem o escritório da gestão)", async () => {
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Clientes e contas");
    const cards = page.locator(".stat-grid .stat-card");
    await expect(cards).toHaveCount(4);
    for (const rotulo of ["Clientes", "Químicos", "Pausados", "RTs ativas"]) {
      await expect(cards.filter({ has: page.locator("span", { hasText: new RegExp(`^${rotulo}$`) }) }).locator("strong")).toHaveText(/^\d+$/);
    }
    await expect(linhaCliente(page, MARIANA_ESCRITORIO)).toBeVisible();
    await expect(linhaCliente(page, JOAO_ESCRITORIO)).toBeVisible();
    await expect(painelClientes(page).getByText(GESTAO)).toHaveCount(0);
    await semRolagemLateral(page);
  });

  test("cada linha de cliente mostra titular, situação, tamanho e RTs", async () => {
    const linha = linhaCliente(page, MARIANA_ESCRITORIO);
    await expect(linha).toContainText("Mariana Tavares · mariana@rtquimico.local");
    // O seed dá 30 dias de pago a partir do reset: conforme a data, aparece em dia (verde) ou vencida (vermelho)
    await expect(linha.locator("i.status")).toHaveText(/^(Ativa até|Vencida em) \d{2}\/\d{2}\/\d{4}$/);
    const selo = linha.locator("i.status");
    await expect(selo).toHaveClass((await selo.textContent())?.startsWith("Vencida") ? /vencida/ : /ativa/);
    await expect(linha).toContainText("2 químicos");
    await expect(linha).toContainText(/\d+ de \d+ RTs ativas/);
    await expect(linhaCliente(page, JOAO_ESCRITORIO).locator("i.status")).toHaveText(/^(Teste grátis até|Teste terminou em) \d{2}\/\d{2}\/\d{4}$/);
  });

  test("busca ignora acento e maiúscula, acha pelo e-mail do titular e mostra o vazio quando não acha", async () => {
    const busca = painelClientes(page).getByLabel("Buscar cliente");
    await busca.fill("joao quimica");
    await expect(linhaCliente(page, JOAO_ESCRITORIO)).toBeVisible();
    await expect(linhaCliente(page, MARIANA_ESCRITORIO)).toHaveCount(0);

    await busca.fill("MARIANA@RTQUIMICO");
    await expect(linhaCliente(page, MARIANA_ESCRITORIO)).toBeVisible();
    await expect(linhaCliente(page, JOAO_ESCRITORIO)).toHaveCount(0);

    await busca.fill("ninguém tem esse nome xyz");
    await expect(painelClientes(page).getByText("Nenhum cliente aqui.")).toBeVisible();

    await busca.fill("");
    await expect(linhaCliente(page, MARIANA_ESCRITORIO)).toBeVisible();
    await expect(linhaCliente(page, JOAO_ESCRITORIO)).toBeVisible();
  });

  test("filtros de cliente: só um marcado por vez, e o marcado é anunciado como pressionado", async () => {
    const abas = painelClientes(page).locator(".filter-tabs button");
    await expect(abas).toHaveText(["Em uso", "Pausados", "Arquivados", "Todos"]);
    for (const nome of ["Pausados", "Arquivados", "Todos", "Em uso"]) {
      const aba = painelClientes(page).getByRole("button", { name: nome, exact: true });
      await aba.click();
      await expect(aba).toHaveClass(/active/);
      await expect(aba).toHaveAttribute("aria-pressed", "true");
      await expect(painelClientes(page).locator(".filter-tabs button.active")).toHaveCount(1);
    }
    await painelClientes(page).getByRole("button", { name: "Todos", exact: true }).click();
    await expect(linhaCliente(page, MARIANA_ESCRITORIO)).toBeVisible();
  });

  test("menu ⋮: abre e fecha pelo botão, pelo Esc e clicando fora; cliente em uso não oferece excluir de vez", async () => {
    const botao = page.getByRole("button", { name: `Mais detalhes: ${MARIANA_ESCRITORIO}`, exact: true });
    const menu = page.getByRole("menu");
    await expect(botao).toHaveAttribute("aria-expanded", "false");

    await botao.click();
    await expect(botao).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("menuitem")).toHaveText(["Abrir ficha do cliente", "Pausar assinatura", "Arquivar cliente"]);
    await expect(menu.getByRole("menuitem", { name: "Excluir de vez" })).toHaveCount(0);
    // Ações que tiram acesso aparecem como perigo
    await expect(menu.getByRole("menuitem", { name: "Arquivar cliente" })).toHaveClass(/perigo/);
    await expect(menu.getByRole("menuitem", { name: "Pausar assinatura" })).toHaveClass(/perigo/);

    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(botao).toHaveAttribute("aria-expanded", "false");

    await botao.click();
    await expect(menu).toBeVisible();
    await page.getByRole("heading", { level: 1 }).click();
    await expect(menu).toHaveCount(0);

    await botao.click();
    await botao.click();
    await expect(menu).toHaveCount(0);
  });

  test("menu ⋮ funciona pelo teclado e o item abre a ficha", async () => {
    const botao = page.getByRole("button", { name: `Mais detalhes: ${MARIANA_ESCRITORIO}`, exact: true });
    await botao.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("menuitem", { name: "Abrir ficha do cliente" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog").getByRole("heading", { name: MARIANA_ESCRITORIO })).toBeVisible();
  });

  test("ficha do cliente: seções, dados preenchidos e fechar por botão, Esc e clique fora", async () => {
    const abrir = () => linhaCliente(page, MARIANA_ESCRITORIO).locator(".cliente-nome").click();
    const ficha = page.getByRole("dialog");

    await abrir();
    await expect(ficha).toHaveAttribute("aria-modal", "true");
    await expect(ficha.getByRole("heading", { name: MARIANA_ESCRITORIO })).toBeVisible();
    for (const secao of ["Dados e assinatura", /^Pessoas \(\d+\)$/, /^RTs \(\d+\)$/, "Pagamentos na Kiwify"]) {
      await expect(ficha.getByRole("heading", { name: secao })).toBeVisible();
    }
    await expect(ficha.getByLabel("Nome do escritório")).toHaveValue(MARIANA_ESCRITORIO);
    await expect(ficha.getByLabel("Situação da assinatura")).toHaveValue("active");
    await expect(ficha.getByLabel("Pago até")).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
    await expect(ficha.locator(".ficha-lista").first()).toContainText("mariana@rtquimico.local");
    await expect(ficha.getByRole("button", { name: "Pausar assinatura" })).toBeVisible();
    await expect(ficha.getByRole("button", { name: "Arquivar cliente" })).toHaveClass(/danger-ghost/);

    await ficha.getByRole("button", { name: "Fechar" }).click();
    await expect(ficha).toHaveCount(0);

    await abrir();
    await page.keyboard.press("Escape");
    await expect(ficha).toHaveCount(0);

    await abrir();
    await page.locator(".modal-backdrop").click({ position: { x: 10, y: 10 } });
    await expect(ficha).toHaveCount(0);
  });

  test("novo cliente: campos obrigatórios e e-mail inválido seguram o envio; cancelar e Esc fecham sem criar", async () => {
    await painelClientes(page).getByRole("button", { name: "Novo cliente" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal.getByRole("heading", { name: "Novo cliente" })).toBeVisible();
    await expect(modal.getByLabel("Nome do químico titular")).toBeFocused();
    await expect(modal.getByText("7 dias de teste grátis")).toBeVisible();

    // Vazio: o navegador barra e o modal continua aberto
    await modal.getByRole("button", { name: "Criar cliente" }).click();
    await expect(modal).toBeVisible();
    expect(await modal.getByLabel("Nome do químico titular").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);

    await modal.getByLabel("Nome do químico titular").fill("Fulano de Teste");
    await modal.getByLabel("E-mail de login do titular").fill("isso-nao-e-email");
    await modal.getByRole("button", { name: "Criar cliente" }).click();
    await expect(modal).toBeVisible();
    expect(await modal.getByLabel("E-mail de login do titular").evaluate((el: HTMLInputElement) => el.validity.typeMismatch)).toBe(true);

    await modal.getByRole("button", { name: "Cancelar" }).click();
    await expect(modal).toHaveCount(0);

    // Reabre limpo, e o Esc também fecha
    await painelClientes(page).getByRole("button", { name: "Novo cliente" }).click();
    await expect(modal.getByLabel("Nome do químico titular")).toHaveValue("");
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
    await expect(painelClientes(page).getByText("Fulano de Teste")).toHaveCount(0);
  });

  test("abas: Clientes abre primeiro; cada aba mostra só a sua parte, vai para o endereço e volta ao recarregar", async () => {
    const abas = page.getByRole("tablist", { name: "Seções da gestão" }).getByRole("tab");
    await expect(abas).toHaveText([/^\s*Clientes\s*\d+$/, /^\s*Contas\s*\d+$/, /^\s*Planos$/, /^\s*Serviços$/, /^\s*IA$/]);
    await expect(abas.first()).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "aba-clientes");
    await expect(painelContas(page)).toHaveCount(0);

    await abaDaGestao(page, "Contas");
    await expect(page).toHaveURL(/\/plataforma\?aba=contas$/);
    await expect(painelContas(page)).toBeVisible();
    await expect(painelClientes(page)).toHaveCount(0);
    await expect(page.locator(".stat-grid")).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("tab", { name: /^Contas/ })).toHaveAttribute("aria-selected", "true");
    await expect(painelContas(page)).toBeVisible();

    await abaDaGestao(page, "IA");
    await expect(page).toHaveURL(/\?aba=ia$/);
    await expect(page.getByRole("heading", { name: "Conexão com a DeepSeek" })).toBeVisible();
    await semRolagemLateral(page);
  });

  test("menu ⋮ fica por cima do painel: na última linha ele aparece inteiro e nada o cobre", async () => {
    await painelClientes(page).getByRole("button", { name: "Todos", exact: true }).click();
    const botoes = painelClientes(page).getByRole("button", { name: /^Mais detalhes: / });
    const ultimo = botoes.last();
    await ultimo.scrollIntoViewIfNeeded();
    await ultimo.click();
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    // Fora do painel (desenhado no body), então o overflow do painel não corta
    expect(await menu.evaluate((el) => el.closest("article.panel") === null)).toBe(true);
    const caixa = (await menu.boundingBox())!;
    const tela = page.viewportSize()!;
    expect(caixa.y).toBeGreaterThanOrEqual(0);
    expect(caixa.y + caixa.height, "o menu não sai pela parte de baixo").toBeLessThanOrEqual(tela.height);
    // O ponto do meio de cada item é o próprio item (nada por cima)
    for (const item of await menu.getByRole("menuitem").all()) {
      const b = (await item.boundingBox())!;
      const noTopo = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("[role=menuitem]")?.textContent ?? "", [b.x + b.width / 2, b.y + b.height / 2]);
      expect(noTopo).toBe(await item.textContent());
    }
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
  });

  test("aba IA: conexão, modelo, as 5 funcionalidades com raciocínio e instruções, e limites (só leitura)", async () => {
    await abaDaGestao(page, "IA");
    for (const titulo of ["Conexão com a DeepSeek", "Modelo", "Funcionalidades", "Uso deste mês e limites"]) {
      await expect(page.getByRole("heading", { level: 2, name: titulo, exact: true })).toBeVisible();
    }
    await expect(page.getByText("A chave fica guardada no servidor e nunca aparece na tela.")).toBeVisible();
    const operacoes = page.locator(".config-ia-operacao");
    await expect(operacoes.locator("h3")).toHaveText([/^Redigir o diário/, /^Explicar novidade do radar/, /^Adaptar POP/, /^IA do cliente/, /^IA da carteira/]);
    await expect(operacoes.nth(0)).toContainText("Diário técnico › Registrar ação");
    // Cada funcionalidade tem os 4 níveis de raciocínio, com um só marcado
    for (const op of await operacoes.all()) {
      const niveis = op.getByRole("radio");
      await expect(niveis).toHaveText(["Sem raciocínio", "Baixo", "Alto", "Máximo"]);
      await expect(op.locator('[role=radio][aria-checked="true"]')).toHaveCount(1);
    }
    // Instruções: abre, mostra o contador e a parte fixa que não muda
    const diario = operacoes.nth(0);
    await diario.getByText("Instruções para a IA").click();
    await expect(diario.getByLabel("Instruções: Redigir o diário")).not.toHaveValue("");
    await expect(diario.getByText(/de 4\.000 caracteres$/)).toBeVisible();
    await expect(diario.getByText("O sistema acrescenta sempre (não muda):")).toBeVisible();
    await expect(page.getByRole("button", { name: "Salvar configuração da IA" })).toBeEnabled();
    await semRolagemLateral(page);
  });

  test("contas: filtros por papel, busca e vazio; titular e equipe têm menu ⋮, superadmin não", async () => {
    await abaDaGestao(page, "Contas");
    const contas = painelContas(page);
    await expect(contas.locator(".filter-tabs button.active")).toHaveCount(1);

    await contas.getByLabel("Buscar usuário").fill("carla");
    await expect(contas.locator(".user-table > div")).toHaveCount(1);
    await expect(contas.locator(".user-table > div")).toContainText(MARIANA_ESCRITORIO);
    await expect(page.getByRole("button", { name: /^Mais detalhes: Carla/ })).toBeVisible();

    await contas.getByLabel("Buscar usuário").fill("gestão rtquimico");
    await expect(contas.locator(".user-table > div")).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Mais detalhes: Gestão RTQuímico" })).toHaveCount(0);

    await contas.getByLabel("Buscar usuário").fill("zzz-ninguem");
    await expect(contas.getByText("Nenhum usuário encontrado.")).toBeVisible();
    await contas.getByLabel("Buscar usuário").fill("");

    const abaExcluidos = contas.getByRole("button", { name: "Excluídos", exact: true });
    await abaExcluidos.click();
    await expect(abaExcluidos).toHaveAttribute("aria-pressed", "true");
    await contas.locator(".filter-tabs button").first().click();
  });

  test("acessibilidade: todo botão tem nome, todo campo tem rótulo e o modal é anunciado pelo título", async () => {
    const semNome = await page.locator("main button, main input, main select").evaluateAll((els) =>
      els.filter((el) => {
        const e = el as HTMLElement;
        if (e.offsetParent === null) return false;
        const rotulo = e.getAttribute("aria-label") || e.textContent?.trim() || (e as HTMLInputElement).labels?.[0]?.textContent?.trim();
        return !rotulo;
      }).map((el) => el.outerHTML.slice(0, 80)));
    expect(semNome).toEqual([]);

    await painelClientes(page).getByRole("button", { name: "Novo cliente" }).click();
    await expect(page.getByRole("dialog", { name: "Novo cliente" })).toBeVisible();
  });
});

test.describe("celular (390×844)", () => {
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await novaPagina(browser);
    await page.setViewportSize({ width: 390, height: 844 });
    await abrirComoSuperadmin(page);
  });
  test.afterAll(async () => { await page.context().close(); });

  test("a tela cabe na largura, com os clientes, o botão de novo cliente e o menu ⋮ à mão", async () => {
    await semRolagemLateral(page);
    await expect(painelClientes(page).getByRole("button", { name: "Novo cliente" })).toBeInViewport();
    await linhaCliente(page, MARIANA_ESCRITORIO).scrollIntoViewIfNeeded();
    const botao = page.getByRole("button", { name: `Mais detalhes: ${MARIANA_ESCRITORIO}`, exact: true });
    await expect(botao).toBeInViewport();
    const caixa = await botao.boundingBox();
    expect(caixa!.width, "área de toque do ⋮").toBeGreaterThanOrEqual(32);
    expect(caixa!.height, "área de toque do ⋮").toBeGreaterThanOrEqual(32);

    await botao.click();
    const menu = await page.getByRole("menu").boundingBox();
    expect(menu!.x).toBeGreaterThanOrEqual(0);
    expect(menu!.x + menu!.width, "o menu não sai da tela").toBeLessThanOrEqual(390);
    await page.keyboard.press("Escape");
  });

  test("a ficha ocupa a tela sem vazar e o miolo rola até os pagamentos", async () => {
    await linhaCliente(page, MARIANA_ESCRITORIO).locator(".cliente-nome").click();
    const ficha = page.getByRole("dialog");
    const caixa = await ficha.boundingBox();
    expect(caixa!.x).toBeGreaterThanOrEqual(0);
    expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(390);
    await expect(ficha.getByRole("button", { name: "Fechar" })).toBeInViewport();

    const pagamentos = ficha.getByRole("heading", { name: "Pagamentos na Kiwify" });
    await pagamentos.scrollIntoViewIfNeeded();
    await expect(pagamentos).toBeInViewport();
    await semRolagemLateral(page);
    await ficha.getByRole("button", { name: "Fechar" }).click();
  });

  test("o formulário de novo cliente cabe na tela e os botões ficam visíveis", async () => {
    await painelClientes(page).getByRole("button", { name: "Novo cliente" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal.getByLabel("Nome do químico titular")).toBeInViewport();
    const criar = modal.getByRole("button", { name: "Criar cliente" });
    await criar.scrollIntoViewIfNeeded();
    await expect(criar).toBeInViewport();
    await expect(modal.getByRole("button", { name: "Cancelar" })).toBeInViewport();
    await semRolagemLateral(page);
    await modal.getByRole("button", { name: "Cancelar" }).click();
  });
});
