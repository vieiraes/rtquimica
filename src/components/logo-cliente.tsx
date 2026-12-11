// Logo ou foto do cliente: a imagem (ou as iniciais, sem logo), o campo do formulário e o logo da ficha, que troca a
// imagem com um clique. O envio e a redução ficam em src/lib/logo-cliente.ts.
import { ImagePlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { erroDoArquivo } from "../lib/logo-cliente";
import type { Cliente } from "../types";

const iniciais = (nome: string) => nome.trim().slice(0, 2).toUpperCase();

/** Só a imagem. Sem logo: as iniciais (na ficha) ou nada (na lista, `semIniciais`). */
export function LogoCliente({ cliente, nome, tamanho, semIniciais = false }: { cliente: Pick<Cliente, "logo">; nome: string; tamanho: "lista" | "ficha"; semIniciais?: boolean }) {
  if (cliente.logo) return <img className={`logo-cliente ${tamanho}`} src={cliente.logo} alt={`Logo de ${nome}`} loading="lazy" />;
  if (semIniciais) return null;
  return <span className={`logo-cliente ${tamanho} sem-imagem`} aria-hidden="true">{iniciais(nome)}</span>;
}

/** Logo da ficha: clicar escolhe a imagem e envia na hora. */
export function LogoDaFicha({ cliente, nome, onEnviar }: { cliente: Pick<Cliente, "logo">; nome: string; onEnviar: (arquivo: File) => Promise<void> }) {
  const campo = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const escolher = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setEnviando(true);
    try { await onEnviar(arquivo); } finally { setEnviando(false); if (campo.current) campo.current.value = ""; }
  };
  return (
    <button type="button" className={`logo-da-ficha${enviando ? " enviando" : ""}`} onClick={() => campo.current?.click()} title={cliente.logo ? "Trocar o logo ou a foto" : "Enviar o logo ou uma foto"} aria-label={cliente.logo ? `Trocar o logo de ${nome}` : `Enviar o logo de ${nome}`}>
      <LogoCliente cliente={cliente} nome={nome} tamanho="ficha" />
      <span className="logo-da-ficha-trocar" aria-hidden="true"><ImagePlus size={16} /></span>
      <input ref={campo} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void escolher(e.target.files?.[0])} />
    </button>
  );
}

/** Campo do formulário de cliente: escolhe, mostra a prévia e deixa remover. `valor`: arquivo novo ou "remover". */
export function CampoLogo({ atual, valor, onChange }: { atual: string | null; valor: File | "remover" | null; onChange: (v: File | "remover" | null) => void }) {
  const [previa, setPrevia] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    if (!(valor instanceof File)) { setPrevia(null); return; }
    const url = URL.createObjectURL(valor);
    setPrevia(url);
    return () => URL.revokeObjectURL(url);
  }, [valor]);
  const mostrar = previa ?? (valor === "remover" ? null : atual);
  return (
    <div className="campo-logo">
      <span className="campo-logo-rotulo">Logo ou foto <small>(opcional)</small></span>
      <div className="campo-logo-linha">
        {mostrar ? <img src={mostrar} alt="Prévia do logo" /> : <span className="campo-logo-vazio" aria-hidden="true"><ImagePlus size={18} /></span>}
        <label className="button secondary">
          {mostrar ? "Trocar imagem" : "Escolher imagem"}
          <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const problema = erroDoArquivo(f);
            setErro(problema ?? "");
            if (!problema) onChange(f);
          }} />
        </label>
        {mostrar && <button type="button" className="button ghost" onClick={() => onChange(atual ? "remover" : null)}>Remover</button>}
      </div>
      {erro && <p className="campo-erro" role="alert">{erro}</p>}
    </div>
  );
}
