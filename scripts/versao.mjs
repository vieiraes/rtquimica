// Sobe o patch da versão do sistema (0.1.0 -> 0.1.1) no package.json (e no lock). Roda no deploy, antes do commit e do
// build (ver CLAUDE.md), e não a cada build: o build local de conferência não muda a versão. O /version.json da
// produção sai do build (vite.config.ts), com versão, commit e data.
import fs from "node:fs";

const pkgUrl = new URL("../package.json", import.meta.url);
const pkg = JSON.parse(fs.readFileSync(pkgUrl, "utf8"));
const partes = String(pkg.version || "0.0.0").split(".").map((n) => parseInt(n, 10) || 0);
while (partes.length < 3) partes.push(0);
partes[2] += 1;
pkg.version = partes.slice(0, 3).join(".");
fs.writeFileSync(pkgUrl, `${JSON.stringify(pkg, null, 2)}\n`);

const lockUrl = new URL("../package-lock.json", import.meta.url);
if (fs.existsSync(lockUrl)) {
  const lock = JSON.parse(fs.readFileSync(lockUrl, "utf8"));
  lock.version = pkg.version;
  if (lock.packages?.[""]) lock.packages[""].version = pkg.version;
  fs.writeFileSync(lockUrl, `${JSON.stringify(lock, null, 2)}\n`);
}

console.log(`versão -> v${pkg.version}`);
