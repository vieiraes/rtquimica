// Arquivos da massa de teste da Mariana (o seed.sql não cria arquivo no Storage): documentos dos clientes, registros do
// diário com fotos e laudo anexados, comprovantes no financeiro, foto de perfil da Mariana e logo da BioLab.
// Uso: npm run seed:arquivos   (depois do seed; roda de novo sem duplicar). Contra o Supabase local, pelo .env.local.
// Produção (escritório de teste da Mariana, só com autorização do Bruno): npm run seed:arquivos -- --producao (lê o .env.production).
// Tudo entra pela API com o login da Mariana, como a tela faz, e cada arquivo diz que é fictício.
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const RAIZ = path.resolve(import.meta.dirname, "..");
const PRODUCAO = process.argv.includes("--producao");
const env = readFileSync(path.join(RAIZ, PRODUCAO ? ".env.production" : ".env.local"), "utf8");
const valor = (nome) => env.match(new RegExp(`^${nome}=(.*)$`, "m"))?.[1]?.trim() ?? "";
const URL_SUPABASE = valor("VITE_SUPABASE_URL");
const permitido = PRODUCAO ? URL_SUPABASE === "https://qbmocwoqkqazoclmxmsh.supabase.co" : /^http:\/\/(127\.0\.0\.1|localhost):/.test(URL_SUPABASE);
if (!permitido) throw new Error(`Endereço do Supabase inesperado (VITE_SUPABASE_URL=${URL_SUPABASE})`);

const TENANT = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const MARIANA = "22222222-2222-2222-2222-222222222222";
const RT = { aquaPura: "d2222222-2222-2222-2222-222222222222", verdeCiclo: "d4444444-4444-4444-4444-444444444444" };
/** O mesmo id que o seed tira de md5('<texto>')::uuid */
const idDoSeed = (texto) => createHash("md5").update(texto).digest("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
const nomeDeArquivo = (nome) => nome.normalize("NFD").replace(/[^\w.-]+/g, "_");

const db = createClient(URL_SUPABASE, valor("VITE_SUPABASE_ANON_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
const { error: erroLogin } = await db.auth.signInWithPassword({ email: "mariana@rtquimico.local", password: "123456" });
if (erroLogin) throw new Error(`Não entrei como Mariana: ${erroLogin.message}. Rode o seed antes.`);

// Clientes pelo CNPJ: em produção os ids dos clientes das RTs nasceram aleatórios (o gatilho link_rt_client os criou)
const CNPJ = { biolab: "12345678000190", aquaPura: "28491730000144", quimNova: "43981275000108", verdeCiclo: "09441875000131",
  rotaSul: "31204587000162", farmaciaVida: "27315648000103" };
const { data: clientes, error: erroClientes } = await db.from("clients").select("id, document").eq("tenant_id", TENANT).in("document", Object.values(CNPJ));
if (erroClientes) throw new Error(`Não li os clientes: ${erroClientes.message}`);
const CLIENTE = Object.fromEntries(Object.entries(CNPJ).map(([chave, doc]) => {
  const id = clientes.find((c) => c.document === doc)?.id;
  if (!id) throw new Error(`Cliente ${chave} (${doc}) não está no escritório da Mariana. Rode o seed antes.`);
  return [chave, id];
}));

const browser = await chromium.launch();
const page = await browser.newPage();
const feitos = [];
const pulados = [];

// ---- Geradores (Chromium): PDF de uma página e imagem desenhada em canvas ----
const ESTILO = `body{font-family:Arial,sans-serif;color:#1f2a37;margin:0;padding:48px 56px}h1{font-size:22px;margin:0 0 4px}
  .marca{color:#0f766e;font-weight:bold;letter-spacing:.5px}.aviso{border:2px dashed #b91c1c;color:#b91c1c;padding:8px 12px;margin:18px 0;font-weight:bold}
  table{border-collapse:collapse;width:100%;margin-top:14px}td,th{border:1px solid #cbd5e1;padding:7px 9px;text-align:left;font-size:13px}th{background:#f1f5f9}
  p{font-size:14px;line-height:1.5}`;

async function pdf(titulo, subtitulo, linhas, texto) {
  const tabela = linhas.length ? `<table>${linhas.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</table>` : "";
  await page.setContent(`<html><head><meta charset="utf-8"><style>${ESTILO}</style></head><body>
    <div class="marca">${subtitulo}</div><h1>${titulo}</h1>
    <div class="aviso">EXEMPLO: documento fictício da massa de teste do RTQuímico. Não tem valor legal.</div>
    ${tabela}${texto ? `<p>${texto}</p>` : ""}</body></html>`);
  return page.pdf({ format: "A4", printBackground: true });
}

/** Desenha no canvas do Chromium e devolve a imagem no formato pedido (image/jpeg ou image/webp). */
async function imagem(tipo, largura, altura, desenho, args) {
  await page.setContent("<html><body></body></html>");
  const dataUrl = await page.evaluate(({ tipo, largura, altura, desenho, args }) => {
    const c = document.createElement("canvas");
    c.width = largura;
    c.height = altura;
    const g = c.getContext("2d");
    new Function("g", "w", "h", "a", desenho)(g, largura, altura, args);
    return c.toDataURL(tipo, 0.85);
  }, { tipo, largura, altura, desenho, args });
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

// "Foto" ilustrada: fundo, uma forma do assunto e a legenda (deixa claro que é ilustração de teste)
const DESENHO_FOTO = `
  const [fundo, forma, legenda] = a;
  const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, fundo); grad.addColorStop(1, "#1f2937");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = forma; g.beginPath(); g.ellipse(w / 2, h * 0.52, w * 0.28, h * 0.22, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(w * 0.18, h * 0.2, w * 0.64, h * 0.08);
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, h - 70, w, 70);
  g.fillStyle = "#fff"; g.font = "bold 26px Arial"; g.fillText(legenda, 24, h - 40);
  g.font = "16px Arial"; g.fillText("Ilustração da massa de teste do RTQuímico", 24, h - 16);`;

const DESENHO_INICIAIS = `
  const [fundo, texto] = a;
  g.fillStyle = fundo; g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff"; g.font = "bold " + Math.round(h * 0.38) + "px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(texto, w / 2, h / 2 + 4);`;

async function enviar(bucket, caminho, corpo, tipo, upsert = false) {
  const { error } = await db.storage.from(bucket).upload(caminho, corpo, { contentType: tipo, upsert });
  if (error) throw new Error(`Não consegui enviar ${caminho}: ${error.message}`);
}

// ---- Documentos dos clientes (aba Documentos da ficha) ----
const DOCUMENTOS = [
  { cliente: CLIENTE.biolab, nome: "Alvará de funcionamento 2026.pdf", gerar: () => pdf("Alvará de funcionamento", "Prefeitura de Campinas (exemplo)",
    [["Empresa", "BioLab Análises Clínicas Ltda"], ["CNPJ", "12.345.678/0001-90"], ["Atividade", "Laboratório clínico"], ["Validade", "31/12/2026"]]) },
  { cliente: CLIENTE.biolab, nome: "Licença sanitária BioLab.pdf", gerar: () => pdf("Licença sanitária", "Vigilância Sanitária (exemplo)",
    [["Estabelecimento", "BioLab Análises"], ["Responsável técnica", "Mariana Tavares, CRQ-IV 04289123"], ["Situação", "Deferida"]]) },
  { cliente: CLIENTE.quimNova, servico: "f0000001-0000-0000-0000-000000000011", nome: "FDS Tolueno (revisada).pdf", gerar: () => pdf("Ficha com Dados de Segurança: Tolueno",
    "QuimNova Indústria Química S.A. (exemplo)", [["Revisão", "3"], ["Norma", "ABNT NBR 14725"], ["Classificação", "Líquido inflamável, categoria 2"]]) },
  { cliente: CLIENTE.quimNova, nome: "Contrato de responsabilidade técnica.pdf", gerar: () => pdf("Contrato de prestação de serviços de RT",
    "Assessoria Mariana Tavares (exemplo)", [["Contratante", "QuimNova Indústria Química S.A."], ["Honorário mensal", "R$ 2.100,00"], ["Vigência", "12 meses"]]) },
  { cliente: CLIENTE.rotaSul, servico: "f0000001-0000-0000-0000-000000000001", nome: "Manual de boas práticas (rascunho).pdf", gerar: () => pdf("Manual de boas práticas de transporte",
    "Transportadora Rota Sul (exemplo)", [], "Rascunho para revisão do Edson: recebimento, armazenagem temporária, carregamento e procedimento de emergência com produtos químicos.") },
  { cliente: CLIENTE.verdeCiclo, nome: "Licença de operação.pdf", gerar: () => pdf("Licença de operação", "Órgão ambiental estadual (exemplo)",
    [["Empresa", "Verde Ciclo Tratamento de Efluentes Ltda"], ["Atividade", "Tratamento de efluentes industriais"], ["Validade", "5 anos"]]) },
  { cliente: CLIENTE.farmaciaVida, servico: "f0000001-0000-0000-0000-000000000016", nome: "Proposta de renovação da TRT.pdf", gerar: () => pdf("Proposta de renovação",
    "Assessoria Mariana Tavares (exemplo)", [["Cliente", "Farmácia Vida Manipulação Ltda"], ["Honorário mensal", "R$ 950,00"], ["Validade da proposta", "10 dias"]]) },
];

for (const d of DOCUMENTOS) {
  const { data: existe } = await db.from("documents").select("id").eq("client_id", d.cliente).eq("name", d.nome).maybeSingle();
  if (existe) { pulados.push(`documento ${d.nome}`); continue; }
  const corpo = await d.gerar();
  const caminho = `${TENANT}/clientes/${d.cliente}/${randomUUID()}-${nomeDeArquivo(d.nome)}`;
  await enviar("documentos", caminho, corpo, "application/pdf");
  const { error } = await db.from("documents").insert({ tenant_id: TENANT, client_id: d.cliente, service_id: d.servico ?? null, name: d.nome,
    file_url: caminho, storage_path: caminho, uploaded_by: MARIANA, size_bytes: corpo.length });
  if (error) throw new Error(`Não registrei ${d.nome}: ${error.message}`);
  feitos.push(`documento ${d.nome}`);
}

// ---- Diário com anexos (o diário só recebe registro novo; nada se edita) ----
const DIARIO = [
  { rt: RT.verdeCiclo, cliente: CLIENTE.verdeCiclo, categoria: "laudo",
    descricao: "Laudo do laboratório parceiro e foto do decantador depois do descarte do lodo anexados.",
    anexos: [
      { nome: "Foto do decantador.jpg", tipo: "image/jpeg", gerar: () => imagem("image/jpeg", 960, 640, DESENHO_FOTO, ["#4b6b5a", "#8a7a52", "Decantador após o descarte do lodo"]) },
      { nome: "Laudo do efluente.pdf", tipo: "application/pdf", gerar: () => pdf("Laudo de análise de efluente", "Laboratório parceiro (exemplo)",
        [["Amostra", "Efluente tratado, saída da ETE"], ["pH", "7,2"], ["DBO", "38 mg/L"], ["Óleos e graxas", "12 mg/L"], ["Conclusão", "Dentro dos limites da licença"]]) },
    ] },
  { rt: RT.aquaPura, cliente: CLIENTE.aquaPura, categoria: "visita",
    descricao: "Válvula do tanque de hipoclorito trocada; foto do vazamento antes da troca anexada.",
    anexos: [{ nome: "Válvula do tanque de hipoclorito.jpg", tipo: "image/jpeg", gerar: () => imagem("image/jpeg", 960, 640, DESENHO_FOTO, ["#35607a", "#c9b458", "Vazamento na válvula do tanque"]) }] },
];

for (const r of DIARIO) {
  const { data: existe } = await db.from("technical_actions").select("id").eq("client_id", r.cliente).eq("description", r.descricao).maybeSingle();
  if (existe) { pulados.push(`diário: ${r.descricao.slice(0, 40)}…`); continue; }
  const anexos = [];
  for (const a of r.anexos) {
    const corpo = await a.gerar();
    const caminho = `${TENANT}/diario/${randomUUID()}-${nomeDeArquivo(a.nome)}`;
    await enviar("documentos", caminho, corpo, a.tipo);
    anexos.push({ path: caminho, name: a.nome, size: corpo.length, type: a.tipo });
  }
  const { error } = await db.from("technical_actions").insert({ tenant_id: TENANT, rt_id: r.rt, client_id: r.cliente, category: r.categoria,
    description: r.descricao, attachments: anexos });
  if (error) throw new Error(`Não registrei no diário: ${error.message}`);
  feitos.push(`diário com ${anexos.length} anexo(s): ${r.descricao.slice(0, 40)}…`);
}

// ---- Comprovantes no financeiro ----
const { data: anuidade } = await db.from("financial_entries").select("id").eq("user_id", MARIANA).eq("description", "Anuidade CRQ-IV").maybeSingle();
const COMPROVANTES = [
  { id: anuidade?.id, nome: "Boleto pago anuidade CRQ.pdf", gerar: () => pdf("Comprovante de pagamento", "Anuidade CRQ-IV (exemplo)", [["Valor", "R$ 780,00"], ["Pagadora", "Mariana Tavares"]]) },
  { id: idDoSeed("seed-fin-d1111111-1111-1111-1111-111111111111-2"), nome: "Comprovante Pix BioLab.pdf",
    gerar: () => pdf("Comprovante de Pix recebido", "Banco (exemplo)", [["Pagador", "BioLab Análises"], ["Valor", "R$ 1.800,00"], ["Retenção de IR", "R$ 27,00"]]) },
  { id: idDoSeed("seed-fin-despesa-coworking-1"), nome: "Recibo coworking.pdf",
    gerar: () => pdf("Recibo de locação de sala", "Coworking (exemplo)", [["Locatária", "Mariana Tavares"], ["Valor", "R$ 600,00"]]) },
];
for (const c of COMPROVANTES) {
  if (!c.id) { pulados.push(`comprovante ${c.nome} (lançamento não encontrado)`); continue; }
  const { data: lanc } = await db.from("financial_entries").select("receipt_path").eq("id", c.id).maybeSingle();
  if (!lanc) { pulados.push(`comprovante ${c.nome} (lançamento não encontrado)`); continue; }
  if (lanc.receipt_path) { pulados.push(`comprovante ${c.nome}`); continue; }
  const caminho = `${MARIANA}/${randomUUID()}-${nomeDeArquivo(c.nome)}`;
  await enviar("financeiro", caminho, await c.gerar(), "application/pdf");
  const { error } = await db.from("financial_entries").update({ receipt_path: caminho }).eq("id", c.id);
  if (error) throw new Error(`Não anexei ${c.nome}: ${error.message}`);
  feitos.push(`comprovante ${c.nome}`);
}

// ---- Foto da Mariana e logo da BioLab (bucket público "fotos") ----
const { data: perfil } = await db.from("profiles").select("avatar_url").eq("id", MARIANA).single();
if (perfil?.avatar_url) pulados.push("foto de perfil");
else {
  await enviar("fotos", `${MARIANA}/foto.jpg`, await imagem("image/jpeg", 320, 320, DESENHO_INICIAIS, ["#0f766e", "MT"]), "image/jpeg", true);
  const url = `${db.storage.from("fotos").getPublicUrl(`${MARIANA}/foto.jpg`).data.publicUrl}?v=${Date.now()}`;
  await db.from("profiles").update({ avatar_url: url }).eq("id", MARIANA);
  feitos.push("foto de perfil");
}
const { data: biolab } = await db.from("clients").select("logo_url").eq("id", CLIENTE.biolab).single();
if (biolab?.logo_url) pulados.push("logo da BioLab");
else {
  const caminho = `clientes/${TENANT}/${CLIENTE.biolab}.webp`;
  await enviar("fotos", caminho, await imagem("image/webp", 256, 256, DESENHO_INICIAIS, ["#1d4ed8", "BL"]), "image/webp", true);
  await db.from("clients").update({ logo_url: `${db.storage.from("fotos").getPublicUrl(caminho).data.publicUrl}?v=${Date.now()}` }).eq("id", CLIENTE.biolab);
  feitos.push("logo da BioLab");
}

await browser.close();
console.log(`Criados (${feitos.length}):\n  ${feitos.join("\n  ") || "nenhum"}`);
if (pulados.length) console.log(`Já existiam (${pulados.length}):\n  ${pulados.join("\n  ")}`);
