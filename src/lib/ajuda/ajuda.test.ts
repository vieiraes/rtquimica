import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROTAS } from "../rotas";
import { paginasDoPapel } from "../papeis";
import { TOPICOS } from "./index";
import { buscar, normalizar, podeVer, porGrupo, proximo, TOPICO_DA_PAGINA, topicoDaPagina, topicosDoPapel } from "./busca";
import { GRUPOS, TELAS, type Topico } from "./tipos";

const QUIMICOS = ["tenant_admin", "tenant_member"] as const;

describe("conteúdo da Central de ajuda", () => {
  it("cada assunto tem id único, em minúsculas com hífen, e grupo conhecido", () => {
    const ids = TOPICOS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of TOPICOS) {
      expect(t.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(GRUPOS.map((g) => g.id)).toContain(t.grupo);
      expect(t.titulo.trim()).not.toBe("");
      expect(t.resumo.trim()).not.toBe("");
      expect(t.blocos.length).toBeGreaterThan(0);
    }
  });

  it("toda captura citada existe em public/ajuda", () => {
    for (const t of TOPICOS) {
      for (const b of t.blocos) {
        if (b.tipo !== "tela") continue;
        expect(TELAS).toContain(b.imagem);
        expect(existsSync(path.resolve(process.cwd(), "public/ajuda", `${b.imagem}.webp`)), `${t.id}: ${b.imagem}.webp`).toBe(true);
      }
    }
  });

  it("botão \"Abrir a tela\" leva a uma página que quem lê o assunto pode abrir", () => {
    for (const t of TOPICOS) {
      if (!t.pagina) continue;
      expect(Object.keys(ROTAS)).toContain(t.pagina);
      const leitores = t.papeis ?? QUIMICOS;
      for (const papel of leitores) expect(paginasDoPapel(papel), `${t.id} → ${t.pagina} (${papel})`).toContain(t.pagina);
    }
  });

  it("a ajuda da tela aponta para assunto que existe; o químico tem um em toda página dele", () => {
    for (const [pagina, id] of Object.entries(TOPICO_DA_PAGINA)) expect(TOPICOS.find((t) => t.id === id), `${pagina} → ${id}`).toBeDefined();
    for (const papel of QUIMICOS) {
      for (const pagina of paginasDoPapel(papel).filter((p) => p !== "ajuda")) expect(topicoDaPagina(TOPICOS, pagina, papel), `${pagina} (${papel})`).not.toBeNull();
    }
    expect(topicoDaPagina(TOPICOS, "plataforma", "superadmin")).toBe("gestao-clientes");
    // Perfil da gestão não tem assunto próprio: sem link, em vez de abrir um assunto que ela não vê
    expect(topicoDaPagina(TOPICOS, "perfil", "superadmin")).toBeNull();
  });

  it("tabelas têm o mesmo número de colunas em todas as linhas e negrito sempre fechado", () => {
    for (const t of TOPICOS) {
      for (const b of t.blocos) if (b.tipo === "tabela") for (const linha of b.linhas) expect(linha.length, `${t.id}: ${linha[0]}`).toBe(b.colunas.length);
      const textos = JSON.stringify(t);
      expect((textos.match(/\*\*/g) ?? []).length % 2, `${t.id}: ** sem par`).toBe(0);
    }
  });

  it("não usa os termos que saíram do produto (no lugar: serviço, recorrente por mês, em andamento)", () => {
    for (const t of TOPICOS) expect(normalizar(JSON.stringify(t)), t.id).not.toMatch(/projeto|renda (fixa|variavel)/);
  });

  it("Serviços (e o endereço antigo) abre o assunto dos serviços", () => {
    expect(topicoDaPagina(TOPICOS, "servicos", "tenant_member")).toBe("servicos");
    expect(topicoDaPagina(TOPICOS, "projetos", "tenant_member")).toBe("servicos");
    // /responsabilidades e /conformidade abrem a mesma lista de Serviços, filtrada pelo tipo RT
    expect(topicoDaPagina(TOPICOS, "rts", "tenant_member")).toBe("servicos");
    expect(topicoDaPagina(TOPICOS, "checklist", "tenant_member")).toBe("servicos");
  });

  it("não descreve telas que saíram (abas de Serviços, Quadro do CRQ, contador no menu, cartões de RT do Dashboard, Como usar esta tela)", () => {
    for (const t of TOPICOS) {
      expect(normalizar(JSON.stringify(t)), t.id).not.toMatch(/aba \*\*(responsabilidade tecnica|todos os servicos)|botao \*\*nova rt\*\* no alto|contador ao lado de|ao lado de \*\*servicos\*\*, no menu|\*\*quadro do crq\*\*|coluna \*\*(comunicar inicio|inicio comunicado|comunicar encerramento)|como usar esta tela|cartao \*\*(vencem em|alertas pendentes|conformidade media|empresas com rt)/);
    }
  });

  it("a conformidade e a comunicação ao CRQ ficam na ficha do serviço da RT", () => {
    const texto = (id: string) => normalizar(JSON.stringify(TOPICOS.find((t) => t.id === id)));
    expect(texto("conformidade")).toContain("ficha do servico");
    expect(texto("comunicar-crq")).toContain("painel **comunicacao ao crq**");
  });

  it("o primeiro assunto do químico é \"Primeiros passos\"", () => {
    expect(porGrupo(topicosDoPapel(TOPICOS, "tenant_member"))[0].topicos[0].id).toBe("primeiros-passos");
  });
});

describe("quem vê cada assunto", () => {
  const de = (papeis?: Topico["papeis"]): Topico => ({ id: "x", grupo: "comece", titulo: "X", resumo: "x", blocos: [{ tipo: "texto", texto: "x" }], papeis });

  it("sem papeis: todo químico vê; a gestão não", () => {
    expect(podeVer(de(), "tenant_admin")).toBe(true);
    expect(podeVer(de(), "tenant_member")).toBe(true);
    expect(podeVer(de(), "superadmin")).toBe(false);
  });

  it("assunto da Equipe só para o titular; da gestão só para o superadmin", () => {
    expect(podeVer(de(["tenant_admin"]), "tenant_member")).toBe(false);
    expect(podeVer(de(["superadmin"]), "superadmin")).toBe(true);
    expect(podeVer(de(["superadmin"]), "tenant_admin")).toBe(false);
    expect(podeVer(de(["superadmin"]), null)).toBe(false);
  });

  it("a gestão não vê os assuntos do químico; o químico não vê os da gestão", () => {
    expect(topicosDoPapel(TOPICOS, "superadmin").every((t) => t.grupo === "gestao")).toBe(true);
    expect(topicosDoPapel(TOPICOS, "tenant_admin").some((t) => t.grupo === "gestao")).toBe(false);
  });
});

describe("busca da ajuda", () => {
  const quimico = topicosDoPapel(TOPICOS, "tenant_admin");

  it("ignora acento e maiúsculas", () => {
    expect(normalizar("Comunicação AO CRQ")).toBe("comunicacao ao crq");
    expect(buscar(quimico, "comunicacao crq").map((r) => r.topico.id)).toContain("comunicar-crq");
  });

  it("exige todas as palavras e põe o título na frente", () => {
    const r = buscar(quimico, "carnê leão");
    expect(r[0].topico.id).toBe("carne-leao");
    expect(buscar(quimico, "carnê xyzinexistente")).toEqual([]);
  });

  it("termo curto demais não busca", () => {
    expect(buscar(quimico, "a")).toEqual([]);
    expect(buscar(quimico, "   ")).toEqual([]);
  });

  it("mostra um trecho com o termo achado no corpo", () => {
    const r = buscar(quimico, "protocolo");
    expect(r.length).toBeGreaterThan(0);
    expect(normalizar(r.find((x) => x.trecho)!.trecho)).toContain("protocolo");
  });

  it("próximo assunto segue a ordem do menu e acaba no último", () => {
    const ordem = porGrupo(quimico).flatMap((g) => g.topicos);
    expect(proximo(quimico, ordem[0].id)?.id).toBe(ordem[1].id);
    expect(proximo(quimico, ordem[ordem.length - 1].id)).toBeNull();
  });
});
