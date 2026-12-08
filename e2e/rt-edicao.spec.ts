// Fluxos novos da RT (primeira entrega do docs/PAR_SENIOR_FLUXOS_FALTANTES.md), pela tela:
// - o status segue a comunicação do início ao CRQ (comunicar → Ativa; desfazer → Pendente) e o cadastro "já comunicada";
// - editar RT com as regras por campo (livre antes da comunicação; depois, diário automático e confirmação reforçada
//   para empresa/CNPJ/regional; encerrada só muda observações);
// - desfazer encerramento (só enquanto a baixa não foi comunicada; respeita o limite de 6);
// - CNPJ inválido barra o cadastro e o CNPJ alfanumérico da Receita é aceito;
// - mensagens de valor no financeiro e o aviso de registro definitivo no diário.
// Escritório descartável (criarEscritorioE2E), apagado no afterAll. A consulta de CNPJ é simulada (sem internet).
import { expect, test, type Page } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { acaoDoMenu, aviso, entrar, novaPagina } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

const marca = Date.now().toString(36);
/** CNPJ válido que a consulta (simulada) diz não existir: o nome é digitado à mão */
const CNPJ_SEM_CADASTRO = "11.444.777/0001-61";
/** Exemplo oficial da Receita de CNPJ alfanumérico */
const CNPJ_ALFANUMERICO = "12.ABC.345/01DE-35";
const hojeIso = () => new Date().toLocaleDateString("sv-SE");
const diasDepois = (dias: number) => new Date(Date.now() + dias * 86_400_000).toLocaleDateString("sv-SE");
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

let esc: EscritorioE2E;
let page: Page;
let db: SupabaseClient;
const errosJs: string[] = [];

const dialogo = () => page.getByRole("dialog");
const linhaRt = (nome: string) => page.locator(".rt-row", { hasText: nome });

async function abrirResponsabilidades() {
  await page.goto("/responsabilidades");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function cadastrarPelaTela(nome: string, { jaComunicada = false, cnpj = CNPJ_SEM_CADASTRO } = {}) {
  await abrirResponsabilidades();
  await page.locator(".page-heading").getByRole("button", { name: "Nova RT" }).click();
  const d = dialogo();
  await d.getByLabel("CNPJ").fill(cnpj);
  await expect(d.getByText("Não achei esse CNPJ na Receita. Confira os números.")).toBeVisible();
  await d.getByLabel("Nome da empresa").fill(nome);
  await d.getByLabel("Data de início").fill(hojeIso());
  await d.getByLabel("Data de vigência").fill(diasDepois(365));
  if (jaComunicada) await d.getByRole("checkbox", { name: /já foi comunicado ao CRQ/ }).check();
  await d.getByRole("button", { name: "Cadastrar RT" }).click();
  await expect(d).toBeHidden();
}

async function rt(nome: string) {
  const { data, error } = await db.from("technical_responsibilities").select("*").eq("company_name", nome).single();
  expect(error).toBeNull();
  return data as Record<string, unknown>;
}

async function diarioDa(rtId: unknown) {
  const { data } = await db.from("technical_actions").select("description").eq("rt_id", rtId).order("created_at");
  return (data ?? []).map((x) => x.description as string);
}

async function alertasAbertos(rtId: unknown) {
  const { count } = await db.from("alerts").select("id", { count: "exact", head: true }).eq("rt_id", rtId).eq("type", "comunicacao_pendente").eq("is_read", false);
  return count ?? 0;
}

async function comunicarInicio(nome: string, protocolo = "2026/0001") {
  await acaoDoMenu(page, nome, "Comunicação ao CRQ");
  const d = dialogo();
  await d.getByLabel("Número do protocolo (opcional)").fill(protocolo);
  await d.getByRole("button", { name: "Marcar como comunicada" }).click();
  await expect(aviso(page)).toContainText("Comunicação registrada");
}

test.beforeAll(async ({ browser }) => {
  esc = await criarEscritorioE2E("Edicao");
  page = await novaPagina(browser);
  page.on("pageerror", (erro) => errosJs.push(erro.message));
  await page.context().route(/brasilapi\.com\.br|publica\.cnpj\.ws/, (r) => r.fulfill({ status: 404, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: "{}" }));
  await entrar(page, esc.email);
  db = await bancoComo(esc.email);
});

test.afterAll(async () => {
  try {
    await page?.context().close();
  } finally {
    await esc?.apagar();
  }
});

test.describe("status segue a comunicação ao CRQ", () => {
  const nome = `E2E Status ${marca}`;
  const jaFeita = `E2E Ja Comunicada ${marca}`;

  test("RT nova entra Pendente; comunicar o início deixa Ativa; desfazer volta para Pendente", async () => {
    await cadastrarPelaTela(nome);
    await expect(linhaRt(nome).locator(".status")).toHaveText("Pendente");
    expect((await rt(nome)).status).toBe("pending");

    await comunicarInicio(nome);
    await expect(linhaRt(nome).locator(".status")).toHaveText("Ativa");
    expect((await rt(nome)).status).toBe("active");

    await acaoDoMenu(page, nome, "Desfazer comunicação do início");
    await expect(aviso(page)).toContainText("Comunicação desfeita");
    await expect(linhaRt(nome).locator(".status")).toHaveText("Pendente");
    expect((await rt(nome)).status).toBe("pending");
    await page.reload();
    await expect(linhaRt(nome).locator(".status")).toHaveText("Pendente");
  });

  test("cadastro marcado como já comunicado nasce Ativa, sem alerta de 24 horas", async () => {
    await cadastrarPelaTela(jaFeita, { jaComunicada: true });
    await expect(aviso(page)).toContainText("RT cadastrada como Ativa");
    await expect(linhaRt(jaFeita).locator(".status")).toHaveText("Ativa");
    await expect(linhaRt(jaFeita)).toContainText("CRQ: comunicado");
    const linha = await rt(jaFeita);
    expect(linha.status).toBe("active");
    expect(linha.crq_start_communicated_at).not.toBeNull();
    expect(await alertasAbertos(linha.id)).toBe(0);
  });
});

test.describe("editar RT", () => {
  const livre = `E2E Editar Livre ${marca}`;
  const comunicada = `E2E Editar Comunicada ${marca}`;

  test("antes da comunicação: tudo livre, persiste depois de recarregar e não vai para o diário", async () => {
    await cadastrarPelaTela(livre);
    await acaoDoMenu(page, livre, "Editar RT");
    const d = dialogo();
    await expect(d.getByRole("heading", { name: "Editar RT" })).toBeVisible();
    await expect(d.getByText("O início ainda não foi comunicado ao CRQ")).toBeVisible();
    await expect(d.getByLabel("Nome da empresa")).toHaveValue(livre);
    await d.getByLabel("Número do documento (opcional)").fill("TRT-E2E-1");
    await d.getByLabel("Data de vigência").fill(diasDepois(500));
    await d.getByLabel("Regional").selectOption("CRQ-III");
    await d.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(aviso(page)).toHaveText("RT atualizada.");
    await expect(d).toBeHidden();

    await page.reload();
    await expect(linhaRt(livre)).toContainText("TRT-E2E-1");
    await expect(linhaRt(livre)).toContainText(dataBr(diasDepois(500)));
    const linha = await rt(livre);
    expect(linha).toMatchObject({ document_number: "TRT-E2E-1", end_date: diasDepois(500), crq_region: "CRQ-III", status: "pending" });
    expect(await diarioDa(linha.id)).toEqual([]);
  });

  test("vigência antes do início também é barrada na edição", async () => {
    await acaoDoMenu(page, livre, "Editar RT");
    const d = dialogo();
    await d.getByLabel("Data de vigência").fill(diasDepois(-10));
    await d.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(d).toBeVisible();
    expect(await d.getByLabel("Data de vigência").evaluate((el: HTMLInputElement) => el.validity.rangeUnderflow)).toBe(true);
    await page.keyboard.press("Escape");
    await expect(d).toBeHidden();
    expect((await rt(livre)).end_date).toBe(diasDepois(500));
  });

  test("depois da comunicação: mudar a empresa pede confirmação reforçada e o antes → depois vai para o diário", async () => {
    await cadastrarPelaTela(comunicada);
    await comunicarInicio(comunicada);
    const id = (await rt(comunicada)).id;
    const diarioAntes = (await diarioDa(id)).length;

    await acaoDoMenu(page, comunicada, "Editar RT");
    const d = dialogo();
    await expect(d.getByText("O início já foi comunicado ao CRQ")).toBeVisible();
    const novoNome = `${comunicada} Ltda`;
    await d.getByLabel("Nome da empresa").fill(novoNome);
    await d.getByLabel("Data de vigência").fill(diasDepois(400));
    const confirmar = d.getByRole("checkbox", { name: /O CRQ foi comunicado com os dados antigos/ });
    await expect(confirmar).toBeVisible();
    await d.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(d).toBeVisible(); // sem a confirmação, não salva
    expect((await rt(comunicada)).company_name).toBe(comunicada);

    await confirmar.check();
    await d.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(aviso(page)).toContainText("As mudanças foram registradas no diário técnico");
    await expect(linhaRt(novoNome)).toBeVisible();
    const diario = await diarioDa(id);
    expect(diario).toHaveLength(diarioAntes + 1);
    expect(diario.at(-1)).toBe(
      `Dados da RT corrigidos depois da comunicação ao CRQ-IV. Nome da empresa: ${comunicada} → ${novoNome}; Data de vigência: ${dataBr(diasDepois(365))} → ${dataBr(diasDepois(400))}.`,
    );
    // Editar não muda o status
    expect((await rt(novoNome)).status).toBe("active");
    await page.goto("/diario");
    await expect(page.getByText(`Nome da empresa: ${comunicada} → ${novoNome}`)).toBeVisible();
  });

  test("só observação numa RT comunicada não pede confirmação nem vai para o diário", async () => {
    const nome = `${comunicada} Ltda`;
    const id = (await rt(nome)).id;
    const diarioAntes = (await diarioDa(id)).length;
    await abrirResponsabilidades();
    await acaoDoMenu(page, nome, "Editar RT");
    const d = dialogo();
    await d.getByLabel("Observações").fill("Contrato renovado por mais um ano.");
    await expect(d.getByRole("checkbox", { name: /dados antigos/ })).toHaveCount(0);
    await d.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(aviso(page)).toHaveText("RT atualizada.");
    expect((await rt(nome)).notes).toBe("Contrato renovado por mais um ano.");
    expect(await diarioDa(id)).toHaveLength(diarioAntes);
  });
});

test.describe("desfazer encerramento", () => {
  const nome = `E2E Reabrir ${marca}`;

  test("encerrou por engano: desfazer volta a RT, fecha o alerta do encerramento e registra no diário", async () => {
    await cadastrarPelaTela(nome, { jaComunicada: true });
    const id = (await rt(nome)).id;
    await acaoDoMenu(page, nome, "Encerrar RT");
    await expect(dialogo()).toBeVisible(); // abre a comunicação do encerramento
    await page.keyboard.press("Escape");
    await expect(linhaRt(nome).locator(".status")).toHaveText("Cancelada");
    expect(await alertasAbertos(id)).toBe(1);

    // RT encerrada: só as observações mudam
    await acaoDoMenu(page, nome, "Editar RT");
    await expect(dialogo().getByText("RT encerrada: só as observações podem mudar.")).toBeVisible();
    await expect(dialogo().getByLabel("Nome da empresa")).toBeDisabled();
    await expect(dialogo().getByLabel("Data de vigência")).toBeDisabled();
    await expect(dialogo().getByLabel("Observações")).toBeEnabled();
    await page.keyboard.press("Escape");

    await acaoDoMenu(page, nome, "Desfazer encerramento");
    await expect(aviso(page)).toContainText("Encerramento desfeito: a RT voltou como Ativa");
    await expect(linhaRt(nome).locator(".status")).toHaveText("Ativa");
    expect((await rt(nome)).status).toBe("active");
    expect(await alertasAbertos(id)).toBe(0);
    expect((await diarioDa(id)).at(-1)).toContain("Encerramento da responsabilidade técnica desfeito");
  });

  test("com o encerramento já comunicado ao CRQ, a opção some e o quadro explica", async () => {
    await acaoDoMenu(page, nome, "Encerrar RT");
    const d = dialogo();
    await expect(d).toBeVisible();
    await expect(d.getByLabel("O que comunicar")).toHaveValue("encerramento");
    await d.getByLabel("Número do protocolo (opcional)").fill("2026/0099");
    await d.getByRole("button", { name: "Marcar como comunicada" }).click();
    await expect(aviso(page)).toContainText("Comunicação registrada");
    await page.getByRole("button", { name: `Mais detalhes: ${nome}`, exact: true }).click();
    await expect(page.getByRole("menuitem", { name: "Desfazer encerramento" })).toHaveCount(0);
    await page.keyboard.press("Escape");
  });

  test("desfazer encerramento respeita o limite de 6 RTs em vigor", async () => {
    const outra = `E2E Reabrir Limite ${marca}`;
    await cadastrarPelaTela(outra);
    await acaoDoMenu(page, outra, "Encerrar RT");
    await page.keyboard.press("Escape");
    await expect(linhaRt(outra).locator(".status")).toHaveText("Cancelada");

    // Completa as 6 vagas pelo banco
    const { count } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true }).eq("user_id", esc.userId).in("status", ["active", "pending"]);
    const novas = Array.from({ length: 6 - (count ?? 0) }, (_, i) => ({
      tenant_id: esc.tenantId, user_id: esc.userId, company_name: `E2E Vaga ${i + 1} ${marca}`, company_cnpj: CNPJ_SEM_CADASTRO,
      document_type: "TRT", start_date: hojeIso(), end_date: diasDepois(300), status: "pending", crq_region: "CRQ-IV",
    }));
    if (novas.length) expect((await db.from("technical_responsibilities").insert(novas)).error).toBeNull();
    await page.reload();

    await acaoDoMenu(page, outra, "Desfazer encerramento");
    await expect(aviso(page)).toContainText(/limite de 6/i);
    await expect(linhaRt(outra).locator(".status")).toHaveText("Cancelada");
    expect((await rt(outra)).status).toBe("canceled");
    // Libera as vagas para os próximos testes
    await db.from("technical_responsibilities").delete().like("company_name", `E2E Vaga % ${marca}`);
  });
});

test.describe("CNPJ no cadastro", () => {
  test("CNPJ com dígito errado barra o cadastro", async () => {
    const nome = `E2E CNPJ Errado ${marca}`;
    await abrirResponsabilidades();
    await page.locator(".page-heading").getByRole("button", { name: "Nova RT" }).click();
    const d = dialogo();
    await d.getByLabel("CNPJ").fill("11.444.777/0001-62");
    await expect(d.getByText("Esse CNPJ não é válido. Confira os números.")).toBeVisible();
    await d.getByLabel("Nome da empresa").fill(nome);
    await d.getByRole("button", { name: "Cadastrar RT" }).click();
    await expect(d).toBeVisible();
    expect(await d.getByLabel("CNPJ").evaluate((el: HTMLInputElement) => el.validity.customError)).toBe(true);
    const { data } = await db.from("technical_responsibilities").select("id").eq("company_name", nome);
    expect(data).toEqual([]);
    await page.keyboard.press("Escape");
  });

  test("CNPJ alfanumérico da Receita é aceito e gravado com a máscara", async () => {
    const nome = `E2E CNPJ Letras ${marca}`;
    await cadastrarPelaTela(nome, { cnpj: "12abc34501de35" });
    await expect(linhaRt(nome)).toContainText(CNPJ_ALFANUMERICO);
    expect((await rt(nome)).company_cnpj).toBe(CNPJ_ALFANUMERICO);
  });
});

test.describe("financeiro e diário", () => {
  test("valor zero, formato americano e IR retido maior que o valor mostram a mensagem no campo", async () => {
    await page.goto("/financeiro");
    await page.getByRole("button", { name: "Novo honorário" }).click();
    const d = dialogo();
    await expect(d).toBeVisible();
    const valor = d.getByLabel("Valor (R$)");
    const salvar = d.getByRole("button", { name: "Salvar" });

    await valor.fill("0");
    await salvar.click();
    await expect(d.getByRole("alert")).toHaveText("Informe um valor maior que zero. Exemplo: 1.500,00.");
    await expect(valor).toHaveAttribute("aria-invalid", "true");

    await valor.fill("1,500.00");
    await expect(d.getByRole("alert")).toHaveCount(0); // some ao digitar
    await salvar.click();
    await expect(d.getByRole("alert")).toContainText("Use o formato brasileiro");

    const retido = d.getByLabel("IR retido pela empresa (R$)");
    if (await retido.count()) {
      await valor.fill("1.000,00");
      await retido.fill("1.500,00");
      await salvar.click();
      await expect(d.getByRole("alert")).toHaveText("O IR retido não pode ser maior que o valor do honorário.");
    }
    const { count } = await db.from("financial_entries").select("id", { count: "exact", head: true }).eq("tenant_id", esc.tenantId);
    expect(count ?? 0).toBe(0);
    await page.keyboard.press("Escape");
  });

  test("o diário avisa que o registro é definitivo antes de salvar", async () => {
    await page.goto("/diario");
    await page.locator(".page-heading").getByRole("button", { name: "Registrar ação" }).click();
    await expect(dialogo().getByRole("note").filter({ hasText: "não pode ser alterado nem apagado" })).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("nenhum erro de JavaScript durante os fluxos", async () => {
    expect(errosJs).toEqual([]);
  });
});
