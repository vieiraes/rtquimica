// Consulta de CNPJ para preencher a empresa no cadastro de RT. Direto do navegador: a BrasilAPI aceita CORS e
// o limite fica por IP de cada químico. Reserva: CNPJ.ws pública (3 consultas por minuto por IP; dado pode ter
// semanas de atraso). Nenhuma das duas tem garantia de serviço, então falhar aqui nunca impede o cadastro manual.

export interface DadosCnpj {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  situacao: string;
  ativa: boolean;
  cnae: string | null;
  cnaeDescricao: string | null;
  municipio: string | null;
  uf: string | null;
  /** Endereço do estabelecimento, quando a fonte traz o CEP (usado no cadastro do titular) */
  endereco?: EnderecoCnpj;
}

export interface EnderecoCnpj {
  cep: string;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
}

const enderecoDe = (cep: unknown, logradouro: (string | null)[], numero: unknown, complemento: unknown, bairro: unknown): EnderecoCnpj | undefined => {
  const c = String(cep ?? "").replace(/\D/g, "");
  if (c.length !== 8) return undefined;
  const rua = logradouro.filter(Boolean).join(" ").trim();
  return { cep: c, logradouro: rua || null, numero: texto(numero), complemento: texto(complemento), bairro: texto(bairro) };
};

export const soDigitos = (valor: string) => valor.replace(/\D/g, "");

/**
 * CNPJ sem máscara, em maiúsculas. Desde julho de 2026 a Receita emite CNPJ alfanumérico: as 12 primeiras posições
 * aceitam letras e números e as 2 últimas (dígitos verificadores) continuam numéricas. O antigo, só com números,
 * segue igual.
 */
export function cnpjBruto(valor: string) {
  const s = valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
  const raiz = s.slice(0, 12);
  const dv = s.slice(12).replace(/\D/g, "").slice(0, 2);
  return raiz + dv;
}

export function formatarCnpj(valor: string) {
  const d = cnpjBruto(valor);
  return d.replace(/^(\w{2})(\w)/, "$1.$2").replace(/^(\w{2})\.(\w{3})(\w)/, "$1.$2.$3").replace(/\.(\w{3})(\w)/, ".$1/$2").replace(/(\w{4})(\w)/, "$1-$2");
}

/** Dígitos verificadores do CNPJ, numérico ou alfanumérico (cada caractere vale o código ASCII menos 48). */
export function cnpjValido(valor: string) {
  const d = cnpjBruto(valor);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(d) || /^(\d)\1+$/.test(d)) return false;
  const digito = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const resto = base.split("").reduce((soma, c, i) => soma + (c.charCodeAt(0) - 48) * pesos[i], 0) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return digito(d.slice(0, 12)) === Number(d[12]) && digito(d.slice(0, 13)) === Number(d[13]);
}

export const formatarCnae = (codigo: string | number | null | undefined) => {
  const d = codigo == null ? "" : String(codigo).replace(/\D/g, "").padStart(7, "0");
  return d.length === 7 ? `${d.slice(0, 4)}-${d[4]}/${d.slice(5)}` : null;
};

type Json = Record<string, unknown>;
const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function deBrasilApi(j: Json): DadosCnpj {
  const situacao = texto(j.descricao_situacao_cadastral) ?? "DESCONHECIDA";
  return {
    cnpj: formatarCnpj(String(j.cnpj ?? "")),
    razaoSocial: texto(j.razao_social) ?? "",
    nomeFantasia: texto(j.nome_fantasia),
    situacao,
    ativa: situacao.toUpperCase() === "ATIVA",
    cnae: formatarCnae(j.cnae_fiscal as string | number | null),
    cnaeDescricao: texto(j.cnae_fiscal_descricao),
    municipio: texto(j.municipio),
    uf: texto(j.uf),
    endereco: enderecoDe(j.cep, [texto(j.descricao_tipo_de_logradouro), texto(j.logradouro)], j.numero, j.complemento, j.bairro),
  };
}

export function deCnpjWs(j: Json): DadosCnpj {
  const e = (j.estabelecimento ?? {}) as Json;
  const atividade = (e.atividade_principal ?? {}) as Json;
  const situacao = texto(e.situacao_cadastral) ?? "DESCONHECIDA";
  return {
    cnpj: formatarCnpj(String(e.cnpj ?? "")),
    razaoSocial: texto(j.razao_social) ?? "",
    nomeFantasia: texto(e.nome_fantasia),
    situacao: situacao.toUpperCase(),
    ativa: situacao.toUpperCase() === "ATIVA",
    cnae: formatarCnae(atividade.id as string | null) ?? texto(atividade.subclasse),
    cnaeDescricao: texto(atividade.descricao),
    municipio: texto((e.cidade as Json | undefined)?.nome),
    uf: texto((e.estado as Json | undefined)?.sigla),
    endereco: enderecoDe(e.cep, [texto(e.tipo_logradouro), texto(e.logradouro)], e.numero, e.complemento, e.bairro),
  };
}

const cache = new Map<string, DadosCnpj>();

/** null quando o CNPJ não existe; lança erro quando as duas consultas falham (sem internet, fora do ar, limite). */
export async function consultarCnpj(valor: string): Promise<DadosCnpj | null> {
  const d = cnpjBruto(valor);
  const guardado = cache.get(d);
  if (guardado) return guardado;
  const fontes: Array<[string, (j: Json) => DadosCnpj]> = [
    [`https://brasilapi.com.br/api/cnpj/v1/${d}`, deBrasilApi],
    [`https://publica.cnpj.ws/cnpj/${d}`, deCnpjWs],
  ];
  let naoExiste = false;
  for (const [url, ler] of fontes) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (r.status === 404) { naoExiste = true; continue; }
      if (!r.ok) continue;
      const dados = ler(await r.json());
      if (!dados.razaoSocial) continue;
      cache.set(d, dados);
      return dados;
    } catch {
      // tenta a próxima fonte
    }
  }
  if (naoExiste) return null;
  throw new Error("consulta de CNPJ indisponível");
}
