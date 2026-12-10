// Todos os assuntos da Central de Ajuda, na ordem em que aparecem dentro de cada grupo.
import type { Topico } from "./tipos";
import { TOPICOS_COMECE_RTS } from "./comece-rts";
import { TOPICOS_CLIENTES_PROJETOS, TOPICOS_GESTAO_SERVICOS } from "./clientes-projetos";
import { TOPICOS_ROTINA_CONTA } from "./rotina-conta";
import { TOPICOS_FINANCEIRO_GESTAO } from "./financeiro-gestao";

export const TOPICOS: Topico[] = [...TOPICOS_COMECE_RTS, ...TOPICOS_CLIENTES_PROJETOS, ...TOPICOS_ROTINA_CONTA, ...TOPICOS_FINANCEIRO_GESTAO, ...TOPICOS_GESTAO_SERVICOS];
