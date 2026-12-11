// Central de Ajuda (/ajuda): manual de uso para quem abre a plataforma pela primeira vez. Assuntos agrupados à
// esquerda, busca no topo e o artigo à direita (no celular, um de cada vez). O assunto aberto fica na URL
// (/ajuda?topico=cadastrar-rt), então a Central de ajuda, aberta pelo menu do nome, cai direto no assunto da tela atual.
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Lightbulb, Search, TriangleAlert, X, ZoomIn } from "lucide-react";
import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Page } from "../types";
import type { Papel } from "../lib/papeis";
import { buscar, porGrupo, proximo, topicosDoPapel } from "../lib/ajuda/busca";
import type { Bloco, Topico } from "../lib/ajuda/tipos";

const PARAM = "topico";
const topicoDaUrl = () => new URLSearchParams(window.location.search).get(PARAM);

/** Abre um assunto (ou a página inicial da ajuda, com null) empilhando no histórico: o voltar do navegador funciona. */
function abrirNaUrl(id: string | null) {
  const url = id ? `${window.location.pathname}?${PARAM}=${encodeURIComponent(id)}` : window.location.pathname;
  window.history.pushState(null, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

/** Só **negrito**: o resto é texto puro (nada de HTML vindo do conteúdo). */
export function Rico({ texto }: { texto: string }) {
  return <>{texto.split("**").map((parte, i) => (i % 2 === 1 ? <strong key={i}>{parte}</strong> : <Fragment key={i}>{parte}</Fragment>))}</>;
}

export function Ajuda({ topicos, papel, onNavigate, nomeDaPagina }: {
  topicos: Topico[];
  papel: Papel | null;
  onNavigate: (page: Page) => void;
  /** Rótulo da tela no menu, para o botão "Abrir a tela …" */
  nomeDaPagina: (page: Page) => string;
}) {
  const meus = useMemo(() => topicosDoPapel(topicos, papel), [topicos, papel]);
  const grupos = useMemo(() => porGrupo(meus), [meus]);
  const [aberto, setAberto] = useState<string | null>(topicoDaUrl);
  const [termo, setTermo] = useState("");
  const [zoom, setZoom] = useState<{ src: string; legenda: string } | null>(null);

  useEffect(() => {
    const aoMudar = () => setAberto(topicoDaUrl());
    window.addEventListener("popstate", aoMudar);
    return () => window.removeEventListener("popstate", aoMudar);
  }, []);

  const topico = meus.find((t) => t.id === aberto) ?? null;
  const resultados = useMemo(() => buscar(meus, termo), [meus, termo]);
  const buscando = termo.trim().length >= 2;

  const abrir = (id: string | null) => {
    setTermo("");
    abrirNaUrl(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={`ajuda ${topico ? "com-artigo" : ""}`}>
      <aside className="ajuda-menu panel" aria-label="Assuntos da ajuda">
        <label className="ajuda-busca">
          <Search size={17} aria-hidden />
          <input type="search" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="Buscar na ajuda" aria-label="Buscar na ajuda" />
          {termo && <button onClick={() => setTermo("")} aria-label="Limpar busca"><X size={15} /></button>}
        </label>
        {buscando ? (
          <div className="ajuda-resultados" role="region" aria-live="polite" aria-label="Resultados da busca">
            <small>{resultados.length === 0 ? "Nada encontrado. Tente outra palavra." : `${resultados.length} ${resultados.length === 1 ? "assunto" : "assuntos"}`}</small>
            {resultados.map(({ topico: t, trecho }) => (
              <button key={t.id} onClick={() => abrir(t.id)}>
                <b>{t.titulo}</b>
                <span>{trecho || t.resumo}</span>
              </button>
            ))}
          </div>
        ) : (
          <nav>
            <button className={`ajuda-inicio ${!topico ? "ativo" : ""}`} onClick={() => abrir(null)}><BookOpen size={16} /> Início da ajuda</button>
            {grupos.map((g) => (
              <div key={g.id} className="ajuda-grupo">
                <small>{g.titulo}</small>
                {g.topicos.map((t) => (
                  <button key={t.id} className={topico?.id === t.id ? "ativo" : ""} aria-current={topico?.id === t.id ? "page" : undefined} onClick={() => abrir(t.id)}>
                    {t.titulo}
                  </button>
                ))}
              </div>
            ))}
          </nav>
        )}
      </aside>

      <main className="ajuda-conteudo">
        {topico ? (
          <Artigo topico={topico} seguinte={proximo(meus, topico.id)} onAbrir={abrir} onNavigate={onNavigate} nomeDaPagina={nomeDaPagina} onZoom={setZoom} />
        ) : (
          <Inicio grupos={grupos} onAbrir={abrir} />
        )}
      </main>

      {zoom && (
        <div className="ajuda-zoom" role="dialog" aria-modal="true" aria-label={zoom.legenda} onClick={() => setZoom(null)} onKeyDown={(e) => e.key === "Escape" && setZoom(null)}>
          <button className="icon-button" onClick={() => setZoom(null)} aria-label="Fechar imagem" autoFocus><X size={20} /></button>
          <img src={zoom.src} alt={zoom.legenda} />
          <p>{zoom.legenda}</p>
        </div>
      )}
    </div>
  );
}

function Inicio({ grupos, onAbrir }: { grupos: ReturnType<typeof porGrupo>; onAbrir: (id: string) => void }) {
  const primeiro = grupos[0]?.topicos[0];
  return (
    <div className="ajuda-inicio-pagina">
      {primeiro && (
        <button className="ajuda-destaque" onClick={() => onAbrir(primeiro.id)}>
          <span>
            <small>Primeira vez aqui?</small>
            <b>{primeiro.titulo}</b>
            <em>{primeiro.resumo}</em>
          </span>
          <ArrowRight size={22} aria-hidden />
        </button>
      )}
      <div className="ajuda-grade">
        {grupos.map((g) => (
          <section key={g.id} className="panel ajuda-cartao">
            <h2>{g.titulo}</h2>
            <ul>
              {g.topicos.map((t) => (
                <li key={t.id}>
                  <button onClick={() => onAbrir(t.id)}><span><b>{t.titulo}</b><small>{t.resumo}</small></span><ChevronRight size={17} aria-hidden /></button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="ajuda-contato">Não achou o que procurava? Escreva para <a href="mailto:contato@appleads.com.br">contato@appleads.com.br</a> contando o que você tentou fazer.</p>
    </div>
  );
}

function Artigo({ topico, seguinte, onAbrir, onNavigate, nomeDaPagina, onZoom }: {
  topico: Topico;
  seguinte: Topico | null;
  onAbrir: (id: string | null) => void;
  onNavigate: (page: Page) => void;
  nomeDaPagina: (page: Page) => string;
  onZoom: (z: { src: string; legenda: string }) => void;
}) {
  return (
    <article className="panel ajuda-artigo" aria-labelledby="ajuda-titulo">
      <button className="ajuda-voltar" onClick={() => onAbrir(null)}><ArrowLeft size={16} /> Todos os assuntos</button>
      <header>
        <h2 id="ajuda-titulo">{topico.titulo}</h2>
        <p>{topico.resumo}</p>
        {topico.pagina && (
          <button className="button secondary" onClick={() => onNavigate(topico.pagina!)}>Abrir a tela {nomeDaPagina(topico.pagina)} <ArrowRight size={16} /></button>
        )}
      </header>
      {topico.blocos.map((b, i) => <BlocoAjuda key={i} bloco={b} onZoom={onZoom} />)}
      {topico.perguntas && topico.perguntas.length > 0 && (
        <section className="ajuda-perguntas">
          <h3>Perguntas frequentes</h3>
          {topico.perguntas.map((p) => (
            <details key={p.pergunta}>
              <summary><Rico texto={p.pergunta} /></summary>
              <p><Rico texto={p.resposta} /></p>
            </details>
          ))}
        </section>
      )}
      {seguinte && (
        <button className="ajuda-proximo" onClick={() => onAbrir(seguinte.id)}>
          <span><small>Próximo assunto</small><b>{seguinte.titulo}</b></span>
          <ArrowRight size={20} aria-hidden />
        </button>
      )}
    </article>
  );
}

function Caixa({ classe, icone, children }: { classe: string; icone: ReactNode; children: ReactNode }) {
  return <div className={`ajuda-caixa ${classe}`}><span className="ajuda-caixa-icone" aria-hidden>{icone}</span><div>{children}</div></div>;
}

function BlocoAjuda({ bloco, onZoom }: { bloco: Bloco; onZoom: (z: { src: string; legenda: string }) => void }) {
  switch (bloco.tipo) {
    case "texto":
      return <p className="ajuda-texto"><Rico texto={bloco.texto} /></p>;
    case "passos":
      return (
        <section className="ajuda-passos">
          {bloco.titulo && <h3>{bloco.titulo}</h3>}
          <ol>{bloco.passos.map((p, i) => <li key={i}><Rico texto={p} /></li>)}</ol>
        </section>
      );
    case "tabela":
      return (
        <section className="ajuda-tabela">
          {bloco.titulo && <h3>{bloco.titulo}</h3>}
          <div className="ajuda-tabela-rolagem">
            <table>
              <thead><tr>{bloco.colunas.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>{bloco.linhas.map((l, i) => <tr key={i}>{l.map((c, j) => (j === 0 ? <th key={j} scope="row"><Rico texto={c} /></th> : <td key={j} data-coluna={bloco.colunas[j]}><Rico texto={c} /></td>))}</tr>)}</tbody>
            </table>
          </div>
        </section>
      );
    case "exemplo":
      return <Caixa classe="exemplo" icone={<BookOpen size={18} />}><b>Exemplo: {bloco.titulo}</b><p><Rico texto={bloco.texto} /></p></Caixa>;
    case "dica":
      return <Caixa classe="dica" icone={<Lightbulb size={18} />}><b>Dica</b><p><Rico texto={bloco.texto} /></p></Caixa>;
    case "atencao":
      return <Caixa classe="atencao" icone={<TriangleAlert size={18} />}><b>Atenção</b><p><Rico texto={bloco.texto} /></p></Caixa>;
    case "tela": {
      const src = `/ajuda/${bloco.imagem}.webp`;
      return (
        <figure className="ajuda-tela">
          <button onClick={() => onZoom({ src, legenda: bloco.legenda })} aria-label={`Ampliar imagem: ${bloco.legenda}`}>
            <img src={src} alt={bloco.legenda} loading="lazy" decoding="async" />
            <span className="ajuda-tela-zoom" aria-hidden><ZoomIn size={16} /> Ampliar</span>
          </button>
          <figcaption>{bloco.legenda}</figcaption>
        </figure>
      );
    }
  }
}
