// Contas da plataforma (tela Plataforma e Equipe): rótulos e formatação, sem React.
import { papelDe, ROTULO_PAPEL } from "./papeis";

export interface ContaComRegistro { crq_number: string | null; crq_state: string | null }

export const ROTULO_PLANO: Record<string, string> = { basic: "Básico", pro: "Profissional", enterprise: "Empresarial" };

export const iniciais = (nome: string) => nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
export const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
export const rotuloPapel = (role: string) => { const papel = papelDe(role); return papel ? ROTULO_PAPEL[papel] : role; };
export const registro = (u: ContaComRegistro) => (u.crq_number ? `CRQ${u.crq_state ? `-${u.crq_state}` : ""} ${u.crq_number}` : "Sem CRQ");

