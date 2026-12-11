// Logo ou foto do cliente: reduz no navegador (cabe em 256x256, sem cortar, fundo transparente preservado) para WebP,
// envia ao bucket público "fotos" em clientes/<escritório>/<cliente>.webp e grava o endereço em clients.logo_url.
import { supabase } from "./supabase";

const LADO = 256;
const TIPOS = ["image/jpeg", "image/png", "image/webp"];

/** Tamanho final para caber em `lado` x `lado` sem distorcer (não amplia imagem pequena). */
export function caberEm(largura: number, altura: number, lado = LADO): { largura: number; altura: number } {
  const escala = Math.min(1, lado / Math.max(largura, altura));
  return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) };
}

export function erroDoArquivo(arquivo: Pick<File, "type" | "size">): string | null {
  if (!TIPOS.includes(arquivo.type)) return "Use uma imagem em JPG, PNG ou WebP.";
  if (arquivo.size > 15 * 1024 * 1024) return "A imagem passa de 15 MB. Escolha uma menor.";
  return null;
}

async function reduzir(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo);
  const { largura, altura } = caberEm(imagem.width, imagem.height);
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  canvas.getContext("2d")!.drawImage(imagem, 0, 0, largura, altura);
  imagem.close();
  return await new Promise((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Não consegui ler a imagem."))), "image/webp", 0.9));
}

const caminho = (tenantId: string, clienteId: string) => `clientes/${tenantId}/${clienteId}.webp`;

/** Devolve o novo endereço (com ?v= para o navegador não mostrar o logo antigo do cache). */
export async function enviarLogo(tenantId: string, clienteId: string, arquivo: File): Promise<string> {
  if (!supabase) throw new Error("Disponível só com a conta conectada.");
  const erro = erroDoArquivo(arquivo);
  if (erro) throw new Error(erro);
  const { error } = await supabase.storage.from("fotos").upload(caminho(tenantId, clienteId), await reduzir(arquivo), { upsert: true, contentType: "image/webp" });
  if (error) throw new Error("Não consegui enviar a imagem. Tente de novo.");
  const url = `${supabase.storage.from("fotos").getPublicUrl(caminho(tenantId, clienteId)).data.publicUrl}?v=${Date.now()}`;
  const { error: erroCliente } = await supabase.from("clients").update({ logo_url: url }).eq("id", clienteId);
  if (erroCliente) throw new Error("A imagem foi enviada, mas não consegui salvar no cliente.");
  return url;
}

export async function removerLogo(tenantId: string, clienteId: string) {
  if (!supabase) return;
  await supabase.storage.from("fotos").remove([caminho(tenantId, clienteId)]);
  const { error } = await supabase.from("clients").update({ logo_url: null }).eq("id", clienteId);
  if (error) throw new Error("Não consegui remover a imagem.");
}
