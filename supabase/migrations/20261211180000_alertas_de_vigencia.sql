-- RTQ-15: alertas de vigência da RT chegando ao fim (decisão do owner em 11/12/2026): 30 e 7 dias, só RT, na página
-- Alertas e no sino. O push já avisa com a antecedência de cada um (lembretes-agenda); aqui é o alerta do escritório.
-- Um job diário grava vencimento_30 (amarelo) quando faltam 30 dias ou menos e vencimento_7 (vermelho) quando faltam 7
-- ou menos, um de cada por RT e por vigência (alerts.due_date). Renovar, vencer ou encerrar fecha os que estão abertos.

alter table public.alerts add column if not exists due_date date;
comment on column public.alerts.due_date is 'Data a que o alerta se refere (vencimento_30/vencimento_7: o fim da vigência da RT).';

create index if not exists alerts_rt_tipo_data_idx on public.alerts (rt_id, type, due_date);

-- 1) Rotina diária: grava os alertas que faltam (00:10 de Brasília, depois do vencer-rts)
create or replace function public.alertas_de_vigencia()
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  hoje date := public.hoje_em_brasilia();
  n7 integer;
  n30 integer;
begin
  -- 7 dias: o de 30 da mesma vigência sai de vista (fica lido)
  with novas as (
    insert into public.alerts (tenant_id, rt_id, type, title, message, due_date)
    select r.tenant_id, r.id, 'vencimento_7',
      'RT vence ' || case when r.end_date = hoje then 'hoje' when r.end_date - hoje = 1 then 'amanhã' else 'em ' || (r.end_date - hoje) || ' dias' end
        || ': ' || r.company_name,
      'A vigência da ' || r.document_type || coalesce(' ' || r.document_number, '') || ' termina em ' || to_char(r.end_date, 'DD/MM/YYYY')
        || '. Renovou com a empresa? Atualize a vigência em Editar RT. Se o vínculo vai terminar, encerre a RT e comunique o CRQ.',
      r.end_date
    from public.technical_responsibilities r
    where r.status in ('active', 'pending') and r.end_date between hoje and hoje + 7
      and not exists (select 1 from public.alerts a where a.rt_id = r.id and a.type = 'vencimento_7' and a.due_date = r.end_date)
    returning rt_id, due_date
  ), lidas as (
    update public.alerts a set is_read = true
    from novas
    where a.rt_id = novas.rt_id and a.type = 'vencimento_30' and a.due_date = novas.due_date and not a.is_read
    returning 1
  )
  select count(*) into n7 from novas;

  insert into public.alerts (tenant_id, rt_id, type, title, message, due_date)
  select r.tenant_id, r.id, 'vencimento_30',
    'RT vence em ' || (r.end_date - hoje) || ' dias: ' || r.company_name,
    'A vigência da ' || r.document_type || coalesce(' ' || r.document_number, '') || ' termina em ' || to_char(r.end_date, 'DD/MM/YYYY')
      || '. Combine a renovação com a empresa e, quando renovar, atualize a vigência em Editar RT.',
    r.end_date
  from public.technical_responsibilities r
  where r.status in ('active', 'pending') and r.end_date between hoje + 8 and hoje + 30
    and not exists (select 1 from public.alerts a where a.rt_id = r.id and a.type in ('vencimento_30', 'vencimento_7') and a.due_date = r.end_date);
  get diagnostics n30 = row_count;

  return n7 + n30;
end;
$$;

revoke execute on function public.alertas_de_vigencia() from public, anon, authenticated;

select cron.unschedule('alertas-de-vigencia') where exists (select 1 from cron.job where jobname = 'alertas-de-vigencia');
select cron.schedule('alertas-de-vigencia', '10 3 * * *', 'select public.alertas_de_vigencia()');

-- 2) Vigência nova, RT vencida ou encerrada: os alertas de "vai vencer" abertos de outra vigência ficam lidos
create or replace function public.fechar_alertas_de_vigencia()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.end_date is distinct from old.end_date or new.status not in ('active', 'pending') then
    update public.alerts set is_read = true
     where rt_id = new.id and type in ('vencimento_30', 'vencimento_7') and not is_read
       and (due_date is distinct from new.end_date or new.status not in ('active', 'pending'));
  end if;
  return null;
end;
$$;

revoke execute on function public.fechar_alertas_de_vigencia() from public, anon, authenticated;

drop trigger if exists rt_fechar_alertas_de_vigencia on public.technical_responsibilities;
create trigger rt_fechar_alertas_de_vigencia
  after update of status, end_date on public.technical_responsibilities
  for each row execute procedure public.fechar_alertas_de_vigencia();

-- 3) As RTs que já estão a 30 dias ou menos do fim ganham os alertas agora
select public.alertas_de_vigencia();
