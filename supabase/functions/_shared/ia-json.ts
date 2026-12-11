// Leitura tolerante do JSON que a IA devolve. Mesmo com response_format json_object, a resposta às vezes chega
// com quebra de linha crua dentro do texto (o prompt aceita listas e quebras), entre cercas de código ou com uma
// frase antes ou depois do objeto. JSON.parse puro recusa tudo isso e o químico via "A IA respondeu fora do formato".

/** Troca quebras de linha, tabs e outros controles crus que estejam dentro de strings pelos escapes do JSON. */
function escaparControlesEmStrings(texto: string): string {
  let saida = "";
  let dentro = false;
  let escapado = false;
  for (const c of texto) {
    if (dentro) {
      if (escapado) {
        escapado = false;
      } else if (c === "\\") {
        escapado = true;
      } else if (c === '"') {
        dentro = false;
      } else if (c === "\n") {
        saida += "\\n";
        continue;
      } else if (c === "\r") {
        continue;
      } else if (c === "\t") {
        saida += "\\t";
        continue;
      } else if (c < " ") {
        continue;
      }
    } else if (c === '"') {
      dentro = true;
    }
    saida += c;
  }
  return saida;
}

/** O objeto JSON da resposta da IA, ou null se não houver um objeto legível. */
export function lerJsonDaIa(conteudo: string): Record<string, unknown> | null {
  let texto = conteudo.trim();
  // Cercas de código (```json ... ```)
  const cerca = texto.match(/^```[a-zA-Z]*\s*([\s\S]*?)\s*```$/);
  if (cerca) texto = cerca[1].trim();
  // Frase antes ou depois do objeto: fica do primeiro { ao último }
  const inicio = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (inicio < 0 || fim <= inicio) return null;
  texto = texto.slice(inicio, fim + 1);
  for (const tentativa of [texto, escaparControlesEmStrings(texto)]) {
    try {
      const json = JSON.parse(tentativa);
      return json && typeof json === "object" && !Array.isArray(json) ? (json as Record<string, unknown>) : null;
    } catch {
      // tenta a próxima forma
    }
  }
  return null;
}
