// Diário e agenda (docs/PLANO_AGENDA.md, fases 1 e 2) pela tela, num escritório descartável (criarEscritorioE2E).
// Menu "Diário e agenda": /agenda abre o calendário (Semana, Mês, Lista; Dia no celular) com a visão na URL e /diario a
// visão Diário técnico, as quatro lado a lado. Compromisso: criar pelo modal (com validação), conferir no banco, detalhes,
// editar, "Registrar no diário" (liga o registro e marca como feito), arrastar com Desfazer, cancelar pelo menu ⋮ da Lista
// com o modal do sistema. Prazo de etapa: arrastar pede confirmação (Voltar desfaz; Mudar prazo grava e registra no
// histórico do serviço). Até o dia: vários dias e plantão que passa da meia-noite. Celular: abre na visão Dia, anda
// dia a dia e não arrasta. Em todo teste: nenhum erro de JavaScript.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { acaoDoMenu, aviso, confirmarNoSistema, entrar } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let esc: EscritorioE2E;
let db: Awaited<ReturnType<typeof bancoComo>>;
let page: Page;
const erros: string[] = [];
const marca = Date.now().toString(36);
const CLIENTE = `E2E Laboratório Agenda ${marca}`;
const SERVICO = `Licença sanitária: ${CLIENTE}`;
const ETAPA = `Protocolar na vigilância ${marca}`;
const REUNIAO = `Reunião do alvará ${marca}`;
const REUNIAO_EDITADA = `Reunião do alvará com a gerência ${marca}`;
const VISITA = `Visita técnica ${marca}`;
const TREINAMENTO = `Treinamento de brigada ${marca}`;
const PLANTAO = `Plantão da coleta noturna ${marca}`;
const ids: { cliente?: string; servico?: string; etapa?: string } = {};

// Datas no fuso de Brasília (o da Agenda), em AAAA-MM-DD
const FUSO = "America/Sao_Paulo";
const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: FUSO });
const somarDias = (dia: string, n: number) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const domingo = somarDias(hoje, -new Date(`${hoje}T12:00:00Z`).getUTCDay());
const br = (dia: string) => dia.split("-").reverse().join("/");

const painel = (p: Page) => p.locator(".ag-painel");
const evento = (p: Page, texto: string) => painel(p).locator(".fc-event", { hasText: texto });
const visoes = (p: Page) => p.getByRole("tablist", { name: "Visão da agenda" });
/** As duas abas grandes da página: Agenda e Diário técnico */
const abas = (p: Page) => p.getByRole("tablist", { name: "Diário e agenda" });
const dialogo = (p: Page) => p.getByRole("dialog");
const compromisso = async (titulo: string) =>
  (await db.from("appointments").select("*").eq("tenant_id", esc.tenantId).eq("title", titulo).maybeSingle()).data;

/** Arrasta o centro de um elemento até o centro de outro, em passos (o FullCalendar precisa ver o movimento). */
async function arrastar(p: Page, de: { boundingBox: () => Promise<{ x: number; y: number; width: number; height: number } | null> }, para: { x: number; y: number }) {
  const caixa = (await de.boundingBox())!;
  await p.mouse.move(caixa.x + caixa.width / 2, caixa.y + Math.min(12, caixa.height / 2));
  await p.mouse.down();
  await p.mouse.move(caixa.x + caixa.width / 2 + 5, caixa.y + 14, { steps: 4 });
  await p.mouse.move(para.x, para.y, { steps: 15 });
  await p.mouse.up();
}

/** Centro, na horizontal, da coluna de um dia na Semana, e a altura pedida */
async function colunaDoDia(p: Page, dia: string, y: number) {
  const caixa = (await painel(p).locator(`.fc-col-header-cell[data-date="${dia}"]`).boundingBox())!;
  return { x: caixa.x + caixa.width / 2, y };
}

async function novaPaginaCom(browser: Browser, opcoes: Parameters<Browser["newContext"]>[0] = {}) {
  const contexto = await browser.newContext(opcoes);
  await contexto.addInitScript(() => localStorage.setItem("rtq-aviso-cookies", "2:recusado"));
  const p = await contexto.newPage();
  p.on("pageerror", (e) => erros.push(e.message));
  return p;
}

test.beforeAll(async ({ browser }) => {
  esc = await criarEscritorioE2E("Agenda");
  db = await bancoComo(esc.email);
  // Um cliente com um serviço não recorrente ativo e uma etapa com prazo na terça desta semana
  const cli = await db.from("clients").insert({ tenant_id: esc.tenantId, name: CLIENTE, document_kind: "none" }).select("id").single();
  expect(cli.error).toBeNull();
  ids.cliente = cli.data!.id;
  const { data: tipo } = await db.from("service_types").select("id").is("tenant_id", null).eq("name", "Licença sanitária").single();
  const srv = await db.from("services").insert({
    tenant_id: esc.tenantId, user_id: esc.userId, client_id: ids.cliente, service_type_id: tipo!.id,
    title: SERVICO, status: "active", recurring: false, start_date: somarDias(domingo, -30), due_date: somarDias(domingo, 40),
  }).select("id").single();
  expect(srv.error).toBeNull();
  ids.servico = srv.data!.id;
  const et = await db.from("service_stages").insert({ tenant_id: esc.tenantId, service_id: ids.servico, position: 1, name: ETAPA, status: "todo", due_date: somarDias(domingo, 2) }).select("id").single();
  expect(et.error).toBeNull();
  ids.etapa = et.data!.id;

  page = await novaPaginaCom(browser);
  await entrar(page, esc.email);
});

test.afterEach(async () => {
  expect(erros, "nenhum erro de JavaScript na página").toEqual([]);
});

test.afterAll(async () => {
  await page?.context().close();
  await esc?.apagar();
});

test("menu Diário e agenda: /agenda com Semana, Mês e Lista na URL; Diário técnico em /diario; o item fica ativo nas duas", async () => {
  const item = page.locator(".sidebar").getByRole("button", { name: "Diário e agenda" });
  await item.click();
  await expect(page).toHaveURL(/\/agenda$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diário e agenda");
  await expect(abas(page).getByRole("tab")).toHaveText(["Agenda", "Diário técnico"]);
  await expect(abas(page).getByRole("tab", { name: "Agenda" })).toHaveAttribute("aria-selected", "true");
  await expect(visoes(page).getByRole("tab")).toHaveText(["Semana", "Mês", "Lista"]);
  await expect(visoes(page).getByRole("tab", { name: "Semana" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".page-heading").getByRole("button", { name: /Registrar ação|Novo compromisso/ })).toHaveText([/Registrar ação/, /Novo compromisso/]);
  // O sino das notificações push (fase 3) fica discreto ao lado dos botões da página
  await expect(page.locator(".page-heading").getByRole("button", { name: "Notificações" })).toBeVisible();
  await expect(painel(page).locator(".fc-timeGridWeek-view")).toBeVisible();
  await expect(item).toHaveClass(/active/);
  // A etapa do serviço aparece como prazo de dia inteiro, na cor de "Prazo de etapa"
  await expect(evento(page, ETAPA)).toHaveClass(/ag-etapa/);
  await expect(page.getByRole("list", { name: "Legenda" })).toContainText("Prazo de etapa");

  await visoes(page).getByRole("tab", { name: "Mês" }).click();
  await expect(page).toHaveURL(/\/agenda\?visao=mes$/);
  await expect(painel(page).locator(".fc-dayGridMonth-view")).toBeVisible();
  await page.reload();
  await expect(visoes(page).getByRole("tab", { name: "Mês" })).toHaveAttribute("aria-selected", "true");

  await visoes(page).getByRole("tab", { name: "Lista" }).click();
  await expect(page).toHaveURL(/\/agenda\?visao=lista$/);
  await expect(page.locator(".ag-lista")).toBeVisible();

  await abas(page).getByRole("tab", { name: "Diário técnico" }).click();
  await expect(page).toHaveURL(/\/diario$/);
  await expect(visoes(page)).toHaveCount(0);
  await expect(page.getByPlaceholder("Buscar no diário...")).toBeVisible();
  await expect(page.locator(".ag-painel")).toHaveCount(0);
  await expect(item).toHaveClass(/active/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Diário e agenda");
  // A aba Agenda volta à última visão usada (a Lista)
  await abas(page).getByRole("tab", { name: "Agenda" }).click();
  await expect(page).toHaveURL(/\/agenda\?visao=lista$/);

  // Link antigo /diario continua abrindo o Diário técnico
  await page.goto("/diario");
  await expect(abas(page).getByRole("tab", { name: "Diário técnico" })).toHaveAttribute("aria-selected", "true");
  // Página aberta do zero em /diario: a aba Agenda abre na visão padrão (Semana)
  await abas(page).getByRole("tab", { name: "Agenda" }).click();
  await expect(page).toHaveURL(/\/agenda$/);
  await expect(visoes(page).getByRole("tab", { name: "Semana" })).toHaveAttribute("aria-selected", "true");

  // Setas e Hoje andam o período
  const rotulo = page.locator(".ag-rotulo");
  const agora = await rotulo.textContent();
  await page.getByRole("button", { name: "Próximo período" }).click();
  await expect(rotulo).not.toHaveText(agora ?? "");
  await page.getByRole("button", { name: "Hoje", exact: true }).click();
  await expect(rotulo).toHaveText(agora ?? "");
});

test("Novo compromisso: valida o horário, grava com cliente, serviço e lembretes e aparece no calendário", async () => {
  await page.locator(".page-heading").getByRole("button", { name: "Novo compromisso" }).click();
  const modal = dialogo(page);
  await expect(modal.getByRole("heading", { name: "Novo compromisso" })).toBeVisible();
  await modal.getByLabel("Título", { exact: true }).fill(REUNIAO);
  await modal.getByLabel("Tipo").selectOption({ label: "Reunião" });
  await expect(modal.getByLabel("Serviço do cliente")).toBeDisabled();
  await modal.getByRole("combobox", { name: "Cliente", exact: true }).selectOption({ label: CLIENTE });
  await modal.getByLabel("Serviço do cliente").selectOption({ label: SERVICO });
  await modal.getByLabel("Dia", { exact: true }).fill(hoje);
  await modal.getByLabel("Início").fill("10:00");
  await expect(modal.getByLabel("Fim")).toHaveValue("11:00"); // o fim acompanha o início
  await modal.getByLabel("Fim").fill("09:30");
  await modal.getByLabel("Local").fill("Online");
  await modal.getByLabel("Observações").fill("Levar a planta baixa.");
  // Lembretes: vêm 1 dia e 1 hora antes; troca 1 hora por 15 min
  await expect(modal.getByLabel("1 dia antes")).toBeChecked();
  await modal.getByLabel("1 hora antes").uncheck();
  await modal.getByLabel("15 min antes").check();
  await modal.getByRole("button", { name: "Salvar compromisso" }).click();
  await expect(modal.getByRole("alert")).toHaveText("O fim precisa ser depois do início.");
  expect(await compromisso(REUNIAO)).toBeNull();

  await modal.getByLabel("Fim").fill("11:30");
  await modal.getByRole("button", { name: "Salvar compromisso" }).click();
  await expect(aviso(page)).toContainText("Compromisso criado.");
  await expect(modal).toBeHidden();

  const c = await compromisso(REUNIAO);
  expect(c).toMatchObject({ kind: "meeting", client_id: ids.cliente, service_id: ids.servico, location: "Online", notes: "Levar a planta baixa.", reminders: [1440, 15], status: "scheduled", all_day: false, user_id: esc.userId });
  // 10:00 e 11:30 em Brasília (UTC-3)
  expect(new Date(c!.starts_at).toISOString()).toBe(new Date(`${hoje}T13:00:00Z`).toISOString());
  expect(new Date(c!.ends_at).toISOString()).toBe(new Date(`${hoje}T14:30:00Z`).toISOString());
  await expect(evento(page, REUNIAO)).toHaveClass(/ag-compromisso/);
});

test("detalhes do compromisso e Editar", async () => {
  await evento(page, REUNIAO).click();
  const modal = dialogo(page);
  await expect(modal.getByRole("heading", { name: REUNIAO })).toBeVisible();
  await expect(modal).toContainText("Reunião");
  await expect(modal).toContainText("10:00 – 11:30");
  await expect(modal).toContainText(CLIENTE);
  await expect(modal).toContainText("Agendado");
  await expect(modal).toContainText("1 dia antes, 15 min antes");
  await expect(modal.getByRole("button")).toContainText(["Marcar como feito", "Editar", "Abrir o serviço", "Cancelar compromisso", "Registrar no diário"]);

  await modal.getByRole("button", { name: "Editar", exact: true }).click();
  const editar = dialogo(page);
  await expect(editar.getByRole("heading", { name: "Editar compromisso" })).toBeVisible();
  await expect(editar.getByLabel("Título")).toHaveValue(REUNIAO);
  await expect(editar.getByLabel("Início")).toHaveValue("10:00");
  await editar.getByLabel("Título").fill(REUNIAO_EDITADA);
  await editar.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(aviso(page)).toContainText("Compromisso atualizado.");
  await expect(evento(page, REUNIAO_EDITADA)).toBeVisible();
  expect((await compromisso(REUNIAO_EDITADA))?.reminders).toEqual([1440, 15]);
});

test("Registrar no diário: abre o registro preenchido, liga ao compromisso e marca como feito", async () => {
  await evento(page, REUNIAO_EDITADA).click();
  await dialogo(page).getByRole("button", { name: "Registrar no diário" }).click();
  const modal = dialogo(page);
  await expect(modal.getByRole("heading", { name: "Registrar ação técnica" })).toBeVisible();
  await expect(modal.getByRole("combobox", { name: "Cliente", exact: true })).toHaveValue(ids.cliente!);
  await expect(modal.getByLabel("Categoria")).toHaveValue("Outro");
  await expect(modal.getByLabel("Descrição da ação")).toHaveValue(/Reunião: .*\(Online\)\.\nLevar a planta baixa\./);
  await modal.getByLabel("Descrição da ação").fill(`Reunião feita: alvará pedido à gerência. ${marca}`);
  await modal.getByRole("button", { name: "Salvar no diário" }).click();
  await expect(aviso(page)).toContainText("Ação registrada no diário e compromisso marcado como feito.");

  const c = await compromisso(REUNIAO_EDITADA);
  expect(c?.status).toBe("done");
  expect(c?.action_id).toBeTruthy();
  const { data: acao } = await db.from("technical_actions").select("client_id, service_id, description").eq("id", c!.action_id).single();
  expect(acao).toMatchObject({ client_id: ids.cliente, service_id: ids.servico });
  await expect(evento(page, REUNIAO_EDITADA)).toHaveClass(/ag-feito/);
  // O registro do diário entra no calendário, no dia de hoje
  await expect(painel(page).locator(".fc-event.ag-registro").first()).toBeVisible();

  await evento(page, REUNIAO_EDITADA).click();
  await expect(dialogo(page)).toContainText("Feito, registrado no diário");
  await expect(dialogo(page).getByRole("button", { name: "Registrar no diário" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialogo(page)).toBeHidden();
});

test("arrastar o compromisso muda o dia na hora, com Desfazer", async () => {
  // Compromisso na segunda desta semana, 09:00 às 10:00
  const segunda = somarDias(domingo, 1);
  await page.locator(".page-heading").getByRole("button", { name: "Novo compromisso" }).click();
  const modal = dialogo(page);
  await modal.getByLabel("Título", { exact: true }).fill(VISITA);
  await modal.getByLabel("Dia", { exact: true }).fill(segunda);
  await modal.getByLabel("Início").fill("09:00");
  await modal.getByRole("button", { name: "Salvar compromisso" }).click();
  await expect(aviso(page)).toContainText("Compromisso criado.");
  const antes = await compromisso(VISITA);
  expect(antes?.kind).toBe("visit");
  expect(antes?.client_id).toBeNull();

  const ev = evento(page, VISITA);
  const caixa = (await ev.boundingBox())!;
  await arrastar(page, ev, await colunaDoDia(page, somarDias(domingo, 3), caixa.y + 12));
  const desfazer = page.locator(".ag-desfazer");
  await expect(desfazer).toContainText("Compromisso movido para");
  await expect.poll(async () => (await compromisso(VISITA))?.starts_at).not.toBe(antes!.starts_at);
  const depois = await compromisso(VISITA);
  expect(Date.parse(depois!.starts_at) - Date.parse(antes!.starts_at)).toBe(2 * 86_400_000);
  expect(Date.parse(depois!.ends_at) - Date.parse(depois!.starts_at)).toBe(3_600_000);

  await desfazer.getByRole("button", { name: "Desfazer" }).click();
  await expect(aviso(page)).toContainText("Desfeito.");
  await expect.poll(async () => Date.parse((await compromisso(VISITA))!.starts_at)).toBe(Date.parse(antes!.starts_at));
});

test("arrastar o prazo da etapa pede confirmação: Voltar não muda; Mudar prazo grava e registra no histórico do serviço", async () => {
  const terca = somarDias(domingo, 2);
  const quinta = somarDias(domingo, 4);
  const ev = evento(page, ETAPA);
  await expect(ev).toBeVisible();
  const linhaDiaTodo = (await ev.boundingBox())!;

  await arrastar(page, ev, await colunaDoDia(page, quinta, linhaDiaTodo.y + linhaDiaTodo.height / 2));
  await confirmarNoSistema(page, "Mudar prazo", { titulo: `Mudar o prazo da etapa para ${br(quinta)}?`, voltar: true });
  expect((await db.from("service_stages").select("due_date").eq("id", ids.etapa!).single()).data?.due_date).toBe(terca);
  await expect(painel(page).locator(`.fc-day[data-date="${terca}"] .fc-event`, { hasText: ETAPA })).toBeVisible();

  await arrastar(page, evento(page, ETAPA), await colunaDoDia(page, quinta, linhaDiaTodo.y + linhaDiaTodo.height / 2));
  await confirmarNoSistema(page, "Mudar prazo", { titulo: `Mudar o prazo da etapa para ${br(quinta)}?` });
  await expect(aviso(page)).toContainText("Prazo da etapa mudado e registrado no histórico do serviço.");
  await expect.poll(async () => (await db.from("service_stages").select("due_date").eq("id", ids.etapa!).single()).data?.due_date).toBe(quinta);
  const { data: historico } = await db.from("technical_actions").select("description").eq("service_id", ids.servico!).ilike("description", `%${ETAPA}%`);
  expect(historico?.map((h) => h.description)).toContainEqual(`Prazo da etapa "${ETAPA}" mudou de ${br(terca)} para ${br(quinta)} (arrastado na Agenda).`);
});

test("Lista: menu ⋮ em cada linha; Cancelar compromisso pede confirmação e tira da agenda", async () => {
  // A Lista começa no dia escolhido (o da visita, que o calendário mostrou ao salvar)
  await visoes(page).getByRole("tab", { name: "Lista" }).click();
  await expect(page).toHaveURL(/\/agenda\?visao=lista$/);
  const lista = page.getByRole("list", { name: "Lista da agenda" });
  await expect(lista).toContainText(VISITA);
  await page.getByRole("button", { name: `Mais detalhes: ${VISITA}`, exact: true }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Mais detalhes", "Registrar no diário", "Marcar como feito", "Editar", "Cancelar compromisso"]);
  await page.keyboard.press("Escape");

  await acaoDoMenu(page, VISITA, "Cancelar compromisso");
  await confirmarNoSistema(page, "Cancelar compromisso", { titulo: "Cancelar o compromisso?" });
  await expect(aviso(page)).toContainText("Compromisso cancelado.");
  await expect(lista).not.toContainText(VISITA);
  expect((await compromisso(VISITA))?.status).toBe("canceled");
});

test("busca geral acha a página Diário e agenda", async () => {
  await page.goto("/painel");
  await page.getByRole("combobox", { name: "Buscar em tudo" }).fill("calendario");
  await page.getByRole("option", { name: /Diário e agenda/ }).first().click();
  await expect(page).toHaveURL(/\/agenda$/);
  await expect(visoes(page).getByRole("tab", { name: "Semana" })).toHaveAttribute("aria-selected", "true");
});

// Fase 2: ao abrir a Agenda, ela lê o Google (google-agenda, ação sincronizar). Os E2E não falam com o Google: a ligação
// e a resposta da função são simuladas na rede; as regras da leitura estão no Vitest (src/lib/agenda-leitura.test.ts).
test("ao abrir com a Google Agenda conectada, lê o Google e avisa quantas mudanças vieram", async () => {
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "POST, OPTIONS" };
  const pedidos: unknown[] = [];
  await page.route("**/rest/v1/google_calendar_links*", (rota) => rota.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify([{ user_id: "simulado" }]) }));
  await page.route("**/functions/v1/google-agenda", async (rota) => {
    if (rota.request().method() === "OPTIONS") return rota.fulfill({ status: 204, headers: cors });
    pedidos.push(rota.request().postDataJSON());
    return rota.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify({ conectado: true, mudancas: 2, desfeitas: 1 }) });
  });
  try {
    await page.goto("/agenda");
    await expect(aviso(page)).toContainText("Agenda atualizada com o Google: 2 mudanças.");
    expect(pedidos).toContainEqual({ acao: "sincronizar" });
  } finally {
    await page.unroute("**/rest/v1/google_calendar_links*");
    await page.unroute("**/functions/v1/google-agenda");
  }
});

test("link de lembrete push: /agenda?dia=…&abrir=<item> mostra o dia e abre os detalhes; o resumo abre a Lista", async () => {
  const { data: etapa } = await db.from("service_stages").select("due_date").eq("id", ids.etapa!).single();
  await page.goto(`/agenda?dia=${etapa!.due_date}&abrir=etapa-${ids.etapa}`);
  const modal = dialogo(page);
  await expect(modal.getByRole("heading", { name: ETAPA })).toBeVisible();
  await expect(modal).toContainText("Prazo de etapa");
  // Sai da URL: recarregar não reabre o item
  await expect(page).toHaveURL(/\/agenda$/);
  await modal.getByRole("button", { name: "Fechar" }).click();
  await expect(modal).toBeHidden();

  // Item que não existe mais: a Agenda abre normal, sem janela e sem erro
  await page.goto(`/agenda?dia=${hoje}&abrir=etapa-00000000-0000-0000-0000-000000000000`);
  await expect(painel(page).locator(".fc-timeGridWeek-view")).toBeVisible();
  await expect(dialogo(page)).toHaveCount(0);

  // Resumo de vários avisos: Lista no dia
  await page.goto(`/agenda?visao=lista&dia=${etapa!.due_date}`);
  await expect(page.locator(".ag-lista")).toBeVisible();
  await expect(page.locator(".ag-lista")).toContainText(ETAPA);
  await expect(page).toHaveURL(/\/agenda\?visao=lista$/);
});

test("Até o dia: compromisso de vários dias e plantão que passa da meia-noite", async () => {
  const [segunda, terca, quarta, quinta, sexta] = [1, 2, 3, 4, 5].map((n) => somarDias(domingo, n));
  await page.goto("/agenda");
  await page.locator(".page-heading").getByRole("button", { name: "Novo compromisso" }).click();
  let modal = dialogo(page);
  const dia = () => modal.getByLabel("Dia", { exact: true });
  const ate = () => modal.getByLabel("Até o dia");
  await modal.getByLabel("Título", { exact: true }).fill(TREINAMENTO);
  await modal.getByLabel("Tipo").selectOption({ label: "Treinamento" });
  await dia().fill(terca);
  await expect(ate()).toHaveValue(terca); // vem igual ao Dia
  await expect(ate()).toHaveAttribute("min", terca); // não deixa escolher um dia antes do início
  await ate().fill(quinta);
  await dia().fill(segunda);
  await expect(ate()).toHaveValue(quarta); // mudar o Dia leva o Até o dia junto, com a mesma duração
  await modal.getByLabel("Início").fill("09:00");
  await modal.getByLabel("Fim").fill("17:00");
  await modal.getByRole("button", { name: "Salvar compromisso" }).click();
  await expect(aviso(page)).toContainText("Compromisso criado.");
  await expect(modal).toBeHidden();
  const t = await compromisso(TREINAMENTO);
  expect(t).toMatchObject({ kind: "training", all_day: false, status: "scheduled" });
  // 09:00 de segunda a 17:00 de quarta, em Brasília (UTC-3)
  expect(new Date(t!.starts_at).toISOString()).toBe(new Date(`${segunda}T12:00:00Z`).toISOString());
  expect(new Date(t!.ends_at).toISOString()).toBe(new Date(`${quarta}T20:00:00Z`).toISOString());
  await expect(evento(page, TREINAMENTO).first()).toBeVisible();

  // Editar reabre com o dia em que termina
  await evento(page, TREINAMENTO).first().click();
  await dialogo(page).getByRole("button", { name: "Editar", exact: true }).click();
  modal = dialogo(page);
  await expect(modal.getByRole("heading", { name: "Editar compromisso" })).toBeVisible();
  await expect(dia()).toHaveValue(segunda);
  await expect(ate()).toHaveValue(quarta);
  await modal.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(modal).toBeHidden();

  // Plantão das 22:00 às 06:00: o fim fica no dia seguinte
  await page.locator(".page-heading").getByRole("button", { name: "Novo compromisso" }).click();
  modal = dialogo(page);
  await modal.getByLabel("Título", { exact: true }).fill(PLANTAO);
  await dia().fill(quinta);
  await modal.getByLabel("Início").fill("22:00");
  await expect(modal.getByLabel("Fim")).toHaveValue("23:00");
  await ate().fill(sexta);
  await modal.getByLabel("Fim").fill("06:00");
  await modal.getByRole("button", { name: "Salvar compromisso" }).click();
  await expect(aviso(page)).toContainText("Compromisso criado.");
  await expect(modal).toBeHidden();
  const p = await compromisso(PLANTAO);
  expect(new Date(p!.starts_at).toISOString()).toBe(new Date(`${sexta}T01:00:00Z`).toISOString());
  expect(new Date(p!.ends_at).toISOString()).toBe(new Date(`${sexta}T09:00:00Z`).toISOString());
  await expect(evento(page, PLANTAO).first()).toBeVisible();
});

test("celular: abre na visão Dia, anda dia a dia e não arrasta", async ({ browser }) => {
  const cel = await novaPaginaCom(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await entrar(cel, esc.email);
    await cel.goto("/agenda");
    await expect(abas(cel).getByRole("tab")).toHaveText(["Agenda", "Diário técnico"]);
    await expect(visoes(cel).getByRole("tab")).toHaveText(["Dia", "Semana", "Mês", "Lista"]);
    await expect(visoes(cel).getByRole("tab", { name: "Dia" })).toHaveAttribute("aria-selected", "true");
    await expect(painel(cel).locator(".fc-timeGridDay-view")).toBeVisible();
    const rotulo = cel.locator(".ag-rotulo");
    const agora = await rotulo.textContent();
    await cel.getByRole("button", { name: "Próximo período" }).click();
    await expect(rotulo).not.toHaveText(agora ?? "");
    await cel.getByRole("button", { name: "Hoje", exact: true }).click();
    await expect(evento(cel, REUNIAO_EDITADA)).toBeVisible();
    await expect(painel(cel).locator(".fc-event-draggable")).toHaveCount(0);
    // Sem rolagem para o lado
    expect(await cel.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  } finally {
    await cel.context().close();
  }
});
