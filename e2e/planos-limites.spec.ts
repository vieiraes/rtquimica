// Planos e limites configuráveis pela gestão: a aba Planos (limites de Básico, Profissional e Empresarial e a regra do
// CRQ, igual para todos), a landing mostrando os limites do plano à venda, o plano Personalizado na ficha do cliente
// (limites próprios e cobrança manual) e os limites valendo para o químico: contador do menu, Dashboard, Equipe,
// Assinatura, convite barrado e a regra do CRQ barrando a empresa a mais no banco.
// Usa um escritório descartável (não mexe no seed) e devolve os limites dos planos e a regra do CRQ como estavam.
import { expect, test, type Page } from "@playwright/test";
import { abaDaGestao, aviso, entrar, novaPagina, SUPERADMIN } from "./ajuda";
import { bancoComo, criarEscritorioE2E, type EscritorioE2E } from "./escritorio-descartavel";

test.describe.configure({ mode: "serial" });

type LinhaPlano = { plan: string; ai_calls_month: number | null; chemists: number | null };
const paraCorpo = (l: LinhaPlano) => ({ ia_pedidos_mes: l.ai_calls_month, quimicos: l.chemists });

let cliente: EscritorioE2E;
let originais: LinhaPlano[] = [];
let crqOriginal = 6;
let gestao: Page;

const marca = Date.now().toString(36);
const novaRt = (n: number) => ({
  tenant_id: cliente.tenantId,
  user_id: cliente.userId,
  company_name: `E2E Plano ${marca} ${n}`,
  company_cnpj: `8${String(Date.now()).slice(-9)}${String(n).padStart(4, "0")}`, // uma empresa por RT
  document_type: "TRT",
  start_date: new Date().toISOString().slice(0, 10),
  end_date: new Date(Date.now() + 200 * 86_400_000).toISOString().slice(0, 10),
  status: "pending",
  crq_region: "CRQ-IV",
});

async function limitesDosPlanos() {
  const { data } = await (await bancoComo(SUPERADMIN)).from("plan_limits").select("plan, ai_calls_month, chemists");
  return (data ?? []) as LinhaPlano[];
}

test.beforeAll(async ({ browser }) => {
  originais = await limitesDosPlanos();
  const { data: crq } = await (await bancoComo(SUPERADMIN)).rpc("crq_max_active_rts");
  if (typeof crq === "number") crqOriginal = crq;
  cliente = await criarEscritorioE2E("Planos");
  gestao = await novaPagina(browser);
  await entrar(gestao, SUPERADMIN);
});

test.afterAll(async () => {
  await gestao?.context().close();
  const db = await bancoComo(SUPERADMIN);
  if (originais.length) {
    await db.functions.invoke("plataforma", { body: { acao: "salvar_planos", planos: Object.fromEntries(originais.map((l) => [l.plan, paraCorpo(l)])) } });
  }
  await db.from("platform_settings").update({ value: crqOriginal }).eq("key", "crq_max_active_rts");
  await cliente?.apagar();
});

test("cliente novo entra no plano Profissional (o vendido no site)", async () => {
  const { data } = await (await bancoComo(SUPERADMIN)).from("tenants").select("plan, manual_billing").eq("id", cliente.tenantId).single();
  expect(data).toEqual({ plan: "pro", manual_billing: false });
});

test("aba Planos: recusa limite inválido, salva os limites do Profissional e registra no histórico", async () => {
  await gestao.goto("/plataforma");
  await abaDaGestao(gestao, "Planos");
  await expect(gestao).toHaveURL(/\?aba=planos/);
  const basico = gestao.getByRole("region", { name: "Básico" });
  const pro = gestao.getByRole("region", { name: "Profissional" });
  await expect(gestao.getByRole("region", { name: "Empresarial" })).toBeVisible();
  await expect(pro).toContainText("À venda no site");
  const salvar = gestao.getByRole("button", { name: "Salvar limites dos planos" });

  // O limite de RT saiu dos planos: é a regra do CRQ, num painel só
  await expect(gestao.getByText("RTs em vigor por químico")).toHaveCount(0);
  await expect(gestao.getByRole("spinbutton", { name: "Empresas com RT em vigor por químico" })).toHaveValue(String(crqOriginal));

  const basicoSemEquipe = basico.getByRole("checkbox", { name: "Sem limite: Químicos no escritório (Básico)" });
  const basicoEraSem = await basicoSemEquipe.isChecked();
  if (basicoEraSem) await basicoSemEquipe.uncheck();
  await basico.getByLabel("Químicos no escritório", { exact: true }).fill("0");
  await expect(gestao.getByRole("alert")).toContainText("Básico: Químicos no escritório: use um número inteiro de 1 a 999");
  await expect(salvar).toBeDisabled();
  if (basicoEraSem) await basicoSemEquipe.check();
  else await basico.getByLabel("Químicos no escritório", { exact: true }).fill(String(originais.find((l) => l.plan === "basic")?.chemists ?? 1));
  await expect(salvar).toBeEnabled();

  const proSemEquipe = pro.getByRole("checkbox", { name: "Sem limite: Químicos no escritório (Profissional)" });
  if (await proSemEquipe.isChecked()) await proSemEquipe.uncheck();
  await pro.getByLabel("Químicos no escritório", { exact: true }).fill("5");
  await salvar.click();
  await expect(aviso(gestao)).toContainText("Limites dos planos salvos.");
  const depois = (await limitesDosPlanos()).find((l) => l.plan === "pro");
  expect(depois).toMatchObject({ chemists: 5 });
  await expect(gestao.getByText(/Químicos no escritório: .+ → 5/).first()).toBeVisible();
  await expect(gestao.getByTestId("ia-limite-no-plano")).toHaveCount(0); // o aviso fica só na aba IA
});

test("landing: mostra os limites do plano à venda e o cartão Personalizado", async ({ browser }) => {
  const visitante = await browser.newPage();
  await visitante.goto("/");
  await expect(visitante.locator(".trust-row")).toContainText("Clientes e serviços sem limite");
  const plano = visitante.getByTestId("plano-a-venda");
  await expect(plano).toContainText("Profissional");
  await expect(plano).toContainText("R$ 79,90");
  await expect(plano).toContainText(`Clientes e serviços sem limite, e as ${crqOriginal} RTs que o CRQ permite`);
  await expect(plano).toContainText("Equipe: até 5 químicos no escritório");
  const personalizado = visitante.getByTestId("plano-personalizado");
  await expect(personalizado).toContainText("Sob consulta");
  await expect(personalizado.getByRole("link", { name: "Falar com a gente" })).toHaveAttribute("href", /^mailto:contato@appleads\.com\.br\?subject=Plano%20Personalizado/);
  await visitante.getByText("Quantos clientes posso ter?").click();
  await expect(visitante.getByText(`o CRQ permite até ${crqOriginal} empresas ao mesmo tempo`, { exact: false })).toBeVisible();
  await visitante.close();
});

test("ficha do cliente: Personalizado com limites próprios e cobrança manual, com histórico", async () => {
  await gestao.goto("/plataforma");
  await abaDaGestao(gestao, "Clientes");
  const linha = gestao.locator(".clientes-table > div", { hasText: cliente.escritorio });
  await expect(linha).toContainText("Profissional");
  await linha.locator(".cliente-nome").click();
  const secao = gestao.getByRole("dialog").getByRole("region", { name: "Plano e limites" });
  await expect(secao.getByRole("list", { name: "Limites do plano Profissional" })).toContainText("5 químicos no escritório");

  await secao.getByRole("combobox", { name: "Plano" }).selectOption("custom");
  // Os campos começam com os limites que o cliente tinha
  await expect(secao.getByLabel("Químicos no escritório", { exact: true })).toHaveValue("5");
  await secao.getByLabel("Químicos no escritório", { exact: true }).fill("1");
  await secao.getByRole("checkbox", { name: "Sem limite: Pedidos à IA por químico no mês (este cliente)" }).check();
  await expect(secao.getByLabel("Pedidos à IA por químico no mês", { exact: true })).toBeDisabled();
  await secao.getByRole("checkbox", { name: /^Cobrança manual/ }).check();
  await secao.getByRole("button", { name: "Salvar plano e limites" }).click();
  await expect(aviso(gestao)).toContainText("Plano e limites do cliente salvos.");
  await expect(secao).toContainText("Plano: Profissional → Personalizado");
  await expect(secao).toContainText("Cobrança manual ligada");

  const { data } = await (await bancoComo(SUPERADMIN)).from("tenants")
    .select("plan, limit_ai_calls_month, limit_chemists, manual_billing").eq("id", cliente.tenantId).single();
  expect(data).toEqual({ plan: "custom", limit_ai_calls_month: null, limit_chemists: 1, manual_billing: true });
  await gestao.getByRole("dialog").getByRole("button", { name: "Fechar" }).click();
});

test("limites do Personalizado valem no banco: o plano não limita RT e o convite além da equipe é recusado", async () => {
  const titular = await bancoComo(cliente.email);
  const { data: meus } = await titular.rpc("meus_limites").single();
  expect(meus).toEqual({ plano: "custom", ia_pedidos_mes: null, quimicos: 1, cobranca_manual: true, crq_empresas: crqOriginal });

  for (const n of [1, 2]) expect((await titular.from("technical_responsibilities").insert(novaRt(n))).error, `RT ${n}`).toBeNull();

  const emailConvite = `e2e-planos-convite-${marca}@rtquimico.local`;
  const convite = await titular.functions.invoke("equipe", { body: { acao: "convidar", nome: "Convite Além do Limite", email: emailConvite, celular: "" } });
  const resposta = (convite.error as { context?: Response } | null)?.context;
  expect(resposta?.status).toBe(409);
  expect((await resposta!.json()).erro).toContain("Limite de 1 químico no escritório atingido");
  const { count } = await (await bancoComo(SUPERADMIN)).from("profiles").select("id", { count: "exact", head: true }).eq("email", emailConvite);
  expect(count).toBe(0); // nada ficou criado
});

test("titular vê os limites na tela: regra do CRQ no cadastro da RT, Equipe lotada e Assinatura sem Kiwify", async ({ browser }) => {
  const pagina = await novaPagina(browser);
  await entrar(pagina, cliente.email);
  // A RT é um serviço como os outros: sem contador no menu nem cartão no Dashboard; a regra do CRQ aparece no cadastro
  await expect(pagina.locator(".nav-uso")).toHaveCount(0);
  await expect(pagina.locator(".resumo-celula", { hasText: /RT|CRQ/ })).toHaveCount(0);
  await pagina.goto("/servicos");
  await pagina.locator(".page-heading").getByRole("button", { name: "Novo serviço" }).click();
  const modal = pagina.getByRole("dialog");
  await modal.getByRole("combobox", { name: /^Serviço/ }).selectOption({ label: "Responsabilidade técnica (RT)" });
  await modal.getByRole("button", { name: "Continuar no formulário da RT" }).click();
  await expect(modal.locator(".nova-rt-crq")).toHaveText(`Regra do CRQ: você é RT de 2 de ${crqOriginal} empresas ao mesmo tempo.`);
  await modal.getByRole("button", { name: "Cancelar" }).click();
  await expect(modal).toHaveCount(0);

  await pagina.goto("/equipe");
  await expect(pagina.getByTestId("equipe-limite")).toContainText("1 de 1");
  await expect(pagina.getByRole("button", { name: "Convidar químico" })).toBeDisabled();
  await expect(pagina.getByRole("status").filter({ hasText: "A equipe chegou ao limite de 1 químico" })).toBeVisible();

  await pagina.goto("/assinatura");
  await expect(pagina.locator(".assinatura-plano")).toContainText("PLANO PERSONALIZADO");
  await expect(pagina.locator(".assinatura-plano")).toContainText("Valor combinado com o RTQuímico.");
  await expect(pagina.locator(".assinatura-plano")).toContainText(`Até ${crqOriginal} empresas com RT em vigor (regra do CRQ)`);
  await expect(pagina.locator(".assinatura-plano")).toContainText("Clientes e serviços sem limite");
  await expect(pagina.locator(".assinatura-plano")).toContainText("pedidos à IA sem limite");
  await expect(pagina.getByTestId("cobranca-manual")).toBeVisible();
  await expect(pagina.getByRole("link", { name: /^Assinar por/ })).toHaveCount(0);
  await pagina.context().close();
});

test("regra do CRQ na gestão: baixar para 2 barra a 3ª empresa, sem travar o que já existe", async () => {
  await gestao.goto("/plataforma");
  await abaDaGestao(gestao, "Planos");
  const campo = gestao.getByRole("spinbutton", { name: "Empresas com RT em vigor por químico" });
  await campo.fill("0");
  await expect(gestao.getByRole("alert").filter({ hasText: "Digite um número de 1 a 99." })).toBeVisible();
  await campo.fill("2");
  await gestao.getByRole("button", { name: "Salvar regra do CRQ" }).click();
  await expect(aviso(gestao)).toContainText("Regra do CRQ salva: até 2 empresas com RT por químico.");

  const titular = await bancoComo(cliente.email);
  const { error: terceira } = await titular.from("technical_responsibilities").insert(novaRt(3));
  expect(terceira?.message).toContain("O CRQ permite ser responsável técnico de até 2 empresas ao mesmo tempo.");

  // A RT que já existe continua podendo ser comunicada ao CRQ
  const { data: minhas } = await titular.from("technical_responsibilities").select("id").like("company_name", `E2E Plano ${marca}%`);
  expect(minhas?.length).toBe(2);
  const { error } = await titular.from("technical_responsibilities")
    .update({ crq_start_communicated_at: new Date().toISOString(), crq_start_protocol: "PROT-E2E-1" }).eq("id", minhas![0].id);
  expect(error).toBeNull();
});

test("de volta ao Profissional: os limites do plano voltam a valer", async () => {
  const gestaoApi = await bancoComo(SUPERADMIN);
  const { error } = await gestaoApi.functions.invoke("plataforma", { body: { acao: "editar_plano", tenant_id: cliente.tenantId, plano: "pro", cobranca_manual: false } });
  expect(error).toBeNull();
  const { data: meus } = await (await bancoComo(cliente.email)).rpc("meus_limites").single();
  expect(meus).toEqual({ plano: "pro", ia_pedidos_mes: originais.find((l) => l.plan === "pro")?.ai_calls_month ?? null, quimicos: 5, cobranca_manual: false, crq_empresas: 2 });
  const { data } = await gestaoApi.from("tenants").select("limit_ai_calls_month, limit_chemists").eq("id", cliente.tenantId).single();
  expect(data).toEqual({ limit_ai_calls_month: null, limit_chemists: null });
});
