import { describe, expect, it } from "vitest";
import { verificarSistema } from "./saude-sistema";

const URL_BASE = "http://supabase.teste";
const resposta = (status: number, corpo?: unknown) => new Response(corpo === undefined ? null : JSON.stringify(corpo), { status });

/** fetch falso: devolve por caminho (auth ou rest) e conta as chamadas. */
function falso(auth: () => Promise<Response>, rest: () => Promise<Response>) {
  const chamadas: string[] = [];
  const fetchImpl = (async (url: string) => {
    chamadas.push(url);
    return url.includes("/auth/v1/health") ? auth() : rest();
  }) as unknown as typeof fetch;
  return { fetchImpl, chamadas };
}

const opcoes = (fetchImpl: typeof fetch, extra = {}) => ({ url: `${URL_BASE}/`, chave: "anon", fetchImpl, online: true, ...extra });

describe("diagnóstico antes do login", () => {
  it("tudo verde: Auth 200 e banco recusando a chave pública com código do Postgres", async () => {
    const { fetchImpl, chamadas } = falso(async () => resposta(200), async () => resposta(401, { code: "42501", message: "permission denied" }));
    const r = await verificarSistema(opcoes(fetchImpl));
    expect(r.geral).toBe("ok");
    expect(r.login).toMatchObject({ estado: "ok", detalhe: "Respondendo" });
    expect(r.banco).toMatchObject({ estado: "ok", detalhe: "Respondendo" });
    expect(chamadas).toEqual([`${URL_BASE}/auth/v1/health`, `${URL_BASE}/rest/v1/profiles?select=id&limit=1`]);
  });

  it("lista vazia (200, RLS sem login) também prova que o banco respondeu", async () => {
    const { fetchImpl } = falso(async () => resposta(200), async () => resposta(200, []));
    expect((await verificarSistema(opcoes(fetchImpl))).banco.estado).toBe("ok");
  });

  it("504 no banco derruba o geral, e o login continua ok", async () => {
    const { fetchImpl } = falso(async () => resposta(200), async () => resposta(504));
    const r = await verificarSistema(opcoes(fetchImpl));
    expect(r.geral).toBe("fora");
    expect(r.login.estado).toBe("ok");
    expect(r.banco).toMatchObject({ estado: "fora", detalhe: "Erro 504 do servidor" });
  });

  it("401 sem código do Postgres (chave recusada no gateway) não conta como banco no ar", async () => {
    const { fetchImpl } = falso(async () => resposta(200), async () => resposta(401, { message: "Invalid API key" }));
    expect((await verificarSistema(opcoes(fetchImpl))).banco.estado).toBe("fora");
  });

  it("429 vira lento, não fora", async () => {
    const { fetchImpl } = falso(async () => resposta(200), async () => resposta(429));
    const r = await verificarSistema(opcoes(fetchImpl));
    expect(r.geral).toBe("lento");
    expect(r.banco.detalhe).toBe("Muitos acessos no momento");
  });

  it("resposta demorada vira lento, com o tempo em segundos", async () => {
    let t = 0;
    const { fetchImpl } = falso(async () => { t += 3100; return resposta(200); }, async () => resposta(200, []));
    const r = await verificarSistema(opcoes(fetchImpl, { agora: () => t }));
    expect(r.geral).toBe("lento");
    expect(r.login.detalhe).toMatch(/^Lento \(\d+,\d s\)$/);
  });

  it("erro de rede e tempo esgotado viram fora", async () => {
    const erroRede = falso(async () => { throw new TypeError("Failed to fetch"); }, async () => resposta(200, []));
    expect((await verificarSistema(opcoes(erroRede.fetchImpl))).login).toMatchObject({ estado: "fora", detalhe: "Sem conexão com o servidor" });

    const lento = (async (_url: string, init?: RequestInit) => new Promise<Response>((_, rejeitar) => {
      init?.signal?.addEventListener("abort", () => rejeitar(Object.assign(new Error("abort"), { name: "AbortError" })));
    })) as unknown as typeof fetch;
    const r = await verificarSistema(opcoes(lento, { limiteMs: 20 }));
    expect(r.geral).toBe("fora");
    expect(r.banco.detalhe).toBe("Sem resposta em 0 s");
  });

  it("sem internet nem tenta a rede", async () => {
    const { fetchImpl, chamadas } = falso(async () => resposta(200), async () => resposta(200, []));
    const r = await verificarSistema(opcoes(fetchImpl, { online: false }));
    expect(r).toMatchObject({ geral: "fora", internet: false });
    expect(r.login.detalhe).toBe("Sem internet neste aparelho");
    expect(chamadas).toEqual([]);
  });

  it("sem URL ou chave configurada avisa em vez de chamar a rede", async () => {
    const { fetchImpl, chamadas } = falso(async () => resposta(200), async () => resposta(200, []));
    const r = await verificarSistema({ url: "", chave: "", fetchImpl, online: true });
    expect(r.geral).toBe("fora");
    expect(r.banco.detalhe).toBe("Sistema sem configuração do servidor");
    expect(chamadas).toEqual([]);
  });
});
