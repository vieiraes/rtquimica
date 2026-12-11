-- Agenda, fase 1 (docs/PLANO_AGENDA.md §2): compromissos criados à mão pelo químico (visita técnica, reunião,
-- treinamento, outro), ligados ou não a um cliente e a um serviço. Aparecem na Agenda (/diario) e vão para a agenda
-- "RTQuímico" no Google de quem está conectado (só os do próprio químico, com os lembretes dele).
-- Dia inteiro: starts_at e ends_at guardam a meia-noite (horário de Brasília) do dia; com horário, o início e o fim.
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  -- Dono do compromisso: só ele e o titular do escritório alteram
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  title text not null,
  kind text not null default 'visit',
  notes text,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  -- Minutos antes do início em que o químico quer ser lembrado (padrão: 1 dia e 1 hora)
  reminders int[] not null default '{1440,60}',
  status text not null default 'scheduled',
  -- Registro do diário criado a partir do compromisso ("Registrar no diário")
  action_id uuid references public.technical_actions(id) on delete set null,
  google_event_id text,
  origin text not null default 'rtquimico',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_kind_check check (kind in ('visit', 'meeting', 'training', 'other')),
  constraint appointments_status_check check (status in ('scheduled', 'done', 'canceled')),
  constraint appointments_origin_check check (origin in ('rtquimico', 'google')),
  constraint appointments_title_tamanho check (length(trim(title)) between 2 and 160),
  constraint appointments_notes_tamanho check (notes is null or length(notes) <= 2000),
  constraint appointments_location_tamanho check (location is null or length(location) <= 200),
  constraint appointments_periodo check (ends_at >= starts_at),
  constraint appointments_reminders_check check (
    cardinality(reminders) <= 5 and 0 <= all (reminders) and 40320 >= all (reminders)
  ),
  constraint appointments_google_event_id_tamanho check (google_event_id is null or length(google_event_id) <= 1024)
);
comment on table public.appointments is 'Compromissos da Agenda (visita, reunião, treinamento, outro). RLS por escritório; só o dono e o titular alteram.';
comment on column public.appointments.reminders is 'Lembretes em minutos antes do início (0 = na hora). Até 5, no máximo 28 dias (limite do Google).';
comment on column public.appointments.action_id is 'Registro do diário técnico feito a partir deste compromisso.';
comment on column public.appointments.google_event_id is 'Id do evento na agenda RTQuímico do Google do dono (fixo: cp + id sem hífens).';

create index appointments_tenant_starts_idx on public.appointments (tenant_id, starts_at);
create index appointments_user_idx on public.appointments (user_id);
create index appointments_client_idx on public.appointments (client_id) where client_id is not null;
create index appointments_service_idx on public.appointments (service_id) where service_id is not null;
create index appointments_action_idx on public.appointments (action_id) where action_id is not null;

-- Cliente, serviço, dono e registro do diário sempre do mesmo escritório; o serviço tem de ser do cliente escolhido
create or replace function public.check_appointment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dono uuid;
  cliente_do_servico uuid;
begin
  select tenant_id into dono from public.profiles where id = new.user_id;
  if dono is distinct from new.tenant_id then
    raise exception 'O responsável pelo compromisso não é deste escritório.';
  end if;
  if new.client_id is not null then
    select tenant_id into dono from public.clients where id = new.client_id;
    if dono is distinct from new.tenant_id then
      raise exception 'Cliente não encontrado neste escritório.';
    end if;
  end if;
  if new.service_id is not null then
    select tenant_id, client_id into dono, cliente_do_servico from public.services where id = new.service_id;
    if dono is distinct from new.tenant_id then
      raise exception 'Serviço não encontrado neste escritório.';
    end if;
    if new.client_id is null then
      new.client_id := cliente_do_servico;
    elsif cliente_do_servico <> new.client_id then
      raise exception 'O serviço escolhido é de outro cliente.';
    end if;
  end if;
  if new.action_id is not null then
    select tenant_id into dono from public.technical_actions where id = new.action_id;
    if dono is distinct from new.tenant_id then
      raise exception 'Registro do diário não encontrado neste escritório.';
    end if;
  end if;
  new.title := trim(new.title);
  new.notes := nullif(trim(new.notes), '');
  new.location := nullif(trim(new.location), '');
  -- Sem repetição e em ordem: o Google e a tela mostram os lembretes do mais distante ao mais próximo
  new.reminders := coalesce((select array_agg(distinct m order by m desc) from unnest(new.reminders) as m), '{}');
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;
revoke execute on function public.check_appointment() from public, anon, authenticated;
create trigger check_appointment
  before insert or update on public.appointments
  for each row execute function public.check_appointment();

alter table public.appointments enable row level security;
create policy "Superadmin all appointments" on public.appointments for all
  using ((select public.current_user_role()) = 'superadmin');
-- O escritório vê os compromissos de todos (a agenda da equipe); mexer, só o dono ou o titular
create policy "Tenant reads appointments" on public.appointments for select
  using (tenant_id = (select public.current_user_tenant()));
create policy "Owner or titular inserts appointments" on public.appointments for insert
  with check (
    tenant_id = (select public.current_user_tenant())
    and (user_id = (select auth.uid()) or (select public.current_user_role()) = 'tenant_admin')
  );
create policy "Owner or titular updates appointments" on public.appointments for update
  using (
    tenant_id = (select public.current_user_tenant())
    and (user_id = (select auth.uid()) or (select public.current_user_role()) = 'tenant_admin')
  )
  with check (
    tenant_id = (select public.current_user_tenant())
    and (user_id = (select auth.uid()) or (select public.current_user_role()) = 'tenant_admin')
  );
create policy "Owner or titular deletes appointments" on public.appointments for delete
  using (
    tenant_id = (select public.current_user_tenant())
    and (user_id = (select auth.uid()) or (select public.current_user_role()) = 'tenant_admin')
  );
grant select, insert, update, delete on public.appointments to authenticated;
