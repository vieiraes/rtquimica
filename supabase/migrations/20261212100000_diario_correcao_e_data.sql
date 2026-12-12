-- RTQ-20 e RTQ-23: o diário continua imutável (RTQ-22); o que muda é como se corrige e como se data um registro.
-- RTQ-20 (adendo): errou, acrescenta uma correção. É um registro novo ligado ao original (corrects_id), com data
--   própria; o original não muda. A correção herda cliente, RT, serviço e categoria do original e sempre aponta para
--   ele (corrigir uma correção vira outra correção do mesmo original).
-- RTQ-23 (data da atuação): action_date é quando a atuação aconteceu (o químico escolhe, nunca no futuro);
--   created_at é quando foi registrada, gravado pelo servidor em todo pedido que vem da API (ninguém escolhe).
-- O seed e as funções da plataforma (sem papel da API) gravam as datas que mandarem.

alter table public.technical_actions
  add column if not exists corrects_id uuid references public.technical_actions(id) on delete cascade;
comment on column public.technical_actions.corrects_id is 'Registro do diário que esta correção (adendo) corrige; null no registro comum.';
create index if not exists technical_actions_corrects_idx on public.technical_actions (corrects_id) where corrects_id is not null;

-- Roda antes do fill_client_from_rt (ordem alfabética dos gatilhos): a correção já chega a ele com o vínculo do original
create or replace function public.diario_antes_de_registrar()
returns trigger language plpgsql set search_path = ''
as $$
declare
  pela_api boolean := coalesce(auth.role(), '') in ('anon', 'authenticated');
  original public.technical_actions%rowtype;
begin
  if pela_api then
    new.created_at := now();
  end if;

  if new.corrects_id is not null then
    -- Lido com o RLS de quem registra: original de outro escritório não aparece
    select * into original from public.technical_actions where id = new.corrects_id;
    if not found or original.tenant_id <> new.tenant_id then
      raise exception 'Registro original não encontrado.' using errcode = 'P0001';
    end if;
    new.corrects_id := coalesce(original.corrects_id, original.id);
    new.client_id := original.client_id;
    new.rt_id := original.rt_id;
    new.service_id := original.service_id;
    new.category := original.category;
    if pela_api then
      new.action_date := now();
    end if;
  end if;

  if new.action_date > now() + interval '5 minutes' then
    raise exception 'A data da atuação não pode ser no futuro.' using errcode = 'P0001';
  end if;
  return new;
end
$$;

revoke execute on function public.diario_antes_de_registrar() from public, anon, authenticated;

drop trigger if exists diario_antes_de_registrar on public.technical_actions;
create trigger diario_antes_de_registrar before insert on public.technical_actions
  for each row execute function public.diario_antes_de_registrar();
