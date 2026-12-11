// Conversa com a IA: na ficha do cliente (a IA conhece aquele cliente) ou na carteira inteira (Projetos).
// No lugar do "um agente do ChatGPT por empresa": o contexto é montado no servidor com o que está na plataforma.
import { Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { perguntarIa } from "../lib/ia";
import { lerConversa, limparConversa } from "../lib/portal-dados";
import { isSupabaseConfigured } from "../lib/supabase";
import type { MensagemIa } from "../types";
import { confirmar } from "./confirmar";

const SUGESTOES_CLIENTE = ["Em que pé está cada serviço deste cliente?", "O que falta para concluir e o que está travado?", "Resuma o que foi feito neste cliente no último mês."];
const SUGESTOES_CARTEIRA = ["Quais serviços estão travados e por quê?", "O que vence nesta semana?", "Em que pé estão as licenças sanitárias?"];

export function ConversaIa({ clienteId, nome, showToast }: { clienteId: string | null; nome: string; showToast: (m: string) => void }) {
  const [mensagens, setMensagens] = useState<MensagemIa[]>([]);
  const [pergunta, setPergunta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [restantes, setRestantes] = useState<number | null>(null);
  const [erro, setErro] = useState("");
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vivo = true;
    lerConversa(clienteId).then((m) => vivo && setMensagens(m)).catch((e: Error) => vivo && setErro(e.message));
    return () => { vivo = false; };
  }, [clienteId]);

  useEffect(() => { fim.current?.scrollIntoView?.({ block: "nearest" }); }, [mensagens.length, enviando]);

  const enviar = async (texto: string) => {
    const limpo = texto.trim();
    if (limpo.length < 3 || enviando) return;
    setEnviando(true);
    setErro("");
    const minha: MensagemIa = { id: `local-${Date.now()}`, papel: "user", texto: limpo, em: new Date().toISOString() };
    setMensagens((atual) => [...atual, minha]);
    setPergunta("");
    try {
      const r = await perguntarIa(clienteId, limpo);
      setMensagens((atual) => [...atual, { id: `local-${Date.now()}-r`, papel: "assistant", texto: r.resposta, em: new Date().toISOString() }]);
      setRestantes(r.restantes);
    } catch (e) {
      setMensagens((atual) => atual.filter((m) => m.id !== minha.id));
      setPergunta(limpo);
      setErro(e instanceof Error ? e.message : "Não consegui falar com a IA agora.");
    } finally {
      setEnviando(false);
    }
  };

  const submit = (event: FormEvent) => { event.preventDefault(); void enviar(pergunta); };

  const apagar = async () => {
    if (!(await confirmar({ titulo: "Apagar esta conversa?", texto: "A IA continua conhecendo os dados do cliente; some só o histórico das perguntas.", acao: "Apagar conversa", perigo: true }))) return;
    try {
      await limparConversa(clienteId);
      setMensagens([]);
      showToast("Conversa apagada.");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Não consegui apagar a conversa.");
    }
  };

  const sugestoes = clienteId ? SUGESTOES_CLIENTE : SUGESTOES_CARTEIRA;
  return (
    <section className="pq-conversa" aria-label={`Conversa com a IA: ${nome}`}>
      <header>
        <span className="pq-conversa-icone"><Sparkles size={18} /></span>
        <div>
          <h3>{clienteId ? `IA de ${nome}` : "IA da carteira"}</h3>
          <p>{clienteId ? "Conhece os dados, os serviços (a RT inclusa), as etapas, o histórico e os documentos deste cliente." : "Conhece todos os seus clientes e os serviços de cada um, a RT inclusa."} Responde só com o que está na plataforma: confira antes de usar.</p>
        </div>
        {mensagens.length > 0 && <button type="button" className="button ghost" onClick={() => void apagar()}><Trash2 size={15} /> Apagar conversa</button>}
      </header>
      {!isSupabaseConfigured && <p className="pq-conversa-aviso">A IA funciona com a conta conectada (no modo demonstração não há IA).</p>}
      <div className="pq-mensagens" aria-live="polite">
        {mensagens.length === 0 && !enviando && (
          <div className="pq-sugestoes">
            <p>Pergunte em linguagem natural. Por exemplo:</p>
            {sugestoes.map((s) => <button type="button" key={s} onClick={() => void enviar(s)} disabled={!isSupabaseConfigured}>{s}</button>)}
          </div>
        )}
        {mensagens.map((m) => (
          <div key={m.id} className={`pq-msg ${m.papel}`}>
            <span className="sr-only">{m.papel === "user" ? "Você:" : "IA:"}</span>
            {m.texto.split("\n").map((linha, i) => <p key={i}>{linha}</p>)}
          </div>
        ))}
        {enviando && <div className="pq-msg assistant pensando">Lendo os dados e pensando...</div>}
        <div ref={fim} />
      </div>
      {erro && <p className="ia-diario-erro" role="alert">{erro}</p>}
      <form onSubmit={submit} className="pq-perguntar">
        <label className="sr-only" htmlFor={`pergunta-${clienteId ?? "carteira"}`}>Sua pergunta</label>
        <textarea id={`pergunta-${clienteId ?? "carteira"}`} rows={2} value={pergunta} maxLength={1000} onChange={(e) => setPergunta(e.target.value)} placeholder={clienteId ? "Ex.: O que falta no parecer?" : "Ex.: Em que pé estão as licenças das transportadoras?"} disabled={!isSupabaseConfigured} />
        <button className="button primary" disabled={enviando || pergunta.trim().length < 3 || !isSupabaseConfigured}>{enviando ? "Perguntando..." : "Perguntar"}</button>
      </form>
      {restantes !== null && <small className="pq-restantes">{restantes} {restantes === 1 ? "pedido restante" : "pedidos restantes"} à IA este mês</small>}
    </section>
  );
}
