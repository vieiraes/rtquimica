// "Cliente recusou": pergunta, em uma frase, por que (opcional) antes de marcar a proposta como recusada.
// Mesmo modo de uso de confirmar(): `const r = await pedirMotivoDaRecusa({ titulo }); if (!r) return;` e `r.motivo` é o texto
// (ou null). <RecusaDeProposta /> fica montado uma vez (App.tsx) e mostra um pedido por vez. Serve ao Funil (arrastar para
// Perdido, ⋮ Mover para) e ao "Cliente recusou" da lista e da ficha de Serviços.
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { Field, Modal } from "./primitives";

export const MAX_MOTIVO_RECUSA = 300;

interface Pedido {
  /** Nome da proposta (e do cliente, se couber): aparece sob o título */
  titulo: string;
}
type Pendente = Pedido & { responder: (r: { motivo: string | null } | null) => void };

let fila: Pendente[] = [];
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());

/** Resolve com `{ motivo }` (null se deixou em branco) ou com null se desistiu. */
export function pedirMotivoDaRecusa(pedido: Pedido): Promise<{ motivo: string | null } | null> {
  return new Promise((resolve) => {
    fila = [...fila, { ...pedido, responder: resolve }];
    avisar();
  });
}

function responder(r: { motivo: string | null } | null) {
  const [atual, ...resto] = fila;
  if (!atual) return;
  fila = resto;
  avisar();
  atual.responder(r);
}

export function RecusaDeProposta() {
  const atual = useSyncExternalStore((o) => { ouvintes.add(o); return () => ouvintes.delete(o); }, () => fila[0] ?? null);
  const [motivo, setMotivo] = useState("");
  useEffect(() => { setMotivo(""); }, [atual]);
  if (!atual) return null;
  const enviar = (e: FormEvent) => { e.preventDefault(); responder({ motivo: motivo.trim() || null }); };
  return (
    <Modal title="Marcar como recusada?" subtitle={`O cliente recusou ${atual.titulo}. Dá para reabrir a proposta depois.`} onClose={() => responder(null)}>
      <form onSubmit={enviar}>
        <Field label="Motivo da recusa (opcional)">
          <input autoFocus value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={MAX_MOTIVO_RECUSA} placeholder="Ex.: achou caro, foi com outro consultor, adiou" />
        </Field>
        <footer>
          <button type="button" className="button ghost" onClick={() => responder(null)}>Voltar</button>
          <button className="button primary">Marcar como recusada</button>
        </footer>
      </form>
    </Modal>
  );
}
