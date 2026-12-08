// Limite do plano: 6 RTs em vigor por químico (não pelo escritório). No seed, a Mariana (titular do escritório A) tem 3
// RTs ativas; a Carla (equipe do mesmo escritório) consegue ter as 6 dela, e a 7ª é recusada pelo banco.
// Teste pela API do Supabase local com o login da Carla; as RTs criadas aqui são apagadas no fim.
import { expect, test } from "@playwright/test";
import { CARLA, SENHA_SEED, supabaseLocal } from "./ajuda";

const ESCRITORIO_A = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const marca = `E2E Limite ${Date.now().toString(36)}`;
const db = supabaseLocal();
let carlaId = "";

const novaRt = (n: number) => ({
  tenant_id: ESCRITORIO_A,
  user_id: carlaId,
  company_name: `${marca} ${n}`,
  company_cnpj: "00.000.000/0001-00",
  document_type: "TRT",
  start_date: new Date().toISOString().slice(0, 10),
  end_date: new Date(Date.now() + 200 * 86_400_000).toISOString().slice(0, 10),
  status: "active",
  crq_region: "CRQ-IV",
});

test.beforeAll(async () => {
  const { data, error } = await db.auth.signInWithPassword({ email: CARLA, password: SENHA_SEED });
  if (error) throw error;
  carlaId = data.user.id;
});

test.afterAll(async () => {
  await db.from("technical_responsibilities").delete().like("company_name", `${marca}%`);
});

test("cada químico do escritório tem as próprias 6 RTs ativas; a 7ª é recusada", async () => {
  const { count: doEscritorio } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true })
    .eq("tenant_id", ESCRITORIO_A).eq("status", "active").neq("user_id", carlaId);
  expect(doEscritorio ?? 0).toBeGreaterThan(0); // a Mariana já tem RTs ativas no mesmo escritório

  const { count: daCarla } = await db.from("technical_responsibilities").select("id", { count: "exact", head: true })
    .eq("user_id", carlaId).eq("status", "active");
  const vagas = 6 - (daCarla ?? 0);
  for (let n = 1; n <= vagas; n++) {
    const { error } = await db.from("technical_responsibilities").insert(novaRt(n));
    expect(error, `RT ${n} da Carla`).toBeNull();
  }

  const { error } = await db.from("technical_responsibilities").insert(novaRt(7));
  expect(error?.message).toContain("Limite de 6 RTs em vigor por químico atingido (limite do plano)");
});

test("reativar uma RT encerrada também respeita o limite do químico", async () => {
  const { data: encerrada, error } = await db.from("technical_responsibilities").insert({ ...novaRt(8), status: "canceled" }).select("id").single();
  expect(error).toBeNull();
  const { error: erroReativar } = await db.from("technical_responsibilities").update({ status: "active" }).eq("id", encerrada!.id);
  expect(erroReativar?.message).toContain("por químico");
});
