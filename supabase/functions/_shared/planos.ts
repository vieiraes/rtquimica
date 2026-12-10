// Planos e limites configuráveis pela gestão do produto: nomes, validação e textos de tela.
// Sem dependências: roda no Deno (função plataforma), no navegador e no Vitest.
// Os limites de cada plano ficam em plan_limits; o cliente no Personalizado (custom) tem os próprios em tenants.
// Em todo lugar, null = sem limite. As faixas abaixo são as mesmas dos checks do banco (20261209110100).
// Desde 10/12/2026 o plano não limita RT: o número de empresas com RT em vigor é regra do CRQ, igual para todos
// (platform_settings.crq_max_active_rts, migration 20261210090100), separada do plano.

export type Plano = "basic" | "pro" | "enterprise" | "custom";
export const PLANOS: Plano[] = ["basic", "pro", "enterprise", "custom"];
/** Os planos com limites próprios em plan_limits (o Personalizado tem os limites na ficha de cada cliente). */
export const PLANOS_PADRAO: Exclude<Plano, "custom">[] = ["basic", "pro", "enterprise"];
export const ROTULO_PLANO: Record<string, string> = { basic: "Básico", pro: "Profissional", enterprise: "Empresarial", custom: "Personalizado" };

/** O plano vendido no site e na Kiwify (cliente novo entra nele). */
export const PLANO_A_VENDA: Plano = "pro";
export const PRECO_A_VENDA = "R$ 79,90";

export interface Limites {
  ia_pedidos_mes: number | null;
  quimicos: number | null;
}
export type CampoLimite = keyof Limites;
export const CAMPOS_LIMITE: CampoLimite[] = ["ia_pedidos_mes", "quimicos"];

export const FAIXA: Record<CampoLimite, { rotulo: string; min: number; max: number }> = {
  ia_pedidos_mes: { rotulo: "Pedidos à IA por químico no mês", min: 0, max: 99999 },
  quimicos: { rotulo: "Químicos no escritório", min: 1, max: 999 },
};

/** Padrão de partida (o que valia antes de ser configurável). */
export const LIMITES_PADRAO: Limites = { ia_pedidos_mes: 60, quimicos: null };

/** Regra do CRQ (informada pelo químico validador): RT de até 6 empresas ao mesmo tempo. A gestão ajusta. */
export const CRQ_EMPRESAS_PADRAO = 6;
export const CRQ_FAIXA = { min: 1, max: 99 };

/** "Até 6 empresas com RT em vigor (regra do CRQ)" */
export const textoCrq = (n: number) => `Até ${n} ${n === 1 ? "empresa" : "empresas"} com RT em vigor (regra do CRQ)`;

type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: string };

/** null, undefined ou "" = sem limite; senão, inteiro dentro da faixa do campo. */
function lerLimite(campo: CampoLimite, valor: unknown): Resultado<number | null> {
  if (valor === null || valor === undefined || valor === "") return { ok: true, valor: null };
  const n = typeof valor === "number" ? valor : Number(String(valor).trim());
  const { rotulo, min, max } = FAIXA[campo];
  if (!Number.isInteger(n) || n < min || n > max) {
    return { ok: false, erro: `${rotulo}: use um número inteiro de ${min} a ${max.toLocaleString("pt-BR")}, ou marque "Sem limite".` };
  }
  return { ok: true, valor: n };
}

export function validarLimites(corpo: unknown): Resultado<Limites> {
  const c = (corpo ?? {}) as Record<string, unknown>;
  const valor = {} as Limites;
  for (const campo of CAMPOS_LIMITE) {
    const r = lerLimite(campo, c[campo]);
    if (!r.ok) return r;
    valor[campo] = r.valor;
  }
  return { ok: true, valor };
}

/** Aba Planos: os limites de Básico, Profissional e Empresarial de uma vez. */
export function validarLimitesDosPlanos(corpo: Record<string, unknown>): Resultado<Record<Exclude<Plano, "custom">, Limites>> {
  const planos = (corpo.planos ?? {}) as Record<string, unknown>;
  const valor = {} as Record<Exclude<Plano, "custom">, Limites>;
  for (const plano of PLANOS_PADRAO) {
    if (!planos[plano]) return { ok: false, erro: `Faltaram os limites do plano ${ROTULO_PLANO[plano]}.` };
    const r = validarLimites(planos[plano]);
    if (!r.ok) return { ok: false, erro: `${ROTULO_PLANO[plano]}: ${r.erro}` };
    valor[plano] = r.valor;
  }
  return { ok: true, valor };
}

export interface PlanoDoCliente {
  plano: Plano;
  /** Só no Personalizado; nos outros planos, os limites vêm do plano (as colunas do cliente ficam nulas). */
  limites: Limites;
  cobranca_manual: boolean;
}

/** Ficha do cliente: plano, limites próprios (Personalizado) e cobrança manual. */
export function validarPlanoDoCliente(corpo: Record<string, unknown>): Resultado<PlanoDoCliente> {
  const plano = String(corpo.plano ?? "") as Plano;
  if (!PLANOS.includes(plano)) return { ok: false, erro: "Plano inválido." };
  const cobranca_manual = corpo.cobranca_manual === true;
  if (plano !== "custom") return { ok: true, valor: { plano, limites: { ia_pedidos_mes: null, quimicos: null }, cobranca_manual } };
  const r = validarLimites(corpo.limites);
  if (!r.ok) return r;
  return { ok: true, valor: { plano, limites: r.valor, cobranca_manual } };
}

const unidade: Record<CampoLimite, [string, string]> = {
  ia_pedidos_mes: ["pedido à IA por químico no mês", "pedidos à IA por químico no mês"],
  quimicos: ["químico no escritório", "químicos no escritório"],
};
const semLimite: Record<CampoLimite, string> = {
  ia_pedidos_mes: "Pedidos à IA sem limite",
  quimicos: "Equipe sem limite de químicos",
};

/** "60 pedidos à IA por químico no mês" / "Pedidos à IA sem limite". */
export function textoLimite(campo: CampoLimite, valor: number | null): string {
  if (valor === null) return semLimite[campo];
  return `${valor.toLocaleString("pt-BR")} ${unidade[campo][valor === 1 ? 0 : 1]}`;
}

/** Contador "3/6"; sem limite, só "3". */
export const contador = (usado: number, limite: number | null) => (limite === null ? String(usado) : `${usado}/${limite}`);

export interface EstadoLimites extends Partial<Limites> { plano?: string | null; cobranca_manual?: boolean }

/** Linhas do histórico: o que mudou entre antes e depois ("Plano: Profissional → Personalizado"). */
export function descreverMudanca(antes: EstadoLimites, depois: EstadoLimites): string[] {
  const linhas: string[] = [];
  if ((antes.plano ?? null) !== (depois.plano ?? null) && depois.plano !== undefined) {
    linhas.push(`Plano: ${ROTULO_PLANO[antes.plano ?? ""] ?? "—"} → ${ROTULO_PLANO[depois.plano ?? ""] ?? "—"}`);
  }
  for (const campo of CAMPOS_LIMITE) {
    if (!(campo in depois)) continue;
    const a = antes[campo] ?? null;
    const d = depois[campo] ?? null;
    if (a !== d) linhas.push(`${FAIXA[campo].rotulo}: ${a ?? "sem limite"} → ${d ?? "sem limite"}`);
  }
  if (depois.cobranca_manual !== undefined && Boolean(antes.cobranca_manual) !== depois.cobranca_manual) {
    linhas.push(depois.cobranca_manual ? "Cobrança manual ligada" : "Cobrança manual desligada");
  }
  return linhas;
}
