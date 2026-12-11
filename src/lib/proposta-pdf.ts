// Desenha a proposta comercial (montada em proposta.ts) num PDF A4. jsPDF só é carregado quando o químico pede o PDF.
import type { Proposta } from "./proposta";

// As fontes padrão do PDF não têm alguns sinais tipográficos; troca por equivalentes simples
const limpo = (t: string) => t.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/\u00a0/g, " ");

export async function gerarPdfProposta(p: Proposta): Promise<{ salvar: () => void }> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const M = 20;
  const L = doc.internal.pageSize.getWidth() - 2 * M;
  const altura = doc.internal.pageSize.getHeight();
  let y = M;
  const AZUL: [number, number, number] = [11, 58, 99];
  const CINZA: [number, number, number] = [74, 90, 106];
  const TINTA: [number, number, number] = [15, 31, 46];

  const garantir = (mm: number) => { if (y + mm > altura - 20) { doc.addPage(); y = M; } };
  const texto = (t: string, { tam = 10.5, cor = TINTA, negrito = false, recuo = 0, espaco = 1.5 } = {}) => {
    doc.setFont("helvetica", negrito ? "bold" : "normal");
    doc.setFontSize(tam);
    doc.setTextColor(...cor);
    for (const linha of doc.splitTextToSize(limpo(t), L - recuo) as string[]) {
      garantir(tam * 0.45);
      doc.text(linha, M + recuo, y);
      y += tam * 0.44;
    }
    y += espaco;
  };

  texto(p.titulo, { tam: 20, negrito: true, cor: AZUL, espaco: 1 });
  texto(p.subtitulo, { tam: 10, cor: CINZA, espaco: 0.5 });
  texto(`Emitida em ${p.emitidaEm}`, { tam: 9, cor: CINZA, espaco: 3 });
  doc.setDrawColor(...AZUL);
  doc.setLineWidth(0.4);
  doc.line(M, y, M + L, y);
  y += 7;

  for (const s of p.secoes) {
    garantir(14);
    texto(s.titulo, { tam: 12, negrito: true, cor: AZUL, espaco: 1 });
    s.linhas.forEach((l, i) => {
      if (s.numerada) {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(...CINZA);
        garantir(5);
        doc.text(`${i + 1}.`, M, y);
        texto(l, { recuo: 7, espaco: 0.8 });
      } else {
        texto(l, { espaco: 0.8 });
      }
    });
    y += 4;
  }

  // Aceite do cliente
  garantir(34);
  y += 8;
  texto("De acordo,", { espaco: 12 });
  doc.setDrawColor(...CINZA);
  doc.setLineWidth(0.3);
  doc.line(M, y, M + 80, y);
  doc.line(M + L - 60, y, M + L, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...CINZA);
  doc.text("Cliente (nome e assinatura)", M, y);
  doc.text("Data", M + L - 60, y);

  return { salvar: () => doc.save(p.nomeArquivo) };
}
