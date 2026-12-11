import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  alternarAntecedencia, chaveVapidParaBytes, dadosDaInscricao, descreverAparelho, destinoDoAviso, detectarSuporte, ehErroDoServicoDePush, ehIos,
  estadoDoPush, type AmbientePush,
} from "./notificacoes";
import { rotaDaMensagemDoSw } from "./instalar-app";
import { alvoDaUrl } from "./agenda";

const UA_IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
const UA_ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const UA_LINUX = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const completo: AmbientePush = { userAgent: UA_LINUX, platform: "Linux x86_64", maxTouchPoints: 0, standalone: false, temServiceWorker: true, temPushManager: true, temNotification: true };

describe("suporte do aparelho", () => {
  it("navegador com service worker, PushManager e Notification é suportado", () => {
    expect(detectarSuporte(completo)).toBe("suportado");
    expect(detectarSuporte({ ...completo, userAgent: UA_ANDROID })).toBe("suportado");
  });
  it("falta qualquer peça: não suportado", () => {
    expect(detectarSuporte({ ...completo, temPushManager: false })).toBe("nao-suportado");
    expect(detectarSuporte({ ...completo, temServiceWorker: false })).toBe("nao-suportado");
    expect(detectarSuporte({ ...completo, temNotification: false })).toBe("nao-suportado");
  });
  it("iPhone no Safari comum precisa instalar na tela inicial; instalado, depende do navegador", () => {
    const iphone = { ...completo, userAgent: UA_IPHONE, platform: "iPhone", maxTouchPoints: 5, temPushManager: false };
    expect(detectarSuporte(iphone)).toBe("ios-sem-instalar");
    expect(detectarSuporte({ ...iphone, standalone: true, temPushManager: true })).toBe("suportado");
    expect(detectarSuporte({ ...iphone, standalone: true })).toBe("nao-suportado");
  });
  it("iPad novo se apresenta como Mac, mas tem toque", () => {
    expect(ehIos({ userAgent: UA_LINUX, platform: "MacIntel", maxTouchPoints: 5 })).toBe(true);
    expect(ehIos({ userAgent: UA_LINUX, platform: "MacIntel", maxTouchPoints: 0 })).toBe(false);
  });
});

describe("estado mostrado na tela", () => {
  const base = { suporte: "suportado" as const, permissao: "default" as const, inscrito: false, temChave: true, temConta: true };
  it("sem conta (modo demonstração)", () => expect(estadoDoPush({ ...base, temConta: false })).toBe("sem-conta"));
  it("não suportado e iPhone sem instalar vêm antes de tudo", () => {
    expect(estadoDoPush({ ...base, suporte: "nao-suportado" })).toBe("nao-suportado");
    expect(estadoDoPush({ ...base, suporte: "ios-sem-instalar", permissao: "denied" })).toBe("ios-sem-instalar");
  });
  it("bloqueado pelo navegador", () => expect(estadoDoPush({ ...base, permissao: "denied" })).toBe("negado"));
  it("sem a chave pública configurada, não dá para ativar", () => expect(estadoDoPush({ ...base, temChave: false })).toBe("sem-chave"));
  it("permissão ainda não pedida: pode ativar", () => expect(estadoDoPush(base)).toBe("pode-ativar"));
  it("permissão dada, mas sem inscrição neste aparelho: pode ativar", () => expect(estadoDoPush({ ...base, permissao: "granted" })).toBe("pode-ativar"));
  it("permissão dada e inscrito: ativo", () => expect(estadoDoPush({ ...base, permissao: "granted", inscrito: true })).toBe("ativo"));
  it("ativo mesmo se a chave do ambiente sumiu (a inscrição já existe)", () => expect(estadoDoPush({ ...base, permissao: "granted", inscrito: true, temChave: false })).toBe("ativo"));
});

describe("inscrição e chave", () => {
  it("chave pública VAPID em base64 url-safe vira os 65 bytes do ponto P-256", () => {
    const { publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
    const jwk = publicKey.export({ format: "jwk" });
    const bruta = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x!, "base64url"), Buffer.from(jwk.y!, "base64url")]).toString("base64url");
    const bytes = chaveVapidParaBytes(bruta);
    expect(bytes).toHaveLength(65);
    expect(bytes[0]).toBe(4);
    expect(Buffer.from(bytes).toString("base64url")).toBe(bruta);
  });
  it("endereço e chaves da inscrição; sem chaves, nada", () => {
    expect(dadosDaInscricao({ endpoint: "https://fcm.googleapis.com/fcm/send/x", keys: { p256dh: "P", auth: "A" } })).toEqual({ endpoint: "https://fcm.googleapis.com/fcm/send/x", p256dh: "P", auth: "A" });
    expect(dadosDaInscricao({ endpoint: "https://fcm.googleapis.com/fcm/send/x" })).toBeNull();
    expect(dadosDaInscricao({ endpoint: "https://x", keys: { p256dh: "P" } })).toBeNull();
  });
  it("erro do serviço de push do navegador", () => {
    expect(ehErroDoServicoDePush(Object.assign(new Error("x"), { name: "AbortError" }))).toBe(true);
    expect(ehErroDoServicoDePush(new Error("Registration failed - push service error"))).toBe(true);
    expect(ehErroDoServicoDePush(new Error("outro"))).toBe(false);
  });
  it("nome do aparelho a partir do user agent", () => {
    expect(descreverAparelho(UA_ANDROID)).toBe("Chrome no Android");
    expect(descreverAparelho(UA_IPHONE)).toBe("Safari no iPhone");
    expect(descreverAparelho(UA_LINUX)).toBe("Chrome no Linux");
    expect(descreverAparelho(null)).toBe("Aparelho");
  });
});

describe("antecedência escolhida", () => {
  it("marcar e desmarcar mantém a ordem do maior para o menor e sem repetir", () => {
    expect(alternarAntecedencia([1440], 0, true)).toEqual([1440, 0]);
    expect(alternarAntecedencia([1440, 0], 10080, true)).toEqual([10080, 1440, 0]);
    expect(alternarAntecedencia([10080, 1440, 0], 1440, false)).toEqual([10080, 0]);
    expect(alternarAntecedencia([1440], 1440, true)).toEqual([1440]);
    expect(alternarAntecedencia([1440], 1440, false)).toEqual([]);
  });
});

describe("toque na notificação", () => {
  it("a mensagem do service worker leva à rota do item", () => {
    expect(rotaDaMensagemDoSw({ tipo: "rtq-abrir", link: "/agenda?dia=2026-12-15&abrir=etapa-e1" })).toBe("/agenda?dia=2026-12-15&abrir=etapa-e1");
  });
  it("outro assunto é ignorado; link de fora vira /agenda", () => {
    expect(rotaDaMensagemDoSw({ tipo: "outra" })).toBeNull();
    expect(rotaDaMensagemDoSw(null)).toBeNull();
    expect(rotaDaMensagemDoSw("texto")).toBeNull();
    expect(rotaDaMensagemDoSw({ tipo: "rtq-abrir", link: "https://outro.site" })).toBe("/agenda");
    expect(rotaDaMensagemDoSw({ tipo: "rtq-abrir", link: "//outro.site" })).toBe("/agenda");
    expect(destinoDoAviso(42)).toBe("/agenda");
  });
  it("a Agenda lê o dia e o item do link do lembrete", () => {
    expect(alvoDaUrl("?dia=2026-12-15&abrir=etapa-e1")).toEqual({ dia: "2026-12-15", abrir: "etapa-e1" });
    expect(alvoDaUrl("?abrir=carne-leao-2026-12")).toEqual({ dia: null, abrir: "carne-leao-2026-12" });
    expect(alvoDaUrl("?dia=2026-12-15")).toEqual({ dia: "2026-12-15", abrir: null });
  });
  it("dia impossível, item estranho ou nada: sem alvo", () => {
    expect(alvoDaUrl("")).toBeNull();
    expect(alvoDaUrl("?visao=lista")).toBeNull();
    expect(alvoDaUrl("?dia=2026-02-31")).toBeNull();
    expect(alvoDaUrl("?dia=amanha&abrir=<script>")).toBeNull();
    expect(alvoDaUrl(`?abrir=${"a".repeat(201)}`)).toBeNull();
  });
});
