import { Clock3, Copy, Paperclip, Printer, Sparkles, Undo2, Upload } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Field, Modal } from "./primitives";
import { redigirDiario } from "../lib/ia";
import { textoComunicacao, type TipoComunicacao } from "../lib/comunicacao-crq";
import { cnpjBruto, cnpjValido, consultarCnpj, formatarCnpj, type DadosCnpj } from "../lib/cnpj";
import { camposEditaveis, mudancasRt, regrasEdicao, ROTULO_CAMPO, type CampoRt } from "../lib/edicao-rt";
import { lerReais } from "../lib/valor";
import { dataDaAtuacao, diaDoRegistro, paraCampoDataHora } from "../lib/diario";
import { formatDateTime } from "../lib/format";
import type { ActionInsertPayload, Cliente, Projeto, RT, RtInsertPayload, TechnicalAction } from "../types";

const hojeIso = () => new Date().toLocaleDateString("sv-SE");
const daquiUmAno = () => { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toLocaleDateString("sv-SE"); };

type Consulta = { estado: "parado" | "buscando" | "achou" | "nao-existe" | "indisponivel" | "invalido"; dados?: DadosCnpj };

// Os 21 conselhos regionais; a UF só onde é certa (os demais aparecem pelo número)
const CRQS: Array<[string, string]> = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"]
  .map((n) => [`CRQ-${n}`, ({ II: "Minas Gerais", III: "Rio de Janeiro", IV: "São Paulo" } as Record<string, string>)[n] ?? ""]);

/**
 * Cadastro e edição de RT. Com `rt`, edita: as regras por campo estão em lib/edicao-rt (RT encerrada só muda as
 * observações; depois da comunicação ao CRQ, empresa, CNPJ e regional pedem confirmação e as mudanças vão para o diário).
 */
const centavosEmTexto = (c: number | null | undefined) => (c == null ? "" : (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));

/** `aviso`: a conta da regra do CRQ, mostrada só no cadastro (o limite aparece aqui e na ficha da RT, não no painel). */
export function NewRtModal({ rt, cliente, proposta, aviso, onClose, onSave }: {
  rt?: RT; cliente?: Cliente | null;
  /** Proposta de RT aceita pelo cliente: o honorário vem dela e a RT ocupa o serviço da proposta */
  proposta?: { id: string; valor: number | null } | null;
  aviso?: string | null; onClose: () => void; onSave: (rt: RtInsertPayload) => void | Promise<void>;
}) {
  const editando = Boolean(rt);
  const [company, setCompany] = useState(rt?.empresa ?? (cliente ? cliente.nomeFantasia || cliente.nome : ""));
  const [cnpj, setCnpj] = useState(rt ? formatarCnpj(rt.cnpj ?? "") : cliente?.tipoDocumento === "cnpj" && cliente.documento ? formatarCnpj(cliente.documento) : "");
  const [honorario, setHonorario] = useState(centavosEmTexto(rt?.honorarioMensal ?? proposta?.valor));
  const leituraHonorario = lerReais(honorario, { obrigatorio: false, permitirZero: true });
  const [consulta, setConsulta] = useState<Consulta>({ estado: "parado" });
  const [documento, setDocumento] = useState<"TRT" | "ART" | "CRT">(rt?.documento ?? "TRT");
  const [numero, setNumero] = useState(rt?.numeroDocumento ?? "");
  const [regional, setRegional] = useState(rt?.regional ?? "CRQ-IV");
  const [salvando, setSalvando] = useState(false);
  const [inicio, setInicio] = useState(rt?.inicioIso ?? hojeIso());
  const [vigencia, setVigencia] = useState(rt?.vigenciaIso ?? daquiUmAno());
  const [observacoes, setObservacoes] = useState(rt?.observacoes ?? "");
  const [jaComunicada, setJaComunicada] = useState(false);
  const [confirmouSensivel, setConfirmouSensivel] = useState(false);
  const campoCnpj = useRef<HTMLInputElement>(null);

  const editaveis = new Set(rt ? camposEditaveis(rt) : (Object.keys(ROTULO_CAMPO) as CampoRt[]));
  const bloqueado = (campo: CampoRt) => !editaveis.has(campo);

  // CNPJ completo e válido: busca a empresa e preenche o nome (o químico pode trocar). Inválido barra o envio.
  const mudarCnpj = async (valor: string) => {
    const formatado = formatarCnpj(valor);
    setCnpj(formatado);
    const completo = cnpjBruto(formatado).length === 14;
    campoCnpj.current?.setCustomValidity(completo && !cnpjValido(formatado) ? "CNPJ inválido: confira os números (e as letras, no CNPJ novo)." : completo || !formatado ? "" : "CNPJ incompleto: são 14 caracteres.");
    if (!completo) { setConsulta({ estado: "parado" }); return; }
    if (!cnpjValido(formatado)) { setConsulta({ estado: "invalido" }); return; }
    setConsulta({ estado: "buscando" });
    try {
      const dados = await consultarCnpj(formatado);
      if (!dados) { setConsulta({ estado: "nao-existe" }); return; }
      setConsulta({ estado: "achou", dados });
      setCompany((atual) => atual || dados.nomeFantasia || dados.razaoSocial);
    } catch {
      setConsulta({ estado: "indisponivel" });
    }
  };

  const payload = (): RtInsertPayload => {
    const d = consulta.estado === "achou" ? consulta.dados : undefined;
    return {
      empresa: company.trim(),
      cnpj,
      documento,
      numero: numero.trim(),
      inicio,
      vigencia,
      regional,
      observacoes,
      jaComunicada: editando ? undefined : jaComunicada,
      clienteId: editando ? undefined : cliente?.id ?? null,
      propostaId: editando ? undefined : proposta?.id ?? null,
      honorarioMensal: leituraHonorario.ok && honorario.trim() ? Math.round(leituraHonorario.valor * 100) : null,
      empresaDados: d && { razaoSocial: d.razaoSocial, cnae: d.cnae, cnaeDescricao: d.cnaeDescricao, municipio: d.municipio, uf: d.uf },
    };
  };
  const mudancas = rt ? mudancasRt(rt, payload()) : [];
  const regras = rt ? regrasEdicao(rt, mudancas) : null;
  const precisaConfirmar = Boolean(regras?.sensiveis.length);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!company.trim() || !cnpj || !inicio || !vigencia || vigencia < inicio || salvando) return;
    // Na edição, um CNPJ antigo gravado antes da validação não impede corrigir os outros campos
    const cnpjMudou = !rt || cnpjBruto(rt.cnpj ?? "") !== cnpjBruto(cnpj);
    if (cnpjMudou && !bloqueado("cnpj") && !cnpjValido(cnpj)) { campoCnpj.current?.reportValidity(); return; }
    if (!leituraHonorario.ok) return;
    const honorarioMudou = (payload().honorarioMensal ?? null) !== (rt?.honorarioMensal ?? null);
    if (editando && !mudancas.length && !honorarioMudou) { onClose(); return; }
    if (precisaConfirmar && !confirmouSensivel) return;
    setSalvando(true);
    try { await onSave(payload()); } finally { setSalvando(false); }
  };
  const d = consulta.dados;
  const titulo = editando ? "Editar RT" : proposta ? "RT da proposta aceita" : "Nova RT";
  const subtitulo = !rt ? (proposta ? "Complete o documento e a vigência: a proposta vira a RT, e o prazo de 24 h para comunicar ao CRQ começa agora." : "Digite o CNPJ: a empresa é preenchida sozinha.")
    : rt.status === "Cancelada" ? "RT encerrada: só as observações podem mudar."
    : rt.crqInicioEm ? "O início já foi comunicado ao CRQ: as mudanças ficam registradas no diário técnico."
    : "O início ainda não foi comunicado ao CRQ: corrija o que precisar.";
  return (
    <Modal title={titulo} subtitle={subtitulo} onClose={onClose}>
      <form onSubmit={submit}>
        {!editando && aviso && <p className="pq-nota nova-rt-crq">{aviso}</p>}
        <div className="form-grid">
          <Field label="CNPJ"><input ref={campoCnpj} autoFocus={!editando} autoCapitalize="characters" value={cnpj} onChange={(event) => void mudarCnpj(event.target.value)} placeholder="00.000.000/0001-00" required disabled={bloqueado("cnpj")} /></Field>
          <Field label="Nome da empresa"><input value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Preenchido pelo CNPJ" required disabled={bloqueado("empresa")} /></Field>
          <div className={`cnpj-consulta ${consulta.estado}`} aria-live="polite">
            {consulta.estado === "buscando" && "Buscando a empresa na Receita..."}
            {consulta.estado === "invalido" && "Esse CNPJ não é válido. Confira os números."}
            {consulta.estado === "nao-existe" && "Não achei esse CNPJ na Receita. Confira os números."}
            {consulta.estado === "indisponivel" && "A consulta de CNPJ não respondeu agora. Preencha o nome da empresa à mão."}
            {consulta.estado === "achou" && d && (
              <>
                <b>{d.razaoSocial}</b>
                <span>
                  <i className={d.ativa ? "ativa" : "inativa"}>{d.ativa ? "Ativa" : `Status na Receita: ${d.situacao.toLowerCase()}`}</i>
                  {d.cnae && <> · CNAE {d.cnae}{d.cnaeDescricao ? ` ${d.cnaeDescricao}` : ""}</>}
                  {d.municipio && <> · {d.municipio}{d.uf ? `/${d.uf}` : ""}</>}
                </span>
                {!d.ativa && <small>Empresa sem status ativo na Receita: confirme antes de assumir a RT.</small>}
              </>
            )}
          </div>
          <Field label="Tipo de documento"><select value={documento} onChange={(event) => setDocumento(event.target.value as "TRT" | "ART" | "CRT")} disabled={bloqueado("documento")}><option>TRT</option><option>ART</option><option>CRT</option></select></Field>
          <Field label="Número do documento (opcional)"><input value={numero} onChange={(event) => setNumero(event.target.value)} placeholder="Ex.: TRT-2026-0182" disabled={bloqueado("numero")} /></Field>
          <Field label="Regional"><select value={regional} onChange={(event) => setRegional(event.target.value)} disabled={bloqueado("regional")}>{CRQS.map(([id, uf]) => <option key={id} value={id}>{uf ? `${id} • ${uf}` : id}</option>)}</select></Field>
          <Field label="Data de início"><input type="date" value={inicio} onChange={(event) => setInicio(event.target.value)} required disabled={bloqueado("inicio")} /></Field>
          {/* min: o navegador barra vigência antes do início e explica no próprio campo */}
          <Field label="Data de vigência"><input type="date" value={vigencia} min={inicio || undefined} onChange={(event) => setVigencia(event.target.value)} required disabled={bloqueado("vigencia")} /></Field>
        </div>
        <Field label="Honorário mensal (opcional)"><input inputMode="decimal" value={honorario} onChange={(event) => setHonorario(event.target.value)} placeholder="Ex.: 1.800,00" disabled={rt?.status === "Cancelada"} aria-invalid={!leituraHonorario.ok} /></Field>
        {!leituraHonorario.ok && <p className="campo-erro" role="alert">{leituraHonorario.erro}</p>}
        <Field label="Observações"><textarea rows={3} value={observacoes} onChange={(event) => setObservacoes(event.target.value)} placeholder="Informações complementares sobre o vínculo..." autoFocus={editando && rt?.status === "Cancelada"} /></Field>
        {!editando && (
          <label className="caixa-marcar">
            <input type="checkbox" checked={jaComunicada} onChange={(event) => setJaComunicada(event.target.checked)} />
            <span><b>O início desta RT já foi comunicado ao CRQ</b>Para RT que já estava em andamento: ela entra como Ativa e sem o alerta de 24 horas.</span>
          </label>
        )}
        {!editando && !jaComunicada && <div className="info-box"><Clock3 size={19} /><span><b>Lembrete automático</b>Ao salvar, criaremos um alerta para comunicação ao CRQ em até 24 horas.</span></div>}
        {regras?.avisoInicio && <div className="info-box alerta" role="note"><Clock3 size={19} /><span><b>A data de início mudou</b>O CRQ registrou a data antiga. Se a data comunicada estava errada, corrija também no CRQ.</span></div>}
        {precisaConfirmar && (
          <label className="caixa-marcar alerta">
            <input type="checkbox" checked={confirmouSensivel} onChange={(event) => setConfirmouSensivel(event.target.checked)} required />
            <span><b>O CRQ foi comunicado com os dados antigos</b>Você está mudando {regras!.sensiveis.map((m) => m.rotulo.toLowerCase()).join(", ")}. Confirmo que vou acertar isso também no CRQ, se for o caso.</span>
          </label>
        )}
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando}>{salvando ? (editando ? "Salvando..." : "Cadastrando...") : editando ? "Salvar alterações" : "Cadastrar RT"}</button></footer>
      </form>
    </Modal>
  );
}

const TIPOS_ANEXO = ["application/pdf", "image/jpeg", "image/png"];
const DEZ_MB = 10 * 1024 * 1024;

/** Evidências do diário (registro e correção): PDF, JPG ou PNG, até 10 MB cada, no máximo 10 arquivos */
function useAnexos() {
  const [arquivos, setArquivos] = useState<File[]>([]);
  const [erro, setErro] = useState("");
  const adicionar = (lista: FileList | null) => {
    const novos = Array.from(lista ?? []);
    const grande = novos.find((f) => f.size > DEZ_MB);
    const tipoErrado = novos.find((f) => !TIPOS_ANEXO.includes(f.type));
    setErro(grande ? `${grande.name} passa de 10 MB.` : tipoErrado ? `${tipoErrado.name}: use PDF, JPG ou PNG.` : "");
    setArquivos((atual) => [...atual, ...novos.filter((f) => f.size <= DEZ_MB && TIPOS_ANEXO.includes(f.type))].slice(0, 10));
  };
  const remover = (i: number) => setArquivos((atual) => atual.filter((_, k) => k !== i));
  return { arquivos, erro, adicionar, remover };
}

function CampoAnexos({ anexos }: { anexos: ReturnType<typeof useAnexos> }) {
  return (
    <>
      <label className="upload-zone">
        <Upload size={22} /><span><b>Adicionar fotos ou documentos</b><small>PDF, JPG ou PNG • até 10 MB cada</small></span>
        <input type="file" multiple accept="application/pdf,image/jpeg,image/png" className="sr-only" onChange={(event) => { anexos.adicionar(event.target.files); event.target.value = ""; }} />
      </label>
      {anexos.arquivos.length > 0 && (
        <ul className="anexos-lista">
          {anexos.arquivos.map((f, i) => <li key={`${f.name}-${i}`}><Paperclip size={14} /> {f.name} <small>{Math.ceil(f.size / 1024)} KB</small><button type="button" onClick={() => anexos.remover(i)} aria-label={`Remover ${f.name}`}>Remover</button></li>)}
        </ul>
      )}
      {anexos.erro && <p className="ia-diario-erro" role="alert">{anexos.erro}</p>}
    </>
  );
}

/**
 * Registro no diário: é o histórico do cliente. Escolhe o cliente e a que ele se refere (a RT, outro serviço ou só o
 * cliente). Sem clientes carregados (modo antigo), escolhe direto a RT.
 */
export function NewActionModal({ rts, clientes = [], projetos = [], inicial, onClose, onSave }: {
  rts: RT[];
  clientes?: Cliente[];
  projetos?: Projeto[];
  /** Já preenchido (ficha do cliente ou do serviço, ou "Registrar no diário" de um compromisso da Agenda) */
  inicial?: { clienteId?: string | null; projetoId?: string | null; rtId?: string | number | null; descricao?: string; categoria?: string; dataAtuacao?: string | null };
  onClose: () => void;
  onSave: (action: ActionInsertPayload) => void | Promise<void>;
}) {
  const [description, setDescription] = useState(inicial?.descricao ?? "");
  const porCliente = clientes.length > 0;
  const comRt = (id: string) => rts.some((rt) => rt.clienteId === id);
  const clientesDaLista = clientes.filter((c) => c.ativo || c.id === inicial?.clienteId || comRt(c.id));
  const [clienteId, setClienteId] = useState<string>(inicial?.clienteId ?? clientesDaLista.find((c) => comRt(c.id))?.id ?? clientesDaLista[0]?.id ?? "");
  const rtsDoCliente = rts.filter((rt) => rt.clienteId === clienteId);
  const projetosDoCliente = projetos.filter((p) => p.clienteId === clienteId && (p.status === "active" || p.id === inicial?.projetoId));
  const vinculoPadrao = (id: string) => inicial?.projetoId && id === inicial.clienteId ? `projeto:${inicial.projetoId}` : inicial?.rtId != null && id === inicial.clienteId ? `rt:${inicial.rtId}` : rts.find((rt) => rt.clienteId === id) ? `rt:${rts.find((rt) => rt.clienteId === id)!.id}` : "";
  const [vinculo, setVinculo] = useState(() => vinculoPadrao(clienteId));
  const [rtId, setRtId] = useState<string | number>(rts[0]?.id ?? "");
  const [category, setCategory] = useState(inicial?.categoria ?? "Visita técnica");
  const anexos = useAnexos();
  // Data da atuação (RTQ-23): começa agora (ou no compromisso que já passou); sem mexer, o banco grava a hora de salvar
  const [quando, setQuando] = useState(() => paraCampoDataHora(inicial?.dataAtuacao ? new Date(inicial.dataAtuacao) : new Date()));
  const [mexeuNaData, setMexeuNaData] = useState(Boolean(inicial?.dataAtuacao));
  const [erroData, setErroData] = useState("");
  const [ia, setIa] = useState<{ carregando: boolean; erro: string; original: string | null; avisos: string[]; restantes: number | null }>({ carregando: false, erro: "", original: null, avisos: [], restantes: null });
  const cliente = clientes.find((c) => c.id === clienteId);
  const rtDoVinculo = vinculo.startsWith("rt:") ? rts.find((rt) => String(rt.id) === vinculo.slice(3)) : undefined;
  const projetoDoVinculo = vinculo.startsWith("projeto:") ? projetos.find((p) => p.id === vinculo.slice(8)) : undefined;
  const selectedRt = porCliente ? rtDoVinculo : rts.find((rt) => String(rt.id) === String(rtId)) ?? rts[0];
  const empresa = porCliente ? (cliente ? cliente.nomeFantasia || cliente.nome : "") : selectedRt?.empresa ?? "";
  const pronto = porCliente ? Boolean(cliente) : Boolean(selectedRt);
  const [salvando, setSalvando] = useState(false);
  const trocarCliente = (id: string) => { setClienteId(id); setVinculo(vinculoPadrao(id)); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!description || !pronto || salvando) return;
    const data = mexeuNaData ? dataDaAtuacao(quando) : { ok: true as const, iso: null };
    if (!data.ok) { setErroData(data.erro); return; }
    setErroData("");
    const { arquivos } = anexos;
    setSalvando(true);
    try {
      await onSave(porCliente
        ? { rtId: rtDoVinculo?.id ?? null, clienteId, projetoId: projetoDoVinculo?.id ?? null, category, company: empresa, description, arquivos, dataAtuacao: data.iso }
        : { rtId: selectedRt!.id, category, company: empresa, description, arquivos, dataAtuacao: data.iso });
    } finally { setSalvando(false); }
  };
  // A anotação solta vira o registro formal; o original fica guardado para desfazer
  const redigir = async () => {
    if (!pronto || ia.carregando) return;
    setIa((atual) => ({ ...atual, carregando: true, erro: "" }));
    try {
      const r = await redigirDiario({ anotacao: description, empresa, categoria: category });
      setIa({ carregando: false, erro: "", original: description, avisos: r.avisos, restantes: r.restantes });
      setDescription(r.texto);
      setCategory(r.categoria);
    } catch (erro) {
      setIa((atual) => ({ ...atual, carregando: false, erro: erro instanceof Error ? erro.message : "Não consegui falar com a IA agora." }));
    }
  };
  const desfazer = () => {
    if (ia.original !== null) setDescription(ia.original);
    setIa({ carregando: false, erro: "", original: null, avisos: [], restantes: ia.restantes });
  };
  return (
    <Modal title="Registrar ação técnica" subtitle="Crie um registro claro, datado e vinculado à empresa." onClose={onClose}>
      <form onSubmit={submit}>
        <div className="form-grid">
          {porCliente ? (
            <>
              <Field label="Cliente"><select value={clienteId} onChange={(event) => trocarCliente(event.target.value)}>{clientesDaLista.map((c) => <option key={c.id} value={c.id}>{c.nomeFantasia || c.nome}</option>)}</select></Field>
              <Field label="Sobre">
                <select value={vinculo} onChange={(event) => setVinculo(event.target.value)}>
                  {rtsDoCliente.map((rt) => <option key={rt.id} value={`rt:${rt.id}`}>RT: {rt.documento} {rt.numeroDocumento ?? ""} ({rt.status})</option>)}
                  {projetosDoCliente.map((p) => <option key={p.id} value={`projeto:${p.id}`}>Serviço: {p.titulo}</option>)}
                  <option value="">Só o cliente (sem serviço)</option>
                </select>
              </Field>
            </>
          ) : (
            <Field label="Empresa"><select value={String(rtId)} onChange={(event) => setRtId(event.target.value)}>{rts.length ? rts.map((rt) => <option key={rt.id} value={String(rt.id)}>{rt.empresa}</option>) : <option value="">Cadastre uma RT primeiro (em Serviços)</option>}</select></Field>
          )}
          <Field label="Categoria"><select value={category} onChange={(event) => setCategory(event.target.value)}>{["Visita técnica", "Coleta", "Análise", "Laudo", "Orientação", "Outro"].map((name) => <option key={name}>{name}</option>)}</select></Field>
          <Field label="Data da atuação">
            <input type="datetime-local" value={quando} max={paraCampoDataHora(new Date())} required
              onChange={(event) => { setQuando(event.target.value); setMexeuNaData(true); setErroData(""); }} />
          </Field>
        </div>
        {erroData && <p className="ia-diario-erro" role="alert">{erroData}</p>}
        <Field label="Descrição da ação"><textarea autoFocus rows={6} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Descreva o que foi realizado, orientações fornecidas e decisões tomadas. Pode ser em tópicos: a IA organiza." required /></Field>
        <div className="ia-diario">
          <button type="button" className="button secondary" onClick={redigir} disabled={ia.carregando || !pronto || description.trim().length < 10}><Sparkles size={16} /> {ia.carregando ? "Redigindo..." : ia.original === null ? "Redigir com IA" : "Redigir de novo"}</button>
          {ia.original !== null && <button type="button" className="button ghost" onClick={desfazer}><Undo2 size={16} /> Voltar ao meu texto</button>}
          {ia.restantes !== null && <small>{ia.restantes} {ia.restantes === 1 ? "rascunho restante" : "rascunhos restantes"} este mês</small>}
          {!ia.carregando && ia.original === null && (!pronto || description.trim().length < 10) && (
            <small className="ia-diario-falta">{!pronto ? (porCliente ? "Escolha o cliente para a IA redigir." : "Escolha a empresa para a IA redigir.") : "Escreva a anotação (pelo menos 10 letras) e a IA transforma no registro."}</small>
          )}
        </div>
        {ia.erro && <p className="ia-diario-erro" role="alert">{ia.erro}</p>}
        {ia.original !== null && (
          <div className="ia-diario-aviso" role="status">
            <b>Rascunho da IA: revise antes de salvar.</b> O registro é seu e vale como prova da sua atuação; confira se nada foi acrescentado.
            {ia.avisos.length > 0 && <ul>{ia.avisos.map((a) => <li key={a}>{a}</li>)}</ul>}
          </div>
        )}
        <CampoAnexos anexos={anexos} />
        <p className="aviso-definitivo" role="note">Depois de salvo, o registro não pode ser alterado nem apagado: ele é a prova da sua atuação técnica. Se errar, você acrescenta uma correção. Confira antes de salvar.</p>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando || !pronto}>{salvando ? "Salvando..." : "Salvar no diário"}</button></footer>
      </form>
    </Modal>
  );
}

/**
 * Correção de um registro do diário (adendo, RTQ-20): o original não muda; a correção é um registro novo, ligado a
 * ele, com a data de agora. Cliente, RT, serviço e categoria vêm do original (o banco garante).
 */
export function CorrecaoModal({ original, onClose, onSave }: {
  original: TechnicalAction;
  onClose: () => void;
  onSave: (correcao: ActionInsertPayload) => void | Promise<void>;
}) {
  const [texto, setTexto] = useState("");
  const anexos = useAnexos();
  const [salvando, setSalvando] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!texto.trim() || salvando) return;
    setSalvando(true);
    try {
      await onSave({
        corrigeId: String(original.id), clienteId: original.clienteId ?? null, rtId: original.rtId ?? null, projetoId: original.projetoId ?? null,
        category: original.category, company: original.company, description: texto.trim(), arquivos: anexos.arquivos,
      });
    } finally { setSalvando(false); }
  };
  return (
    <Modal title="Acrescentar correção" subtitle={`Ao registro de ${diaDoRegistro(original.dataIso)}. O original continua como está; a correção fica logo abaixo dele, com a data de hoje.`} onClose={onClose}>
      <form onSubmit={submit}>
        <figure className="correcao-original">
          <figcaption>{original.category} · {original.company} · {original.dataIso ? formatDateTime(original.dataIso) : original.date}</figcaption>
          <blockquote>{original.description}</blockquote>
        </figure>
        <Field label="Correção"><textarea autoFocus rows={5} value={texto} onChange={(event) => setTexto(event.target.value)} placeholder="O que estava errado ou faltou, e o que vale. Ex.: a DBO certa é 28 mg/L, não 38 mg/L." required /></Field>
        <CampoAnexos anexos={anexos} />
        <p className="aviso-definitivo" role="note">A correção também vale como prova: depois de salva, não pode ser alterada nem apagada.</p>
        <footer><button type="button" className="button ghost" onClick={onClose}>Cancelar</button><button className="button primary" disabled={salvando || !texto.trim()}>{salvando ? "Salvando..." : "Salvar correção"}</button></footer>
      </form>
    </Modal>
  );
}

/** Comunicação de início ou encerramento ao CRQ: texto pronto para copiar ou imprimir e o registro de que foi feita. */
export function ComunicacaoModal({ rt, quimico, tipoInicial, onClose, onFeita }: {
  rt: RT;
  quimico: { nome: string; crq: string | null };
  tipoInicial: TipoComunicacao;
  onClose: () => void;
  onFeita: (dados: { tipo: TipoComunicacao; protocolo: string; data: string }) => Promise<void>;
}) {
  const [tipo, setTipo] = useState<TipoComunicacao>(tipoInicial);
  const [dataEncerramento, setDataEncerramento] = useState(hojeIso);
  const [protocolo, setProtocolo] = useState("");
  const [salvando, setSalvando] = useState(false);
  const texto = textoComunicacao({
    tipo, quimico, regional: rt.regional, dataEncerramento,
    empresa: { nome: rt.empresa, razaoSocial: rt.razaoSocial ?? null, cnpj: rt.cnpj, cidade: rt.cidade ?? null, uf: rt.uf ?? null },
    documento: { tipo: rt.documento, numero: rt.numero, inicio: rt.inicio, vigencia: rt.vigencia },
  });
  const [editado, setEditado] = useState<string | null>(null);
  const final = editado ?? texto;

  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(final); setCopiado(true); } catch { setCopiado(false); }
  };
  const imprimir = () => {
    const janela = window.open("", "_blank");
    if (!janela) return;
    janela.document.title = `Comunicação ao CRQ - ${rt.empresa}`;
    const pre = janela.document.createElement("pre");
    pre.textContent = final;
    pre.style.cssText = "font: 14px/1.6 Georgia, serif; white-space: pre-wrap; max-width: 680px; margin: 48px auto;";
    janela.document.body.appendChild(pre);
    janela.print();
  };
  const feita = async () => {
    setSalvando(true);
    try { await onFeita({ tipo, protocolo: protocolo.trim(), data: tipo === "encerramento" ? dataEncerramento : hojeIso() }); } finally { setSalvando(false); }
  };

  return (
    <Modal title="Comunicação ao CRQ" subtitle={`${rt.empresa} · ${rt.documento} ${rt.numero}`} onClose={onClose}>
      <div className="form-grid">
        <Field label="O que comunicar">
          <select value={tipo} onChange={(e) => { setTipo(e.target.value as TipoComunicacao); setEditado(null); }}>
            <option value="inicio">Início da responsabilidade técnica</option>
            <option value="encerramento">Encerramento da responsabilidade técnica</option>
          </select>
        </Field>
        {tipo === "encerramento" && <Field label="Data do encerramento"><input type="date" value={dataEncerramento} onChange={(e) => { setDataEncerramento(e.target.value); setEditado(null); }} /></Field>}
      </div>
      <Field label="Texto (revise e ajuste se precisar)"><textarea className="editor" rows={14} value={final} onChange={(e) => setEditado(e.target.value)} /></Field>
      <div className="ia-diario">
        <button type="button" className="button secondary" onClick={copiar}><Copy size={16} /> {copiado ? "Copiado" : "Copiar texto"}</button>
        <button type="button" className="button ghost" onClick={imprimir}><Printer size={16} /> Imprimir</button>
      </div>
      <p className="form-hint comunicacao-dica">Envie pelo canal do seu CRQ (serviços online ou protocolo). Depois, informe o protocolo e marque como comunicada: o alerta fecha e o registro vai para o diário técnico.</p>
      <div className="form-grid">
        <Field label="Número do protocolo (opcional)"><input value={protocolo} onChange={(e) => setProtocolo(e.target.value)} placeholder="Ex.: 2026/123456" /></Field>
      </div>
      <footer><button type="button" className="button ghost" onClick={onClose}>Fechar</button><button type="button" className="button primary" onClick={feita} disabled={salvando}>{salvando ? "Registrando..." : "Marcar como comunicada"}</button></footer>
    </Modal>
  );
}
