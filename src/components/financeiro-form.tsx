// Formulário de lançamento do Financeiro: serve para "Novo honorário", "Nova despesa" e "Editar" (mesmos campos).
import { AlertTriangle, ScanText } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Field, Modal } from "./primitives";
import { lerReais, lerRetido } from "../lib/valor";
import { formatarDocumento, nomeCliente } from "../lib/portal";
import { CATEGORIAS, hojeIso, type Lancamento } from "../lib/financeiro";
import type { Cliente, Projeto, RT } from "../types";

export type DadosLancamento = Omit<Lancamento, "id" | "comprovante">;

/** A que o honorário se refere, para o cliente escolhido: a RT, outro serviço dele ou um serviço avulso. */
const referenciaPadrao = (clienteId: string, rts: RT[], projetos: Projeto[]) => {
  const rt = rts.find((r) => r.clienteId === clienteId && (r.status === "Ativa" || r.status === "Pendente")) ?? rts.find((r) => r.clienteId === clienteId);
  if (rt) return `rt:${rt.id}`;
  const p = projetos.find((x) => x.clienteId === clienteId && x.status === "active") ?? projetos.find((x) => x.clienteId === clienteId);
  return p ? `projeto:${p.id}` : "avulso";
};

/** A referência de um lançamento que já existe (RT, serviço ou avulso). */
const referenciaDe = (l: Lancamento) => (l.rtId ? `rt:${l.rtId}` : l.projetoId ? `projeto:${l.projetoId}` : "avulso");

const numeroBr = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2 });

export function FormularioLancamento({ kind, inicial, aviso, rts, clientes, projetos, onClose, onSave }: {
  kind: Lancamento["kind"];
  /** Presente = edição do lançamento; ausente = lançamento novo */
  inicial?: Lancamento;
  /** Edição de lançamento recebido ou pago em mês anterior: o que muda no carnê-leão e no IR (avisoMesAnterior) */
  aviso?: string | null;
  rts: RT[];
  clientes: Cliente[];
  projetos: Projeto[];
  onClose: () => void;
  /** `tirarComprovante`: na edição da despesa, tirar o comprovante sem pôr outro */
  onSave: (l: DadosLancamento, arquivo: File | null, tirarComprovante?: boolean) => Promise<void>;
}) {
  const receita = kind === "receita";
  const edicao = Boolean(inicial);
  // Ao editar, o cliente do lançamento continua na lista mesmo que tenha sido desativado depois
  const ativos = useMemo(
    () => [...clientes].filter((c) => c.ativo || c.id === inicial?.clienteId).sort((a, b) => nomeCliente(a).localeCompare(nomeCliente(b), "pt-BR")),
    [clientes, inicial?.clienteId],
  );
  const clienteInicial = inicial ? (inicial.clienteId && ativos.some((c) => c.id === inicial.clienteId) ? inicial.clienteId : "outro") : ativos[0]?.id ?? "outro";
  const [clienteId, setClienteId] = useState<string>(clienteInicial);
  const [referente, setReferente] = useState<string>(() => (inicial ? referenciaDe(inicial) : ativos[0] ? referenciaPadrao(ativos[0].id, rts, projetos) : "avulso"));
  const [payerType, setPayerType] = useState<"pf" | "pj">(() => inicial?.payerType ?? (ativos[0]?.tipoDocumento === "cpf" ? "pf" : ativos[0] ? "pj" : "pf"));
  const [categoria, setCategoria] = useState(inicial?.category && CATEGORIAS[inicial.category] ? inicial.category : "anuidade_crq");
  const [dedutivel, setDedutivel] = useState(inicial && !receita ? inicial.deductible : true);
  const [salvando, setSalvando] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [foto, setFoto] = useState<File | null>(null);
  const [ocr, setOcr] = useState<{ lendo: boolean; mensagem: string }>({ lendo: false, mensagem: "" });
  const [erros, setErros] = useState<{ valor?: string; retido?: string }>({});

  // Foto do comprovante → OCR no navegador → preenche os campos (o químico confere antes de salvar)
  const lerFoto = async () => {
    if (!foto || !formRef.current) return;
    setOcr({ lendo: true, mensagem: "" });
    try {
      const { lerComprovante, ocrDaImagem } = await import("../lib/ocr-comprovante");
      const dados = lerComprovante(await ocrDaImagem(foto));
      const campo = (nome: string) => formRef.current!.elements.namedItem(nome) as HTMLInputElement | null;
      const achados: string[] = [];
      if (dados.valor !== null && campo("valor")) { campo("valor")!.value = numeroBr(dados.valor); achados.push("valor"); }
      if (dados.data && campo("data")) { campo("data")!.value = dados.data; achados.push("data"); }
      if (dados.descricao && campo("descricao") && !campo("descricao")!.value) { campo("descricao")!.value = dados.descricao; achados.push("descrição"); }
      if (dados.categoria && CATEGORIAS[dados.categoria]) { setCategoria(dados.categoria); setDedutivel(CATEGORIAS[dados.categoria].dedutivel); achados.push("categoria"); }
      setOcr({ lendo: false, mensagem: achados.length ? `Preenchido pela foto: ${achados.join(", ")}. Confira antes de salvar.` : "Não consegui ler valores nesta foto. Preencha à mão." });
    } catch (erro) {
      console.error(erro);
      setOcr({ lendo: false, mensagem: "Não consegui ler a foto agora (a leitura precisa de internet na primeira vez). Preencha à mão." });
    }
  };
  const cliente = ativos.find((c) => c.id === clienteId);
  const rtsDoCliente = cliente ? rts.filter((r) => r.clienteId === cliente.id) : [];
  const projetosDoCliente = cliente ? [...projetos.filter((p) => p.clienteId === cliente.id)].sort((a, b) => Number(a.status !== "active") - Number(b.status !== "active")) : [];
  const rt = referente.startsWith("rt:") ? rtsDoCliente.find((r) => `rt:${r.id}` === referente) : undefined;
  const projeto = referente.startsWith("projeto:") ? projetosDoCliente.find((p) => `projeto:${p.id}` === referente) : undefined;
  const trocarCliente = (id: string) => {
    setClienteId(id);
    const c = ativos.find((x) => x.id === id);
    if (c) { setPayerType(c.tipoDocumento === "cpf" ? "pf" : "pj"); setReferente(referenciaPadrao(id, rts, projetos)); }
  };
  const descricaoPadrao = rt ? "Honorários de RT" : projeto ? `${projeto.recorrente ? "Mensalidade" : "Serviço"}: ${projeto.titulo}` : "Serviço avulso";

  const enviar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    const texto = (c: string) => String(f.get(c) ?? "").trim();
    const lido = lerReais(texto("valor"));
    const retido = receita && payerType === "pj" ? lerRetido(texto("retido"), lido.ok ? lido.valor : Infinity) : { ok: true as const, valor: 0 };
    setErros({ valor: lido.ok ? undefined : lido.erro, retido: retido.ok ? undefined : retido.erro });
    if (!lido.ok || !retido.ok) {
      (event.currentTarget.elements.namedItem(lido.ok ? "retido" : "valor") as HTMLInputElement | null)?.focus();
      return;
    }
    const valor = lido.valor;
    const data = texto("data");
    const arquivo = f.get("comprovante");
    // Novo: a caixa "Já recebi" usa o vencimento como data. Edição: o campo "Recebido em" traz a data (vazio = ainda não recebeu).
    const pagoEm = !receita ? data : edicao ? texto("recebido-em") || null : f.get("recebido") ? data : null;
    // A RT que continua a mesma mantém o serviço que o banco ligou a ela; trocar de RT deixa o banco ligar de novo
    const projetoId = receita ? (projeto?.id ?? (rt && inicial?.rtId === String(rt.id) ? inicial.projetoId ?? null : null)) : null;
    setSalvando(true);
    try {
      await onSave({
        kind,
        rtId: receita && rt ? String(rt.id) : null,
        clienteId: receita && cliente ? cliente.id : null,
        projetoId,
        payerType: receita ? payerType : null,
        payerName: receita ? (cliente ? cliente.nome : texto("pagador") || null) : null,
        payerDocument: receita ? (cliente ? (cliente.documento ? formatarDocumento(cliente.documento) : null) : texto("documento") || null) : null,
        category: receita ? null : categoria,
        deductible: receita ? false : dedutivel,
        description: texto("descricao") || (receita ? descricaoPadrao : CATEGORIAS[categoria].rotulo),
        valor,
        retido: retido.valor,
        vencimento: data,
        pagoEm,
      }, arquivo instanceof File && arquivo.size > 0 ? arquivo : null, f.get("tirar-comprovante") === "on");
    } finally {
      setSalvando(false);
    }
  };

  const titulo = receita ? (edicao ? "Editar honorário" : "Novo honorário") : edicao ? "Editar despesa" : "Nova despesa";
  const subtitulo = edicao
    ? "Corrija o que mudou e salve"
    : receita ? "O que um cliente paga (ou vai pagar): a RT, um serviço recorrente ou um não recorrente" : "Gasto da atividade, com o comprovante para o livro-caixa";

  return (
    <Modal title={titulo} subtitle={subtitulo} onClose={onClose}>
      <form ref={formRef} onSubmit={enviar}>
        {aviso && <div className="info-box alerta" role="note"><AlertTriangle size={19} /><span><b>Isso muda um mês que já passou</b>{aviso}</span></div>}
        <div className="form-grid">
          {receita ? (
            <>
              <Field label="Cliente">
                <select value={clienteId} onChange={(e) => trocarCliente(e.target.value)}>
                  {ativos.map((c) => <option key={c.id} value={c.id}>{nomeCliente(c)}</option>)}
                  <option value="outro">Outro pagador (sem cadastro)</option>
                </select>
              </Field>
              {cliente && (
                <Field label="Referente a">
                  <select value={referente} onChange={(e) => setReferente(e.target.value)}>
                    {rtsDoCliente.map((r) => <option key={r.id} value={`rt:${r.id}`}>RT {r.numero.toUpperCase().startsWith(r.documento) ? r.numero : `${r.documento} ${r.numero}`} (recorrente)</option>)}
                    {projetosDoCliente.map((p) => <option key={p.id} value={`projeto:${p.id}`}>{p.titulo}{p.recorrente ? " (recorrente)" : ""}{p.status === "active" ? "" : p.status === "done" ? (p.recorrente ? " (encerrado)" : " (concluído)") : " (cancelado)"}</option>)}
                    <option value="avulso">Outro serviço deste cliente</option>
                  </select>
                </Field>
              )}
              <Field label="Quem paga">
                <select value={payerType} onChange={(e) => setPayerType(e.target.value as "pf" | "pj")}>
                  <option value="pj">Empresa (CNPJ)</option>
                  <option value="pf">Pessoa física (CPF)</option>
                </select>
              </Field>
              {!cliente && <Field label="Nome do pagador"><input name="pagador" required placeholder="Ex.: Sítio Boa Água" defaultValue={inicial?.payerName ?? ""} /></Field>}
              {!cliente && <Field label={payerType === "pj" ? "CNPJ" : "CPF"}><input name="documento" inputMode="numeric" defaultValue={inicial?.payerDocument ?? ""} /></Field>}
              <Field label="Descrição"><input name="descricao" placeholder={descricaoPadrao} defaultValue={inicial?.description ?? ""} /></Field>
              <Field label="Valor (R$)"><input name="valor" required inputMode="decimal" defaultValue={inicial ? numeroBr(inicial.valor) : undefined} placeholder={rt?.honorarioMensal ? numeroBr(rt.honorarioMensal / 100) : projeto?.valor ? numeroBr(projeto.valor / 100) : "1.500,00"} aria-invalid={Boolean(erros.valor)} aria-describedby={erros.valor ? "erro-valor" : undefined} onInput={() => erros.valor && setErros((e) => ({ ...e, valor: undefined }))} />{erros.valor && <small className="campo-erro" role="alert" id="erro-valor">{erros.valor}</small>}</Field>
              <Field label="Vencimento"><input name="data" type="date" required defaultValue={inicial?.vencimento ?? hojeIso()} /></Field>
              {payerType === "pj" && <Field label="IR retido pela empresa (R$)"><input name="retido" inputMode="decimal" placeholder="0,00" defaultValue={inicial && inicial.retido > 0 ? numeroBr(inicial.retido) : undefined} aria-invalid={Boolean(erros.retido)} aria-describedby={erros.retido ? "erro-retido" : undefined} onInput={() => erros.retido && setErros((e) => ({ ...e, retido: undefined }))} />{erros.retido && <small className="campo-erro" role="alert" id="erro-retido">{erros.retido}</small>}</Field>}
              {edicao
                ? <Field label="Recebido em (deixe vazio se ainda não recebeu)"><input name="recebido-em" type="date" max={hojeIso()} defaultValue={inicial?.pagoEm ?? ""} /></Field>
                : <label className="check-row"><input type="checkbox" name="recebido" /> Já recebi este valor</label>}
            </>
          ) : (
            <>
              <Field label="Categoria">
                <select value={categoria} onChange={(e) => { setCategoria(e.target.value); setDedutivel(CATEGORIAS[e.target.value].dedutivel); }}>
                  {Object.entries(CATEGORIAS).map(([id, c]) => <option key={id} value={id}>{c.rotulo}</option>)}
                </select>
              </Field>
              <Field label="Descrição"><input name="descricao" placeholder={CATEGORIAS[categoria].rotulo} defaultValue={inicial?.description ?? ""} /></Field>
              <Field label="Valor (R$)"><input name="valor" required inputMode="decimal" placeholder="450,00" defaultValue={inicial ? numeroBr(inicial.valor) : undefined} aria-invalid={Boolean(erros.valor)} aria-describedby={erros.valor ? "erro-valor" : undefined} onInput={() => erros.valor && setErros((e) => ({ ...e, valor: undefined }))} />{erros.valor && <small className="campo-erro" role="alert" id="erro-valor">{erros.valor}</small>}</Field>
              <Field label="Data do pagamento"><input name="data" type="date" required defaultValue={inicial ? inicial.pagoEm ?? inicial.vencimento : hojeIso()} /></Field>
              <Field label={inicial?.comprovante ? "Trocar o comprovante" : "Comprovante"}><input name="comprovante" type="file" accept="image/*,application/pdf" onChange={(e) => { const f = e.target.files?.[0] ?? null; setFoto(f && f.type.startsWith("image/") ? f : null); setOcr({ lendo: false, mensagem: "" }); }} /></Field>
              {inicial?.comprovante && <label className="check-row"><input type="checkbox" name="tirar-comprovante" /> Tirar o comprovante (sem pôr outro)</label>}
              {foto && (
                <div className="ocr-linha">
                  <button type="button" className="button secondary" onClick={() => void lerFoto()} disabled={ocr.lendo}><ScanText size={16} /> {ocr.lendo ? "Lendo a foto..." : "Ler valores da foto"}</button>
                  <small>Lê valor, data e o tipo do gasto na foto do comprovante.</small>
                </div>
              )}
              {ocr.mensagem && <p className="form-hint ocr-mensagem" role="status">{ocr.mensagem}</p>}
              <label className="check-row"><input type="checkbox" checked={dedutivel} onChange={(e) => setDedutivel(e.target.checked)} /> Dedutível no livro-caixa</label>
              <p className="form-hint">Entra no livro-caixa o gasto necessário à atividade, pago e com comprovante. Deslocamento não entra. Na dúvida, confirme com o contador.</p>
            </>
          )}
        </div>
        <footer>
          <button type="button" className="button ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button primary" disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</button>
        </footer>
      </form>
    </Modal>
  );
}
