-- Aceite de proposta: o início vira "hoje" no horário de Brasília. O banco roda em UTC, então current_date já era
-- o dia seguinte depois das 21h e o serviço aceito à noite começava amanhã. Só muda essa linha do check_service.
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
  proposta boolean := new.status in ('proposal', 'declined');
  era_proposta boolean := tg_op = 'UPDATE' and old.status in ('proposal', 'declined');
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
  -- Contratado não volta a ser proposta
  if tg_op = 'UPDATE' and proposta and not era_proposta then
    raise exception 'Este serviço já foi contratado: não volta a ser proposta.';
  end if;
  -- A proposta de RT é livre; contratada, a RT nasce pelo formulário da RT (que aproveita esta proposta)
  if de_rt and not public.rt_sincronizando() then
    if tg_op = 'INSERT' and not proposta then
      raise exception 'A responsabilidade técnica se cadastra pelo formulário da RT.';
    end if;
    if tg_op = 'UPDATE' and not (proposta and era_proposta)
       and (new.status, new.price_cents, new.start_date, new.due_date, new.client_id, new.service_type_id, new.recurring, new.user_id)
           is distinct from (old.status, old.price_cents, old.start_date, old.due_date, old.client_id, old.service_type_id, old.recurring, old.user_id) then
      if era_proposta then
        raise exception 'Para aceitar a proposta de RT, cadastre a RT pelo botão "Cliente aceitou".';
      end if;
      raise exception 'Esses dados vêm da RT: mude pela própria RT (Editar RT, Encerrar RT).';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  -- Datas da proposta
  if new.status = 'proposal' then
    if tg_op = 'INSERT' or old.status <> 'proposal' then new.proposed_at := coalesce(new.proposed_at, now()); end if;
    new.declined_at := null;
  elsif new.status = 'declined' then
    if tg_op = 'INSERT' or old.status <> 'declined' then new.declined_at := now(); end if;
  elsif era_proposta then
    -- Aceite: o serviço começa no aceite (ou na data combinada, se for depois)
    new.accepted_at := now();
    new.declined_at := null;
    -- (a RT aceita traz o início da própria RT)
    if not public.rt_sincronizando() then
      new.start_date := greatest(new.start_date, (now() at time zone 'America/Sao_Paulo')::date);
    end if;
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
