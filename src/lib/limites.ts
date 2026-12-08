// Limites do plano do escritório de quem está logado (rpc meus_limites): RTs em vigor por químico, pedidos à IA por
// químico no mês e químicos no escritório. Configurados pela gestão do produto (aba Planos, ou na ficha do cliente
// no Personalizado) e aplicados no banco. null = sem limite.
import { LIMITES_PADRAO, PLANO_A_VENDA, type Limites } from "../../supabase/functions/_shared/planos";

export interface MeusLimites extends Limites { plano: string; cobranca_manual: boolean }

/** Antes de carregar (e no modo demonstração): o padrão do plano vendido. */
export const LIMITES_INICIAIS: MeusLimites = { plano: PLANO_A_VENDA, ...LIMITES_PADRAO, cobranca_manual: false };

export function lerMeusLimites(linha: Partial<MeusLimites> | null | undefined): MeusLimites {
  if (!linha) return LIMITES_INICIAIS;
  return {
    plano: linha.plano ?? PLANO_A_VENDA,
    rts_por_quimico: linha.rts_por_quimico ?? null,
    ia_pedidos_mes: linha.ia_pedidos_mes ?? null,
    quimicos: linha.quimicos ?? null,
    cobranca_manual: Boolean(linha.cobranca_manual),
  };
}
