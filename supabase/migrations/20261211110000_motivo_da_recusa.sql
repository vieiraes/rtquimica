-- Motivo da recusa (funil de prospecção, docs/UIUX.md §2.1): ao marcar a proposta como recusada, o químico pode
-- anotar em uma frase por que o cliente recusou (preço, prazo, foi com outro...). Campo opcional e curto.
-- O motivo só vale enquanto a proposta está recusada: ao reabrir ou aceitar, o gatilho limpa.
alter table public.services
  add column decline_reason text,
  add constraint services_decline_reason_tamanho check (decline_reason is null or length(decline_reason) <= 300);
comment on column public.services.decline_reason is 'Por que o cliente recusou a proposta (opcional, até 300 caracteres). Fica nulo fora do status declined.';

create or replace function public.limpa_motivo_da_recusa()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status <> 'declined' then
    new.decline_reason := null;
  else
    new.decline_reason := nullif(trim(new.decline_reason), '');
  end if;
  return new;
end;
$$;

create trigger services_limpa_motivo_da_recusa
  before insert or update on public.services
  for each row execute function public.limpa_motivo_da_recusa();
