import { EllipsisVertical, FlaskConical, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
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

/** Menu ⋮ de ações da linha (padrão dos projetos: ações de linha num menu "Mais detalhes"). */
export function MenuAcoes({ rotulo, acoes }: { rotulo: string; acoes: Array<{ texto: string; perigo?: boolean; fazer: () => void }> }) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fora); document.removeEventListener("keydown", esc); };
  }, [aberto]);
  return (
    <div className="menu-acoes" ref={raiz}>
      <button className="icon-button" aria-label={`Mais detalhes: ${rotulo}`} aria-expanded={aberto} onClick={() => setAberto(!aberto)}><EllipsisVertical size={18} /></button>
      {aberto && (
        <div className="menu-acoes-lista" role="menu">
          {acoes.map((a) => <button key={a.texto} role="menuitem" className={a.perigo ? "perigo" : ""} onClick={() => { setAberto(false); a.fazer(); }}>{a.texto}</button>)}
        </div>
      )}
    </div>
  );
}

/** Foto do perfil quando existe; senão as iniciais */
export function Avatar({ foto, iniciais, className = "" }: { foto?: string | null; iniciais: string; className?: string }) {
  return <span className={`avatar ${className}`.trim()}>{foto ? <img src={foto} alt="" /> : iniciais}</span>;
}
