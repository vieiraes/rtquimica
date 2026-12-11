-- RTQ-16: a RT vira Vencida ('expired') quando a vigência passa (decisão do owner em 11/12/2026).
-- Vencida: sai do limite do CRQ e do recorrente por mês, e ganha o alerta "RT vencida" para o químico renovar a
-- vigência (Editar RT) ou encerrar a RT e comunicar o CRQ. Vigência nova numa vencida devolve Ativa ou Pendente (pela
-- comunicação do início) e passa de novo pela regra do CRQ. O dia é o de Brasília.

create or replace function public.hoje_em_brasilia()
returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- 1) O status da RT segue a comunicação do início (08/12) e a vigência (11/12). Encerrada não muda.
create or replace function public.sincronizar_status_rt()
returns trigger language plpgsql set search_path = ''
as $$
declare
  hoje date := public.hoje_em_brasilia();
begin
  -- Vencida com vigência nova (renovação): volta a valer
  if tg_op = 'UPDATE' and new.status = 'expired' and old.status = 'expired'
     and new.end_date is distinct from old.end_date and new.end_date >= hoje then
    new.status := 'pending';
  end if;
  if new.status in ('active', 'pending') then
    new.status := case
      when new.end_date < hoje then 'expired'
      when new.crq_start_communicated_at is null then 'pending'
      else 'active'
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists a_sincronizar_status_rt on public.technical_responsibilities;
create trigger a_sincronizar_status_rt
  before insert or update of status, crq_start_communicated_at, end_date on public.technical_responsibilities
  for each row execute procedure public.sincronizar_status_rt();

-- 2) Renovar a vigência de uma vencida faz a RT voltar a contar: a regra do CRQ confere também na troca da vigência
drop trigger if exists rt_crq_limit on public.technical_responsibilities;
create trigger rt_crq_limit
  before insert or update of status, user_id, client_id, end_date on public.technical_responsibilities
  for each row execute procedure public.enforce_crq_rt_limit();

-- 3) Alerta "RT vencida" ao vencer; renovar ou encerrar fecha o alerta
create or replace function public.alerta_da_rt_vencida()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.status = 'expired' and (tg_op = 'INSERT' or old.status <> 'expired') then
    insert into public.alerts (tenant_id, rt_id, type, title, message)
    values (
      new.tenant_id,
      new.id,
      'rt_vencida',
      'RT vencida: ' || new.company_name,
      'A vigência da ' || new.document_type || coalesce(' ' || new.document_number, '') || ' terminou em '
        || to_char(new.end_date, 'DD/MM/YYYY')
        || '. Renove a vigência em Editar RT ou encerre a RT e comunique o encerramento ao CRQ.'
    );
  elsif tg_op = 'UPDATE' and old.status = 'expired' and new.status <> 'expired' then
    update public.alerts set is_read = true where rt_id = new.id and type = 'rt_vencida' and not is_read;
  end if;
  return null;
end;
$$;

revoke execute on function public.alerta_da_rt_vencida() from public, anon, authenticated;

drop trigger if exists rt_alerta_vencida on public.technical_responsibilities;
create trigger rt_alerta_vencida
  after insert or update of status, end_date on public.technical_responsibilities
  for each row execute procedure public.alerta_da_rt_vencida();

-- 4) Rotina diária: vence as RTs cuja vigência passou (o gatilho acima cria os alertas). 00:05 em Brasília.
create or replace function public.vencer_rts()
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  n integer;
begin
  update public.technical_responsibilities
     set status = 'expired'
   where status in ('active', 'pending') and end_date < public.hoje_em_brasilia();
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.vencer_rts() from public, anon, authenticated;

select cron.unschedule('vencer-rts') where exists (select 1 from cron.job where jobname = 'vencer-rts');
select cron.schedule('vencer-rts', '5 3 * * *', 'select public.vencer_rts()');

-- 5) As RTs que já passaram da vigência vencem agora (com o alerta)
select public.vencer_rts();
