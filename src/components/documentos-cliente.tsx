// Documentos do cliente (e, com projetoId, só os daquele projeto): arquivo privado no bucket do escritório.
import { FileText, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { abrirDocumento, enviarDocumento, listarDocumentos, removerDocumento } from "../lib/portal-dados";
import { isSupabaseConfigured } from "../lib/supabase";
import { Empty, MenuAcoes } from "./primitives";
import type { DocumentoCliente } from "../types";
import { confirmar } from "./confirmar";

const tamanho = (b: number | null) => (b == null ? "" : b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`);

export function DocumentosCliente({ tenantId, userId, clienteId, projetoId = null, nomeProjeto, showToast }: {
  tenantId: string | null | undefined;
  userId: string | null | undefined;
  clienteId: string;
  projetoId?: string | null;
  /** Para dizer de qual projeto é cada documento na lista do cliente */
  nomeProjeto?: (id: string) => string | null;
  showToast: (m: string) => void;
}) {
  const [docs, setDocs] = useState<DocumentoCliente[]>([]);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vivo = true;
    listarDocumentos(clienteId).then((d) => vivo && setDocs(d)).catch((e: Error) => showToast(e.message));
    return () => { vivo = false; };
  }, [clienteId, showToast]);

  const lista = projetoId ? docs.filter((d) => d.projetoId === projetoId) : docs;

  const enviar = async (arquivos: FileList | null) => {
    if (!arquivos?.length || !tenantId) return;
    setEnviando(true);
    try {
      for (const arquivo of Array.from(arquivos).slice(0, 10)) {
        const doc = await enviarDocumento({ tenantId, userId: userId ?? null, clienteId, projetoId, arquivo });
        setDocs((atual) => [doc, ...atual]);
      }
      showToast("Documento guardado.");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Não consegui enviar o documento.");
    } finally {
      setEnviando(false);
    }
  };

  const remover = async (doc: DocumentoCliente) => {
    if (!(await confirmar({ titulo: `Remover ${doc.nome}?`, texto: "O arquivo é apagado.", acao: "Remover", perigo: true }))) return;
    try {
      await removerDocumento(doc);
      setDocs((atual) => atual.filter((d) => d.id !== doc.id));
      showToast("Documento removido.");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Não consegui remover.");
    }
  };

  return (
    <div className="pq-documentos">
      <label className={`upload-zone ${!isSupabaseConfigured ? "desligado" : ""}`}>
        <Upload size={22} />
        <span><b>{enviando ? "Enviando..." : "Guardar documento"}</b><small>{isSupabaseConfigured ? "Qualquer arquivo até 20 MB: FDS, laudo, parecer, licença, protocolo..." : "Funciona com a conta conectada (no modo demonstração não há envio)."}</small></span>
        <input type="file" multiple className="sr-only" disabled={enviando || !isSupabaseConfigured} onChange={(e) => { void enviar(e.target.files); e.target.value = ""; }} />
      </label>
      {lista.length === 0 ? <Empty title="Nenhum documento" text={projetoId ? "Os arquivos deste serviço aparecem aqui." : "Guarde aqui os arquivos deste cliente."} /> : (
        <ul className="pq-doc-lista">
          {lista.map((d) => (
            <li key={d.id}>
              <FileText size={18} aria-hidden />
              <button type="button" className="pq-doc-nome" onClick={() => void abrirDocumento(d).catch((e: Error) => showToast(e.message))}>{d.nome}</button>
              <small>{new Date(d.enviadoEm).toLocaleDateString("pt-BR")}{d.tamanho ? ` · ${tamanho(d.tamanho)}` : ""}{!projetoId && d.projetoId && nomeProjeto?.(d.projetoId) ? ` · ${nomeProjeto(d.projetoId)}` : ""}</small>
              <MenuAcoes rotulo={d.nome} acoes={[{ texto: "Abrir", fazer: () => void abrirDocumento(d).catch((e: Error) => showToast(e.message)) }, { texto: "Remover", perigo: true, fazer: () => void remover(d) }]} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
