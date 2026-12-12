import { describe, expect, it } from "vitest";
import {
  contextoDaCarteira, contextoDoCliente, lerConversa, montarMensagensConversa, PROMPT_FIXO_CONVERSA, PROMPT_PADRAO_CLIENTE,
  validarConversa, type LinhaProjeto,
} from "../../supabase/functions/_shared/ia-cliente";

const CLIENTE = "c0000001-0000-4000-8000-000000000005";
const hoje = "2026-12-10";

const licenca: LinhaProjeto = {
  id: "p1", client_id: CLIENTE, title: "Licença sanitária 2027", status: "active", price_cents: 350000, billing_note: "50% na entrada",
  start_date: "2026-11-01", due_date: "2026-12-01", servico: "Licença sanitária",
  service_stages: [
    { position: 2, name: "Protocolar na vigilância", status: "blocked", blocked_reason: "Falta o alvará dos bombeiros", blocked_at: "2026-12-02" },
    { position: 1, name: "Levantar documentos", status: "done", done_at: "2026-11-10" },
    { position: 3, name: "Vistoria", status: "todo" },
  ],
};

describe("IA do cliente: entrada", () => {
  it("exige a pergunta e, na conversa do cliente, um id válido", () => {
    expect(validarConversa({ pergunta: "  oi " }, false)).toEqual({ ok: false, erro: "Escreva a sua pergunta." });
    expect(validarConversa({ pergunta: "x".repeat(1001) }, false)).toMatchObject({ ok: false });
    expect(validarConversa({ pergunta: "Como está a carteira?" }, false)).toEqual({ ok: true, entrada: { pergunta: "Como está a carteira?", clienteId: null } });
    expect(validarConversa({ pergunta: "Como está?", client_id: "1; drop table" }, true)).toEqual({ ok: false, erro: "Cliente não encontrado." });
    expect(validarConversa({ pergunta: "Como está?", client_id: CLIENTE }, true)).toEqual({ ok: true, entrada: { pergunta: "Como está?", clienteId: CLIENTE } });
  });
});

describe("IA do cliente: contexto", () => {
  it("LGPD: CPF, CNPJ, contato, e-mail e telefone do cliente não vão ao modelo, mesmo vindo na linha do banco", () => {
    const linhaDoBanco = {
      name: "Rota Sul Transportes Ltda", trade_name: "Rota Sul", document_kind: "cnpj", document: "31204587000162",
      contact_name: "Paulo Henrique", contact_email: "paulo@rotasul.com.br", contact_phone: "51999990000", city: "Porto Alegre", state: "RS",
    };
    const pf = { name: "Joana Prado", document_kind: "cpf", document: "52998224725", contact_name: "Joana" };
    for (const cliente of [linhaDoBanco, pf]) {
      const texto = contextoDoCliente({ cliente, rts: [], projetos: [], acoes: [], documentos: [], financeiro: [], hoje });
      for (const dado of [cliente.document, "CNPJ", "CPF", "contato:", "Paulo Henrique", "paulo@rotasul.com.br", "51999990000"]) expect(texto).not.toContain(dado);
    }
  });

  it("descreve o cliente, a RT, o serviço travado, o histórico e o financeiro", () => {
    const texto = contextoDoCliente({
      cliente: { name: "Rota Sul Transportes Ltda", trade_name: "Rota Sul", city: "Porto Alegre", state: "RS" },
      rts: [{ document_type: "ART", document_number: "123", status: "active", start_date: "2026-01-01", end_date: "2026-12-31", crq_region: "CRQ-V", monthly_fee_cents: 180000 }],
      projetos: [licenca, { ...licenca, id: "prt", title: "Responsabilidade técnica (ART 123)", servico: "Responsabilidade técnica", recurring: true, ehRt: true, service_stages: [] }],
      acoes: [
        { action_date: "2026-12-02", category: "orientacao", description: "Pedi o alvará ao cliente", service_id: "p1" },
        { action_date: "2026-12-01", category: "visita", description: "Visita mensal", service_id: "prt", rt_id: "r1" },
      ],
      documentos: [{ name: "contrato-social.pdf", uploaded_at: "2026-11-05T10:00:00Z", service_id: "p1" }],
      financeiro: [{ description: "Entrada da licença", amount_cents: 175000, due_date: "2026-11-05", paid_on: null }],
      hoje,
    });
    expect(texto).toContain("CLIENTE: Rota Sul (razão social: Rota Sul Transportes Ltda), Porto Alegre/RS.");
    expect(texto).toContain("honorário R$ 1.800,00/mês");
    expect(texto).toContain('Serviço "Licença sanitária 2027" (Licença sanitária, não recorrente): em andamento, 33% das etapas concluídas (1 de 3).');
    // O serviço da RT não se repete: a RT já está no bloco dela
    expect(texto).not.toContain('Serviço "Responsabilidade técnica');
    expect(texto).toContain("01/12/2026 · Visita técnica · RT: Visita mensal");
    expect(texto).not.toMatch(/renda|projeto/i);
    expect(texto).toContain("Prazo 01/12/2026 (ATRASADO)");
    expect(texto).toContain('Travado na etapa "Protocolar na vigilância" desde 02/12/2026. Motivo: Falta o alvará dos bombeiros');
    // Etapas em ordem de posição
    expect(texto.indexOf("1. Levantar documentos")).toBeLessThan(texto.indexOf("2. Protocolar na vigilância"));
    expect(texto).toContain('02/12/2026 · Orientação · serviço "Licença sanitária 2027": Pedi o alvará ao cliente');
    expect(texto).toContain("contrato-social.pdf");
    expect(texto).toContain("EM ATRASO");
  });

  it("deixa claro quando não há RT, outro serviço nem histórico", () => {
    const texto = contextoDoCliente({ cliente: { name: "Sítio Boa Água" }, rts: [], projetos: [], acoes: [], documentos: [], financeiro: [], hoje });
    expect(texto).toContain("nenhuma RT com este cliente");
    expect(texto).toContain("nenhum outro serviço com este cliente");
    expect(texto).toContain("nada registrado no diário");
    expect(texto).not.toContain("FINANCEIRO");
  });

  it("resume a carteira, soma os recorrentes por mês e deixa de fora os serviços concluídos há mais de 90 dias", () => {
    const antigo: LinhaProjeto = { ...licenca, id: "p2", title: "Poço 2025", status: "done", done_at: "2026-06-01", service_stages: [] };
    const texto = contextoDaCarteira({
      clientes: [{ id: CLIENTE, name: "Rota Sul" }, { id: "c2", name: "Essenza", city: "Canoas" }],
      rts: [{ document_type: "ART", status: "active", start_date: "2026-01-01", end_date: "2026-12-31", monthly_fee_cents: 180000, client_id: CLIENTE }],
      projetos: [
        licenca, antigo,
        { ...licenca, id: "p3", title: "Consultoria mensal: Rota Sul", servico: "Consultoria mensal", recurring: true, price_cents: 120000, due_date: null, service_stages: [] },
        { ...licenca, id: "prt", title: "Responsabilidade técnica (ART)", servico: "Responsabilidade técnica", recurring: true, ehRt: true, price_cents: 180000, service_stages: [] },
      ],
      hoje,
    });
    expect(texto).toContain("RESUMO: 2 clientes; 1 RTs em vigor; 1 outros serviços recorrentes ativos; recorrente por mês R$ 3.000,00 (RTs ativas e demais recorrentes); 1 serviços não recorrentes em andamento (R$ 3.500,00 combinados).");
    expect(texto).toContain('Serviço "Consultoria mensal: Rota Sul" (Consultoria mensal, recorrente, cobra todo mês): ativo, sem etapas.');
    expect(texto).toContain("Valor R$ 1.200,00/mês");
    expect(texto).not.toContain("Responsabilidade técnica (ART)");
    expect(texto).toContain("CLIENTE Essenza (Canoas): sem RT em vigor nem outro serviço.");
    expect(texto).not.toContain("Poço 2025");
  });
});

describe("IA do cliente: prospecção e proposta", () => {
  it("diz que a empresa ainda não contratou, a necessidade, o segmento e a proposta em aberto (a de RT inclusa)", () => {
    const proposta: LinhaProjeto = {
      id: "p9", client_id: CLIENTE, title: "Responsabilidade técnica: Condomínio", status: "proposal", price_cents: 90000, start_date: "2026-12-13",
      servico: "Responsabilidade técnica", recurring: true, ehRt: true, scope: "Visita mensal com análise da água", valid_until: "2026-12-30",
    };
    const texto = contextoDoCliente({
      cliente: { name: "Condomínio Parque das Águas", segment: "Piscina e condomínio", prospect: true, need: "A vigilância pediu RT para a piscina." },
      rts: [], projetos: [proposta], acoes: [], documentos: [], financeiro: [], hoje,
    });
    expect(texto).toContain("segmento: Piscina e condomínio");
    expect(texto).toContain("EMPRESA EM PROSPECÇÃO: ainda não contratou nenhum serviço. Necessidade anotada: A vigilância pediu RT para a piscina.");
    expect(texto).toContain("PROPOSTA enviada, aguardando o cliente aceitar (ainda não contratado)");
    expect(texto).toContain("Proposta válida até 30/12/2026.");
    expect(texto).toContain("O que será entregue: Visita mensal com análise da água");
  });

  it("na carteira, a empresa em prospecção aparece marcada, com a proposta", () => {
    const texto = contextoDaCarteira({
      clientes: [{ id: CLIENTE, name: "Limpa Bem", segment: "Saneantes e produtos de limpeza", prospect: true, need: "Precisa de AFE." }],
      rts: [],
      projetos: [{ id: "p8", client_id: CLIENTE, title: "AFE Anvisa: Limpa Bem", status: "proposal", start_date: "2026-12-17", servico: "AFE Anvisa", price_cents: 520000 }],
      hoje,
    });
    expect(texto).toContain("EMPRESA EM PROSPECÇÃO Limpa Bem [Saneantes e produtos de limpeza] Necessidade: Precisa de AFE.");
    expect(texto).toContain("AFE Anvisa: Limpa Bem");
  });
});

describe("IA do cliente: prompt e resposta", () => {
  it("manda os dados e a pergunta delimitados, com as últimas trocas no meio", () => {
    const anteriores = Array.from({ length: 10 }, (_, i) => ({ role: (i % 2 ? "assistant" : "user") as "user" | "assistant", content: `m${i}` }));
    const msgs = montarMensagensConversa("cliente_conversar", "CONTEXTO", anteriores, "E agora?", null);
    expect(msgs[0].content).toContain(PROMPT_PADRAO_CLIENTE);
    expect(msgs[0].content).toContain(PROMPT_FIXO_CONVERSA);
    expect(msgs[1].content).toBe("<dados>\nCONTEXTO\n</dados>");
    expect(msgs).toHaveLength(3 + 8 + 1);
    expect(msgs[3].content).toBe("<pergunta>\nm2\n</pergunta>");
    expect(msgs[4].content).toBe(JSON.stringify({ resposta: "m3" }));
    expect(msgs.at(-1)!.content).toBe("<pergunta>\nE agora?\n</pergunta>");
  });

  it("usa as instruções da gestão no lugar do padrão, mas mantém a parte fixa", () => {
    const msgs = montarMensagensConversa("carteira_conversar", "X", [], "Oi?", "Responda em tópicos.");
    expect(msgs[0].content).toContain("Responda em tópicos.");
    expect(msgs[0].content).not.toContain(PROMPT_PADRAO_CLIENTE);
    expect(msgs[0].content).toContain(PROMPT_FIXO_CONVERSA);
  });

  it("aceita só JSON com a resposta preenchida", () => {
    expect(lerConversa('{"resposta": "  Está travado na vistoria.  "}')).toEqual({ resposta: "Está travado na vistoria." });
    expect(lerConversa("{ quebrado")).toBeNull();
    expect(lerConversa('{"resposta": ""}')).toBeNull();
    expect(lerConversa('{"outra": "x"}')).toBeNull();
  });
});

describe("Leitura tolerante da resposta da IA", () => {
  it("aceita quebra de linha crua dentro do texto, cercas de código e frase em volta", () => {
    expect(lerConversa('{"resposta": "Serviços:\n- Licença sanitária\n- AFE"}')).toEqual({ resposta: "Serviços:\n- Licença sanitária\n- AFE" });
    expect(lerConversa('```json\n{"resposta": "Tudo em dia."}\n```')).toEqual({ resposta: "Tudo em dia." });
    expect(lerConversa('Segue: {"resposta": "Tudo em dia."} Abraço.')).toEqual({ resposta: "Tudo em dia." });
  });

  it("texto puro vale como resposta; JSON quebrado ou sem resposta, não", () => {
    expect(lerConversa("Nenhum serviço travado.")).toEqual({ resposta: "Nenhum serviço travado." });
    expect(lerConversa('{"resposta": "sem fechar')).toBeNull();
    expect(lerConversa('{"outra": "x"}')).toBeNull();
    expect(lerConversa("")).toBeNull();
  });
});
