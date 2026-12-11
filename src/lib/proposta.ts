// Proposta comercial do serviço: o texto que vai para o cliente (escopo, etapas, prazo, valor, condições e validade).
// Puro: monta as seções; proposta-pdf.ts desenha o PDF e o Vitest confere o texto. As observações do serviço são
// internas do químico e não entram.
import type { Cliente, Projeto } from "../types";
import { formatarDocumento, nomeCliente } from "./portal";

export interface QuimicoDaProposta {
  nome: string;
  crq: string | null;
  email?: string | null;
  celular?: string | null;
}

export interface SecaoProposta {
  titulo: string;
  linhas: string[];
  /** Lista numerada (etapas) */
  numerada?: boolean;
}

export interface Proposta {
  titulo: string;
  subtitulo: string;
  emitidaEm: string;
  secoes: SecaoProposta[];
  nomeArquivo: string;
}

// Espaço comum no lugar do espaço fixo que o toLocaleString põe depois do "R$"
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\s/g, " ");
const dataBr = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const celularBr = (c: string) => {
  const d = c.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : c;
};
const arquivo = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 60);

export function montarProposta({ projeto, cliente, tipo, ehRt, quimico, hoje = new Date() }: {
  projeto: Projeto;
  cliente: Pick<Cliente, "nome" | "nomeFantasia" | "documento" | "tipoDocumento" | "cidade" | "uf" | "contatoNome"> | undefined;
  /** Nome do tipo de serviço no catálogo */
  tipo: string;
  ehRt: boolean;
  quimico: QuimicoDaProposta;
  hoje?: Date;
}): Proposta {
  const nome = nomeCliente(cliente);
  const secoes: SecaoProposta[] = [];

  secoes.push({
    titulo: "Cliente",
    linhas: [
      cliente?.nomeFantasia && cliente.nomeFantasia !== cliente.nome ? `${cliente.nome} (${cliente.nomeFantasia})` : nome,
      cliente?.documento ? `${cliente.tipoDocumento === "cpf" ? "CPF" : "CNPJ"} ${formatarDocumento(cliente.documento)}` : "",
      cliente?.cidade ? `${cliente.cidade}${cliente.uf ? `/${cliente.uf}` : ""}` : "",
      cliente?.contatoNome ? `A/C ${cliente.contatoNome}` : "",
    ].filter(Boolean),
  });

  secoes.push({ titulo: "Serviço", linhas: [`${projeto.titulo} (${tipo})`, projeto.recorrente ? "Serviço recorrente, com valor mensal." : "Serviço com valor pelo trabalho inteiro."] });

  if (projeto.escopo?.trim()) secoes.push({ titulo: "O que será entregue", linhas: projeto.escopo.trim().split("\n").map((l) => l.trim()).filter(Boolean) });

  const etapas = [...projeto.etapas].sort((a, b) => a.posicao - b.posicao).map((e) => e.nome);
  if (etapas.length) secoes.push({ titulo: "Etapas", linhas: etapas, numerada: true });

  const prazo = [`Início previsto: ${dataBr(projeto.inicio)}.`];
  if (projeto.prazo) prazo.push(projeto.recorrente ? `Contrato até ${dataBr(projeto.prazo)}.` : `Prazo de entrega: ${dataBr(projeto.prazo)}.`);
  secoes.push({ titulo: "Prazo", linhas: prazo });

  const valor = projeto.valor == null ? "Valor a combinar." : projeto.recorrente ? `${reais(projeto.valor)} por mês.` : `${reais(projeto.valor)} pelo serviço.`;
  secoes.push({ titulo: "Investimento", linhas: [valor, ...(projeto.cobranca?.trim() ? [`Forma de cobrança: ${projeto.cobranca.trim()}.`.replace(/\.\.$/, ".")] : [])] });

  const condicoes = projeto.condicoes?.trim() ? projeto.condicoes.trim().split("\n").map((l) => l.trim()).filter(Boolean) : [];
  if (ehRt) condicoes.push("A responsabilidade técnica é assumida pelo químico, como pessoa física, perante o Conselho Regional de Química (CRQ), que é comunicado do início e do encerramento.");
  if (condicoes.length) secoes.push({ titulo: "Condições", linhas: condicoes });

  if (projeto.validade) secoes.push({ titulo: "Validade", linhas: [`Esta proposta vale até ${dataBr(projeto.validade)}.`] });

  const contato = [quimico.email, quimico.celular ? celularBr(quimico.celular) : null].filter(Boolean).join(" · ");
  return {
    titulo: "Proposta comercial",
    subtitulo: [quimico.nome, quimico.crq ? `CRQ ${quimico.crq}` : null, contato || null].filter(Boolean).join(" · "),
    emitidaEm: hoje.toLocaleDateString("pt-BR"),
    secoes,
    nomeArquivo: `proposta-${arquivo(projeto.titulo.includes(nome) ? projeto.titulo : `${projeto.titulo} ${nome}`) || "servico"}.pdf`,
  };
}
