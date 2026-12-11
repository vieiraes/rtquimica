-- Clientes e serviços (regras aprovadas pelo Bruno em 10/12/2026). O químico cadastra o cliente e cria para ele os
-- serviços que vendeu. A RT é um desses serviços. Todo serviço é declarado recorrente (valor todo mês) ou não
-- (valor do serviço inteiro); as etapas são opcionais em qualquer um. A palavra "projeto" sai do banco:
-- projects vira services e project_stages vira service_stages. A RT continua em technical_responsibilities, como
-- complemento 1:1 de um serviço (documento, vigência, CRQ, conformidade); o serviço dela é mantido por gatilho.

-- 1) Catálogo: recorrente ou não, e o tipo "Responsabilidade técnica" (um só, da plataforma)
alter table public.service_types
  add column recurring boolean not null default false,
  add column is_rt boolean not null default false,
  add constraint service_types_rt_da_plataforma check (not is_rt or (tenant_id is null and recurring));
create unique index service_types_um_rt on public.service_types (is_rt) where is_rt;
comment on column public.service_types.recurring is 'Padrão do tipo: true = recorrente (valor todo mês). O serviço pode mudar ao ser criado.';
comment on column public.service_types.is_rt is 'O tipo Responsabilidade técnica: o serviço dele nasce da RT (technical_responsibilities), não do formulário de serviço.';
comment on table public.service_types is
  'Catálogo de tipos de serviço. tenant_id nulo = da plataforma (superadmin); com tenant_id = criado pelo escritório. Inclui a RT (is_rt), protegida.';

insert into public.service_types (tenant_id, name, description, sort_order, recurring, is_rt) values
  (null, 'Responsabilidade técnica', 'O químico responde tecnicamente pela empresa perante o CRQ. Valor todo mês.', 1, true, true),
  (null, 'Consultoria mensal', 'Acompanhamento técnico com valor fixo por mês, sem responsabilidade técnica.', 5, true, false)
on conflict do nothing;

create or replace function public.check_service_type()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if old.is_rt then
      raise exception 'A responsabilidade técnica faz parte da plataforma: não dá para excluir.';
    end if;
    return old;
  end if;
  if old.is_rt and (new.is_rt is distinct from old.is_rt or new.recurring is distinct from old.recurring
                    or new.active is distinct from old.active or new.tenant_id is distinct from old.tenant_id) then
    raise exception 'A responsabilidade técnica faz parte da plataforma: só a descrição e a ordem mudam.';
  end if;
  if new.is_rt and not old.is_rt then
    raise exception 'Só existe um tipo de responsabilidade técnica.';
  end if;
  return new;
end;
$$;
create trigger check_service_type
  before update or delete on public.service_types
  for each row execute function public.check_service_type();

-- 2) Renomeia projeto → serviço (as políticas, índices e FKs seguem as tabelas)
alter table public.projects rename to services;
alter table public.project_stages rename to service_stages;
alter table public.service_stages rename column project_id to service_id;
alter table public.technical_actions rename column project_id to service_id;
alter table public.documents rename column project_id to service_id;
alter table public.financial_entries rename column project_id to service_id;
alter policy "Superadmin all projects" on public.services rename to "Superadmin all services";
alter policy "Tenant isolation projects" on public.services rename to "Tenant isolation services";
alter policy "Superadmin all project_stages" on public.service_stages rename to "Superadmin all service_stages";
alter policy "Tenant isolation project_stages" on public.service_stages rename to "Tenant isolation service_stages";
comment on table public.services is
  'Serviço vendido a um cliente (RT, consultoria, licença, AFE...). recurring = valor todo mês; senão, valor do serviço inteiro. Etapas opcionais em service_stages.';

alter table public.services add column recurring boolean not null default false;
update public.services s set recurring = t.recurring from public.service_types t where t.id = s.service_type_id;
comment on column public.services.recurring is 'true = recorrente: price_cents é o valor por mês; done = encerrado. false = price_cents é o valor do serviço inteiro; done = concluído.';
comment on column public.services.due_date is 'Não recorrente: prazo de entrega. Recorrente: fim do contrato (opcional). RT: fim da vigência.';

-- 3) Regras do serviço (substituem check_project e check_project_stage)
drop trigger check_project on public.services;
drop function public.check_project();
drop trigger check_project_stage on public.service_stages;
drop function public.check_project_stage();

-- Ligado na transação pelo gatilho da RT: só ele cria e mexe nos dados do serviço de RT
create or replace function public.rt_sincronizando()
returns boolean
language sql
stable
set search_path = ''
as $$ select coalesce(current_setting('app.sync_rt', true), '') = 'on' $$;
revoke execute on function public.rt_sincronizando() from public, anon, authenticated;

create or replace function public.check_service()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dono uuid;
  faltam int;
  de_rt boolean;
begin
  select tenant_id into dono from public.clients where id = new.client_id;
  if dono is distinct from new.tenant_id then
    raise exception 'Cliente não encontrado neste escritório.';
  end if;
  select is_rt into de_rt from public.service_types
   where id = new.service_type_id and (tenant_id is null or tenant_id = new.tenant_id);
  if de_rt is null then
    raise exception 'Serviço não encontrado no catálogo.';
  end if;
  if tg_op = 'UPDATE' and not de_rt then
    select is_rt into de_rt from public.service_types where id = old.service_type_id;
  end if;
  if de_rt and not public.rt_sincronizando() then
    if tg_op = 'INSERT' then
      raise exception 'A responsabilidade técnica se cadastra pelo formulário da RT.';
    end if;
    if (new.status, new.price_cents, new.start_date, new.due_date, new.client_id, new.service_type_id, new.recurring, new.user_id)
       is distinct from (old.status, old.price_cents, old.start_date, old.due_date, old.client_id, old.service_type_id, old.recurring, old.user_id) then
      raise exception 'Esses dados vêm da RT: mude pela própria RT (Editar RT, Encerrar RT).';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    if not new.recurring then
      select count(*) into faltam from public.service_stages where service_id = new.id and status <> 'done';
      if faltam > 0 then
        raise exception 'Ainda há % para concluir. Conclua todas as etapas antes de concluir o serviço.',
          case when faltam = 1 then '1 etapa' else faltam || ' etapas' end;
      end if;
    end if;
    new.done_at := now();
  elsif new.status <> 'done' then
    new.done_at := null;
  end if;
  if new.status = 'canceled' and (tg_op = 'INSERT' or old.status <> 'canceled') then
    new.canceled_at := now();
  elsif new.status <> 'canceled' then
    new.canceled_at := null;
  end if;
  return new;
end;
$$;
revoke execute on function public.check_service() from public, anon, authenticated;
create trigger check_service
  before insert or update on public.services
  for each row execute function public.check_service();

create or replace function public.check_service_stage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dono uuid;
begin
  select tenant_id into dono from public.services where id = new.service_id;
  if dono is distinct from new.tenant_id then
    raise exception 'Serviço não encontrado neste escritório.';
  end if;
  if new.status = 'blocked' then
    if tg_op = 'INSERT' or old.status <> 'blocked' then new.blocked_at := now(); end if;
  else
    new.blocked_at := null;
    new.blocked_reason := null;
  end if;
  if new.status = 'done' then
    if tg_op = 'INSERT' or old.status <> 'done' then new.done_at := now(); end if;
  else
    new.done_at := null;
  end if;
  return new;
end;
$$;
revoke execute on function public.check_service_stage() from public, anon, authenticated;
create trigger check_service_stage
  before insert or update on public.service_stages
  for each row execute function public.check_service_stage();

-- 4) RT ↔ serviço: cada RT tem o seu serviço recorrente (mesmo cliente, honorário, vigência e situação)
alter table public.technical_responsibilities add column service_id uuid;

create or replace function public.titulo_servico_rt(tipo public.document_type, numero text)
returns text
language sql
immutable
set search_path = ''
as $$
  -- "TRT-2026-0182" já diz o tipo; "0182" sozinho ganha o tipo na frente
  select 'Responsabilidade técnica' || case
    when nullif(trim(numero), '') is null then case when tipo = 'other' then '' else ' (' || tipo::text || ')' end
    when tipo = 'other' or upper(trim(numero)) like tipo::text || '%' then ' (' || trim(numero) || ')'
    else ' (' || tipo::text || ' ' || trim(numero) || ')' end
$$;
revoke execute on function public.titulo_servico_rt(public.document_type, text) from public, anon, authenticated;

select set_config('app.sync_rt', 'on', true);
update public.technical_responsibilities set service_id = gen_random_uuid() where service_id is null;
insert into public.services (id, tenant_id, client_id, service_type_id, user_id, title, status, price_cents, start_date, due_date, recurring, notes)
select tr.service_id, tr.tenant_id, tr.client_id, (select id from public.service_types where is_rt), tr.user_id,
       public.titulo_servico_rt(tr.document_type, tr.document_number),
       case when tr.status = 'canceled' then 'done' else 'active' end,
       tr.monthly_fee_cents, tr.start_date, tr.end_date, true, null
  from public.technical_responsibilities tr;
select set_config('app.sync_rt', 'off', true);

alter table public.technical_responsibilities
  alter column service_id set not null,
  add constraint technical_responsibilities_service_id_key unique (service_id),
  -- no action (e não restrict): confere no fim do comando, então apagar o escritório ou o cliente em cascada funciona;
  -- apagar só o serviço de uma RT que existe continua barrado
  add constraint technical_responsibilities_service_id_fkey foreign key (service_id) references public.services(id);
comment on column public.technical_responsibilities.service_id is
  'O serviço desta RT. Criado e mantido pelo gatilho sync_rt_service: cliente, honorário (monthly_fee_cents), vigência e situação vão para o serviço.';
comment on column public.technical_responsibilities.monthly_fee_cents is
  'Honorário mensal combinado da RT, em centavos. Vira o valor por mês do serviço da RT (recorrente).';

create or replace function public.sync_rt_service()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  situacao text := case when new.status = 'canceled' then 'done' else 'active' end;
begin
  perform set_config('app.sync_rt', 'on', true);
  if tg_op = 'INSERT' then
    insert into public.services (tenant_id, client_id, service_type_id, user_id, title, status, price_cents, start_date, due_date, recurring)
    values (new.tenant_id, new.client_id, (select id from public.service_types where is_rt), new.user_id,
            public.titulo_servico_rt(new.document_type, new.document_number), situacao, new.monthly_fee_cents,
            new.start_date, new.end_date, true)
    returning id into new.service_id;
  else
    new.service_id := old.service_id;
    update public.services set
      client_id = new.client_id,
      user_id = new.user_id,
      price_cents = new.monthly_fee_cents,
      start_date = new.start_date,
      due_date = new.end_date,
      status = situacao,
      -- O nome automático acompanha o documento; um nome que o químico mudou fica
      title = case when title = public.titulo_servico_rt(old.document_type, old.document_number)
                   then public.titulo_servico_rt(new.document_type, new.document_number) else title end
    where id = new.service_id;
  end if;
  perform set_config('app.sync_rt', 'off', true);
  return new;
end;
$$;
revoke execute on function public.sync_rt_service() from public, anon, authenticated;
-- "z_": roda depois de link_rt_client (que acha ou cria o cliente) e da regra do CRQ
create trigger z_sync_rt_service
  before insert or update on public.technical_responsibilities
  for each row execute function public.sync_rt_service();

create or replace function public.delete_rt_service()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.services where id = old.service_id;
  return old;
end;
$$;
revoke execute on function public.delete_rt_service() from public, anon, authenticated;
create trigger delete_rt_service
  after delete on public.technical_responsibilities
  for each row execute function public.delete_rt_service();

-- 5) Diário, documentos e financeiro: ligados ao serviço; o que era da RT ganha o serviço dela
create or replace function public.fill_client_from_rt()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  dono uuid;
  do_servico uuid;
begin
  -- Só ao criar ou ao trocar a RT: quando o serviço some (on delete set null), não volta a apontar para ele
  if new.service_id is null and new.rt_id is not null
     and (tg_op = 'INSERT' or new.rt_id is distinct from old.rt_id) then
    select service_id into new.service_id from public.technical_responsibilities where id = new.rt_id;
  end if;
  if new.service_id is not null then
    select client_id into do_servico from public.services where id = new.service_id;
    if new.client_id is null then
      new.client_id := do_servico;
    elsif new.client_id is distinct from do_servico then
      raise exception 'O serviço é de outro cliente.';
    end if;
  end if;
  if new.client_id is null and new.rt_id is not null then
    select client_id into new.client_id from public.technical_responsibilities where id = new.rt_id;
  end if;
  if new.client_id is not null then
    select tenant_id into dono from public.clients where id = new.client_id;
    if dono is distinct from new.tenant_id then
      raise exception 'Cliente não encontrado neste escritório.';
    end if;
  end if;
  return new;
end;
$$;

update public.technical_actions x set service_id = tr.service_id
  from public.technical_responsibilities tr where tr.id = x.rt_id and x.service_id is null;
update public.documents x set service_id = tr.service_id
  from public.technical_responsibilities tr where tr.id = x.rt_id and x.service_id is null;
update public.financial_entries x set service_id = tr.service_id
  from public.technical_responsibilities tr where tr.id = x.rt_id and x.service_id is null;

-- 7) Nomes internos: constraints e índices herdados de projects/project_stages passam a falar em serviço
do $$
declare
  r record;
  novo text;
begin
  for r in
    select c.conrelid::regclass as tabela, c.conname as nome
    from pg_constraint c
    where c.connamespace = 'public'::regnamespace and c.conname like '%project%'
  loop
    novo := replace(replace(replace(r.nome, 'project_stages', 'service_stages'), 'projects', 'services'), 'project', 'service');
    execute format('alter table %s rename constraint %I to %I', r.tabela, r.nome, novo);
  end loop;
  -- Índices que não são de constraint (os de pkey já mudaram junto com ela)
  for r in
    select c.relname as nome
    from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'i' and c.relname like '%project%'
  loop
    novo := replace(replace(replace(r.nome, 'project_stages', 'service_stages'), 'projects', 'services'), 'project', 'service');
    execute format('alter index public.%I rename to %I', r.nome, novo);
  end loop;
end;
$$;
