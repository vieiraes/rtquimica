import { CalendarCheck2, CalendarDays, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { PanelHeader } from "./primitives";
import { supabase } from "../lib/supabase";
import { avisoDaSincronizacao, chamarAgenda, type ResultadoDaSincronizacao } from "../lib/agenda";
import { confirmar } from "./confirmar";

interface Ligacao {
  google_email: string | null;
  last_sync_at: string | null;
  last_error: string | null;
}

const RETORNOS: Record<string, string> = {
  conectado: "Google Agenda conectada. Os prazos já estão na agenda RTQuímico.",
  cancelado: "Conexão com o Google cancelada.",
  expirado: "O tempo para conectar acabou. Tente de novo.",
  "sem-permissao": "Faltou marcar a permissão da agenda. Clique em Conectar de novo e, na tela do Google, marque a caixa \"Criar agendas secundárias do Google...\" antes de clicar em Continuar.",
  erro: "Não consegui conectar ao Google. Tente de novo.",
};

/**
 * Um clique: entra com a conta Google e o RTQuímico mantém a agenda "RTQuímico" atualizada sozinho, nos dois sentidos
 * (o que o químico muda no Google também volta para o RTQuímico, pelas regras de docs/PLANO_AGENDA.md, A4).
 */
export function GoogleAgenda({ showToast, onMudou }: { showToast: (m: string) => void; onMudou?: () => Promise<void> }) {
  const [ligacao, setLigacao] = useState<Ligacao | null>(null);
  const [carregando, setCarregando] = useState(Boolean(supabase));
  const [ocupado, setOcupado] = useState<"" | "conectar" | "sincronizar" | "desconectar">("");

  const carregar = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from("google_calendar_links").select("google_email, last_sync_at, last_error").maybeSingle();
    setLigacao(data);
    setCarregando(false);
  }, []);

  useEffect(() => {
    void carregar();
    // Volta do login do Google: /configuracoes?google=conectado|cancelado|expirado|sem-permissao|erro
    const retorno = new URLSearchParams(window.location.search).get("google");
    if (retorno) {
      showToast(RETORNOS[retorno] ?? RETORNOS.erro);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [carregar, showToast]);

  const conectar = async () => {
    setOcupado("conectar");
    try {
      const { url } = await chamarAgenda<{ url: string }>("conectar");
      window.location.assign(url);
    } catch (erro) {
      showToast(erro instanceof Error ? erro.message : "Não consegui abrir o login do Google.");
      setOcupado("");
    }
  };

  const sincronizar = async () => {
    setOcupado("sincronizar");
    try {
      const resultado = await chamarAgenda<ResultadoDaSincronizacao>("sincronizar");
      const aviso = avisoDaSincronizacao(resultado);
      if (aviso) await onMudou?.();
      showToast(aviso ?? "Agenda atualizada.");
    } catch {
      showToast("Não consegui atualizar a agenda.");
    }
    await carregar();
    setOcupado("");
  };

  const desconectar = async () => {
    if (!(await confirmar({ titulo: "Desconectar a Google Agenda?", texto: "A agenda RTQuímico sai do seu Google.", acao: "Desconectar" }))) return;
    setOcupado("desconectar");
    try {
      await chamarAgenda("desconectar");
      showToast("Google Agenda desconectada.");
    } catch {
      showToast("Não consegui desconectar.");
    }
    await carregar();
    setOcupado("");
  };

  return (
    <article className="panel google-agenda">
      <PanelHeader title="Google Agenda" subtitle="Compromissos, prazos dos serviços, vencimentos de RT, honorários a receber e o carnê-leão na sua agenda do Google" />
      <div className="google-agenda-corpo">
        {!supabase ? (
          <p className="google-agenda-texto">Disponível com a conta conectada (no modo demonstração não há Google).</p>
        ) : carregando ? (
          <p className="google-agenda-texto">Carregando...</p>
        ) : ligacao ? (
          <>
            <p className="google-agenda-status"><CalendarCheck2 size={20} /> Conectada{ligacao.google_email ? <> como <b>{ligacao.google_email}</b></> : null}</p>
            <p className="google-agenda-texto">
              Procure a agenda <b>RTQuímico</b> no seu Google. Ela se atualiza sozinha quando você muda algo no RTQuímico, e o que você muda nela volta para cá:
              compromissos (criar, mudar e apagar) e a data dos prazos de etapa e de serviço. Os demais prazos só mudam no RTQuímico.
              {ligacao.last_sync_at && <> Última atualização: {new Date(ligacao.last_sync_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}.</>}
            </p>
            {ligacao.last_error && <p className="google-agenda-erro">A última atualização falhou: {ligacao.last_error}</p>}
            <div className="google-agenda-acoes">
              <button className="button secondary" onClick={sincronizar} disabled={Boolean(ocupado)}><RefreshCw size={16} /> {ocupado === "sincronizar" ? "Atualizando..." : "Atualizar agora"}</button>
              <button className="button ghost" onClick={desconectar} disabled={Boolean(ocupado)}>{ocupado === "desconectar" ? "Desconectando..." : "Desconectar"}</button>
            </div>
          </>
        ) : (
          <>
            <p className="google-agenda-texto">Entre com a sua conta Google uma vez. O RTQuímico cria a agenda <b>RTQuímico</b> e mantém lá, com lembretes, tudo o que tem prazo. O que você mudar nela (compromissos e datas de prazo) volta para o RTQuímico. Ele não mexe nas suas outras agendas.</p>
            <button className="button primary" onClick={conectar} disabled={Boolean(ocupado)}><CalendarDays size={18} /> {ocupado === "conectar" ? "Abrindo o Google..." : "Conectar Google Agenda"}</button>
          </>
        )}
      </div>
    </article>
  );
}
