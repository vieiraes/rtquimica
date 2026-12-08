// Leitura de valores em reais digitados no financeiro. Antes, texto fora do padrão (ex.: "1,500.00") virava 0 em
// silêncio e o formulário não salvava sem dizer por quê. Agora cada caso tem a sua mensagem, mostrada no campo.
export type LeituraValor = { ok: true; valor: number } | { ok: false; erro: string };

const EXEMPLO = "Exemplo: 1.500,00.";

/** Aceita "1.500,00", "1500,5", "1500" e "1500.50" (ponto como decimal só com 1 ou 2 casas e sem milhar). */
export function lerReais(texto: string, { obrigatorio = true, permitirZero = false } = {}): LeituraValor {
  const limpo = texto.replace(/R\$|\s/gi, "");
  if (!limpo) return obrigatorio ? { ok: false, erro: `Informe o valor. ${EXEMPLO}` } : { ok: true, valor: 0 };
  if (limpo.startsWith("-")) return { ok: false, erro: "O valor não pode ser negativo." };
  let normalizado: string | null = null;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(limpo) || /^\d+(,\d{1,2})?$/.test(limpo)) normalizado = limpo.replace(/\./g, "").replace(",", ".");
  else if (/^\d+\.\d{1,2}$/.test(limpo)) normalizado = limpo;
  if (normalizado === null) {
    const americano = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(limpo);
    return { ok: false, erro: americano ? `Use o formato brasileiro, com vírgula nos centavos. ${EXEMPLO}` : `Valor inválido. Use só números, com vírgula nos centavos. ${EXEMPLO}` };
  }
  const valor = Number(normalizado);
  if (valor === 0 && !permitirZero) return { ok: false, erro: `Informe um valor maior que zero. ${EXEMPLO}` };
  return { ok: true, valor };
}

/** IR retido pela empresa: opcional, pode ser zero, nunca maior que o valor recebido. */
export function lerRetido(texto: string, valor: number): LeituraValor {
  const r = lerReais(texto, { obrigatorio: false, permitirZero: true });
  if (r.ok && r.valor > valor) return { ok: false, erro: "O IR retido não pode ser maior que o valor do honorário." };
  return r;
}
