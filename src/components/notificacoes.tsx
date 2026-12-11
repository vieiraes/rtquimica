// Notificações push neste aparelho: o painel do Perfil (ao lado da Google Agenda) e o acesso discreto da Agenda, que abre o
// mesmo conteúdo numa janela. Regras e chamadas em src/lib/notificacoes.ts; envio em supabase/functions/lembretes-agenda.
// docs/PLANO_AGENDA.md (fase 3) e docs/NOTIFICACOES_PUSH.md.
import { Bell, BellOff, BellRing, Send } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Modal, PanelHeader } from "./primitives";
import { confirmar } from "./confirmar";
import {
  alternarAntecedencia, ANTECEDENCIAS_DOS_PRAZOS, antecedenciasValidas, ativarPush, carregarAntecedencias, desativarPush, enviarAvisoDeTeste,
  EVENTO_PUSH_MUDOU, lerEstado, salvarAntecedencias, sincronizarInscricao, type EstadoPush,
} from "../lib/notificacoes";

type Ocupado = "" | "ativar" | "testar" | "desativar";

const TEXTO_DO_ESTADO: Partial<Record<EstadoPush, string>> = {
  "sem-conta": "Disponível com a conta conectada (no modo demonstração não há notificações).",
  "nao-suportado": "Este navegador não aceita notificações. Use o Chrome, o Edge ou o Firefox atualizado.",
  "ios-sem-instalar": "No iPhone e no iPad, as notificações só funcionam com o RTQuímico instalado na tela inicial. No Safari, toque em Compartilhar e depois em \"Adicionar à Tela de Início\"; abra o RTQuímico pelo ícone novo e volte aqui para ativar.",
  negado: "O navegador está bloqueando as notificações do RTQuímico. Libere nas configurações do site (o cadeado ao lado do endereço) e volte aqui.",
  "sem-chave": "As notificações ainda não foram configuradas neste ambiente.",
  "pode-ativar": "Receba no celular ou no computador o aviso de um compromisso e dos prazos perto da hora, mesmo com o RTQuímico fechado.",
};

/** Tudo o que o painel e a janela da Agenda precisam: estado do aparelho, antecedência e as ações. */
function useNotificacoes(showToast: (m: string) => void) {
  const [estado, setEstado] = useState<EstadoPush | "carregando">("carregando");
  const [antecedencias, setAntecedencias] = useState<number[]>(() => antecedenciasValidas(null));
  const [ocupado, setOcupado] = useState<Ocupado>("");

  const atualizar = useCallback(async () => { setEstado(await lerEstado()); }, []);

  useEffect(() => {
    void atualizar();
    // Inscrição trocada pelo navegador ou banco limpo: o banco volta a conhecer este aparelho
    void sincronizarInscricao().catch(() => {});
    void carregarAntecedencias().then(setAntecedencias).catch(() => {});
    const aoMudar = () => void atualizar();
    window.addEventListener(EVENTO_PUSH_MUDOU, aoMudar);
    return () => window.removeEventListener(EVENTO_PUSH_MUDOU, aoMudar);
  }, [atualizar]);

  const erro = (e: unknown, padrao: string) => showToast(e instanceof Error && e.message ? e.message : padrao);

  const ativar = async () => {
    setOcupado("ativar");
    try {
      await ativarPush();
      showToast("Notificações ativadas neste aparelho.");
    } catch (e) { erro(e, "Não consegui ativar as notificações agora."); }
    await atualizar();
    setOcupado("");
  };

  const testar = async () => {
    setOcupado("testar");
    try {
      await enviarAvisoDeTeste();
      showToast("Aviso de teste enviado. Ele chega em alguns segundos.");
    } catch (e) { erro(e, "Não consegui enviar o aviso de teste."); }
    await atualizar();
    setOcupado("");
  };

  const desativar = async () => {
    if (!(await confirmar({ titulo: "Desativar as notificações neste aparelho?", texto: "Este aparelho para de receber os lembretes. Os outros aparelhos e a Google Agenda continuam como estão.", acao: "Desativar" }))) return;
    setOcupado("desativar");
    try {
      await desativarPush();
      showToast("Notificações desativadas neste aparelho.");
    } catch (e) { erro(e, "Não consegui desativar agora."); }
    await atualizar();
    setOcupado("");
  };

  const mudarAntecedencia = async (minutos: number, ligada: boolean) => {
    const antes = antecedencias;
    const novas = alternarAntecedencia(antes, minutos, ligada);
    setAntecedencias(novas);
    try {
      await salvarAntecedencias(novas);
      showToast("Antecedência salva.");
    } catch (e) {
      setAntecedencias(antes);
      erro(e, "Não consegui salvar agora.");
    }
  };

  return { estado, antecedencias, ocupado, ativar, testar, desativar, mudarAntecedencia };
}

/** O miolo (status, ações e antecedência), igual no Perfil e na janela da Agenda. */
function CorpoDasNotificacoes({ n }: { n: ReturnType<typeof useNotificacoes> }) {
  const { estado, antecedencias, ocupado, ativar, testar, desativar, mudarAntecedencia } = n;
  if (estado === "carregando") return <p className="google-agenda-texto">Carregando...</p>;
  const texto = TEXTO_DO_ESTADO[estado];

  if (estado === "ativo") {
    return (
      <>
        <p className="google-agenda-status"><BellRing size={20} /> Status: ativas neste aparelho</p>
        <p className="google-agenda-texto">Você recebe aqui os lembretes dos seus compromissos (pelos lembretes de cada um, por exemplo 1 hora antes) e dos prazos da agenda, mesmo com o RTQuímico fechado. Quem conecta a Google Agenda continua recebendo também os lembretes do Google.</p>
        <fieldset className="notif-antecedencia" disabled={Boolean(ocupado)}>
          <legend>Avisar os prazos</legend>
          {ANTECEDENCIAS_DOS_PRAZOS.map((a) => (
            <label key={a.minutos}>
              <input type="checkbox" checked={antecedencias.includes(a.minutos)} onChange={(e) => void mudarAntecedencia(a.minutos, e.target.checked)} />
              {a.rotulo}
            </label>
          ))}
        </fieldset>
        <p className="notif-dica">Prazos de dia inteiro são avisados às 8h (horário de Brasília). Compromissos usam os lembretes escolhidos em cada um.</p>
        <div className="google-agenda-acoes">
          <button type="button" className="button secondary" onClick={testar} disabled={Boolean(ocupado)}><Send size={16} /> {ocupado === "testar" ? "Enviando..." : "Enviar aviso de teste"}</button>
          <button type="button" className="button ghost" onClick={desativar} disabled={Boolean(ocupado)}>{ocupado === "desativar" ? "Desativando..." : "Desativar neste aparelho"}</button>
        </div>
      </>
    );
  }

  return (
    <>
      <p className={estado === "negado" ? "google-agenda-erro" : "google-agenda-texto"}>
        {estado === "negado" && <><BellOff size={16} aria-hidden /> <b>Status: bloqueadas pelo navegador.</b> </>}
        {texto}
      </p>
      {estado === "pode-ativar" && (
        <button type="button" className="button primary" onClick={ativar} disabled={Boolean(ocupado)}><Bell size={18} /> {ocupado === "ativar" ? "Ativando..." : "Ativar notificações neste aparelho"}</button>
      )}
    </>
  );
}

/** Painel do Perfil, logo abaixo da Google Agenda. */
export function NotificacoesAgenda({ showToast }: { showToast: (m: string) => void }) {
  const n = useNotificacoes(showToast);
  return (
    <article className="panel google-agenda notificacoes">
      <PanelHeader title="Notificações" subtitle="Avisos de compromissos e prazos no celular ou no computador, perto da hora" />
      <div className="google-agenda-corpo"><CorpoDasNotificacoes n={n} /></div>
    </article>
  );
}

/** Acesso discreto na Agenda: um sino ao lado das ações da página, que abre o mesmo conteúdo numa janela. */
export function AcessoNotificacoes({ showToast }: { showToast: (m: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(false);
  useEffect(() => {
    const ler = () => void lerEstado().then((e) => setAtivo(e === "ativo"));
    ler();
    window.addEventListener(EVENTO_PUSH_MUDOU, ler);
    return () => window.removeEventListener(EVENTO_PUSH_MUDOU, ler);
  }, []);
  return (
    <>
      <button type="button" className="icon-button notif-acesso" onClick={() => setAberto(true)} aria-label="Notificações" title={ativo ? "Notificações ativas neste aparelho" : "Notificações"}>
        {ativo ? <BellRing size={18} /> : <Bell size={18} />}
      </button>
      {aberto && <JanelaDeNotificacoes showToast={showToast} onClose={() => setAberto(false)} />}
    </>
  );
}

function JanelaDeNotificacoes({ showToast, onClose }: { showToast: (m: string) => void; onClose: () => void }) {
  const n = useNotificacoes(showToast);
  return (
    <Modal title="Notificações" subtitle="Avisos de compromissos e prazos neste aparelho." onClose={onClose}>
      <div className="notif-janela"><CorpoDasNotificacoes n={n} /></div>
    </Modal>
  );
}
