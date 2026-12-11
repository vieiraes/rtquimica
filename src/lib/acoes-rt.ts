// As ações de uma RT (menu ⋮): as mesmas na aba RT, na lista de Serviços e na ficha do serviço da RT.
import type { RT } from "../types";
import type { TipoComunicacao } from "./comunicacao-crq";

export interface AcoesRt {
  onComunicar: (rt: RT, tipo?: TipoComunicacao) => void;
  /** abrirComunicacao = false: encerra sem abrir a comunicação ao CRQ em seguida */
  onEncerrar: (rt: RT, abrirComunicacao?: boolean) => void;
  onDesfazerCrq: (rt: RT, tipo: TipoComunicacao) => void;
  onEditar: (rt: RT) => void;
  /** Desfazer o encerramento (só enquanto o encerramento não foi comunicado ao CRQ) */
  onReabrir: (rt: RT) => void;
  onAviso: (mensagem: string) => void;
}

/** O menu ⋮ de uma RT: o mesmo na aba RT, na lista de Serviços e na ficha do serviço. */
export function acoesDaRt(rt: RT, acoes: AcoesRt) {
  return [
    { texto: "Editar RT", fazer: () => acoes.onEditar(rt) },
    { texto: "Comunicação ao CRQ", fazer: () => acoes.onComunicar(rt) },
    ...(rt.crqInicioEm && rt.status !== "Cancelada" ? [{ texto: "Desfazer comunicação do início", fazer: () => acoes.onDesfazerCrq(rt, "inicio") }] : []),
    ...(rt.crqFimEm && rt.status === "Cancelada" ? [{ texto: "Desfazer comunicação do encerramento", fazer: () => acoes.onDesfazerCrq(rt, "encerramento") }] : []),
    ...(rt.status === "Cancelada" && !rt.crqFimEm ? [{ texto: "Desfazer encerramento", fazer: () => acoes.onReabrir(rt) }] : []),
    ...(rt.status === "Ativa" || rt.status === "Pendente" ? [{ texto: "Encerrar RT", perigo: true, fazer: () => acoes.onEncerrar(rt) }] : []),
  ];
}
