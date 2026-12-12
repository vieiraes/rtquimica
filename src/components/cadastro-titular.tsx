import { type FormEvent, useEffect, useState } from "react";
import { Field, PanelHeader } from "./primitives";
import { supabase } from "../lib/supabase";
import { consultarCnpj, cnpjValido, formatarCnpj } from "../lib/cnpj";
import {
  cadastroCompleto, consultarCep, deLinha, formatarCep, formatarCpf, FORM_TITULAR_VAZIO, paraLinha, validarTitular,
  type FormTitular, type LinhaTitular,
} from "../lib/cadastro-titular";

const CAMPOS = "person_kind, document, legal_name, trade_name, municipal_registration, legal_rep_name, legal_rep_cpf, postal_code, street, number, complement, district, city, state";

/**
 * Cadastro do titular do escritório (KYC, RTQ-75). Só o titular vê (o banco também só deixa ele ler e gravar).
 * Tudo opcional por enquanto: nada aqui bloqueia o uso da plataforma.
 */
export function CadastroTitular({ tenantId, regime, showToast }: { tenantId: string | null | undefined; regime: "pf" | "pj" | null; showToast: (m: string) => void }) {
  const [form, setForm] = useState<FormTitular | null>(supabase ? null : { ...FORM_TITULAR_VAZIO, tipo: regime ?? "" });
  const [salvo, setSalvo] = useState<Partial<LinhaTitular> | null>(null);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!supabase || !tenantId) return;
    void supabase.from("tenant_kyc").select(CAMPOS).eq("tenant_id", tenantId).maybeSingle().then(({ data, error }) => {
      if (error) console.error(error);
      const linha = (data ?? null) as Partial<LinhaTitular> | null;
      setSalvo(linha);
      const f = deLinha(linha);
      setForm(linha?.person_kind ? f : { ...f, tipo: regime ?? "" });
    });
  }, [tenantId, regime]);

  if (!form) return <section className="panel settings-form cadastro-titular"><PanelHeader title="Dados de cadastro" subtitle="Carregando..." /></section>;

  const mudar = (campo: keyof FormTitular, valor: string) => setForm((f) => (f ? { ...f, [campo]: valor } : f));
  const pj = form.tipo === "pj";

  const mudarDocumento = async (valor: string) => {
    if (!pj) { mudar("documento", formatarCpf(valor)); return; }
    const f = formatarCnpj(valor);
    mudar("documento", f);
    if (f.replace(/[^0-9A-Za-z]/g, "").length !== 14) { setAviso(""); return; }
    if (!cnpjValido(f)) { setAviso("Esse CNPJ não é válido. Confira os números."); return; }
    setAviso("Buscando a empresa na Receita...");
    try {
      const d = await consultarCnpj(f);
      if (!d) { setAviso("Não achei esse CNPJ na Receita. Preencha à mão."); return; }
      setAviso(`Achei: ${d.razaoSocial}`);
      const e = d.endereco;
      setForm((atual) => atual && ({
        ...atual,
        razaoSocial: atual.razaoSocial || d.razaoSocial,
        nomeFantasia: atual.nomeFantasia || d.nomeFantasia || "",
        cep: atual.cep || (e ? formatarCep(e.cep) : ""),
        logradouro: atual.logradouro || e?.logradouro || "",
        numero: atual.numero || e?.numero || "",
        complemento: atual.complemento || e?.complemento || "",
        bairro: atual.bairro || e?.bairro || "",
        cidade: atual.cidade || d.municipio || "",
        uf: atual.uf || d.uf || "",
      }));
    } catch {
      setAviso("A consulta de CNPJ não respondeu agora. Preencha à mão.");
    }
  };

  const mudarCep = async (valor: string) => {
    const cep = formatarCep(valor);
    mudar("cep", cep);
    if (cep.length !== 9) return;
    setAviso("Buscando o endereço do CEP...");
    try {
      const e = await consultarCep(cep);
      if (!e) { setAviso("Não achei esse CEP. Preencha o endereço à mão."); return; }
      setAviso("");
      setForm((atual) => atual && ({
        ...atual,
        logradouro: e.logradouro ?? atual.logradouro,
        bairro: e.bairro ?? atual.bairro,
        cidade: e.cidade ?? atual.cidade,
        uf: e.uf ?? atual.uf,
      }));
    } catch {
      setAviso("A consulta de CEP não respondeu agora. Preencha o endereço à mão.");
    }
  };

  const salvar = async (event: FormEvent) => {
    event.preventDefault();
    setErro("");
    const problema = validarTitular(form);
    if (problema) { setErro(problema); return; }
    const linha = paraLinha(form);
    setSalvando(true);
    try {
      if (supabase && tenantId) {
        const { error } = await supabase.from("tenant_kyc").upsert({ tenant_id: tenantId, ...linha });
        if (error) { console.error(error); setErro("Não consegui salvar. Tente de novo."); return; }
      }
      setSalvo(linha);
      setForm(deLinha(linha));
      showToast("Dados de cadastro salvos.");
    } finally {
      setSalvando(false);
    }
  };

  const completo = cadastroCompleto(salvo);
  return (
    <form className="panel settings-form cadastro-titular" onSubmit={salvar}>
      <PanelHeader title="Dados de cadastro" subtitle="De quem contrata o RTQuímico: você, se atende no seu CPF, ou a sua empresa. Só você vê estes dados." />
      {!completo && <p className="cadastro-titular-aviso">Nenhum campo é obrigatório agora. Preencha quando puder: vamos usar estes dados para identificar o titular da assinatura.</p>}
      <div className="form-grid">
        <Field label="Tipo de cadastro">
          <select value={form.tipo} onChange={(e) => { mudar("tipo", e.target.value); mudar("documento", ""); setAviso(""); }}>
            <option value="">Ainda não informei</option>
            <option value="pf">Pessoa física (CPF)</option>
            <option value="pj">Empresa (CNPJ)</option>
          </select>
        </Field>
        {form.tipo && (
          <Field label={pj ? "CNPJ" : "CPF"}>
            <input value={form.documento} onChange={(e) => void mudarDocumento(e.target.value)} inputMode={pj ? "text" : "numeric"} autoCapitalize="characters" placeholder={pj ? "00.000.000/0001-00" : "000.000.000-00"} />
          </Field>
        )}
        {form.tipo && <Field label={pj ? "Razão social" : "Nome completo (como no CPF)"}><input value={form.razaoSocial} onChange={(e) => mudar("razaoSocial", e.target.value)} maxLength={200} autoComplete={pj ? "organization" : "name"} /></Field>}
        {pj && <Field label="Nome fantasia"><input value={form.nomeFantasia} onChange={(e) => mudar("nomeFantasia", e.target.value)} maxLength={200} /></Field>}
        {form.tipo && <Field label="Inscrição municipal (se tiver)"><input value={form.inscricaoMunicipal} onChange={(e) => mudar("inscricaoMunicipal", e.target.value)} maxLength={40} /></Field>}
        {pj && <Field label="Responsável legal"><input value={form.responsavelNome} onChange={(e) => mudar("responsavelNome", e.target.value)} maxLength={200} /></Field>}
        {pj && <Field label="CPF do responsável legal"><input value={form.responsavelCpf} onChange={(e) => mudar("responsavelCpf", formatarCpf(e.target.value))} inputMode="numeric" placeholder="000.000.000-00" /></Field>}
        {aviso && <p className="cnpj-consulta achou" aria-live="polite">{aviso}</p>}
      </div>
      <h3 className="cadastro-titular-secao">Endereço</h3>
      <div className="form-grid">
        <Field label="CEP"><input value={form.cep} onChange={(e) => void mudarCep(e.target.value)} inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" /></Field>
        <Field label="Rua (logradouro)"><input value={form.logradouro} onChange={(e) => mudar("logradouro", e.target.value)} maxLength={200} autoComplete="address-line1" /></Field>
        <Field label="Número"><input value={form.numero} onChange={(e) => mudar("numero", e.target.value)} maxLength={20} /></Field>
        <Field label="Complemento"><input value={form.complemento} onChange={(e) => mudar("complemento", e.target.value)} maxLength={100} autoComplete="address-line2" /></Field>
        <Field label="Bairro"><input value={form.bairro} onChange={(e) => mudar("bairro", e.target.value)} maxLength={100} /></Field>
        <Field label="Cidade"><input value={form.cidade} onChange={(e) => mudar("cidade", e.target.value)} maxLength={100} autoComplete="address-level2" /></Field>
        <Field label="Estado (UF)"><input value={form.uf} onChange={(e) => mudar("uf", e.target.value.toUpperCase())} maxLength={2} placeholder="SP" autoComplete="address-level1" /></Field>
      </div>
      {erro && <p className="campo-erro" role="alert">{erro}</p>}
      <div className="form-actions"><button className="button primary" type="submit" disabled={salvando}>{salvando ? "Salvando..." : "Salvar dados de cadastro"}</button></div>
    </form>
  );
}
