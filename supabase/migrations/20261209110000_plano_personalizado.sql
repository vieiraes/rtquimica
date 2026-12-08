-- Plano "Personalizado" (custom): os limites ficam na ficha do cliente, combinados com ele pela gestão.
-- Separado da migration dos limites porque um valor novo de enum só pode ser usado depois do commit.
alter type public.plan_type add value if not exists 'custom';
