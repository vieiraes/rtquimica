// Clientes: o centro do portal do químico. Cada cliente reúne os serviços que o químico vendeu a ele (a RT é um deles),
// o histórico (diário), os documentos e uma IA que conhece aquele cliente. A ficha abre em /clientes?id=.
// Empresa em prospecção (ainda não contratou) fica na mesma tela, no filtro Prospecção, com a necessidade dela e os
// serviços que o segmento costuma contratar; vira cliente quando uma proposta é aceita (ou pelo menu ⋮).
import { ArrowLeft, Building2, FileText, MessageSquareText, Plus, Search, Target } from "lucide-react";
import "../styles/clientes.css";
import { useState, type FormEvent } from "react";
import { abrirFicha, termoDaUrl, useIdDaUrl } from "../lib/rotas";
import { consultarCnpj, cnpjValido, formatarCnpj } from "../lib/cnpj";
import { etapaTravada, formatarDocumento, idsDeRt, nomeCliente, resumoServicos, rtEmVigor, semRt } from "../lib/portal";
import { CLASSE_STATUS_CLIENTE, ROTULO_STATUS_CLIENTE, statusCliente, type StatusCliente } from "../lib/status-cliente";
import type { QuimicoDaProposta } from "../lib/proposta";
import type { Portal } from "../lib/portal-dados";
import { erroCelular, formatarCelular, normalizarCelular } from "../../supabase/functions/_shared/celular";
import { Empty, Field, MenuAcoes, Modal } from "./primitives";
import { LinkWhatsapp } from "./whatsapp";
import { EmailCopiavel } from "./copiar";
import { ConversaIa } from "./conversa-ia";
import { DocumentosCliente } from "./documentos-cliente";
import { ServicosDoCliente, baixarProposta, type OpcoesNovoServico } from "./servicos";
import { AcoesDaPagina, AlternanciaVisao } from "./erp";
import { confirmar } from "./confirmar";
import { Funil } from "./funil";
import { SEGMENTOS, servicosSugeridos } from "../lib/segmentos";
import type { Cliente, ClientePayload, Page, Projeto, RT, TechnicalAction } from "../types";
import { CampoLogo, LogoCliente, LogoDaFicha } from "./logo-cliente";
import { enviarLogo, removerLogo } from "../lib/logo-cliente";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export interface AcoesCliente {
  /** `null`: sem cliente escolhido (o modal pergunta) */
  onNovoServico: (clienteId: string | null, opcoes?: OpcoesNovoServico) => void;
  onRegistrar: (clienteId: string, projetoId?: string | null, rtId?: string | number | null) => void;
  /** Proposta de RT aceita (arrastada para Ganho): abre o formulário da RT, que ocupa o serviço da proposta */
  onAceitarRt: (proposta: Projeto) => void;
  /** Quem assina a proposta comercial (PDF) */
  quimico: QuimicoDaProposta;
}

export function Clientes({ portal, rts, actions, tenantId, userId, acoes, onNavigate, showToast }: {
  portal: Portal;
  rts: RT[];
  actions: TechnicalAction[];
  tenantId: string | null | undefined;
  userId: string | null | undefined;
  acoes: AcoesCliente;
  onNavigate: (p: Page) => void;
  showToast: (m: string) => void;
}) {
  const id = useIdDaUrl();
  const [editando, setEditando] = useState<Cliente | "novo" | "nova-prospeccao" | null>(null);
  const aberto = id ? portal.clientes.find((c) => c.id === id) : undefined;

  const salvar = async (dados: ClientePayload, logo: File | "remover" | null) => {
    const atual = editando && typeof editando !== "string" ? editando : null;
    const c = await portal.salvarCliente(dados, atual?.id);
    // O logo vai depois do cadastro (precisa do id do cliente); se falhar, o cadastro já está salvo
    if (logo && tenantId) {
      try {
        if (logo === "remover") await removerLogo(tenantId, c.id);
        else await enviarLogo(tenantId, c.id, logo);
        await portal.recarregar();
      } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui salvar a imagem."); }
    }
    setEditando(null);
    showToast(atual ? (dados.prospeccao ? "Empresa atualizada." : "Cliente atualizado.") : dados.prospeccao ? "Empresa cadastrada em prospecção." : "Cliente cadastrado.");
    if (!atual) abrirFicha("clientes", c.id);
  };

  return (
    <>
      {id && aberto ? (
        <FichaCliente cliente={aberto} portal={portal} rts={rts} actions={actions} tenantId={tenantId} userId={userId} acoes={acoes} onNavigate={onNavigate} onEditar={() => setEditando(aberto)} showToast={showToast} />
      ) : id && !portal.carregando ? (
        <article className="panel"><Empty title="Cliente não encontrado" text="Ele pode ter sido excluído. Volte para a lista de clientes." /><p className="pq-centro"><button className="button secondary" onClick={() => abrirFicha("clientes", null)}><ArrowLeft size={16} /> Voltar para Clientes</button></p></article>
      ) : (
        <ListaClientes portal={portal} rts={rts} onNovo={(prospeccao) => setEditando(prospeccao ? "nova-prospeccao" : "novo")} onEditar={setEditando} acoes={acoes} showToast={showToast} />
      )}
      {editando && <ClienteModal cliente={typeof editando === "string" ? null : editando} prospeccaoInicial={editando === "nova-prospeccao"} onClose={() => setEditando(null)} onSave={salvar} />}
    </>
  );
}

/** Tudo que a lista mostra de um cliente, calculado de uma vez (a RT em vigor conta como um serviço ativo, como os outros) */
interface LinhaCliente {
  c: Cliente;
  status: StatusCliente;
  ativos: number;
  travados: number;
  propostas: number;
  recusadas: number;
  /** Recorrente por mês, em centavos: honorário das RTs ativas + serviços recorrentes ativos */
  mensal: number;
}

function linhaDoCliente(c: Cliente, projetos: Projeto[], rts: RT[]): LinhaCliente {
  const ativos = projetos.filter((p) => p.status === "active");
  const rtsVigor = rts.filter((rt) => rtEmVigor(rt));
  const mensal = rts.filter((rt) => rt.status === "Ativa").reduce((s, rt) => s + (rt.honorarioMensal ?? 0), 0)
    + ativos.filter((p) => p.recorrente).reduce((s, p) => s + (p.valor ?? 0), 0);
  // A RT em vigor entra como um serviço ativo (o serviço dela já vem pela RT, não pela lista de serviços)
  const servicos: Array<Pick<Projeto, "status">> = [...projetos, ...rtsVigor.map(() => ({ status: "active" as const }))];
  return {
    c,
    status: statusCliente(c, servicos),
    ativos: ativos.length + rtsVigor.length,
    travados: ativos.filter((p) => etapaTravada(p)).length,
    propostas: projetos.filter((p) => p.status === "proposal").length,
    recusadas: projetos.filter((p) => p.status === "declined").length,
    mensal,
  };
}

type Visao = "lista" | "funil";
const CHAVE_VISAO = "rtq-clientes-visao";
const lerVisao = () => { try { return sessionStorage.getItem(CHAVE_VISAO); } catch { return null; } };
type Filtro = "todos" | "ativos" | "prospeccao" | "sem-servico" | "desativados";
const FILTROS: Array<[Filtro, string]> = [["todos", "Todos"], ["ativos", "Ativos"], ["prospeccao", "Prospecção"], ["sem-servico", "Sem serviço ativo"], ["desativados", "Desativados"]];
const passaNoFiltro = (s: StatusCliente, f: Filtro) =>
  f === "todos" ? s !== "desativado" : f === "ativos" ? s === "ativo" : f === "prospeccao" ? s === "prospect" || s === "proposta" : f === "sem-servico" ? s === "sem-servico" : s === "desativado";

function ListaClientes({ portal, rts, onNovo, onEditar, acoes, showToast }: { portal: Portal; rts: RT[]; onNovo: (prospeccao: boolean) => void; onEditar: (c: Cliente) => void; acoes: AcoesCliente; showToast: (m: string) => void }) {
  const [busca, setBusca] = useState(termoDaUrl);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  // A visão escolhida sobrevive a abrir uma ficha e voltar
  const [visao, setVisaoEscolhida] = useState<Visao>(() => (lerVisao() === "funil" ? "funil" : "lista"));
  const setVisao = (v: Visao) => { setVisaoEscolhida(v); try { sessionStorage.setItem(CHAVE_VISAO, v); } catch { /* sem armazenamento: vale só até recarregar */ } };
  const termo = busca.trim().toLowerCase();
  const digitos = termo.replace(/[^0-9a-z]/g, "");
  const outros = semRt(portal.projetos, portal.servicos);
  const todas = portal.clientes.map((c) => linhaDoCliente(c, outros.filter((p) => p.clienteId === c.id), rts.filter((rt) => rt.clienteId === c.id)));
  const casaComBusca = (c: Cliente) => !termo || [c.nome, c.nomeFantasia, c.cidade, c.atividade, c.contatoNome, c.segmento].some((t) => t?.toLowerCase().includes(termo)) || (digitos.length >= 3 && (c.documento ?? "").toLowerCase().includes(digitos));
  const lista = todas
    .filter((l) => passaNoFiltro(l.status, filtro))
    .filter((l) => casaComBusca(l.c))
    .sort((a, b) => nomeCliente(a.c).localeCompare(nomeCliente(b.c), "pt-BR"));

  const excluir = async (c: Cliente) => {
    if (rts.some((rt) => rt.clienteId === c.id)) { showToast("Este cliente tem RT. Encerre a RT e desative o cliente em vez de excluir."); return; }
    if (!(await confirmar({ titulo: `Excluir ${nomeCliente(c)}?`, texto: "Os serviços, o histórico e os documentos dele também são apagados, sem volta.", acao: "Excluir cliente", perigo: true }))) return;
    try { await portal.excluirCliente(c.id); showToast("Cliente excluído."); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui excluir."); }
  };
  const virar = async (c: Cliente) => {
    try { await portal.virarCliente(c.id); showToast(`${nomeCliente(c)} agora é cliente.`); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar."); }
  };
  const ativar = async (c: Cliente, ativo: boolean) => {
    if (!ativo && !(await confirmar({ titulo: `Desativar ${nomeCliente(c)}?`, texto: "Ele sai das listas e do funil; os dados ficam guardados e dá para reativar.", acao: "Desativar", perigo: true }))) return;
    try { await portal.ativarCliente(c.id, ativo); showToast(ativo ? "Cliente reativado." : "Cliente desativado: ele sai das listas, e os dados ficam guardados."); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar."); }
  };
  const baixarPdf = (p: Projeto) => void baixarProposta(portal, p, acoes.quimico, showToast);

  return (
    <article className="panel table-panel">
      <div className="toolbar cl-barra">
        <div className="search-field"><Search size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, CNPJ, cidade..." aria-label="Buscar cliente" /></div>
        {visao === "lista" && (
          <div className="filter-tabs">
            {FILTROS.map(([f, rotulo]) => <button key={f} className={filtro === f ? "active" : ""} onClick={() => setFiltro(f)}>{rotulo} <small>{todas.filter((l) => passaNoFiltro(l.status, f)).length}</small></button>)}
          </div>
        )}
        <AlternanciaVisao rotulo="Forma de ver os clientes" valor={visao} onChange={setVisao} opcoes={[{ id: "lista", rotulo: "Lista" }, { id: "funil", rotulo: "Funil" }]} />
      </div>
      {/* Botões na linha do título (docs/UIUX.md §3.0) */}
      <AcoesDaPagina>
        {visao === "funil"
          ? <><button className="button secondary" onClick={() => onNovo(true)}><Plus size={17} /> Nova empresa</button><button className="button primary" onClick={() => acoes.onNovoServico(null, { proposta: true })}><FileText size={17} /> Nova proposta</button></>
          : filtro === "prospeccao"
            ? <button className="button primary" onClick={() => onNovo(true)}><Plus size={17} /> Nova empresa em prospecção</button>
            : <button className="button primary" onClick={() => onNovo(false)}><Plus size={17} /> Novo cliente</button>}
      </AcoesDaPagina>
      {visao === "funil" ? (
        <Funil portal={portal} clientes={portal.clientes.filter(casaComBusca)} showToast={showToast} onEditarCliente={onEditar} onRegistrar={(id) => acoes.onRegistrar(id)}
          acoes={{ onNovoServico: acoes.onNovoServico, onAceitarRt: acoes.onAceitarRt, quimico: acoes.quimico, baixarProposta: baixarPdf }} />
      ) : (
        <>
          <div className="pq-tabela cl-tabela" role="table" aria-label="Clientes">
            <div className="pq-cabeca" role="row">
              <span role="columnheader">Cliente</span><span role="columnheader">Status</span><span role="columnheader">Serviços</span>
              <span role="columnheader" className="cl-num">Recorrente /mês</span><span role="columnheader" className="cl-contato">Contato</span><span />
            </div>
            {/* Logo na lista: se algum cliente tem, todos ganham o espaço (com as iniciais) e os nomes ficam alinhados */}
            {lista.map(({ c, status, ativos, travados, propostas, recusadas, mensal }, _i, todos) => {
              const marcas = [
                ativos > 0 ? <span key="a">{ativos} {ativos === 1 ? "ativo" : "ativos"}</span> : null,
                travados > 0 ? <span key="t" className="cl-alerta">{travados} {travados === 1 ? "travado" : "travados"}</span> : null,
                propostas > 0 ? <span key="p">{propostas} {propostas === 1 ? "proposta" : "propostas"}</span> : null,
                recusadas > 0 ? <span key="r" className="cl-fraco">{recusadas} {recusadas === 1 ? "recusada" : "recusadas"}</span> : null,
              ].filter(Boolean);
              const onde = [c.documento ? formatarDocumento(c.documento) : null, c.cidade ? `${c.cidade}${c.uf ? `/${c.uf}` : ""}` : null].filter(Boolean).join(" · ");
              return (
                <div className="pq-linha" role="row" key={c.id}>
                  <button type="button" className="pq-nome" onClick={() => abrirFicha("clientes", c.id)} title={c.nome}>
                    <LogoCliente cliente={c} nome={nomeCliente(c)} tamanho="lista" semIniciais={!todos.some((x) => x.c.logo)} />
                    <span><b>{nomeCliente(c)}</b>{onde && <small>{onde}</small>}</span>
                  </button>
                  <span role="cell" className="cl-status"><span className={`status ${CLASSE_STATUS_CLIENTE[status]}`}>{ROTULO_STATUS_CLIENTE[status]}</span></span>
                  <span role="cell" className="cl-servicos">{marcas.length ? <span className="cl-marcas">{marcas}</span> : <span className="cl-fraco">—</span>}</span>
                  <span role="cell" className="cl-num cl-recorrente">{mensal > 0 ? reais(mensal) : <span className="cl-fraco">—</span>}</span>
                  <span role="cell" className={`cl-contato${c.contatoCelular || c.contatoEmail ? "" : " vazio"}`}>
                    {c.contatoCelular || c.contatoEmail
                      ? <>{c.contatoCelular && <LinkWhatsapp celular={c.contatoCelular} nome={c.contatoNome ?? nomeCliente(c)} />}{c.contatoEmail && <EmailCopiavel email={c.contatoEmail} />}</>
                      : <span className="cl-fraco">—</span>}
                  </span>
                  <MenuAcoes rotulo={nomeCliente(c)} acoes={[
                    { texto: "Mais detalhes", fazer: () => abrirFicha("clientes", c.id) },
                    { texto: c.prospeccao ? "Editar empresa" : "Editar cliente", fazer: () => onEditar(c) },
                    { texto: "Novo serviço", fazer: () => acoes.onNovoServico(c.id) },
                    { texto: "Nova proposta", fazer: () => acoes.onNovoServico(c.id, { proposta: true }) },
                    ...(c.prospeccao ? [{ texto: "Virar cliente (já contratou)", fazer: () => void virar(c) }] : []),
                    { texto: "Registrar no histórico", fazer: () => acoes.onRegistrar(c.id) },
                    c.ativo ? { texto: "Desativar cliente", perigo: true, fazer: () => void ativar(c, false) } : { texto: "Reativar cliente", fazer: () => void ativar(c, true) },
                    { texto: "Excluir cliente", perigo: true, fazer: () => void excluir(c) },
                  ]} />
                </div>
              );
            })}
          </div>
          {lista.length === 0 && (filtro === "prospeccao"
            ? <Empty title={portal.carregando ? "Carregando..." : "Nenhuma empresa em prospecção"} text="Anote a empresa que ainda não contratou e o problema dela; depois, faça a proposta." />
            : <Empty title={portal.carregando ? "Carregando clientes..." : "Nenhum cliente aqui"} text={portal.clientes.length ? "Ajuste a busca ou o filtro." : "Cadastre o primeiro em \"Novo cliente\". Quem já tem RT entra aqui sozinho."} />)}
        </>
      )}
    </article>
  );
}

type Aba = "resumo" | "servicos" | "historico" | "documentos" | "ia";

function FichaCliente({ cliente, portal, rts, actions, tenantId, userId, acoes, onNavigate, onEditar, showToast }: {
  cliente: Cliente; portal: Portal; rts: RT[]; actions: TechnicalAction[]; tenantId: string | null | undefined; userId: string | null | undefined;
  acoes: AcoesCliente; onNavigate: (p: Page) => void; onEditar: () => void; showToast: (m: string) => void;
}) {
  const [aba, setAba] = useState<Aba>("resumo");
  const rtsDoCliente = rts.filter((rt) => rt.clienteId === cliente.id);
  const tiposRt = idsDeRt(portal.servicos);
  const todosOsServicos = portal.projetos.filter((p) => p.clienteId === cliente.id);
  const projetos = todosOsServicos.filter((p) => !tiposRt.has(p.servicoId));
  const historico = actions.filter((a) => a.clienteId === cliente.id).sort((a, b) => (b.dataIso ?? "").localeCompare(a.dataIso ?? ""));
  const resumo = resumoServicos(rtsDoCliente, projetos);
  const nServicos = projetos.length + rtsDoCliente.length;
  const nome = nomeCliente(cliente);
  const propostas = todosOsServicos.filter((p) => p.status === "proposal");
  const sugeridos = servicosSugeridos(cliente.segmento, portal.servicos);
  const trocarLogo = async (arquivo: File) => {
    if (!tenantId) { showToast("Disponível só com a conta conectada."); return; }
    try { await enviarLogo(tenantId, cliente.id, arquivo); await portal.recarregar(); showToast("Imagem do cliente atualizada."); }
    catch (e) { showToast(e instanceof Error ? e.message : "Não consegui enviar a imagem."); }
  };
  const tirarLogo = async () => {
    if (!tenantId) return;
    try { await removerLogo(tenantId, cliente.id); await portal.recarregar(); showToast("Imagem removida."); }
    catch (e) { showToast(e instanceof Error ? e.message : "Não consegui remover a imagem."); }
  };
  const virar = () => void portal.virarCliente(cliente.id).then(() => showToast(`${nome} agora é cliente.`), (e) => showToast(e instanceof Error ? e.message : "Não consegui mudar."));
  const abas: Array<[Aba, string, number | null]> = [["resumo", "Resumo", null], ["servicos", "Serviços", nServicos], ["historico", "Histórico", historico.length], ["documentos", "Documentos", null], ["ia", "IA do cliente", null]];

  return (
    <div className="pq-ficha">
      <button type="button" className="pq-voltar" onClick={() => abrirFicha("clientes", null)}><ArrowLeft size={16} /> Clientes</button>
      <article className="panel pq-ficha-topo">
        <div className="pq-ficha-titulo">
          <LogoDaFicha cliente={cliente} nome={nome} onEnviar={trocarLogo} />
          <div>
            <h2>{nome}{cliente.prospeccao && <span className="status st-prospect pq-mini">Em prospecção</span>}{!cliente.ativo && <span className="status st-inativo pq-mini">Desativado</span>}</h2>
            <p>{[cliente.segmento, cliente.nomeFantasia && cliente.nomeFantasia !== cliente.nome ? cliente.nome : null, cliente.documento ? `${cliente.tipoDocumento === "cpf" ? "CPF" : "CNPJ"} ${formatarDocumento(cliente.documento)}` : null, cliente.atividade, cliente.cidade ? `${cliente.cidade}${cliente.uf ? `/${cliente.uf}` : ""}` : null].filter(Boolean).join(" · ")}</p>
            {(cliente.contatoNome || cliente.contatoCelular || cliente.contatoEmail) && (
              <p className="pq-contato">Contato: {cliente.contatoNome ?? ""}{cliente.contatoCelular && <> · <LinkWhatsapp celular={cliente.contatoCelular} nome={cliente.contatoNome ?? nome} /></>}{cliente.contatoEmail && <> · <EmailCopiavel email={cliente.contatoEmail} /></>}</p>
            )}
          </div>
        </div>
        <div className="pq-ficha-acoes">
          {cliente.prospeccao
            ? <button className="button primary" onClick={() => acoes.onNovoServico(cliente.id, { proposta: true })}><FileText size={16} /> Nova proposta</button>
            : <button className="button primary" onClick={() => acoes.onNovoServico(cliente.id)}><Plus size={16} /> Novo serviço</button>}
          <button className="button secondary" onClick={() => acoes.onRegistrar(cliente.id)}><MessageSquareText size={16} /> Registrar no histórico</button>
          <MenuAcoes rotulo={nome} acoes={[
            { texto: cliente.prospeccao ? "Editar empresa" : "Editar cliente", fazer: onEditar },
            ...(cliente.logo ? [{ texto: "Remover logo", fazer: () => void tirarLogo() }] : []),
            ...(cliente.prospeccao
              ? [{ texto: "Virar cliente (já contratou)", fazer: virar }, { texto: "Novo serviço (já contratado)", fazer: () => acoes.onNovoServico(cliente.id) }]
              : [{ texto: "Nova proposta", fazer: () => acoes.onNovoServico(cliente.id, { proposta: true }) }]),
            cliente.ativo ? { texto: "Desativar cliente", fazer: () => void portal.ativarCliente(cliente.id, false).then(() => showToast("Cliente desativado.")) } : { texto: "Reativar cliente", fazer: () => void portal.ativarCliente(cliente.id, true).then(() => showToast("Cliente reativado.")) },
          ]} />
        </div>
      </article>

      <div className="rt-visoes pq-abas" role="tablist" aria-label="Partes da ficha do cliente">
        {abas.map(([a, rotulo, n]) => <button key={a} role="tab" aria-selected={aba === a} className={aba === a ? "active" : ""} onClick={() => setAba(a)}>{rotulo}{n ? <small className="pq-contagem">{n}</small> : null}</button>)}
      </div>

      {aba === "resumo" && (
        <section className="pq-resumo">
          {cliente.prospeccao && (
            <article className="panel pq-pad pq-prospeccao" aria-label="Prospecção">
              <h2 className="pq-h2"><Target size={18} /> Em prospecção</h2>
              <p className="pq-obs">{cliente.necessidade?.trim() || "Anote a necessidade da empresa em Editar empresa: licença pendente, exigência de um cliente, fiscalização, documentação técnica."}</p>
              {sugeridos.length > 0 && (
                <>
                  <p className="pq-nota">Costumam contratar ({cliente.segmento?.toLowerCase()}):</p>
                  <div className="pq-sugeridos">
                    {sugeridos.map((t) => <button key={t.id} type="button" className="button secondary" onClick={() => acoes.onNovoServico(cliente.id, { proposta: true, servicoId: t.id })}><FileText size={15} /> Propor {t.nome.toLowerCase().startsWith("responsabilidade") ? "RT" : t.nome}</button>)}
                  </div>
                </>
              )}
              {!cliente.segmento && <p className="pq-nota">Informe o segmento (Editar empresa) para ver sugestões de serviço.</p>}
            </article>
          )}
          {propostas.length > 0 && (
            <article className="panel">
              <header className="panel-header"><div><h2>Propostas em aberto</h2></div></header>
              <ul className="pq-projetos-curtos">
                {propostas.map((p) => (
                  <li key={p.id}><button type="button" onClick={() => abrirFicha("servicos", p.id)}>
                    <span className="pq-pc-titulo"><b>{p.titulo}</b><small>{portal.servicos.find((s) => s.id === p.servicoId)?.nome ?? "Serviço"}{p.recorrente ? " · recorrente" : ""}</small></span>
                    <span className="pq-pc-etapa"><small>{p.validade ? `Válida até ${p.validade.slice(8, 10)}/${p.validade.slice(5, 7)}/${p.validade.slice(0, 4)}` : "Sem validade"}</small></span>
                    <span className="pq-pc-pct">{p.valor != null ? <b>{reais(p.valor)}{p.recorrente && <small>/mês</small>}</b> : <small className="pq-fraco">A combinar</small>}</span>
                    <span className="status st-proposta">Proposta</span>
                  </button></li>
                ))}
              </ul>
            </article>
          )}
          {!cliente.prospeccao && <div className="renda-grid">
            <article className="panel renda-card fixa"><span>Recorrente por mês</span><strong>{reais(resumo.recorrenteMensal)}<small> /mês</small></strong><small>{[rtsDoCliente.filter(rtEmVigor).length ? `${rtsDoCliente.filter(rtEmVigor).length} RT em vigor` : null, resumo.recorrentesAtivos ? `${resumo.recorrentesAtivos} ${resumo.recorrentesAtivos === 1 ? "outro recorrente" : "outros recorrentes"}` : null].filter(Boolean).join(" · ") || "Nenhum serviço recorrente ativo"}</small></article>
            <article className="panel renda-card variavel"><span>Não recorrentes ativos</span><strong>{reais(resumo.emAndamento)}</strong><small>{resumo.andamentoAtivos} {resumo.andamentoAtivos === 1 ? "serviço não recorrente" : "serviços não recorrentes"}{resumo.travados ? ` · ${resumo.travados} travado` : ""}</small></article>
          </div>}
          {!cliente.prospeccao && (
            <article className="panel">
              <header className="panel-header"><div><h2>Serviços ativos</h2></div></header>
              <ServicosDoCliente portal={portal} rts={rts} clienteId={cliente.id} onNavigate={onNavigate} soAtivos />
            </article>
          )}
          <article className="panel">
            <header className="panel-header"><div><h2>Últimos registros</h2></div></header>
            {historico.length === 0 ? <p className="dash-vazio pq-pad">Nada registrado ainda.</p> : <Historico itens={historico.slice(0, 3)} projetos={todosOsServicos} />}
          </article>
          {cliente.observacoes && <article className="panel pq-pad"><b>Observações</b><p className="pq-obs">{cliente.observacoes}</p></article>}
        </section>
      )}

      {aba === "servicos" && (
        <article className="panel">
          <header className="panel-header"><div><h2>Serviços</h2></div></header>
          {nServicos === 0 ? <Empty title="Nenhum serviço" text="Use &quot;Novo serviço&quot; no alto da ficha." /> : <ServicosDoCliente portal={portal} rts={rts} clienteId={cliente.id} onNavigate={onNavigate} />}
        </article>
      )}

      {aba === "historico" && (
        <article className="panel">
          <header className="panel-header"><div><h2>Histórico</h2></div></header>
          {historico.length === 0 ? <Empty title="Nada registrado" text="Visitas, orientações, protocolos e conversas aparecem aqui." /> : <Historico itens={historico} projetos={todosOsServicos} />}
        </article>
      )}

      {aba === "documentos" && (
        <article className="panel pq-pad">
          <DocumentosCliente tenantId={tenantId} userId={userId} clienteId={cliente.id} nomeProjeto={(id) => todosOsServicos.find((p) => p.id === id)?.titulo ?? null} showToast={showToast} />
        </article>
      )}

      {aba === "ia" && <article className="panel pq-pad"><ConversaIa clienteId={cliente.id} nome={nome} showToast={showToast} /></article>}
    </div>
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
            <span><b>{a.corrigeId ? `Correção · ${a.category}` : a.category}</b>{projeto ? <small className="pq-tag">{projeto.titulo}</small> : a.rtId ? <small className="pq-tag rt">RT</small> : null}<p>{a.description}</p>{a.evidence > 0 && <small>{a.evidence} {a.evidence === 1 ? "anexo" : "anexos"} (abra no Diário técnico)</small>}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Cadastro e edição do cliente. Com CNPJ completo e válido, busca a empresa na Receita e preenche o que achar. */
function ClienteModal({ cliente, prospeccaoInicial = false, onClose, onSave }: { cliente: Cliente | null; prospeccaoInicial?: boolean; onClose: () => void; onSave: (dados: ClientePayload, logo: File | "remover" | null) => Promise<void> }) {
  const [logo, setLogo] = useState<File | "remover" | null>(null);
  const [prospeccao, setProspeccao] = useState(cliente?.prospeccao ?? prospeccaoInicial);
  const [segmento, setSegmento] = useState(cliente?.segmento ?? "");
  const [necessidade, setNecessidade] = useState(cliente?.necessidade ?? "");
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
        segmento: segmento.trim() || null, prospeccao, necessidade: necessidade.trim() || null,
      }, logo);
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Não consegui salvar.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Modal
      title={cliente ? (cliente.prospeccao ? "Editar empresa" : "Editar cliente") : prospeccao ? "Nova empresa em prospecção" : "Novo cliente"}
      subtitle={cliente ? "Os dados aparecem na ficha e servem de contexto para a IA." : prospeccao ? "Empresa que ainda não contratou. Anote o problema dela para fazer a proposta certa." : "Empresa ou pessoa que você atende. Com CNPJ, o resto é preenchido sozinho."}
      onClose={onClose}
    >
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
          <Field label="Segmento"><input list="segmentos-sugeridos" value={segmento} onChange={(e) => setSegmento(e.target.value)} maxLength={80} placeholder="Ex.: Transportadora" /></Field>
          <Field label="Atividade"><input value={atividade} onChange={(e) => setAtividade(e.target.value)} placeholder="Ex.: Transporte rodoviário de carga" /></Field>
          <Field label="Cidade"><input value={cidade} onChange={(e) => setCidade(e.target.value)} /></Field>
          <Field label="UF"><input value={uf} maxLength={2} onChange={(e) => setUf(e.target.value.toUpperCase())} placeholder="SP" /></Field>
          <Field label="Nome do contato"><input value={contatoNome} onChange={(e) => setContatoNome(e.target.value)} /></Field>
          <Field label="Celular do contato (WhatsApp)"><input inputMode="tel" value={celular} onChange={(e) => setCelular(e.target.value)} placeholder="(11) 90000-0000" /></Field>
          <Field label="E-mail do contato"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        </div>
        <datalist id="segmentos-sugeridos">{SEGMENTOS.map((sg) => <option key={sg} value={sg} />)}</datalist>
        {(!cliente || cliente.prospeccao) && (
          <label className="caixa-marcar">
            <input type="checkbox" checked={prospeccao} onChange={(e) => setProspeccao(e.target.checked)} />
            <span><b>Em prospecção</b>{prospeccao ? "Ainda não contratou: fica no filtro Prospecção até aceitar uma proposta." : "Desmarcado: já é cliente."}</span>
          </label>
        )}
        {prospeccao && <Field label="Necessidade da empresa"><textarea rows={2} value={necessidade} onChange={(e) => setNecessidade(e.target.value)} maxLength={1000} placeholder="Ex.: licença sanitária vencida; o cliente dela exige FDS dos produtos; recebeu fiscalização" /></Field>}
        <CampoLogo atual={cliente?.logo ?? null} valor={logo} onChange={setLogo} />
        <Field label="Observações"><textarea rows={3} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="O que você precisa lembrar sobre este cliente. A IA também lê." /></Field>
        {erro && <p className="campo-erro" role="alert">{erro}</p>}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}><Building2 size={16} /> {salvando ? "Salvando..." : cliente ? "Salvar alterações" : prospeccao ? "Cadastrar empresa" : "Cadastrar cliente"}</button></footer>
      </form>
    </Modal>
  );
}
