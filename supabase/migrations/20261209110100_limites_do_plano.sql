-- Limites configuráveis pela gestão do produto (superadmin), em vez do "6" fixo no código.
-- Cada plano (Básico, Profissional, Empresarial) tem os seus limites em plan_limits; o cliente no plano
-- Personalizado (custom) tem os próprios, na linha dele em tenants. Em todo lugar, nulo = sem limite.
-- Três limites: RTs em vigor por químico, pedidos à IA por químico no mês e químicos no escritório.
-- Baixar um limite não apaga nada: o que já existe continua; só barra cadastrar/convidar/ativar além dele.
-- Quem muda é a função plataforma (service role), que também grava o histórico em limit_changes.

-- 1) Limites de cada plano. Leitura pública: a landing mostra os limites do plano à venda.
create table public.plan_limits (
  plan public.plan_type primary key,
  rts_per_chemist int check (rts_per_chemist is null or rts_per_chemist between 1 and 999),
  ai_calls_month int check (ai_calls_month is null or ai_calls_month between 0 and 99999),
  chemists int check (chemists is null or chemists between 1 and 999),
  updated_at timestamptz not null default now()
);
comment on table public.plan_limits is 'Limites de cada plano, configurados pela gestão (aba Planos). Nulo = sem limite. O plano custom não tem linha: os limites ficam em tenants.';

-- Partida igual ao que vale hoje: 6 RTs, os pedidos à IA que já estavam na aba IA e equipe sem limite
insert into public.plan_limits (plan, rts_per_chemist, ai_calls_month, chemists)
select p, 6, coalesce((select calls_per_month from public.ai_config where id = 1), 60), null
from unnest(array['basic', 'pro', 'enterprise']::public.plan_type[]) as p
on conflict (plan) do nothing;

alter table public.plan_limits enable row level security;
create policy "Todos leem os limites dos planos" on public.plan_limits for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.plan_limits from anon, authenticated;
grant select on public.plan_limits to anon, authenticated;

-- 2) Cliente: limites do Personalizado e cobrança manual (a Kiwify não mexe na situação nem no "pago até")
alter table public.tenants
  add column limit_rts_per_chemist int check (limit_rts_per_chemist is null or limit_rts_per_chemist between 1 and 999),
  add column limit_ai_calls_month int check (limit_ai_calls_month is null or limit_ai_calls_month between 0 and 99999),
  add column limit_chemists int check (limit_chemists is null or limit_chemists between 1 and 999),
  add column manual_billing boolean not null default false;
comment on column public.tenants.limit_rts_per_chemist is 'Só no plano custom (Personalizado). Nulo = sem limite.';
comment on column public.tenants.manual_billing is 'Cobrança combinada direto com a gestão: o webhook da Kiwify não altera este escritório.';

-- O plano vendido no site é o Profissional: cliente novo (teste grátis ou criado pela gestão) entra nele
alter table public.tenants alter column plan set default 'pro';

-- 3) Histórico das mudanças de plano e limites (quem, quando, antes e depois)
create table public.limit_changes (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade, -- nulo = mudança nos limites de um plano
  plan public.plan_type,
  changed_by uuid references auth.users(id) on delete set null,
  changed_by_name text,
  before jsonb not null,
  after jsonb not null,
  created_at timestamptz not null default now()
);
create index limit_changes_tenant_idx on public.limit_changes (tenant_id, created_at desc);
alter table public.limit_changes enable row level security;
create policy "Superadmin lê o histórico de limites" on public.limit_changes
  for select to authenticated using ((select public.current_user_role()) = 'superadmin');
revoke all on public.limit_changes from anon, authenticated;
grant select on public.limit_changes to authenticated;

-- 4) Limites que valem para um escritório (os do plano, ou os próprios no Personalizado)
create or replace function public.limites_do_escritorio(p_tenant uuid)
returns table (plano public.plan_type, rts_por_quimico int, ia_pedidos_mes int, quimicos int)
language sql stable security definer set search_path = ''
as $$
  select t.plan,
    case when t.plan = 'custom' then t.limit_rts_per_chemist else l.rts_per_chemist end,
    case when t.plan = 'custom' then t.limit_ai_calls_month else l.ai_calls_month end,
    case when t.plan = 'custom' then t.limit_chemists else l.chemists end
  from public.tenants t
  left join public.plan_limits l on l.plan = t.plan
  where t.id = p_tenant;
$$;
revoke execute on function public.limites_do_escritorio(uuid) from public, anon, authenticated;
grant execute on function public.limites_do_escritorio(uuid) to service_role;

-- Os limites do escritório de quem está logado (contador do menu, Dashboard, Equipe, Assinatura)
create or replace function public.meus_limites()
returns table (plano public.plan_type, rts_por_quimico int, ia_pedidos_mes int, quimicos int, cobranca_manual boolean)
language sql stable security definer set search_path = ''
as $$
  select l.plano, l.rts_por_quimico, l.ia_pedidos_mes, l.quimicos, t.manual_billing
  from public.tenants t, public.limites_do_escritorio(t.id) l
  where t.id = (select public.current_user_tenant());
$$;
revoke execute on function public.meus_limites() from public, anon;
grant execute on function public.meus_limites() to authenticated;

-- 5) RTs em vigor por químico. security definer: conta todas as RTs do químico, sem depender do RLS de quem grava.
-- Na edição, só confere quando a RT passa a contar para alguém (nova em vigor, reaberta ou trocada de responsável):
-- quem já estava acima de um limite que baixou continua podendo comunicar ao CRQ e corrigir as RTs que tem.
create or replace function public.enforce_active_rt_limit()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  limite int;
begin
  if new.status not in ('active', 'pending') or new.user_id is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status in ('active', 'pending') and old.user_id is not distinct from new.user_id then
    return new;
  end if;
  select l.rts_por_quimico into limite from public.limites_do_escritorio(new.tenant_id) l;
  if limite is not null and (
    select count(*) from public.technical_responsibilities
    where user_id = new.user_id and status in ('active', 'pending') and id <> new.id
  ) >= limite then
    raise exception 'Limite de % em vigor por químico atingido (limite do plano). Encerre uma RT para cadastrar outra.',
      case when limite = 1 then '1 RT' else limite || ' RTs' end;
  end if;
  return new;
end;
$$;

-- 6) Químicos no escritório: titular + equipe com acesso ativo e conta não excluída
create or replace function public.enforce_team_limit()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  limite int;
begin
  if new.tenant_id is null or not new.active or new.deleted_at is not null
     or new.role not in ('tenant_admin', 'tenant_member') then
    return new;
  end if;
  -- Já contava neste escritório (ex.: troca de papel entre titular e equipe): não muda a conta
  if tg_op = 'UPDATE' and old.tenant_id is not distinct from new.tenant_id and old.active and old.deleted_at is null
     and old.role in ('tenant_admin', 'tenant_member') then
    return new;
  end if;
  select l.quimicos into limite from public.limites_do_escritorio(new.tenant_id) l;
  if limite is null then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtext('equipe:' || new.tenant_id::text));
  if (
    select count(*) from public.profiles
    where tenant_id = new.tenant_id and id <> new.id and active and deleted_at is null
      and role in ('tenant_admin', 'tenant_member')
  ) >= limite then
    raise exception 'Limite de % no escritório atingido (limite do plano). Desative alguém da equipe ou fale com o RTQuímico para aumentar.',
      case when limite = 1 then '1 químico' else limite || ' químicos' end;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_team_limit on public.profiles;
create trigger enforce_team_limit
  before insert or update of tenant_id, active, deleted_at, role on public.profiles
  for each row execute procedure public.enforce_team_limit();

-- 7) Pedidos à IA por químico no mês: o limite agora vem do plano do escritório (nulo = sem limite).
-- ai_config.calls_per_month deixa de ser usado (fica só por compatibilidade).
create or replace function public.reservar_uso_ia(p_user uuid, p_operation text)
returns table (log_id uuid, motivo text, restantes int)
language plpgsql security definer set search_path = ''
as $$
declare
  cfg public.ai_config;
  limite_mes int;
  no_minuto int;
  no_mes int;
  tokens_mes bigint;
  novo uuid;
begin
  select * into cfg from public.ai_config where id = 1;
  if cfg is null or not cfg.enabled then
    return query select null::uuid, 'desligada'::text, 0;
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext('ia:' || p_user::text));

  select l.ia_pedidos_mes into limite_mes
    from public.profiles p, public.limites_do_escritorio(p.tenant_id) l
    where p.id = p_user;

  select count(*) into no_minuto from public.ai_usage_log
    where user_id = p_user and status <> 'erro' and created_at > now() - interval '1 minute';
  if no_minuto >= cfg.calls_per_minute then
    return query select null::uuid, 'por_minuto'::text, 0;
    return;
  end if;

  select count(*) into no_mes from public.ai_usage_log
    where user_id = p_user and status <> 'erro' and created_at >= date_trunc('month', now());
  if limite_mes is not null and no_mes >= limite_mes then
    return query select null::uuid, 'por_mes'::text, 0;
    return;
  end if;

  select coalesce(sum(total_tokens), 0) into tokens_mes from public.ai_usage_log
    where created_at >= date_trunc('month', now());
  if tokens_mes >= cfg.monthly_token_budget then
    return query select null::uuid, 'orcamento'::text, 0;
    return;
  end if;

  insert into public.ai_usage_log (user_id, operation, model) values (p_user, p_operation, cfg.model) returning id into novo;
  return query select novo, null::text, case when limite_mes is null then null else limite_mes - no_mes - 1 end;
end;
$$;
revoke execute on function public.reservar_uso_ia(uuid, text) from public, anon, authenticated;
grant execute on function public.reservar_uso_ia(uuid, text) to service_role;
comment on column public.ai_config.calls_per_month is 'Sem uso desde 20261209110100: o limite mensal de pedidos à IA vem do plano do escritório (plan_limits / tenants).';

-- 8) Cadastro pelo site: o escritório novo entra no plano Profissional (o vendido na landing)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  new_tenant_id uuid;
  nome text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'nome'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(new.email, '@', 1)
  );
  aceite text := left(nullif(trim(new.raw_user_meta_data ->> 'aceite_termos'), ''), 20);
begin
  if new.raw_app_meta_data ->> 'tenant_id' is not null then
    new_tenant_id := (new.raw_app_meta_data ->> 'tenant_id')::uuid;
  else
    insert into public.tenants (name, plan)
    values (nome || ' Workspace', 'pro')
    returning id into new_tenant_id;
  end if;

  insert into public.profiles (id, tenant_id, role, email, name, crq_number, crq_state, avatar_url, terms_version, terms_accepted_at)
  values (
    new.id,
    new_tenant_id,
    coalesce((new.raw_app_meta_data ->> 'role')::public.app_role, 'tenant_admin'::public.app_role),
    new.email,
    nome,
    new.raw_user_meta_data ->> 'numero_crq',
    new.raw_user_meta_data ->> 'crq_estado',
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    aceite,
    case when aceite is not null then now() end
  );
  return new;
end;
$$;

-- 9) Webhook da Kiwify: evento de escritório com cobrança manual fica registrado, sem aplicar
alter table public.billing_events drop constraint if exists billing_events_status_check;
alter table public.billing_events
  add constraint billing_events_status_check check (status in ('aplicado', 'ignorado', 'sem_escritorio', 'cobranca_manual'));
