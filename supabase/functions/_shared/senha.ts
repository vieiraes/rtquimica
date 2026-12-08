// Senha temporária que a gestão do produto passa ao cliente (WhatsApp, telefone). Sem caracteres que se confundem
// ao ditar ou ler (0/O, 1/l/I), sempre com letra maiúscula, minúscula e número. A pessoa troca no primeiro login.

const MAIUSCULAS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const MINUSCULAS = "abcdefghijkmnpqrstuvwxyz";
const NUMEROS = "23456789";
const TODOS = MAIUSCULAS + MINUSCULAS + NUMEROS;

export const TAMANHO_SENHA_TEMPORARIA = 12;

function sortear(alfabeto: string, aleatorio: (n: number) => number) {
  return alfabeto[aleatorio(alfabeto.length)];
}

/** Índice uniforme em [0, n) com o gerador criptográfico (sem viés de módulo). */
function indiceSeguro(n: number) {
  const limite = Math.floor(0x1_0000_0000 / n) * n;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limite) return buf[0] % n;
  }
}

export function gerarSenhaTemporaria(aleatorio: (n: number) => number = indiceSeguro) {
  const letras = [sortear(MAIUSCULAS, aleatorio), sortear(MINUSCULAS, aleatorio), sortear(NUMEROS, aleatorio)];
  while (letras.length < TAMANHO_SENHA_TEMPORARIA) letras.push(sortear(TODOS, aleatorio));
  // Embaralha (Fisher–Yates) para as três obrigatórias não ficarem sempre no começo
  for (let i = letras.length - 1; i > 0; i--) {
    const j = aleatorio(i + 1);
    [letras[i], letras[j]] = [letras[j], letras[i]];
  }
  return letras.join("");
}

export function senhaTemporariaValida(senha: string) {
  return senha.length === TAMANHO_SENHA_TEMPORARIA
    && /[A-Z]/.test(senha) && /[a-z]/.test(senha) && /[2-9]/.test(senha)
    && [...senha].every((c) => TODOS.includes(c));
}
