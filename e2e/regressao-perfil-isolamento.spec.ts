// Regressão de Perfil e configurações, Assinatura, saída da conta e isolamento entre escritórios.
//
// Perfil (escritório descartável "Perfil"): o titular edita nome, CRQ, estado e regime, recarrega e vê tudo salvo (e no
// banco); envia e remove a foto (imagem gerada em memória); baixa a cópia dos dados (LGPD) sem falhas; vê o teste grátis
// com a data e o botão de assinar (sem abrir o checkout da Kiwify); sai da conta e a rota protegida pede login de novo.
// Trocar a senha: o painel não tem "alterar senha" no perfil; sem e-mail (o SMTP do Auth local é real), o caminho que o
// produto oferece é a gestão gerar uma senha temporária e o titular trocar no login. Depois disso a nova senha entra e a
// antiga é recusada. A exclusão de conta é só um e-mail pronto (mailto): o teste confere o link e não clica.
//
// Isolamento (escritórios descartáveis "IsoA" e "IsoB"): uma RT criada no A (pela API, com o login do titular do A) não
// aparece para o titular do B na tela, na busca nem na cópia dos dados, e pela API o B não lê, não altera, não apaga e
// não grava no escritório do A. Todos os escritórios são apagados no fim (afterAll), mesmo se um teste parar no meio.
import { readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { abaDaGestao, acaoDoMenu, aviso, entrar, novaPagina, preencherLogin, SENHA_SEED, SUPERADMIN } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

const marca = Date.now().toString(36);
let errosJs: string[] = [];

async function pagina(browser: Browser) {
  const page = await novaPagina(browser);
  page.on("pageerror", (e) => errosJs.push(`${page.url()}: ${e.message}`));
  return page;
}

async function menuConta(page: Page) {
  await page.locator(".profile-button").click();
  return page.locator(".menu-conta-painel");
}

/** Clica em "Baixar meus dados" e devolve o JSON baixado. */
async function baixarMeusDados(page: Page) {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar meus dados" }).click();
  const arquivo = await download;
  expect(arquivo.suggestedFilename()).toMatch(/^rtquimico-meus-dados-\d{4}-\d{2}-\d{2}\.json$/);
  const texto = readFileSync((await arquivo.path())!, "utf8");
  await expect(aviso(page)).toContainText("Cópia dos seus dados baixada.");
  return { texto, dados: JSON.parse(texto) as Record<string, unknown> };
}

/** PNG 8x8 de uma cor só, montado em memória (sem arquivo no disco). */
function pngDeTeste() {
  const crc = (buf: Buffer) => {
    let c = ~0;
    for (const byte of buf) { c ^= byte; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
    return (~c) >>> 0;
  };
  const bloco = (tipo: string, dados: Buffer) => {
    const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
    const tam = Buffer.alloc(4); tam.writeUInt32BE(dados.length);
    const fim = Buffer.alloc(4); fim.writeUInt32BE(crc(corpo));
    return Buffer.concat([tam, corpo, fim]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(8, 0); ihdr.writeUInt32BE(8, 4); ihdr[8] = 8; ihdr[9] = 2; // 8x8, RGB 8 bits
  const linhas = Buffer.concat(Array.from({ length: 8 }, () => Buffer.from([0, ...Array.from({ length: 8 }, () => [200, 30, 60]).flat()])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco("IHDR", ihdr), bloco("IDAT", deflateSync(linhas)), bloco("IEND", Buffer.alloc(0))]);
}
const FOTO_PNG = pngDeTeste();

test.afterEach(() => {
  const erros = errosJs;
  errosJs = [];
  expect(erros, "erros de JavaScript na página").toEqual([]);
});

test.describe("Perfil, assinatura e saída da conta", () => {
  test.describe.configure({ mode: "serial" });
  let esc: EscritorioE2E;
  let page: Page;
  const novoNome = `E2E Química Editada ${marca}`;

  test.beforeAll(async ({ browser }) => {
    esc = await criarEscritorioE2E("Perfil");
    page = await pagina(browser);
    await entrar(page, esc.email);
  });

  test.afterAll(async () => {
    await esc?.apagar();
    await page?.context().close().catch(() => undefined);
  });

  test("titular edita nome, CRQ, estado e regime; depois de recarregar continua tudo salvo", async () => {
    // Sem CRQ, o painel avisa e leva ao perfil
    await expect(page).toHaveURL(/\/painel$/);
    await page.getByRole("button", { name: /Falta o seu número do CRQ/ }).click();
    await expect(page).toHaveURL(/\/configuracoes$/);
    await expect(page.getByLabel("E-mail")).toBeDisabled();
    await expect(page.getByLabel("E-mail")).toHaveValue(esc.email);

    await page.getByLabel("Nome completo").fill(novoNome);
    await page.getByLabel("Número CRQ").fill("04123456");
    await page.getByLabel("Estado do registro").fill("sp");
    await page.getByLabel("Como você recebe pela RT").selectOption("pj");
    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(aviso(page)).toContainText("Alterações salvas.");

    await page.reload();
    await expect(page.getByLabel("Nome completo")).toHaveValue(novoNome);
    await expect(page.getByLabel("Número CRQ")).toHaveValue("04123456");
    await expect(page.getByLabel("Estado do registro")).toHaveValue("SP");
    await expect(page.getByLabel("Como você recebe pela RT")).toHaveValue("pj");
    await expect(page.locator(".profile-card h2")).toHaveText(novoNome);
    await expect(page.locator(".profile-card")).toContainText("CRQ 04123456");
    await expect(page.locator(".profile-button")).toContainText(novoNome);
    await expect(page.locator(".profile-button")).toContainText("CRQ 04123456");

    const db = await bancoComo(esc.email);
    const { data } = await db.from("profiles").select("name, crq_number, crq_state, tax_regime").eq("id", esc.userId).single();
    expect(data).toEqual({ name: novoNome, crq_number: "04123456", crq_state: "SP", tax_regime: "pj" });

    // Com o CRQ informado, o aviso some do painel
    await page.goto("/painel");
    await expect(page.locator(".app-shell")).toBeVisible();
    await expect(page.getByRole("button", { name: /Falta o seu número do CRQ/ })).toHaveCount(0);
  });

  test("foto do perfil: envia, aparece no perfil e no topo; arquivo que não é imagem é recusado; remover volta às iniciais", async () => {
    await (await menuConta(page)).getByRole("menuitem", { name: "Perfil e configurações" }).click();
    await expect(page).toHaveURL(/\/configuracoes$/);
    const entrada = page.locator('.profile-card input[type="file"]');

    await entrada.setInputFiles({ name: "notas.txt", mimeType: "text/plain", buffer: Buffer.from("não é foto") });
    await expect(aviso(page)).toContainText("Use uma foto em JPG, PNG ou WebP.");
    await expect(page.locator(".profile-card .avatar img")).toHaveCount(0);

    await entrada.setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: FOTO_PNG });
    await expect(aviso(page)).toContainText("Foto do perfil atualizada.");
    await expect(page.locator(".profile-card .avatar img")).toBeVisible();
    await expect(page.locator(".profile-button .avatar img")).toBeVisible();
    const db = await bancoComo(esc.email);
    const { data: comFoto } = await db.from("profiles").select("avatar_url").eq("id", esc.userId).single();
    expect(comFoto?.avatar_url).toContain(`/fotos/${esc.userId}/foto.jpg`);
    // A foto pública abre de verdade
    expect((await fetch(comFoto!.avatar_url!)).status).toBe(200);

    await page.reload();
    await expect(page.locator(".profile-card .avatar img")).toBeVisible();
    await page.getByRole("button", { name: "Remover foto" }).click();
    await expect(aviso(page)).toContainText("Foto removida.");
    await expect(page.locator(".profile-card .avatar img")).toHaveCount(0);
    const { data: semFoto } = await db.from("profiles").select("avatar_url").eq("id", esc.userId).single();
    expect(semFoto?.avatar_url).toBeNull();
  });

  test("Privacidade e dados: a cópia dos dados sai em JSON, completa e da conta certa; excluir é só um e-mail pronto", async () => {
    await page.goto("/configuracoes");
    const { dados } = await baixarMeusDados(page);
    expect(dados.conta).toBe(esc.email);
    expect(dados.nao_exportado, "tabelas que falharam na exportação").toBeUndefined();
    expect(JSON.stringify(dados)).toContain(novoNome);

    const excluir = page.getByRole("link", { name: "Pedir exclusão da conta" });
    await expect(excluir).toHaveAttribute("href", /^mailto:/);
    const href = decodeURIComponent((await excluir.getAttribute("href")) ?? "");
    expect(href).toContain(`E-mail da conta: ${esc.email}`);
    expect(href).toContain(esc.tenantId);
    expect(href).toContain("Sou titular do escritório");
  });

  test("Assinatura: titular em teste grátis vê a situação, a data do fim do teste e o botão de assinar", async () => {
    const db = await bancoComo(esc.email);
    const { data: tenant } = await db.from("tenants").select("subscription_status, trial_ends_at").eq("id", esc.tenantId).single();
    expect(tenant?.subscription_status).toBe("trial");
    const fimTeste = new Date(tenant!.trial_ends_at!).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

    await page.goto("/painel");
    await expect(page.locator(".faixa-assinatura", { hasText: "Teste grátis" })).toContainText("Assinar agora");
    await (await menuConta(page)).getByRole("menuitem", { name: "Assinatura" }).click();
    await expect(page).toHaveURL(/\/assinatura$/);
    const status = page.locator(".assinatura-status");
    await expect(status.locator("dd").first()).toHaveText("Teste grátis");
    await expect(status).toContainText("Teste grátis até");
    await expect(status).toContainText(fimTeste);
    await expect(status).toContainText(/Teste grátis: (falta 1 dia|faltam \d+ dias)\./);

    // O botão de assinar abre a Kiwify em outra aba: confere o link, sem clicar
    const assinar = page.getByRole("link", { name: /Assinar por R\$ 79,90\/mês/ });
    await expect(assinar).toBeVisible();
    await expect(assinar).toHaveAttribute("target", "_blank");
    expect(await assinar.getAttribute("href")).toMatch(/^https:\/\//);

    await page.getByRole("button", { name: "Já paguei, atualizar" }).click();
    await expect(aviso(page)).toContainText("Situação atualizada.");
    await expect(status.locator("dd").first()).toHaveText("Teste grátis");
  });

  test("sair da conta volta ao site e as rotas do painel pedem login de novo", async () => {
    await (await menuConta(page)).getByRole("menuitem", { name: "Sair da conta" }).click();
    await expect(page).toHaveURL(/localhost:\d+\/$/);
    await expect(page.locator(".app-shell")).toHaveCount(0);

    for (const rota of ["/configuracoes", "/painel", "/equipe", "/assinatura"]) {
      await page.goto(rota);
      await expect(page.locator('input[type="email"]'), `login pedido em ${rota}`).toBeVisible();
      await expect(page.locator(".app-shell")).toHaveCount(0);
    }
    // A sessão não fica guardada no navegador
    const sessao = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("sb-") && k.endsWith("-auth-token")));
    expect(sessao).toEqual([]);

    await entrar(page, esc.email);
    await expect(page.locator(".app-shell")).toBeVisible();
  });

  /** A gestão do produto gera uma senha temporária para o titular (tela Clientes e contas) e devolve a senha. */
  async function senhaTemporariaDaGestao(browser: Browser) {
    const gestao = await pagina(browser);
    await entrar(gestao, SUPERADMIN);
    await abaDaGestao(gestao, "Contas");
    await gestao.getByLabel("Buscar usuário").fill(esc.email);
    await acaoDoMenu(gestao, novoNome, "Gerar senha temporária");
    const temporaria = ((await gestao.getByTestId("senha-temporaria").textContent()) ?? "").trim();
    expect(temporaria).not.toBe("");
    await gestao.getByRole("button", { name: "Pronto" }).click();
    await gestao.context().close();
    return temporaria;
  }

  test("trocar a senha: com a senha temporária da gestão, o titular cria uma nova; a nova entra e a antiga é recusada", async ({ browser }) => {
    test.setTimeout(90_000);
    const novaSenha = "E2e-nova-654321";
    const temporaria = await senhaTemporariaDaGestao(browser);

    const titular = await pagina(browser);
    await preencherLogin(titular, esc.email, temporaria);
    await expect(titular.getByRole("heading", { name: "Troque a senha temporária" })).toBeVisible();
    await titular.getByLabel("Nova senha").fill(novaSenha);
    await titular.getByLabel("Repita a senha").fill(novaSenha);
    await titular.getByRole("button", { name: "Salvar senha e entrar" }).click();
    await expect(aviso(titular)).toContainText("Senha salva.");
    await expect(titular).toHaveURL(/\/painel$/);
    // Depois de salvar, o painel fica (não volta para a troca de senha). Às vezes volta: ver o BUG no teste seguinte.
    await expect(titular.locator(".app-shell")).toBeVisible();
    await titular.waitForTimeout(1_500);
    await expect(titular.getByRole("heading", { name: "Troque a senha temporária" }), "voltou para a troca de senha depois de salvar").toHaveCount(0);
    await (await menuConta(titular)).getByRole("menuitem", { name: "Sair da conta" }).click();
    await expect(titular).toHaveURL(/localhost:\d+\/$/);

    // A senha antiga (do seed) e a temporária não entram mais
    for (const antiga of [SENHA_SEED, temporaria]) {
      await preencherLogin(titular, esc.email, antiga);
      await expect(aviso(titular)).toContainText("E-mail ou senha incorretos.");
      await expect(titular.locator(".app-shell")).toHaveCount(0);
    }
    await entrar(titular, esc.email, novaSenha);
    await expect(titular).toHaveURL(/\/painel$/);
    await titular.context().close();
  });

  // Regressão da corrida em src/App.tsx: o updateUser dispara USER_UPDATED e o perfil recarrega (select *) junto com o
  // rpc concluir_troca_de_senha. Uma leitura atrasada não pode trazer a tela de troca de volta depois do "Senha salva".
  // Aqui a corrida é forçada (o rpc segura 1 s; a resposta da leitura do perfil chega 2,5 s depois).
  test("a troca da senha temporária não volta para a tela de troca quando o perfil recarrega atrasado", async ({ browser }) => {
    test.setTimeout(90_000);
    const temporaria = await senhaTemporariaDaGestao(browser);
    const titular = await pagina(browser);
    await preencherLogin(titular, esc.email, temporaria);
    await expect(titular.getByRole("heading", { name: "Troque a senha temporária" })).toBeVisible();

    await titular.route("**/rest/v1/rpc/concluir_troca_de_senha*", async (route) => {
      await new Promise((r) => setTimeout(r, 1_000));
      await route.continue();
    });
    await titular.route("**/rest/v1/profiles?*", async (route) => {
      if (route.request().method() !== "GET" || !route.request().url().includes("select=*")) return route.continue();
      const resposta = await route.fetch();
      await new Promise((r) => setTimeout(r, 2_500));
      await route.fulfill({ response: resposta });
    });
    await titular.getByLabel("Nova senha").fill("E2e-outra-987654");
    await titular.getByLabel("Repita a senha").fill("E2e-outra-987654");
    await titular.getByRole("button", { name: "Salvar senha e entrar" }).click();
    await expect(aviso(titular)).toContainText("Senha salva.");
    await titular.waitForTimeout(4_000);
    await expect(titular.getByRole("heading", { name: "Troque a senha temporária" })).toHaveCount(0, { timeout: 1_000 });
    await expect(titular.locator(".app-shell")).toBeVisible({ timeout: 1_000 });
    await titular.context().close();
  });
});

test.describe("Isolamento entre escritórios", () => {
  test.describe.configure({ mode: "serial" });
  let A: EscritorioE2E;
  let B: EscritorioE2E;
  let rtId = "";
  const empresaA = `E2E Empresa IsoA ${marca}`;

  test.beforeAll(async () => {
    A = await criarEscritorioE2E("IsoA");
    B = await criarEscritorioE2E("IsoB");
    const dbA = await bancoComo(A.email);
    const { data, error } = await dbA.from("technical_responsibilities").insert({
      tenant_id: A.tenantId, user_id: A.userId, company_name: empresaA, company_cnpj: "00.000.000/0001-00",
      document_type: "TRT", start_date: new Date().toISOString().slice(0, 10),
      end_date: new Date(Date.now() + 200 * 86_400_000).toISOString().slice(0, 10), status: "active", crq_region: "CRQ-IV",
    }).select("id").single();
    if (error) throw error;
    rtId = data.id;
  });

  test.afterAll(async () => {
    await A?.apagar();
    await B?.apagar();
  });

  test("o titular do A vê a própria RT; o titular do B não a vê na lista, no painel nem na busca", async ({ browser }) => {
    const paginaA = await pagina(browser);
    await entrar(paginaA, A.email);
    await paginaA.goto("/responsabilidades");
    await expect(paginaA.getByText(empresaA).first()).toBeVisible();
    await paginaA.getByLabel("Buscar em tudo").fill(empresaA);
    await expect(paginaA.locator("#busca-geral-lista")).toContainText(empresaA);
    await paginaA.context().close();

    const paginaB = await pagina(browser);
    await entrar(paginaB, B.email);
    await expect(paginaB.locator(".app-shell")).toBeVisible();
    await expect(paginaB.getByText(empresaA)).toHaveCount(0);
    await paginaB.goto("/responsabilidades");
    await expect(paginaB.getByRole("heading", { name: "Nenhuma RT encontrada" })).toBeVisible();
    await expect(paginaB.getByText(empresaA)).toHaveCount(0);
    // A busca geral não acha a empresa nem o titular do A (a lista mostra "Nada encontrado")
    await paginaB.getByLabel("Buscar em tudo").fill(empresaA);
    await expect(paginaB.getByText(`Nada encontrado para "${empresaA}".`)).toBeVisible();
    await paginaB.waitForTimeout(1_000); // a busca termina de carregar do banco: continua sem resultado
    await expect(paginaB.getByText(`Nada encontrado para "${empresaA}".`)).toBeVisible();
    await paginaB.getByLabel("Buscar em tudo").fill(A.nome);
    await expect(paginaB.getByText(`Nada encontrado para "${A.nome}".`)).toBeVisible();

    // A cópia dos dados (LGPD) do B não traz nada do A
    await paginaB.goto("/configuracoes");
    const { texto } = await baixarMeusDados(paginaB);
    expect(texto).not.toContain(empresaA);
    expect(texto).not.toContain(A.email);
    expect(texto).not.toContain(A.tenantId);
    await paginaB.context().close();
  });

  test("pela API, o titular do B não lê, não altera e não apaga a RT do A", async () => {
    const dbB = await bancoComo(B.email);
    const lida = await dbB.from("technical_responsibilities").select("id").eq("id", rtId);
    expect(lida.error).toBeNull();
    expect(lida.data).toEqual([]);
    const doEscritorio = await dbB.from("technical_responsibilities").select("id").eq("tenant_id", A.tenantId);
    expect(doEscritorio.data).toEqual([]);
    const alertas = await dbB.from("alerts").select("id").eq("rt_id", rtId);
    expect(alertas.data).toEqual([]);

    const alterada = await dbB.from("technical_responsibilities").update({ company_name: "E2E Invadida" }).eq("id", rtId).select("id");
    expect(alterada.data ?? []).toHaveLength(0);
    const apagada = await dbB.from("technical_responsibilities").delete().eq("id", rtId).select("id");
    expect(apagada.data ?? []).toHaveLength(0);

    // Do lado do A, a RT continua lá, intacta
    const dbA = await bancoComo(A.email);
    const { data } = await dbA.from("technical_responsibilities").select("company_name, tenant_id").eq("id", rtId).single();
    expect(data).toEqual({ company_name: empresaA, tenant_id: A.tenantId });
    expect((await dbA.from("alerts").select("id").eq("rt_id", rtId)).data?.length ?? 0).toBeGreaterThan(0);
  });

  test("pela API, o titular do B não grava RT no A nem vê ou mexe nas pessoas e no escritório do A", async () => {
    const dbB = await bancoComo(B.email);
    const gravada = await dbB.from("technical_responsibilities").insert({
      tenant_id: A.tenantId, user_id: B.userId, company_name: `E2E Intrusa ${marca}`, company_cnpj: "00.000.000/0001-00",
      document_type: "TRT", start_date: new Date().toISOString().slice(0, 10),
      end_date: new Date(Date.now() + 200 * 86_400_000).toISOString().slice(0, 10), status: "active", crq_region: "CRQ-IV",
    }).select("id");
    expect(gravada.error, "insert no escritório de outro titular tem de ser recusado").not.toBeNull();

    expect((await dbB.from("profiles").select("id").eq("tenant_id", A.tenantId)).data).toEqual([]);
    expect((await dbB.from("profiles").select("id").eq("id", A.userId)).data).toEqual([]);
    expect((await dbB.from("tenants").select("id").eq("id", A.tenantId)).data).toEqual([]);
    const renomeado = await dbB.from("tenants").update({ name: "E2E Invadido" }).eq("id", A.tenantId).select("id");
    expect(renomeado.data ?? []).toHaveLength(0);

    // A função da equipe também barra: o titular do B não desativa ninguém do A
    const { error } = await dbB.functions.invoke("equipe", { body: { acao: "desativar", user_id: A.userId } });
    expect((error as { context?: Response } | null)?.context?.status).toBe(403);

    const dbA = await bancoComo(A.email);
    expect((await dbA.from("tenants").select("name").eq("id", A.tenantId).single()).data?.name).toBe(A.escritorio);
    expect((await dbA.from("profiles").select("active").eq("id", A.userId).single()).data?.active).not.toBe(false);
    expect((await dbA.from("technical_responsibilities").select("id").eq("tenant_id", A.tenantId)).data).toHaveLength(1);
  });
});
