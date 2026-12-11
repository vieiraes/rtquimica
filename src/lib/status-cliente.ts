// Status do cliente na lista de Clientes (docs/UIUX.md §3.1). Derivado, não gravado: a primeira regra que casar vence.
// Função pura: a tela usa e o Vitest testa. As classes são os badges `st-*` (§4.1).
import type { Cliente, Projeto } from "../types";

export type StatusCliente = "desativado" | "ativo" | "proposta" | "prospect" | "sem-servico";

export const ROTULO_STATUS_CLIENTE: Record<StatusCliente, string> = {
  desativado: "Desativado",
  ativo: "Ativo",
  proposta: "Proposta enviada",
  prospect: "Prospect",
  "sem-servico": "Sem serviço ativo",
};

export const CLASSE_STATUS_CLIENTE: Record<StatusCliente, string> = {
  desativado: "st-inativo",
  ativo: "st-ativo",
  proposta: "st-proposta",
  prospect: "st-prospect",
  "sem-servico": "st-fim",
};

/**
 * `servicos` são os serviços do cliente (a RT em vigor conta como um serviço ativo, como os outros).
 * - Desativado: `ativo = false`
 * - Ativo: tem ao menos um serviço ativo (inclusive quando também tem uma proposta de venda adicional)
 * - Proposta enviada: em prospecção e com proposta aguardando o cliente
 * - Prospect: em prospecção e nenhuma proposta em aberto (quem só tem recusada fica aqui)
 * - Sem serviço ativo: já contratou, mas hoje não tem nenhum ativo
 */
export function statusCliente(cliente: Pick<Cliente, "ativo" | "prospeccao">, servicos: Array<Pick<Projeto, "status">>): StatusCliente {
  if (!cliente.ativo) return "desativado";
  if (servicos.some((s) => s.status === "active")) return "ativo";
  if (cliente.prospeccao) return servicos.some((s) => s.status === "proposal") ? "proposta" : "prospect";
  return "sem-servico";
}
