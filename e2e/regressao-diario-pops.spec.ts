// Regressão do Diário técnico e da Biblioteca de POPs pela tela, num escritório descartável (criarEscritorioE2E).
// Diário: sem RT o modal pede para cadastrar uma; com RT (criada pelo banco), registrar ação com empresa, categoria,
// descrição obrigatória e anexo (tipo e tamanho validados), aparecer no topo, persistir ao recarregar, abrir o anexo
// por link assinado, buscar, filtrar por período e exportar o relatório para imprimir. O diário não tem edição nem
// exclusão de registro (é prova da atuação): a data da atuação pode ser no passado, nunca no futuro, e quem registrou
// em outro dia vê "Registrado em" (RTQ-23); errou, acrescenta uma correção pelo menu ⋮, que fica abaixo do original,
// não muda o original e sai no relatório (RTQ-20).
// POPs: os 15 modelos prontos por seção, filtro por seção e busca, abrir o procedimento com as fontes, personalizar
// um modelo (vira POP do escritório), editar no lugar sem duplicar e persistir. Não há exclusão de POP na tela.
// Em todo teste: nenhum erro de JavaScript na página; modais fecham com Esc, Cancelar, Fechar e clique fora sem gravar.
import { expect, test, type Page } from "@playwright/test";
import { aviso, entrar, irParaConsulta, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let esc: EscritorioE2E;
let db: Awaited<ReturnType<typeof bancoComo>>;
let page: Page;
const erros: string[] = [];
const marca = Date.now().toString(36);
const ALFA = `E2E Indústria Alfa ${marca}`;
const BETA = `E2E Laboratório Beta ${marca}`;
const rtIds: Record<string, string> = {};

const hoje = () => new Date().toLocaleDateString("sv-SE");
const emDias = (n: number) => new Date(Date.now() + n * 86_400_000).toLocaleDateString("sv-SE");

const PNG_1PX = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const PDF_MINIMO = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 0/Kids[]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

const menu = (p: Page) => p.locator(".sidebar");
const dialogo = (p: Page) => p.getByRole("dialog");
const timeline = (p: Page) => p.locator(".timeline .timeline-item");
const contarAcoes = async () => (await db.from("technical_actions").select("id", { count: "exact", head: true }).eq("tenant_id", esc.tenantId)).count ?? 0;
const popsDoEscritorio = async () => (await db.from("sop_templates").select("id, title, segment, content").eq("tenant_id", esc.tenantId)).data ?? [];

async function abrirDiario() {
  // O item do menu é "Diário e agenda": abre o calendário (/agenda) e a visão "Diário técnico" leva a /diario
  await menu(page).getByRole("button", { name: "Diário e agenda" }).click();
  await expect(page).toHaveURL(/\/agenda$/);
  await page.getByRole("tablist", { name: "Diário e agenda" }).getByRole("tab", { name: "Diário técnico" }).click();
  await expect(page).toHaveURL(/\/diario$/);
  await expect(page.locator(".loading-strip")).toHaveCount(0);
}

async function abrirPops() {
  await irParaConsulta(page, "Biblioteca de POPs"); // vive no grupo "Consulta", recolhido por padrão
  await expect(page).toHaveURL(/\/pops$/);
  await expect(page.locator(".pop-folha").first()).toBeVisible();
}

const abrirRegistrar = async () => {
  await page.locator(".page-heading").getByRole("button", { name: "Registrar ação" }).click();
  await expect(dialogo(page).getByRole("heading", { name: "Registrar ação técnica" })).toBeVisible();
};

const novaRt = (empresa: string, cnpj: string) => ({
  tenant_id: esc.tenantId,
  user_id: esc.userId,
  company_name: empresa,
  company_cnpj: cnpj,
  document_type: "TRT",
  start_date: hoje(),
  end_date: emDias(200),
  status: "active",
  crq_region: "CRQ-IV",
});

test.beforeAll(async ({ browser }) => {
  esc = await criarEscritorioE2E("Diario");
  db = await bancoComo(esc.email);
  page = await novaPagina(browser);
  await page.setViewportSize({ width: 1440, height: 900 });
  page.on("pageerror", (e) => erros.push(e.message));
  await entrar(page, esc.email);
});

test.afterEach(async () => {
  expect(erros, "nenhum erro de JavaScript na página").toEqual([]);
});

test.afterAll(async () => {
  // Rede de segurança: o escritório descartável sai inteiro (RTs, diário, POPs e anexos no storage)
  try {
    await page?.context().close();
  } finally {
    await esc?.apagar();
  }
});

test.describe("Diário técnico", () => {
  test("sem RT cadastrada, o diário está vazio e o modal pede para cadastrar uma RT antes de salvar", async () => {
    await abrirDiario();
    await expect(page.getByText("Nenhuma ação registrada ainda.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Exportar relatório (PDF)" })).toBeDisabled();
    await expect(page.locator(".record-count b")).toHaveText("0");

    await abrirRegistrar();
    await expect(dialogo(page).getByLabel("Empresa")).toContainText("Cadastre uma RT primeiro (em Serviços)");
    await expect(dialogo(page).getByRole("button", { name: "Salvar no diário" })).toBeDisabled();
    await dialogo(page).getByRole("button", { name: "Cancelar" }).click();
    await expect(dialogo(page)).toHaveCount(0);
  });

  test("com RTs ativas, o modal lista as empresas e fecha com Esc, Cancelar, Fechar e clique fora sem gravar", async () => {
    for (const [nome, cnpj] of [[ALFA, "11.222.333/0001-81"], [BETA, "45.723.174/0001-10"]]) {
      const { data, error } = await db.from("technical_responsibilities").insert(novaRt(nome, cnpj)).select("id").single();
      expect(error, `RT ${nome}`).toBeNull();
      rtIds[nome] = data!.id;
    }
    await page.reload();
    await expect(page.locator(".loading-strip")).toHaveCount(0);

    const fechamentos: Array<[string, () => Promise<void>]> = [
      ["Esc", () => page.keyboard.press("Escape")],
      ["Cancelar", () => dialogo(page).getByRole("button", { name: "Cancelar" }).click()],
      ["Fechar", () => dialogo(page).getByRole("button", { name: "Fechar" }).click()],
      ["clique fora", () => page.mouse.click(8, 8)],
    ];
    for (const [como, fechar] of fechamentos) {
      await abrirRegistrar();
      // Com clientes cadastrados (a RT cria o cliente), o modal pergunta Cliente e "Sobre" (RT ou serviço). As RTs chegam logo
      // depois do recarregamento: espera a lista em vez de lê-la na hora.
      await expect.poll(() => dialogo(page).getByRole("combobox", { name: "Cliente", exact: true }).locator("option").allTextContents()).toEqual(expect.arrayContaining([ALFA, BETA]));
      await dialogo(page).getByLabel("Descrição da ação").fill(`Rascunho que não deve ser gravado (${como})`);
      await fechar();
      await expect(dialogo(page), `fechar com ${como}`).toHaveCount(0);
    }
    expect(await contarAcoes()).toBe(0);
    await expect(page.getByText("Nenhuma ação registrada ainda.")).toBeVisible();
  });

  test("a descrição é obrigatória: sem texto o formulário não salva", async () => {
    await abrirRegistrar();
    const descricao = dialogo(page).getByLabel("Descrição da ação");
    await descricao.fill("");
    await dialogo(page).getByRole("button", { name: "Salvar no diário" }).click();
    await expect(dialogo(page)).toBeVisible();
    expect(await descricao.evaluate((el: HTMLTextAreaElement) => el.validity.valueMissing)).toBe(true);
    expect(await contarAcoes()).toBe(0);
    await page.keyboard.press("Escape");
  });

  test("anexo de tipo errado ou acima de 10 MB é recusado com aviso; PDF e PNG entram na lista e podem ser removidos", async () => {
    await abrirRegistrar();
    const arquivo = dialogo(page).locator('input[type="file"]');
    await arquivo.setInputFiles({ name: "nota.txt", mimeType: "text/plain", buffer: Buffer.from("texto") });
    await expect(dialogo(page).getByRole("alert")).toHaveText("nota.txt: use PDF, JPG ou PNG.");
    await expect(dialogo(page).locator(".anexos-lista li")).toHaveCount(0);

    await arquivo.setInputFiles({ name: "grande.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(10 * 1024 * 1024 + 1, 0x20) });
    await expect(dialogo(page).getByRole("alert")).toHaveText("grande.pdf passa de 10 MB.");
    await expect(dialogo(page).locator(".anexos-lista li")).toHaveCount(0);

    await arquivo.setInputFiles([
      { name: "foto.png", mimeType: "image/png", buffer: PNG_1PX },
      { name: "laudo.pdf", mimeType: "application/pdf", buffer: PDF_MINIMO },
    ]);
    await expect(dialogo(page).getByRole("alert")).toHaveCount(0);
    await expect(dialogo(page).locator(".anexos-lista li")).toHaveCount(2);
    await dialogo(page).getByRole("button", { name: "Remover laudo.pdf" }).click();
    await expect(dialogo(page).locator(".anexos-lista li")).toHaveCount(1);
    await expect(dialogo(page).locator(".anexos-lista")).toContainText("foto.png");
    await page.keyboard.press("Escape");
    expect(await contarAcoes()).toBe(0);
  });

  test("registra a ação com empresa, categoria, descrição e foto: aparece no topo e grava no banco com o anexo no storage", async () => {
    await abrirRegistrar();
    await dialogo(page).getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: BETA });
    await expect(dialogo(page).getByRole("combobox", { name: "Sobre", exact: true }).locator("option:checked")).toContainText("RT: TRT"); // já vem a RT do cliente
    await dialogo(page).getByLabel("Categoria").selectOption("Coleta");
    await dialogo(page).getByLabel("Descrição da ação").fill(`Coleta de efluente na saída da ETE ${marca}, frascos preservados e lacrados.`);
    await dialogo(page).locator('input[type="file"]').setInputFiles({ name: "foto-coleta.png", mimeType: "image/png", buffer: PNG_1PX });
    await dialogo(page).getByRole("button", { name: "Salvar no diário" }).click();

    await expect(aviso(page)).toContainText("Ação técnica registrada no diário.");
    await expect(dialogo(page)).toHaveCount(0);
    const primeiro = timeline(page).first();
    await expect(primeiro.locator("h3")).toHaveText(BETA);
    await expect(primeiro.locator(".category")).toHaveText("Coleta");
    await expect(primeiro.getByRole("button", { name: "foto-coleta.png" })).toBeVisible();

    const { data } = await db.from("technical_actions").select("rt_id, category, description, attachments").eq("tenant_id", esc.tenantId);
    expect(data).toHaveLength(1);
    expect(data![0].rt_id).toBe(rtIds[BETA]);
    expect(data![0].category).toBe("coleta");
    const anexos = data![0].attachments as Array<{ path: string; name: string; type: string }>;
    expect(anexos).toHaveLength(1);
    expect(anexos[0].name).toBe("foto-coleta.png");
    expect(anexos[0].type).toBe("image/png");
    expect(anexos[0].path.startsWith(`${esc.tenantId}/diario/`)).toBe(true);
    const { data: noStorage } = await db.storage.from("documentos").list(`${esc.tenantId}/diario`);
    expect((noStorage ?? []).map((o) => `${esc.tenantId}/diario/${o.name}`)).toContain(anexos[0].path);
  });

  test("registra uma segunda ação sem anexo e ela entra no topo da linha do tempo", async () => {
    await abrirRegistrar();
    await dialogo(page).getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: ALFA });
    await dialogo(page).getByLabel("Categoria").selectOption("Orientação");
    await dialogo(page).getByLabel("Descrição da ação").fill(`Orientação sobre rotulagem de frascos secundários ${marca}.`);
    await dialogo(page).getByRole("button", { name: "Salvar no diário" }).click();
    await expect(aviso(page)).toContainText("Ação técnica registrada no diário.");
    await expect(timeline(page)).toHaveCount(2);
    await expect(timeline(page).first().locator("h3")).toHaveText(ALFA);
    await expect(timeline(page).first().locator(".evidence")).toHaveCount(0);
    expect(await contarAcoes()).toBe(2);
    await expect(page.locator(".record-count b")).toHaveText("2");
  });

  test("os registros continuam depois de recarregar e o anexo abre por link assinado do storage", async () => {
    await page.reload();
    await expect(page.locator(".loading-strip")).toHaveCount(0);
    await expect(timeline(page)).toHaveCount(2);
    await expect(timeline(page).filter({ hasText: BETA })).toContainText(`Coleta de efluente na saída da ETE ${marca}`);

    const abriu = page.waitForEvent("popup");
    await timeline(page).filter({ hasText: BETA }).getByRole("button", { name: "foto-coleta.png" }).click();
    const aba = await abriu;
    await aba.waitForURL(/\/storage\/v1\/object\/sign\/documentos\//);
    await aba.close();
  });

  test("a busca e o período filtram a linha do tempo e o contador dos últimos 30 dias ignora registro antigo", async () => {
    // Registro antigo (200 dias) entra pelo banco, como se tivesse sido registrado naquele dia
    const { error } = await db.from("technical_actions").insert({ tenant_id: esc.tenantId, rt_id: rtIds[ALFA], category: "visita", description: `Visita antiga ${marca}`, action_date: new Date(Date.now() - 200 * 86_400_000).toISOString() });
    expect(error).toBeNull();
    await page.reload();
    await expect(page.locator(".loading-strip")).toHaveCount(0);
    await expect(timeline(page)).toHaveCount(3);
    await expect(page.locator(".record-count b")).toHaveText("2");

    const busca = page.getByLabel("Buscar no diário");
    await busca.fill("beta");
    await expect(timeline(page)).toHaveCount(1);
    await expect(timeline(page).first().locator("h3")).toHaveText(BETA);
    await busca.fill("rotulagem");
    await expect(timeline(page)).toHaveCount(1);
    await expect(timeline(page).first().locator("h3")).toHaveText(ALFA);
    await busca.fill("nada-disso-existe");
    await expect(timeline(page)).toHaveCount(0);
    await expect(page.getByText("Nenhum registro com esse filtro.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Exportar relatório (PDF)" })).toBeDisabled();
    await busca.fill("");

    const periodo = page.getByLabel("Período");
    await periodo.selectOption({ label: "Últimos 30 dias" });
    await expect(timeline(page)).toHaveCount(2);
    await periodo.selectOption({ label: "Últimos 90 dias" });
    await expect(timeline(page)).toHaveCount(2);
    await periodo.selectOption({ label: "Últimos 12 meses" });
    await expect(timeline(page)).toHaveCount(3);
    await periodo.selectOption({ label: "Todo o histórico" });
    await expect(timeline(page)).toHaveCount(3);
  });

  test("exportar abre o relatório para imprimir só com o que está filtrado", async () => {
    await page.getByLabel("Buscar no diário").fill("beta");
    const abriu = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Exportar relatório (PDF)" }).click();
    const relatorio = await abriu;
    await expect(relatorio.locator("h1")).toHaveText("Diário técnico");
    await expect(relatorio.locator(".meta")).toContainText('busca "beta"');
    await expect(relatorio.locator(".meta")).toContainText("1 registros");
    await expect(relatorio.locator("article")).toHaveCount(1);
    await expect(relatorio.locator("article")).toContainText(BETA);
    await expect(relatorio.locator("article small")).toContainText("Evidências: foto-coleta.png");
    await relatorio.close();
    await page.getByLabel("Buscar no diário").fill("");
  });

  test("data da atuação no futuro é recusada na tela, sem gravar", async () => {
    const antes = await contarAcoes();
    await abrirRegistrar();
    await dialogo(page).getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: ALFA });
    await dialogo(page).getByLabel("Descrição da ação").fill(`Visita que ainda não aconteceu ${marca}.`);
    // O campo tem máximo (agora); o preenchimento direto passa por cima, e a regra da tela segura
    await dialogo(page).getByLabel("Data da atuação").evaluate((el) => el.removeAttribute("max"));
    await dialogo(page).getByLabel("Data da atuação").fill(`${emDias(2)}T10:00`);
    await dialogo(page).getByRole("button", { name: "Salvar no diário" }).click();
    await expect(dialogo(page).getByRole("alert")).toHaveText("A data da atuação não pode ser no futuro.");
    expect(await contarAcoes()).toBe(antes);
    await dialogo(page).getByRole("button", { name: "Cancelar" }).click();
  });

  test("visita de ontem anotada hoje: entra no dia dela, com Registrado em, e o banco grava a hora real do registro", async () => {
    const ontem = emDias(-1);
    await abrirRegistrar();
    await dialogo(page).getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: ALFA });
    await dialogo(page).getByLabel("Categoria").selectOption("Visita técnica");
    await dialogo(page).getByLabel("Data da atuação").fill(`${ontem}T14:30`);
    await dialogo(page).getByLabel("Descrição da ação").fill(`Visita de ontem anotada hoje ${marca}.`);
    await dialogo(page).getByRole("button", { name: "Salvar no diário" }).click();
    await expect(aviso(page)).toContainText("Ação técnica registrada no diário.");

    const item = timeline(page).filter({ hasText: `Visita de ontem anotada hoje ${marca}` });
    await expect(item.locator(".registrado-em")).toContainText("Registrado em");
    // Os dois de hoje ficam acima; o de ontem vem depois deles
    await expect(timeline(page).nth(2)).toContainText(`Visita de ontem anotada hoje ${marca}`);

    const { data } = await db.from("technical_actions").select("action_date, created_at").eq("tenant_id", esc.tenantId).like("description", "Visita de ontem%");
    expect(new Date(data![0].action_date).toLocaleDateString("sv-SE")).toBe(ontem);
    expect(Date.now() - new Date(data![0].created_at).getTime()).toBeLessThan(5 * 60_000);
  });

  test("acrescentar correção pelo menu ⋮: fica abaixo do original, o original não muda e o banco liga os dois", async () => {
    const original = timeline(page).filter({ hasText: BETA });
    await original.getByRole("button", { name: /^Mais detalhes: Coleta/ }).click();
    await page.getByRole("menuitem", { name: "Acrescentar correção" }).click();
    await expect(dialogo(page).getByRole("heading", { name: "Acrescentar correção" })).toBeVisible();
    await expect(dialogo(page).locator(".correcao-original")).toContainText(`Coleta de efluente na saída da ETE ${marca}`);
    await expect(dialogo(page).getByRole("button", { name: "Salvar correção" })).toBeDisabled();
    await dialogo(page).getByLabel("Correção").fill(`Os frascos foram preservados em gelo, não lacrados ${marca}.`);
    await dialogo(page).getByRole("button", { name: "Salvar correção" }).click();
    await expect(aviso(page)).toContainText("Correção registrada no diário.");
    await expect(dialogo(page)).toHaveCount(0);

    await expect(timeline(page)).toHaveCount(4); // a correção não vira item novo da linha do tempo
    await expect(original.locator(".correcoes li")).toHaveCount(1);
    await expect(original.locator(".correcoes li")).toContainText("Correção do registro de");
    await expect(original.locator(".correcoes li")).toContainText(`preservados em gelo, não lacrados ${marca}`);
    await expect(original.locator(".timeline-card > p")).toContainText(`Coleta de efluente na saída da ETE ${marca}, frascos preservados e lacrados.`);

    const { data } = await db.from("technical_actions").select("id, rt_id, client_id, category, description, corrects_id").eq("tenant_id", esc.tenantId).not("corrects_id", "is", null);
    expect(data).toHaveLength(1);
    const { data: orig } = await db.from("technical_actions").select("id, rt_id, client_id, description").eq("id", data![0].corrects_id).single();
    expect(orig!.description).toBe(`Coleta de efluente na saída da ETE ${marca}, frascos preservados e lacrados.`);
    expect([data![0].rt_id, data![0].client_id, data![0].category]).toEqual([orig!.rt_id, orig!.client_id, "coleta"]);

    // Continua depois de recarregar, e a busca acha o registro pelo texto da correção
    await page.reload();
    await expect(page.locator(".loading-strip")).toHaveCount(0);
    await expect(timeline(page).filter({ hasText: BETA }).locator(".correcoes li")).toHaveCount(1);
    await page.getByLabel("Buscar no diário").fill("em gelo");
    await expect(timeline(page)).toHaveCount(1);
    await expect(timeline(page).first().locator("h3")).toHaveText(BETA);
  });

  test("o relatório leva a correção junto, abaixo do registro original", async () => {
    const abriu = page.waitForEvent("popup");
    await page.getByRole("button", { name: "Exportar relatório (PDF)" }).click();
    const relatorio = await abriu;
    await expect(relatorio.locator("article")).toHaveCount(1);
    await expect(relatorio.locator("article .correcao")).toContainText("Correção do registro de");
    await expect(relatorio.locator("article .correcao")).toContainText(`preservados em gelo, não lacrados ${marca}`);
    await relatorio.close();
    await page.getByLabel("Buscar no diário").fill("");
  });
});

test.describe("Biblioteca de POPs", () => {
  const nav = () => page.getByRole("navigation", { name: "Seções da biblioteca" });
  const secao = (nome: string) => nav().getByRole("button", { name: new RegExp(`^${nome}\\s*\\d+$`) });
  const folhas = () => page.locator(".pop-folha");
  const MODELO = "Calibração e verificação de pHmetro";
  let tituloPop = `E2E POP pHmetro ${marca}`;

  test("abre com os 15 modelos prontos nas seções e o escritório começa sem POP próprio", async () => {
    await abrirPops();
    await expect(secao("Todas").locator("b")).toHaveText("15");
    await expect(folhas()).toHaveCount(15);
    await expect(secao("Do meu escritório").locator("b")).toHaveText("0");
    await secao("Do meu escritório").click();
    await expect(folhas()).toHaveCount(0);
    await expect(page.getByText("O escritório ainda não tem POPs.", { exact: false })).toBeVisible();
    await secao("Todas").click();
  });

  test("filtra por seção e pela busca (nome, assunto ou norma)", async () => {
    await secao("Laboratório").click();
    await expect(folhas()).toHaveCount(3);
    for (const s of await folhas().locator(".pop-folha-secao").allTextContents()) expect(s).toBe("Laboratório");

    const busca = page.getByLabel("Buscar POP");
    await busca.fill("phmetro");
    await expect(folhas()).toHaveCount(1);
    await expect(folhas().first().locator("b")).toHaveText(MODELO);
    await busca.fill("termo-que-nao-existe-xyz");
    await expect(folhas()).toHaveCount(0);
    await expect(page.getByText("Nenhum POP com esse termo.")).toBeVisible();
    await busca.fill("");
    await secao("Todas").click();
    await expect(folhas()).toHaveCount(15);
  });

  test("abrir um modelo mostra o procedimento, as fontes oficiais e o botão Usar este modelo; clicar de novo fecha", async () => {
    const folha = folhas().filter({ hasText: MODELO });
    const topo = folha.locator(".pop-folha-topo");
    await expect(topo).toContainText("3 fontes oficiais");
    await topo.click();
    await expect(topo).toHaveAttribute("aria-expanded", "true");
    await expect(folha.locator(".pop-texto")).toBeVisible();
    await expect(folha.getByRole("heading", { name: "Fontes de referência" })).toBeVisible();
    await expect(folha.locator(".pop-fontes li")).toHaveCount(3);
    await expect(folha.getByRole("button", { name: "Usar este modelo" })).toBeVisible();
    await topo.click();
    await expect(topo).toHaveAttribute("aria-expanded", "false");
    await expect(folha.locator(".pop-texto")).toHaveCount(0);
  });

  test("o modal Personalizar POP lista as empresas e fecha com Esc, Cancelar e Fechar sem gravar; título é obrigatório", async () => {
    const folha = folhas().filter({ hasText: MODELO });
    await folha.locator(".pop-folha-topo").click();
    for (const fechar of [() => page.keyboard.press("Escape"), () => dialogo(page).getByRole("button", { name: "Cancelar" }).click(), () => dialogo(page).getByRole("button", { name: "Fechar" }).click()]) {
      await folha.getByRole("button", { name: "Usar este modelo" }).click();
      await expect(dialogo(page).getByRole("heading", { name: "Personalizar POP" })).toBeVisible();
      // As RTs chegam logo depois do recarregamento: espera a lista em vez de lê-la na hora
      await expect.poll(() => dialogo(page).getByLabel("Empresa").locator("option").allTextContents()).toEqual(expect.arrayContaining([ALFA, BETA]));
      await expect(dialogo(page).getByLabel("Título")).toHaveValue(MODELO);
      await dialogo(page).getByLabel("Título").fill("não deve gravar");
      await fechar();
      await expect(dialogo(page)).toHaveCount(0);
    }

    await folha.getByRole("button", { name: "Usar este modelo" }).click();
    await dialogo(page).getByLabel("Título").fill("");
    await dialogo(page).getByRole("button", { name: "Salvar na biblioteca" }).click();
    await expect(dialogo(page)).toBeVisible();
    expect(await dialogo(page).getByLabel("Título").evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    await page.keyboard.press("Escape");
    expect(await popsDoEscritorio()).toHaveLength(0);
  });

  test("usar um modelo e salvar cria o POP do escritório com o título e o texto editados", async () => {
    const folha = folhas().filter({ hasText: MODELO });
    await folha.getByRole("button", { name: "Usar este modelo" }).click();
    await dialogo(page).getByLabel("Empresa").selectOption({ label: BETA });
    await dialogo(page).getByLabel("Título").fill(tituloPop);
    const conteudo = dialogo(page).getByLabel("Conteúdo");
    await conteudo.fill(`${await conteudo.inputValue()}\n\nOBSERVAÇÕES DA EMPRESA\n- pHmetro de bancada ${marca}`);
    await dialogo(page).getByRole("button", { name: "Salvar na biblioteca" }).click();

    await expect(aviso(page)).toContainText('POP salvo em "Do meu escritório".');
    await expect(dialogo(page)).toHaveCount(0);
    await expect(secao("Do meu escritório").locator("b")).toHaveText("1");
    await expect(secao("Todas").locator("b")).toHaveText("16");

    const pops = await popsDoEscritorio();
    expect(pops).toHaveLength(1);
    expect(pops[0].title).toBe(tituloPop);
    expect(pops[0].segment).toBe("Laboratório");
    expect(pops[0].content).toContain(`pHmetro de bancada ${marca}`);
  });

  test("editar o POP do escritório atualiza no lugar, sem duplicar", async () => {
    await secao("Do meu escritório").click();
    await expect(folhas()).toHaveCount(1);
    const folha = folhas().first();
    await expect(folha.locator(".pop-folha-secao")).toHaveText("Do meu escritório");
    await folha.locator(".pop-folha-topo").click();
    await expect(folha.getByText("Observações da empresa")).toBeVisible();
    await folha.getByRole("button", { name: "Abrir e editar" }).click();
    await expect(dialogo(page).getByRole("heading", { name: "POP do escritório" })).toBeVisible();
    await expect(dialogo(page).getByRole("combobox", { name: /^Empresa/ })).toHaveCount(0);

    tituloPop = `${tituloPop} rev. 2`;
    await dialogo(page).getByLabel("Título").fill(tituloPop);
    await dialogo(page).getByRole("button", { name: "Salvar na biblioteca" }).click();
    await expect(aviso(page)).toContainText('POP salvo em "Do meu escritório".');
    await expect(folhas()).toHaveCount(1);
    await expect(folhas().first().locator("b")).toHaveText(tituloPop);

    const pops = await popsDoEscritorio();
    expect(pops).toHaveLength(1);
    expect(pops[0].title).toBe(tituloPop);
  });

  test("o POP do escritório continua depois de recarregar e a busca o encontra", async () => {
    await page.reload();
    await expect(page).toHaveURL(/\/pops$/);
    await expect(page.locator(".pop-folha").first()).toBeVisible();
    await page.getByLabel("Buscar POP").fill(marca);
    await expect(folhas()).toHaveCount(1);
    await expect(folhas().first().locator("b")).toHaveText(tituloPop);
    await expect(folhas().first().locator(".pop-folha-secao")).toHaveText("Do meu escritório");
  });
});
