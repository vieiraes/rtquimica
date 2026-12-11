// Ícone discreto de copiar ao lado de telefone e e-mail: um clique põe o texto na área de transferência e o ícone vira ✓.
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

export function BotaoCopiar({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    if (!copiado) return;
    const t = setTimeout(() => setCopiado(false), 1500);
    return () => clearTimeout(t);
  }, [copiado]);
  const copiar = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    try { await navigator.clipboard.writeText(texto); setCopiado(true); } catch { /* sem permissão: nada a fazer */ }
  };
  return (
    <button type="button" className={`botao-copiar${copiado ? " copiado" : ""}`} onClick={copiar}
      aria-label={copiado ? `${rotulo} copiado` : `Copiar ${rotulo}`} title={copiado ? "Copiado" : "Copiar"}>
      {copiado ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
    </button>
  );
}

/** E-mail que abre o programa de e-mail, com o ícone de copiar ao lado. */
export function EmailCopiavel({ email }: { email: string }) {
  return (
    <span className="contato-copiavel">
      <a href={`mailto:${email}`}>{email}</a>
      <BotaoCopiar texto={email} rotulo="e-mail" />
    </span>
  );
}
