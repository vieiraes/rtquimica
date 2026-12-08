import { describe, expect, it } from "vitest";
import type { RT, RtInsertPayload } from "../types";
import { camposEditaveis, mudancasRt, regrasEdicao, textoDiarioEdicao } from "./edicao-rt";
import { transicaoCrq } from "./comunicacao-crq";

const rt: RT = {
  id: "1", empresa: "Laboratório Alfa", cnpj: "11.222.333/0001-81", documento: "TRT", numero: "Sem número", numeroDocumento: null,
  inicio: "01/12/2026", vigencia: "01/12/2027", inicioIso: "2026-12-01", vigenciaIso: "2027-12-01", status: "Pendente",
  regional: "CRQ-IV", progresso: null, observacoes: null, crqInicioEm: null,
};
const form = (extra: Partial<RtInsertPayload> = {}): RtInsertPayload => ({
  empresa: "Laboratório Alfa", cnpj: "11222333000181", documento: "TRT", numero: "", inicio: "2026-12-01", vigencia: "2027-12-01",
  regional: "CRQ-IV", observacoes: "", ...extra,
});

describe("editar RT", () => {
  it("sem mudança real não acusa nada (máscara do CNPJ e espaços não contam)", () => {
    expect(mudancasRt(rt, form({ empresa: "  Laboratório Alfa " }))).toEqual([]);
  });

  it("lista antes e depois de cada campo mudado, com datas no formato brasileiro", () => {
    const m = mudancasRt(rt, form({ numero: "TRT-2026-1", vigencia: "2028-06-01" }));
    expect(m).toEqual([
      { campo: "numero", rotulo: "Número do documento", antes: "sem número", depois: "TRT-2026-1" },
      { campo: "vigencia", rotulo: "Data de vigência", antes: "01/12/2027", depois: "01/06/2028" },
    ]);
  });

  it("antes da comunicação ao CRQ: tudo livre, sem diário nem confirmação", () => {
    const m = mudancasRt(rt, form({ empresa: "Alfa Química", regional: "CRQ-III" }));
    expect(regrasEdicao(rt, m)).toEqual({ comunicada: false, sensiveis: [], paraDiario: [], avisoInicio: false });
  });

  it("depois da comunicação: empresa, CNPJ e regional pedem confirmação; observação não vai para o diário", () => {
    const comunicada = { ...rt, status: "Ativa" as const, crqInicioEm: "2026-12-02T10:00:00Z" };
    const m = mudancasRt(comunicada, form({ empresa: "Alfa Química", inicio: "2026-11-30", observacoes: "contrato renovado" }));
    const r = regrasEdicao(comunicada, m);
    expect(r.sensiveis.map((x) => x.campo)).toEqual(["empresa"]);
    expect(r.paraDiario.map((x) => x.campo)).toEqual(["empresa", "inicio"]);
    expect(r.avisoInicio).toBe(true);
    expect(textoDiarioEdicao(comunicada, r.paraDiario)).toBe(
      "Dados da RT corrigidos depois da comunicação ao CRQ-IV. Nome da empresa: Laboratório Alfa → Alfa Química; Data de início: 01/12/2026 → 30/11/2026.",
    );
  });

  it("RT encerrada: só as observações mudam", () => {
    const encerrada = { ...rt, status: "Cancelada" as const };
    expect(camposEditaveis(encerrada)).toEqual(["observacoes"]);
    expect(mudancasRt(encerrada, form({ empresa: "Outra", observacoes: "encerrada a pedido" })).map((x) => x.campo)).toEqual(["observacoes"]);
  });
});

describe("quadro do CRQ: desfazer encerramento", () => {
  it("volta para a coluna que segue a comunicação do início", () => {
    expect(transicaoCrq("comunicar-encerramento", "comunicar-inicio")).toEqual({ tipo: "reabrir" });
    expect(transicaoCrq("comunicar-encerramento", "inicio-comunicado", true)).toEqual({ tipo: "reabrir" });
    expect(transicaoCrq("comunicar-encerramento", "inicio-comunicado", false)?.tipo).toBe("bloqueada");
  });

  it("encerramento já comunicado ao CRQ não volta", () => {
    const t = transicaoCrq("encerramento-comunicado", "inicio-comunicado", true);
    expect(t).toMatchObject({ tipo: "bloqueada" });
    expect(t && "motivo" in t ? t.motivo : "").toContain("cadastre uma nova RT");
  });
});
