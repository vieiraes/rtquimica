// Diagnóstico na tela de entrar: internet, servidor de login e banco. Roda ao abrir e no botão "Verificar".
// Nunca bloqueia o botão de entrar (um alarme falso não pode trancar o cliente para fora); só explica por que a
// tentativa pode falhar.
import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { verificarSistema, type EstadoSaude, type SaudeSistema, type Verificacao } from "../lib/saude-sistema";

const TITULO: Record<EstadoSaude, string> = {
  ok: "Sistema online: tudo certo para entrar",
  lento: "Sistema lento no momento: o login pode demorar",
  fora: "Sistema instável: aguarde um instante e verifique de novo",
};

function Linha({ rotulo, verificacao, id }: { rotulo: string; verificacao?: Verificacao; id: string }) {
  return (
    <div className="status-sistema-linha" data-testid={id}>
      <span><i className={`status-sistema-ponto ${verificacao?.estado ?? "verificando"}`} aria-hidden="true" />{rotulo}</span>
      <span>{verificacao ? `${verificacao.detalhe}${verificacao.estado === "ok" && verificacao.ms !== undefined ? ` · ${verificacao.ms} ms` : ""}` : "Verificando..."}</span>
    </div>
  );
}

export function StatusSistema() {
  const [saude, setSaude] = useState<SaudeSistema | null>(null);
  const [verificando, setVerificando] = useState(false);

  const verificar = useCallback(async () => {
    setVerificando(true);
    try {
      setSaude(await verificarSistema({
        url: (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "",
        chave: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? "",
      }));
    } finally {
      setVerificando(false);
    }
  }, []);

  useEffect(() => { void verificar(); }, [verificar]);

  const geral = verificando ? null : saude?.geral;
  return (
    <section className={`status-sistema ${geral ?? ""}`} data-testid="status-sistema" aria-label="Diagnóstico do sistema" aria-live="polite">
      <header>
        <strong data-testid="status-sistema-titulo">{geral ? TITULO[geral] : "Verificando o sistema..."}</strong>
        <button type="button" onClick={() => void verificar()} disabled={verificando} data-testid="status-sistema-verificar">
          <RefreshCw size={13} className={verificando ? "girando" : ""} aria-hidden="true" /> Verificar
        </button>
      </header>
      <Linha rotulo="Internet" id="status-sistema-internet" verificacao={saude && !verificando ? { estado: saude.internet ? "ok" : "fora", detalhe: saude.internet ? "Conectado" : "Sem internet neste aparelho" } : undefined} />
      <Linha rotulo="Servidor de login" id="status-sistema-login" verificacao={verificando ? undefined : saude?.login} />
      <Linha rotulo="Banco de dados" id="status-sistema-banco" verificacao={verificando ? undefined : saude?.banco} />
    </section>
  );
}
