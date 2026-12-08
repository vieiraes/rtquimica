// Versão do sistema (mesmo modelo do BVM). O número vem do package.json e o hash do commit no momento do build,
// os dois injetados pelo Vite (`define` em vite.config.ts). `*` no fim do hash = build com mudança não commitada.
// O número sobe com `npm run versao`, no passo de deploy (ver CLAUDE.md); a produção também expõe /version.json.
declare const __APP_VERSION__: string;
declare const __BUILD_TIME__: string;
declare const __GIT_TAG__: string;

export const VERSAO: string = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.0.0-dev";
export const DATA_BUILD: string = typeof __BUILD_TIME__ !== "undefined" ? __BUILD_TIME__ : "";
export const COMMIT: string = typeof __GIT_TAG__ !== "undefined" ? __GIT_TAG__ : "dev";

/** Texto do tooltip: versão, commit e quando o build foi gerado. */
export function descricaoVersao(versao = VERSAO, commit = COMMIT, dataBuild = DATA_BUILD) {
  const quando = dataBuild ? ` · build de ${new Date(dataBuild).toLocaleString("pt-BR")}` : "";
  return `RTQuímico v${versao} · commit ${commit}${quando}`;
}
