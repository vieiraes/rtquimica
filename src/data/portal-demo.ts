// Modo demonstração (sem Supabase, e nos testes do Vitest): o mesmo cenário do seed local.
// Datas relativas a hoje, para a demonstração não envelhecer.
import type { Cliente, Compromisso, Etapa, ModeloEtapas, Projeto, StatusEtapa, TipoServico } from "../types";

const dia = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE"); };

const cliente = (id: string, nome: string, fantasia: string, documento: string | null, extra: Partial<Cliente> = {}): Cliente => ({
  id, tipoDocumento: documento ? (documento.length === 11 ? "cpf" : "cnpj") : "none", documento, nome, nomeFantasia: fantasia,
  cnae: null, atividade: null, cidade: null, uf: "SP", contatoNome: null, contatoCelular: null, contatoEmail: null,
  observacoes: null, segmento: null, prospeccao: false, necessidade: null, ativo: true, logo: null, criadoEm: new Date().toISOString(), ...extra,
});

export const clientesDemo: Cliente[] = [
  cliente("c1", "BioLab Análises Clínicas Ltda", "BioLab Análises", "12345678000190", { atividade: "Laboratórios clínicos", cidade: "Campinas", contatoNome: "Renata Lima", contatoCelular: "5511900000101" }),
  cliente("c2", "Aqua Pura Ambiental Ltda", "Aqua Pura Ambiental", "28491730000144", { atividade: "Tratamento de água", cidade: "Jundiaí" }),
  cliente("c3", "QuimNova Indústria Química S.A.", "QuimNova Indústria", "43981275000108", { atividade: "Fabricação de produtos químicos", cidade: "Paulínia" }),
  cliente("c4", "Verde Ciclo Tratamento de Efluentes Ltda", "Verde Ciclo Efluentes", "09441875000131", { atividade: "Tratamento de efluentes", cidade: "Sumaré" }),
  cliente("c5", "Rota Sul Transportes Ltda", "Transportadora Rota Sul", "31204587000162", { atividade: "Transporte rodoviário de carga", cidade: "Campinas", contatoNome: "Edson Prado", contatoCelular: "5511900000105" }),
  cliente("c6", "Expresso Litoral Logística Ltda", "Expresso Litoral", "50873214000119", { atividade: "Transporte rodoviário de carga", cidade: "Santos" }),
  cliente("c7", "Essenza Perfumaria Artesanal Ltda", "Essenza Perfumes", "17652098000173", { atividade: "Fabricação de cosméticos e perfumaria", cidade: "São Paulo", contatoNome: "Lívia Moraes" }),
  cliente("c8", "José Pereira", "Sítio Boa Água", "12345678909", { cidade: "Atibaia", contatoNome: "José Pereira" }),
];

const servico = (id: string, nome: string, ordem: number, descricao: string, recorrente = false, ehRt = false): TipoServico => ({ id, nome, descricao, ativo: true, ordem, daPlataforma: true, recorrente, ehRt });

export const servicosDemo: TipoServico[] = [
  servico("srt", "Responsabilidade técnica", 1, "O químico responde tecnicamente pela empresa perante o CRQ. Valor todo mês.", true, true),
  servico("s0", "Consultoria mensal", 5, "Acompanhamento técnico com valor fixo por mês, sem responsabilidade técnica.", true),
  servico("s1", "Licença sanitária", 10, "Licença da vigilância sanitária para a empresa cliente."),
  servico("s2", "AFE Anvisa", 20, "Autorização de Funcionamento de Empresa, emitida pela Anvisa."),
  servico("s3", "Parecer técnico", 30, "Documento técnico elaborado para o cliente."),
  servico("s4", "Elaboração de FDS", 40, "Ficha com Dados de Segurança do produto químico."),
  servico("s5", "Água de poço", 50, "Análise e acompanhamento de água de poço."),
  servico("s6", "Piscina", 60, "Análise e acompanhamento de piscina."),
  servico("s7", "Outro serviço", 999, "Serviço que ainda não está no catálogo."),
];

const LICENCA = ["Levantar documentos da empresa", "Elaborar manual de boas práticas", "Protocolar pedido na vigilância sanitária", "Acompanhar a inspeção"];

export const modelosDemo: ModeloEtapas[] = [{ id: "m1", servicoId: "s1", etapas: LICENCA, daPlataforma: false }];

const etapas = (projetoId: string, lista: Array<[string, StatusEtapa, number | null, string | null]>): Etapa[] =>
  lista.map(([nome, status, prazo, motivo], i) => ({
    id: `${projetoId}-e${i + 1}`, projetoId, posicao: i + 1, nome, status, prazo: prazo === null ? null : dia(prazo),
    motivoTrava: motivo, travadaEm: status === "blocked" ? new Date(Date.now() - 2 * 86_400_000).toISOString() : null,
    concluidaEm: status === "done" ? new Date().toISOString() : null, observacoes: null,
  }));

const projeto = (id: string, clienteId: string, servicoId: string, titulo: string, valor: number, inicio: number, prazo: number, lista: Parameters<typeof etapas>[1], extra: Partial<Projeto> = {}): Projeto => ({
  id, clienteId, servicoId, responsavelId: null, titulo, recorrente: false, status: "active", valor, cobranca: null, inicio: dia(inicio), prazo: dia(prazo),
  concluidoEm: null, canceladoEm: null, observacoes: null, escopo: null, condicoes: null, validade: null, propostaEm: null, aceitaEm: null, recusadaEm: null, motivoRecusa: null,
  criadoEm: new Date().toISOString(), etapas: etapas(id, lista), ...extra,
});

export const projetosDemo: Projeto[] = [
  projeto("p1", "c5", "s1", "Licença sanitária: Transportadora Rota Sul", 350000, -40, 20, [
    [LICENCA[0], "done", null, null], [LICENCA[1], "done", null, null],
    [LICENCA[2], "blocked", -2, "Aguardando o cliente enviar o alvará de funcionamento atualizado"], [LICENCA[3], "todo", null, null],
  ], { cobranca: "50% na entrada, 50% na entrega" }),
  projeto("p2", "c5", "s2", "AFE Anvisa: Transportadora Rota Sul", 480000, -40, 60, [
    ["Reunir documentos da empresa", "done", null, null], ["Peticionar no sistema da Anvisa", "todo", null, null],
    ["Responder exigências", "todo", null, null], ["Publicação no Diário Oficial", "todo", null, null],
  ]),
  projeto("p3", "c6", "s1", "Licença sanitária: Expresso Litoral", 350000, -15, 45, [
    [LICENCA[0], "doing", 5, null], [LICENCA[1], "todo", null, null], [LICENCA[2], "todo", null, null],
  ]),
  projeto("p4", "c7", "s3", "Parecer técnico: linha de perfumes Essenza", 600000, -25, 10, [
    ["Receber fórmulas e fichas das matérias-primas", "done", null, null], ["Analisar composição e incompatibilidades", "done", null, null],
    ["Visita à linha de produção", "done", null, null], ["Redigir o parecer", "doing", 4, null], ["Entregar e assinar", "todo", null, null],
  ], { cobranca: "Valor fechado" }),
  projeto("p5", "c8", "s5", "Laudo de potabilidade do poço", 240000, -10, -3, [
    ["Coletar amostra", "done", null, null], ["Receber resultado do laboratório", "done", null, null], ["Emitir laudo", "done", null, null],
  ], { status: "done", concluidoEm: new Date().toISOString() }),
  projeto("p6", "c7", "s0", "Consultoria mensal: Essenza", 120000, -90, 0, [], { prazo: null, cobranca: "Todo dia 10", recorrente: true }),
];

// Compromissos da Agenda (os mesmos do seed): horário de Brasília (UTC-3)
const as = (n: number, hora: string) => new Date(`${dia(n)}T${hora}:00-03:00`).toISOString();
const compromisso = (id: string, clienteId: string | null, projetoId: string | null, titulo: string, tipo: Compromisso["tipo"], local: string | null, inicio: string, fim: string, extra: Partial<Compromisso> = {}): Compromisso => ({
  id, responsavelId: "demo", clienteId, projetoId, titulo, tipo, observacoes: null, local, inicio, fim, diaInteiro: false, lembretes: [1440, 60],
  status: "scheduled", acaoId: null, googleEventId: null, origem: "rtquimico", ...extra,
});

export const compromissosDemo: Compromisso[] = [
  compromisso("cp1", "c1", null, "Visita técnica mensal à BioLab", "visit", "BioLab Análises, Campinas", as(1, "09:00"), as(1, "11:00"), { observacoes: "Conferir o livro de registros e a validade dos reagentes." }),
  compromisso("cp2", "c5", "p1", "Reunião sobre o alvará com a Rota Sul", "meeting", "Online", as(3, "14:00"), as(3, "15:00"), { lembretes: [60, 15] }),
  compromisso("cp3", "c7", null, "Treinamento de armazenamento de inflamáveis", "training", "Essenza Perfumes, São Paulo", as(6, "08:30"), as(6, "12:00")),
  compromisso("cp4", "c6", "p3", "Acompanhar a inspeção da vigilância sanitária", "other", "Expresso Litoral, Santos", as(8, "00:00"), as(8, "00:00"), { diaInteiro: true, lembretes: [1440] }),
];
