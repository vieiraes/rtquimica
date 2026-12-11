// Celular (WhatsApp) dos químicos: o link que abre a conversa (wa.me, sem API) na aba Contas, na ficha do cliente e
// na Equipe; o "Enviar pelo WhatsApp" do acesso no onboarding; o cadastro pela gestão, pelo titular e no Perfil; e
// as regras no servidor e no banco. Usa os celulares fictícios do seed (Mariana (11) 90000-0001, Carla (11) 90000-0004,
// João sem celular) e devolve tudo como estava. O cliente criado aqui é apagado no fim.
import { expect, test, type Page } from "@playwright/test";
import { abaDaGestao, acaoDoMenu, aviso, CARLA, entrar, MARIANA, novaPagina, SENHA_SEED, SUPERADMIN, supabaseLocal } from "./ajuda";

test.describe.configure({ mode: "serial" });

const marca = Date.now().toString(36);
const emailTitular = `e2e-celular-${marca}@rtquimico.local`;
const nomeTitular = `E2E Celular ${marca}`;
const MARIANA_ESCRITORIO = "Assessoria Mariana Tavares";
const linkDe = (page: Page, nome: string) => page.getByRole("link", { name: new RegExp(`^Conversar com ${nome}.* no WhatsApp`) });

async function bancoComo(email: string) {
  const db = supabaseLocal();
  await db.auth.signInWithPassword({ email, password: SENHA_SEED });
  return db;
}

async function celularDe(email: string) {
  const db = await bancoComo(SUPERADMIN);
  const { data } = await db.from("profiles").select("phone").eq("email", email).single();
  return data?.phone ?? null;
}

test.afterAll(async () => {
  const db = await bancoComo(SUPERADMIN);
  // Volta os celulares do seed (se algum teste parou no meio) e apaga o cliente criado aqui
  const { data: carla } = await db.from("profiles").select("id").eq("email", CARLA).single();
  if (carla) await db.functions.invoke("equipe", { body: { acao: "editar_celular", user_id: carla.id, celular: "5511900000004" } });
  const mariana = await bancoComo(MARIANA);
  const { data: eu } = await mariana.auth.getUser();
  await mariana.from("profiles").update({ phone: "5511900000001" }).eq("id", eu.user!.id);
  const { data } = await db.from("tenants").select("id, name").eq("name", nomeTitular);
  for (const t of data ?? []) {
    await db.functions.invoke("plataforma", { body: { acao: "arquivar", tenant_id: t.id } });
    await db.functions.invoke("plataforma", { body: { acao: "excluir_escritorio", tenant_id: t.id, confirmacao: t.name } });
  }
});

test.describe("gestão do produto", () => {
  let gestao: Page;
  test.beforeAll(async ({ browser }) => {
    gestao = await novaPagina(browser);
    await entrar(gestao, SUPERADMIN);
  });
  test.afterAll(async () => { await gestao.context().close(); });

  test("aba Contas: quem tem celular mostra o link do WhatsApp com \"Olá, Fulano!\"; quem não tem, não mostra", async () => {
    await abaDaGestao(gestao, "Contas");
    const link = linkDe(gestao, "Mariana Tavares");
    await expect(link).toHaveText("(11) 90000-0001");
    await expect(link).toHaveAttribute("href", "https://wa.me/5511900000001?text=Ol%C3%A1%2C%20Mariana!");
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
    await expect(linkDe(gestao, "João")).toHaveCount(0);
  });

  test("ficha do cliente: a seção Pessoas mostra o WhatsApp de cada um", async () => {
    await abaDaGestao(gestao, "Clientes");
    await gestao.locator(".clientes-table > div", { hasText: MARIANA_ESCRITORIO }).locator(".cliente-nome").click();
    const ficha = gestao.getByRole("dialog");
    await expect(linkDe(gestao, "Mariana Tavares")).toBeVisible();
    await expect(linkDe(gestao, "Carla").first()).toHaveAttribute("href", /^https:\/\/wa\.me\/5511900000004\?text=Ol%C3%A1%2C%20Carla!$/);
    await ficha.getByRole("button", { name: "Fechar" }).click();
  });

  test("novo cliente com celular: a janela do acesso tem \"Enviar pelo WhatsApp\" com e-mail, senha e endereço", async () => {
    await abaDaGestao(gestao, "Clientes");
    await gestao.getByRole("button", { name: "Novo cliente" }).click();
    const modal = gestao.getByRole("dialog");
    await modal.getByLabel("Nome do químico titular").fill(nomeTitular);
    await modal.getByLabel("E-mail de login do titular").fill(emailTitular);
    const celular = modal.getByLabel(/^Celular do titular/);
    // Número errado: o erro aparece ao sair do campo e o botão fica bloqueado
    await celular.fill("11 9876");
    await modal.getByLabel("Nome do escritório").click();
    await expect(modal.getByText(/^Celular inválido/)).toBeVisible();
    await expect(modal.getByRole("button", { name: "Criar cliente" })).toBeDisabled();
    await celular.fill("(21) 99876-5432");
    await expect(modal.getByText(/^Celular inválido/)).toHaveCount(0);
    await modal.getByRole("button", { name: "Criar cliente" }).click();

    const senha = (await gestao.getByTestId("senha-temporaria").textContent())?.trim() ?? "";
    expect(senha).not.toBe("");
    await expect(modal).toContainText("(21) 99876-5432");
    const enviar = modal.getByRole("link", { name: "Enviar pelo WhatsApp" });
    await expect(enviar).toHaveAttribute("target", "_blank");
    const href = (await enviar.getAttribute("href"))!;
    expect(href.startsWith("https://wa.me/5521998765432?text=")).toBe(true);
    const texto = decodeURIComponent(href.split("?text=")[1]);
    expect(texto).toContain(`Olá, E2E! Seu acesso ao RTQuímico está pronto.`);
    expect(texto).toContain(`E-mail: ${emailTitular}`);
    expect(texto).toContain(`Senha temporária: ${senha}`);
    expect(texto).toMatch(/Endereço: http:\/\/localhost:\d+\/entrar/);
    await modal.getByRole("button", { name: "Pronto" }).click();
    expect(await celularDe(emailTitular)).toBe("5521998765432");
  });

  test("editar conta: troca e apaga o celular; sem celular, a nova senha avisa onde cadastrar", async () => {
    await abaDaGestao(gestao, "Contas");
    await gestao.getByLabel("Buscar usuário").fill(emailTitular);
    await acaoDoMenu(gestao, nomeTitular, "Editar nome, e-mail e celular");
    const modal = gestao.getByRole("dialog");
    const campo = modal.getByLabel(/^Celular/);
    await expect(campo).toHaveValue("(21) 99876-5432");
    await campo.fill("+55 31 3333-4444");
    await modal.getByRole("button", { name: "Salvar" }).click();
    await expect(aviso(gestao)).toContainText(`Dados de ${nomeTitular} salvos.`);
    await expect(linkDe(gestao, nomeTitular)).toHaveText("(31) 3333-4444");
    expect(await celularDe(emailTitular)).toBe("553133334444");

    await acaoDoMenu(gestao, nomeTitular, "Editar nome, e-mail e celular");
    await modal.getByLabel(/^Celular/).fill("");
    await modal.getByRole("button", { name: "Salvar" }).click();
    await expect(aviso(gestao)).toContainText(`Dados de ${nomeTitular} salvos.`);
    await expect(linkDe(gestao, nomeTitular)).toHaveCount(0);
    expect(await celularDe(emailTitular)).toBeNull();

    await acaoDoMenu(gestao, nomeTitular, "Gerar senha temporária");
    await expect(modal.getByText(/^Sem celular cadastrado/)).toBeVisible();
    await expect(modal.getByRole("link", { name: "Enviar pelo WhatsApp" })).toHaveCount(0);
    await modal.getByRole("button", { name: "Pronto" }).click();
  });
});

test.describe("titular e Perfil", () => {
  let mariana: Page;
  test.beforeAll(async ({ browser }) => {
    mariana = await novaPagina(browser);
    await entrar(mariana, MARIANA);
  });
  test.afterAll(async () => { await mariana.context().close(); });

  test("Equipe: o titular vê o WhatsApp da equipe e muda o celular de quem é da equipe", async () => {
    await mariana.goto("/equipe");
    await expect(linkDe(mariana, "Carla").first()).toHaveText("(11) 90000-0004");
    await acaoDoMenu(mariana, (await mariana.locator(".user-table b", { hasText: /^Carla/ }).first().textContent())!.trim(), "Editar celular");
    const modal = mariana.getByRole("dialog");
    await expect(modal.getByRole("heading", { name: /^Celular de Carla/ })).toBeVisible();
    await modal.getByLabel("Celular (WhatsApp)").fill("(11) 90000-0044");
    await modal.getByRole("button", { name: "Salvar" }).click();
    await expect(aviso(mariana)).toContainText(/^Celular de Carla.* salvo\./);
    await expect(linkDe(mariana, "Carla").first()).toHaveText("(11) 90000-0044");
    expect(await celularDe(CARLA)).toBe("5511900000044");
  });

  test("convite: celular errado bloqueia o envio (não envia nada)", async () => {
    await mariana.goto("/equipe");
    await mariana.getByRole("button", { name: "Convidar químico" }).click();
    const modal = mariana.getByRole("dialog");
    await modal.getByLabel(/^Celular/).fill("abc");
    await modal.getByLabel("Nome completo").click();
    await expect(modal.getByText(/^Celular inválido/)).toBeVisible();
    await expect(modal.getByRole("button", { name: "Enviar convite" })).toBeDisabled();
    await modal.getByRole("button", { name: "Cancelar" }).click();
  });

  test("Perfil: mostra o celular formatado, recusa número errado e salva o certo", async () => {
    await mariana.goto("/configuracoes");
    const campo = mariana.getByLabel("Celular (WhatsApp)");
    await expect(campo).toHaveValue("(11) 90000-0001");
    await campo.fill("123");
    await mariana.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(aviso(mariana)).toContainText("Celular inválido");
    expect(await celularDe(MARIANA)).toBe("5511900000001");
    await campo.fill("11 90000-0011");
    await mariana.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(aviso(mariana)).toContainText("Alterações salvas.");
    expect(await celularDe(MARIANA)).toBe("5511900000011");
  });
});

test("servidor e banco: titular só mexe no celular da própria equipe e o banco recusa formato errado", async () => {
  const db = await bancoComo(MARIANA);
  const { data: joao } = await (await bancoComo(SUPERADMIN)).from("profiles").select("id").eq("email", "joao@rtquimico.local").single();
  const { error } = await db.functions.invoke("equipe", { body: { acao: "editar_celular", user_id: joao!.id, celular: "11987654321" } });
  expect((error as { context?: Response } | null)?.context?.status).toBe(403);

  const { data: eu } = await db.auth.getUser();
  const { error: erroBanco } = await db.from("profiles").update({ phone: "11987654321" }).eq("id", eu.user!.id);
  expect(erroBanco?.message).toContain("profiles_phone_formato");
});
