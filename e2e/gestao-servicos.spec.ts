// Gestão › Serviços: a gestão cadastra um serviço com etapas padrão, o químico vê o serviço e as etapas sugeridas no
// "Novo projeto", a ordem muda pelo menu ⋮, desativar tira o serviço do "Novo projeto" e excluir (sem projetos) apaga.
// O químico é de um escritório descartável; o serviço criado aqui é apagado no fim.
import { expect, test, type Page } from "@playwright/test";
import { abaDaGestao, acaoDoMenu, aviso, entrar, novaPagina, SUPERADMIN } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let gestao: Page;
let quimico: Page;
let escritorio: EscritorioE2E;
const SERVICO = `E2E Laudo ${Date.now().toString(36)}`;

const servicoNoBanco = async () =>
  (await (await bancoComo(SUPERADMIN)).from("service_types").select("id, active, sort_order").is("tenant_id", null).eq("name", SERVICO).maybeSingle()).data;

async function abrirNovoProjeto() {
  await quimico.goto("/projetos");
  await quimico.getByRole("button", { name: "Novo projeto" }).first().click();
  return quimico.getByRole("dialog");
}

test.beforeAll(async ({ browser }) => {
  escritorio = await criarEscritorioE2E("Servicos");
  gestao = await novaPagina(browser);
  await entrar(gestao, SUPERADMIN);
  quimico = await novaPagina(browser);
  await entrar(quimico, escritorio.email);
});

test.afterAll(async () => {
  await gestao?.context().close();
  await quimico?.context().close();
  await (await bancoComo(SUPERADMIN)).from("service_types").delete().is("tenant_id", null).eq("name", SERVICO);
  await escritorio?.apagar();
});

test("cadastra um serviço com etapas padrão e recusa nome repetido", async () => {
  await gestao.goto("/plataforma");
  await abaDaGestao(gestao, "Serviços");
  await expect(gestao).toHaveURL(/\?aba=servicos/);
  await expect(gestao.locator(".servicos-lista")).toContainText("Licença sanitária");

  await gestao.getByRole("button", { name: "Novo serviço" }).click();
  let modal = gestao.getByRole("dialog");
  await modal.getByLabel("Nome do serviço").fill("licença SANITÁRIA");
  await modal.getByRole("button", { name: "Cadastrar serviço" }).click();
  await expect(modal.getByRole("alert")).toHaveText("Já existe um serviço com esse nome no catálogo.");
  await modal.getByRole("button", { name: "Cancelar" }).click();

  await gestao.getByRole("button", { name: "Novo serviço" }).click();
  modal = gestao.getByRole("dialog");
  await modal.getByLabel("Nome do serviço").fill(SERVICO);
  await modal.getByLabel("Descrição (opcional)").fill("Análise da água para consumo humano");
  await modal.getByLabel("Etapas padrão, uma por linha (opcional)").fill("1. Coletar a amostra\n2. Emitir o laudo");
  await modal.getByRole("button", { name: "Cadastrar serviço" }).click();
  await expect(aviso(gestao)).toContainText(`${SERVICO} salvo no catálogo.`);
  const linha = gestao.locator(".servicos-lista li", { hasText: SERVICO });
  await expect(linha).toContainText("2 etapas padrão: Coletar a amostra › Emitir o laudo");
  await expect(linha).toContainText("0 projetos");
  expect(await servicoNoBanco()).toMatchObject({ active: true });
});

test("o químico vê o serviço e as etapas sugeridas no Novo projeto", async () => {
  const modal = await abrirNovoProjeto();
  await modal.getByLabel("Serviço").selectOption({ label: SERVICO });
  await expect(modal.getByLabel("Etapas, uma por linha, na ordem")).toHaveValue("Coletar a amostra\nEmitir o laudo");
  await expect(modal).toContainText(`Etapas sugeridas pelo RTQuímico para ${SERVICO}.`);
  await modal.getByRole("button", { name: "Cancelar" }).click();
});

test("muda a ordem pelo menu ⋮ e edita as etapas", async () => {
  const antes = (await servicoNoBanco())!.sort_order;
  await acaoDoMenu(gestao, SERVICO, "Mover para cima");
  await expect.poll(async () => (await servicoNoBanco())!.sort_order).toBeLessThan(antes);

  await acaoDoMenu(gestao, SERVICO, "Editar serviço e etapas");
  const modal = gestao.getByRole("dialog");
  await expect(modal.getByLabel("Etapas padrão, uma por linha (opcional)")).toHaveValue("Coletar a amostra\nEmitir o laudo");
  await modal.getByLabel("Etapas padrão, uma por linha (opcional)").fill("Coletar a amostra\nEnviar ao laboratório\nEmitir o laudo");
  await modal.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(gestao.locator(".servicos-lista li", { hasText: SERVICO })).toContainText("3 etapas padrão");
});

test("desativar tira o serviço do Novo projeto; excluir (sem projetos) apaga do catálogo", async () => {
  await acaoDoMenu(gestao, SERVICO, "Desativar");
  await expect(aviso(gestao)).toContainText(`${SERVICO} desativado`);
  await expect(gestao.locator(".servicos-lista li", { hasText: SERVICO })).toContainText("Desativado");
  const modal = await abrirNovoProjeto();
  await expect(modal.getByLabel("Serviço").locator("option", { hasText: SERVICO })).toHaveCount(0);
  await modal.getByRole("button", { name: "Cancelar" }).click();

  // A confirmação de excluir é aceita pelo novaPagina
  await acaoDoMenu(gestao, SERVICO, "Excluir");
  await expect(aviso(gestao)).toContainText(`${SERVICO} excluído do catálogo.`);
  await expect(gestao.locator(".servicos-lista li", { hasText: SERVICO })).toHaveCount(0);
  expect(await servicoNoBanco()).toBeNull();
});
