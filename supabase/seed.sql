-- Tenants Fixos
insert into public.tenants (id, name, plan)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Assessoria Mariana Tavares', 'pro'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'João Química Ltda', 'basic'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'RTQuímico (gestão do produto)', 'enterprise')
on conflict (id) do nothing;

-- Assinatura (Kiwify): escritório da Mariana pago por 30 dias; o do João em teste grátis (7 dias, padrão da tabela)
update public.tenants set subscription_status = 'active', paid_until = now() + interval '30 days' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Um login por papel (senha 123456): superadmin@ = gestão do produto; mariana@ = titular do escritório A (tenant_admin);
-- carla@ = química da equipe da Mariana (tenant_member). Empresa contratante (tenant_external_client) está sem login: o produto atende só químicos.
-- joao@ = titular de outro escritório (B), para testar o isolamento entre tenants.
-- Usuários. Papel e tenant vão em raw_app_meta_data: o trigger handle_new_user só confia nele. As colunas de token vão como texto vazio: nulas, o GoTrue não consegue logar.
insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud, instance_id,
  confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
values
  ('11111111-1111-1111-1111-111111111111', 'superadmin@rtquimico.local', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"], "role": "superadmin", "tenant_id": "cccccccc-cccc-cccc-cccc-cccccccccccc"}', '{"nome": "Gestão RTQuímico"}', now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', '', '', '', '', ''),
  ('22222222-2222-2222-2222-222222222222', 'mariana@rtquimico.local', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"], "role": "tenant_admin", "tenant_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}', '{"nome": "Mariana Tavares", "numero_crq": "04289123", "crq_estado": "SP"}', now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', '', '', '', '', ''),
  ('33333333-3333-3333-3333-333333333333', 'joao@rtquimico.local', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"], "role": "tenant_admin", "tenant_id": "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"}', '{"nome": "João Química"}', now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', '', '', '', '', ''),
  ('44444444-4444-4444-4444-444444444444', 'carla@rtquimico.local', crypt('123456', gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"], "role": "tenant_member", "tenant_id": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"}', '{"nome": "Carla Souza", "numero_crq": "04311876", "crq_estado": "SP"}', now(), now(), 'authenticated', 'authenticated', '00000000-0000-0000-0000-000000000000', '', '', '', '', '', '', '', '')
on conflict (id) do nothing;

-- Identidades para o login funcionar
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values
  (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', format('{"sub":"%s","email":"%s"}', '11111111-1111-1111-1111-111111111111', 'superadmin@rtquimico.local')::jsonb, 'email', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', '22222222-2222-2222-2222-222222222222', format('{"sub":"%s","email":"%s"}', '22222222-2222-2222-2222-222222222222', 'mariana@rtquimico.local')::jsonb, 'email', now(), now(), now()),
  (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', '33333333-3333-3333-3333-333333333333', format('{"sub":"%s","email":"%s"}', '33333333-3333-3333-3333-333333333333', 'joao@rtquimico.local')::jsonb, 'email', now(), now(), now()),
  (gen_random_uuid(), '44444444-4444-4444-4444-444444444444', '44444444-4444-4444-4444-444444444444', format('{"sub":"%s","email":"%s"}', '44444444-4444-4444-4444-444444444444', 'carla@rtquimico.local')::jsonb, 'email', now(), now(), now())
on conflict (id) do nothing;

-- Aguardar os triggers rodarem
do $$ begin perform pg_sleep(0.5); end $$;

-- Clientes da Mariana (Tenant A): as 4 empresas das RTs (o gatilho link_rt_client liga cada RT pelo CNPJ) e
-- 4 clientes só com serviços não recorrentes (licença, AFE, parecer, água de poço)
insert into public.clients (id, tenant_id, document_kind, document, name, trade_name, cnae_description, city, state, contact_name, contact_phone)
values
  ('c0000001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '12345678000190', 'BioLab Análises Clínicas Ltda', 'BioLab Análises', 'Laboratórios clínicos', 'Campinas', 'SP', 'Renata Lima', '5511900000101'),
  ('c0000001-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '28491730000144', 'Aqua Pura Ambiental Ltda', 'Aqua Pura Ambiental', 'Tratamento de água', 'Jundiaí', 'SP', null, null),
  ('c0000001-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '43981275000108', 'QuimNova Indústria Química S.A.', 'QuimNova Indústria', 'Fabricação de produtos químicos', 'Paulínia', 'SP', null, null),
  ('c0000001-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '09441875000131', 'Verde Ciclo Tratamento de Efluentes Ltda', 'Verde Ciclo Efluentes', 'Tratamento de efluentes', 'Sumaré', 'SP', null, null),
  ('c0000001-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '31204587000162', 'Rota Sul Transportes Ltda', 'Transportadora Rota Sul', 'Transporte rodoviário de carga', 'Campinas', 'SP', 'Edson Prado', '5511900000105'),
  ('c0000001-0000-0000-0000-000000000006', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '50873214000119', 'Expresso Litoral Logística Ltda', 'Expresso Litoral', 'Transporte rodoviário de carga', 'Santos', 'SP', null, null),
  ('c0000001-0000-0000-0000-000000000007', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '17652098000173', 'Essenza Perfumaria Artesanal Ltda', 'Essenza Perfumes', 'Fabricação de cosméticos e perfumaria', 'São Paulo', 'SP', 'Lívia Moraes', null),
  ('c0000001-0000-0000-0000-000000000008', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cpf', '12345678909', 'José Pereira', 'Sítio Boa Água', null, 'Atibaia', 'SP', 'José Pereira', null)
on conflict (id) do nothing;

-- RTs para Mariana (Tenant A). Vigências relativas a hoje, para o seed não envelhecer (a CRT da QuimNova vence em 18 dias, como diz o alerta).
insert into public.technical_responsibilities (id, tenant_id, user_id, company_name, company_cnpj, document_type, document_number, start_date, end_date, status, crq_region)
values
  ('d1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'BioLab Análises', '12.345.678/0001-90', 'TRT', 'TRT-2026-0182', current_date - 288, current_date + 77, 'active', 'CRQ-IV'),
  ('d2222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'Aqua Pura Ambiental', '28.491.730/0001-44', 'ART', 'ART-2025-0941', current_date - 340, current_date + 25, 'active', 'CRQ-IV'),
  ('d3333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'QuimNova Indústria', '43.981.275/0001-08', 'CRT', 'CRT-2025-2210', current_date - 347, current_date + 18, 'pending', 'CRQ-IV'),
  ('d4444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'Verde Ciclo Efluentes', '09.441.875/0001-31', 'TRT', 'TRT-2025-0672', current_date - 245, current_date + 120, 'active', 'CRQ-IV')
on conflict (id) do nothing;

-- Comunicação ao CRQ: BioLab e Verde Ciclo já comunicadas (com protocolo); Aqua Pura e QuimNova ainda pendentes
update public.technical_responsibilities set crq_start_communicated_at = now() - interval '280 days', crq_start_protocol = '2026/004512'
where id in ('d1111111-1111-1111-1111-111111111111', 'd4444444-4444-4444-4444-444444444444');
update public.alerts set is_read = true
where type = 'comunicacao_pendente' and rt_id in ('d1111111-1111-1111-1111-111111111111', 'd4444444-4444-4444-4444-444444444444');

-- Honorário mensal das RTs (vai para o serviço de cada RT)
update public.technical_responsibilities set monthly_fee_cents = case id
  when 'd1111111-1111-1111-1111-111111111111' then 180000
  when 'd2222222-2222-2222-2222-222222222222' then 150000
  when 'd3333333-3333-3333-3333-333333333333' then 210000
  when 'd4444444-4444-4444-4444-444444444444' then 220000 end
where id in ('d1111111-1111-1111-1111-111111111111', 'd2222222-2222-2222-2222-222222222222', 'd3333333-3333-3333-3333-333333333333', 'd4444444-4444-4444-4444-444444444444');

-- Serviços da Mariana (além das RTs, que ganham o serviço delas por gatilho): licença sanitária e AFE de duas transportadoras, parecer técnico
-- da perfumaria (60%) e água de poço. As etapas são exemplo de seed, montadas pela "química", não regra da plataforma.
insert into public.services (id, tenant_id, client_id, service_type_id, user_id, title, price_cents, billing_note, start_date, due_date, recurring)
values
  ('f0000001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000005',
    (select id from public.service_types where tenant_id is null and name = 'Licença sanitária'), '22222222-2222-2222-2222-222222222222',
    'Licença sanitária: Transportadora Rota Sul', 350000, '50% na entrada, 50% na entrega', current_date - 40, current_date + 20, false),
  ('f0000001-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000005',
    (select id from public.service_types where tenant_id is null and name = 'AFE Anvisa'), '22222222-2222-2222-2222-222222222222',
    'AFE Anvisa: Transportadora Rota Sul', 480000, null, current_date - 40, current_date + 60, false),
  ('f0000001-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000006',
    (select id from public.service_types where tenant_id is null and name = 'Licença sanitária'), '22222222-2222-2222-2222-222222222222',
    'Licença sanitária: Expresso Litoral', 350000, null, current_date - 15, current_date + 45, false),
  ('f0000001-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000007',
    (select id from public.service_types where tenant_id is null and name = 'Parecer técnico'), '22222222-2222-2222-2222-222222222222',
    'Parecer técnico: linha de perfumes Essenza', 600000, 'Valor fechado', current_date - 25, current_date + 10, false),
  ('f0000001-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000008',
    (select id from public.service_types where tenant_id is null and name = 'Água de poço'), '22222222-2222-2222-2222-222222222222',
    'Laudo de potabilidade do poço', 240000, null, current_date - 10, current_date - 3, false),
  -- Serviço recorrente sem RT: consultoria da perfumaria, valor por mês, sem etapas
  ('f0000001-0000-0000-0000-000000000006', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000007',
    (select id from public.service_types where tenant_id is null and name = 'Consultoria mensal'), '22222222-2222-2222-2222-222222222222',
    'Consultoria mensal: Essenza', 120000, 'Todo dia 10', current_date - 90, null, true)
on conflict (id) do nothing;

-- Segmento de cada cliente e duas empresas em prospecção (ainda não contrataram), com as propostas em aberto.
-- A proposta de RT não conta no limite do CRQ: só vira RT quando o cliente aceita.
update public.clients c set segment = v.segmento
  from (values
    ('c0000001-0000-0000-0000-000000000001'::uuid, 'Laboratório'),
    ('c0000001-0000-0000-0000-000000000002'::uuid, 'Tratamento de água'),
    ('c0000001-0000-0000-0000-000000000003'::uuid, 'Indústria'),
    ('c0000001-0000-0000-0000-000000000004'::uuid, 'Tratamento de água'),
    ('c0000001-0000-0000-0000-000000000005'::uuid, 'Transportadora'),
    ('c0000001-0000-0000-0000-000000000006'::uuid, 'Transportadora'),
    ('c0000001-0000-0000-0000-000000000007'::uuid, 'Cosméticos')
  ) as v(id, segmento)
 where c.id = v.id;

insert into public.clients (id, tenant_id, document_kind, document, name, trade_name, cnae_description, city, state, contact_name, contact_phone, segment, prospect, need)
values
  ('c0000001-0000-0000-0000-000000000009', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '61472358000101', 'Limpa Bem Indústria de Saneantes Ltda', 'Limpa Bem Saneantes',
   'Fabricação de sabões e detergentes sintéticos', 'Hortolândia', 'SP', 'Paulo Mendes', '5511900000109', 'Saneantes e produtos de limpeza', true,
   'Vai começar a fabricar desinfetante e precisa de AFE na Anvisa, rótulos no padrão GHS e um responsável técnico.'),
  ('c0000001-0000-0000-0000-000000000010', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '45819027000149', 'Condomínio Residencial Parque das Águas', 'Condomínio Parque das Águas',
   'Condomínios prediais', 'Valinhos', 'SP', 'Marta Ribeiro', null, 'Piscina e condomínio', true,
   'A vigilância sanitária pediu responsável técnico para a piscina coletiva.')
on conflict (id) do nothing;

insert into public.services (id, tenant_id, client_id, service_type_id, user_id, title, status, price_cents, billing_note, start_date, due_date, recurring, scope, conditions, valid_until)
values
  ('f0000001-0000-0000-0000-000000000007', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000009',
    (select id from public.service_types where tenant_id is null and name = 'AFE Anvisa'), '22222222-2222-2222-2222-222222222222',
    'AFE Anvisa: Limpa Bem Saneantes', 'proposal', 520000, '50% no aceite, 50% no protocolo', current_date + 7, current_date + 90, false,
    E'Levantamento dos documentos da empresa\nPetição de AFE no sistema da Anvisa\nAcompanhamento até a publicação no Diário Oficial',
    'Taxas da Anvisa por conta do cliente. Visitas na fábrica incluídas.', current_date + 5),
  ('f0000001-0000-0000-0000-000000000008', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000009',
    (select id from public.service_types where tenant_id is null and name = 'GHS e rotulagem'), '22222222-2222-2222-2222-222222222222',
    'Rotulagem GHS: Limpa Bem Saneantes', 'proposal', 180000, null, current_date + 7, current_date + 30, false,
    E'Classificação de perigos dos 4 produtos\nTexto dos rótulos conforme o GHS', null, current_date + 15),
  ('f0000001-0000-0000-0000-000000000009', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000010',
    (select id from public.service_types where is_rt), '22222222-2222-2222-2222-222222222222',
    'Responsabilidade técnica: Condomínio Parque das Águas', 'proposal', 90000, 'Todo dia 5, por boleto', current_date + 3, null, true,
    E'Responsabilidade técnica pela piscina coletiva\nVisita mensal com análise da água\nOrientação ao zelador sobre o tratamento',
    'Reagentes das análises por conta do condomínio.', current_date + 20)
on conflict (id) do nothing;

insert into public.service_stages (tenant_id, service_id, position, name, status, due_date, blocked_reason)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000001', 1, 'Levantar documentos da empresa', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000001', 2, 'Elaborar manual de boas práticas', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000001', 3, 'Protocolar pedido na vigilância sanitária', 'blocked', current_date - 2, 'Aguardando o cliente enviar o alvará de funcionamento atualizado'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000001', 4, 'Acompanhar a inspeção', 'todo', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000002', 1, 'Reunir documentos da empresa', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000002', 2, 'Peticionar no sistema da Anvisa', 'todo', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000002', 3, 'Responder exigências', 'todo', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000002', 4, 'Publicação no Diário Oficial', 'todo', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000003', 1, 'Levantar documentos da empresa', 'doing', current_date + 5, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000003', 2, 'Elaborar manual de boas práticas', 'todo', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000003', 3, 'Protocolar pedido na vigilância sanitária', 'todo', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000004', 1, 'Receber fórmulas e fichas das matérias-primas', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000004', 2, 'Analisar composição e incompatibilidades', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000004', 3, 'Visita à linha de produção', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000004', 4, 'Redigir o parecer', 'doing', current_date + 4, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000004', 5, 'Entregar e assinar', 'todo', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000005', 1, 'Coletar amostra', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000005', 2, 'Receber resultado do laboratório', 'done', null, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'f0000001-0000-0000-0000-000000000005', 3, 'Emitir laudo', 'done', null, null);

-- O laudo do poço foi entregue: projeto concluído (todas as etapas feitas)
update public.services set status = 'done' where id = 'f0000001-0000-0000-0000-000000000005';

-- Modelo de etapas que a Mariana salvou para Licença sanitária
insert into public.service_stage_templates (tenant_id, service_type_id, stages)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', (select id from public.service_types where tenant_id is null and name = 'Licença sanitária'),
  '["Levantar documentos da empresa", "Elaborar manual de boas práticas", "Protocolar pedido na vigilância sanitária", "Acompanhar a inspeção"]'::jsonb);

-- RTs para João (Tenant B)
insert into public.technical_responsibilities (id, tenant_id, user_id, company_name, company_cnpj, document_type, document_number, start_date, end_date, status, crq_region)
values
  ('d5555555-5555-5555-5555-555555555555', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 'João Petroquímica', '99.999.999/0001-99', 'TRT', 'TRT-2026-9999', current_date - 250, current_date + 115, 'active', 'CRQ-V')
on conflict (id) do nothing;

-- Alertas (Mariana)
insert into public.alerts (tenant_id, rt_id, type, title, message, is_read)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd3333333-3333-3333-3333-333333333333', 'vencimento_7', 'CRT vence em 18 dias', 'QuimNova Indústria precisa iniciar a renovação.', false),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null, 'comunicacao_pendente', 'Comunicação ao CRQ pendente', 'Confirme o protocolo da nova responsabilidade técnica.', false),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd2222222-2222-2222-2222-222222222222', 'info', 'Documento solicitado', 'Aqua Pura Ambiental solicitou acesso ao relatório mensal.', false),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd1111111-1111-1111-1111-111111111111', 'renovacao', 'Renovação concluída', 'A TRT da BioLab Análises foi atualizada com sucesso.', true);

-- Ações Técnicas (Mariana)
insert into public.technical_actions (tenant_id, rt_id, category, description, action_date)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd1111111-1111-1111-1111-111111111111', 'visita', 'Inspeção das rotinas de preparo de amostras e atualização do livro de registros.', now()),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd2222222-2222-2222-2222-222222222222', 'orientacao', 'Treinamento da equipe sobre armazenamento e identificação de reagentes.', now() - interval '3 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'd4444444-4444-4444-4444-444444444444', 'laudo', 'Emissão de parecer técnico sobre os resultados do monitoramento de efluentes.', now() - interval '7 days');

-- Financeiro (pessoal de cada químico): Mariana recebe no CPF (carnê-leão), Carla pela própria empresa
update public.profiles set tax_regime = 'pf' where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set tax_regime = 'pj' where id = '44444444-4444-4444-4444-444444444444';
-- Celular (WhatsApp) fictício: Mariana e Carla têm; João fica sem, para a tela mostrar os dois casos
update public.profiles set phone = '5511900000001' where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set phone = '5511900000004' where id = '44444444-4444-4444-4444-444444444444';
insert into public.financial_entries (tenant_id, user_id, kind, rt_id, payer_type, payer_name, payer_document, category, deductible, description, amount_cents, withheld_tax_cents, due_date, paid_on)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'd1111111-1111-1111-1111-111111111111', 'pj', 'BioLab Análises', '12.345.678/0001-90', null, false, 'Honorários de RT', 180000, 2700, current_date - 12, current_date - 12),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'd2222222-2222-2222-2222-222222222222', 'pj', 'Aqua Pura Ambiental', '28.491.730/0001-44', null, false, 'Honorários de RT', 150000, 0, current_date - 6, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', null, 'pf', 'Sítio Boa Água (José Pereira)', null, null, false, 'Laudo de potabilidade do poço', 240000, 0, current_date - 3, current_date - 3),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'd4444444-4444-4444-4444-444444444444', 'pj', 'Verde Ciclo Efluentes', '09.441.875/0001-31', null, false, 'Honorários de RT', 220000, 0, current_date + 9, null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'despesa', null, null, null, null, 'anuidade_crq', true, 'Anuidade CRQ-IV', 78000, 0, current_date - 20, current_date - 20),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'despesa', null, null, null, null, 'curso', true, 'Curso de atualização em efluentes', 45000, 0, current_date - 4, current_date - 4),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'despesa', null, null, null, null, 'deslocamento', false, 'Combustível das visitas', 32000, 0, current_date - 2, current_date - 2),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'receita', 'd3333333-3333-3333-3333-333333333333', 'pj', 'QuimNova Indústria', '43.981.275/0001-08', null, false, 'Nota fiscal de serviços de RT', 210000, 0, current_date - 8, current_date - 8);

-- Serviços não recorrentes: o laudo do poço sai do serviço; a entrada da licença da Rota Sul foi recebida, a do parecer ainda não
update public.financial_entries set service_id = 'f0000001-0000-0000-0000-000000000005'
where description = 'Laudo de potabilidade do poço' and user_id = '22222222-2222-2222-2222-222222222222';
insert into public.financial_entries (tenant_id, user_id, kind, service_id, payer_type, payer_name, payer_document, description, amount_cents, due_date, paid_on)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'f0000001-0000-0000-0000-000000000001', 'pj', 'Rota Sul Transportes Ltda', '31.204.587/0001-62', 'Entrada da licença sanitária (50%)', 175000, current_date - 38, current_date - 38),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'f0000001-0000-0000-0000-000000000004', 'pj', 'Essenza Perfumaria Artesanal Ltda', '17.652.098/0001-73', 'Parecer técnico: linha de perfumes', 600000, current_date + 10, null);

-- Histórico dos projetos (diário do cliente, sem RT)
insert into public.technical_actions (tenant_id, client_id, service_id, category, description, action_date)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000005', 'f0000001-0000-0000-0000-000000000001', 'orientacao', 'Pedi ao Edson o alvará de funcionamento atualizado; o protocolo na vigilância depende dele.', now() - interval '2 days'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000007', 'f0000001-0000-0000-0000-000000000004', 'visita', 'Visita à linha de produção: envase manual, álcool de cereais armazenado ao lado de fonte de calor. Recomendação vai no parecer.', now() - interval '5 days');

-- Compromissos da Mariana na Agenda (visita, reunião, treinamento e um dia inteiro), em horário de Brasília
insert into public.appointments (id, tenant_id, user_id, client_id, service_id, title, kind, notes, location, starts_at, ends_at, all_day, reminders)
values
  ('ab000001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000001', null,
    'Visita técnica mensal à BioLab', 'visit', 'Conferir o livro de registros e a validade dos reagentes.', 'BioLab Análises, Campinas',
    ((current_date + 1) + time '09:00') at time zone 'America/Sao_Paulo', ((current_date + 1) + time '11:00') at time zone 'America/Sao_Paulo', false, '{1440,60}'),
  ('ab000001-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000005', 'f0000001-0000-0000-0000-000000000001',
    'Reunião sobre o alvará com a Rota Sul', 'meeting', 'Sem o alvará atualizado o protocolo na vigilância não anda.', 'Online',
    ((current_date + 3) + time '14:00') at time zone 'America/Sao_Paulo', ((current_date + 3) + time '15:00') at time zone 'America/Sao_Paulo', false, '{60,15}'),
  ('ab000001-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000007', 'f0000001-0000-0000-0000-000000000006',
    'Treinamento de armazenamento de inflamáveis', 'training', 'Equipe do envase: álcool de cereais longe de fonte de calor.', 'Essenza Perfumes, São Paulo',
    ((current_date + 6) + time '08:30') at time zone 'America/Sao_Paulo', ((current_date + 6) + time '12:00') at time zone 'America/Sao_Paulo', false, '{1440,60}'),
  ('ab000001-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000006', 'f0000001-0000-0000-0000-000000000003',
    'Acompanhar a inspeção da vigilância sanitária', 'other', null, 'Expresso Litoral, Santos',
    (current_date + 8)::timestamp at time zone 'America/Sao_Paulo', (current_date + 8)::timestamp at time zone 'America/Sao_Paulo', true, '{1440}')
on conflict (id) do nothing;

-- Modelos de POP: vêm da migration 20261025100000_biblioteca_pops.sql

-- Reserva da Google Agenda (migration 20261211140000): no local, o banco chama as functions pelo kong da rede do Docker.
-- No remoto este segredo é criado à mão com o endereço do projeto (docs/GOOGLE_AGENDA.md).
select vault.create_secret('http://kong:8000', 'project_url', 'Endereço do projeto para o pg_net chamar as functions (local).')
where not exists (select 1 from vault.secrets where name = 'project_url');
