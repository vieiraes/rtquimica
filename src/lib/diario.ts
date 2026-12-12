// Diário técnico (RN-008): regras puras da linha do tempo. O registro não muda; a correção (RTQ-20) é um registro
// novo ligado ao original, e a data da atuação (RTQ-23) é separada de quando ele foi registrado.
import type { TechnicalAction } from "../types";

export type RegistroComCorrecoes = TechnicalAction & { correcoes: TechnicalAction[] };

const diaEmBrasilia = (iso: string) => new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const instante = (a: TechnicalAction) => new Date(a.registradoEm ?? a.dataIso ?? 0).getTime();

/**
 * Cada original com as correções logo abaixo, da mais antiga para a mais nova. A ordem dos originais é a que veio
 * (mais recentes primeiro). Correção cujo original não está na lista (outro filtro, ainda carregando) aparece sozinha.
 */
export function agruparCorrecoes(acoes: TechnicalAction[]): RegistroComCorrecoes[] {
  const originais = new Set(acoes.filter((a) => !a.corrigeId).map((a) => String(a.id)));
  const porOriginal = new Map<string, TechnicalAction[]>();
  for (const a of acoes) {
    if (!a.corrigeId || !originais.has(a.corrigeId)) continue;
    porOriginal.set(a.corrigeId, [...(porOriginal.get(a.corrigeId) ?? []), a]);
  }
  return acoes
    .filter((a) => !a.corrigeId || !originais.has(a.corrigeId))
    .map((a) => ({ ...a, correcoes: (porOriginal.get(String(a.id)) ?? []).sort((x, y) => instante(x) - instante(y)) }));
}

/** O registro foi feito em outro dia que não o da atuação (horário de Brasília): a tela mostra as duas datas. */
export function registradoEmOutroDia(a: Pick<TechnicalAction, "dataIso" | "registradoEm">): boolean {
  return Boolean(a.dataIso && a.registradoEm && diaEmBrasilia(a.dataIso) !== diaEmBrasilia(a.registradoEm));
}

/** "dd/mm/aaaa" do registro original, para "Correção do registro de ..." */
export function diaDoRegistro(iso: string | undefined): string {
  return iso ? new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "";
}

/** Valor de um <input type="datetime-local"> (hora local do aparelho) */
export function paraCampoDataHora(data: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}T${p(data.getHours())}:${p(data.getMinutes())}`;
}

/**
 * Data da atuação escolhida na janela. `null`: vale a hora em que salvar (o banco grava agora). Erro: data inválida
 * ou no futuro (o banco também barra).
 */
export function dataDaAtuacao(valor: string, agora = new Date()): { ok: true; iso: string | null } | { ok: false; erro: string } {
  if (!valor) return { ok: true, iso: null };
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return { ok: false, erro: "Data da atuação inválida." };
  if (d.getTime() > agora.getTime() + 60_000) return { ok: false, erro: "A data da atuação não pode ser no futuro." };
  return { ok: true, iso: d.toISOString() };
}
