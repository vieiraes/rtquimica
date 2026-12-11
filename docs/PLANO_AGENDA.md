# Plano: Agenda no RTQuímico (com o Diário técnico)

Decisões do dono do produto em 11/12/2026. Fases 1, 2 e 3 publicadas em produção em 11/12/2026 (versão 0.3.0).

## 1. Decisões

| # | Decisão |
|---|---|
| A1 | A Agenda fica junto do Diário técnico, num item só do menu: **Diário e agenda**. Endereços: **`/agenda`** (visões **Semana**, **Mês** e **Lista**, o que vem pela frente) e **`/diario`** (visão **Diário técnico**: os registros, com o relatório em PDF); duas abas grandes abaixo do título, **Agenda** e **Diário técnico**; dentro da Agenda, as visões Semana, Mês e Lista. No celular entra também a visão **Dia**. A experiência de referência é a do Google Agenda. |
| A2 | Entram na Agenda os **prazos do sistema** (etapas com prazo, prazo do serviço não recorrente, fim de contrato recorrente, comunicação ao CRQ, validade de proposta, fim de vigência da RT, honorários a receber, carnê-leão) e os **compromissos** criados à mão (visita técnica, reunião, treinamento, outro), ligados ou não a um cliente e a um serviço. Os registros do diário aparecem no dia em que foram feitos. |
| A3 | **Sincronização nos dois sentidos** com a agenda "RTQuímico" no Google de cada químico conectado. |
| A4 | Regras do lado Google: **compromissos** são livres (criar, mudar e apagar no Google muda no RTQuímico). **Prazo de etapa e prazo do serviço**: mudar a data no Google muda o prazo no RTQuímico e fica no histórico do serviço; apagar no Google não apaga nada (o evento volta). **Vigência de RT, comunicação ao CRQ, honorários, validade de proposta e carnê-leão** só mudam no RTQuímico; o que for mexido no Google é desfeito na sincronização seguinte. |
| A5 | **Notificação** perto do evento: push do próprio RTQuímico no celular e no computador (navegador ou app instalado) e, para quem conecta o Google, também o lembrete do Google Agenda. No iPhone, o push só funciona com o RTQuímico instalado na tela inicial. |

## 2. Modelo de dados (novo)

- `appointments` (compromissos): `tenant_id`, `user_id` (dono), `client_id` e `service_id` opcionais, `title`, `kind` (visita, reunião, treinamento, outro), `notes`, `location`, `starts_at`, `ends_at`, `all_day`, `reminders` (minutos antes; padrão 1 dia e 1 hora), `status` (agendado, feito, cancelado), `action_id` (registro do diário criado a partir dele), `google_event_id`, `origin` (rtquimico ou google). RLS por escritório; só o dono e o titular alteram.
- `push_subscriptions`: aparelho de cada usuário (endpoint e chaves). RLS: cada um só vê e apaga os seus (as chaves só a função lê). Feito na fase 3.
- `push_preferences`: antecedência dos avisos de prazo de cada usuário. Feito na fase 3.
- `reminders_sent`: o que já foi avisado (usuário, item e horário do disparo), para não repetir. Feito na fase 3.
- `google_calendar_links` ganha `sync_token`, `channel_id`, `channel_resource_id`, `channel_token`, `channel_expires_at` (canal de avisos do Google; só as functions leem). Feito na fase 2, com `service_stages.updated_at` e `unique (user_id, google_event_id)` em `appointments`.

## 3. Fases

1. **Agenda na tela** (visões Semana, Mês, Lista, Diário técnico e Dia no celular), compromissos (criar, editar, mover arrastando, cancelar, "Registrar no diário"), prazos do sistema e registros do diário no calendário; o envio ao Google passa a levar todos os prazos e os compromissos. **Feita em 11/12/2026** (migration `20261211130000_compromissos.sql`, regras em `src/lib/agenda.ts`, tela em `src/components/agenda.tsx`); só no ambiente local, sem deploy. Regras de como ficou na VISAO_DE_PRODUTO (RN-032 e a decisão de 11/12/2026 no §18).
2. **Do Google para o RTQuímico:** leitura incremental (`syncToken`) da agenda RTQuímico, disparada pelo aviso do Google (`events.watch`, função pública com verificação do canal), por um agendamento de reserva no banco a cada 10 minutos e ao abrir a Agenda; aplica as regras de A4. **Feita em 11/12/2026, só no local** (migration `20261211140000_google_agenda_dois_sentidos.sql`; regras puras em `supabase/functions/_shared/agenda-leitura.ts`, testadas em `src/lib/agenda-leitura.test.ts`; aplicação, canal e reserva em `supabase/functions/_shared/google.ts`; função pública nova `google-aviso`). Laço resolvido comparando o conteúdo recebido com o que `agenda-eventos.ts` gravaria (sem tabela nova); conflito: vale o lado que mudou por último (`updated` do Google × `updated_at` da linha; `service_stages` ganhou `updated_at`). A gravação no Google passou a gravar só o que difere e a apagar só eventos do RTQuímico. Eventos repetidos criados no Google ficam só no Google. O que ligar no remoto (Vault `project_url`, deploy de `google-aviso`) está em `docs/GOOGLE_AGENDA.md`.
3. **Notificações:** inscrição do aparelho (Perfil e Agenda: "Ativar notificações neste aparelho"), service worker com push e clique que abre o item, função que envia os lembretes vencidos (agendamento a cada 5 minutos), preferência de antecedência por usuário. **Feita em 11/12/2026, só no local** (migration `20261211150000_notificacoes_push.sql`: `push_subscriptions`, `push_preferences`, `reminders_sent`, RPC `register_push_subscription`, `pg_cron` + `pg_net` com segredo no Vault, mesmo desenho da reserva da fase 2; regras puras em `supabase/functions/_shared/lembretes.ts`, testadas em `src/lib/lembretes.test.ts`; função `lembretes-agenda`; `public/sw.js` com `push` e `notificationclick`; tela em `src/components/notificacoes.tsx`, no Perfil e no sino da Agenda; link do aviso `/agenda?dia=…&abrir=<item>`). Decisões: compromisso avisa pelos lembretes dele; prazos do sistema avisam com a antecedência do usuário (no dia às 8h, 1, 3 ou 7 dias; padrão 1 dia antes); dia inteiro avisa às 8h de Brasília; janela de 10 minutos; mais de 3 avisos juntos viram um resumo; sair da conta solta o aparelho. Chaves VAPID e passo a passo de produção em `docs/NOTIFICACOES_PUSH.md`; regra RN-034 na VISAO_DE_PRODUTO.

Cada fase termina com testes unitários (Vitest) das regras, E2E só da área mexida, Central de ajuda e documentação atualizadas.

## 4. Base técnica

- Calendário: FullCalendar 6.1.22 (pacotes MIT com versão fixa: core, react, daygrid, timegrid, interaction), carregado só ao abrir a Agenda, no visual do produto (`docs/UIUX.md`, estilos em `src/styles/agenda.css`). A visão **Lista** é própria (agrupada por dia, com o menu ⋮ em cada linha), sem o pacote list. Fuso: o calendário trabalha com a hora de Brasília (America/Sao_Paulo) convertida antes de entrar nele, sem plugin de fuso.
- Push: reaproveitar o desenho do CondoTech (`src/lib/push.ts`, `supabase/functions/enviar-push`, `public/sw.js`), com chaves VAPID nos secrets.
- Agendamentos no banco: `pg_cron` + `pg_net` chamando as funções.
