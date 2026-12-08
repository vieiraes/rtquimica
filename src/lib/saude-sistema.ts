// Diagnóstico antes do login (mesmo modelo do BVM): a internet do navegador, o servidor de login (Auth) e o banco
// respondem? Só pedidos anônimos (chave pública), então roda na tela de entrar. Nunca bloqueia o botão de entrar:
// só explica por que o login pode falhar.
//
// Banco: `GET /rest/v1/profiles?select=id&limit=1` com a chave pública. Sem login o RLS devolve lista vazia (200) ou
// o Postgres recusa com um código (401/403 com `code`): as duas respostas provam que a API chegou ao banco.
// 5xx, 429, demora e erro de rede não contam.

export type EstadoSaude = "ok" | "lento" | "fora";

export interface Verificacao {
  estado: EstadoSaude;
  /** Ida e volta em ms (sem valor quando o pedido nem completou). */
  ms?: number;
  detalhe: string;
}

export interface SaudeSistema {
  geral: EstadoSaude;
  internet: boolean;
  login: Verificacao;
  banco: Verificacao;
  verificadoEm: string;
}

export interface OpcoesSaude {
  url: string;
  chave: string;
  fetchImpl?: typeof fetch;
  limiteMs?: number;
  /** Acima disso a resposta é "lenta" (ainda dá para usar). */
  lentoMs?: number;
  online?: boolean;
  agora?: () => number;
}

const pior = (...e: EstadoSaude[]): EstadoSaude => (e.includes("fora") ? "fora" : e.includes("lento") ? "lento" : "ok");

type Comum = { chave: string; limiteMs: number; lentoMs: number; fetchImpl: typeof fetch; agora: () => number };

async function sondar(url: string, o: Comum, julgar: (r: Response) => Promise<Verificacao | null>): Promise<Verificacao> {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), o.limiteMs);
  const inicio = o.agora();
  try {
    const r = await o.fetchImpl(url, { headers: { apikey: o.chave, Authorization: `Bearer ${o.chave}` }, signal: controle.signal });
    const ms = Math.round(o.agora() - inicio);
    const veredito = await julgar(r);
    if (!veredito) return { estado: "fora", ms, detalhe: `Erro ${r.status} do servidor` };
    if (veredito.estado === "ok" && ms > o.lentoMs) return { estado: "lento", ms, detalhe: `Lento (${(ms / 1000).toFixed(1).replace(".", ",")} s)` };
    return { ...veredito, ms };
  } catch (e) {
    const estourou = (e as { name?: string })?.name === "AbortError";
    return { estado: "fora", detalhe: estourou ? `Sem resposta em ${Math.round(o.limiteMs / 1000)} s` : "Sem conexão com o servidor" };
  } finally {
    clearTimeout(relogio);
  }
}

export async function verificarSistema(opcoes: OpcoesSaude): Promise<SaudeSistema> {
  const verificadoEm = new Date().toISOString();
  const online = opcoes.online ?? (typeof navigator === "undefined" || navigator.onLine !== false);
  if (!online) {
    const fora: Verificacao = { estado: "fora", detalhe: "Sem internet neste aparelho" };
    return { geral: "fora", internet: false, login: fora, banco: fora, verificadoEm };
  }
  if (!opcoes.url || !opcoes.chave) {
    const fora: Verificacao = { estado: "fora", detalhe: "Sistema sem configuração do servidor" };
    return { geral: "fora", internet: true, login: fora, banco: fora, verificadoEm };
  }

  const base = opcoes.url.replace(/\/$/, "");
  const comum: Comum = {
    chave: opcoes.chave,
    limiteMs: opcoes.limiteMs ?? 8000,
    lentoMs: opcoes.lentoMs ?? 2500,
    fetchImpl: opcoes.fetchImpl ?? ((...a: Parameters<typeof fetch>) => fetch(...a)),
    agora: opcoes.agora ?? (() => performance.now()),
  };

  const [login, banco] = await Promise.all([
    sondar(`${base}/auth/v1/health`, comum, async (r) => (r.status === 200 ? { estado: "ok", detalhe: "Respondendo" } : null)),
    sondar(`${base}/rest/v1/profiles?select=id&limit=1`, comum, async (r) => {
      if (r.status === 200) return { estado: "ok", detalhe: "Respondendo" };
      if (r.status === 401 || r.status === 403) {
        const corpo = await r.json().catch(() => null);
        if (corpo && typeof corpo.code === "string") return { estado: "ok", detalhe: "Respondendo" };
      }
      if (r.status === 429) return { estado: "lento", detalhe: "Muitos acessos no momento" };
      return null;
    }),
  ]);

  return { geral: pior(login.estado, banco.estado), internet: true, login, banco, verificadoEm };
}
