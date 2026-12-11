-- Logo ou foto do cliente (empresa ou pessoa). O navegador reduz a imagem (até 256 px, WebP) e envia para o bucket
-- público "fotos" (o mesmo da foto do perfil), na pasta clientes/<escritório>/<cliente>.webp; clients.logo_url guarda
-- o endereço público. Só quem é do escritório grava ou apaga na pasta dele.
alter table public.clients add column if not exists logo_url text;

create policy "fotos_logo_cliente_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'clientes' and (storage.foldername(name))[2] = public.current_user_tenant()::text);
create policy "fotos_logo_cliente_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'clientes' and (storage.foldername(name))[2] = public.current_user_tenant()::text);
create policy "fotos_logo_cliente_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'clientes' and (storage.foldername(name))[2] = public.current_user_tenant()::text);
create policy "fotos_logo_cliente_read" on storage.objects
  for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'clientes' and (storage.foldername(name))[2] = public.current_user_tenant()::text);
