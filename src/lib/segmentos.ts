// Segmentos de empresa que o químico consultor atende e os serviços que cada um costuma contratar. É só sugestão:
// o segmento é texto livre e quem decide o que propor é o químico, conforme as exigências de cada caso e as
// atribuições dele no CRQ.

export const SEGMENTOS = [
  "Transportadora",
  "Distribuidora de produtos químicos",
  "Importadora de produtos químicos",
  "Saneantes e produtos de limpeza",
  "Cosméticos",
  "Controle de pragas",
  "Laboratório",
  "Indústria",
  "Piscina e condomínio",
  "Tratamento de água",
  "Escola com laboratório",
] as const;

/** Nomes do catálogo da plataforma (service_types) que costumam aparecer em cada segmento. */
const SUGESTOES: Record<(typeof SEGMENTOS)[number], string[]> = {
  "Transportadora": ["Responsabilidade técnica", "Regularização no CRQ", "Licença sanitária", "AFE Anvisa", "Transporte de produtos químicos"],
  "Distribuidora de produtos químicos": ["Responsabilidade técnica", "Regularização no CRQ", "AFE Anvisa", "Licença sanitária"],
  "Importadora de produtos químicos": ["Responsabilidade técnica", "Regularização no CRQ"],
  "Saneantes e produtos de limpeza": ["Responsabilidade técnica", "Regularização no CRQ", "AFE Anvisa", "Elaboração e revisão de FDS", "GHS e rotulagem"],
  "Cosméticos": ["AFE Anvisa", "Consultoria técnica"],
  "Controle de pragas": ["Responsabilidade técnica"],
  "Laboratório": ["Consultoria técnica"],
  "Indústria": ["Consultoria técnica", "Elaboração e revisão de FDS"],
  "Piscina e condomínio": ["Responsabilidade técnica", "Piscina"],
  "Tratamento de água": ["Consultoria técnica"],
  "Escola com laboratório": ["Responsabilidade técnica"],
};

const chave = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

/** Serviços do catálogo sugeridos para o segmento (só os que existem e estão ativos no catálogo, na ordem da sugestão). */
export function servicosSugeridos<T extends { nome: string; ativo: boolean }>(segmento: string | null | undefined, catalogo: T[]): T[] {
  if (!segmento) return [];
  const seg = SEGMENTOS.find((s) => chave(s) === chave(segmento));
  if (!seg) return [];
  return SUGESTOES[seg].map((nome) => catalogo.find((t) => t.ativo && chave(t.nome) === chave(nome))).filter((t): t is T => Boolean(t));
}
