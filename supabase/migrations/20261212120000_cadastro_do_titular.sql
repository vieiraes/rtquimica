-- Cadastro do titular do escritório (KYC, RTQ-75): quem contrata o RTQuímico, seja químico autônomo (CPF) ou
-- empresa (CNPJ). Decisão do Bruno em 12/12/2026: todos os campos são opcionais por enquanto (há usuários de
-- validação usando a plataforma) e não há foto de documento.
--
-- Tabela própria, e não colunas em tenants: todo membro do escritório lê tenants, e CPF e endereço do titular
-- só devem ser vistos pelo próprio titular (tenant_admin) e pela Plataforma (superadmin).

create table public.tenant_kyc (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  person_kind text check (person_kind in ('pf', 'pj')),
  -- CPF (11 dígitos) ou CNPJ (14 caracteres; desde 07/2026 pode ser alfanumérico), sem máscara
  document text check (document ~ '^([0-9]{11}|[0-9A-Z]{12}[0-9]{2})$'),
  legal_name text check (char_length(legal_name) <= 200),
  trade_name text check (char_length(trade_name) <= 200),
  municipal_registration text check (char_length(municipal_registration) <= 40),
  legal_rep_name text check (char_length(legal_rep_name) <= 200),
  legal_rep_cpf text check (legal_rep_cpf ~ '^[0-9]{11}$'),
  postal_code text check (postal_code ~ '^[0-9]{8}$'),
  street text check (char_length(street) <= 200),
  number text check (char_length(number) <= 20),
  complement text check (char_length(complement) <= 100),
  district text check (char_length(district) <= 100),
  city text check (char_length(city) <= 100),
  state text check (state ~ '^[A-Z]{2}$'),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

comment on table public.tenant_kyc is 'Cadastro do titular do escritório (KYC). Campos opcionais. Só o titular e a Plataforma leem.';
comment on column public.tenant_kyc.person_kind is 'pf: químico autônomo (CPF); pj: empresa (CNPJ).';
comment on column public.tenant_kyc.legal_name is 'Razão social (pj) ou nome completo do titular (pf).';
comment on column public.tenant_kyc.legal_rep_name is 'Responsável legal da empresa (só pj).';

alter table public.tenant_kyc enable row level security;

create policy "Titular lê o cadastro do próprio escritório" on public.tenant_kyc
  for select to authenticated
  using (tenant_id = (select public.current_user_tenant()) and (select public.current_user_role()) = 'tenant_admin');

create policy "Superadmin lê todos os cadastros" on public.tenant_kyc
  for select to authenticated
  using ((select public.current_user_role()) = 'superadmin');

create policy "Titular cria o cadastro do próprio escritório" on public.tenant_kyc
  for insert to authenticated
  with check (tenant_id = (select public.current_user_tenant()) and (select public.current_user_role()) = 'tenant_admin');

create policy "Titular altera o cadastro do próprio escritório" on public.tenant_kyc
  for update to authenticated
  using (tenant_id = (select public.current_user_tenant()) and (select public.current_user_role()) = 'tenant_admin')
  with check (tenant_id = (select public.current_user_tenant()) and (select public.current_user_role()) = 'tenant_admin');

-- Sem delete: limpar um campo é gravar nulo. A linha some com o escritório (cascade).
revoke all on public.tenant_kyc from anon, authenticated;
grant select, insert, update on public.tenant_kyc to authenticated;

-- Quem e quando: o banco carimba, o navegador não escolhe
create or replace function public.tenant_kyc_carimbar()
returns trigger language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  if auth.role() in ('anon', 'authenticated') then
    new.updated_by := auth.uid();
  end if;
  return new;
end;
$$;
revoke execute on function public.tenant_kyc_carimbar() from public, anon, authenticated;

create trigger tenant_kyc_carimbar before insert or update on public.tenant_kyc
  for each row execute function public.tenant_kyc_carimbar();
