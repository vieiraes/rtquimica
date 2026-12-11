import { AlertTriangle, ArrowRight, BellRing, BookOpenCheck, Building2, CheckCircle2, ClipboardCheck, FileText, FlaskConical, FolderKanban, Radar, Search, Send, Sparkles, UsersRound, Wallet } from "lucide-react";
import { HistoriaDoRT } from "./historia/HistoriaDoRT";
import { Brand, LinkInterno as Link } from "./primitives";
import { SiteFooter } from "./site-footer";
import { ROTA_CRIAR_CONTA, ROTA_ENTRAR } from "../lib/rotas";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { EMPRESA } from "../lib/legal";
import { CRQ_EMPRESAS_PADRAO, LIMITES_PADRAO, PLANO_A_VENDA, PRECO_A_VENDA, ROTULO_PLANO, type Limites } from "../../supabase/functions/_shared/planos";

// O produto inteiro do químico consultor: clientes e os serviços de cada um (a RT é um deles), recorrentes ou não, com etapas, e IA por cliente
const RECURSOS = [
  { icon: Building2, title: "Clientes", text: "Cada empresa ou pessoa que você atende, com os serviços, o histórico, os documentos e o contato num lugar só." },
  { icon: FolderKanban, title: "Serviços de cada cliente", text: "RT, consultoria, licença sanitária, AFE, parecer, FDS. Recorrente ou não, com as etapas que você monta e o que travou." },
  { icon: Sparkles, title: "IA de cada cliente", text: "Pergunte em que etapa está, o que falta ou o que vence. A resposta vem do que está registrado na plataforma." },
  { icon: Wallet, title: "O que entra todo mês", text: "O recorrente por mês e o valor dos serviços em andamento, cliente por cliente. Despesas, carnê-leão e guia do IR." },
  { icon: Send, title: "Comunicação ao CRQ", text: "Início e baixa de cada RT na ficha do serviço, com o texto pronto e o protocolo guardado. O que falta comunicar aparece no painel." },
  { icon: BellRing, title: "Vigência de TRT, ART e CRT", text: "Alerta no painel e lembrete na sua Google Agenda 28 e 7 dias antes de vencer." },
  { icon: BookOpenCheck, title: "Diário técnico com IA", text: "Visita, coleta, laudo e orientação registrados por cliente e por serviço, com data e evidências anexadas." },
  { icon: ClipboardCheck, title: "Conformidade", text: "Checklist por empresa, item a item, com a porcentagem de cada RT." },
  { icon: FileText, title: "15 POPs com fonte normativa", text: "Procedimentos completos que citam RDC, CONAMA, NBR e NR. Adapte à empresa com IA." },
  { icon: Radar, title: "Radar regulatório", text: "CRQ, CONAMA, MMA e Ibama num lugar só, e a IA explica o que muda para as empresas em que você é RT." },
  { icon: Search, title: "Busca geral", text: "Digite cliente, serviço, CNPJ, CRQ ou nome do POP e abra o que precisa em um clique." },
  { icon: UsersRound, title: "Equipe", text: "O titular convida os outros químicos do escritório, e a assinatura vale para todos." },
];

// O que pesa na rotina de quem atende vários clientes, em uma linha, e o que o RTQuímico faz com cada coisa
const DORES = [
  { dor: "O cliente pergunta em que pé está a licença.", solucao: "Cada serviço mostra a etapa atual, o % concluído e o que travou. A IA do cliente responde na hora com o que está registrado." },
  { dor: "Cada cliente numa planilha, numa pasta e numa conversa.", solucao: "A ficha do cliente junta os serviços (RT inclusa), o histórico do diário, os documentos e o contato. A IA daquele cliente conhece tudo isso." },
  { dor: "Você não sabe quanto entra todo mês e quanto está por receber.", solucao: "O painel mostra o recorrente por mês (RT, consultoria) e o valor dos serviços em andamento, e a ficha mostra os dois de cada cliente." },
  { dor: "O serviço parou esperando o cliente e ninguém viu.", solucao: "Etapa travada pede o motivo e aparece no painel em \"Serviços travados\". As etapas que vencem na semana ficam à vista." },
  { dor: "A TRT venceu e ninguém avisou.", solucao: "Vigência de TRT, ART e CRT monitorada, com alerta no painel e lembrete na Google Agenda 28 e 7 dias antes." },
  { dor: "Assumiu a RT e esqueceu de comunicar o CRQ.", solucao: "Toda RT nova aparece no \"O que fazer agora\" do painel como comunicação pendente e só sai de lá com o número do protocolo." },
  { dor: "A fiscalização pediu prova da orientação.", solucao: "Diário técnico datado, por cliente, com fotos e laudos anexados. Você anota do seu jeito e a IA redige o registro formal." },
  { dor: "Saiu resolução nova e você soube depois.", solucao: "Radar regulatório com CRQ, CONAMA, MMA e Ibama. A IA lê a notícia e diz quais das suas empresas com RT são afetadas, pelo CNAE." },
  { dor: "Honorário no CPF e o carnê-leão no fim do mês.", solucao: "Carnê-leão calculado com a tabela vigente e guia do IR em PDF dizendo em qual ficha e em qual campo digitar." },
];

// Telas reais do produto, cada uma com a dor que resolve
const TELAS = [
  { img: "servico", rotulo: "Serviços", titulo: "Cada serviço com etapas, prazo e o que travou.", texto: "RT, consultoria, licença sanitária, AFE, parecer técnico, FDS, água de poço, piscina ou o serviço que você criar, recorrente ou não. Você monta as etapas do seu jeito e pode guardar como modelo para o próximo cliente. Marque o que foi feito. Travou? Escreva o motivo: ele fica no painel até você destravar.", itens: ["% concluído calculado pelas etapas", "Prazo por etapa e por serviço", "Honorário do serviço, por mês ou na entrega"] },
  { img: "clientes", rotulo: "Clientes", titulo: "A ficha do cliente tem tudo o que você fez por ele.", texto: "Dados da empresa ou da pessoa, contato com WhatsApp, os serviços (a RT inclusa), o histórico do diário e os documentos. No resumo, o recorrente por mês e o valor em andamento daquele cliente, e onde está cada serviço.", itens: ["Empresa com CNPJ ou pessoa com CPF", "Documentos guardados por cliente", "Recorrente por mês e em andamento de cada um"] },
  { img: "ia-cliente", rotulo: "IA do cliente", titulo: "Pergunte em que pé está. A resposta vem do que você registrou.", texto: "Cada cliente tem a sua conversa com a IA. Ela lê os dados, os serviços (RT inclusa), as etapas, o histórico e os documentos daquele cliente e responde só com isso. Em Serviços, a IA da carteira olha todos os clientes juntos: o que está atrasado, o que travou, o que vence.", itens: ["Uma conversa por cliente, guardada", "IA da carteira para a visão geral", "Responde com o que está na plataforma"] },
  { img: "rt-crq", rotulo: "Responsabilidade técnica", titulo: "Nenhuma comunicação ao conselho esquecida.", texto: "A RT é um serviço como os outros, com o que o CRQ pede a mais na própria ficha: documento, vigência, quantas empresas o CRQ ainda permite e a comunicação de início e de baixa, com o texto pronto. O que falta comunicar sobe para o painel com os dias contados. A conformidade da empresa fica logo abaixo.", itens: ["Prazo de 24 h à vista", "Protocolo guardado em cada RT", "Conformidade na mesma ficha"] },
  { img: "agenda", rotulo: "Agenda", titulo: "Visitas, reuniões e prazos na mesma agenda.", texto: "Os compromissos com os clientes aparecem junto com os prazos das etapas, as vigências de RT e os honorários a receber, em semana, mês ou lista. Conecte a sua Google Agenda e o que você muda pelo celular volta para o RTQuímico. Ative as notificações e receba o lembrete no celular antes de cada compromisso.", itens: ["Semana, mês ou lista", "Google Agenda nos dois sentidos", "Lembrete no celular por notificação"] },
  { img: "diario-ia", rotulo: "Diário técnico", titulo: "Sua anotação vira registro formal.", texto: "Escreva como você fala: \"conferi o armazenamento, orientei a separar ácidos das bases\". A IA redige em linguagem técnica e aponta o que faltou, como quem acompanhou a visita. Você revisa e salva. O registro fica datado, por cliente, com fotos e laudos anexados.", itens: ["Prova da sua atuação", "Relatório em PDF por período", "Nada é salvo sem a sua revisão"] },
  { img: "pops", rotulo: "Biblioteca de POPs", titulo: "POP com objetivo, procedimento e fonte.", texto: "Calibração de pHmetro, coleta e preservação de amostras, operação de ETE, gestão de resíduos, armazenamento de inflamáveis, controle de pragas. Cada modelo cita as normas em que se baseia. Escolha a empresa e a IA adapta ao CNAE dela.", itens: ["RDC 275, CONAMA 430, NBR 9898, NBR 14725, NR-06, NR-20", "Adaptação por IA para cada empresa", "POPs do escritório salvos à parte"] },
  { img: "radar", rotulo: "Radar regulatório", titulo: "A leitura do dia, sem garimpar site de órgão.", texto: "As novidades do CRQ, do CONAMA, do MMA e do Ibama chegam juntas, com o título grande e o resumo legível. Em \"Explicar com IA\", você recebe o resumo e a lista das suas empresas com RT que podem ser afetadas, pelo CNAE de cada uma.", itens: ["Fontes oficiais, link para o texto original", "Marca o que você já leu", "Explicação guardada, ver de novo não gasta"] },
  { img: "financeiro-ir", rotulo: "Financeiro e IR", titulo: "Honorário recebido, imposto resolvido.", texto: "Lance os honorários por cliente e por serviço, e as despesas da atividade com foto do comprovante. Se você recebe no CPF, o carnê-leão do mês sai calculado. Em março, o guia do IR em PDF mostra em qual ficha do programa da Receita clicar e o que digitar em cada campo.", itens: ["Recebimento no CPF ou pela sua empresa", "Despesas dedutíveis do livro-caixa", "Planilha para o seu contador"] },
];

// Perguntas frequentes: as de limite usam os limites do plano à venda (configurados pela gestão, aba Planos)
const duvidas = (l: Limites, crq: number) => [
  { q: "Para quem é o RTQuímico?", a: "Para o profissional da Química que atende clientes: como responsável técnico, em consultoria ou em serviços como licença sanitária, AFE, parecer, FDS e análise de água. Serve para quem trabalha sozinho e para escritório com equipe." },
  { q: "Quais serviços posso acompanhar?", a: "Os que você presta. A lista já traz responsabilidade técnica, consultoria mensal, licença sanitária, AFE Anvisa, parecer técnico, elaboração de FDS, água de poço e piscina, e você cria os seus. Cada serviço é recorrente (cobra todo mês) ou não, e as etapas são suas: você monta e pode guardar como modelo para o próximo cliente." },
  { q: "Quantos clientes posso ter?", a: `Clientes e serviços, quantos precisar. Como responsável técnico, o CRQ permite até ${crq} ${crq === 1 ? "empresa" : "empresas"} ao mesmo tempo: o RTQuímico confere isso ao cadastrar a RT, e o menu mostra quantas você já usa ao lado de Serviços (por exemplo, "3/${crq}").` },
  { q: "Posso ter uma equipe?", a: l.quimicos === null
    ? "Sim. O titular convida os outros químicos do escritório, e a assinatura vale para a equipe toda."
    : `Sim. O titular convida os outros químicos do escritório, até ${l.quimicos} ${l.quimicos === 1 ? "químico" : "químicos"} no total, e a assinatura vale para a equipe toda.` },
  { q: "E se eu precisar de mais?", a: "O plano Personalizado aumenta os limites de químicos na equipe e de pedidos à IA, combinados com você. Escreva para " + EMPRESA.contato + " contando o tamanho do seu escritório." },
  { q: "A IA escreve no meu lugar?", a: "Ela redige o rascunho do diário e do POP a partir da sua anotação e responde perguntas sobre os seus clientes com o que está registrado. Nada vai para o diário ou para o POP sem a sua revisão: a responsabilidade técnica continua sendo sua." },
  { q: "Os POPs são documentos oficiais?", a: "Não. São modelos de referência escritos a partir das normas citadas em cada um. Você adapta à empresa e confere a versão vigente de cada norma antes de assinar." },
  { q: "Preciso de cartão para testar?", a: "Não. São 7 dias grátis com todos os recursos, sem cartão de crédito." },
  { q: "Meus dados ficam seguros?", a: "Cada conta só enxerga os próprios dados, com isolamento no banco de dados, e os documentos ficam em pasta privada." },
  { q: "Posso usar no celular?", a: "Sim. O painel funciona no navegador do celular: dá para conferir um serviço, marcar uma etapa ou registrar uma visita na hora, com foto." },
];

/** Limites do plano à venda: o pré-render (sem banco) sai com o padrão e, no navegador, troca pelo que a gestão configurou. */
function useLimitesDoSite() {
  const [limites, setLimites] = useState<Limites>(LIMITES_PADRAO);
  const [crq, setCrq] = useState(CRQ_EMPRESAS_PADRAO);
  useEffect(() => {
    if (!supabase) return;
    void supabase.from("plan_limits").select("ai_calls_month, chemists").eq("plan", PLANO_A_VENDA).maybeSingle()
      .then(({ data }) => { if (data) setLimites({ ia_pedidos_mes: data.ai_calls_month, quimicos: data.chemists }); });
    void supabase.rpc("crq_max_active_rts").then(({ data }) => { if (typeof data === "number" && data > 0) setCrq(data); });
  }, []);
  return { limites, crq };
}

/** Captura de tela real numa moldura de navegador */
function Tela({ img, alt, prioridade = false }: { img: string; alt: string; prioridade?: boolean }) {
  return (
    <figure className="tela-moldura">
      <div className="tela-barra"><span /><span /><span /><b>rtquimico.web.app</b></div>
      <img src={`/telas/${img}.webp`} alt={alt} loading={prioridade ? "eager" : "lazy"} decoding="async" />
    </figure>
  );
}

export function Landing() {
  const { limites, crq } = useLimitesDoSite();
  return (
    <div className="landing">
      <nav className="landing-nav" aria-label="Principal">
        <Link to="/"><Brand /></Link>
        <div className="landing-links">
          <a href="#dores">Por que usar</a>
          <a href="#telas">Telas</a>
          <a href="#recursos">Recursos</a>
          <a href="#planos">Plano</a>
          <a href="#duvidas">Dúvidas</a>
        </div>
        <div className="landing-actions">
          <Link to={ROTA_ENTRAR} className="button ghost">Entrar</Link>
          <Link to={ROTA_CRIAR_CONTA} className="button primary">Teste grátis <ArrowRight size={17} /></Link>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <span className="pill"><FlaskConical size={14} /> Para o químico consultor</span>
          <h1>Seus clientes e os serviços de cada um <em>num painel só.</em></h1>
          <p>RT, consultoria, licença sanitária, AFE, parecer técnico, FDS, água de poço, piscina: cada serviço no cliente certo, recorrente ou não, com as etapas que você monta, o % concluído e o que travou. Prazos do CRQ, diário técnico, POPs, financeiro e uma IA que conhece cada cliente.</p>
          <div className="hero-actions">
            <Link to={ROTA_CRIAR_CONTA} className="button primary large">Começar teste grátis <ArrowRight size={18} /></Link>
            <a className="button secondary large" href="#telas">Ver as telas</a>
          </div>
          <div className="trust-row">
            <span><CheckCircle2 size={16} /> 7 dias grátis, sem cartão</span>
            <span><CheckCircle2 size={16} /> Clientes e serviços sem limite</span>
            <span><CheckCircle2 size={16} /> Funciona no celular</span>
          </div>
        </div>
        <div className="hero-visual">
          <Tela img="dashboard" alt="Painel do RTQuímico com clientes ativos, serviços ativos, recorrente por mês, o que está em andamento e a lista do que fazer agora" prioridade />
          <div className="floating-card deadline"><FolderKanban /><span><b>Licença sanitária: 50%</b>Travada: aguardando o alvará</span></div>
          <div className="floating-card secure"><Send /><span><b>CRQ: comunicar início</b>Aqua Pura Ambiental</span></div>
        </div>
      </section>

      <section className="dores" id="dores" aria-labelledby="dores-titulo">
        <div className="section-head">
          <span className="pill">A rotina do químico consultor</span>
          <h2 id="dores-titulo">RT, consultoria, licença, laudo: cada serviço tem prazo, etapa e valor.</h2>
          <p>Planilha, pasta de e-mail e uma conversa diferente para cada empresa não dão conta de várias frentes ao mesmo tempo. Veja o que mais pesa no dia a dia de quem atende vários clientes e o que o RTQuímico faz com cada coisa.</p>
        </div>
        <div className="dores-grade">
          {DORES.map(({ dor, solucao }) => (
            <article key={dor}>
              <h3><AlertTriangle size={18} /> {dor}</h3>
              <p><CheckCircle2 size={18} /> {solucao}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="vitrine" id="telas" aria-labelledby="telas-titulo">
        <div className="section-head">
          <span className="pill">As telas</span>
          <h2 id="telas-titulo">Veja como fica o seu dia a dia.</h2>
        </div>
        {TELAS.map((t, i) => (
          <article key={t.img} className={`vitrine-linha ${i % 2 ? "invertida" : ""}`}>
            <div className="vitrine-texto">
              <span className="vitrine-rotulo">{t.rotulo}</span>
              <h3>{t.titulo}</h3>
              <p>{t.texto}</p>
              <ul>{t.itens.map((x) => <li key={x}><CheckCircle2 size={17} /> {x}</li>)}</ul>
            </div>
            <Tela img={t.img} alt={`Tela ${t.rotulo} do RTQuímico`} />
          </article>
        ))}
        <article className="vitrine-celular">
          <div className="vitrine-texto">
            <span className="vitrine-rotulo">No celular</span>
            <h3>Veja onde parou cada serviço, de onde estiver.</h3>
            <p>O painel abre no navegador do celular. Confira a etapa, marque o que foi feito e registre a visita com a foto do rótulo, da FDS na parede ou do ponto de coleta, ainda dentro da empresa.</p>
          </div>
          <div className="celular-moldura"><img src="/telas/celular-servico.webp" alt="Serviço de licença sanitária no RTQuímico, no celular" loading="lazy" decoding="async" /></div>
        </article>
      </section>

      <HistoriaDoRT cta={<Link to={ROTA_CRIAR_CONTA} className="button primary large">Começar teste grátis <ArrowRight size={18} /></Link>} />

      <section className="features" id="recursos" aria-labelledby="recursos-titulo">
        <div className="section-head">
          <span className="pill">Recursos</span>
          <h2 id="recursos-titulo">Tudo o que vem no plano.</h2>
        </div>
        <div className="feature-grid">
          {RECURSOS.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <span className="feature-icon"><Icon size={22} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="pricing com-personalizado" id="planos" aria-labelledby="plano-titulo">
        <div className="pricing-copy">
          <span className="pill">Plano</span>
          <h2 id="plano-titulo">Um plano, sem surpresa.</h2>
          <p>Por escritório: quem assina é o titular e vale para a equipe toda. Feito para quem atende vários clientes ao mesmo tempo e não pode perder um prazo. Cancele quando quiser.</p>
        </div>
        <div className="pricing-cards">
          <div className="pricing-card" data-testid="plano-a-venda">
            <span>{ROTULO_PLANO[PLANO_A_VENDA]}</span>
            <p className="pricing-price">{PRECO_A_VENDA}<small>/mês</small></p>
            <ul>
              <li><CheckCircle2 size={17} /> Clientes e serviços sem limite, e {crq === 1 ? "a RT" : `as ${crq} RTs`} que o CRQ permite</li>
              <li><CheckCircle2 size={17} /> IA de cada cliente e da carteira</li>
              <li><CheckCircle2 size={17} /> Comunicação ao CRQ e alertas de vigência na Google Agenda</li>
              <li><CheckCircle2 size={17} /> Diário técnico com IA e anexos</li>
              <li><CheckCircle2 size={17} /> 15 POPs com fonte normativa e conformidade por empresa</li>
              <li><CheckCircle2 size={17} /> Radar regulatório com explicação por IA</li>
              <li><CheckCircle2 size={17} /> {limites.ia_pedidos_mes === null ? "IA sem limite de pedidos" : `${limites.ia_pedidos_mes} pedidos à IA por químico no mês`}</li>
              <li><CheckCircle2 size={17} /> Honorários, carnê-leão e guia do IR em PDF</li>
              <li><CheckCircle2 size={17} /> {limites.quimicos === null ? "Equipe: convide outros químicos do escritório" : `Equipe: até ${limites.quimicos} ${limites.quimicos === 1 ? "químico" : "químicos"} no escritório`}</li>
            </ul>
            <Link to={ROTA_CRIAR_CONTA} className="button primary full large">Começar 7 dias grátis</Link>
          </div>
          <div className="pricing-card personalizado" data-testid="plano-personalizado">
            <span>{ROTULO_PLANO.custom}</span>
            <p className="pricing-price sob-consulta">Sob consulta</p>
            <p className="pricing-sub">Para escritório com equipe maior ou que usa muito a IA.</p>
            <ul>
              <li><CheckCircle2 size={17} /> Equipe maior</li>
              <li><CheckCircle2 size={17} /> Mais pedidos à IA</li>
              <li><CheckCircle2 size={17} /> Tudo o que vem no {ROTULO_PLANO[PLANO_A_VENDA]}</li>
            </ul>
            <a className="button secondary full large" href={`mailto:${EMPRESA.contato}?subject=${encodeURIComponent("Plano Personalizado do RTQuímico")}`}>Falar com a gente</a>
          </div>
        </div>
      </section>

      <section className="faq" id="duvidas" aria-labelledby="duvidas-titulo">
        <div className="section-head">
          <span className="pill">Dúvidas</span>
          <h2 id="duvidas-titulo">Perguntas frequentes</h2>
        </div>
        <div className="faq-list">
          {duvidas(limites, crq).map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="landing-cta" aria-labelledby="cta-titulo">
        <span className="pill">7 dias grátis • sem cartão de crédito</span>
        <h2 id="cta-titulo">Cada cliente, cada serviço e cada prazo no mesmo lugar.</h2>
        <Link to={ROTA_CRIAR_CONTA} className="button light large">Criar minha conta <ArrowRight size={18} /></Link>
      </section>

      <SiteFooter />
    </div>
  );
}
