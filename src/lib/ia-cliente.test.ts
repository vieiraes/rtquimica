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
  project_stages: [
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
  it("descreve o cliente, a RT, o projeto travado, o histórico e o financeiro", () => {
    const texto = contextoDoCliente({
      cliente: { name: "Rota Sul Transportes Ltda", trade_name: "Rota Sul", document_kind: "cnpj", document: "31204587000162", city: "Porto Alegre", state: "RS" },
      rts: [{ document_type: "ART", document_number: "123", status: "active", start_date: "2026-01-01", end_date: "2026-12-31", crq_region: "CRQ-V", monthly_fee_cents: 180000 }],
      projetos: [licenca],
      acoes: [{ action_date: "2026-12-02", category: "orientacao", description: "Pedi o alvará ao cliente", project_id: "p1" }],
      documentos: [{ name: "contrato-social.pdf", uploaded_at: "2026-11-05T10:00:00Z", project_id: "p1" }],
      financeiro: [{ description: "Entrada da licença", amount_cents: 175000, due_date: "2026-11-05", paid_on: null }],
      hoje,
    });
    expect(texto).toContain("CLIENTE: Rota Sul (razão social: Rota Sul Transportes Ltda), CNPJ 31204587000162");
    expect(texto).toContain("honorário R$ 1.800,00/mês");
    expect(texto).toContain('Projeto "Licença sanitária 2027" (Licença sanitária): em andamento, 33% concluído (1 de 3 etapas).');
    expect(texto).toContain("Prazo 01/12/2026 (ATRASADO)");
    expect(texto).toContain('Travado na etapa "Protocolar na vigilância" desde 02/12/2026. Motivo: Falta o alvará dos bombeiros');
    // Etapas em ordem de posição
    expect(texto.indexOf("1. Levantar documentos")).toBeLessThan(texto.indexOf("2. Protocolar na vigilância"));
    expect(texto).toContain('02/12/2026 · Orientação · projeto "Licença sanitária 2027": Pedi o alvará ao cliente');
    expect(texto).toContain("contrato-social.pdf");
    expect(texto).toContain("EM ATRASO");
  });

  it("deixa claro quando não há RT, projeto nem histórico", () => {
    const texto = contextoDoCliente({ cliente: { name: "Sítio Boa Água" }, rts: [], projetos: [], acoes: [], documentos: [], financeiro: [], hoje });
    expect(texto).toContain("nenhuma RT com este cliente");
    expect(texto).toContain("nenhum projeto com este cliente");
    expect(texto).toContain("nada registrado no diário");
    expect(texto).not.toContain("FINANCEIRO");
  });

  it("resume a carteira e deixa de fora os projetos concluídos há mais de 90 dias", () => {
    const antigo: LinhaProjeto = { ...licenca, id: "p2", title: "Poço 2025", status: "done", done_at: "2026-06-01", project_stages: [] };
    const texto = contextoDaCarteira({
      clientes: [{ id: CLIENTE, name: "Rota Sul" }, { id: "c2", name: "Essenza", city: "Canoas" }],
      rts: [{ document_type: "ART", status: "active", start_date: "2026-01-01", end_date: "2026-12-31", monthly_fee_cents: 180000, client_id: CLIENTE }],
      projetos: [licenca, antigo],
      hoje,
    });
    expect(texto).toContain("RESUMO: 2 clientes; 1 RTs em vigor (renda fixa R$ 1.800,00/mês); 1 projetos em andamento (R$ 3.500,00 combinados).");
    expect(texto).toContain("CLIENTE Essenza (Canoas): sem RT em vigor nem projeto.");
    expect(texto).not.toContain("Poço 2025");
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
    expect(lerConversa("Está travado")).toBeNull();
    expect(lerConversa('{"resposta": ""}')).toBeNull();
    expect(lerConversa('{"outra": "x"}')).toBeNull();
  });
});
