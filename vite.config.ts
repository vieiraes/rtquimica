import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// Versão do sistema (mesmo modelo do BVM): número do package.json, hash do commit (+ `*` se há mudança não
// commitada) e a hora do build. Vão para o front pelo `define` (src/lib/versao.ts) e para /version.json na produção.
const versao: string = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")).version;
const dataBuild = new Date().toISOString();

function commitAtual() {
  try {
    const hash = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    const sujo = execSync("git status --porcelain", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim().length > 0;
    return hash + (sujo ? "*" : "");
  } catch {
    return "sem-git";
  }
}
const commit = commitAtual();

/** /version.json no build: conferir pelo navegador qual versão está no ar. */
const arquivoDeVersao = (): Plugin => ({
  name: "rtq-version-json",
  apply: "build",
  generateBundle() {
    this.emitFile({ type: "asset", fileName: "version.json", source: `${JSON.stringify({ version: versao, commit, builtAt: dataBuild }, null, 2)}\n` });
  },
});

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(versao),
    __BUILD_TIME__: JSON.stringify(dataBuild),
    __GIT_TAG__: JSON.stringify(commit),
  },
  plugins: [react(), arquivoDeVersao()],
});
