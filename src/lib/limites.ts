// Limites do escritório de quem está logado (rpc meus_limites): pedidos à IA por químico no mês e químicos no
// escritório (do plano, configurados pela gestão; null = sem limite) e a regra do CRQ, que vale para todos os planos:
// até N empresas com RT em vigor por químico (platform_settings, ajustada pela gestão). Aplicados no banco.
import { CRQ_EMPRESAS_PADRAO, LIMITES_PADRAO, PLANO_A_VENDA, type Limites } from "../../supabase/functions/_shared/planos";

export interface MeusLimites extends Limites { plano: string; cobranca_manual: boolean; crq_empresas: number }

/** Antes de carregar (e no modo demonstração): o padrão do plano vendido e a regra do CRQ. */
export const LIMITES_INICIAIS: MeusLimites = { plano: PLANO_A_VENDA, ...LIMITES_PADRAO, cobranca_manual: false, crq_empresas: CRQ_EMPRESAS_PADRAO };

export function lerMeusLimites(linha: Partial<MeusLimites> | null | undefined): MeusLimites {
  if (!linha) return LIMITES_INICIAIS;
  return {
    plano: linha.plano ?? PLANO_A_VENDA,
    ia_pedidos_mes: linha.ia_pedidos_mes ?? null,
    quimicos: linha.quimicos ?? null,
    cobranca_manual: Boolean(linha.cobranca_manual),
    crq_empresas: typeof linha.crq_empresas === "number" && linha.crq_empresas > 0 ? linha.crq_empresas : CRQ_EMPRESAS_PADRAO,
  };
}
