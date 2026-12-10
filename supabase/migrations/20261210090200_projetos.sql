-- Portal do químico, fase 3: projetos (a renda variável). Cada projeto é um serviço do catálogo para um cliente
-- e anda por etapas que o próprio químico monta (decisão do Bruno, 10/12/2026: a plataforma não inventa etapas de
-- AFE, licença etc.). O % concluído e o "travado" saem das etapas; não são digitados.

-- 1) Catálogo de serviços: tenant_id nulo = da plataforma (gestão); com tenant_id = serviço próprio do escritório
create table public.service_types (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  name text not null check (length(trim(name)) between 2 and 80),
  description text,
  active boolean not null default true,
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);
comment on table public.service_types is 'Catálogo de serviços avulsos. tenant_id nulo = catálogo da plataforma (superadmin); com tenant_id = serviço próprio do escritório. A RT não entra aqui: tem regras próprias.';
create unique index service_types_nome_key on public.service_types
  (coalesce(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(trim(name)));

-- Serviços mais comuns do químico consultor (lista parcial, a completar)
insert into public.service_types (tenant_id, name, description, sort_order) values
  (null, 'Licença sanitária', 'Licença da vigilância sanitária para a empresa cliente.', 10),
  (null, 'AFE Anvisa', 'Autorização de Funcionamento de Empresa, emitida pela Anvisa.', 20),
  (null, 'Parecer técnico', 'Documento técnico elaborado para o cliente.', 30),
  (null, 'Elaboração de FDS', 'Ficha com Dados de Segurança do produto químico.', 40),
  (null, 'Água de poço', 'Análise e acompanhamento de água de poço.', 50),
  (null, 'Piscina', 'Análise e acompanhamento de piscina.', 60),
  (null, 'Outro serviço', 'Serviço que ainda não está no catálogo.', 999);

alter table public.service_types enable row level security;
create policy "Leem o catálogo da plataforma e o do escritório" on public.service_types for select to authenticated
  using (tenant_id is null or tenant_id = public.current_user_tenant() or public.current_user_role() = 'superadmin');
create policy "Superadmin cuida do catálogo da plataforma" on public.service_types for all to authenticated
  using (public.current_user_role() = 'superadmin') with check (public.current_user_role() = 'superadmin');
create policy "Escritório cuida dos próprios serviços" on public.service_types for all to authenticated
  using (tenant_id = public.current_user_tenant()) with check (tenant_id = public.current_user_tenant());
grant select, insert, update, delete on public.service_types to authenticated;

-- 2) Modelos de etapas por serviço: do escritório ou (tenant_id nulo) padrão da plataforma
create table public.service_stage_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  service_type_id uuid not null references public.service_types(id) on delete cascade,
  stages jsonb not null check (jsonb_typeof(stages) = 'array' and jsonb_array_length(stages) between 1 and 40),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (tenant_id, service_type_id)
);
comment on table public.service_stage_templates is 'Etapas sugeridas ao criar um projeto do serviço: lista de nomes em ordem. Do escritório, ou padrão da plataforma (tenant_id nulo).';

alter table public.service_stage_templates enable row level security;
create policy "Leem os modelos da plataforma e do escritório" on public.service_stage_templates for select to authenticated
  using (tenant_id is null or tenant_id = public.current_user_tenant() or public.current_user_role() = 'superadmin');
create policy "Superadmin cuida dos modelos da plataforma" on public.service_stage_templates for all to authenticated
  using (public.current_user_role() = 'superadmin') with check (public.current_user_role() = 'superadmin');
create policy "Escritório cuida dos próprios modelos" on public.service_stage_templates for all to authenticated
  using (tenant_id = public.current_user_tenant()) with check (tenant_id = public.current_user_tenant());
grant select, insert, update, delete on public.service_stage_templates to authenticated;
create trigger service_stage_templates_touch before update on public.service_stage_templates
  for each row execute procedure public.touch_updated_at();

-- 3) Projetos
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  service_type_id uuid not null references public.service_types(id) on delete restrict,
  user_id uuid references public.profiles(id) on delete set null,
  title text not null check (length(trim(title)) between 2 and 160),
  status text not null default 'active' check (status in ('active', 'done', 'canceled')),
  price_cents bigint check (price_cents is null or price_cents >= 0),
  billing_note text,
  start_date date not null default current_date,
  due_date date,
  done_at timestamptz,
  canceled_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.projects is 'Serviço avulso para um cliente (renda variável). Travado e % concluído vêm de project_stages.';
create index projects_tenant_status_idx on public.projects (tenant_id, status);
create index projects_client_idx on public.projects (client_id);

alter table public.projects enable row level security;
create policy "Superadmin all projects" on public.projects for all using (public.current_user_role() = 'superadmin');
create policy "Tenant isolation projects" on public.projects for all
  using (tenant_id = public.current_user_tenant()) with check (tenant_id = public.current_user_tenant());
grant select, insert, update, delete on public.projects to authenticated;

-- 4) Etapas
create table public.project_stages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  position int not null default 0,
  name text not null check (length(trim(name)) between 1 and 160),
  status text not null default 'todo' check (status in ('todo', 'doing', 'blocked', 'done')),
  due_date date,
  blocked_reason text,
  blocked_at timestamptz,
  done_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  constraint project_stages_travada_tem_motivo check (status <> 'blocked' or length(trim(coalesce(blocked_reason, ''))) > 0)
);
create index project_stages_project_idx on public.project_stages (project_id, position);

alter table public.project_stages enable row level security;
create policy "Superadmin all project_stages" on public.project_stages for all using (public.current_user_role() = 'superadmin');
create policy "Tenant isolation project_stages" on public.project_stages for all
  using (tenant_id = public.current_user_tenant()) with check (tenant_id = public.current_user_tenant());
grant select, insert, update, delete on public.project_stages to authenticated;

-- Projeto: cliente e serviço têm de ser do escritório (ou serviço da plataforma); datas de conclusão e cancelamento;
-- concluir exige todas as etapas concluídas.
create or replace function public.check_project()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  dono uuid;
  faltam int;
begin
  select tenant_id into dono from public.clients where id = new.client_id;
  if dono is distinct from new.tenant_id then
    raise exception 'Cliente não encontrado neste escritório.';
  end if;
  if not exists (
    select 1 from public.service_types
    where id = new.service_type_id and (tenant_id is null or tenant_id = new.tenant_id)
  ) then
    raise exception 'Serviço não encontrado no catálogo.';
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    select count(*) into faltam from public.project_stages where project_id = new.id and status <> 'done';
    if faltam > 0 then
      raise exception 'Ainda há % para concluir. Conclua todas as etapas antes de concluir o projeto.',
        case when faltam = 1 then '1 etapa' else faltam || ' etapas' end;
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
create trigger check_project before insert or update on public.projects
  for each row execute procedure public.check_project();

-- Etapa: mesmo escritório do projeto; marca quando travou e quando concluiu; destravar limpa o motivo
create or replace function public.check_project_stage()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  dono uuid;
begin
  select tenant_id into dono from public.projects where id = new.project_id;
  if dono is distinct from new.tenant_id then
    raise exception 'Projeto não encontrado neste escritório.';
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
create trigger check_project_stage before insert or update on public.project_stages
  for each row execute procedure public.check_project_stage();

-- 5) Histórico, documentos e financeiro também apontam para o projeto
alter table public.technical_actions add column project_id uuid references public.projects(id) on delete set null;
alter table public.documents add column project_id uuid references public.projects(id) on delete set null;
alter table public.financial_entries add column project_id uuid references public.projects(id) on delete set null;
create index technical_actions_project_idx on public.technical_actions (project_id) where project_id is not null;
create index documents_project_idx on public.documents (project_id) where project_id is not null;
create index financial_entries_project_idx on public.financial_entries (project_id) where project_id is not null;

-- Com projeto, o cliente vem do projeto (e tem de ser o mesmo); sem, continua vindo da RT
create or replace function public.fill_client_from_rt()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  dono uuid;
  do_projeto uuid;
begin
  if new.project_id is not null then
    select client_id into do_projeto from public.projects where id = new.project_id;
    if new.client_id is null then
      new.client_id := do_projeto;
    elsif new.client_id is distinct from do_projeto then
      raise exception 'O projeto é de outro cliente.';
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

drop trigger fill_client_from_rt on public.technical_actions;
drop trigger fill_client_from_rt on public.documents;
drop trigger fill_client_from_rt on public.financial_entries;
create trigger fill_client_from_rt before insert or update of rt_id, client_id, project_id on public.technical_actions
  for each row execute procedure public.fill_client_from_rt();
create trigger fill_client_from_rt before insert or update of rt_id, client_id, project_id on public.documents
  for each row execute procedure public.fill_client_from_rt();
create trigger fill_client_from_rt before insert or update of rt_id, client_id, project_id on public.financial_entries
  for each row execute procedure public.fill_client_from_rt();
