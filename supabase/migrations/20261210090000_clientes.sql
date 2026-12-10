-- Portal do químico (docs/PLANO_PORTAL_DO_QUIMICO.md), fase 1: o cliente vira o centro.
-- Cliente = empresa ou pessoa que o químico atende. A RT (renda fixa) e, na fase 3, os projetos (renda variável)
-- penduram no cliente; o diário (histórico), os documentos e o financeiro também.
-- A RT continua guardando company_name/company_cnpj (cópia do cadastro): quem cadastra RT pelo formulário antigo
-- ganha o cliente sozinho, achado ou criado pelo documento (gatilho link_rt_client).

-- Documento só com letras e dígitos, em maiúsculas: o CNPJ alfanumérico (2026) e o CPF caem no mesmo formato.
create or replace function public.normalize_document(p text)
returns text language sql immutable set search_path = ''
as $$
  select nullif(regexp_replace(upper(coalesce(p, '')), '[^0-9A-Z]', '', 'g'), '');
$$;

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  document_kind text not null default 'cnpj' check (document_kind in ('cnpj', 'cpf', 'none')),
  document text check (document is null or document = public.normalize_document(document)),
  name text not null check (length(trim(name)) > 0),
  trade_name text,
  cnae text,
  cnae_description text,
  city text,
  state text,
  contact_name text,
  contact_phone text,
  contact_email text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint clients_document_conforme_tipo check ((document_kind = 'none') = (document is null))
);
comment on table public.clients is 'Quem o químico atende (empresa ou pessoa). RT, projetos, diário, documentos e financeiro penduram aqui.';
create unique index clients_tenant_document_key on public.clients (tenant_id, document) where document is not null;
create index clients_tenant_name_idx on public.clients (tenant_id, lower(name));

alter table public.clients enable row level security;
create policy "Superadmin all clients" on public.clients for all using (public.current_user_role() = 'superadmin');
create policy "Tenant isolation clients" on public.clients for all
  using (tenant_id = public.current_user_tenant()) with check (tenant_id = public.current_user_tenant());
grant select, insert, update, delete on public.clients to authenticated;

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger clients_touch before update on public.clients for each row execute procedure public.touch_updated_at();

-- 1) RT ligada ao cliente + honorário mensal (a renda fixa)
alter table public.technical_responsibilities
  add column client_id uuid references public.clients(id) on delete restrict,
  add column monthly_fee_cents bigint check (monthly_fee_cents is null or monthly_fee_cents >= 0);
comment on column public.technical_responsibilities.monthly_fee_cents is 'Honorário mensal combinado da RT, em centavos (renda fixa do painel).';

-- Um cliente por documento em cada escritório, a partir das RTs que já existem
insert into public.clients (tenant_id, document_kind, document, name, trade_name, cnae, cnae_description, city, state)
select distinct on (r.tenant_id, public.normalize_document(r.company_cnpj))
  r.tenant_id,
  case when length(public.normalize_document(r.company_cnpj)) = 11 then 'cpf' else 'cnpj' end,
  public.normalize_document(r.company_cnpj),
  coalesce(nullif(trim(r.company_legal_name), ''), r.company_name),
  r.company_name, r.company_cnae, r.company_cnae_description, r.company_city, r.company_state
from public.technical_responsibilities r
where public.normalize_document(r.company_cnpj) is not null
order by r.tenant_id, public.normalize_document(r.company_cnpj), r.created_at desc
on conflict do nothing;

update public.technical_responsibilities r
set client_id = c.id
from public.clients c
where c.tenant_id = r.tenant_id and c.document = public.normalize_document(r.company_cnpj);

-- RT sem documento aproveitável (só dado de teste): um cliente sem documento para cada uma
do $$
declare
  r record;
  novo uuid;
begin
  for r in select * from public.technical_responsibilities where client_id is null loop
    insert into public.clients (tenant_id, document_kind, document, name)
    values (r.tenant_id, 'none', null, r.company_name) returning id into novo;
    update public.technical_responsibilities set client_id = novo where id = r.id;
  end loop;
end;
$$;

alter table public.technical_responsibilities alter column client_id set not null;
create index technical_responsibilities_client_idx on public.technical_responsibilities (client_id);

-- Liga a RT ao cliente: com client_id, copia nome e documento do cliente; sem, acha ou cria o cliente pelo documento.
create or replace function public.link_rt_client()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  c public.clients;
  doc text := public.normalize_document(new.company_cnpj);
begin
  -- Editou o CNPJ sem trocar o cliente: liga de novo pelo documento novo
  if tg_op = 'UPDATE' and new.client_id is not distinct from old.client_id
     and doc is distinct from public.normalize_document(old.company_cnpj) then
    new.client_id := null;
  end if;
  if new.client_id is not null then
    select * into c from public.clients where id = new.client_id;
    if c.id is null or c.tenant_id <> new.tenant_id then
      raise exception 'Cliente não encontrado neste escritório.';
    end if;
    if coalesce(trim(new.company_name), '') = '' then new.company_name := coalesce(c.trade_name, c.name); end if;
    if coalesce(trim(new.company_cnpj), '') = '' then new.company_cnpj := coalesce(c.document, ''); end if;
    return new;
  end if;

  if doc is not null then
    select * into c from public.clients where tenant_id = new.tenant_id and document = doc;
  end if;
  if c.id is null then
    insert into public.clients (tenant_id, document_kind, document, name, trade_name, cnae, cnae_description, city, state)
    values (
      new.tenant_id,
      case when doc is null then 'none' when length(doc) = 11 then 'cpf' else 'cnpj' end,
      doc,
      coalesce(nullif(trim(new.company_legal_name), ''), new.company_name),
      new.company_name, new.company_cnae, new.company_cnae_description, new.company_city, new.company_state
    )
    returning * into c;
  end if;
  new.client_id := c.id;
  return new;
end;
$$;

create trigger link_rt_client
  before insert or update of client_id, company_cnpj on public.technical_responsibilities
  for each row execute procedure public.link_rt_client();

-- 2) Diário técnico vira o histórico do cliente: a ação pode ser do cliente sem RT (projeto, visita, conversa)
alter table public.technical_actions
  alter column rt_id drop not null,
  add column client_id uuid references public.clients(id) on delete cascade;
update public.technical_actions a set client_id = r.client_id
from public.technical_responsibilities r where r.id = a.rt_id;
delete from public.technical_actions where client_id is null;
alter table public.technical_actions alter column client_id set not null;
create index technical_actions_client_idx on public.technical_actions (client_id, action_date desc);

-- 3) Documentos do cliente (não só da RT)
alter table public.documents
  alter column rt_id drop not null,
  add column client_id uuid references public.clients(id) on delete cascade,
  add column storage_path text,
  add column uploaded_by uuid references public.profiles(id) on delete set null,
  add column size_bytes bigint;
update public.documents d set client_id = r.client_id
from public.technical_responsibilities r where r.id = d.rt_id;
delete from public.documents where client_id is null;
alter table public.documents alter column client_id set not null;
create index documents_client_idx on public.documents (client_id, uploaded_at desc);

-- 4) Financeiro: a receita pode ser de um cliente (RT = fixa; projeto, na fase 3 = variável)
alter table public.financial_entries
  add column client_id uuid references public.clients(id) on delete set null;
update public.financial_entries f set client_id = r.client_id
from public.technical_responsibilities r where r.id = f.rt_id;
create index financial_entries_client_idx on public.financial_entries (client_id);

-- Preenche client_id pela RT quando a tela manda só a RT, e barra cliente de outro escritório
create or replace function public.fill_client_from_rt()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  dono uuid;
begin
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

create trigger fill_client_from_rt before insert or update of rt_id, client_id on public.technical_actions
  for each row execute procedure public.fill_client_from_rt();
create trigger fill_client_from_rt before insert or update of rt_id, client_id on public.documents
  for each row execute procedure public.fill_client_from_rt();
create trigger fill_client_from_rt before insert or update of rt_id, client_id on public.financial_entries
  for each row execute procedure public.fill_client_from_rt();
