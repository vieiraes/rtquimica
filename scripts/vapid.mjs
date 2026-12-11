// Chaves VAPID das notificações push (docs/NOTIFICACOES_PUSH.md).
//
//   node scripts/vapid.mjs               Local: garante as chaves no .env.local (fora do git) e carrega no Vault do banco local.
//   node scripts/vapid.mjs --so-vault    Só carrega no Vault do banco local o que já está no .env.local (depois de "Resetar" no portal).
//   node scripts/vapid.mjs --producao    Gera um par novo para a produção e mostra na tela. Não grava nada: quem guarda é você,
//                                        nos secrets do Supabase remoto (a chave privada nunca entra no repositório).
//
// A chave pública é pública (vai no bundle, VITE_VAPID_PUBLIC_KEY). A privada só existe no .env.local, no Vault do banco local
// e nos secrets da function; por isso este script nunca a imprime no modo local.
import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENV_LOCAL = path.join(RAIZ, ".env.local");
const CONTAINER_DO_BANCO = "supabase_db_il-rtquimica";
const ASSUNTO_PADRAO = "mailto:contato@appleads.com.br";

/** Par VAPID (P-256) em base64 url-safe: pública com 65 bytes (ponto não comprimido), privada com 32. */
export function gerarPar() {
  const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const pub = publicKey.export({ format: "jwk" });
  const priv = privateKey.export({ format: "jwk" });
  const bytes = (b64) => Buffer.from(b64, "base64url");
  return {
    publica: Buffer.concat([Buffer.from([4]), bytes(pub.x), bytes(pub.y)]).toString("base64url"),
    privada: bytes(priv.d).toString("base64url"),
  };
}

function lerEnv() {
  const texto = existsSync(ENV_LOCAL) ? readFileSync(ENV_LOCAL, "utf8") : "";
  const valores = Object.fromEntries(texto.split("\n").filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  return { texto, valores };
}

function garantirNoEnvLocal() {
  const { texto, valores } = lerEnv();
  let novo = texto;
  const par = valores.VAPID_PRIVATE_KEY && valores.VAPID_PUBLIC_KEY ? { publica: valores.VAPID_PUBLIC_KEY, privada: valores.VAPID_PRIVATE_KEY } : gerarPar();
  const linhas = [];
  if (!valores.VITE_VAPID_PUBLIC_KEY) linhas.push(`VITE_VAPID_PUBLIC_KEY=${par.publica}`);
  if (!valores.VAPID_PUBLIC_KEY) linhas.push(`VAPID_PUBLIC_KEY=${par.publica}`);
  if (!valores.VAPID_PRIVATE_KEY) linhas.push(`VAPID_PRIVATE_KEY=${par.privada}`);
  if (!valores.VAPID_SUBJECT) linhas.push(`VAPID_SUBJECT=${ASSUNTO_PADRAO}`);
  if (linhas.length) {
    novo = `${texto.replace(/\n*$/, "\n")}\n# Notificações push (docs/NOTIFICACOES_PUSH.md). A pública também vai ao navegador (VITE_); a privada só às functions. Par só do ambiente local.\n${linhas.join("\n")}\n`;
    writeFileSync(ENV_LOCAL, novo);
  }
  return { ...par, assunto: valores.VAPID_SUBJECT || ASSUNTO_PADRAO, gravou: linhas.length > 0 };
}

/** Grava no Vault do banco local (a function lê de lá quando o portal não repassa os secrets). Um Resetar apaga o Vault: rode de novo. */
function carregarNoVault({ publica, privada, assunto }) {
  const sql = (nome, valor, descricao) => `
    do $$ begin
      if exists (select 1 from vault.secrets where name = '${nome}') then
        perform vault.update_secret((select id from vault.secrets where name = '${nome}'), '${valor}');
      else
        perform vault.create_secret('${valor}', '${nome}', '${descricao}');
      end if;
    end $$;`;
  const comando = [
    sql("vapid_public_key", publica, "Chave pública VAPID (notificações push, só local)"),
    sql("vapid_private_key", privada, "Chave privada VAPID (notificações push, só local)"),
    sql("vapid_subject", assunto, "Contato VAPID (notificações push, só local)"),
  ].join("\n");
  execFileSync("docker", ["exec", "-i", CONTAINER_DO_BANCO, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q"], { input: comando, stdio: ["pipe", "ignore", "inherit"] });
}

const argumentos = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  if (argumentos.includes("--producao")) {
    const par = gerarPar();
    console.log("Par VAPID novo para a PRODUÇÃO (não foi gravado em lugar nenhum):\n");
    console.log(`  Chave pública  (vai no .env.production como VITE_VAPID_PUBLIC_KEY e no secret VAPID_PUBLIC_KEY):\n    ${par.publica}\n`);
    console.log(`  Chave privada  (só no secret VAPID_PRIVATE_KEY do Supabase remoto; não coloque em arquivo do repositório):\n    ${par.privada}\n`);
    console.log(`  Contato        (secret VAPID_SUBJECT): ${ASSUNTO_PADRAO}`);
  } else {
    const { valores } = lerEnv();
    const dados = argumentos.includes("--so-vault")
      ? { publica: valores.VAPID_PUBLIC_KEY, privada: valores.VAPID_PRIVATE_KEY, assunto: valores.VAPID_SUBJECT || ASSUNTO_PADRAO, gravou: false }
      : garantirNoEnvLocal();
    if (!dados.publica || !dados.privada) {
      console.error("Não há chaves VAPID no .env.local. Rode `node scripts/vapid.mjs` sem argumentos.");
      process.exit(1);
    }
    try {
      carregarNoVault(dados);
      console.log("Chaves carregadas no Vault do banco local.");
    } catch {
      console.error("Não consegui falar com o banco local (container " + CONTAINER_DO_BANCO + "). Ligue o Supabase do RTQuímico no portal e rode de novo com --so-vault.");
    }
    console.log(dados.gravou ? ".env.local atualizado (chave pública, privada e contato)." : ".env.local já tinha as chaves.");
    console.log(`Chave pública: ${dados.publica}`);
  }
}
