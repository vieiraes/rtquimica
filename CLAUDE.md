# Instruções para o Claude Code (RTQuímico)

> Fonte única de regras do projeto. O desenvolvimento é feito só com o Claude Code; os agentes especialistas
> ficam em `.claude/agents/` e as skills em `.claude/skills/`.

## 1. Contexto do projeto

- **RTQuímico**: SaaS B2B/B2C multi-tenant, **portal do químico consultor** (desde 10/12/2026): a responsabilidade técnica (RT) é a renda fixa e os projetos avulsos (licença sanitária, AFE Anvisa, parecer, FDS, água de poço, piscina...) são a renda variável, tudo organizado por cliente. Plano e board do refactor em `docs/PLANO_PORTAL_DO_QUIMICO.md` e `docs/BOARD_PLANO_PORTAL_DO_QUIMICO.md`. O repositório é público: nunca pôr em `docs/` nome de pessoa real nem conversa de validação (o material de domínio fica em `tmp/`, fora do git).
- **Frontend**: React 19 + TypeScript, Vite, CSS vanilla (`src/styles.css`), **só tema claro** (o escuro foi removido em 24/10/2026 a pedido do Bruno). Cores só pelos tokens do `:root`; borda de campo (`--field-border`) e texto secundário (`--muted`) foram escolhidos por contraste (3:1 e 7:1 contra o branco), não clarear. Sem atalhos de teclado na interface. **Sem Tailwind** nem outros frameworks de estilo — nova estilização vai em `src/styles.css`.
- **Roteamento**: cada página do painel tem URL própria (`src/lib/rotas.ts`, History API nativa, sem router). Página nova = entrada em `ROTAS` e no tipo `Page`. O Firebase reescreve qualquer rota sem arquivo para o `app.html` (casca do painel); as páginas públicas têm HTML próprio, gerado no build.
- **Tipagens**: centralizadas em `src/types.ts`; mapeadores DB↔UI em `src/lib/mappers.ts` (`mapRt`, `mapAlert`, `mapAction`, categorias). Retornos do Supabase (em inglês) devem ser mapeados para as interfaces consumidas pelos componentes visuais.
- **Site público × acesso**: a landing (`src/components/landing.tsx`) é só apresentação do produto, sem formulário. Login e cadastro ficam em páginas próprias, `/entrar` e `/criar-conta` (`src/components/auth-page.tsx`), abertas pelo botão Entrar/Teste grátis do menu. Página do painel aberta sem login mostra `/entrar` e, depois de entrar, abre a página pedida. Decisão do owner (24/10/2026): login separado, no modelo tradicional; não embutir o login na landing.
- **Landing 3D**: a seção "Um dia de responsável técnico" (`src/components/historia/`) é uma maquete 3D em three.js presa na tela, guiada pela rolagem. three.js só é baixado sob demanda (`Palco3D` via `React.lazy`); sem WebGL a seção vira uma grade de cartões. Textos dos cartões em `conteudo.ts`; capítulos, poses de câmera e pinos em `historia.ts`; a cena em `maquete.ts`.
- **Backend**: Supabase (Auth + Postgres com RLS + Storage).
  - **Local (desenvolvimento):** o Supabase local e o app sobem pelo portal da **infraestrutura-local** (`localhost:3490`, cartão RTQuímico; app em `localhost:5308`). O banco nasce das migrations + `supabase/seed.sql`; logins do seed `@rtquimico.local`, senha `123456`. Depois de mudar migration ou seed, rodar lá `npm run check:supabase -- rtquimica` (com o Supabase do projeto desligado, para recriar do zero). A decisão de 12/07/2026 de abandonar o local foi revista em 24/10/2026.
  - Fora do portal, `npm run dev` lê o `.env.local` (fora do git), que aponta para o mesmo Supabase local: `VITE_SUPABASE_URL=http://127.0.0.1:57141` e a anon key que o portal passa ao app (slot 7). O Supabase do cartão tem de estar ligado no portal. Fluxo validado em 24/10/2026: login, painel, cadastro de RT com o alerta do CRQ, diário, isolamento entre tenants, superadmin e criação de conta.
  - **Remoto (produção):** projeto Supabase Cloud `qbmocwoqkqazoclmxmsh` (`https://qbmocwoqkqazoclmxmsh.supabase.co`), criado em 24/10/2026 numa conta diferente da que a CLI desta máquina usa. O acesso é pelo **MCP do Supabase** com escopo do projeto (`.mcp.json`), autenticado pelo usuário com `claude /mcp`; não trocar o login da CLI (cortaria o acesso aos outros projetos). Migrations aplicadas pela Management API do Supabase com um token de acesso da conta dona (o classificador de segurança pede um "pode fazer" explícito do usuário antes de mudar o remoto); o histórico fica em `supabase_migrations.schema_migrations`, compatível com `supabase db push`. Seed **nunca** vai para o remoto. Exceção (07/12/2026, pedido do owner para gerir a plataforma): o superadmin `superadmin@rtquimico.local` (senha do seed) e o escritório `cccccccc-…` "RTQuímico (gestão do produto)" existem no remoto; os outros logins e dados do seed não. Criar usuário pela Admin API não aplica o `app_metadata` no gatilho `handle_new_user` (o perfil nasce `tenant_admin` num escritório novo): corrigir `profiles.role`/`tenant_id` por SQL e apagar o escritório que sobrar. Confirmação de e-mail desligada no remoto e no local (decisão do owner, 24/10/2026): o cadastro já entra logado.
  - `.vscode/mcp.json` aponta para o Supabase local; não reflete o estado do Cloud.
- Para arquitetura, RBAC e histórico de decisões, `docs/CONHECIMENTO.md` é a fonte viva e mais atual — mais confiável que este resumo em caso de divergência.

## 2. Padrões de modelagem de banco de dados

- **Inglês obrigatório**: tabelas, colunas, enums, triggers sempre em inglês (ex.: `technical_responsibilities`, `tenant_admin`, `alerts`). Não usar português no schema.
- **Tenant isolation**: toda entidade transacional nova precisa de `tenant_id` referenciando `public.tenants(id)`.
- **RLS custom**: toda tabela nova precisa de policies considerando `tenant_id` e a função utilitária `public.current_user_role() = 'superadmin'`.
- **Papel e tenant nunca vêm do cliente:** `handle_new_user()` só lê `role`/`tenant_id` de `raw_app_meta_data`; o usuário só edita colunas pessoais do perfil e o nome do tenant (privilégio por coluna). Não reabrir isso (RTQ-15).
- **Financeiro** (`/financeiro`, `src/components/financeiro.tsx`): honorários, despesas com comprovante, carnê-leão e resumo do IR. Lançamento é **pessoal** (`financial_entries`, RLS por `user_id`; nem o titular nem o superadmin veem os de outra pessoa); comprovantes no bucket `financeiro`, pasta `<user_id>/`. A conta do carnê-leão fica em `src/lib/impostos.ts` (regras de 2026, com teste do exemplo da Receita): mudou a lei, trocar as constantes e o teste. `profiles.tax_regime` (`pf`/`pj`) decide se o carnê-leão se aplica.
- **Google Agenda** (`docs/GOOGLE_AGENDA.md`): o químico conecta em Configurações (OAuth, escopo `calendar.app.created`) e as functions `google-agenda`/`google-retorno` mantêm a agenda "RTQuímico" no Google dele (vencimentos de RT, honorários a receber, carnê-leão). Refresh token só no servidor (`google_calendar_links`, sem grant da coluna). Local e produção usam o mesmo cliente OAuth do Google Cloud (projeto `rtquimico`), com os retornos de cada ambiente cadastrados (passo a passo no doc).
- **LGPD**: dados da empresa (CNPJ 60.055.458/0001-70, São Paulo/SP, contato `contato@appleads.com.br`, desenvolvido pela AppLeads Tecnologia) num lugar só, `src/lib/legal.ts`. Páginas públicas `/privacidade`, `/termos` e `/cookies` (`src/components/legal.tsx`, abertas com ou sem login), rodapé `SiteFooter` (landing e páginas legais) e `RodapeLegal` (login e fim do painel). Aceite: o cadastro por e-mail exige a caixa e manda `aceite_termos` no metadata (o gatilho grava `profiles.terms_version/terms_accepted_at` com a hora do servidor); Google e contas antigas veem `AceiteTermos` ao entrar e gravam por `aceitar_termos()`. Mudou o texto de forma relevante? Troque `VERSAO_TERMOS` e todos aceitam de novo. Cookies: o essencial (sessão do Supabase e a escolha do aviso) não pede consentimento; o Google Analytics só carrega depois do "Aceitar" do aviso (Recusar e Aceitar lado a lado, `src/lib/cookies.ts`); qualquer outro item opcional exige o mesmo e a Política de Cookies atualizada. Fontes servidas pelo próprio site (`@fontsource`), sem Google Fonts. Configurações → Privacidade e dados: "Baixar meus dados" (JSON com o que a RLS deixa ler) e "Pedir exclusão da conta" (e-mail pronto). As páginas legais descrevem os fornecedores reais (Supabase us-east-1, Firebase, Google, DeepSeek, Brevo, Kiwify, BrasilAPI/CNPJ.ws): entrou ou saiu fornecedor, atualize a Política.
- **SEO e Analytics** (`docs/SEO_E_ANALYTICS.md`): título, descrição, canonical e Open Graph por página em `src/lib/seo.ts`; o `npm run build` pré-renderiza as páginas públicas (`scripts/prerender.mjs`: landing e legais com conteúdo, `app.html` como casca `noindex` do painel, `sitemap.xml`). Página pública nova = entrada em `ROTAS_PUBLICAS` e em `CABECALHOS`. GA4 (`src/lib/analytics.ts`, `VITE_GA_MEASUREMENT_ID` só no `.env.production`) mede só as páginas públicas, com consentimento; o painel nunca é medido.
- **App instalável (PWA)**: `public/manifest.webmanifest` (abre em `/painel`), ícones `public/icon-*.png` e `public/sw.js` (guarda só o `app.html` e os `/assets` com hash; nunca dados, nem nada de fora do site; registrado só no build, por `iniciarApp()` em `src/lib/instalar-app.ts`). Mudou a estratégia do service worker? Troque `CACHE` no `sw.js`. Banner "Instale o RTQuímico no celular" no topo do painel (`src/components/instalar-app.tsx`): só celular, só logado, some se aberto como app; Android usa o pedido de instalação do navegador, iPhone mostra o caminho no Safari; "Agora não" volta em 30 dias (decisão do owner, 26/10/2026).
- **Clientes e projetos** (migrations `20261210090000` a `20261210090300`; telas `src/components/clientes.tsx` e `projetos.tsx`; dados em `src/lib/portal-dados.ts` (`usePortal`, com modo demonstração em memória); regras puras em `src/lib/portal.ts`):
  - `clients` (CNPJ, CPF ou sem documento; documento único por escritório, normalizado por `normalize_document`). RT, diário (`technical_actions`), `documents` e `financial_entries` têm `client_id`; RT e ação de diário podem ser só do cliente (`rt_id` opcional). O gatilho `link_rt_client` liga a RT ao cliente pelo CNPJ (cria se não existir) e copia nome e documento para `company_*`, que continuam na RT como cópia. `fill_client_from_rt` preenche o cliente de quem só mandou RT ou projeto.
  - `projects` + `project_stages` (status `todo`/`doing`/`blocked`/`done`): o **químico monta as etapas** (decisão do owner: a plataforma não inventa etapas de AFE nem de licença) e pode guardar como modelo (`service_stage_templates`, do escritório ou da plataforma). Etapa travada exige motivo; projeto só conclui com todas as etapas feitas (`check_project`); % = etapas feitas ÷ total. Catálogo `service_types` (tenant null = plataforma).
  - Ficha do cliente (`/clientes?id=`) com abas Resumo, RT, Projetos, Histórico, Documentos (bucket `documentos`, pasta `<tenant>/clientes/<cliente>/`) e IA do cliente. Fichas abrem por `abrirFicha` (`src/lib/rotas.ts`). Dashboard: renda fixa (honorário mensal das RTs, `monthly_fee_cents`) × variável (valor dos projetos em andamento), projetos travados e etapas da semana. Financeiro: honorário ligado a cliente e à RT ou ao projeto.
- **IA** (`docs/PLANO_IA.md`): Edge Function `ia` com cinco operações, cada uma com prompt e validação em `supabase/functions/_shared/ia-*.ts` (o navegador manda só os dados): `diario_redigir` ("Redigir com IA" no Registrar ação), `radar_explicar` ("Explicar com IA" no Radar: resumo + empresas afetadas pelo CNAE, guardado em `ai_radar_explanations`, ver de novo não gasta) e `pop_adaptar` ("Gerar rascunho com IA" ao usar um modelo da biblioteca; o POP salvo vai para `sop_templates` do escritório), `cliente_conversar` (aba "IA do cliente" da ficha) e `carteira_conversar` ("Perguntar à IA" em Projetos): o servidor lê os dados do cliente ou da carteira (`_shared/ia-cliente.ts`), confere o escritório e guarda a conversa em `ai_messages`, por químico. A função só abre links `https` públicos. **Configurável pela gestão** (aba IA de `/plataforma`, `src/components/gestao-ia.tsx`, no modelo do Chef Suite): modelo em `ai_config.model` (lista ao vivo da DeepSeek pela ação `ia_modelos` da função `plataforma`; `ia_testar` faz uma chamada curta), raciocínio (`none`/`low`/`high`/`max` → `thinking` + `reasoning_effort`) e instruções por operação em `ai_operation_settings` (`prompt` null = padrão do código). Cada prompt tem a parte editável (`PROMPT_PADRAO_*`) e a fixa (`PROMPT_FIXO_*`: formato JSON e proteção contra instrução escondida), nunca editável; corpo da chamada em `_shared/ia-config.ts` (`corpoDeepseek`). A chave nunca vai para a tela. Limites e teto de tokens em `ai_config`, reserva atômica em `reservar_uso_ia`, uso em `ai_usage_log` (só service role grava; falha não conta). Local e produção falam com a DeepSeek de verdade: no local a chave `DEEPSEEK_API_KEY` vem do `.env.local` (o portal passa para as functions), no remoto é secret. Cada "Redigir com IA" no local gasta crédito. O texto da IA é sempre rascunho que o químico revisa.
- **Radar regulatório** (`/radar`): Edge Function `radar` lê os RSS de `regulatory_sources` (CFQ, CRQ-SP, CONAMA, MMA, Ibama) quando alguém abre a página, no máximo a cada 3 h por fonte, e guarda em `regulatory_items` (o navegador só lê; lido/não lido em `regulatory_reads`). O leitor (`_shared/radar-rss.ts`) descarta anexos e imagens dos feeds do gov.br; as resoluções do CFQ (sem feed) vêm da página pública, pelos links `viewPageResolucao.php?id=` (fonte `kind = cfq-resolucoes`). Use sempre `www.cfq.org.br`: o domínio sem www aponta para 127.0.0.1 no DNS público do CFQ. Em 25/10/2026 o servidor do CFQ também derrubava a conexão TLS vinda desta rede, então a leitura ao vivo do CFQ não foi validada.
- **CNPJ no cadastro de RT** (`src/lib/cnpj.ts`): BrasilAPI direto do navegador, CNPJ.ws de reserva; grava razão social, CNAE e cidade na RT. Falhar a consulta nunca impede o cadastro manual.
- **Guia do IR em PDF** (Financeiro → aba Imposto de renda → "Baixar guia do IR (PDF)"): `src/lib/guia-ir.ts` monta "onde clicar e o que digitar" no programa IRPF a partir dos lançamentos do ano (fichas de PJ, de PF/carnê-leão com livro-caixa mês a mês, ou pró-labore e lucros para quem recebe pela empresa) e `src/lib/guia-ir-pdf.ts` desenha com jsPDF (carregado só ao gerar). Nomes das fichas conferidos com o IRPF 2026 por guias de terceiros (o manual oficial não foi achado): ao virar o ano, conferir no programa novo e ajustar os textos e o teste. O guia diz que o informe oficial de cada empresa vale mais.
- **Cobrança (Kiwify)** (`docs/COBRANCA_KIWIFY.md`): assinatura por escritório em `tenants` (`subscription_status`, `trial_ends_at`, `paid_until`), mudada só pelo webhook `kiwify-webhook` (token ou HMAC-SHA1; eventos em `billing_events`, sem repetir) e pelo "Liberar 30 dias" do superadmin. Regra de acesso em `src/lib/assinatura.ts`; só vale com `VITE_KIWIFY_CHECKOUT_URL` configurado (em produção ainda não está: ninguém é bloqueado).
- **Central de ajuda** (`/ajuda`, `src/components/ajuda.tsx`): manual de uso para o químico no primeiro acesso, com passo a passo, tabelas campo → o que preencher, exemplos e capturas. Conteúdo em `src/lib/ajuda/*.ts` (formato em `tipos.ts`; cada assunto diz quem vê pelo papel), busca e ligação página → assunto em `busca.ts` (link "Como usar esta tela" e botão "?" do topo). Aviso "Primeira vez aqui?" no Dashboard até abrir o guia ou dispensar (localStorage por login). Mudou uma tela, um rótulo ou uma regra? Atualize o assunto dela e regere as capturas com `npm run ajuda:telas` (app e Supabase locais, seed; grava `public/ajuda/*.webp`). O teste `src/lib/ajuda/ajuda.test.ts` barra captura inexistente, link para página que o papel não abre e tabela torta.
- **Celular (WhatsApp)**: `profiles.phone` só com dígitos e o 55 na frente (check `profiles_phone_formato`; regra em `supabase/functions/_shared/celular.ts`, a mesma na tela). Sem API do WhatsApp: o número vira link `https://wa.me/<número>?text=...` (`src/components/whatsapp.tsx`) na aba Contas, na ficha do cliente e na Equipe. Quem cadastra: a gestão (Novo cliente e Editar conta, função `plataforma`), o titular para a equipe (convite e `editar_celular`, função `equipe`) e cada um no Perfil. A janela da senha temporária tem "Enviar pelo WhatsApp" com o acesso pronto (`mensagemDeAcesso`). Seed: Mariana e Carla com celular fictício, João sem.
- **Comprovante por foto** (Nova despesa → "Ler valores da foto"): OCR com tesseract.js no navegador, sem serviço pago; `src/lib/ocr-comprovante.ts` tira valor, data, CNPJ e sugere a categoria. Motor e idioma (por) vêm do CDN jsdelivr na primeira leitura de cada navegador. PDF não é lido, só imagem.
- **Equipe** (`supabase/functions/equipe`): titular convida químico (cria o acesso, coloca no escritório e manda o e-mail de definir senha → `/definir-senha`), desativa/reativa (ban no Auth + `profiles.active`); superadmin muda papel titular/equipe. O Auth grava o `app_metadata` depois do INSERT, então o trigger cria um workspace avulso: a função corrige o perfil e apaga esse workspace.
- **Gestão de clientes** (`supabase/functions/plataforma`, só superadmin; tela `src/components/plataforma.tsx`, regras puras em `supabase/functions/_shared/plataforma.ts` e `src/lib/plataforma.ts`): cliente = escritório (com equipe ou um químico independente sozinho). Ações: criar cliente (escritório + titular com **senha temporária** aleatória de 12 caracteres, mostrada uma vez; `profiles.must_change_password` obriga a troca no 1º login pela RPC `concluir_troca_de_senha`), editar escritório (nome, e-mail de cobrança, situação, datas) e químico (nome e e-mail de login), **pausar** (`subscription_status = 'paused'`: o químico só vê Assinatura e Configurações mesmo sem checkout configurado; só o pagamento aprovado da Kiwify tira a pausa, atraso e cancelamento não), reativar, **arquivar/restaurar** o escritório (soft delete: `tenants.archived_at` + ban no Auth de todos), **excluir de vez** (só escritório arquivado e com o nome digitado; apaga logins, dados em cascata e arquivos dos buckets `documentos/<tenant>`, `financeiro/<user>`, `fotos/<user>`; uso: pedido de eliminação da LGPD), excluir/restaurar químico (soft delete: `profiles.deleted_at` + ban) e gerar nova senha temporária. Papel e desativar/reativar acesso continuam na função `equipe`.
- **Regra do CRQ × limites do plano** (desde 10/12/2026, decisão do owner: duas regras separadas). **Regra do CRQ:** cada químico é RT de até N **empresas** (clientes distintos com RT ativa ou pendente) ao mesmo tempo, em todos os planos; N em `platform_settings.crq_max_active_rts` (6), lido por `crq_max_active_rts()` e ajustado só pelo superadmin no painel "Regra do CRQ" da aba Planos; gatilho `rt_crq_limit` (o nome faz ele rodar depois de `link_rt_client`). Nunca escrever o 6 fixo no código: use `CRQ_EMPRESAS_PADRAO` só como reserva. Clientes e projetos não têm limite. **Limites do plano** (migrations `20261209110000`/`20261209110100`, regras em `supabase/functions/_shared/planos.ts`): dois limites configuráveis pela gestão, null = sem limite: químicos no escritório (gatilho `enforce_team_limit` em `profiles`: titular + equipe ativos) e pedidos à IA por químico no mês (`reservar_uso_ia`; `ai_config.calls_per_month` ficou sem uso). Básico/Profissional/Empresarial têm os limites em `plan_limits` (aba **Planos** da gestão, leitura pública para a landing); o plano `custom` (**Personalizado**) usa `tenants.limit_*` (ficha do cliente). `limites_do_escritorio(tenant)` resolve; o app lê `meus_limites()` (plano, IA, químicos, cobrança manual e `crq_empresas`, para o contador do menu, Dashboard, Equipe e Assinatura). Baixar um limite ou a regra do CRQ não apaga nada (só barra o novo). Cliente novo entra no `pro` (o vendido no site, R$ 79,90). `tenants.manual_billing`: o webhook da Kiwify registra o evento como `cobranca_manual` e não aplica. Mudanças pela função `plataforma` (`salvar_planos`, `editar_plano`), com histórico em `limit_changes`. A landing lê `plan_limits` do `pro` e `crq_max_active_rts()` no navegador (o pré-render sai com os padrões).
- **Comunicação ao CRQ** (menu ⋮ da RT): texto por modelo, sem IA (`src/lib/comunicacao-crq.ts`); marcar como comunicada fecha o alerta `comunicacao_pendente` da RT e registra no diário com o protocolo. "Encerrar RT" muda para `canceled` (o trigger cria o alerta do encerramento).
- **Conformidade** grava um checklist por RT em `checklists`; o `progresso` da RT (lista e média do painel) vem dele e é `null` sem revisão. **Diário**: evidências no bucket `documentos` (pasta do escritório), busca, período e relatório para imprimir/PDF.
- **Navegação** (`src/components/layout.tsx`):
  - o menu lateral tem só as áreas de trabalho (Dashboard, Clientes, Projetos, RT, Diário...), com o Radar como cartão de destaque ("Leitura do dia") no topo e "RT 3/6" (empresas com RT em vigor / regra do CRQ);
  - o menu do nome, no canto superior direito, tem Perfil e configurações, Equipe, Assinatura e Sair;
  - os alertas abrem pelo sininho, que mostra o contador e balança enquanto há alerta não lido; a página `/alertas` abre por "Ver todos os alertas";
  - o breadcrumb (Início › seção › página) aparece em todas as páginas internas;
  - botão de ação que já existe no topo da página não se repete na barra; quando a barra precisa dele no celular, usa a classe `so-celular`;
  - o Dashboard é só informativo, sem botões de ação e sem o Radar (o Radar fica só no menu lateral).
- **Quadro do CRQ** (tela RT, aba "Quadro do CRQ"): é um kanban por RT com as colunas Comunicar início, Início comunicado, Comunicar encerramento e Encerramento comunicado.
  - **Dados:** colunas `crq_start_*` e `crq_end_*` em `technical_responsibilities`.
  - **Arrastar:** mover um cartão executa a transição de verdade (`transicaoCrq` em `src/lib/comunicacao-crq.ts`):
    - comunicar abre o modal com o protocolo;
    - voltar desfaz a comunicação e reabre o alerta;
    - "Comunicar encerramento" encerra a RT;
    - os movimentos proibidos mostram o motivo.
  - **Celular e lista:** no celular, o menu ⋮ do cartão tem "Mover para". A lista e o quadro usam o mesmo estado, e o menu ⋮ da lista também desfaz a comunicação.
- **Busca geral** (`src/components/busca-geral.tsx`):
  - **Onde procura:** clientes e projetos (abrem direto na ficha), RTs (nome, razão social, CNPJ, número), pessoas (nome, e-mail, CRQ), diário, POPs, financeiro, alertas e páginas. O superadmin busca usuários e escritórios.
  - **Resultados:** lista agrupada logo abaixo da caixa, com setas e Enter.
  - **Ao abrir um resultado:** a página abre filtrada por `?q=` (`termoDaUrl`, em `src/lib/rotas.ts`), e o `<main>` remonta pela chave.
- **Biblioteca de POPs:**
  - **Origem:** os modelos globais vêm da migration `20261025100000_biblioteca_pops.sql`. O texto-fonte está organizado por seções: objetivo, aplicação, responsabilidades, materiais, procedimento e registros.
  - **Colunas:** `slug`, `summary` e `sources`, esta última com as normas oficiais citadas.
  - **Tela:** formato de caderno, com seções coloridas e folhas empilhadas que se abrem.
  - **Aviso obrigatório:** os modelos são de referência e não são documentos oficiais; a tela diz isso.
- **Modais:** `Modal` (em `primitives.tsx`) envolve o conteúdo em `.modal-corpo`. Só o miolo rola, o `footer` gruda embaixo e os cantos ficam sempre arredondados. Não ponha `overflow` no `.modal`.
- **Login com Google:** botão em `/entrar` e `/criar-conta` (OAuth do Supabase Auth, mesmo cliente do Google Agenda). A conta nasce pelo `handle_new_user` com o nome e a foto do Google. Sem CRQ, o painel mostra uma faixa que leva a Perfil e configurações. Detalhes e o URI de callback obrigatório estão em `docs/GOOGLE_AGENDA.md`.
- **Foto do perfil:** bucket público `fotos` (`<user_id>/foto.jpg`); o navegador reduz a imagem para 320×320 JPEG (`src/lib/foto-perfil.ts`) e grava o endereço em `profiles.avatar_url`.
- **Produto explícito:** telas e documentos dizem onde clicar e o que preencher (nome exato do botão ou ficha); em assunto de órgão oficial, passo a passo e tabela campo → valor.
- **Edge Functions no local:** função nova só é servida depois de reiniciar o serviço "Supabase · RTQuímico" no portal (a lista de funções é montada quando ele liga).
- Papéis (`app_role`): `superadmin`, `tenant_admin`, `tenant_member`, `tenant_external_client` — detalhes em `docs/CONHECIMENTO.md`. O que cada papel vê fica em `src/lib/papeis.ts` (menu, página inicial e redirecionamento de URL de outro papel):
  - `superadmin` é a **gestão do produto**, não é químico: só `/plataforma` ("Clientes e contas": clientes, assinaturas e logins) e `/configuracoes`; não abre o painel de RTs (na ficha do cliente vê só nome, responsável e status das RTs).
  - `tenant_admin` (titular) tem o painel do químico + `/equipe`; `tenant_member` tem o painel sem `/equipe`.
  - **Só químicos (24/10/2026):** `tenant_external_client` (empresa contratante) continua no enum, mas não entra no painel (tela de acesso desligado) e o portal da empresa foi removido. Voltar a atender empresas exige antes ligar cada empresa à RT dela no banco: hoje o RLS daria a ela todas as RTs do escritório.
  - Logins locais, um por papel (senha `123456`): `superadmin@`, `mariana@` (titular, escritório A, recebe no CPF), `carla@` (equipe, A, recebe pela empresa), `joao@` (titular, escritório B) — todos `@rtquimico.local`, também na ficha do portal.

---

## Regra obrigatória: análise socrática antes de agir

Para **toda demanda** solicitada (feature, correção, refactor, análise, decisão de arquitetura), faça **primeiro uma análise socrática** antes de implementar ou responder em definitivo.

### O que a análise socrática deve fazer:

1. **Fazer perguntas-chave** que expõem premissas, ambiguidades e trade-offs da demanda.
2. **Apostar na causa raiz**: quando necessário, utilizar a técnica dos "5 porquês" para ir ao fundo de um problema, sempre estimulando a solução e não a busca por culpados.
3. **Questionar evidências e consequências**: perguntar "De onde veio essa informação?" e "O que aconteceria se levássemos essa ideia ao extremo?" para testar a solidez das premissas e antecipar impactos.
4. **Responder a essas perguntas com base no código/contexto real** — ler os arquivos antes de afirmar.
5. **Explicitar dependências, riscos e o que muda de forma difícil de reverter** (URLs, schema, migrations, contratos, APIs públicas, etc.).
6. **Só então propor o plano/execução**.

### Quando confirmar com o owner antes de codar:

Se a demanda tiver:
- **Ambiguidade relevante** (não fica claro qual a solução ideal)
- **Impacto difícil de reverter** (schema, migrations, contratos, URLs públicas)
- **Decisão arquitetural** que afeta a evolução futura do projeto

Nestes casos, apresentar a análise e **confirmar com o owner antes de codar**.

Para mudanças **locais, isoladas e reversíveis**, a análise pode ser curta e seguir direto para a implementação.

### Formato recomendado da análise:

```
1. Perguntas socráticas
   - [Pergunta 1]
   - [Pergunta 2]
   - [...]

2. Respostas/Achados
   - [Resposta 1 — com base no código]
   - [Resposta 2 — com base no código]
   - [...]

3. Trade-offs e Riscos
   - [Trade-off 1]
   - [Risco 1]
   - [...]

4. Plano recomendado
   - Passo 1
   - Passo 2
   - [...]
```

---

## Workflow e Conventions

### Git
- **NUNCA commitar ou fazer push automaticamente.**
- Só commitar/push quando o usuário pedir explicitamente (ex: "commita", "envia pro github", "faz o push") ou declarar deploy (ver abaixo).
- Após edições de arquivos, apenas confirmar o que foi feito — não encadear git add/commit/push por conta própria.

### Migrations / Banco (Supabase)

- Fonte da verdade: SQL versionado em `supabase/migrations/` (**Supabase CLI puro** — este projeto não usa Prisma; não há `schema.prisma`).
- Toda migration nova tem de subir do zero no Supabase local (infraestrutura-local, ver seção 1). O remoto **ainda não foi criado nem linkado**. Antes de rodar qualquer comando de push, **confirmar com o usuário** se o projeto Supabase Cloud já existe e está linkado (`supabase link`); criar um projeto novo é ação do usuário (conta/billing), não algo para o agente assumir ou disparar sozinho.
- Uma vez existindo e linkado, o fluxo normal é aplicar no remoto na mesma sessão em que a migration for criada/alterada:
  ```bash
  supabase db push --linked --include-all
  supabase migration list --linked   # o remoto deve bater com o local
  ```
- Se o projeto vier a adotar Prisma no futuro, tratá-lo como **camada de introspecção apenas** (`prisma db pull` após aplicar a migration) — **nunca** `prisma migrate`; o Supabase CLI continua dono do schema.
- Validar sempre que a migration foi aplicada corretamente no ambiente remoto antes de seguir.

### Verificações
- `npm run lint`, `npm run typecheck`, `npm test` (Vitest + jsdom, sempre em modo demonstração, sem Supabase) e `npm run build`. A CI (`.github/workflows/ci.yml`) roda as quatro em todo push.
- **E2E (Playwright, `e2e/`)**: só no local, com o cartão RTQuímico ligado no portal (app em localhost:5308). `npm run e2e` (ou `npx playwright test e2e/<arquivo>` para a área mexida), uma passada, sem repetição. `e2e/ajuda.ts` recusa rodar se o `.env.local` não apontar para o Supabase local. Os testes criam dados com a marca `E2E` e apagam no fim. Não editar arquivos durante a rodada (o Vite recarrega e derruba os testes). Fora da CI por enquanto (precisa do Supabase local).

### Deploy
- Produção: **Firebase Hosting**, projeto `rtquimico` (https://rtquimico.web.app), conta `vieira.es@gmail.com` fixada nesta pasta com `firebase login:use`.
- **Versão do sistema** (modelo do BVM): labelzinha `v<versão> · <commit>` no rodapé do menu e no login (`VersaoSistema`, `src/lib/versao.ts`); número do `package.json` e commit injetados pelo `define` do `vite.config.ts`, que também gera `/version.json` no build. A versão só sobe no deploy (`npm run versao`), nunca no build de conferência. Login também mostra o diagnóstico (internet, Auth e banco, `src/lib/saude-sistema.ts`), que nunca bloqueia o botão de entrar.
- Deploy só quando o usuário declarar ("publica em produção", "deploya"). Aí é a entrega completa: `npm run versao` (sobe o patch do package.json) + commit + push no GitHub + `npm run build && firebase deploy --only hosting` + teste rápido em produção (conferir https://rtquimico.web.app/version.json: versão nova e commit sem `*`).
- `.env.production` aponta para o Supabase remoto (URL + chave publicável, ambas públicas) e sobrepõe o `.env.local` no build, **mas só nas variáveis que ele define**: toda `VITE_*` nova do `.env.local` precisa aparecer no `.env.production` (vazia, se for o caso), senão vaza para produção. Em 25/10/2026 o link de checkout de exemplo vazou assim e ligou a cobrança com link falso. Antes de publicar, rodar `grep -l -E "exemplo-local|57141|55321|sbp_|mock-local|host\.docker\.internal" dist/assets/*.js` (tem de sair vazio) e conferir que o bundle cita `qbmocwoqkqazoclmxmsh.supabase.co`.
- Supabase remoto: migrations pela Management API (cada uma numa transação, com o registro em `supabase_migrations.schema_migrations`); funções com `SUPABASE_ACCESS_TOKEN=<token> supabase functions deploy --project-ref qbmocwoqkqazoclmxmsh --use-api` (o token vai só no ambiente do comando; o login da CLI desta máquina é de outra conta). E-mail do Auth (convite, "esqueci a senha") pelo SMTP da Brevo desde 26/10/2026: mesma conta e chave do CondoTech, remetente `RTQuímico <nao-responda@appleads.com.br>` (domínio autenticado na Brevo, DNS na Cloudflare), 30 e-mails/h (a Brevo grátis manda 300/dia, divididos com o CondoTech). `[auth.email.smtp]` no `config.toml` lê `BREVO_SMTP_LOGIN`/`BREVO_SMTP_KEY` do `supabase/.env`; no remoto foi pela Management API. No local o envio também é real: não peça "esqueci a senha" nem convite para os logins `@rtquimico.local` (o domínio não existe e o retorno prejudica a reputação na Brevo). Secrets no remoto: `DEEPSEEK_API_KEY`, `APP_URL`; `GOOGLE_CLIENT_ID/SECRET`, `KIWIFY_WEBHOOK_SECRET` (cobrança ligada, ver `docs/COBRANCA_KIWIFY.md`).
- **Local idêntico ao remoto.** `supabase/config.toml`, `supabase/migrations` e `supabase/functions` são a fonte da verdade dos dois lados. Mudou configuração do Auth? Muda no `config.toml`, aplica no remoto (Management API `config/auth`) e reinicia o "Supabase · RTQuímico" no portal. `npm run paridade` compara migrations, funções (`verify_jwt`), 23 chaves do Auth, o que o local está rodando e os secrets exigidos; roda antes de todo deploy e precisa sair "Local e remoto iguais". Diferença aceita: só `site_url`/URLs de retorno (localhost × rtquimico.web.app). Google (login e Agenda) e DeepSeek são os reais nos dois lados; os mocks em `scripts/mock-*.mjs` ficaram fora do portal. Credenciais do login com Google no `supabase/.env` (fora do git), que o portal copia para a pasta de trabalho.

### Documentação de planejamento
- Documentos de planejamento de features futuras devem ser criados **dentro do projeto** (ex: `docs/`), NUNCA em memória de sessão.
- Se estiver em modo de plano, avisar o usuário para aprovar o plano antes de criar/editar arquivos.

### Board de acompanhamento (BOARD)
- Todo documento de análise/relatório que gere itens acionáveis (ex: `CODE_REVIEW.md`) deve ter um **board de acompanhamento** associado em `docs/`.
- **Nomenclatura:** `BOARD_[arquivo de referência].md` (ex: `CODE_REVIEW.md` → `BOARD_CODE_REVIEW.md`).
- **Formato:** lista única de cards (checklist), sem colunas nem seção de progresso.
  - Apenas dois status: `⬜ Pendente` e `✅ Concluído`.
  - Ao concluir, marcar `[x]` e o tick `✅`; **cards concluídos permanecem no arquivo** (não apagar).
  - Cada card: ID sequencial (ex: `RTQ-1`), título curto e referência ao(s) arquivo(s) afetado(s).
- **Sempre** manter no topo o carimbo **"Última atualização: DD/MM/AAAA HH:MM"** e atualizá-lo a cada mudança no board.

### Curadoria de documentação (`docs/`)
- **Manter a documentação de `docs/` sempre atualizada após cada atuação** (feature, fix, refactor, decisão): sincronizar checkboxes/status e boards com o estado real do código.
- **Nunca marcar item como concluído sem evidência no código** — ler os arquivos/rodar verificações antes de afirmar; anexar nota curta de evidência.
- Itens que ficaram obsoletos/N/A: sinalizar com `~~texto~~` + motivo, **não apagar**.
- Existe o agente especialista **`docs-curator`** (`.claude/agents/docs-curator.md`) para curadorias/sincronizações amplas da pasta `docs/` — **invocar apenas quando o usuário pedir explicitamente**, nunca proativamente após cada tarefa/feature. No dia a dia, a sessão principal faz a curadoria pontual diretamente (baixa do próprio card/checklist da mudança em andamento), sem delegar.
- **Escopo do `docs-curator` (inegociável):** o agente edita **exclusivamente** arquivos dentro de `docs/`. **Nunca** altera código nem arquivos fora de `docs/`. Pode sugerir melhorias e, se útil, escrever um arquivo de sugestões em `docs/` (ex.: `docs/SUGESTOES_CODIGO.md`); qualquer mudança de código é sempre do agente principal/owner.
- Existe também o agente **`par-senior`** (`.claude/agents/par-senior.md`) para avaliar se uma feature vale a pena construir; grava só o próprio relatório em `docs/`.
