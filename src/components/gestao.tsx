import { UserPlus } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Field, MenuAcoes, Modal } from "./primitives";
import { chamarFuncao } from "../lib/funcoes";
import { supabase } from "../lib/supabase";
import { dataCurta, iniciais, registro, rotuloPapel, ROTULO_PLANO } from "../lib/contas";
import { usuariosDemo } from "../data/mock";
import { EMPRESA } from "../lib/legal";
import { CampoCelular, CelularModal, LinkWhatsapp } from "./whatsapp";
import { EmailCopiavel } from "./copiar";
import { erroCelular } from "../../supabase/functions/_shared/celular";
import { confirmar } from "./confirmar";

export interface UsuarioPlataforma {
  id: string;
  name: string;
  email: string;
  /** Celular (WhatsApp): 55 + DDD + número, só dígitos */
  phone?: string | null;
  role: string;
  crq_number: string | null;
  crq_state: string | null;
  created_at: string;
  active?: boolean;
  /** Excluído pela gestão do produto (soft delete): sem login, registros guardados */
  deleted_at?: string | null;
  /** Ainda não trocou a senha temporária que a gestão passou */
  must_change_password?: boolean;
  tenant_id: string | null;
  tenants: { name: string; plan: string } | null;
}

export type Acao = { texto: string; perigo?: boolean; fazer: () => void };

export function TabelaUsuarios({ usuarios, mostrarEscritorio, acoesDe }: { usuarios: UsuarioPlataforma[]; mostrarEscritorio: boolean; acoesDe?: (u: UsuarioPlataforma) => Acao[] }) {
  if (usuarios.length === 0) return <p className="table-empty">Nenhum usuário encontrado.</p>;
  return (
    <div className="user-table">
      {usuarios.map((u) => (
        <div key={u.id}>
          <span className="avatar small">{iniciais(u.name)}</span>
          <span><b>{u.name}</b><small><EmailCopiavel email={u.email} /></small>{u.phone && <LinkWhatsapp celular={u.phone} nome={u.name} />}</span>
          <span><b>{rotuloPapel(u.role)}</b><small>{registro(u)}</small></span>
          {mostrarEscritorio ? <span><b>{u.tenants?.name ?? "—"}</b><small>{u.tenants ? `Plano ${ROTULO_PLANO[u.tenants.plan] ?? u.tenants.plan}` : "Sem escritório"}</small></span> : <span />}
          <span className="user-date">{u.deleted_at ? <i className="status vencida">Excluído</i> : u.active === false ? <i className="status vencida">Acesso desativado</i> : u.must_change_password ? <i className="status pendente">Senha temporária</i> : `Desde ${dataCurta(u.created_at)}`}</span>
          {acoesDe && acoesDe(u).length > 0 ? <MenuAcoes rotulo={u.name} acoes={acoesDe(u)} /> : <span />}
        </div>
      ))}
    </div>
  );
}

/** Titular do escritório: as pessoas do workspace, o convite de químico, o celular (WhatsApp) e o acesso de quem é da equipe. */
export function Equipe({ tenantId, euId, limiteQuimicos = null, showToast }: { tenantId?: string; euId?: string; limiteQuimicos?: number | null; showToast: (m: string) => void }) {
  const [pessoas, setPessoas] = useState<UsuarioPlataforma[]>(supabase ? [] : usuariosDemo.filter((u) => u.tenant_id === "demo"));
  const [carregando, setCarregando] = useState(Boolean(supabase && tenantId));
  const [convidando, setConvidando] = useState(false);
  const [editandoCelular, setEditandoCelular] = useState<UsuarioPlataforma | null>(null);

  const carregar = useCallback(async () => {
    if (!supabase || !tenantId) return;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, name, email, phone, role, crq_number, crq_state, created_at, active, tenant_id")
      .eq("tenant_id", tenantId)
      .is("deleted_at", null)
      .order("created_at");
    if (error) console.error(error);
    setPessoas(((data ?? []) as Omit<UsuarioPlataforma, "tenants">[]).map((p) => ({ ...p, tenants: null })));
    setCarregando(false);
  }, [tenantId]);
  useEffect(() => { void carregar(); }, [carregar]);

  const agir = async (corpo: Record<string, unknown>, ok: string) => {
    try {
      await chamarFuncao("equipe", corpo);
      showToast(ok);
      await carregar();
      return true;
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Não consegui concluir.");
      return false;
    }
  };
  const acoesDe = (u: UsuarioPlataforma): Acao[] =>
    u.role !== "tenant_member" || u.id === euId ? [] : [
      { texto: u.phone ? "Editar celular" : "Cadastrar celular", fazer: () => setEditandoCelular(u) },
      u.active === false
        ? { texto: "Reativar acesso", fazer: () => void agir({ acao: "ativar", user_id: u.id }, `Acesso de ${u.name} reativado.`) }
        : { texto: "Desativar acesso", perigo: true, fazer: () => void (async () => { if (await confirmar({ titulo: `Desativar o acesso de ${u.name}?`, texto: "Os registros ficam guardados.", acao: "Desativar acesso", perigo: true })) await agir({ acao: "desativar", user_id: u.id }, `Acesso de ${u.name} desativado.`); })() },
    ];

  // Limite de químicos do plano: contam titular e equipe com acesso ativo (desativado libera a vaga)
  const ativos = pessoas.filter((p) => p.active !== false && (p.role === "tenant_admin" || p.role === "tenant_member")).length;
  const lotado = limiteQuimicos !== null && ativos >= limiteQuimicos;

  return (
    <article className="panel table-panel">
      <header className="panel-header">
        <div>
          <h2>Pessoas do escritório</h2>
          <p>Químicos com acesso ao workspace. O financeiro de cada um é pessoal.</p>
          {limiteQuimicos !== null && <p className="equipe-limite" data-testid="equipe-limite"><b>{ativos} de {limiteQuimicos}</b> {limiteQuimicos === 1 ? "químico" : "químicos"} do seu plano</p>}
        </div>
        {supabase && <button className="button primary" disabled={lotado} title={lotado ? "A equipe chegou ao limite do plano" : undefined} onClick={() => setConvidando(true)}><UserPlus size={17} /> Convidar químico</button>}
      </header>
      {lotado && <p className="fin-aviso equipe-lotada" role="status">A equipe chegou ao limite de {limiteQuimicos} {limiteQuimicos === 1 ? "químico" : "químicos"} do seu plano. Para convidar alguém, desative um acesso ou fale com o RTQuímico pelo e-mail {EMPRESA.contato} para aumentar o limite.</p>}
      {carregando ? <p className="table-empty">Carregando...</p> : <TabelaUsuarios usuarios={pessoas} mostrarEscritorio={false} acoesDe={supabase ? acoesDe : undefined} />}
      <p className="table-note">Quem você convida entra como químico da equipe: vê e registra as RTs do escritório, sem a tela Equipe.</p>
      {editandoCelular && <CelularModal nome={editandoCelular.name} celular={editandoCelular.phone ?? null} onClose={() => setEditandoCelular(null)} onSalvar={async (celular) => {
        if (await agir({ acao: "editar_celular", user_id: editandoCelular.id, celular }, celular.trim() ? `Celular de ${editandoCelular.name} salvo.` : `Celular de ${editandoCelular.name} apagado.`)) setEditandoCelular(null);
      }} />}
      {convidando && <ConviteModal onClose={() => setConvidando(false)} onConvidar={async (nome, email, celular) => {
        try {
          const r = await chamarFuncao<{ emailEnviado: boolean }>("equipe", { acao: "convidar", nome, email, celular });
          showToast(r.emailEnviado ? `Convite enviado para ${email}.` : `Acesso criado, mas o e-mail não saiu. Peça para ${nome} usar "Esqueci a senha".`);
          setConvidando(false);
          await carregar();
        } catch (e) {
          showToast(e instanceof Error ? e.message : "Não consegui convidar.");
        }
      }} />}
    </article>
  );
}

function ConviteModal({ onClose, onConvidar }: { onClose: () => void; onConvidar: (nome: string, email: string, celular: string) => Promise<void> }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [celular, setCelular] = useState("");
  const erro = erroCelular(celular);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (erro) return;
    setEnviando(true);
    try { await onConvidar(nome.trim(), email.trim(), celular); } finally { setEnviando(false); }
  };
  return (
    <Modal title="Convidar químico" subtitle="A pessoa recebe um e-mail para criar a senha e já entra no seu escritório." onClose={onClose}>
      <form onSubmit={enviar}>
        <div className="form-grid">
          <Field label="Nome completo"><input value={nome} onChange={(e) => setNome(e.target.value)} required minLength={2} /></Field>
          <Field label="E-mail"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          <CampoCelular rotulo="Celular (WhatsApp, opcional)" valor={celular} onChange={setCelular} erro={erro} />
        </div>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={enviando || Boolean(erro)}>{enviando ? "Enviando..." : "Enviar convite"}</button></footer>
      </form>
    </Modal>
  );
}
