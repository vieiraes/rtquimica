// Fichas em tela de notebook (v0.3.3): em 1080 e 1280 px de largura, o cabeçalho da ficha do cliente, do serviço com
// etapas abertas, da proposta e da RT não pode espremer o título nem pôr os botões por cima dele, e a página não rola
// para o lado. Abaixo de 900 px de cartão os botões descem para baixo do título (container query em .pq-ficha).
// Títulos longos de propósito, num escritório descartável.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { entrar } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

let esc: EscritorioE2E;
const erros: string[] = [];
const marca = Date.now().toString(36);
const CLIENTE = `Indústria de Saneantes e Domissanitários Água Clara do Vale ${marca}`;
const SERVICO = `Licença de funcionamento da vigilância sanitária municipal com vistoria ${marca}`;
const PROPOSTA = `Autorização de funcionamento na Anvisa para saneantes de risco dois ${marca}`;
const fichas: { nome: string; caminho: string }[] = [];

const hoje = new Date().toISOString().slice(0, 10);
const somarDias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const cnpj = `8${String(Date.now()).slice(-9)}0001`;

test.beforeAll(async () => {
  esc = await criarEscritorioE2E("Fichas");
  const db = await bancoComo(esc.email);
  const cli = await db.from("clients").insert({ tenant_id: esc.tenantId, name: CLIENTE, document_kind: "none" }).select("id").single();
  expect(cli.error).toBeNull();
  const clienteId = cli.data!.id;
  const { data: tipo } = await db.from("service_types").select("id").is("tenant_id", null).eq("name", "Licença sanitária").single();

  // Serviço não recorrente com etapas abertas: é o cabeçalho com mais botões (Concluir serviço + "Faltam 2 etapas")
  const srv = await db.from("services").insert({
    tenant_id: esc.tenantId, user_id: esc.userId, client_id: clienteId, service_type_id: tipo!.id,
    title: SERVICO, status: "active", recurring: false, start_date: somarDias(-10), due_date: somarDias(30),
  }).select("id").single();
  expect(srv.error).toBeNull();
  const etapas = await db.from("service_stages").insert([1, 2].map((position) => ({
    tenant_id: esc.tenantId, service_id: srv.data!.id, position, name: `Etapa ${position} ${marca}`, status: "todo",
  })));
  expect(etapas.error).toBeNull();

  // Proposta aguardando o cliente: Baixar PDF da proposta + Cliente aceitou
  const prop = await db.from("services").insert({
    tenant_id: esc.tenantId, user_id: esc.userId, client_id: clienteId, service_type_id: tipo!.id,
    title: PROPOSTA, status: "proposal", recurring: false, start_date: somarDias(15), due_date: somarDias(60),
    scope: "Montar o processo e protocolar.", valid_until: somarDias(20),
  }).select("id").single();
  expect(prop.error).toBeNull();

  // RT ativa: o banco cria o serviço da RT junto
  const rt = await db.from("technical_responsibilities").insert({
    tenant_id: esc.tenantId, user_id: esc.userId, company_name: CLIENTE, company_cnpj: cnpj, document_type: "ART",
    document_number: `ART-${marca}`, start_date: hoje, end_date: somarDias(300), status: "active", crq_region: "CRQ-IV",
  }).select("id, service_id").single();
  expect(rt.error).toBeNull();
  expect(rt.data!.service_id, "a RT ganhou o serviço dela").toBeTruthy();

  fichas.push(
    { nome: "cliente", caminho: `/clientes?id=${clienteId}` },
    { nome: "serviço com etapas abertas", caminho: `/servicos?id=${srv.data!.id}` },
    { nome: "proposta", caminho: `/servicos?id=${prop.data!.id}` },
    { nome: "RT", caminho: `/servicos?id=${rt.data!.service_id}` },
  );
});

test.afterEach(async () => {
  expect(erros, "nenhum erro de JavaScript na página").toEqual([]);
});

test.afterAll(async () => {
  await esc?.apagar();
});

async function paginaNaLargura(browser: Browser, largura: number, altura: number) {
  const contexto = await browser.newContext({ viewport: { width: largura, height: altura } });
  await contexto.addInitScript(() => localStorage.setItem("rtq-aviso-cookies", "2:recusado"));
  const p = await contexto.newPage();
  p.on("pageerror", (e) => erros.push(e.message));
  await entrar(p, esc.email);
  return p;
}

/** Medidas do cabeçalho da ficha aberta: título, botões e a rolagem da página. */
async function medirCabecalho(p: Page) {
  const topo = p.locator(".pq-ficha-topo").first();
  await expect(topo.locator("h2")).toBeVisible();
  return p.evaluate(() => {
    const topo = document.querySelector(".pq-ficha-topo")!;
    const h2 = topo.querySelector("h2")!.getBoundingClientRect();
    const acoes = topo.querySelector(".pq-ficha-acoes")?.getBoundingClientRect() ?? null;
    const sobrepoe = !!acoes && acoes.width > 0 && h2.left < acoes.right && acoes.left < h2.right && h2.top < acoes.bottom && acoes.top < h2.bottom;
    const doc = document.documentElement;
    return { larguraDoTitulo: Math.round(h2.width), sobrepoe, rolaParaOLado: doc.scrollWidth - doc.clientWidth };
  });
}

for (const [largura, altura] of [[1080, 675], [1280, 800]] as const) {
  test(`${largura} px: título da ficha com espaço, botões fora dele e sem rolar para o lado`, async ({ browser }) => {
    const p = await paginaNaLargura(browser, largura, altura);
    for (const ficha of fichas) {
      await p.goto(ficha.caminho);
      const m = await medirCabecalho(p);
      expect.soft(m.larguraDoTitulo, `${ficha.nome}: largura do título`).toBeGreaterThanOrEqual(300);
      expect.soft(m.sobrepoe, `${ficha.nome}: botões por cima do título`).toBe(false);
      expect.soft(m.rolaParaOLado, `${ficha.nome}: página rola para o lado`).toBeLessThanOrEqual(1);
    }
    await p.context().close();
  });
}
