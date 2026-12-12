// Formato do conteúdo da Central de Ajuda (/ajuda). Cada assunto é um Topico, escrito para o químico que abre a
// plataforma pela primeira vez: onde clicar, o que preencher e um exemplo. Texto aceita **negrito** e nada mais.
import type { Page } from "../../types";
import type { Papel } from "../papeis";

/** Capturas de tela em public/ajuda/<id>.webp (geradas por `npm run ajuda:telas`, com os dados do seed local). */
export const TELAS = [
  "painel",
  "clientes-lista",
  "funil",
  "servicos-lista",
  "servicos-quadro",
  "novo-servico",
  "servico-rt-ficha",
  "prospeccao",
  "nova-proposta",
  "proposta-ficha",
  "rts-menu",
  "nova-rt",
  "comunicar-crq",
  "alertas",
  "agenda-semana",
  "agenda-detalhes",
  "agenda-lista",
  "novo-compromisso",
  "diario",
  "registrar-acao",
  "acrescentar-correcao",
  "conformidade",
  "pops",
  "radar",
  "financeiro",
  "financeiro-novo",
  "financeiro-carne",
  "financeiro-ir",
  "perfil",
  "equipe",
  "assinatura",
  "busca",
  "celular",
  "plataforma",
  "plataforma-contas",
  "plataforma-ia",
  "plataforma-ia-instrucoes",
  "plataforma-planos",
  "plataforma-ficha-plano",
] as const;
export type Tela = (typeof TELAS)[number];

export type Bloco =
  /** Parágrafo corrido */
  | { tipo: "texto"; texto: string }
  /** Passo a passo numerado: um clique ou um campo por passo */
  | { tipo: "passos"; titulo?: string; passos: string[] }
  /** Tabela, normalmente "Campo | O que preencher | Exemplo" */
  | { tipo: "tabela"; titulo?: string; colunas: string[]; linhas: string[][] }
  /** Caso real do dia a dia, com dados fictícios */
  | { tipo: "exemplo"; titulo: string; texto: string }
  /** Atalho ou boa prática */
  | { tipo: "dica"; texto: string }
  /** O que não tem volta ou pode dar problema */
  | { tipo: "atencao"; texto: string }
  /** Captura da tela */
  | { tipo: "tela"; imagem: Tela; legenda: string };

export interface Pergunta {
  pergunta: string;
  resposta: string;
}

export type Grupo = "comece" | "carteira" | "rts" | "rotina" | "financeiro" | "conta" | "gestao";

export const GRUPOS: Array<{ id: Grupo; titulo: string }> = [
  { id: "comece", titulo: "Comece por aqui" },
  { id: "carteira", titulo: "Clientes e serviços" },
  { id: "rts", titulo: "Responsabilidades técnicas" },
  { id: "rotina", titulo: "Rotina técnica" },
  { id: "financeiro", titulo: "Financeiro" },
  { id: "conta", titulo: "Sua conta" },
  { id: "gestao", titulo: "Gestão da plataforma" },
];

export interface Topico {
  /** Vai na URL: /ajuda?topico=<id> (minúsculas e hífen) */
  id: string;
  grupo: Grupo;
  titulo: string;
  /** Uma ou duas frases: para que serve e quando usar */
  resumo: string;
  /** Tela do painel que o assunto explica: vira o botão "Abrir a tela" e é o assunto que o menu do nome abre nessa tela */
  pagina?: Page;
  /** Quem vê o assunto; sem o campo, todo químico (titular e equipe) */
  papeis?: Papel[];
  /** Termos extras para a busca (sinônimos que o químico usaria) */
  palavras?: string[];
  blocos: Bloco[];
  perguntas?: Pergunta[];
}
