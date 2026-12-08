// Regras da gestão de clientes (superadmin), usadas pela Edge Function `plataforma` e pela tela Plataforma.
// Sem dependências externas: roda no Deno, no navegador e nos testes (Vitest).
import { normalizarCelular } from "./celular.ts";

export const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SITUACOES = ["trial", "active", "past_due", "canceled", "paused"] as const;
export type Situacao = (typeof SITUACOES)[number];

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  trial: "Teste grátis",
  active: "Ativa",
  past_due: "Pagamento pendente",
  canceled: "Cancelada",
  paused: "Pausada",
};

export const normalizarEmail = (email: unknown) => String(email ?? "").trim().toLowerCase();
export const limparTexto = (texto: unknown, max = 120) => String(texto ?? "").trim().replace(/\s+/g, " ").slice(0, max);

export interface NovoCliente {
  escritorio: string;
  nome: string;
  email: string;
  emailCobranca: string | null;
  /** Celular (WhatsApp) do titular, opcional: 55 + DDD + número */
  celular: string | null;
}

type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: string };

/** Cliente novo: escritório (ou o nome do químico independente) e o titular, que entra com senha temporária. */
export function validarNovoCliente(corpo: Record<string, unknown>): Resultado<NovoCliente> {
  const nome = limparTexto(corpo.nome);
  const email = normalizarEmail(corpo.email);
  const escritorio = limparTexto(corpo.escritorio) || nome;
  const emailCobranca = normalizarEmail(corpo.email_cobranca) || null;
  if (nome.length < 2) return { ok: false, erro: "Informe o nome do químico titular." };
  if (!EMAIL_VALIDO.test(email)) return { ok: false, erro: "E-mail do titular inválido." };
  if (escritorio.length < 2) return { ok: false, erro: "Informe o nome do escritório." };
  if (emailCobranca && !EMAIL_VALIDO.test(emailCobranca)) return { ok: false, erro: "E-mail de cobrança inválido." };
  const celular = normalizarCelular(corpo.celular);
  if (!celular.ok) return celular;
  return { ok: true, valor: { escritorio, nome, email, emailCobranca, celular: celular.valor } };
}

export interface EdicaoEscritorio {
  name: string;
  billing_email: string | null;
  subscription_status: Situacao;
  trial_ends_at: string | null;
  paid_until: string | null;
}

const dataOuNulo = (valor: unknown): string | null | undefined => {
  if (valor === null || valor === "" || valor === undefined) return null;
  const texto = String(valor);
  if (!/^\d{4}-\d{2}-\d{2}/.test(texto) || Number.isNaN(new Date(texto).getTime())) return undefined;
  return new Date(texto.length === 10 ? `${texto}T23:59:59` : texto).toISOString();
};

/** Edição do escritório pela gestão: nome, e-mail de cobrança, situação e datas (AAAA-MM-DD ou ISO). */
export function validarEdicaoEscritorio(corpo: Record<string, unknown>): Resultado<EdicaoEscritorio> {
  const name = limparTexto(corpo.nome);
  const billing_email = normalizarEmail(corpo.email_cobranca) || null;
  const subscription_status = String(corpo.situacao ?? "") as Situacao;
  const trial_ends_at = dataOuNulo(corpo.fim_teste);
  const paid_until = dataOuNulo(corpo.pago_ate);
  if (name.length < 2) return { ok: false, erro: "Informe o nome do escritório." };
  if (billing_email && !EMAIL_VALIDO.test(billing_email)) return { ok: false, erro: "E-mail de cobrança inválido." };
  if (!SITUACOES.includes(subscription_status)) return { ok: false, erro: "Situação da assinatura inválida." };
  if (trial_ends_at === undefined) return { ok: false, erro: "Data de fim do teste inválida." };
  if (paid_until === undefined) return { ok: false, erro: "Data de \"pago até\" inválida." };
  return { ok: true, valor: { name, billing_email, subscription_status, trial_ends_at, paid_until } };
}

export interface EdicaoQuimico {
  nome: string;
  email: string;
  celular: string | null;
}

export function validarEdicaoQuimico(corpo: Record<string, unknown>): Resultado<EdicaoQuimico> {
  const nome = limparTexto(corpo.nome);
  const email = normalizarEmail(corpo.email);
  if (nome.length < 2) return { ok: false, erro: "Informe o nome." };
  if (!EMAIL_VALIDO.test(email)) return { ok: false, erro: "E-mail inválido." };
  const celular = normalizarCelular(corpo.celular);
  if (!celular.ok) return celular;
  return { ok: true, valor: { nome, email, celular: celular.valor } };
}

/** Exclusão definitiva: só de escritório já arquivado, e com o nome digitado igual (sem diferença de maiúsculas e espaços). */
export function confirmaExclusao(digitado: string, nomeEscritorio: string) {
  const norm = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
  return norm(digitado).length > 0 && norm(digitado) === norm(nomeEscritorio);
}

/** O pagamento aprovado reativa um escritório pausado; os outros eventos da Kiwify não tiram a pausa. */
export function eventoMantemPausa(statusAtual: string | null | undefined, novoStatus: string) {
  return statusAtual === "paused" && novoStatus !== "active";
}
