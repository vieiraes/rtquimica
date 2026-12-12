// Cadastro do titular do escritório (KYC, RTQ-75): CPF ou CNPJ, endereço e responsável legal. Tudo opcional por
// enquanto (decisão do Bruno em 12/12/2026); o que for preenchido precisa estar certo.
import { cnpjBruto, cnpjValido } from "./cnpj";

export type TipoTitular = "pf" | "pj";

/** Como a tela guarda (texto digitado, com ou sem máscara). */
export interface FormTitular {
  tipo: TipoTitular | "";
  documento: string;
  razaoSocial: string;
  nomeFantasia: string;
  inscricaoMunicipal: string;
  responsavelNome: string;
  responsavelCpf: string;
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

/** Linha de public.tenant_kyc (sem tenant_id e carimbos). */
export interface LinhaTitular {
  person_kind: TipoTitular | null;
  document: string | null;
  legal_name: string | null;
  trade_name: string | null;
  municipal_registration: string | null;
  legal_rep_name: string | null;
  legal_rep_cpf: string | null;
  postal_code: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
}

export const FORM_TITULAR_VAZIO: FormTitular = {
  tipo: "", documento: "", razaoSocial: "", nomeFantasia: "", inscricaoMunicipal: "", responsavelNome: "", responsavelCpf: "",
  cep: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "",
};

const digitos = (v: string) => v.replace(/\D/g, "");

export function cpfValido(valor: string) {
  const d = digitos(valor);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const dv = (n: number) => {
    const soma = d.slice(0, n).split("").reduce((s, c, i) => s + Number(c) * (n + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(9) === Number(d[9]) && dv(10) === Number(d[10]);
}

export function formatarCpf(valor: string) {
  const d = digitos(valor).slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1-$2");
}

export function formatarCep(valor: string) {
  const d = digitos(valor).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

const limpo = (v: string) => v.trim().replace(/\s+/g, " ") || null;

/** Mensagem do primeiro problema, ou null. Campo vazio nunca é problema. */
export function validarTitular(f: FormTitular): string | null {
  const doc = f.documento.trim();
  if (doc && !f.tipo) return "Escolha se o cadastro é de pessoa física ou de empresa.";
  if (doc && f.tipo === "pf" && !cpfValido(doc)) return "CPF inválido. Confira os números.";
  if (doc && f.tipo === "pj" && !cnpjValido(doc)) return "CNPJ inválido. Confira os números.";
  if (f.tipo === "pj" && f.responsavelCpf.trim() && !cpfValido(f.responsavelCpf)) return "CPF do responsável legal inválido.";
  if (f.cep.trim() && digitos(f.cep).length !== 8) return "CEP incompleto: são 8 números.";
  if (f.uf.trim() && !/^[A-Za-z]{2}$/.test(f.uf.trim())) return "Estado: use a sigla, por exemplo SP.";
  return null;
}

/** Para gravar: só dígitos nos documentos, nulo no que ficou vazio, e sem dados de empresa no cadastro de pessoa física. */
export function paraLinha(f: FormTitular): LinhaTitular {
  const pj = f.tipo === "pj";
  const doc = f.documento.trim();
  return {
    person_kind: f.tipo || null,
    document: !doc ? null : pj ? cnpjBruto(doc) : digitos(doc),
    legal_name: limpo(f.razaoSocial),
    trade_name: pj ? limpo(f.nomeFantasia) : null,
    municipal_registration: limpo(f.inscricaoMunicipal),
    legal_rep_name: pj ? limpo(f.responsavelNome) : null,
    legal_rep_cpf: pj && digitos(f.responsavelCpf) ? digitos(f.responsavelCpf) : null,
    postal_code: digitos(f.cep) || null,
    street: limpo(f.logradouro),
    number: limpo(f.numero),
    complement: limpo(f.complemento),
    district: limpo(f.bairro),
    city: limpo(f.cidade),
    state: f.uf.trim() ? f.uf.trim().toUpperCase() : null,
  };
}

export function deLinha(l: Partial<LinhaTitular> | null | undefined): FormTitular {
  if (!l) return { ...FORM_TITULAR_VAZIO };
  const pj = l.person_kind === "pj";
  return {
    tipo: l.person_kind ?? "",
    documento: !l.document ? "" : pj ? l.document : formatarCpf(l.document),
    razaoSocial: l.legal_name ?? "",
    nomeFantasia: l.trade_name ?? "",
    inscricaoMunicipal: l.municipal_registration ?? "",
    responsavelNome: l.legal_rep_name ?? "",
    responsavelCpf: l.legal_rep_cpf ? formatarCpf(l.legal_rep_cpf) : "",
    cep: l.postal_code ? formatarCep(l.postal_code) : "",
    logradouro: l.street ?? "",
    numero: l.number ?? "",
    complemento: l.complement ?? "",
    bairro: l.district ?? "",
    cidade: l.city ?? "",
    uf: l.state ?? "",
  };
}

/** Endereço numa linha só, para a ficha da Plataforma. */
export function enderecoEmUmaLinha(l: Partial<LinhaTitular>): string {
  const rua = [l.street, l.number].filter(Boolean).join(", ");
  const local = [rua, l.complement, l.district].filter(Boolean).join(" · ");
  const cidade = l.city ? `${l.city}${l.state ? `/${l.state}` : ""}` : l.state ?? "";
  return [local, cidade, l.postal_code ? `CEP ${formatarCep(l.postal_code)}` : ""].filter(Boolean).join(" · ");
}

/** Quantos dos campos principais estão preenchidos (para o aviso "complete seu cadastro"). */
export function cadastroCompleto(l: Partial<LinhaTitular> | null | undefined) {
  if (!l) return false;
  const base = [l.person_kind, l.document, l.legal_name, l.postal_code, l.street, l.number, l.city, l.state];
  return base.every(Boolean) && (l.person_kind !== "pj" || Boolean(l.legal_rep_name && l.legal_rep_cpf));
}

export interface EnderecoCep {
  logradouro: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}

type Json = Record<string, unknown>;
const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export const deCepBrasilApi = (j: Json): EnderecoCep => ({ logradouro: texto(j.street), bairro: texto(j.neighborhood), cidade: texto(j.city), uf: texto(j.state) });
export const deViaCep = (j: Json): EnderecoCep => ({ logradouro: texto(j.logradouro), bairro: texto(j.bairro), cidade: texto(j.localidade), uf: texto(j.uf) });

/**
 * Busca do CEP direto do navegador, como a do CNPJ: BrasilAPI e, de reserva, ViaCEP. null quando o CEP não existe;
 * lança erro quando as duas falham. Falhar nunca impede o preenchimento à mão.
 */
export async function consultarCep(valor: string): Promise<EnderecoCep | null> {
  const cep = digitos(valor);
  if (cep.length !== 8) return null;
  const fontes: Array<[string, (j: Json) => EnderecoCep]> = [
    [`https://brasilapi.com.br/api/cep/v2/${cep}`, deCepBrasilApi],
    [`https://viacep.com.br/ws/${cep}/json/`, deViaCep],
  ];
  let naoExiste = false;
  for (const [url, ler] of fontes) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (r.status === 404) { naoExiste = true; continue; }
      if (!r.ok) continue;
      const j = (await r.json()) as Json;
      if (j.erro) { naoExiste = true; continue; }
      const e = ler(j);
      if (!e.cidade) continue;
      return e;
    } catch {
      // tenta a próxima fonte
    }
  }
  if (naoExiste) return null;
  throw new Error("consulta de CEP indisponível");
}
