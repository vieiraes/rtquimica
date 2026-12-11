// Componentes de tela de gestão (docs/UIUX.md §4): faixa de resumo, seletor de mês/ano e alternância de visão.
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface ItemResumo {
  id: string;
  rotulo: string;
  valor: ReactNode;
  /** Uma fração de frase, no máximo */
  sub?: ReactNode;
  /** atraso: valor em vermelho; alerta: em âmbar */
  tom?: "atraso" | "alerta";
  /** Célula que também é filtro: destaca a escolhida */
  ativo?: boolean;
  onClick?: () => void;
}

/** Faixa única de indicadores (4 células no computador, 2×2 no celular). Célula com onClick vira botão de filtro. */
export function ResumoFaixa({ itens, rotulo }: { itens: ItemResumo[]; rotulo: string }) {
  return (
    <section className="resumo-faixa" aria-label={rotulo}>
      {itens.map((i) => {
        const conteudo = (
          <>
            <span className="resumo-rotulo">{i.rotulo}</span>
            <strong className={i.tom ? `resumo-valor ${i.tom}` : "resumo-valor"}>{i.valor}</strong>
            {i.sub != null && <small className="resumo-sub">{i.sub}</small>}
          </>
        );
        return i.onClick
          ? <button key={i.id} type="button" className={`resumo-celula${i.ativo ? " ativo" : ""}`} aria-pressed={Boolean(i.ativo)} onClick={i.onClick}>{conteudo}</button>
          : <div key={i.id} className="resumo-celula">{conteudo}</div>;
      })}
    </section>
  );
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-12" → "dezembro de 2026" */
export const nomeDoMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;

/** Soma meses a "AAAA-MM" */
export function somarMes(mes: string, n: number): string {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

/**
 * ‹ dezembro de 2026 › (tipo mês, valor "AAAA-MM") ou ‹ 2026 › (tipo ano, valor "AAAA"). "Hoje" volta ao período atual.
 * `max` limita o avanço (o ano do IR não passa do atual).
 */
export function SeletorPeriodo({ tipo, valor, atual, onChange, max }: { tipo: "mes" | "ano"; valor: string; atual: string; onChange: (v: string) => void; max?: string }) {
  const andar = (n: number) => onChange(tipo === "mes" ? somarMes(valor, n) : String(Number(valor) + n));
  const proximo = tipo === "mes" ? somarMes(valor, 1) : String(Number(valor) + 1);
  const bloqueado = max != null && proximo > max;
  return (
    <div className="seletor-periodo">
      <button type="button" className="icon-button" onClick={() => andar(-1)} aria-label={tipo === "mes" ? "Mês anterior" : "Ano anterior"}><ChevronLeft size={18} /></button>
      {tipo === "mes"
        ? (
          <label className="seletor-periodo-rotulo">
            <span aria-live="polite">{nomeDoMes(valor)}</span>
            <input type="month" value={valor} max={max} onChange={(e) => e.target.value && onChange(e.target.value)} aria-label="Escolher o mês" />
          </label>
        )
        : <span className="seletor-periodo-rotulo" aria-live="polite">{valor}</span>}
      <button type="button" className="icon-button" onClick={() => andar(1)} disabled={bloqueado} aria-label={tipo === "mes" ? "Próximo mês" : "Próximo ano"}><ChevronRight size={18} /></button>
      {valor !== atual && <button type="button" className="seletor-periodo-hoje" onClick={() => onChange(atual)}>Hoje</button>}
    </div>
  );
}

/** Lista | Quadro (ou Lista | Funil): dois botões lado a lado; o escolhido fica azul. */
export function AlternanciaVisao<V extends string>({ opcoes, valor, onChange, rotulo }: { opcoes: Array<{ id: V; rotulo: string }>; valor: V; onChange: (v: V) => void; rotulo: string }) {
  return (
    <div className="alternancia-visao" role="tablist" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={valor === o.id} className={valor === o.id ? "ativo" : ""} onClick={() => onChange(o.id)}>{o.rotulo}</button>
      ))}
    </div>
  );
}

/**
 * Botões da página na linha do título (à direita do h1), como pede a §3.0 do docs/UIUX.md. A página renderiza o
 * botão onde quiser e ele aparece no cabeçalho (o PageHeading deixa o lugar #acoes-da-pagina).
 */
export function AcoesDaPagina({ children }: { children: ReactNode }) {
  const [alvo, setAlvo] = useState<HTMLElement | null>(null);
  useEffect(() => { setAlvo(document.getElementById("acoes-da-pagina")); }, []);
  return alvo ? createPortal(children, alvo) : null;
}
