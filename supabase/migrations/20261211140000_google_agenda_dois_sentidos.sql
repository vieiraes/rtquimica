-- Agenda, fase 2 (docs/PLANO_AGENDA.md, decisões A3 e A4): Google → RTQuímico. A leitura incremental guarda o
-- syncToken do Google; o canal de avisos (events.watch) aponta para a função pública google-aviso; uma reserva no
-- banco (pg_cron + pg_net, a cada 10 minutos) sincroniza todos os conectados e renova os canais.
-- Detalhes e o que ligar no remoto: docs/GOOGLE_AGENDA.md.

-- 1. Ligação com o Google: token da leitura incremental e canal de avisos. O navegador continua lendo só o status
--    (os grants por coluna de 20261025000000_google_agenda.sql não incluem as colunas novas).
alter table public.google_calendar_links
  add column sync_token text,
  add column channel_id text,
  add column channel_resource_id text,
  add column channel_token text,
  add column channel_expires_at timestamptz;
comment on column public.google_calendar_links.sync_token is 'nextSyncToken da última leitura (events.list). Nulo: a próxima leitura é completa.';
comment on column public.google_calendar_links.channel_id is 'Id do canal de avisos do Google (events.watch), conferido em google-aviso.';
comment on column public.google_calendar_links.channel_token is 'Segredo do canal (X-Goog-Channel-Token). Só as functions leem.';
comment on column public.google_calendar_links.channel_expires_at is 'Quando o canal vence; a reserva renova quando falta menos de 1 dia.';
create unique index google_calendar_links_channel_idx on public.google_calendar_links (channel_id) where channel_id is not null;

-- 2. Conflito entre os dois lados: vale a mudança mais recente. O prazo da etapa precisa saber quando mudou
--    (services já tem updated_at).
alter table public.service_stages add column updated_at timestamptz not null default now();
create trigger service_stages_touch
  before update on public.service_stages
  for each row execute function public.touch_updated_at();

-- 3. Um evento do Google vira um compromisso só, mesmo com duas leituras ao mesmo tempo (aviso + tela)
alter table public.appointments
  add constraint appointments_user_google_event_unique unique (user_id, google_event_id);

-- 4. Reserva: pg_cron chama google-aviso a cada 10 minutos pelo pg_net. Endereço e segredo ficam no Vault (como a
--    documentação do Supabase recomenda para agendar functions); nada de chave nesta migration.
--    - project_url: endereço do projeto (remoto: https://<ref>.supabase.co; local: o seed grava http://kong:8000).
--      Sem ele, a reserva não faz nada.
--    - google_agenda_reserva: segredo aleatório gerado aqui mesmo, no banco; a função confere pelo rpc abaixo. Ele só
--      permite pedir uma sincronização, então não usamos a secret key do projeto (o pg_net deixa o cabeçalho visível
--      na fila enquanto a chamada não sai).
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  'google_agenda_reserva',
  'Segredo da reserva da Google Agenda (pg_cron → google-aviso). Gerado pela migration 20261211140000.'
)
where not exists (select 1 from vault.secrets where name = 'google_agenda_reserva');

create or replace function public.google_agenda_confere_reserva(segredo text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'google_agenda_reserva' and decrypted_secret = segredo
  );
$$;
comment on function public.google_agenda_confere_reserva(text) is 'google-aviso confere o segredo da reserva (só service_role).';
revoke execute on function public.google_agenda_confere_reserva(text) from public, anon, authenticated;
grant execute on function public.google_agenda_confere_reserva(text) to service_role;

create or replace function public.google_agenda_reserva()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  url text;
  segredo text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'project_url';
  select decrypted_secret into segredo from vault.decrypted_secrets where name = 'google_agenda_reserva';
  if url is null or segredo is null then
    return null;
  end if;
  return net.http_post(
    url := rtrim(url, '/') || '/functions/v1/google-aviso',
    body := jsonb_build_object('acao', 'reserva'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rtquimico-reserva', segredo),
    timeout_milliseconds := 10000
  );
end;
$$;
comment on function public.google_agenda_reserva() is 'Reserva da Google Agenda: chama google-aviso (pg_net). Agendada a cada 10 minutos (pg_cron).';
revoke execute on function public.google_agenda_reserva() from public, anon, authenticated;

select cron.schedule('google-agenda-reserva', '*/10 * * * *', 'select public.google_agenda_reserva()');
