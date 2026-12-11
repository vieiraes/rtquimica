-- Do contato ao serviço (aprovado pelo Bruno em 10/12/2026): o químico consultor prospecta empresas, faz a proposta
-- comercial (escopo, etapas, prazo, valor e condições) e, quando o cliente aceita, a proposta vira o serviço ativo.
-- O catálogo da plataforma ganha os serviços que essas consultorias vendem e o cliente ganha o segmento.

-- 1) Catálogo da plataforma: serviços comuns de consultoria química (sem etapas prontas: cada químico monta as dele)
update public.service_types set name = 'Elaboração e revisão de FDS',
       description = 'Ficha com Dados de Segurança (antiga FISPQ): elaboração, revisão e classificação de perigos.'
 where tenant_id is null and name = 'Elaboração de FDS';

insert into public.service_types (tenant_id, name, description, sort_order, recurring, is_rt) values
  (null, 'Regularização no CRQ', 'Registro da empresa no Conselho Regional de Química e documentos para a adequação.', 12, false, false),
  (null, 'Produtos controlados', 'Organização técnica e documental para quem lida com produtos controlados (Polícia Federal, Exército).', 25, false, false),
  (null, 'GHS e rotulagem', 'Adequação de rótulos e comunicação de perigos conforme o GHS.', 45, false, false),
  (null, 'Elaboração de POP', 'Procedimentos operacionais padrão para a rotina da empresa.', 47, false, false),
  (null, 'Treinamento', 'Treinamento da equipe do cliente (manuseio, armazenamento, emergência etc.).', 60, false, false),
  (null, 'Diagnóstico técnico', 'Levantamento da situação da empresa: documentos, riscos e exigências aplicáveis.', 65, false, false),
  (null, 'Transporte de produtos químicos', 'Documentação e adequação de transportadoras e operações logísticas com produtos químicos.', 70, false, false),
  (null, 'Consultoria técnica', 'Suporte técnico pontual conforme a necessidade da operação.', 80, false, false)
on conflict do nothing;

-- 2) Cliente: segmento e prospecção
alter table public.clients
  add column segment text,
  add column prospect boolean not null default false,
  add column need text,
  add constraint clients_segment_tamanho check (segment is null or length(trim(segment)) between 1 and 80),
  add constraint clients_need_tamanho check (need is null or length(need) <= 1000);
comment on column public.clients.segment is 'Segmento da empresa (transportadora, saneantes...). Texto livre; as sugestões ficam no código.';
comment on column public.clients.prospect is 'true = empresa em prospecção (ainda não contratou). Vira cliente sozinha quando um serviço dela fica ativo.';
comment on column public.clients.need is 'O problema ou a necessidade da empresa (licença pendente, exigência de um cliente, fiscalização...).';

-- 3) Serviço: a proposta comercial é o serviço antes do aceite
alter table public.services drop constraint services_status_check;
alter table public.services
  add constraint services_status_check check (status = any (array['proposal', 'declined', 'active', 'done', 'canceled'])),
  add column scope text,
  add column conditions text,
  add column valid_until date,
  add column proposed_at timestamptz,
  add column accepted_at timestamptz,
  add column declined_at timestamptz,
  add constraint services_scope_tamanho check (scope is null or length(scope) <= 4000),
  add constraint services_conditions_tamanho check (conditions is null or length(conditions) <= 2000);
comment on column public.services.status is
  'proposal = proposta enviada, aguardando o cliente; declined = proposta recusada; active = contratado; done = concluído/encerrado; canceled.';
comment on column public.services.scope is 'O que será entregue (escopo da proposta e do serviço).';
comment on column public.services.conditions is 'Condições de execução e de pagamento combinadas na proposta.';
comment on column public.services.valid_until is 'Validade da proposta.';
comment on column public.services.accepted_at is 'Quando o cliente aceitou a proposta (o serviço passou a ativo).';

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
      new.start_date := greatest(new.start_date, current_date);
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

-- 4) RT nascida de uma proposta: o formulário da RT manda o service_id da proposta, e o gatilho aproveita o serviço
create or replace function public.sync_rt_service()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  situacao text := case when new.status = 'canceled' then 'done' else 'active' end;
  proposta public.services%rowtype;
begin
  perform set_config('app.sync_rt', 'on', true);
  if tg_op = 'INSERT' then
    if new.service_id is not null then
      select * into proposta from public.services where id = new.service_id;
      if proposta.id is null or proposta.tenant_id <> new.tenant_id or proposta.status <> 'proposal'
         or not exists (select 1 from public.service_types where id = proposta.service_type_id and is_rt) then
        raise exception 'Proposta de RT não encontrada ou já respondida.';
      end if;
      update public.services set
        client_id = new.client_id,
        user_id = new.user_id,
        price_cents = new.monthly_fee_cents,
        start_date = new.start_date,
        due_date = new.end_date,
        status = situacao,
        recurring = true  -- o nome que o químico deu à proposta fica
      where id = new.service_id;
    else
      insert into public.services (tenant_id, client_id, service_type_id, user_id, title, status, price_cents, start_date, due_date, recurring)
      values (new.tenant_id, new.client_id, (select id from public.service_types where is_rt), new.user_id,
              public.titulo_servico_rt(new.document_type, new.document_number), situacao, new.monthly_fee_cents,
              new.start_date, new.end_date, true)
      returning id into new.service_id;
    end if;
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

-- 5) Empresa em prospecção vira cliente quando um serviço dela fica ativo (proposta aceita ou serviço criado direto)
create or replace function public.client_from_active_service()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active' then
    update public.clients set prospect = false, updated_at = now() where id = new.client_id and prospect;
  end if;
  return null;
end;
$$;
revoke execute on function public.client_from_active_service() from public, anon, authenticated;
create trigger client_from_active_service
  after insert or update of status, client_id on public.services
  for each row execute function public.client_from_active_service();
