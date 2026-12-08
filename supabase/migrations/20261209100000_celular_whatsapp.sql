-- Celular (WhatsApp) de cada pessoa, para a gestão e o titular abrirem a conversa pelo link wa.me (sem API).
-- A coluna profiles.phone já existia (sem uso): passa a guardar só dígitos, com o 55 do Brasil na frente,
-- DDD e número (celular de 9 dígitos começando com 9, ou fixo de 8 dígitos). Mesma regra de
-- supabase/functions/_shared/celular.ts. O próprio químico já podia mudar o phone (grant de 20261024210000);
-- a gestão e o titular mudam pelas funções plataforma e equipe.
-- not valid: não barra dado antigo; vale para tudo que for gravado daqui em diante.
alter table public.profiles
  add constraint profiles_phone_formato check (phone is null or phone ~ '^55[1-9]{2}(9[0-9]{8}|[2-8][0-9]{7})$') not valid;

comment on column public.profiles.phone is 'Celular/WhatsApp: 55 + DDD + número, só dígitos (ex.: 5511987654321). Null = não informado.';
