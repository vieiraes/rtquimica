// Clientes: o centro do portal do químico. Cada cliente reúne as RTs (renda fixa), os projetos avulsos (renda
// variável), o histórico (diário), os documentos e uma IA que conhece aquele cliente. A ficha abre em /clientes?id=.
import { ArrowLeft, Building2, FolderKanban, MessageSquareText, Plus, Search, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { abrirFicha, termoDaUrl, useIdDaUrl } from "../lib/rotas";
import { consultarCnpj, cnpjValido, formatarCnpj } from "../lib/cnpj";
import { etapaAtual, etapaTravada, formatarDocumento, nomeCliente, progresso, rtEmVigor, ROTULO_SITUACAO, situacao } from "../lib/portal";
import type { Portal } from "../lib/portal-dados";
import { erroCelular, formatarCelular, normalizarCelular } from "../../supabase/functions/_shared/celular";
import { Empty, Field, MenuAcoes, Modal } from "./primitives";
import { LinkWhatsapp } from "./whatsapp";
import { ConversaIa } from "./conversa-ia";
import { DocumentosCliente } from "./documentos-cliente";
import type { Cliente, ClientePayload, Projeto, RT, TechnicalAction } from "../types";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBr = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");

export interface AcoesCliente {
  onNovaRt: (cliente: Cliente) => void;
  onNovoProjeto: (clienteId: string) => void;
  onRegistrar: (clienteId: string, projetoId?: string | null) => void;
}

type Filtro = "ativos" | "rt" | "projetos" | "desativados";

export function Clientes({ portal, rts, actions, tenantId, userId, acoes, showToast }: {
  portal: Portal;
  rts: RT[];
  actions: TechnicalAction[];
  tenantId: string | null | undefined;
  userId: string | null | undefined;
  acoes: AcoesCliente;
  showToast: (m: string) => void;
}) {
  const id = useIdDaUrl();
  const [editando, setEditando] = useState<Cliente | "novo" | null>(null);
  const aberto = id ? portal.clientes.find((c) => c.id === id) : undefined;

  const salvar = async (dados: ClientePayload) => {
    const atual = editando && editando !== "novo" ? editando : null;
    const c = await portal.salvarCliente(dados, atual?.id);
    setEditando(null);
    showToast(atual ? "Cliente atualizado." : "Cliente cadastrado.");
    if (!atual) abrirFicha("clientes", c.id);
  };

  return (
    <>
      {id && aberto ? (
        <FichaCliente cliente={aberto} portal={portal} rts={rts} actions={actions} tenantId={tenantId} userId={userId} acoes={acoes} onEditar={() => setEditando(aberto)} showToast={showToast} />
      ) : id && !portal.carregando ? (
        <article className="panel"><Empty title="Cliente não encontrado" text="Ele pode ter sido excluído. Volte para a lista de clientes." /><p className="pq-centro"><button className="button secondary" onClick={() => abrirFicha("clientes", null)}><ArrowLeft size={16} /> Voltar para Clientes</button></p></article>
      ) : (
        <ListaClientes portal={portal} rts={rts} onNovo={() => setEditando("novo")} onEditar={setEditando} acoes={acoes} showToast={showToast} />
      )}
      {editando && <ClienteModal cliente={editando === "novo" ? null : editando} onClose={() => setEditando(null)} onSave={salvar} />}
    </>
  );
}

function ListaClientes({ portal, rts, onNovo, onEditar, acoes, showToast }: { portal: Portal; rts: RT[]; onNovo: () => void; onEditar: (c: Cliente) => void; acoes: AcoesCliente; showToast: (m: string) => void }) {
  const [busca, setBusca] = useState(termoDaUrl);
  const [filtro, setFiltro] = useState<Filtro>("ativos");
  const rtsDe = (id: string) => rts.filter((rt) => rt.clienteId === id && rtEmVigor(rt));
  const projetosDe = (id: string) => portal.projetos.filter((p) => p.clienteId === id && p.status === "active");
  const termo = busca.trim().toLowerCase();
  const digitos = termo.replace(/[^0-9a-z]/g, "");
  const lista = portal.clientes
    .filter((c) => filtro === "desativados" ? !c.ativo : c.ativo)
    .filter((c) => filtro !== "rt" || rtsDe(c.id).length > 0)
    .filter((c) => filtro !== "projetos" || projetosDe(c.id).length > 0)
    .filter((c) => !termo || [c.nome, c.nomeFantasia, c.cidade, c.atividade, c.contatoNome].some((t) => t?.toLowerCase().includes(termo)) || (digitos.length >= 3 && (c.documento ?? "").toLowerCase().includes(digitos)))
    .sort((a, b) => nomeCliente(a).localeCompare(nomeCliente(b), "pt-BR"));

  const excluir = async (c: Cliente) => {
    if (rts.some((rt) => rt.clienteId === c.id)) { showToast("Este cliente tem RT. Encerre a RT e desative o cliente em vez de excluir."); return; }
    if (!window.confirm(`Excluir ${nomeCliente(c)}? Os projetos, o histórico e os documentos dele também são apagados, sem volta.`)) return;
    try { await portal.excluirCliente(c.id); showToast("Cliente excluído."); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui excluir."); }
  };
  const ativar = async (c: Cliente, ativo: boolean) => {
    try { await portal.ativarCliente(c.id, ativo); showToast(ativo ? "Cliente reativado." : "Cliente desativado: ele sai das listas, e os dados ficam guardados."); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar."); }
  };

  return (
    <article className="panel table-panel">
      <div className="toolbar">
        <div className="search-field"><Search size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, CNPJ, cidade..." aria-label="Buscar cliente" /></div>
        <div className="filter-tabs">
          {([["ativos", "Ativos"], ["rt", "Com RT"], ["projetos", "Com projeto"], ["desativados", "Desativados"]] as Array<[Filtro, string]>).map(([f, rotulo]) => <button key={f} className={filtro === f ? "active" : ""} onClick={() => setFiltro(f)}>{rotulo}</button>)}
        </div>
        <button className="button primary" onClick={onNovo}><Plus size={17} /> Novo cliente</button>
      </div>
      <div className="pq-tabela pq-tabela-clientes" role="table" aria-label="Clientes">
        <div className="pq-cabeca" role="row"><span role="columnheader">Cliente</span><span role="columnheader">RT</span><span role="columnheader">Projetos</span><span role="columnheader">Cidade</span><span /></div>
        {lista.map((c) => {
          const emVigor = rtsDe(c.id);
          const ativos = projetosDe(c.id);
          const travados = ativos.filter((p) => etapaTravada(p)).length;
          return (
            <div className="pq-linha" role="row" key={c.id}>
              <button type="button" className="pq-nome" onClick={() => abrirFicha("clientes", c.id)}>
                <span className="company-logo">{nomeCliente(c).slice(0, 2).toUpperCase()}</span>
                <span><b>{nomeCliente(c)}</b><small>{c.nomeFantasia && c.nomeFantasia !== c.nome ? c.nome : c.atividade ?? ""}{c.documento ? ` · ${formatarDocumento(c.documento)}` : ""}</small></span>
              </button>
              <span role="cell" data-rotulo="RT">{emVigor.length ? <span className="status ativa">{emVigor.length === 1 ? "RT em vigor" : `${emVigor.length} RTs`}</span> : <small className="pq-fraco">Sem RT</small>}</span>
              <span role="cell" data-rotulo="Projetos">{ativos.length ? <>{ativos.length} {ativos.length === 1 ? "em andamento" : "em andamento"}{travados > 0 && <span className="status atrasado pq-mini">{travados} {travados === 1 ? "travado" : "travados"}</span>}</> : <small className="pq-fraco">Nenhum</small>}</span>
              <span role="cell" data-rotulo="Cidade">{c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : "—"}</span>
              <MenuAcoes rotulo={nomeCliente(c)} acoes={[
                { texto: "Abrir ficha", fazer: () => abrirFicha("clientes", c.id) },
                { texto: "Editar cliente", fazer: () => onEditar(c) },
                { texto: "Novo projeto", fazer: () => acoes.onNovoProjeto(c.id) },
                { texto: "Nova RT", fazer: () => acoes.onNovaRt(c) },
                { texto: "Registrar no histórico", fazer: () => acoes.onRegistrar(c.id) },
                c.ativo ? { texto: "Desativar cliente", fazer: () => void ativar(c, false) } : { texto: "Reativar cliente", fazer: () => void ativar(c, true) },
                { texto: "Excluir cliente", perigo: true, fazer: () => void excluir(c) },
              ]} />
            </div>
          );
        })}
      </div>
      {lista.length === 0 && <Empty title={portal.carregando ? "Carregando clientes..." : "Nenhum cliente encontrado"} text={portal.clientes.length ? "Ajuste a busca ou o filtro." : "Cadastre o primeiro em \"Novo cliente\". Quem já tem RT entra aqui sozinho."} />}
    </article>
  );
}

type Aba = "resumo" | "rt" | "projetos" | "historico" | "documentos" | "ia";

function FichaCliente({ cliente, portal, rts, actions, tenantId, userId, acoes, onEditar, showToast }: {
  cliente: Cliente; portal: Portal; rts: RT[]; actions: TechnicalAction[]; tenantId: string | null | undefined; userId: string | null | undefined;
  acoes: AcoesCliente; onEditar: () => void; showToast: (m: string) => void;
}) {
  const [aba, setAba] = useState<Aba>("resumo");
  const rtsDoCliente = rts.filter((rt) => rt.clienteId === cliente.id);
  const projetos = portal.projetos.filter((p) => p.clienteId === cliente.id);
  const ativos = projetos.filter((p) => p.status === "active");
  const historico = actions.filter((a) => a.clienteId === cliente.id).sort((a, b) => (b.dataIso ?? "").localeCompare(a.dataIso ?? ""));
  const servico = (id: string) => portal.servicos.find((s) => s.id === id)?.nome ?? "Serviço";
  const honorario = rtsDoCliente.filter((rt) => rt.status === "Ativa").reduce((s, rt) => s + (rt.honorarioMensal ?? 0), 0);
  const nome = nomeCliente(cliente);
  const abas: Array<[Aba, string, number | null]> = [["resumo", "Resumo", null], ["rt", "RT", rtsDoCliente.length], ["projetos", "Projetos", projetos.length], ["historico", "Histórico", historico.length], ["documentos", "Documentos", null], ["ia", "IA do cliente", null]];

  return (
    <div className="pq-ficha">
      <button type="button" className="pq-voltar" onClick={() => abrirFicha("clientes", null)}><ArrowLeft size={16} /> Clientes</button>
      <article className="panel pq-ficha-topo">
        <div className="pq-ficha-titulo">
          <span className="company-logo grande">{nome.slice(0, 2).toUpperCase()}</span>
          <div>
            <h2>{nome}{!cliente.ativo && <span className="status neutro pq-mini">Desativado</span>}</h2>
            <p>{[cliente.nomeFantasia && cliente.nomeFantasia !== cliente.nome ? cliente.nome : null, cliente.documento ? `${cliente.tipoDocumento === "cpf" ? "CPF" : "CNPJ"} ${formatarDocumento(cliente.documento)}` : null, cliente.atividade, cliente.cidade ? `${cliente.cidade}${cliente.uf ? `/${cliente.uf}` : ""}` : null].filter(Boolean).join(" · ")}</p>
            {(cliente.contatoNome || cliente.contatoCelular || cliente.contatoEmail) && (
              <p className="pq-contato">Contato: {cliente.contatoNome ?? ""}{cliente.contatoCelular && <> · {formatarCelular(cliente.contatoCelular)} <LinkWhatsapp celular={cliente.contatoCelular} nome={cliente.contatoNome ?? nome} /></>}{cliente.contatoEmail && <> · <a href={`mailto:${cliente.contatoEmail}`}>{cliente.contatoEmail}</a></>}</p>
            )}
          </div>
        </div>
        <div className="pq-ficha-acoes">
          <button className="button primary" onClick={() => acoes.onNovoProjeto(cliente.id)}><Plus size={16} /> Novo projeto</button>
          <button className="button secondary" onClick={() => acoes.onRegistrar(cliente.id)}><MessageSquareText size={16} /> Registrar no histórico</button>
          <MenuAcoes rotulo={nome} acoes={[
            { texto: "Editar cliente", fazer: onEditar },
            { texto: "Nova RT", fazer: () => acoes.onNovaRt(cliente) },
            cliente.ativo ? { texto: "Desativar cliente", fazer: () => void portal.ativarCliente(cliente.id, false).then(() => showToast("Cliente desativado.")) } : { texto: "Reativar cliente", fazer: () => void portal.ativarCliente(cliente.id, true).then(() => showToast("Cliente reativado.")) },
          ]} />
        </div>
      </article>

      <div className="rt-visoes pq-abas" role="tablist" aria-label="Partes da ficha do cliente">
        {abas.map(([a, rotulo, n]) => <button key={a} role="tab" aria-selected={aba === a} className={aba === a ? "active" : ""} onClick={() => setAba(a)}>{rotulo}{n ? <small className="pq-contagem">{n}</small> : null}</button>)}
      </div>

      {aba === "resumo" && (
        <section className="pq-resumo">
          <div className="renda-grid">
            <article className="panel renda-card fixa"><span>Renda fixa deste cliente</span><strong>{reais(honorario)}<small> /mês</small></strong><small>{rtsDoCliente.filter(rtEmVigor).length ? `${rtsDoCliente.filter(rtEmVigor).length} RT em vigor` : "Sem RT em vigor"}</small></article>
            <article className="panel renda-card variavel"><span>Projetos em andamento</span><strong>{reais(ativos.reduce((s, p) => s + (p.valor ?? 0), 0))}</strong><small>{ativos.length} {ativos.length === 1 ? "projeto" : "projetos"}{ativos.filter((p) => etapaTravada(p)).length ? ` · ${ativos.filter((p) => etapaTravada(p)).length} travado` : ""}</small></article>
          </div>
          <article className="panel">
            <header className="panel-header"><div><h2>Onde está cada projeto</h2><p>Etapa atual e o que travou</p></div></header>
            {ativos.length === 0 ? <p className="dash-vazio pq-pad">Nenhum projeto em andamento. <button type="button" className="link-botao" onClick={() => acoes.onNovoProjeto(cliente.id)}>Criar um projeto</button></p> : <ListaProjetosCurta projetos={ativos} servico={servico} />}
          </article>
          <article className="panel">
            <header className="panel-header"><div><h2>Últimos registros</h2><p>Do histórico deste cliente</p></div></header>
            {historico.length === 0 ? <p className="dash-vazio pq-pad">Nada registrado ainda.</p> : <Historico itens={historico.slice(0, 3)} projetos={projetos} />}
          </article>
          {cliente.observacoes && <article className="panel pq-pad"><b>Observações</b><p className="pq-obs">{cliente.observacoes}</p></article>}
        </section>
      )}

      {aba === "rt" && (
        <article className="panel">
          <header className="panel-header pq-header-acao"><div><h2>Responsabilidade técnica</h2><p>A renda fixa: honorário mensal de cada RT</p></div><button className="button secondary" onClick={() => acoes.onNovaRt(cliente)}><ShieldCheck size={16} /> Nova RT</button></header>
          {rtsDoCliente.length === 0 ? <Empty title="Sem RT" text="Se você é ou vai ser o responsável técnico desta empresa, cadastre em &quot;Nova RT&quot;." /> : (
            <ul className="pq-lista-simples">
              {rtsDoCliente.map((rt) => (
                <li key={rt.id}>
                  <span><b>{rt.documento} {rt.numeroDocumento ?? ""}</b><small>{rt.regional} · de {rt.inicio} a {rt.vigencia}</small></span>
                  <span>{rt.honorarioMensal != null ? <b>{reais(rt.honorarioMensal)}<small>/mês</small></b> : <small className="pq-fraco">Honorário não informado</small>}</span>
                  <span className={`status ${rt.status.toLowerCase()}`}>{rt.status}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="pq-nota pq-pad">Para editar, comunicar ao CRQ ou encerrar, use o menu ⋮ da RT na tela <b>RT</b>.</p>
        </article>
      )}

      {aba === "projetos" && (
        <article className="panel">
          <header className="panel-header pq-header-acao"><div><h2>Projetos</h2><p>Serviços avulsos: a renda variável</p></div><button className="button secondary" onClick={() => acoes.onNovoProjeto(cliente.id)}><FolderKanban size={16} /> Novo projeto</button></header>
          {projetos.length === 0 ? <Empty title="Nenhum projeto" text="Licença sanitária, AFE, parecer, FDS... cada serviço vira um projeto com etapas." /> : <ListaProjetosCurta projetos={projetos} servico={servico} />}
        </article>
      )}

      {aba === "historico" && (
        <article className="panel">
          <header className="panel-header pq-header-acao"><div><h2>Histórico</h2><p>Tudo o que foi registrado no diário para este cliente</p></div><button className="button secondary" onClick={() => acoes.onRegistrar(cliente.id)}><MessageSquareText size={16} /> Registrar</button></header>
          {historico.length === 0 ? <Empty title="Nada registrado" text="Visitas, orientações, protocolos e conversas aparecem aqui." /> : <Historico itens={historico} projetos={projetos} />}
        </article>
      )}

      {aba === "documentos" && (
        <article className="panel pq-pad">
          <DocumentosCliente tenantId={tenantId} userId={userId} clienteId={cliente.id} nomeProjeto={(id) => projetos.find((p) => p.id === id)?.titulo ?? null} showToast={showToast} />
        </article>
      )}

      {aba === "ia" && <article className="panel pq-pad"><ConversaIa clienteId={cliente.id} nome={nome} showToast={showToast} /></article>}
    </div>
  );
}

export function ListaProjetosCurta({ projetos, servico }: { projetos: Projeto[]; servico: (id: string) => string }) {
  return (
    <ul className="pq-projetos-curtos">
      {projetos.map((p) => {
        const s = situacao(p);
        const atual = etapaAtual(p);
        const travada = etapaTravada(p);
        const pct = progresso(p.etapas);
        return (
          <li key={p.id}>
            <button type="button" onClick={() => abrirFicha("projetos", p.id)}>
              <span className="pq-pc-titulo"><b>{p.titulo}</b><small>{servico(p.servicoId)}{p.prazo ? ` · prazo ${dataBr(p.prazo)}` : ""}</small></span>
              <span className="pq-pc-etapa">{travada ? <><b className="pq-travada">Travado em: {travada.nome}</b><small>{travada.motivoTrava}</small></> : atual ? <><b>{atual.nome}</b><small>Etapa {p.etapas.filter((e) => e.status === "done").length + 1} de {p.etapas.length}</small></> : <small>{p.etapas.length ? "Todas as etapas concluídas" : "Sem etapas"}</small>}</span>
              <span className="pq-pc-pct"><span className="progress"><i style={{ width: `${pct}%` }} /></span><b>{pct}%</b></span>
              <span className={`status pq-sit-${s}`}>{ROTULO_SITUACAO[s]}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Historico({ itens, projetos }: { itens: TechnicalAction[]; projetos: Projeto[] }) {
  return (
    <ul className="pq-historico">
      {itens.map((a) => {
        const projeto = a.projetoId ? projetos.find((p) => p.id === a.projetoId) : null;
        return (
          <li key={a.id}>
            <span className="pq-h-data">{a.dataIso ? new Date(a.dataIso).toLocaleDateString("pt-BR") : a.date}</span>
            <span><b>{a.category}</b>{projeto ? <small className="pq-tag">{projeto.titulo}</small> : a.rtId ? <small className="pq-tag rt">RT</small> : null}<p>{a.description}</p>{a.evidence > 0 && <small>{a.evidence} {a.evidence === 1 ? "anexo" : "anexos"} (abra no Diário técnico)</small>}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Cadastro e edição do cliente. Com CNPJ completo e válido, busca a empresa na Receita e preenche o que achar. */
function ClienteModal({ cliente, onClose, onSave }: { cliente: Cliente | null; onClose: () => void; onSave: (dados: ClientePayload) => Promise<void> }) {
  const [tipo, setTipo] = useState<Cliente["tipoDocumento"]>(cliente?.tipoDocumento ?? "cnpj");
  const [documento, setDocumento] = useState(cliente?.documento ? (cliente.tipoDocumento === "cnpj" ? formatarCnpj(cliente.documento) : formatarDocumento(cliente.documento)) : "");
  const [nome, setNome] = useState(cliente?.nome ?? "");
  const [fantasia, setFantasia] = useState(cliente?.nomeFantasia ?? "");
  const [atividade, setAtividade] = useState(cliente?.atividade ?? "");
  const [cnae, setCnae] = useState(cliente?.cnae ?? "");
  const [cidade, setCidade] = useState(cliente?.cidade ?? "");
  const [uf, setUf] = useState(cliente?.uf ?? "");
  const [contatoNome, setContatoNome] = useState(cliente?.contatoNome ?? "");
  const [celular, setCelular] = useState(cliente?.contatoCelular ? formatarCelular(cliente.contatoCelular) : "");
  const [email, setEmail] = useState(cliente?.contatoEmail ?? "");
  const [obs, setObs] = useState(cliente?.observacoes ?? "");
  const [busca, setBusca] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const mudarDocumento = async (valor: string) => {
    if (tipo !== "cnpj") { setDocumento(valor); return; }
    const f = formatarCnpj(valor);
    setDocumento(f);
    if (f.replace(/[^0-9A-Za-z]/g, "").length !== 14) { setBusca(""); return; }
    if (!cnpjValido(f)) { setBusca("Esse CNPJ não é válido. Confira os números."); return; }
    setBusca("Buscando a empresa na Receita...");
    try {
      const d = await consultarCnpj(f);
      if (!d) { setBusca("Não achei esse CNPJ na Receita. Preencha à mão."); return; }
      setBusca(`Achei: ${d.razaoSocial}`);
      setNome((n) => n || d.razaoSocial);
      setFantasia((n) => n || d.nomeFantasia || "");
      setAtividade((n) => n || d.cnaeDescricao || "");
      setCnae((n) => n || (d.cnae ? String(d.cnae) : ""));
      setCidade((n) => n || d.municipio || "");
      setUf((n) => n || d.uf || "");
    } catch {
      setBusca("A consulta de CNPJ não respondeu agora. Preencha à mão.");
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErro("");
    const bruto = documento.replace(/[^0-9A-Za-z]/g, "");
    if (tipo === "cnpj" && !cnpjValido(documento)) { setErro("CNPJ inválido: confira os números (e as letras, no CNPJ novo)."); return; }
    if (tipo === "cpf" && bruto.length !== 11) { setErro("CPF incompleto: são 11 números."); return; }
    if (!nome.trim()) { setErro("Escreva o nome ou a razão social."); return; }
    const errCel = celular.trim() ? erroCelular(celular) : null;
    if (errCel) { setErro(errCel); return; }
    const cel = celular.trim() ? normalizarCelular(celular) : null;
    setSalvando(true);
    try {
      await onSave({
        tipoDocumento: tipo, documento: tipo === "none" ? null : bruto, nome, nomeFantasia: fantasia || null, cnae: cnae || null, atividade: atividade || null,
        cidade: cidade || null, uf: uf || null, contatoNome: contatoNome || null, contatoCelular: cel && cel.ok ? cel.valor : null, contatoEmail: email || null, observacoes: obs || null,
      });
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não consegui salvar.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal title={cliente ? "Editar cliente" : "Novo cliente"} subtitle={cliente ? "Os dados aparecem na ficha e servem de contexto para a IA." : "Empresa ou pessoa que você atende. Com CNPJ, o resto é preenchido sozinho."} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          <Field label="Tipo de documento">
            <select value={tipo} onChange={(e) => { setTipo(e.target.value as Cliente["tipoDocumento"]); setDocumento(""); setBusca(""); }}>
              <option value="cnpj">CNPJ (empresa)</option><option value="cpf">CPF (pessoa)</option><option value="none">Sem documento</option>
            </select>
          </Field>
          {tipo !== "none" && <Field label={tipo === "cnpj" ? "CNPJ" : "CPF"}><input autoFocus={!cliente} autoCapitalize="characters" value={documento} onChange={(e) => void mudarDocumento(e.target.value)} placeholder={tipo === "cnpj" ? "00.000.000/0001-00" : "000.000.000-00"} required /></Field>}
        </div>
        {busca && <p className="cnpj-consulta achou" aria-live="polite">{busca}</p>}
        <div className="form-grid">
          <Field label={tipo === "cpf" ? "Nome" : "Razão social"}><input value={nome} onChange={(e) => setNome(e.target.value)} required /></Field>
          <Field label="Nome fantasia (como você chama)"><input value={fantasia} onChange={(e) => setFantasia(e.target.value)} placeholder="Ex.: Transportadora Rota Sul" /></Field>
          <Field label="Atividade"><input value={atividade} onChange={(e) => setAtividade(e.target.value)} placeholder="Ex.: Transporte rodoviário de carga" /></Field>
          <Field label="Cidade"><input value={cidade} onChange={(e) => setCidade(e.target.value)} /></Field>
          <Field label="UF"><input value={uf} maxLength={2} onChange={(e) => setUf(e.target.value.toUpperCase())} placeholder="SP" /></Field>
          <Field label="Nome do contato"><input value={contatoNome} onChange={(e) => setContatoNome(e.target.value)} /></Field>
          <Field label="Celular do contato (WhatsApp)"><input inputMode="tel" value={celular} onChange={(e) => setCelular(e.target.value)} placeholder="(11) 90000-0000" /></Field>
          <Field label="E-mail do contato"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        </div>
        <Field label="Observações"><textarea rows={3} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="O que você precisa lembrar sobre este cliente. A IA também lê." /></Field>
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}><Building2 size={16} /> {salvando ? "Salvando..." : cliente ? "Salvar alterações" : "Cadastrar cliente"}</button></footer>
      </form>
    </Modal>
  );
}
