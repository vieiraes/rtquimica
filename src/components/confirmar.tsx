// Confirmação dentro do sistema, no lugar da janela do navegador (window.confirm). Uso:
//   if (!(await confirmar({ titulo: "Cancelar serviço?", texto: "...", acao: "Cancelar serviço", perigo: true }))) return;
// <Confirmacoes /> fica montado uma vez (main.tsx) e mostra um pedido por vez.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Modal } from "./primitives";

export interface PedidoConfirmacao {
  titulo: string;
  /** Uma ou duas frases: o que acontece e se dá para desfazer */
  texto?: string;
  /** Rótulo do botão que confirma ("Cancelar serviço", "Excluir"...) */
  acao: string;
  /** Rótulo do botão que desiste; padrão "Voltar" */
  voltar?: string;
  /** Ação destrutiva: botão vermelho */
  perigo?: boolean;
}

type Pendente = PedidoConfirmacao & { responder: (sim: boolean) => void };

let fila: Pendente[] = [];
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((o) => o());

export function confirmar(pedido: PedidoConfirmacao): Promise<boolean> {
  return new Promise((resolve) => {
    fila = [...fila, { ...pedido, responder: resolve }];
    avisar();
  });
}

function responder(sim: boolean) {
  const [atual, ...resto] = fila;
  if (!atual) return;
  fila = resto;
  avisar();
  atual.responder(sim);
}

export function Confirmacoes() {
  const atual = useSyncExternalStore((o) => { ouvintes.add(o); return () => ouvintes.delete(o); }, () => fila[0] ?? null);
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => { botao.current?.focus(); }, [atual]);
  if (!atual) return null;
  return (
    <Modal title={atual.titulo} subtitle={atual.texto ?? ""} onClose={() => responder(false)}>
      <div className="confirmacao">
        <footer>
          <button type="button" className="button ghost" onClick={() => responder(false)}>{atual.voltar ?? "Voltar"}</button>
          <button type="button" ref={botao} className={`button ${atual.perigo ? "danger" : "primary"}`} onClick={() => responder(true)}>{atual.acao}</button>
        </footer>
      </div>
    </Modal>
  );
}
