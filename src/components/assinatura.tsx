import { CheckCircle2, CreditCard, RefreshCw } from "lucide-react";
import { PanelHeader } from "./primitives";
import { checkoutUrl, linkCheckout, nomeSituacao, situacao, type Assinatura as DadosAssinatura } from "../lib/assinatura";
import { EMPRESA } from "../lib/legal";
import { LIMITES_INICIAIS, type MeusLimites } from "../lib/limites";
import { PLANO_A_VENDA, PRECO_A_VENDA, ROTULO_PLANO, textoCrq, textoLimite } from "../../supabase/functions/_shared/planos";

const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

// O que o plano traz: os limites vêm do plano do escritório (configurados pela gestão), o resto vale para todos
const incluiNoPlano = (l: MeusLimites) => [
  "Clientes e serviços sem limite: RT, consultoria, licença sanitária, AFE, parecer, FDS e o que mais você atender, recorrentes ou não",
  `${textoCrq(l.crq_empresas)}, com alertas de vencimento e comunicação ao CRQ`,
  textoLimite("quimicos", l.quimicos),
  "Diário técnico com evidências e relatório em PDF",
  "Financeiro com carnê-leão e guia do imposto de renda",
  `Radar regulatório e IA que conhece cada cliente, no diário, nos POPs e no radar (${minuscula(textoLimite("ia_pedidos_mes", l.ia_pedidos_mes))})`,
  "Google Agenda",
];

/** Assinatura do escritório: o titular assina pela Kiwify; quem é da equipe só vê a situação. */
export function Assinatura({ assinatura, limites = LIMITES_INICIAIS, titular, email, tenantId, onAtualizar }: {
  assinatura: DadosAssinatura | null;
  /** Plano e limites do escritório (rpc meus_limites) */
  limites?: MeusLimites;
  titular: boolean;
  email: string | null;
  tenantId?: string;
  onAtualizar: () => void;
}) {
  const s = situacao(assinatura);
  // Preço da Kiwify só no plano vendido no site; Personalizado e cobrança manual têm valor combinado com a gestão
  const precoDoSite = limites.plano === PLANO_A_VENDA && !limites.cobranca_manual;
  const ativa = assinatura?.status === "active" && s.liberado;
  const fimTeste = assinatura?.trialEndsAt ? new Date(assinatura.trialEndsAt).toLocaleDateString("pt-BR") : null;
  const pagoAte = assinatura?.paidUntil ? new Date(assinatura.paidUntil).toLocaleDateString("pt-BR") : null;

  return (
    <section className="assinatura-grid">
      <article className={`panel assinatura-status ${s.liberado ? "" : "bloqueada"}`}>
        <PanelHeader title="Situação do escritório" subtitle={s.mensagem || "Uso liberado."} />
        <dl className="fin-calc assinatura-dados">
          <div><dt>Situação</dt><dd>{nomeSituacao(assinatura)}</dd></div>
          {assinatura?.status === "trial" && fimTeste && <div><dt>Teste grátis até</dt><dd>{fimTeste}</dd></div>}
          {pagoAte && assinatura?.status !== "trial" && <div><dt>Pago até</dt><dd>{pagoAte}</dd></div>}
        </dl>
        {!s.liberado && <p className="fin-aviso">Seus dados continuam guardados. Assim que o pagamento for confirmado, o acesso volta inteiro.</p>}
        {titular ? (
          limites.cobranca_manual ? (
            <p className="form-hint" data-testid="cobranca-manual">A cobrança do seu escritório é combinada direto com o RTQuímico, fora da Kiwify. Dúvidas sobre pagamento: {EMPRESA.contato}.</p>
          ) : checkoutUrl && tenantId ? (
            <div className="assinatura-acoes">
              {!ativa && <a className="button primary large" href={linkCheckout(checkoutUrl, email, tenantId)} target="_blank" rel="noopener noreferrer"><CreditCard size={18} /> Assinar por {PRECO_A_VENDA}/mês</a>}
              <button className="button secondary" onClick={onAtualizar}><RefreshCw size={16} /> Já paguei, atualizar</button>
            </div>
          ) : assinatura?.status === "paused"
            ? <p className="form-hint">Para reativar, fale com o suporte do RTQuímico pelo e-mail {EMPRESA.contato}.</p>
            : <p className="form-hint">A assinatura ainda não está aberta: o uso do RTQuímico está liberado.</p>
        ) : <p className="form-hint">Quem assina é o titular do escritório. Se o acesso estiver bloqueado, fale com ele.</p>}
        {titular && checkoutUrl && !limites.cobranca_manual && <p className="form-hint">O pagamento é feito na Kiwify (cartão, Pix ou boleto). A confirmação chega aqui sozinha em alguns minutos; depois clique em "Já paguei, atualizar".</p>}
      </article>
      <article className="panel assinatura-plano">
        <span className="category">PLANO {(ROTULO_PLANO[limites.plano] ?? limites.plano).toUpperCase()}</span>
        {precoDoSite ? <p className="pricing-price">{PRECO_A_VENDA}<small>/mês</small></p> : <p className="form-hint">Valor combinado com o RTQuímico.</p>}
        <ul>{incluiNoPlano(limites).map((i) => <li key={i}><CheckCircle2 size={17} /> {i}</li>)}</ul>
      </article>
    </section>
  );
}
