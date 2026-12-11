-- Agenda, fase 3 (docs/PLANO_AGENDA.md, decisão A5): notificações push perto dos eventos.
-- O aparelho de cada químico se inscreve (push_subscriptions), cada um escolhe a antecedência dos avisos de prazo
-- (push_preferences) e a função lembretes-agenda, chamada pelo pg_cron a cada 5 minutos, manda o que venceu e anota em
-- reminders_sent para não repetir. Chaves VAPID e o que ligar no remoto: docs/NOTIFICACOES_PUSH.md.
-- Nenhuma chave (VAPID ou outra) fica nesta migration: a privada mora nos secrets da function (ou no Vault do local).

-- 1. Aparelhos inscritos (um por navegador/app instalado de cada usuário). O navegador lê só as colunas que não são
--    chave de criptografia; quem grava é a RPC register_push_subscription e quem lê as chaves é a function (service role).
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_success_at timestamptz,
  constraint push_subscriptions_endpoint_unico unique (endpoint),
  constraint push_subscriptions_endpoint_formato check (endpoint ~ '^https?://' and length(endpoint) <= 2048),
  constraint push_subscriptions_chaves_tamanho check (length(p256dh) <= 256 and length(auth) <= 256),
  constraint push_subscriptions_user_agent_tamanho check (user_agent is null or length(user_agent) <= 400)
);
comment on table public.push_subscriptions is 'Aparelhos inscritos para notificação push (Web Push). Cada usuário vê e apaga só os seus; a inscrição entra pela RPC register_push_subscription.';
comment on column public.push_subscriptions.last_success_at is 'Último envio aceito pelo serviço de push do navegador.';
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
create index push_subscriptions_tenant_idx on public.push_subscriptions (tenant_id);

alter table public.push_subscriptions enable row level security;
create policy "Superadmin reads push subscriptions" on public.push_subscriptions for select
  using ((select public.current_user_role()) = 'superadmin');
create policy "Users read their push subscriptions" on public.push_subscriptions for select
  using (user_id = (select auth.uid()) and tenant_id = (select public.current_user_tenant()));
create policy "Users delete their push subscriptions" on public.push_subscriptions for delete
  using (user_id = (select auth.uid()) and tenant_id = (select public.current_user_tenant()));

revoke all on public.push_subscriptions from anon, authenticated;
grant select (id, user_id, tenant_id, endpoint, user_agent, created_at, last_success_at) on public.push_subscriptions to authenticated;
grant delete on public.push_subscriptions to authenticated;

-- 2. Preferência de antecedência dos avisos de prazo de cada usuário (minutos antes; 0 = no dia, às 8h). Os
--    compromissos avisam pelos lembretes de cada um (appointments.reminders). Sem linha: padrão do código (1 dia antes).
create table public.push_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  deadline_offsets int[] not null default '{1440}',
  updated_at timestamptz not null default now(),
  constraint push_preferences_offsets_check check (
    cardinality(deadline_offsets) <= 6 and 0 <= all (deadline_offsets) and 40320 >= all (deadline_offsets)
  )
);
comment on table public.push_preferences is 'Preferências de notificação push de cada usuário. RLS: cada um vê e muda só a sua.';
comment on column public.push_preferences.deadline_offsets is 'Minutos antes do prazo em que avisar (0 = no dia, às 8h de Brasília). Os valores oferecidos ficam no código.';
create trigger push_preferences_touch
  before update on public.push_preferences
  for each row execute function public.touch_updated_at();

alter table public.push_preferences enable row level security;
create policy "Superadmin reads push preferences" on public.push_preferences for select
  using ((select public.current_user_role()) = 'superadmin');
create policy "Users read their push preferences" on public.push_preferences for select
  using (user_id = (select auth.uid()));
create policy "Users insert their push preferences" on public.push_preferences for insert
  with check (user_id = (select auth.uid()) and tenant_id = (select public.current_user_tenant()));
create policy "Users update their push preferences" on public.push_preferences for update
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and tenant_id = (select public.current_user_tenant()));

revoke all on public.push_preferences from anon, authenticated;
grant select, insert, update on public.push_preferences to authenticated;

-- 3. O que já foi avisado: um aviso = um item da agenda ("compromisso-<id>", "etapa-<id>"...) num horário de disparo.
--    O unique impede duas funções ao mesmo tempo de avisar o mesmo item; mudou a data do item, o disparo é outro e o
--    aviso vale de novo. Só a function (service role) grava; o usuário só lê os seus.
create table public.reminders_sent (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_key text not null,
  fire_at timestamptz not null,
  sent_at timestamptz not null default now(),
  devices int not null default 0,
  constraint reminders_sent_unico unique (user_id, event_key, fire_at),
  constraint reminders_sent_chave_tamanho check (length(event_key) <= 200)
);
comment on table public.reminders_sent is 'Lembretes push já enviados (usuário + item da agenda + horário do disparo), para não repetir. A function apaga os de mais de 30 dias.';
create index reminders_sent_sent_at_idx on public.reminders_sent (sent_at);

alter table public.reminders_sent enable row level security;
create policy "Superadmin reads reminders sent" on public.reminders_sent for select
  using ((select public.current_user_role()) = 'superadmin');
create policy "Users read their reminders sent" on public.reminders_sent for select
  using (user_id = (select auth.uid()));

revoke all on public.reminders_sent from anon, authenticated;
grant select on public.reminders_sent to authenticated;

-- 4. Inscrever o aparelho: o endpoint é único; o aparelho que trocou de usuário passa para quem está logado.
create or replace function public.register_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tenant uuid;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para ativar as notificações.' using errcode = '42501';
  end if;
  if p_endpoint is null or p_endpoint !~ '^https?://' or length(p_endpoint) > 2048
     or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then
    raise exception 'Inscrição de notificação inválida.' using errcode = '22023';
  end if;
  select tenant_id into v_tenant from public.profiles where id = auth.uid();
  if v_tenant is null then
    raise exception 'Notificações são para quem tem escritório.' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (user_id, tenant_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), v_tenant, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 400))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, tenant_id = excluded.tenant_id, p256dh = excluded.p256dh,
        auth = excluded.auth, user_agent = excluded.user_agent, last_success_at = null
  returning id into v_id;
  return v_id;
end;
$$;
comment on function public.register_push_subscription(text, text, text, text) is 'Inscreve (ou atualiza) o aparelho de quem está logado para notificação push.';
revoke execute on function public.register_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.register_push_subscription(text, text, text, text) to authenticated;

-- 5. Configuração do envio para o Supabase local, onde o portal não repassa secrets desta function: a lembretes-agenda
--    lê do ambiente e, se faltar, daqui (Vault; só nomes combinados; só service_role). No remoto vale o secret da function.
create or replace function public.lembretes_config(p_name text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets
  where name = p_name and name in ('vapid_public_key', 'vapid_private_key', 'vapid_subject')
  limit 1;
$$;
comment on function public.lembretes_config(text) is 'Chaves VAPID guardadas no Vault (só o ambiente local; no remoto vão nos secrets da function). Só service_role.';
revoke execute on function public.lembretes_config(text) from public, anon, authenticated;
grant execute on function public.lembretes_config(text) to service_role;

-- 6. Agendamento: pg_cron chama lembretes-agenda a cada 5 minutos pelo pg_net, com o mesmo desenho da reserva da
--    Google Agenda (20261211140000): endereço (project_url) e segredo no Vault, nada de chave nesta migration.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  'lembretes_agenda_reserva',
  'Segredo do agendamento dos lembretes push (pg_cron → lembretes-agenda). Gerado pela migration 20261211150000.'
)
where not exists (select 1 from vault.secrets where name = 'lembretes_agenda_reserva');

create or replace function public.lembretes_confere_reserva(segredo text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'lembretes_agenda_reserva' and decrypted_secret = segredo
  );
$$;
comment on function public.lembretes_confere_reserva(text) is 'lembretes-agenda confere o segredo do agendamento (só service_role).';
revoke execute on function public.lembretes_confere_reserva(text) from public, anon, authenticated;
grant execute on function public.lembretes_confere_reserva(text) to service_role;

create or replace function public.lembretes_agenda_reserva()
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
  select decrypted_secret into segredo from vault.decrypted_secrets where name = 'lembretes_agenda_reserva';
  if url is null or segredo is null then
    return null;
  end if;
  return net.http_post(
    url := rtrim(url, '/') || '/functions/v1/lembretes-agenda',
    body := jsonb_build_object('acao', 'reserva'),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rtquimico-reserva', segredo),
    timeout_milliseconds := 10000
  );
end;
$$;
comment on function public.lembretes_agenda_reserva() is 'Lembretes push: chama lembretes-agenda (pg_net). Agendada a cada 5 minutos (pg_cron).';
revoke execute on function public.lembretes_agenda_reserva() from public, anon, authenticated;

select cron.schedule('lembretes-agenda', '*/5 * * * *', 'select public.lembretes_agenda_reserva()');
