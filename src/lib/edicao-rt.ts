// Regras para editar uma RT já cadastrada (decisões do owner em 08/12/2026, a partir de docs/PAR_SENIOR_FLUXOS_FALTANTES.md):
// - início ainda não comunicado ao CRQ: tudo livre, sem registro no diário (é correção de digitação);
// - início já comunicado: observações livres; os outros campos mudam com registro automático no diário (antes → depois);
//   empresa, CNPJ e regional pedem confirmação reforçada, porque o CRQ recebeu os dados antigos;
// - RT encerrada: só observações.
// Editar não muda status nem responsável, então não mexe no limite de RTs.
import type { RT, RtInsertPayload } from "../types";
import { cnpjBruto } from "./cnpj";

export type CampoRt = "cnpj" | "empresa" | "documento" | "numero" | "regional" | "inicio" | "vigencia" | "observacoes";

export const ROTULO_CAMPO: Record<CampoRt, string> = {
  cnpj: "CNPJ",
  empresa: "Nome da empresa",
  documento: "Tipo de documento",
  numero: "Número do documento",
  regional: "Regional",
  inicio: "Data de início",
  vigencia: "Data de vigência",
  observacoes: "Observações",
};

/** Mudam o que o CRQ já recebeu sobre a empresa: pedem confirmação reforçada depois da comunicação. */
export const CAMPOS_SENSIVEIS: CampoRt[] = ["cnpj", "empresa", "regional"];

export interface Mudanca {
  campo: CampoRt;
  rotulo: string;
  antes: string;
  depois: string;
}

const encerrada = (rt: Pick<RT, "status">) => rt.status === "Cancelada";

/** Campos que a pessoa pode mudar nesta RT. */
export function camposEditaveis(rt: Pick<RT, "status">): CampoRt[] {
  return encerrada(rt) ? ["observacoes"] : (Object.keys(ROTULO_CAMPO) as CampoRt[]);
}

const dataBr = (iso: string) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : iso);
const ou = (texto: string, vazio: string) => (texto ? texto : vazio);

/** O que mudou entre a RT gravada e o formulário (só campos editáveis; espaços e máscara do CNPJ não contam). */
export function mudancasRt(rt: RT, novo: RtInsertPayload): Mudanca[] {
  const pares: Array<[CampoRt, string, string, (v: string) => string]> = [
    ["cnpj", cnpjBruto(rt.cnpj ?? ""), cnpjBruto(novo.cnpj), () => ""],
    ["empresa", (rt.empresa ?? "").trim(), novo.empresa.trim(), (v) => v],
    ["documento", rt.documento, novo.documento, (v) => v],
    ["numero", (rt.numeroDocumento ?? "").trim(), novo.numero.trim(), (v) => ou(v, "sem número")],
    ["regional", rt.regional ?? "", novo.regional, (v) => v],
    ["inicio", rt.inicioIso ?? "", novo.inicio, dataBr],
    ["vigencia", rt.vigenciaIso ?? "", novo.vigencia, dataBr],
    ["observacoes", (rt.observacoes ?? "").trim(), novo.observacoes.trim(), (v) => ou(v, "vazio")],
  ];
  const permitidos = new Set(camposEditaveis(rt));
  return pares
    .filter(([campo, antes, depois]) => permitidos.has(campo) && antes !== depois)
    .map(([campo, antes, depois, mostrar]) => ({
      campo,
      rotulo: ROTULO_CAMPO[campo],
      // CNPJ aparece com a máscara de quem digitou
      antes: campo === "cnpj" ? rt.cnpj : mostrar(antes),
      depois: campo === "cnpj" ? novo.cnpj : mostrar(depois),
    }));
}

export interface RegrasEdicao {
  /** O início já foi comunicado ao CRQ */
  comunicada: boolean;
  /** Mudanças em empresa/CNPJ/regional depois da comunicação: exigem a confirmação reforçada */
  sensiveis: Mudanca[];
  /** Mudanças que viram registro no diário (todas menos observações, e só depois da comunicação) */
  paraDiario: Mudanca[];
  /** A data de início mudou depois da comunicação (o CRQ registrou a data antiga) */
  avisoInicio: boolean;
}

export function regrasEdicao(rt: Pick<RT, "crqInicioEm">, mudancas: Mudanca[]): RegrasEdicao {
  const comunicada = Boolean(rt.crqInicioEm);
  if (!comunicada) return { comunicada, sensiveis: [], paraDiario: [], avisoInicio: false };
  return {
    comunicada,
    sensiveis: mudancas.filter((m) => CAMPOS_SENSIVEIS.includes(m.campo)),
    paraDiario: mudancas.filter((m) => m.campo !== "observacoes"),
    avisoInicio: mudancas.some((m) => m.campo === "inicio"),
  };
}

/** Texto do registro automático no diário técnico. */
export function textoDiarioEdicao(rt: Pick<RT, "regional">, mudancas: Mudanca[]) {
  const itens = mudancas.map((m) => `${m.rotulo}: ${m.antes} → ${m.depois}`).join("; ");
  return `Dados da RT corrigidos depois da comunicação ao ${rt.regional}. ${itens}.`;
}
