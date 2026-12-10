-- Portal do químico, fases 5 e 6: IA que conhece o cliente (no lugar do "um agente do ChatGPT por empresa").
-- A conversa fica salva por químico e por cliente (client_id nulo = conversa sobre a carteira inteira).
-- O contexto (cliente, RTs, projetos, etapas, histórico, documentos) é montado no servidor pela função `ia`;
-- o navegador manda só o cliente e a pergunta. Só a função (service role) grava.

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (length(content) between 1 and 20000),
  created_at timestamptz not null default now()
);
comment on table public.ai_messages is 'Conversa do químico com a IA sobre um cliente (client_id) ou sobre a carteira (client_id nulo). Pessoal: cada um vê só a sua.';
create index ai_messages_conversa_idx on public.ai_messages (user_id, client_id, created_at);

alter table public.ai_messages enable row level security;
create policy "Cada químico lê a própria conversa" on public.ai_messages for select to authenticated
  using (user_id = auth.uid());
create policy "Cada químico apaga a própria conversa" on public.ai_messages for delete to authenticated
  using (user_id = auth.uid());
revoke all on public.ai_messages from anon, authenticated;
grant select, delete on public.ai_messages to authenticated;

-- As duas operações novas entram na configuração da gestão (aba IA)
alter table public.ai_operation_settings drop constraint ai_operation_settings_operation_check;
alter table public.ai_operation_settings add constraint ai_operation_settings_operation_check
  check (operation in ('diario_redigir', 'radar_explicar', 'pop_adaptar', 'cliente_conversar', 'carteira_conversar'));
insert into public.ai_operation_settings (operation) values ('cliente_conversar'), ('carteira_conversar')
on conflict (operation) do nothing;
