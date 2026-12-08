-- IA configurável pela gestão do produto (aba IA de "Clientes e contas"), no modelo do Chef Suite:
-- 1) o superadmin escolhe o modelo da DeepSeek (a lista vem ao vivo da API, pela função `plataforma`);
-- 2) cada funcionalidade tem o próprio raciocínio (thinking) e as próprias instruções (null = padrão do sistema).
-- O formato da resposta e a proteção contra instrução escondida no texto do químico continuam fixos no código.

-- 1) Modelo: só a gestão muda (as policies de ai_config já limitam ao superadmin)
alter table public.ai_config
  add constraint ai_config_model_preenchido check (length(trim(model)) between 1 and 80) not valid;
grant update (model) on public.ai_config to authenticated;

-- 2) Raciocínio e instruções por funcionalidade
create table public.ai_operation_settings (
  operation text primary key check (operation in ('diario_redigir', 'radar_explicar', 'pop_adaptar')),
  effort text not null default 'none' check (effort in ('none', 'low', 'high', 'max')),
  prompt text check (prompt is null or length(trim(prompt)) between 20 and 4000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

-- Começa como hoje: sem raciocínio e com as instruções padrão
insert into public.ai_operation_settings (operation) values ('diario_redigir'), ('radar_explicar'), ('pop_adaptar')
on conflict (operation) do nothing;

alter table public.ai_operation_settings enable row level security;
revoke all on public.ai_operation_settings from anon, authenticated;
grant select on public.ai_operation_settings to authenticated;
grant update (effort, prompt, updated_at, updated_by) on public.ai_operation_settings to authenticated;

create policy "Superadmin reads ai operations" on public.ai_operation_settings
  for select to authenticated using ((select public.current_user_role()) = 'superadmin');
create policy "Superadmin updates ai operations" on public.ai_operation_settings
  for update to authenticated
  using ((select public.current_user_role()) = 'superadmin')
  with check ((select public.current_user_role()) = 'superadmin');
