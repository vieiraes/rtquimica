// Quadro (kanban) genérico, usado pelo Funil de prospecção (Clientes) e pelo Quadro de serviços (Serviços).
// Não conhece RT nem regra de negócio: quem usa passa as colunas, onde cada cartão está e a função que diz se um
// movimento vale (docs/UIUX.md §2.3 e §4.6). Arrastar é só no computador (drag and drop nativo); no celular as
// colunas rolam para o lado e o cartão se move pelo "Mover para" do menu ⋮, que também é a alternativa ao arrastar.
import { useEffect, useRef, useState, type ReactNode } from "react";

export type TomColuna = "neutro" | "azul" | "ambar" | "verde" | "vermelho";

export interface ColunaQuadro<C extends string> {
  id: C;
  titulo: string;
  tom: TomColuna;
  /** Soma do valor da coluna, já formatada (ou null para não mostrar) */
  total?: ReactNode;
}

/** Máximo de cartões por coluna antes do "Ver mais" */
const POR_COLUNA = 30;

const ehToque = () => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

export function Quadro<T, C extends string>({
  rotulo,
  colunas,
  itens,
  chave,
  colunaDe,
  motivoBloqueio,
  onMover,
  onRecusado,
  cartao,
}: {
  /** Nome do quadro para leitores de tela ("Funil de prospecção") */
  rotulo: string;
  colunas: ColunaQuadro<C>[];
  itens: T[];
  chave: (item: T) => string;
  colunaDe: (item: T) => C;
  /** null quando o movimento vale; senão, o motivo (mostrado ao soltar) */
  motivoBloqueio: (item: T, para: C) => string | null;
  onMover: (item: T, para: C) => void;
  onRecusado: (motivo: string) => void;
  /** Conteúdo do cartão; `destinos` são as colunas para onde ele pode ir (para o "Mover para" do ⋮) */
  cartao: (item: T, destinos: ColunaQuadro<C>[]) => ReactNode;
}) {
  const [arrastando, setArrastando] = useState<T | null>(null);
  const [sobre, setSobre] = useState<C | null>(null);
  const [abertas, setAbertas] = useState<Partial<Record<C, boolean>>>({});
  const [toque, setToque] = useState(ehToque);
  const faixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const m = window.matchMedia?.("(pointer: coarse)");
    if (!m) return;
    const mudar = () => setToque(m.matches);
    m.addEventListener("change", mudar);
    return () => m.removeEventListener("change", mudar);
  }, []);

  const destinos = (item: T) => colunas.filter((c) => c.id !== colunaDe(item) && motivoBloqueio(item, c.id) === null);
  const irPara = (id: C) => faixa.current?.querySelector<HTMLElement>(`[data-coluna="${id}"]`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });

  const soltar = (para: C) => {
    const item = arrastando;
    setArrastando(null);
    setSobre(null);
    if (!item || colunaDe(item) === para) return;
    const motivo = motivoBloqueio(item, para);
    if (motivo) onRecusado(motivo);
    else onMover(item, para);
  };

  return (
    <div className="quadro" aria-label={rotulo} role="region">
      <nav className="quadro-indice" aria-label={`Colunas do ${rotulo.toLowerCase()}`}>
        {colunas.map((c) => (
          <button key={c.id} type="button" onClick={() => irPara(c.id)}>
            {c.titulo} <b>{itens.filter((i) => colunaDe(i) === c.id).length}</b>
          </button>
        ))}
      </nav>
      <div className="quadro-faixa" ref={faixa}>
        {colunas.map((c) => {
          const daColuna = itens.filter((i) => colunaDe(i) === c.id);
          const visiveis = abertas[c.id] ? daColuna : daColuna.slice(0, POR_COLUNA);
          const valido = arrastando != null && colunaDe(arrastando) !== c.id && motivoBloqueio(arrastando, c.id) === null;
          return (
            <section
              key={c.id}
              data-coluna={c.id}
              className={`quadro-coluna tom-${c.tom}${valido ? " pode-soltar" : ""}${valido && sobre === c.id ? " destino" : ""}${arrastando && !valido && colunaDe(arrastando) !== c.id ? " nao-pode" : ""}`}
              aria-label={`${c.titulo}: ${daColuna.length}`}
              onDragOver={(e) => { if (!arrastando) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; /* sempre "move": com "none" o navegador nem dispara o drop, e o aviso do motivo nunca apareceria */ if (sobre !== c.id) setSobre(c.id); }}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSobre((s) => (s === c.id ? null : s)); }}
              onDrop={(e) => { e.preventDefault(); soltar(c.id); }}
            >
              <header className="quadro-coluna-topo">
                <h3>{c.titulo} <span>{daColuna.length}</span></h3>
                {c.total != null && <strong>{c.total}</strong>}
              </header>
              <ul>
                {visiveis.map((item) => (
                  <li
                    key={chave(item)}
                    className={`quadro-cartao${arrastando === item ? " arrastando" : ""}`}
                    draggable={!toque}
                    onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", chave(item)); setArrastando(item); }}
                    onDragEnd={() => { setArrastando(null); setSobre(null); }}
                  >
                    {cartao(item, destinos(item))}
                  </li>
                ))}
              </ul>
              {daColuna.length === 0 && <p className="quadro-vazio">Nada aqui.</p>}
              {!abertas[c.id] && daColuna.length > POR_COLUNA && (
                <button type="button" className="quadro-mais" onClick={() => setAbertas((a) => ({ ...a, [c.id]: true }))}>Ver mais ({daColuna.length - POR_COLUNA})</button>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
