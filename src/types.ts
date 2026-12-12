export type Page =
  | "dashboard"
  | "clientes"
  | "servicos"
  | "projetos"
  | "rts"
  | "alertas"
  | "acoes"
  | "agenda"
  | "checklist"
  | "pops"
  | "financeiro"
  | "radar"
  | "assinatura"
  | "plataforma"
  | "equipe"
  | "perfil"
  | "ajuda";

export type RtStatus = "Ativa" | "Pendente" | "Vencida" | "Cancelada";

export interface RT {
  id: string | number;
  empresa: string;
  cnpj: string;
  documento: "TRT" | "ART" | "CRT";
  numero: string;
  inicio: string;
  vigencia: string;
  status: RtStatus;
  regional: string;
  /** Químico responsável (quem cadastrou): a regra do CRQ (até N empresas com RT em vigor) é por químico */
  responsavelId?: string | null;
  /** Cliente (empresa atendida) a que a RT pertence */
  clienteId?: string | null;
  /** Honorário mensal combinado, em centavos (vai para o serviço da RT) */
  honorarioMensal?: number | null;
  /** O serviço desta RT (services): a RT é um dos serviços do cliente */
  servicoId?: string | null;
  /** % do checklist de conformidade salvo; null = ainda sem revisão */
  progresso: number | null;
  /** Da consulta de CNPJ (quando houve) */
  razaoSocial?: string | null;
  cidade?: string | null;
  uf?: string | null;
  /** AAAA-MM-DD, para formulários */
  inicioIso?: string;
  vigenciaIso?: string;
  /** Número do documento como gravado (null = sem número); `numero` é o texto da tela */
  numeroDocumento?: string | null;
  observacoes?: string | null;
  /** Quando a RT foi cadastrada (ISO): conta o prazo de 24 h da comunicação ao CRQ */
  criadoEm?: string;
  /** Comunicação ao CRQ: data (ISO) e protocolo do início e do encerramento; sem data = pendente */
  crqInicioEm?: string | null;
  crqInicioProtocolo?: string | null;
  crqFimEm?: string | null;
  crqFimProtocolo?: string | null;
}

export interface Alert {
  id: string | number;
  level: "danger" | "warning" | "success" | "info";
  title: string;
  text: string;
  time: string;
  read: boolean;
}

export interface TechnicalAction {
  id: string | number;
  rtId?: string | number | null;
  /** Cliente do registro (o diário é o histórico do cliente) */
  clienteId?: string | null;
  /** Projeto avulso a que o registro se refere, quando houver */
  projetoId?: string | null;
  category: string;
  company: string;
  description: string;
  date: string;
  evidence: number;
  /** ISO da data da ação (filtros e relatório) */
  dataIso?: string;
  /** Arquivos de evidência no Storage (bucket documentos, pasta do escritório) */
  anexos?: Array<{ path: string; name: string }>;
  /** ISO de quando foi registrado (o servidor grava); dataIso é quando a atuação aconteceu */
  registradoEm?: string;
  /** Correção (adendo): id do registro original que ela corrige */
  corrigeId?: string | null;
}

export interface RtInsertPayload {
  empresa: string;
  cnpj: string;
  documento: "TRT" | "ART" | "CRT";
  numero: string;
  inicio: string;
  vigencia: string;
  regional: string;
  observacoes: string;
  /** RT cadastrada a partir da ficha do cliente: liga direto, sem procurar pelo CNPJ */
  clienteId?: string | null;
  /** Honorário mensal combinado, em centavos */
  honorarioMensal?: number | null;
  /** RT de uma proposta aceita: o banco aproveita o serviço da proposta */
  propostaId?: string | null;
  /** Cadastro de RT que já estava em andamento: o início já foi comunicado ao CRQ (nasce Ativa, sem alerta) */
  jaComunicada?: boolean;
  /** Preenchidos pela consulta de CNPJ, quando ela responde */
  empresaDados?: { razaoSocial: string; cnae: string | null; cnaeDescricao: string | null; municipio: string | null; uf: string | null };
}

export interface ActionInsertPayload {
  /** RT do registro; sem RT, vale o cliente (e o projeto, se houver) */
  rtId?: string | number | null;
  clienteId?: string | null;
  projetoId?: string | null;
  category: string;
  company: string;
  description: string;
  arquivos?: File[];
  /** ISO da data da atuação; sem ela, vale a hora em que salvar */
  dataAtuacao?: string | null;
  /** Correção (adendo) do registro com este id: o banco copia cliente, RT, serviço e categoria do original */
  corrigeId?: string | null;
}

export interface AuthPayload {
  mode: "login" | "signup";
  name: string;
  email: string;
  crq: string;
  password: string;
}

/** Cliente: empresa ou pessoa que o químico atende. RT (fixo) e projetos (variável) penduram aqui. */
export interface Cliente {
  id: string;
  tipoDocumento: "cnpj" | "cpf" | "none";
  /** Só letras e dígitos (CNPJ alfanumérico ou CPF); null quando não tem */
  documento: string | null;
  nome: string;
  nomeFantasia: string | null;
  cnae: string | null;
  atividade: string | null;
  cidade: string | null;
  uf: string | null;
  contatoNome: string | null;
  contatoCelular: string | null;
  contatoEmail: string | null;
  observacoes: string | null;
  /** Segmento da empresa (transportadora, saneantes...): texto livre, com sugestões em src/lib/segmentos.ts */
  segmento: string | null;
  /** Empresa em prospecção: ainda não contratou. Vira cliente quando um serviço dela fica ativo. */
  prospeccao: boolean;
  /** O problema ou a necessidade da empresa (licença pendente, exigência de um cliente, fiscalização...) */
  necessidade: string | null;
  ativo: boolean;
  /** Endereço público do logo ou da foto (bucket "fotos"); enviado à parte, em src/lib/logo-cliente.ts */
  logo: string | null;
  criadoEm: string;
}

export type ClientePayload = Omit<Cliente, "id" | "criadoEm" | "ativo" | "logo">;

/** Serviço do catálogo (licença sanitária, AFE Anvisa...). Da plataforma ou próprio do escritório. */
export interface TipoServico {
  id: string;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  ordem: number;
  /** true = do catálogo da plataforma (gestão); false = criado pelo escritório */
  daPlataforma: boolean;
  /** Padrão do tipo: recorrente (valor todo mês) ou não (valor do serviço inteiro). O serviço pode mudar. */
  recorrente: boolean;
  /** O tipo "Responsabilidade técnica": o serviço dele nasce da RT, pelo formulário da RT */
  ehRt: boolean;
}

/** Etapas sugeridas ao criar um projeto do serviço */
export interface ModeloEtapas {
  id: string;
  servicoId: string;
  etapas: string[];
  daPlataforma: boolean;
}

export type StatusEtapa = "todo" | "doing" | "blocked" | "done";

export interface Etapa {
  id: string;
  projetoId: string;
  posicao: number;
  nome: string;
  status: StatusEtapa;
  /** AAAA-MM-DD */
  prazo: string | null;
  motivoTrava: string | null;
  travadaEm: string | null;
  concluidaEm: string | null;
  observacoes: string | null;
}

/** proposal = proposta aguardando o cliente; declined = proposta recusada; active = contratado */
export type StatusProjeto = "proposal" | "declined" | "active" | "done" | "canceled";

export interface Projeto {
  id: string;
  clienteId: string;
  servicoId: string;
  responsavelId: string | null;
  titulo: string;
  /** Recorrente: valor por mês, fica ativo até ser encerrado. Não recorrente: valor do serviço inteiro, conclui. */
  recorrente: boolean;
  status: StatusProjeto;
  /** Valor combinado, em centavos */
  valor: number | null;
  cobranca: string | null;
  /** AAAA-MM-DD */
  inicio: string;
  prazo: string | null;
  concluidoEm: string | null;
  canceladoEm: string | null;
  observacoes: string | null;
  /** Proposta comercial: o que será entregue, condições e validade */
  escopo: string | null;
  condicoes: string | null;
  /** AAAA-MM-DD */
  validade: string | null;
  propostaEm: string | null;
  aceitaEm: string | null;
  recusadaEm: string | null;
  /** Por que o cliente recusou a proposta (opcional; só existe enquanto ela está recusada) */
  motivoRecusa: string | null;
  criadoEm: string;
  etapas: Etapa[];
}

export interface ProjetoPayload {
  clienteId: string;
  servicoId: string;
  recorrente: boolean;
  titulo: string;
  valor: number | null;
  cobranca: string | null;
  inicio: string;
  prazo: string | null;
  observacoes: string | null;
  escopo?: string | null;
  condicoes?: string | null;
  validade?: string | null;
  /** Só na criação: nasce como proposta comercial (aguardando o aceite do cliente) */
  proposta?: boolean;
  /** Só na criação: nomes das etapas em ordem */
  etapas?: string[];
  /** Guardar as etapas como modelo do serviço para o escritório */
  salvarModelo?: boolean;
}

export interface DocumentoCliente {
  id: string;
  clienteId: string;
  projetoId: string | null;
  rtId: string | null;
  nome: string;
  caminho: string;
  tamanho: number | null;
  enviadoEm: string;
}

export interface MensagemIa {
  id: string;
  papel: "user" | "assistant";
  texto: string;
  em: string;
}

/** Compromisso da Agenda (appointments): visita técnica, reunião, treinamento ou outro. */
export type TipoCompromisso = "visit" | "meeting" | "training" | "other";
export type StatusCompromisso = "scheduled" | "done" | "canceled";

export interface Compromisso {
  id: string;
  /** Dono: só ele e o titular do escritório alteram */
  responsavelId: string;
  clienteId: string | null;
  projetoId: string | null;
  titulo: string;
  tipo: TipoCompromisso;
  observacoes: string | null;
  local: string | null;
  /** Instantes ISO. Dia inteiro: a meia-noite (horário de Brasília) do dia, nos dois */
  inicio: string;
  fim: string;
  diaInteiro: boolean;
  /** Minutos antes do início (0 = na hora) */
  lembretes: number[];
  status: StatusCompromisso;
  /** Registro do diário feito a partir dele */
  acaoId: string | null;
  googleEventId: string | null;
  origem: "rtquimico" | "google";
}

export interface CompromissoPayload {
  titulo: string;
  tipo: TipoCompromisso;
  clienteId: string | null;
  projetoId: string | null;
  observacoes: string | null;
  local: string | null;
  inicio: string;
  fim: string;
  diaInteiro: boolean;
  lembretes: number[];
}
