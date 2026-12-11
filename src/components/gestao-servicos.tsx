// Gestão › Serviços: o catálogo de serviços da plataforma (o que o químico escolhe em "Novo serviço"), se cada tipo é
// recorrente ou não, e as etapas padrão, que aparecem no serviço novo quando o escritório não tem modelo próprio. A
// Responsabilidade técnica é um tipo fixo: só a descrição e a ordem mudam (o banco garante). Grava pelo RLS do
// superadmin (service_types e service_stage_templates com tenant_id nulo); regras puras em src/lib/servicos.ts.
// Mostra também, só como sugestão, os serviços que os escritórios criaram por conta própria.
import { Briefcase, ListChecks, Plus, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Field, MenuAcoes, Modal, PanelHeader } from "./primitives";
import { supabase } from "../lib/supabase";
import { moverNaOrdem, ordemDoNovo, validarServico } from "../lib/servicos";
import { confirmar } from "./confirmar";

interface ServicoGestao {
  id: string;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  ordem: number;
  /** Padrão do tipo: recorrente (valor todo mês) ou não */
  recorrente: boolean;
  /** O tipo Responsabilidade técnica (fixo) */
  ehRt: boolean;
  /** Etapas padrão da plataforma (vazio = sem modelo) */
  etapas: string[];
  /** Serviços vendidos (de todos os escritórios) deste tipo */
  projetos: number;
}

interface Sugestao { nome: string; escritorios: number }

const erroDoBanco = (e: { code?: string; message?: string } | null, padrao: string) =>
  e?.code === "23505" ? "Já existe um serviço com esse nome no catálogo." : e?.code === "23503" ? "Há serviços vendidos deste tipo: desative em vez de excluir." : e?.message && /responsabilidade técnica/i.test(e.message) ? e.message : padrao;

export function ConfiguracaoServicos({ showToast }: { showToast: (m: string) => void }) {
  const [servicos, setServicos] = useState<ServicoGestao[]>([]);
  const [sugestoes, setSugestoes] = useState<Sugestao[]>([]);
  const [carregando, setCarregando] = useState(Boolean(supabase));
  const [editando, setEditando] = useState<ServicoGestao | "novo" | null>(null);

  const carregar = useCallback(async () => {
    if (!supabase) return;
    const [tipos, modelos, projetos] = await Promise.all([
      supabase.from("service_types").select("id, tenant_id, name, description, active, sort_order, recurring, is_rt"),
      supabase.from("service_stage_templates").select("service_type_id, stages").is("tenant_id", null),
      supabase.from("services").select("service_type_id").limit(20000),
    ]);
    if (tipos.error || modelos.error || projetos.error) { showToast("Não consegui carregar o catálogo de serviços."); setCarregando(false); return; }
    const uso = new Map<string, number>();
    for (const p of projetos.data ?? []) uso.set(p.service_type_id, (uso.get(p.service_type_id) ?? 0) + 1);
    const etapas = new Map((modelos.data ?? []).map((m) => [m.service_type_id as string, (m.stages as string[]) ?? []]));
    setServicos((tipos.data ?? []).filter((t) => t.tenant_id === null)
      .map((t) => ({ id: t.id, nome: t.name, descricao: t.description, ativo: t.active, ordem: t.sort_order, recorrente: t.recurring === true, ehRt: t.is_rt === true, etapas: etapas.get(t.id) ?? [], projetos: uso.get(t.id) ?? 0 }))
      .sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome, "pt-BR")));
    // Criados pelos escritórios: agrupados pelo nome, só com a contagem (sem dizer de quem)
    const porNome = new Map<string, { nome: string; escritorios: Set<string> }>();
    for (const t of tipos.data ?? []) {
      if (t.tenant_id === null) continue;
      const chave = t.name.trim().toLowerCase();
      const g = porNome.get(chave) ?? { nome: t.name.trim(), escritorios: new Set<string>() };
      g.escritorios.add(t.tenant_id);
      porNome.set(chave, g);
    }
    const doCatalogo = new Set((tipos.data ?? []).filter((t) => t.tenant_id === null).map((t) => t.name.trim().toLowerCase()));
    setSugestoes([...porNome.entries()].filter(([chave]) => !doCatalogo.has(chave)).map(([, g]) => ({ nome: g.nome, escritorios: g.escritorios.size }))
      .sort((a, b) => b.escritorios - a.escritorios || a.nome.localeCompare(b.nome, "pt-BR")));
    setCarregando(false);
  }, [showToast]);

  useEffect(() => { void carregar(); }, [carregar]);

  const mover = async (s: ServicoGestao, direcao: -1 | 1) => {
    if (!supabase) return;
    const mudancas = moverNaOrdem(servicos, s.id, direcao);
    for (const m of mudancas) {
      const { error } = await supabase.from("service_types").update({ sort_order: m.ordem }).eq("id", m.id);
      if (error) { showToast("Não consegui mudar a ordem."); break; }
    }
    await carregar();
  };

  const ativar = async (s: ServicoGestao, ativo: boolean) => {
    if (!supabase) return;
    const { error } = await supabase.from("service_types").update({ active: ativo }).eq("id", s.id);
    if (error) { showToast("Não consegui salvar."); return; }
    showToast(ativo ? `${s.nome} voltou para o catálogo.` : `${s.nome} desativado: some do "Novo serviço"; os serviços já vendidos continuam.`);
    await carregar();
  };

  const excluir = async (s: ServicoGestao) => {
    if (!supabase || !(await confirmar({ titulo: `Excluir ${s.nome} do catálogo?`, texto: "As etapas padrão dele também são apagadas.", acao: "Excluir", perigo: true }))) return;
    const { error } = await supabase.from("service_types").delete().eq("id", s.id);
    if (error) { showToast(erroDoBanco(error, "Não consegui excluir.")); return; }
    showToast(`${s.nome} excluído do catálogo.`);
    await carregar();
  };

  const ativos = useMemo(() => servicos.filter((s) => s.ativo).length, [servicos]);

  return (
    <div className="config-servicos">
      <article className="panel">
        <header className="panel-header pq-header-acao">
          <div><h2>Catálogo de serviços</h2><p>O que o químico escolhe em "Novo serviço", nesta ordem. {ativos} de {servicos.length} ativos.</p></div>
          <button type="button" className="button primary" onClick={() => setEditando("novo")}><Plus size={16} /> Novo serviço</button>
        </header>
        {carregando ? <p className="table-empty">Carregando o catálogo...</p> : servicos.length === 0 ? <p className="table-empty">Nenhum serviço no catálogo. Clique em "Novo serviço".</p> : (
          <ol className="servicos-lista">
            {servicos.map((s, i) => (
              <li key={s.id} className={s.ativo ? "" : "desativado"}>
                <span className={`pq-icone-servico ${s.ehRt ? "rt" : ""}`}>{s.ehRt ? <ShieldCheck size={18} /> : <Briefcase size={18} />}</span>
                <div className="servico-corpo">
                  <b>{s.nome}<span className="status neutro pq-mini">{s.recorrente ? "Recorrente" : "Não recorrente"}</span>{s.ehRt && <span className="status neutro pq-mini">Fixo: regras do CRQ</span>}{!s.ativo && <span className="status neutro pq-mini">Desativado</span>}</b>
                  {s.descricao && <small>{s.descricao}</small>}
                  <small className="servico-etapas"><ListChecks size={14} /> {s.etapas.length ? `${s.etapas.length} ${s.etapas.length === 1 ? "etapa padrão" : "etapas padrão"}: ${s.etapas.slice(0, 3).join(" › ")}${s.etapas.length > 3 ? " › ..." : ""}` : "Sem etapas padrão: o químico escreve as dele"}</small>
                </div>
                <span className="servico-uso">{s.projetos} {s.projetos === 1 ? "vendido" : "vendidos"}</span>
                <MenuAcoes rotulo={s.nome} acoes={[
                  { texto: s.ehRt ? "Editar descrição e etapas" : "Editar serviço e etapas", fazer: () => setEditando(s) },
                  ...(i > 0 ? [{ texto: "Mover para cima", fazer: () => void mover(s, -1) }] : []),
                  ...(i < servicos.length - 1 ? [{ texto: "Mover para baixo", fazer: () => void mover(s, 1) }] : []),
                  ...(s.ehRt ? [] : [s.ativo ? { texto: "Desativar", fazer: () => void ativar(s, false) } : { texto: "Reativar", fazer: () => void ativar(s, true) }]),
                  ...(s.projetos === 0 && !s.ehRt ? [{ texto: "Excluir", perigo: true, fazer: () => void excluir(s) }] : []),
                ]} />
              </li>
            ))}
          </ol>
        )}
        <p className="form-hint planos-nota">
          Recorrente ou não é só o padrão: o químico pode mudar em cada serviço que vende. As etapas padrão aparecem quando ele cria um serviço do tipo e o escritório dele não tem modelo próprio; ele pode mudar tudo antes de salvar.
          Ponha só etapas que valem em qualquer cidade e órgão. Desativar tira o tipo do "Novo serviço" sem mexer nos serviços já vendidos; só dá para excluir tipo que nunca foi vendido. A Responsabilidade técnica é fixa.
        </p>
      </article>

      <article className="panel">
        <PanelHeader title="Criados pelos escritórios" subtitle="Serviços que os químicos acrescentaram por conta própria e que não estão no catálogo. Bom sinal do que falta nele." />
        {sugestoes.length === 0 ? <p className="table-empty">Nenhum serviço fora do catálogo.</p> : (
          <ul className="ficha-lista servicos-sugestoes">
            {sugestoes.map((g) => <li key={g.nome}><span><b>{g.nome}</b><small>em {g.escritorios} {g.escritorios === 1 ? "escritório" : "escritórios"}</small></span></li>)}
          </ul>
        )}
      </article>

      {editando && (
        <ServicoModal
          servico={editando === "novo" ? null : editando}
          outros={servicos.filter((s) => editando === "novo" || s.id !== editando.id).map((s) => s.nome)}
          ordemNova={ordemDoNovo(servicos)}
          onClose={() => setEditando(null)}
          onSalvo={async (nome) => { setEditando(null); showToast(`${nome} salvo no catálogo.`); await carregar(); }}
        />
      )}
    </div>
  );
}

function ServicoModal({ servico, outros, ordemNova, onClose, onSalvo }: {
  servico: ServicoGestao | null; outros: string[]; ordemNova: number; onClose: () => void; onSalvo: (nome: string) => Promise<void>;
}) {
  const [nome, setNome] = useState(servico?.nome ?? "");
  const [descricao, setDescricao] = useState(servico?.descricao ?? "");
  const [recorrente, setRecorrente] = useState(servico?.recorrente ?? false);
  const ehRt = Boolean(servico?.ehRt);
  const [etapas, setEtapas] = useState(servico?.etapas.join("\n") ?? "");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    const v = validarServico({ nome, descricao, etapas }, outros);
    if (!v.ok) { setErro(v.erro); return; }
    if (!supabase) return;
    setSalvando(true);
    setErro("");
    try {
      const dados = ehRt ? { description: v.valor.descricao } : { name: v.valor.nome, description: v.valor.descricao, recurring: recorrente };
      const r = servico
        ? await supabase.from("service_types").update(dados).eq("id", servico.id).select("id").single()
        : await supabase.from("service_types").insert({ ...dados, tenant_id: null, sort_order: ordemNova }).select("id").single();
      if (r.error) { setErro(erroDoBanco(r.error, "Não consegui salvar o serviço.")); return; }
      const id = r.data.id as string;
      const tinha = Boolean(servico?.etapas.length);
      const m = v.valor.etapas.length
        ? tinha
          ? await supabase.from("service_stage_templates").update({ stages: v.valor.etapas }).eq("service_type_id", id).is("tenant_id", null)
          : await supabase.from("service_stage_templates").insert({ tenant_id: null, service_type_id: id, stages: v.valor.etapas })
        : tinha ? await supabase.from("service_stage_templates").delete().eq("service_type_id", id).is("tenant_id", null) : { error: null };
      if (m.error) { setErro("O serviço foi salvo, mas não consegui salvar as etapas padrão. Tente de novo."); return; }
      await onSalvo(v.valor.nome);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal title={servico ? "Editar serviço" : "Novo serviço"} subtitle="Vale para todos os escritórios: aparece no &quot;Novo serviço&quot; de cada químico." onClose={onClose}>
      <form className="servico-form" onSubmit={salvar}>
        <div className="form-grid">
          <Field label="Nome do serviço"><input autoFocus={!ehRt} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Laudo de potabilidade" maxLength={80} required disabled={ehRt} /></Field>
          <Field label="Descrição (opcional)"><input value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Uma frase: o que é o serviço" maxLength={300} /></Field>
          <label className="caixa-marcar">
            <input type="checkbox" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} disabled={ehRt} />
            <span><b>Recorrente</b>{ehRt ? "A RT é sempre recorrente." : "Marcado: o serviço cobra todo mês e fica ativo até ser encerrado. O químico pode mudar em cada serviço."}</span>
          </label>
          <Field label="Etapas padrão, uma por linha (opcional)">
            <textarea rows={7} value={etapas} onChange={(e) => setEtapas(e.target.value)} placeholder={"Ex.:\nColetar a amostra\nEnviar ao laboratório\nEmitir o laudo"} />
          </Field>
          <p className="form-hint">Em branco, o químico escreve as etapas dele. Se o escritório já tem modelo próprio para o serviço, vale o do escritório.</p>
        </div>
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer>
          <button type="button" className="button ghost" onClick={onClose}>Cancelar</button>
          <button className="button primary" disabled={salvando}>{salvando ? "Salvando..." : servico ? "Salvar alterações" : "Cadastrar serviço"}</button>
        </footer>
      </form>
    </Modal>
  );
}
