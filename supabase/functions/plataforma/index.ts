// Gestão de clientes pela gestão do produto (só superadmin): cria cliente (escritório + titular com senha temporária),
// edita escritório e químico, pausa e reativa a assinatura, arquiva e restaura (soft delete), exclui de vez um
// escritório arquivado (pedido de eliminação da LGPD) e gera nova senha temporária.
// Bloqueio de login = ban no Auth (o mesmo do "desativar acesso" da função equipe).
import { cors, quemChama, respostaJson } from "../_shared/comum.ts";
import { gerarSenhaTemporaria } from "../_shared/senha.ts";
import { confirmaExclusao, validarEdicaoEscritorio, validarEdicaoQuimico, validarNovoCliente } from "../_shared/plataforma.ts";

type Db = NonNullable<Awaited<ReturnType<typeof quemChama>>>["db"];

const PAPEIS_QUIMICO = ["tenant_admin", "tenant_member"];
const BANIDO = "876000h"; // ~100 anos: o mesmo valor da função equipe
const TRINTA_DIAS = 30 * 86_400_000;

async function banir(db: Db, ids: string[], banido: boolean) {
  for (const id of ids) {
    const { error } = await db.auth.admin.updateUserById(id, { ban_duration: banido ? BANIDO : "none" });
    if (error) throw error;
  }
}

/** Apaga uma pasta do Storage com as subpastas (o list do Storage não é recursivo). */
async function apagarPasta(db: Db, bucket: string, pasta: string) {
  const arquivos: string[] = [];
  const percorrer = async (prefixo: string) => {
    const { data } = await db.storage.from(bucket).list(prefixo, { limit: 1000 });
    for (const item of data ?? []) {
      const caminho = `${prefixo}/${item.name}`;
      if (item.id === null) await percorrer(caminho); // pasta
      else arquivos.push(caminho);
    }
  };
  await percorrer(pasta);
  for (let i = 0; i < arquivos.length; i += 100) await db.storage.from(bucket).remove(arquivos.slice(i, i + 100));
}

/** Escritório de cliente: existe e não é o da gestão do produto (onde mora o superadmin). */
async function escritorioDeCliente(db: Db, id: string) {
  const { data: escritorio } = await db.from("tenants").select("id, name, subscription_status, paid_until, archived_at").eq("id", id).maybeSingle();
  if (!escritorio) return null;
  const { count } = await db.from("profiles").select("id", { count: "exact", head: true }).eq("tenant_id", id).eq("role", "superadmin");
  return count ? null : escritorio;
}

async function quimico(db: Db, id: string) {
  const { data } = await db.from("profiles").select("id, name, email, role, tenant_id, active, deleted_at").eq("id", id).maybeSingle();
  return data && PAPEIS_QUIMICO.includes(data.role) ? data : null;
}

async function emailEmUso(db: Db, email: string, exceto?: string) {
  let consulta = db.from("profiles").select("id").eq("email", email);
  if (exceto) consulta = consulta.neq("id", exceto);
  const { data } = await consulta.limit(1);
  return Boolean(data?.length);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return respostaJson(405, { erro: "método não permitido" });
  const quem = await quemChama(req);
  if (!quem) return respostaJson(401, { erro: "não autenticado" });
  if (quem.papel !== "superadmin") return respostaJson(403, { erro: "Só a gestão do produto gerencia os clientes." });
  const { db } = quem;

  const corpo = await req.json().catch(() => ({})) as Record<string, unknown>;
  const acao = String(corpo.acao ?? "");

  try {
    // Cliente novo: escritório + titular. O titular recebe uma senha temporária (mostrada uma vez) e troca no 1º login.
    if (acao === "criar_cliente") {
      const v = validarNovoCliente(corpo);
      if (!v.ok) return respostaJson(400, { erro: v.erro });
      const { escritorio, nome, email, emailCobranca } = v.valor;
      if (await emailEmUso(db, email)) return respostaJson(409, { erro: "Esse e-mail já tem conta no RTQuímico." });

      const { data: tenant, error: erroTenant } = await db.from("tenants").insert({ name: escritorio, plan: "basic", billing_email: emailCobranca ?? email }).select("id").single();
      if (erroTenant || !tenant) throw erroTenant ?? new Error("escritório não criado");

      const senha = gerarSenhaTemporaria();
      const { data: criado, error: erroUsuario } = await db.auth.admin.createUser({
        email, password: senha, email_confirm: true,
        app_metadata: { tenant_id: tenant.id, role: "tenant_admin" },
        user_metadata: { nome },
      });
      if (erroUsuario || !criado.user) {
        await db.from("tenants").delete().eq("id", tenant.id);
        throw erroUsuario ?? new Error("usuário não criado");
      }
      // O Auth grava o app_metadata depois do INSERT, então o handle_new_user cria um workspace avulso:
      // o perfil vai para o escritório certo e o avulso é apagado (o mesmo da função equipe)
      const { data: perfil } = await db.from("profiles").select("tenant_id").eq("id", criado.user.id).single();
      const { error: erroPerfil } = await db.from("profiles").update({ tenant_id: tenant.id, role: "tenant_admin", must_change_password: true }).eq("id", criado.user.id);
      if (erroPerfil) {
        await db.auth.admin.deleteUser(criado.user.id);
        await db.from("tenants").delete().eq("id", tenant.id);
        throw erroPerfil;
      }
      if (perfil?.tenant_id && perfil.tenant_id !== tenant.id) await db.from("tenants").delete().eq("id", perfil.tenant_id);
      return respostaJson(200, { tenant_id: tenant.id, user_id: criado.user.id, email, senha_temporaria: senha });
    }

    // ---------- Escritório ----------
    if (["editar_escritorio", "pausar", "reativar", "arquivar", "restaurar", "excluir_escritorio"].includes(acao)) {
      const escritorio = await escritorioDeCliente(db, String(corpo.tenant_id ?? ""));
      if (!escritorio) return respostaJson(404, { erro: "Escritório não encontrado." });
      const id = escritorio.id;

      if (acao === "editar_escritorio") {
        const v = validarEdicaoEscritorio(corpo);
        if (!v.ok) return respostaJson(400, { erro: v.erro });
        const pausa = v.valor.subscription_status === "paused"
          ? (escritorio.subscription_status === "paused" ? {} : { paused_at: new Date().toISOString() })
          : { paused_at: null };
        const { error } = await db.from("tenants").update({ ...v.valor, ...pausa }).eq("id", id);
        if (error) throw error;
        return respostaJson(200, { ok: true });
      }

      if (acao === "pausar") {
        const { error } = await db.from("tenants").update({ subscription_status: "paused", paused_at: new Date().toISOString() }).eq("id", id);
        if (error) throw error;
        return respostaJson(200, { situacao: "paused" });
      }

      // Reativa como assinatura ativa; se o "pago até" já passou, libera 30 dias a partir de hoje
      if (acao === "reativar") {
        const pagoAte = escritorio.paid_until && new Date(escritorio.paid_until).getTime() > Date.now()
          ? escritorio.paid_until
          : new Date(Date.now() + TRINTA_DIAS).toISOString();
        const { error } = await db.from("tenants").update({ subscription_status: "active", paid_until: pagoAte, paused_at: null }).eq("id", id);
        if (error) throw error;
        return respostaJson(200, { situacao: "active", pago_ate: pagoAte });
      }

      const { data: pessoas } = await db.from("profiles").select("id, active, deleted_at").eq("tenant_id", id);
      const todos = (pessoas ?? []).map((p) => p.id);

      if (acao === "arquivar") {
        await banir(db, todos, true);
        const { error } = await db.from("tenants").update({ archived_at: new Date().toISOString() }).eq("id", id);
        if (error) throw error;
        return respostaJson(200, { arquivado: true });
      }

      // Restaura o escritório; volta o login de quem não estava desativado nem excluído antes
      if (acao === "restaurar") {
        const { error } = await db.from("tenants").update({ archived_at: null }).eq("id", id);
        if (error) throw error;
        await banir(db, (pessoas ?? []).filter((p) => p.active !== false && !p.deleted_at).map((p) => p.id), false);
        return respostaJson(200, { arquivado: false });
      }

      // Exclusão definitiva (LGPD): só arquivado e com o nome digitado; apaga logins, dados (cascade) e arquivos
      if (acao === "excluir_escritorio") {
        if (!escritorio.archived_at) return respostaJson(400, { erro: "Arquive o escritório antes de excluir de vez." });
        if (!confirmaExclusao(String(corpo.confirmacao ?? ""), escritorio.name)) return respostaJson(400, { erro: "O nome digitado não confere." });
        await apagarPasta(db, "documentos", id);
        for (const pessoa of todos) {
          await apagarPasta(db, "financeiro", pessoa);
          await apagarPasta(db, "fotos", pessoa);
          const { error } = await db.auth.admin.deleteUser(pessoa);
          if (error) throw error;
        }
        const { error } = await db.from("tenants").delete().eq("id", id);
        if (error) throw error;
        return respostaJson(200, { excluido: true });
      }
    }

    // ---------- Químico ----------
    if (["editar_quimico", "excluir_quimico", "restaurar_quimico", "senha_temporaria"].includes(acao)) {
      const alvo = await quimico(db, String(corpo.user_id ?? ""));
      if (!alvo) return respostaJson(404, { erro: "Químico não encontrado." });

      if (acao === "editar_quimico") {
        const v = validarEdicaoQuimico(corpo);
        if (!v.ok) return respostaJson(400, { erro: v.erro });
        if (v.valor.email !== alvo.email) {
          if (await emailEmUso(db, v.valor.email, alvo.id)) return respostaJson(409, { erro: "Esse e-mail já tem conta no RTQuímico." });
          const { error } = await db.auth.admin.updateUserById(alvo.id, { email: v.valor.email, email_confirm: true });
          if (error) throw error;
        }
        const { error } = await db.from("profiles").update({ name: v.valor.nome, email: v.valor.email }).eq("id", alvo.id);
        if (error) throw error;
        return respostaJson(200, { ok: true });
      }

      // Soft delete: some das listas e perde o login; RTs, diário e financeiro ficam guardados
      if (acao === "excluir_quimico") {
        await banir(db, [alvo.id], true);
        const { error } = await db.from("profiles").update({ deleted_at: new Date().toISOString(), active: false }).eq("id", alvo.id);
        if (error) throw error;
        return respostaJson(200, { excluido: true });
      }

      if (acao === "restaurar_quimico") {
        const { data: escritorio } = await db.from("tenants").select("archived_at").eq("id", alvo.tenant_id).maybeSingle();
        const { error } = await db.from("profiles").update({ deleted_at: null, active: true }).eq("id", alvo.id);
        if (error) throw error;
        if (!escritorio?.archived_at) await banir(db, [alvo.id], false);
        return respostaJson(200, { restaurado: true, escritorio_arquivado: Boolean(escritorio?.archived_at) });
      }

      if (acao === "senha_temporaria") {
        if (alvo.deleted_at) return respostaJson(400, { erro: "Restaure a conta antes de gerar uma senha." });
        const senha = gerarSenhaTemporaria();
        const { error } = await db.auth.admin.updateUserById(alvo.id, { password: senha });
        if (error) throw error;
        await db.from("profiles").update({ must_change_password: true }).eq("id", alvo.id);
        return respostaJson(200, { email: alvo.email, senha_temporaria: senha });
      }
    }

    return respostaJson(400, { erro: "ação desconhecida" });
  } catch (erro) {
    console.error(acao, erro);
    return respostaJson(500, { erro: "Não consegui concluir. Tente de novo." });
  }
});
