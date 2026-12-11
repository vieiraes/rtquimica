// Celular (WhatsApp): o link que abre a conversa (wa.me, sem API) e a janela para cadastrar ou corrigir o número.
// Regras do número em supabase/functions/_shared/celular.ts (as mesmas do servidor e do banco).
import { MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Field, Modal } from "./primitives";
import { BotaoCopiar } from "./copiar";
import { erroCelular, formatarCelular, linkWhatsapp, saudacao } from "../../supabase/functions/_shared/celular";

/** Número formatado que abre o WhatsApp (Web no computador, app no celular) já com "Olá, Fulano!", com o ícone de copiar ao lado. */
export function LinkWhatsapp({ celular, nome, texto }: { celular: string; nome: string; texto?: string }) {
  const numero = formatarCelular(celular);
  return (
    <span className="contato-copiavel">
      <a className="link-whatsapp" href={linkWhatsapp(celular, texto ?? saudacao(nome))} target="_blank" rel="noopener noreferrer"
        aria-label={`Conversar com ${nome} no WhatsApp: ${numero}`} title="Abrir conversa no WhatsApp">
        <MessageCircle size={14} aria-hidden="true" /> {numero}
      </a>
      <BotaoCopiar texto={numero} rotulo="celular" />
    </span>
  );
}

/** Campo de celular dos formulários: aceita qualquer formato digitado; o servidor e o banco validam de novo. */
export function CampoCelular({ valor, onChange, rotulo = "Celular (WhatsApp)", erro }: { valor: string; onChange: (v: string) => void; rotulo?: string; erro?: string | null }) {
  // O erro aparece depois que a pessoa sai do campo (não enquanto ainda está digitando)
  const [tocado, setTocado] = useState(false);
  const mostrar = tocado && erro;
  return (
    <Field label={rotulo}>
      <input type="tel" inputMode="tel" autoComplete="off" value={valor} onChange={(e) => onChange(e.target.value)} onBlur={() => setTocado(true)} placeholder="(11) 98765-4321" aria-invalid={Boolean(mostrar)} />
      {mostrar && <small className="campo-erro">{erro}</small>}
    </Field>
  );
}

/** Janela "Celular de Fulano": cadastrar, corrigir ou apagar (vazio). */
export function CelularModal({ nome, celular, onClose, onSalvar }: { nome: string; celular: string | null; onClose: () => void; onSalvar: (celular: string) => Promise<void> }) {
  const [valor, setValor] = useState(formatarCelular(celular));
  const [enviando, setEnviando] = useState(false);
  const erro = erroCelular(valor);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (erro) return;
    setEnviando(true);
    try { await onSalvar(valor); } finally { setEnviando(false); }
  };
  return (
    <Modal title={`Celular de ${nome}`} subtitle="Usado para abrir a conversa no WhatsApp. Deixe vazio para apagar." onClose={onClose}>
      <form onSubmit={enviar}>
        <div className="form-grid">
          <CampoCelular valor={valor} onChange={setValor} erro={erro} />
        </div>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={enviando || Boolean(erro)}>{enviando ? "Salvando..." : "Salvar"}</button></footer>
      </form>
    </Modal>
  );
}
