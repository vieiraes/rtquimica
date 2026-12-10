// Regra do CRQ: cada químico é RT de até N empresas ao mesmo tempo (N em platform_settings, hoje 6), em todos os
// planos. Conta empresas (clientes) distintas com RT ativa ou pendente do químico, não o escritório inteiro: no seed, a
// Mariana (titular do escritório A) tem RTs ativas e a Carla (equipe do mesmo escritório) chega às 6 dela.
// Teste pela API do Supabase local com o login da Carla; RTs e clientes criados aqui são apagados no fim.
import { expect, test } from "@playwright/test";
import { CARLA, SENHA_SEED, supabaseLocal } from "./ajuda";

const ESCRITORIO_A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const sufixo = Date.now().toString(36);
const marca = `E2E CRQ ${sufixo}`;
const db = supabaseLocal();
let carlaId = "";
let crq = 6;

/** CNPJ só para teste: 14 dígitos únicos por rodada e por empresa (o banco não confere os dígitos verificadores). */
const cnpj = (n: number) => `9${String(Date.now()).slice(-9)}${String(n).padStart(4, "0")}`;
const cnpjs = new Map<number, string>();
const novaRt = (n: number, status = "active") => {
  if (!cnpjs.has(n)) cnpjs.set(n, cnpj(n));
  return {
    tenant_id: ESCRITORIO_A,
    user_id: carlaId,
    company_name: `${marca} ${n}`,
    company_cnpj: cnpjs.get(n),
    document_type: "TRT",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 200 * 86_400_000).toISOString().slice(0, 10),
    status,
    crq_region: "CRQ-IV",
  };
};

test.beforeAll(async () => {
  const { data, error } = await db.auth.signInWithPassword({ email: CARLA, password: SENHA_SEED });
  if (error) throw error;
  carlaId = data.user.id;
  const { data: n } = await db.rpc("crq_max_active_rts");
  if (typeof n === "number") crq = n;
});

test.afterAll(async () => {
  await db.from("technical_responsibilities").delete().like("company_name", `${marca}%`);
  await db.from("clients").delete().like("name", `${marca}%`);
});

async function empresasDaCarla() {
  const { data } = await db.from("technical_responsibilities").select("client_id").eq("user_id", carlaId).in("status", ["active", "pending"]);
  return new Set((data ?? []).map((r) => r.client_id)).size;
}

test("cada químico é RT das próprias empresas até o número do CRQ; a empresa seguinte é recusada", async () => {
  const { count: doEscritorio } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true })
    .eq("tenant_id", ESCRITORIO_A).eq("status", "active").neq("user_id", carlaId);
  expect(doEscritorio ?? 0).toBeGreaterThan(0); // a Mariana já tem RTs ativas no mesmo escritório, e elas não contam para a Carla

  const vagas = crq - (await empresasDaCarla());
  for (let n = 1; n <= vagas; n++) {
    const { error } = await db.from("technical_responsibilities").insert(novaRt(n));
    expect(error, `empresa ${n} da Carla`).toBeNull();
  }
  expect(await empresasDaCarla()).toBe(crq);

  const { error } = await db.from("technical_responsibilities").insert(novaRt(90));
  expect(error?.message).toContain(`O CRQ permite ser responsável técnico de até ${crq} empresas ao mesmo tempo.`);
});

test("uma segunda RT da mesma empresa não ocupa outra vaga", async () => {
  const { error } = await db.from("technical_responsibilities").insert({ ...novaRt(1, "pending"), document_type: "ART" });
  expect(error).toBeNull();
  expect(await empresasDaCarla()).toBe(crq);
});

test("reativar a RT encerrada de outra empresa também respeita o CRQ", async () => {
  const { data: encerrada, error } = await db.from("technical_responsibilities").insert(novaRt(91, "canceled")).select("id").single();
  expect(error).toBeNull();
  const { error: erroReativar } = await db.from("technical_responsibilities").update({ status: "active" }).eq("id", encerrada!.id);
  expect(erroReativar?.message).toContain("Encerre uma RT para assumir outra empresa.");
});
