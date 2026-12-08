// Celular (WhatsApp) de cada pessoa: validação, formato de tela e o link "clique para conversar" do WhatsApp
// (https://wa.me/<número>?text=..., sem API: abre o WhatsApp Web no computador e o app no celular).
// Sem dependências: roda no Deno (funções plataforma e equipe), no navegador e no Vitest.
// Guardado em profiles.phone só com dígitos, com o 55 do Brasil na frente: 5511987654321.

/** DDD (dois dígitos de 1 a 9) + celular de 9 dígitos começando com 9, ou fixo de 8 dígitos (WhatsApp Business). */
export const CELULAR_GUARDADO = /^55[1-9]{2}(9\d{8}|[2-8]\d{7})$/;

const ERRO = "Celular inválido. Use DDD + número, por exemplo (11) 98765-4321.";

type Resultado = { ok: true; valor: string | null } | { ok: false; erro: string };

/** Aceita o que a pessoa digitar: "(11) 98765-4321", "11987654321", "+55 11 98765-4321". Vazio = sem celular (null). */
export function normalizarCelular(texto: unknown): Resultado {
  const bruto = String(texto ?? "").trim();
  if (!bruto) return { ok: true, valor: null };
  // Letras no campo é engano de digitação, não "sem celular"
  if (/[^\d\s()+.-]/.test(bruto)) return { ok: false, erro: ERRO };
  const digitos = bruto.replace(/\D/g, "");
  const nacional = (digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55") ? digitos.slice(2) : digitos;
  const guardado = `55${nacional}`;
  if (!CELULAR_GUARDADO.test(guardado)) {
    return { ok: false, erro: ERRO };
  }
  return { ok: true, valor: guardado };
}

/** Erro do campo enquanto a pessoa digita (vazio é válido: sem celular). */
export function erroCelular(texto: unknown): string | null {
  const r = normalizarCelular(texto);
  return r.ok ? null : r.erro;
}

/** "5511987654321" → "(11) 98765-4321"; fixo "551133334444" → "(11) 3333-4444". */
export function formatarCelular(guardado: string | null | undefined): string {
  if (!guardado || !CELULAR_GUARDADO.test(guardado)) return guardado ?? "";
  const ddd = guardado.slice(2, 4);
  const numero = guardado.slice(4);
  const corte = numero.length - 4;
  return `(${ddd}) ${numero.slice(0, corte)}-${numero.slice(corte)}`;
}

/** Link do WhatsApp; com texto, a conversa abre com a mensagem escrita (a pessoa ainda clica em enviar). */
export function linkWhatsapp(guardado: string, texto?: string): string {
  const base = `https://wa.me/${guardado}`;
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}

const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? "";

/** Abertura da conversa nas listas: "Olá, Mariana!". */
export function saudacao(nome: string): string {
  const p = primeiroNome(nome);
  return p ? `Olá, ${p}!` : "Olá!";
}

/** Mensagem de boas-vindas com o acesso (onboarding), a mesma do "Copiar acesso" da gestão. */
export function mensagemDeAcesso(p: { nome?: string; email: string; senha: string; endereco: string }): string {
  return [
    `${p.nome ? saudacao(p.nome) : "Olá!"} Seu acesso ao RTQuímico está pronto.`,
    `Endereço: ${p.endereco}`,
    `E-mail: ${p.email}`,
    `Senha temporária: ${p.senha}`,
    "No primeiro acesso você cria a sua senha.",
  ].join("\n");
}
