# Google Agenda

O químico clica em **Conectar Google Agenda** em Configurações e entra com a conta Google uma única vez. A partir daí, o RTQuímico cria a agenda **RTQuímico** no Google dele e mantém nela, com lembretes:

- os vencimentos das RTs do escritório (lembretes 28 e 7 dias antes);
- os honorários a receber (lembrete 1 dia antes; saem da agenda quando ele marca como recebido);
- o prazo mensal do carnê-leão, se ele recebe no CPF (último dia útil do mês);
- desde a fase 1 de Diário e agenda (11/12/2026, `docs/PLANO_AGENDA.md`): os compromissos dele (no horário, com os lembretes escolhidos), os prazos de etapa e de serviço não recorrente, o fim de contrato recorrente, a validade de proposta e a comunicação ao CRQ pendente, todos do escritório.

Desde a fase 2 (11/12/2026, em produção desde a versão 0.3.0) a sincronização é **nos dois sentidos**: o que o químico muda na agenda RTQuímico do Google volta para o RTQuímico, pelas regras A4 de `docs/PLANO_AGENDA.md` (tabela em "Google → RTQuímico", abaixo).

Os avisos push do próprio RTQuímico (fase 3, `docs/NOTIFICACOES_PUSH.md`) são independentes da conexão com o Google: quem conecta recebe os dois.

A permissão pedida é `calendar.app.created`: o RTQuímico só mexe na agenda que ele mesmo criou, nunca nas outras agendas do químico. **Desconectar** apaga essa agenda e revoga o acesso.

## Status (11/12/2026)

- **App publicado (Em produção)** em 11/12/2026: Branding preenchido sem logo (página inicial, privacidade, termos; domínios autorizados `qbmocwoqkqazoclmxmsh.supabase.co` e `rtquimico.web.app`). Qualquer conta Google conecta; o Google pode mostrar "app não verificado" (Avançado → Acessar) até a verificação da marca.
- **Google Calendar API ativada** no projeto `rtquimico` (número 1010485595918) em 11/12/2026. Sem ela a conexão falhava ao criar a agenda (HTTP 403 "Google Calendar API has not been used in project…").
- Conexão testada em produção com uma conta que não é testadora: agenda criada e sincronizada sem erro.

## Histórico (25/10/2026)

- Cliente OAuth criado no projeto `rtquimico` do Google Cloud (tipo Aplicativo da Web, URI de retorno da `google-retorno`).
- Tela de permissão Externa; o escopo `calendar.app.created` aparece como **não sensível**.
- `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` gravados nos secrets do Supabase remoto (cópia no `.env.local`).
- **Modo Teste:** só os e-mails em Audience → Test users conseguem conectar, e a conexão expira a cada 7 dias. Para liberar a todos os químicos: completar a página Branding (logo, domínio `rtquimico.web.app`, links da política de privacidade e dos termos) e clicar em **Publish app**.

## Como funciona

| Peça | Papel |
|---|---|
| `supabase/functions/google-agenda` | Com login. Ações: `conectar` (devolve o endereço do Google), `sincronizar` (nos dois sentidos; devolve `mudancas` e `desfeitas`), `desconectar` (para o canal de avisos, apaga a agenda e revoga). Só químicos. |
| `supabase/functions/google-retorno` | Pública (`verify_jwt = false`). Recebe a volta do Google, confere o `state`, guarda o refresh token, cria a agenda, sincroniza, abre o canal de avisos e volta para `/configuracoes?google=…`. |
| `supabase/functions/google-aviso` | Pública (`verify_jwt = false`). (1) Aviso do Google (`events.watch`): confere `X-Goog-Channel-ID` e `X-Goog-Channel-Token` (e o `X-Goog-Resource-ID`) contra `google_calendar_links`, responde 200 na hora e lê a agenda daquele químico em segundo plano (`EdgeRuntime.waitUntil`); canal desconhecido recebe 404 (o Google não repete). (2) Reserva do banco: cabeçalho `x-rtquimico-reserva` com o segredo do Vault, conferido pelo rpc `google_agenda_confere_reserva`; sincroniza todos os conectados e renova os canais que vencem em menos de 1 dia. |
| `supabase/functions/_shared/agenda-eventos.ts` | Monta os eventos a partir das RTs, serviços e etapas, propostas, honorários, compromissos e regime. Código puro, testado em `src/lib/agenda-eventos.test.ts`. O id do evento de cada compromisso fica em `appointments.google_event_id` (`cp` + id; para o que nasceu no Google, o id que o Google deu). |
| `supabase/functions/_shared/agenda-leitura.ts` | Google → RTQuímico: leitura incremental (`lerMudancas`, com cliente HTTP injetável) e a decisão por evento (`decidirAcao`: criar, atualizar ou cancelar compromisso, mudar prazo, regravar, ignorar). Código puro, testado em `src/lib/agenda-leitura.test.ts`. |
| `supabase/functions/_shared/google.ts` | `atualizarComGoogle`: carrega os dados, lê o Google, aplica no banco (com o histórico do serviço), grava no Google só o que difere e apaga só eventos do RTQuímico. Canal de avisos (`abrirCanal`, `pararCanal`) e reserva (`reservaDeTodos`). |
| `google_calendar_links` | Ligação de cada químico. O refresh token, o `sync_token` e os dados do canal (`channel_id`, `channel_resource_id`, `channel_token`, `channel_expires_at`) só são lidos pelas functions (service role); o navegador lê só o status (grants por coluna). |
| `google_oauth_states` | O `state` do OAuth, que vale 10 minutos e só pode ser usado uma vez. |

A sincronização roda logo depois de conectar, sempre que o químico salva uma RT, um serviço, uma etapa ou um compromisso ou mexe no Financeiro, ao abrir **Diário e agenda**, no botão **Atualizar agora**, a cada aviso do Google e, de reserva, a cada 10 minutos. Ela primeiro **lê** o Google (o que mudou desde o último `syncToken`) e aplica no RTQuímico; depois **grava** no Google o que o RTQuímico tem: só os eventos que diferem, e apaga só eventos do RTQuímico (prefixo conhecido ou id de compromisso), nunca um evento criado pelo químico que a leitura não trouxe. Os ids dos eventos são fixos, então sincronizar de novo não duplica nada.

### Google → RTQuímico (regras A4)

| Evento no Google | O que a leitura faz |
|---|---|
| Novo, criado pelo químico na agenda RTQuímico | Cria o compromisso: `origin = 'google'`, `kind = 'other'`, dono = químico da ligação, `google_event_id` = id do Google; descrição vira `notes` (HTML do Google Agenda vira texto); dia inteiro guarda a meia-noite de Brasília do 1º e do último dia. Série repetida (`recurrence`) e ocorrência de série criada no Google ficam só no Google. |
| Compromisso mudado (título, horário, dia inteiro, local, descrição, lembretes) | Atualiza o compromisso. As observações saem da descrição sem o cabeçalho (tipo · cliente) e o rodapé que o RTQuímico põe. |
| Compromisso apagado | `status = 'canceled'` (a linha fica). |
| Prazo da etapa (`et…`) ou do serviço não recorrente (`sv…`) com outra data | Muda `service_stages.due_date` / `services.due_date` e grava no histórico do serviço (diário, categoria Outro) “Prazo da etapa "…" mudou de dd/mm/aaaa para dd/mm/aaaa (pelo Google Agenda).”. Arrastado para um horário: vale o dia em Brasília. Prazo do serviço antes do início: desfeito. |
| Prazo da etapa ou do serviço apagado, ou mudado em outra coisa que não a data | Regravado. |
| Vigência de RT, CRQ, honorário, proposta, carnê-leão (inclusive uma ocorrência), fim de contrato | Regravado como no RTQuímico (mudar ou apagar no Google é desfeito). |
| Evento do RTQuímico de item que saiu da agenda | Ignorado (a gravação apaga). |

- **Laço:** o evento recebido é comparado com o que `agenda-eventos.ts` gravaria (`mesmoConteudo`: título, descrição em texto, local, início e fim como instantes, lembretes, repetição). Igual = ignorado; por isso o que nós mesmos gravamos não gera mudança. Sem tabela extra.
- **Conflito:** se a linha do RTQuímico mudou depois do `updated` do evento no Google (o RTQuímico mudou e a gravação ainda não rodou), vale o RTQuímico e o evento é regravado. `service_stages` ganhou `updated_at` para isso.
- **Permissões:** as functions usam service role, então o código confere: só químico (`tenant_admin`/`tenant_member`), compromissos só do dono da ligação (`user_id`) e do escritório, etapas e serviços só do escritório (`tenant_id`). Gatilhos do banco continuam valendo; uma mudança recusada vira “desfeita”.
- **Concorrência:** `appointments` tem `unique (user_id, google_event_id)`; o compromisso novo entra com `upsert … ignoreDuplicates`, então duas leituras ao mesmo tempo não duplicam.
- **syncToken:** guardado em `google_calendar_links.sync_token` depois de aplicar. 410 Gone → leitura completa e token novo. Reconectar zera o token.

## Local

O local usa o Google de verdade, igual à produção: o portal passa `GOOGLE_CLIENT_ID/SECRET` do `.env.local` para as functions. O cliente OAuth precisa ter também os retornos `http://127.0.0.1:57141/functions/v1/google-retorno` (Agenda) e `http://127.0.0.1:57141/auth/v1/callback` (login). O mock antigo (`scripts/mock-google.mjs`) saiu do portal.

No local o Google **não alcança o webhook** (`http://127.0.0.1…` não é https): `abrirCanal` não abre canal e a leitura acontece ao abrir **Diário e agenda**, no **Atualizar agora**, depois de cada mudança no RTQuímico e pela reserva do banco a cada 10 minutos. A reserva local chama `http://kong:8000/functions/v1/google-aviso` (o `supabase/seed.sql` grava `project_url` no Vault; o segredo `google_agenda_reserva` nasce na migration). Para conferir: `select public.google_agenda_reserva();` e depois `select status_code, content from net._http_response order by id desc limit 1;` (esperado 202). Função nova (`google-aviso`) só é servida depois de reiniciar o serviço "Supabase · RTQuímico" no portal.

## Produção: ligar a fase 2 (Google → RTQuímico)

Feito em 11/12/2026 (versão 0.3.0): migrations aplicadas, functions publicadas, `project_url` no Vault, os agendamentos `google-agenda-reserva` e `lembretes-agenda` respondendo 202 e o canal do Google aberto para a conta conectada.

Nada disto foi aplicado no remoto. Ordem:

1. **Migration** `20261211140000_google_agenda_dois_sentidos.sql` (`supabase db push`). Ela cria as colunas do canal e do `sync_token`, `service_stages.updated_at`, o `unique (user_id, google_event_id)`, liga as extensões **pg_cron** (schema `pg_catalog`) e **pg_net** (schema `extensions`), cria no Vault o segredo aleatório `google_agenda_reserva`, as funções `google_agenda_confere_reserva` e `google_agenda_reserva` e agenda `google-agenda-reserva` (`*/10 * * * *`). Sem o `project_url` no Vault a reserva não faz nada.
2. **Deploy das functions** `google-agenda`, `google-retorno` e a nova `google-aviso` (`verify_jwt = false`, já em `supabase/config.toml`): `supabase functions deploy google-agenda google-retorno google-aviso --project-ref qbmocwoqkqazoclmxmsh`.
3. **Endereço do projeto no Vault** (SQL Editor do painel, uma vez), como na doc do Supabase "Scheduling Edge Functions":

   ```sql
   select vault.create_secret('https://qbmocwoqkqazoclmxmsh.supabase.co', 'project_url');
   ```

   Não guardamos a secret key do projeto: a reserva só pede uma sincronização e é provada pelo segredo `google_agenda_reserva`, que a migration gerou dentro do banco (o pg_net deixa os cabeçalhos visíveis em `net.http_request_queue` enquanto a chamada não sai, por isso um segredo de pouco poder).
4. **Secrets das functions:** nenhum novo. `GOOGLE_AVISO_URL` é opcional (padrão: `SUPABASE_URL/functions/v1/google-aviso`, que no remoto já é https).
5. **Conferir:** `select * from cron.job;` (job `google-agenda-reserva`), depois de 10 minutos `select status_code from net._http_response order by id desc limit 5;` (202) e os logs da `google-aviso` ("reserva da Google Agenda {…}"). Os canais dos químicos já conectados abrem na primeira reserva (ou ao reconectar); `channel_expires_at` fica preenchido.
6. **Se o Google recusar a abertura do canal** (o erro sai nos logs das functions como "canal de avisos" e não vai para `last_error`), a sincronização continua pela reserva de 10 minutos e ao abrir a Agenda.

## Produção: o que falta configurar (uma vez)

1. **Google Cloud Console** (conta vieira.es, projeto novo ou o do Firebase `rtquimico`):
   - ativar a **Google Calendar API**;
   - na **tela de consentimento OAuth**:
     - tipo "Externo";
     - nome RTQuímico, e-mail de suporte, logo e domínio `rtquimico.web.app`;
     - links da política de privacidade e dos termos (precisam existir no site);
     - escopos `openid`, `email` e `https://www.googleapis.com/auth/calendar.app.created`.
     
     Confira no console se o `calendar.app.created` aparece como **não sensível**. Se sim, publicar o app não exige a verificação com vídeo. Se o console marcar como sensível, é preciso pedir a verificação, que pode levar semanas.
   - em **Credenciais**, criar um "ID do cliente OAuth", tipo **Aplicativo da Web**, com o URI de redirecionamento `https://qbmocwoqkqazoclmxmsh.supabase.co/functions/v1/google-retorno`.
2. **Publicar o app** na tela de consentimento ("Em produção"). Em "Teste", só os e-mails cadastrados como testadores conseguem conectar, e o Google corta o acesso a cada 7 dias.
3. **Secrets do Supabase remoto:**

   ```
   supabase secrets set --project-ref qbmocwoqkqazoclmxmsh GOOGLE_CLIENT_ID=… GOOGLE_CLIENT_SECRET=… APP_URL=https://rtquimico.web.app
   ```

4. **Deploy das functions e da migration** `20261025000000_google_agenda.sql`. A `google-retorno` vai com `verify_jwt = false` (já está em `supabase/config.toml`).


## Login com Google (Entrar / Criar conta)

O mesmo cliente OAuth do Google Cloud serve também para entrar no RTQuímico com a conta Google:
- **Na tela:** botão "Entrar com o Google" / "Criar conta com o Google", que chama `supabase.auth.signInWithOAuth({ provider: "google" })` e volta para `/painel`.
- **Primeiro acesso:** o trigger `handle_new_user` cria a conta como titular, com escritório próprio e o nome e a foto do Google (migration `20261025120000_login_google.sql`). O Google não manda o CRQ, então o painel mostra uma faixa até o químico informá-lo.
- **Supabase de produção:** o provedor Google está ligado em Authentication → Providers, com o mesmo Client ID e Secret, e com `rtquimico.web.app` na lista de URLs de retorno.
- **Google Cloud (obrigatório):** o cliente OAuth precisa ter o URI `https://qbmocwoqkqazoclmxmsh.supabase.co/auth/v1/callback` em "Authorized redirect URIs". Para usar no local, inclua também `http://127.0.0.1:57141/auth/v1/callback`.
- **Local:** `supabase/config.toml` tem `[auth.external.google]`, que lê `supabase/.env` (fora do git). A mudança só vale depois de reiniciar o serviço "Supabase · RTQuímico" no portal.
