-- RTQ-22: o diário técnico é prova (RN-008, docs/PAR_SENIOR_FLUXOS_FALTANTES.md item 8): depois de salvo, ninguém
-- altera nem apaga um registro, nem as evidências anexadas a ele. Antes a policy era "for all" e a trava estava só na tela.
-- O que continua: registrar e ler (o escritório); correção é um registro novo (adendo, RTQ-20).
-- Não trava: a exclusão do escritório pela LGPD (função plataforma com service role, que não passa pelo RLS nem pelos
-- GRANTs) e as cascatas das chaves (excluir cliente ou RT apaga, excluir serviço solta o vínculo), que o Postgres roda
-- como dono da tabela. Por isso a trava é por policy e GRANT, e não por gatilho (o gatilho barraria essas cascatas).

-- 1) Tabela: o escritório lê e registra; ninguém altera nem apaga pela API
drop policy if exists "Tenant isolation technical_actions" on public.technical_actions;
drop policy if exists "Diário: o escritório lê" on public.technical_actions;
drop policy if exists "Diário: o escritório registra" on public.technical_actions;
create policy "Diário: o escritório lê" on public.technical_actions
  for select using (tenant_id = public.current_user_tenant());
create policy "Diário: o escritório registra" on public.technical_actions
  for insert with check (tenant_id = public.current_user_tenant());

-- A policy do superadmin ("for all") continua para ler; sem o GRANT, nem ele altera ou apaga
revoke update, delete, truncate on public.technical_actions from anon, authenticated;

-- 2) Evidências: arquivo anexado a um registro do diário não muda nem some (o resto da pasta do escritório continua livre)
create or replace function public.anexo_do_diario(p_caminho text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.technical_actions a
    where a.tenant_id::text = split_part(p_caminho, '/', 1)
      and a.attachments @> jsonb_build_array(jsonb_build_object('path', p_caminho))
  )
$$;

revoke execute on function public.anexo_do_diario(text) from public, anon;
grant execute on function public.anexo_do_diario(text) to authenticated;

drop policy if exists "storage_user_folder_update" on storage.objects;
create policy "storage_user_folder_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = public.current_user_tenant()::text
         and not public.anexo_do_diario(name));

drop policy if exists "storage_user_folder_delete" on storage.objects;
create policy "storage_user_folder_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documentos' and (storage.foldername(name))[1] = public.current_user_tenant()::text
         and not public.anexo_do_diario(name));
