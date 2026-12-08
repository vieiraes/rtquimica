import { describe, expect, it } from "vitest";
import { combina, paraCampoData, passaFiltroCliente, passaFiltroConta, rotuloSituacao, tomSituacao, type Escritorio } from "./plataforma";
import {
  confirmaExclusao, eventoMantemPausa, validarEdicaoEscritorio, validarEdicaoQuimico, validarNovoCliente,
} from "../../supabase/functions/_shared/plataforma";

const base: Escritorio = { id: "t1", name: "Assessoria Silva", plan: "basic" };

describe("situação do cliente na Plataforma", () => {
  const hoje = new Date("2026-12-08T12:00:00Z").getTime();

  it("mostra a situação com a data certa (teste usa o fim do teste; as outras, o pago até)", () => {
    expect(rotuloSituacao({ ...base, subscription_status: "trial", trial_ends_at: "2026-12-15T12:00:00Z" }, hoje)).toBe("Teste grátis até 15/12/2026");
    expect(rotuloSituacao({ ...base, subscription_status: "active", paid_until: "2027-01-10T12:00:00Z" }, hoje)).toBe("Ativa até 10/01/2027");
    expect(rotuloSituacao({ ...base, subscription_status: "active" }, hoje)).toBe("Ativa");
    expect(rotuloSituacao({ ...base, subscription_status: "paused", paid_until: "2027-01-10T12:00:00Z" }, hoje)).toBe("Pausada");
    expect(rotuloSituacao({ ...base, subscription_status: "canceled", paid_until: "2026-11-01T12:00:00Z" }, hoje)).toBe("Cancelada");
    expect(rotuloSituacao({ ...base, subscription_status: "active", archived_at: "2026-12-01T12:00:00Z" }, hoje)).toBe("Arquivado");
  });

  it("data vencida não aparece como em dia: mostra quando venceu ou quando o teste terminou", () => {
    expect(rotuloSituacao({ ...base, subscription_status: "active", paid_until: "2026-11-23T12:00:00Z" }, hoje)).toBe("Vencida em 23/11/2026");
    expect(rotuloSituacao({ ...base, subscription_status: "trial", trial_ends_at: "2026-10-31T12:00:00Z" }, hoje)).toBe("Teste terminou em 31/10/2026");
    expect(rotuloSituacao({ ...base, subscription_status: "trial" }, hoje)).toBe("Teste encerrado");
    // Dentro da tolerância de 5 dias o acesso continua: o selo ainda mostra a data de pagamento
    expect(rotuloSituacao({ ...base, subscription_status: "active", paid_until: "2026-12-06T12:00:00Z" }, hoje)).toBe("Ativa até 06/12/2026");
  });

  it("cor do selo: verde em dia, âmbar em teste ou pendente, vermelho sem acesso (vencida, pausada, cancelada, arquivada)", () => {
    expect(tomSituacao({ ...base, subscription_status: "active", paid_until: "2027-01-10T12:00:00Z" }, hoje)).toBe("ativa");
    expect(tomSituacao({ ...base, subscription_status: "trial", trial_ends_at: "2026-12-15T12:00:00Z" }, hoje)).toBe("pendente");
    expect(tomSituacao({ ...base, subscription_status: "past_due", paid_until: "2026-12-06T12:00:00Z" }, hoje)).toBe("pendente");
    expect(tomSituacao({ ...base, subscription_status: "active", paid_until: "2026-11-23T12:00:00Z" }, hoje)).toBe("vencida");
    expect(tomSituacao({ ...base, subscription_status: "trial", trial_ends_at: "2026-10-31T12:00:00Z" }, hoje)).toBe("vencida");
    expect(tomSituacao({ ...base, subscription_status: "paused" }, hoje)).toBe("vencida");
    expect(tomSituacao({ ...base, subscription_status: "canceled" }, hoje)).toBe("vencida");
    expect(tomSituacao({ ...base, subscription_status: "active", archived_at: "2026-12-01" }, hoje)).toBe("vencida");
  });

  it("filtros: em uso, pausados, arquivados e todos", () => {
    const ativo = { ...base, subscription_status: "active" };
    const pausado = { ...base, subscription_status: "paused" };
    const arquivado = { ...base, subscription_status: "paused", archived_at: "2026-12-01" };
    expect([ativo, pausado, arquivado].map((e) => passaFiltroCliente(e, "ativos"))).toEqual([true, false, false]);
    expect([ativo, pausado, arquivado].map((e) => passaFiltroCliente(e, "pausados"))).toEqual([false, true, false]);
    expect([ativo, pausado, arquivado].map((e) => passaFiltroCliente(e, "arquivados"))).toEqual([false, false, true]);
    expect([ativo, pausado, arquivado].map((e) => passaFiltroCliente(e, "todos"))).toEqual([true, true, true]);
  });

  it("busca sem acento e sem diferença de maiúsculas, em qualquer campo", () => {
    expect(combina("quimica", "Assessoria Química")).toBe(true);
    expect(combina("SILVA", null, "joao.silva@exemplo.com")).toBe(true);
    expect(combina("  ", "qualquer")).toBe(true);
    expect(combina("souza", "Assessoria Silva", undefined)).toBe(false);
  });

  it("contas excluídas só aparecem no filtro Excluídos", () => {
    expect(passaFiltroConta("tenant_member", false, "quimicos")).toBe(true);
    expect(passaFiltroConta("tenant_member", true, "quimicos")).toBe(false);
    expect(passaFiltroConta("tenant_member", true, "excluidos")).toBe(true);
    expect(passaFiltroConta("superadmin", false, "gestao")).toBe(true);
    expect(passaFiltroConta("superadmin", false, "quimicos")).toBe(false);
    expect(passaFiltroConta("tenant_admin", false, "todos")).toBe(true);
  });

  it("data do banco vira AAAA-MM-DD para o campo de data", () => {
    expect(paraCampoData("2026-12-15T15:00:00Z")).toBe("2026-12-15");
    expect(paraCampoData(null)).toBe("");
  });
});

describe("regras da função plataforma", () => {
  it("cliente novo: escritório vazio vira o nome do químico (independente); e-mails minúsculos", () => {
    const r = validarNovoCliente({ nome: "  Ana  Lima ", email: " ANA@Exemplo.com ", escritorio: "", email_cobranca: "" });
    expect(r).toEqual({ ok: true, valor: { escritorio: "Ana Lima", nome: "Ana Lima", email: "ana@exemplo.com", emailCobranca: null, celular: null } });
  });

  it("cliente novo: recusa nome curto, e-mail ruim e e-mail de cobrança ruim", () => {
    expect(validarNovoCliente({ nome: "A", email: "a@b.com" })).toMatchObject({ ok: false });
    expect(validarNovoCliente({ nome: "Ana", email: "ana" })).toMatchObject({ ok: false, erro: "E-mail do titular inválido." });
    expect(validarNovoCliente({ nome: "Ana", email: "ana@b.com", email_cobranca: "x" })).toMatchObject({ ok: false, erro: "E-mail de cobrança inválido." });
    expect(validarNovoCliente({ nome: "Ana", email: "ana@b.com", celular: "(11) 98765-4321" })).toMatchObject({ ok: true, valor: { celular: "5511987654321" } });
    expect(validarNovoCliente({ nome: "Ana", email: "ana@b.com", celular: "1234" })).toMatchObject({ ok: false, erro: expect.stringMatching(/^Celular inválido/) });
  });

  it("edição do escritório: datas AAAA-MM-DD valem até o fim do dia; vazio limpa; situação precisa existir", () => {
    const r = validarEdicaoEscritorio({ nome: "Escritório", email_cobranca: "", situacao: "active", fim_teste: "", pago_ate: "2027-01-10" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.valor.trial_ends_at).toBeNull();
      expect(r.valor.billing_email).toBeNull();
      expect(new Date(r.valor.paid_until!).getHours()).toBe(23);
    }
    expect(validarEdicaoEscritorio({ nome: "Escritório", situacao: "vip" })).toMatchObject({ ok: false, erro: "Situação da assinatura inválida." });
    expect(validarEdicaoEscritorio({ nome: "Escritório", situacao: "trial", fim_teste: "10/01/2027" })).toMatchObject({ ok: false, erro: "Data de fim do teste inválida." });
  });

  it("edição do químico: nome e e-mail obrigatórios", () => {
    expect(validarEdicaoQuimico({ nome: "Carla Souza", email: "CARLA@x.com" })).toEqual({ ok: true, valor: { nome: "Carla Souza", email: "carla@x.com", celular: null } });
    expect(validarEdicaoQuimico({ nome: "Carla Souza", email: "carla@x.com", celular: "+55 21 99876-5432" })).toMatchObject({ ok: true, valor: { celular: "5521998765432" } });
    expect(validarEdicaoQuimico({ nome: "Carla Souza", email: "carla@x.com", celular: "(00) 99999-9999" })).toMatchObject({ ok: false });
    expect(validarEdicaoQuimico({ nome: "", email: "carla@x.com" })).toMatchObject({ ok: false });
  });

  it("exclusão definitiva só com o nome digitado igual (ignora maiúsculas e espaços extras)", () => {
    expect(confirmaExclusao("  assessoria   SILVA ", "Assessoria Silva")).toBe(true);
    expect(confirmaExclusao("Assessoria", "Assessoria Silva")).toBe(false);
    expect(confirmaExclusao("", "")).toBe(false);
  });

  it("pausa: só o pagamento aprovado da Kiwify reativa", () => {
    expect(eventoMantemPausa("paused", "active")).toBe(false);
    expect(eventoMantemPausa("paused", "past_due")).toBe(true);
    expect(eventoMantemPausa("paused", "canceled")).toBe(true);
    expect(eventoMantemPausa("active", "past_due")).toBe(false);
  });
});
