// Funil de prospecção (Clientes → Funil, docs/UIUX.md §2.1): Prospect, Proposta enviada, Ganho e Perdido.
// A lógica de "pode soltar aqui?" e "o que acontece" é de src/lib/funil.ts (funções puras); aqui só se desenha o quadro e
// se chamam os mesmos caminhos que a lista de Serviços já usa (aceite, aceite da RT, recusa com motivo, reabrir).
import { MessageSquareText } from "lucide-react";
import { abrirFicha } from "../lib/rotas";
import { COLUNAS_FUNIL, ROTULO_COLUNA_FUNIL, montarFunil, totalFunil, transicaoFunil, type CartaoFunil, type ColunaFunil } from "../lib/funil";
import { diasEntre, hojeIso, idsDeRt, nomeCliente } from "../lib/portal";
import type { Portal } from "../lib/portal-dados";
import type { QuimicoDaProposta } from "../lib/proposta";
import type { Cliente, Projeto } from "../types";
import { confirmar } from "./confirmar";
import { MenuAcoes } from "./primitives";
import { Quadro, type ColunaQuadro, type TomColuna } from "./quadro";
import { pedirMotivoDaRecusa } from "./recusar-proposta";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataCurta = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "");

const TOM: Record<ColunaFunil, TomColuna> = { prospect: "neutro", proposta: "azul", ganho: "verde", perdido: "vermelho" };

export interface AcoesFunil {
  onNovoServico: (clienteId: string | null, opcoes?: { proposta?: boolean }) => void;
  onAceitarRt: (proposta: Projeto) => void;
  quimico: QuimicoDaProposta;
  baixarProposta: (p: Projeto) => void;
}

const valorDe = (p: Projeto) => (p.valor == null ? "—" : `${reais(p.valor)}${p.recorrente ? "/mês" : ""}`);

function TotalDaColuna({ cartoes }: { cartoes: CartaoFunil[] }) {
  const t = totalFunil(cartoes);
  if (!t.nMensal && !t.nPontual) return null;
  return (
    <span className="funil-total">
      {t.nPontual > 0 && <span>{reais(t.pontual)}</span>}
      {t.nMensal > 0 && <span>{reais(t.mensal)}/mês</span>}
    </span>
  );
}

function Validade({ p }: { p: Projeto }) {
  if (!p.validade) return null;
  const dias = diasEntre(hojeIso(), p.validade);
  if (dias < 0) return <span className="funil-prazo vencida">vencida</span>;
  const texto = dias === 0 ? "vence hoje" : dias === 1 ? "vence amanhã" : `vence em ${dias} dias`;
  return <span className={`funil-prazo${dias <= 7 ? " perto" : ""}`}>{texto}</span>;
}

export function Funil({ portal, clientes, acoes, onEditarCliente, onRegistrar, showToast }: {
  portal: Portal;
  /** Clientes que passaram pela busca */
  clientes: Cliente[];
  acoes: AcoesFunil;
  onEditarCliente: (c: Cliente) => void;
  onRegistrar: (clienteId: string) => void;
  showToast: (m: string) => void;
}) {
  const tiposRt = idsDeRt(portal.servicos);
  const cartoes = montarFunil(clientes, portal.projetos);
  const ehRt = (c: CartaoFunil) => c.projeto != null && tiposRt.has(c.projeto.servicoId);

  const colunas: ColunaQuadro<ColunaFunil>[] = COLUNAS_FUNIL.map((id) => ({
    id,
    titulo: ROTULO_COLUNA_FUNIL[id],
    tom: TOM[id],
    total: id === "prospect" ? null : <TotalDaColuna cartoes={cartoes.filter((c) => c.coluna === id)} />,
  }));

  const mudar = async (p: Projeto, status: Projeto["status"], ok: string, motivo?: string | null) => {
    try { await portal.mudarStatusProjeto(p.id, status, motivo); showToast(ok); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar a proposta."); }
  };

  const mover = async (c: CartaoFunil, para: ColunaFunil) => {
    const r = transicaoFunil(c.coluna, para, { propostaDeRt: ehRt(c) });
    if (!r.ok) { showToast(r.motivo); return; }
    const p = c.projeto;
    const nome = nomeCliente(c.cliente);
    switch (r.acao) {
      case "nova-proposta": acoes.onNovoServico(c.cliente.id, { proposta: true }); break;
      case "novo-servico": acoes.onNovoServico(c.cliente.id); break;
      case "aceitar-rt": if (p) acoes.onAceitarRt(p); break;
      case "aceitar":
        if (p && await confirmar({
          titulo: "Cliente aceitou?",
          texto: `"${p.titulo}" vira serviço ativo${c.cliente.prospeccao ? " e a empresa passa de prospecção para cliente" : ""}.`,
          acao: "Cliente aceitou",
        })) await mudar(p, "active", "Proposta aceita: o serviço está ativo.");
        break;
      case "recusar": {
        if (!p) break;
        const resposta = await pedirMotivoDaRecusa({ titulo: `"${p.titulo}" de ${nome}` });
        if (resposta) await mudar(p, "declined", "Proposta marcada como recusada.", resposta.motivo);
        break;
      }
      case "reabrir":
        if (p && await confirmar({ titulo: "Reabrir proposta?", texto: `"${p.titulo}" volta para Proposta enviada e o motivo da recusa é apagado.`, acao: "Reabrir proposta" })) await mudar(p, "proposal", "Proposta reaberta.");
        break;
    }
  };

  const excluirProposta = async (p: Projeto) => {
    if (!(await confirmar({ titulo: "Excluir proposta?", texto: "O histórico e os documentos continuam no cliente. Esta proposta não volta.", acao: "Excluir proposta", perigo: true }))) return;
    try { await portal.excluirProjeto(p.id); showToast("Proposta excluída."); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui excluir."); }
  };
  const desativar = async (cl: Cliente) => {
    if (!(await confirmar({ titulo: `Desativar ${nomeCliente(cl)}?`, texto: "Ele sai das listas e do funil; os dados ficam guardados e dá para reativar.", acao: "Desativar", perigo: true }))) return;
    try { await portal.ativarCliente(cl.id, false); showToast("Cliente desativado: ele sai das listas, e os dados ficam guardados."); } catch (e) { showToast(e instanceof Error ? e.message : "Não consegui mudar."); }
  };

  const menu = (c: CartaoFunil, destinos: ColunaQuadro<ColunaFunil>[]) => {
    const p = c.projeto;
    const itens: Array<{ texto: string; perigo?: boolean; fazer: () => void } | null> = [
      ...destinos.map((d) => ({ texto: `Mover para ${d.titulo}`, fazer: () => void mover(c, d.id) })),
      p ? { texto: "Abrir proposta", fazer: () => abrirFicha("servicos", p.id) } : null,
      { texto: "Mais detalhes", fazer: () => abrirFicha("clientes", c.cliente.id) },
      p && (c.coluna === "proposta" || c.coluna === "perdido") ? { texto: "Baixar PDF da proposta", fazer: () => acoes.baixarProposta(p) } : null,
      !p ? { texto: "Editar empresa", fazer: () => onEditarCliente(c.cliente) } : null,
      { texto: "Registrar no histórico", fazer: () => onRegistrar(c.cliente.id) },
      p && (c.coluna === "proposta" || c.coluna === "perdido") ? { texto: "Excluir proposta", perigo: true, fazer: () => void excluirProposta(p) } : null,
      !p ? { texto: "Desativar cliente", perigo: true, fazer: () => void desativar(c.cliente) } : null,
    ];
    return itens.filter((a) => a !== null);
  };

  return (
    <div className="funil">
      <Quadro<CartaoFunil, ColunaFunil>
        rotulo="Funil de prospecção"
        colunas={colunas}
        itens={cartoes}
        chave={(c) => c.chave}
        colunaDe={(c) => c.coluna}
        motivoBloqueio={(c, para) => { const r = transicaoFunil(c.coluna, para, { propostaDeRt: ehRt(c) }); return r.ok ? null : r.motivo; }}
        onMover={(c, para) => void mover(c, para)}
        onRecusado={showToast}
        cartao={(c, destinos) => {
          const p = c.projeto;
          const dias = diasEntre(c.cliente.criadoEm.slice(0, 10), hojeIso());
          return (
            <>
              <div className="funil-topo">
                <button type="button" className="funil-nome" onClick={() => abrirFicha("clientes", c.cliente.id)} title={c.cliente.nome}>{nomeCliente(c.cliente)}</button>
                {c.jaCliente && <span className="funil-marca">Cliente</span>}
                <MenuAcoes rotulo={nomeCliente(c.cliente)} acoes={menu(c, destinos)} />
              </div>
              {p
                ? <button type="button" className="funil-servico" onClick={() => abrirFicha("servicos", p.id)} title={p.titulo}>{p.titulo}</button>
                : <p className="funil-servico texto" title={c.cliente.necessidade ?? undefined}>{c.cliente.necessidade || c.cliente.segmento || "—"}</p>}
              <div className="funil-base">
                {p ? <span className="funil-valor">{valorDe(p)}</span> : <span />}
                {c.coluna === "prospect" && <span className="funil-prazo">{dias <= 0 ? "hoje" : `há ${dias} ${dias === 1 ? "dia" : "dias"}`}</span>}
                {c.coluna === "proposta" && p && <Validade p={p} />}
                {c.coluna === "ganho" && p && <span className="funil-prazo">aceita em {dataCurta(p.aceitaEm)}</span>}
                {c.coluna === "perdido" && p && <span className="funil-prazo">recusada em {dataCurta(p.recusadaEm)}</span>}
              </div>
              {c.coluna === "perdido" && p?.motivoRecusa && <p className="funil-motivo" title={p.motivoRecusa}><MessageSquareText size={13} aria-hidden="true" /> {p.motivoRecusa}</p>}
            </>
          );
        }}
      />
    </div>
  );
}
