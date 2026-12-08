-- Gestão de clientes pela gestão do produto (superadmin), tudo pela Edge Function `plataforma`:
-- 1) pausa manual da assinatura (status 'paused'; o próximo pagamento aprovado na Kiwify reativa sozinho);
-- 2) arquivamento do escritório (soft delete: some das listas, logins bloqueados no Auth, dados guardados);
-- 3) exclusão lógica do químico (deleted_at; o login fica bloqueado no Auth e os registros ficam);
-- 4) senha temporária criada pela gestão, com troca obrigatória no primeiro login (must_change_password);
-- 5) limite de 6 RTs ativas por químico responsável (limite do plano de assinatura), e não mais pelo escritório inteiro.

-- 1) Situação "pausada"
do $$
declare
  nome text;
begin
  select conname into nome from pg_constraint
  where conrelid = 'public.tenants'::regclass and contype = 'c' and pg_get_constraintdef(oid) ilike '%subscription_status%';
  if nome is not null then
    execute format('alter table public.tenants drop constraint %I', nome);
  end if;
end;
$$;

alter table public.tenants
  add constraint tenants_subscription_status_check
  check (subscription_status in ('trial', 'active', 'past_due', 'canceled', 'paused'));

-- 1 e 2) Quando foi pausado e quando foi arquivado (null = não está)
alter table public.tenants
  add column paused_at timestamptz,
  add column archived_at timestamptz;

-- 3 e 4) Químico excluído (soft delete) e troca de senha obrigatória
alter table public.profiles
  add column deleted_at timestamptz,
  add column must_change_password boolean not null default false;

-- 4) A pessoa conclui a troca da senha temporária: só desliga o próprio aviso (a coluna não é editável pelo usuário)
create or replace function public.concluir_troca_de_senha()
returns void language sql security definer set search_path = ''
as $$
  update public.profiles set must_change_password = false where id = (select auth.uid());
$$;

revoke all on function public.concluir_troca_de_senha() from public, anon;
grant execute on function public.concluir_troca_de_senha() to authenticated;

-- 5) Limite de RTs em vigor por químico. Conta 'active' e 'pending': a tela cadastra a RT como pendente (falta
-- comunicar ao CRQ), mas o vínculo já é do químico. Encerradas e vencidas não contam. RT sem responsável (user_id
-- nulo, químico excluído de vez) não conta.
create or replace function public.enforce_active_rt_limit()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.status in ('active', 'pending') and new.user_id is not null and (
    select count(*) from public.technical_responsibilities
    where user_id = new.user_id and status in ('active', 'pending') and id <> new.id
  ) >= 6 then
    raise exception 'Limite de 6 RTs em vigor por químico atingido (limite do plano). Encerre uma RT para cadastrar outra.';
  end if;
  return new;
end;
$$;

-- O gatilho passa a olhar também a troca de responsável
drop trigger if exists enforce_rt_limit on public.technical_responsibilities;
create trigger enforce_rt_limit
  before insert or update of status, user_id on public.technical_responsibilities
  for each row execute procedure public.enforce_active_rt_limit();

create index if not exists technical_responsibilities_user_status_idx
  on public.technical_responsibilities (user_id, status);

-- 6) Vigência não pode terminar antes do início. "not valid": vale para o que for gravado daqui para frente, sem
-- barrar a migration por causa de alguma RT antiga.
alter table public.technical_responsibilities
  add constraint technical_responsibilities_vigencia_apos_inicio check (end_date >= start_date) not valid;

-- 7) Quem foi desativado, excluído (soft delete) ou é de escritório arquivado perde o acesso na hora, e não só quando
-- o token vence (até 1 h): todas as políticas de RLS passam por estas duas funções, que agora devolvem nulo.
create or replace function public.current_user_tenant()
returns uuid language sql security definer stable set search_path = ''
as $$
  select p.tenant_id from public.profiles p
  left join public.tenants t on t.id = p.tenant_id
  where p.id = (select auth.uid()) and p.active and p.deleted_at is null and t.archived_at is null; -- left join: perfil sem escritório segue a regra antiga
$$;

create or replace function public.current_user_role()
returns public.app_role language sql security definer stable set search_path = ''
as $$
  select p.role from public.profiles p
  left join public.tenants t on t.id = p.tenant_id
  where p.id = (select auth.uid()) and p.active and p.deleted_at is null and t.archived_at is null; -- left join: perfil sem escritório segue a regra antiga
$$;

-- 8) O status da RT segue a comunicação do início ao CRQ (decisão do owner em 08/12/2026): comunicado = 'active',
-- não comunicado = 'pending'. Encerrada ('canceled') e vencida ('expired') não mudam. Vale para o cadastro já
-- comunicado (RT em andamento), para comunicar, desfazer a comunicação e desfazer o encerramento.
create or replace function public.sincronizar_status_rt()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.status in ('active', 'pending') then
    new.status := case when new.crq_start_communicated_at is null then 'pending' else 'active' end;
  end if;
  return new;
end;
$$;

-- Nome com "a_" para rodar antes do limite (os gatilhos BEFORE rodam em ordem alfabética); ativa e pendente contam
-- igual no limite, então a ordem não muda o resultado, só deixa a leitura óbvia.
drop trigger if exists a_sincronizar_status_rt on public.technical_responsibilities;
create trigger a_sincronizar_status_rt
  before insert or update of status, crq_start_communicated_at on public.technical_responsibilities
  for each row execute procedure public.sincronizar_status_rt();

-- RT cadastrada como já comunicada não ganha o alerta de 24 h do início
create or replace function public.create_rt_communication_alert()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if (tg_op = 'INSERT' and new.crq_start_communicated_at is null)
     or (tg_op = 'UPDATE' and new.status = 'canceled' and old.status <> 'canceled') then
    insert into public.alerts (tenant_id, rt_id, type, title, message)
    values (
      new.tenant_id,
      new.id,
      'comunicacao_pendente',
      'Comunicação ao CRQ pendente',
      'Comunique o início ou encerramento da responsabilidade técnica ao CRQ em até 24 horas.'
    );
  end if;
  return new;
end;
$$;

-- Acerta as RTs que já existem (comunicadas e ainda 'pending'). O limite fica de fora só nesta correção:
-- ativa e pendente contam igual, então ninguém passa do limite por causa dela.
alter table public.technical_responsibilities disable trigger enforce_rt_limit;
update public.technical_responsibilities set status = 'active'
  where status = 'pending' and crq_start_communicated_at is not null;
update public.technical_responsibilities set status = 'pending'
  where status = 'active' and crq_start_communicated_at is null;
alter table public.technical_responsibilities enable trigger enforce_rt_limit;
