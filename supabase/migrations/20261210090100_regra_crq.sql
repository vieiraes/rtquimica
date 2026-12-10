-- Portal do químico, fase 2: duas regras separadas (decisão do Bruno, 10/12/2026).
-- Regra do CRQ: o químico pode ser RT de até N empresas ao mesmo tempo (6 hoje),
-- em todos os planos; N fica em platform_settings e só a gestão (superadmin) muda.
-- O limite do plano deixa de contar RT: plan_limits e tenants perdem o campo de RTs por químico.

create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
comment on table public.platform_settings is 'Regras gerais do produto, configuradas pela gestão. Todos leem; só o superadmin muda.';

insert into public.platform_settings (key, value) values ('crq_max_active_rts', '6'::jsonb)
on conflict (key) do nothing;

alter table public.platform_settings enable row level security;
create policy "Todos leem as regras do produto" on public.platform_settings for select to anon, authenticated using (true);
create policy "Superadmin muda as regras do produto" on public.platform_settings for update to authenticated
  using (public.current_user_role() = 'superadmin') with check (public.current_user_role() = 'superadmin');
revoke insert, update, delete, truncate on public.platform_settings from anon, authenticated;
grant select on public.platform_settings to anon, authenticated;
grant update (value, updated_at, updated_by) on public.platform_settings to authenticated;

create trigger platform_settings_touch before update on public.platform_settings
  for each row execute procedure public.touch_updated_at();

create or replace function public.crq_max_active_rts()
returns int language sql stable security definer set search_path = ''
as $$
  select greatest(1, coalesce((select (value #>> '{}')::int from public.platform_settings where key = 'crq_max_active_rts'), 6));
$$;
grant execute on function public.crq_max_active_rts() to anon, authenticated;

-- Empresas (clientes distintos) com RT em vigor (ativa ou pendente) do químico. Encerrada e vencida não contam.
-- Na edição só confere quando a RT passa a contar para alguém (nova em vigor, reaberta, trocada de responsável ou de
-- cliente): quem já estava acima de um número que baixou continua comunicando ao CRQ e corrigindo as RTs que tem.
create or replace function public.enforce_crq_rt_limit()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  limite int := public.crq_max_active_rts();
  empresas int;
begin
  if new.status not in ('active', 'pending') or new.user_id is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and old.status in ('active', 'pending')
     and old.user_id is not distinct from new.user_id and old.client_id is not distinct from new.client_id then
    return new;
  end if;
  select count(distinct client_id) into empresas
  from public.technical_responsibilities
  where user_id = new.user_id and status in ('active', 'pending') and id <> new.id and client_id <> new.client_id;
  if empresas >= limite then
    raise exception 'O CRQ permite ser responsável técnico de até % ao mesmo tempo. Encerre uma RT para assumir outra empresa.',
      case when limite = 1 then '1 empresa' else limite || ' empresas' end;
  end if;
  return new;
end;
$$;

-- O nome importa: gatilhos BEFORE rodam em ordem alfabética, e este precisa vir depois de link_rt_client
drop trigger if exists enforce_rt_limit on public.technical_responsibilities;
drop function if exists public.enforce_active_rt_limit();
create trigger rt_crq_limit
  before insert or update of status, user_id, client_id on public.technical_responsibilities
  for each row execute procedure public.enforce_crq_rt_limit();

-- O plano não limita mais RT
drop function if exists public.meus_limites();
drop function if exists public.limites_do_escritorio(uuid);
alter table public.plan_limits drop column rts_per_chemist;
alter table public.tenants drop column limit_rts_per_chemist;

create function public.limites_do_escritorio(p_tenant uuid)
returns table (plano public.plan_type, ia_pedidos_mes int, quimicos int)
language sql stable security definer set search_path = ''
as $$
  select t.plan,
    case when t.plan = 'custom' then t.limit_ai_calls_month else l.ai_calls_month end,
    case when t.plan = 'custom' then t.limit_chemists else l.chemists end
  from public.tenants t
  left join public.plan_limits l on l.plan = t.plan
  where t.id = p_tenant;
$$;
revoke execute on function public.limites_do_escritorio(uuid) from public, anon, authenticated;
grant execute on function public.limites_do_escritorio(uuid) to service_role;

-- Os limites do escritório de quem está logado + a regra do CRQ (contador do menu, Painel, Equipe, Assinatura)
create function public.meus_limites()
returns table (plano public.plan_type, ia_pedidos_mes int, quimicos int, cobranca_manual boolean, crq_empresas int)
language sql stable security definer set search_path = ''
as $$
  select l.plano, l.ia_pedidos_mes, l.quimicos, t.manual_billing, public.crq_max_active_rts()
  from public.tenants t, public.limites_do_escritorio(t.id) l
  where t.id = public.current_user_tenant();
$$;
revoke execute on function public.meus_limites() from public, anon;
grant execute on function public.meus_limites() to authenticated;
