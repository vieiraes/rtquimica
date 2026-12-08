import { EllipsisVertical, FlaskConical, Search, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { navegar } from "../lib/rotas";
import { COMMIT, descricaoVersao, VERSAO } from "../lib/versao";

/** Link interno que troca de página sem recarregar (Ctrl/Cmd+clique abre em nova aba, como um link comum). */
export function LinkInterno({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const ir = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navegar(to);
    window.scrollTo(0, 0);
  };
  return <a className={className} href={to} onClick={ir}>{children}</a>;
}

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark"><FlaskConical size={24} /></span>
      <span>RT<b>Químico</b></span>
    </div>
  );
}

/** Labelzinha discreta com a versão do sistema e o commit (o tooltip traz a data do build). */
export function VersaoSistema({ className = "" }: { className?: string }) {
  return (
    <small className={`versao-sistema ${className}`.trim()} title={descricaoVersao()} aria-label={descricaoVersao()}>
      v{VERSAO}<span> · {COMMIT}</span>
    </small>
  );
}

export function PanelHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return <header className="panel-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div></header>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function Empty({ title, text }: { title: string; text: string }) {
  return <div className="empty"><Search size={32} /><h3>{title}</h3><p>{text}</p></div>;
}

export function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: ReactNode }) {
  const caixa = useRef<HTMLElement>(null);
  const fechar = useRef(onClose);
  useEffect(() => { fechar.current = onClose; }, [onClose]);
  useEffect(() => {
    // Foco entra no modal (no campo com autoFocus, se houver) e volta para onde estava ao fechar; Esc fecha
    const antes = document.activeElement as HTMLElement | null;
    if (!caixa.current?.contains(document.activeElement)) caixa.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") fechar.current(); };
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); if (antes?.isConnected) antes.focus(); };
  }, []);
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} ref={caixa}>
        <header><div><h2 id="modal-title">{title}</h2><p>{subtitle}</p></div><button className="icon-button" onClick={onClose} aria-label="Fechar"><X size={20} /></button></header>
        {/* Só o miolo rola: cabeçalho fixo, rodapé (footer) grudado embaixo e cantos sempre arredondados */}
        <div className="modal-corpo">{children}</div>
      </section>
    </div>
  );
}

/**
 * Menu ⋮ de ações da linha (padrão dos projetos: ações de linha num menu "Mais detalhes").
 * A lista vai para o fim do <body>, com posição fixa presa ao botão: os painéis cortam o que passa da borda
 * (overflow), e o menu ficava escondido dentro da tabela. Abre para cima quando não cabe embaixo.
 */
export function MenuAcoes({ rotulo, acoes }: { rotulo: string; acoes: Array<{ texto: string; perigo?: boolean; fazer: () => void }> }) {
  const [aberto, setAberto] = useState(false);
  const [pos, setPos] = useState<{ top?: number; bottom?: number; right: number } | null>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLDivElement>(null);

  const posicionar = () => {
    const r = botao.current?.getBoundingClientRect();
    if (!r) return;
    const altura = lista.current?.offsetHeight ?? Math.min(acoes.length * 44 + 12, 360);
    const right = Math.max(8, window.innerWidth - r.right);
    const cabeEmbaixo = window.innerHeight - r.bottom - 8 >= altura || r.top < altura;
    setPos(cabeEmbaixo ? { top: r.bottom + 6, right } : { bottom: window.innerHeight - r.top + 6, right });
  };

  useLayoutEffect(() => { if (aberto) posicionar(); }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      const alvo = e.target as Node;
      if (!botao.current?.contains(alvo) && !lista.current?.contains(alvo)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setAberto(false); botao.current?.focus(); } };
    // Rolou a página ou mudou o tamanho: o botão saiu do lugar, então o menu fecha (como nos menus nativos)
    const fechar = () => setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [aberto]);

  // O menu é desenhado no fim do body (para o painel não cortar), então o Tab natural sairia do botão para outro
  // lugar da página: o teclado é levado para dentro do menu e circula entre os itens.
  const itens = () => Array.from(lista.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? []);
  const teclaNoBotao = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!aberto || e.shiftKey || (e.key !== "Tab" && e.key !== "ArrowDown")) return;
    e.preventDefault();
    itens()[0]?.focus();
  };
  const teclaNoMenu = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const todos = itens();
    const i = todos.indexOf(document.activeElement as HTMLButtonElement);
    const voltar = e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey);
    if (!voltar && e.key !== "ArrowDown" && e.key !== "Tab") return;
    e.preventDefault();
    if (voltar) { if (i <= 0) botao.current?.focus(); else todos[i - 1].focus(); return; }
    if (i < todos.length - 1) { todos[i + 1].focus(); return; }
    if (e.key === "Tab") { setAberto(false); botao.current?.focus(); } else todos[0]?.focus();
  };

  return (
    <div className="menu-acoes">
      <button ref={botao} className="icon-button" aria-label={`Mais detalhes: ${rotulo}`} aria-expanded={aberto} aria-haspopup="menu" onClick={() => setAberto(!aberto)} onKeyDown={teclaNoBotao}><EllipsisVertical size={18} /></button>
      {aberto && createPortal(
        <div ref={lista} className="menu-acoes-lista" role="menu" aria-label={`Ações: ${rotulo}`} onKeyDown={teclaNoMenu} style={{ position: "fixed", top: pos?.top, bottom: pos?.bottom, right: pos?.right ?? 0, visibility: pos ? "visible" : "hidden" }}>
          {acoes.map((a) => <button key={a.texto} role="menuitem" className={a.perigo ? "perigo" : ""} onClick={() => { setAberto(false); a.fazer(); }}>{a.texto}</button>)}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Foto do perfil quando existe; senão as iniciais */
export function Avatar({ foto, iniciais, className = "" }: { foto?: string | null; iniciais: string; className?: string }) {
  return <span className={`avatar ${className}`.trim()}>{foto ? <img src={foto} alt="" /> : iniciais}</span>;
}
