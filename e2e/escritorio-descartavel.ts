// Escritório descartável para os E2E de regressão: o superadmin cria um cliente novo (teste grátis em dia), o titular
// troca a senha temporária pela do seed e, no fim, o escritório é arquivado e excluído de vez (pessoas, dados e arquivos).
// Assim cada arquivo de teste começa limpo e não depende dos dados do seed (a Mariana, por exemplo, pode estar vencida).
import { SENHA_SEED, SUPERADMIN, supabaseLocal } from "./ajuda";

export interface EscritorioE2E {
  tenantId: string;
  userId: string;
  email: string;
  nome: string;
  escritorio: string;
  /** Arquiva e exclui de vez. Pode chamar mais de uma vez. */
  apagar: () => Promise<void>;
}

async function comoSuperadmin() {
  const db = supabaseLocal();
  const { error } = await db.auth.signInWithPassword({ email: SUPERADMIN, password: SENHA_SEED });
  if (error) throw error;
  return db;
}

/** Cria o escritório e deixa o titular pronto para entrar com a senha do seed (os termos são aceitos na tela). */
export async function criarEscritorioE2E(rotulo: string): Promise<EscritorioE2E> {
  const marca = `${rotulo} ${Date.now().toString(36)}`;
  const nome = `E2E Químico ${marca}`;
  const escritorio = `E2E Escritório ${marca}`;
  const email = `e2e-${rotulo.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}@rtquimico.local`;

  const gestao = await comoSuperadmin();
  const { data, error } = await gestao.functions.invoke("plataforma", { body: { acao: "criar_cliente", nome, email, escritorio } });
  if (error) throw new Error(`criar_cliente falhou: ${error.message}`);
  const { tenant_id: tenantId, user_id: userId, senha_temporaria: senha } = data as { tenant_id: string; user_id: string; senha_temporaria: string };

  // Troca da senha temporária, igual à tela "Troque a senha temporária"
  const titular = supabaseLocal();
  const entrou = await titular.auth.signInWithPassword({ email, password: senha });
  if (entrou.error) throw entrou.error;
  const trocou = await titular.auth.updateUser({ password: SENHA_SEED });
  if (trocou.error) throw trocou.error;
  const concluiu = await titular.rpc("concluir_troca_de_senha");
  if (concluiu.error) throw concluiu.error;
  await titular.auth.signOut();

  let apagado = false;
  const apagar = async () => {
    if (apagado) return;
    const db = await comoSuperadmin();
    await db.functions.invoke("plataforma", { body: { acao: "arquivar", tenant_id: tenantId } });
    const { error: erro } = await db.functions.invoke("plataforma", { body: { acao: "excluir_escritorio", tenant_id: tenantId, confirmacao: escritorio } });
    if (erro) throw new Error(`excluir_escritorio falhou: ${erro.message}`);
    apagado = true;
  };

  return { tenantId, userId, email, nome, escritorio, apagar };
}

/** Cliente do Supabase local já logado com quem você indicar (para conferir no banco o que a tela gravou). */
export async function bancoComo(email: string, senha = SENHA_SEED) {
  const db = supabaseLocal();
  const { error } = await db.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
  return db;
}

