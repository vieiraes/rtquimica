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

-- Alertas (Mariana). Os de vigência (RT vence em N dias, RT vencida) saem das funções do banco, no fim do seed.
insert into public.alerts (tenant_id, rt_id, type, title, message, is_read)
values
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

-- ==============================================================================================================
-- MASSA COMPLETA DA MARIANA (login de teste): um pouco de cada coisa que a conta dela mostra.
-- Datas relativas a hoje e ids fixos (ou tirados de md5), para o bloco poder rodar de novo sem duplicar.
-- Os arquivos (documentos dos clientes, anexos do diário, comprovantes, foto e logo) vêm de `npm run seed:arquivos`.
-- ==============================================================================================================

-- Contatos e observações dos clientes que já existiam
update public.clients c set
  contact_name = coalesce(c.contact_name, v.nome), contact_phone = coalesce(c.contact_phone, v.celular),
  contact_email = coalesce(c.contact_email, v.email), notes = coalesce(c.notes, v.obs)
from (values
  ('c0000001-0000-0000-0000-000000000001'::uuid, null, null, 'renata.lima@biolab.example', 'Coleta de amostras de segunda a sexta, das 7h às 10h. Avisar a Renata um dia antes da visita.'),
  ('c0000001-0000-0000-0000-000000000002'::uuid, 'Cláudio Reis', '5511900000102', 'operacao@aquapura.example', null),
  ('c0000001-0000-0000-0000-000000000003'::uuid, 'Patrícia Gomes', '5511900000103', 'qualidade@quimnova.example', 'A portaria exige EPI completo e agendamento com 48 horas.'),
  ('c0000001-0000-0000-0000-000000000004'::uuid, 'Anderson Costa', null, null, null),
  ('c0000001-0000-0000-0000-000000000005'::uuid, null, null, 'edson.prado@rotasul.example', null),
  ('c0000001-0000-0000-0000-000000000007'::uuid, null, '5511900000107', 'livia@essenza.example', 'Produção pequena, envase manual.')
) as v(id, nome, celular, email, obs)
where c.id = v.id;

-- Clientes novos: farmácia com a RT vencida, galvânica com a RT encerrada, piscinas atendidas pela Carla e um lava-rápido em prospecção
insert into public.clients (id, tenant_id, document_kind, document, name, trade_name, cnae_description, city, state, contact_name, contact_phone, contact_email, segment, notes, prospect, need)
values
  ('c0000001-0000-0000-0000-000000000011', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '27315648000103', 'Farmácia Vida Manipulação Ltda', 'Farmácia Vida',
   'Farmácias de manipulação', 'Americana', 'SP', 'Sérgio Antunes', '5511900000111', 'sergio@farmaciavida.example', 'Farmácia de manipulação',
   'A TRT venceu e o dono ainda não respondeu sobre a renovação.', false, null),
  ('c0000001-0000-0000-0000-000000000012', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '38094512000137', 'Galvano Tec Tratamento de Superfícies Ltda', 'Galvano Tec',
   'Tratamento e revestimento de metais', 'Indaiatuba', 'SP', 'Rogério Batista', null, null, 'Indústria',
   'RT encerrada: a empresa contratou um químico próprio.', false, null),
  ('c0000001-0000-0000-0000-000000000013', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '46208371000164', 'Hidrotec Piscinas e Tratamento de Água Ltda', 'Hidrotec Piscinas',
   'Manutenção de piscinas', 'Vinhedo', 'SP', 'Fábio Nunes', '5511900000113', null, 'Piscina e condomínio', 'Cliente atendido pela Carla.', false, null),
  ('c0000001-0000-0000-0000-000000000014', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cnpj', '52147986000120', 'Lava Rápido Brilho Total Ltda', 'Lava Rápido Brilho Total',
   'Lavagem de veículos', 'Campinas', 'SP', 'Diego Martins', '5511900000114', null, 'Lava-rápido', null, true,
   'Quer regularizar o descarte da água de lavagem antes da fiscalização da prefeitura.')
on conflict (id) do nothing;

-- Observações nas RTs que já existiam
update public.technical_responsibilities set notes = 'Visita mensal na primeira semana do mês. Livro de registros fica na recepção.'
where id = 'd1111111-1111-1111-1111-111111111111' and notes is null;
update public.technical_responsibilities set notes = 'Contrato novo em negociação: a empresa quer incluir a análise trimestral do efluente.'
where id = 'd3333333-3333-3333-3333-333333333333' and notes is null;

-- Mais três RTs: uma vencida (a vigência acabou há 5 dias; o banco marca como vencida e cria o alerta), uma encerrada
-- e comunicada ao CRQ, e uma da Carla. Vencida e encerrada não contam no limite de 6 empresas do CRQ.
insert into public.technical_responsibilities (id, tenant_id, user_id, client_id, company_name, company_cnpj, document_type, document_number,
  start_date, end_date, status, crq_region, monthly_fee_cents, crq_start_communicated_at, crq_start_protocol, crq_end_communicated_at, crq_end_protocol, notes)
values
  ('d6666666-6666-6666-6666-666666666666', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000011',
   'Farmácia Vida', '27.315.648/0001-03', 'TRT', 'TRT-2025-1307', current_date - 370, current_date - 5, 'active', 'CRQ-IV', 95000,
   now() - interval '365 days', '2025/018834', null, null, 'Renovação conversada por telefone; falta o contrato novo.'),
  ('d7777777-7777-7777-7777-777777777777', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000012',
   'Galvano Tec', '38.094.512/0001-37', 'ART', 'ART-2024-0458', current_date - 700, current_date + 30, 'canceled', 'CRQ-IV', 130000,
   now() - interval '695 days', '2024/021177', now() - interval '33 days', '2026/011873', 'Encerrada a pedido da empresa, que contratou um químico próprio.'),
  ('d8888888-8888-8888-8888-888888888888', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'c0000001-0000-0000-0000-000000000013',
   'Hidrotec Piscinas', '46.208.371/0001-64', 'TRT', 'TRT-2026-0415', current_date - 120, current_date + 245, 'active', 'CRQ-IV', 80000,
   now() - interval '118 days', '2026/007702', null, null, null)
on conflict (id) do nothing;

-- Conformidade (checklist) de cada RT, do 100% ao 33%; a da Verde Ciclo tem um item que a Mariana acrescentou
insert into public.checklists (tenant_id, rt_id, status, items, progress, updated_at)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', v.rt, case when v.progresso = 100 then 'conforme' else 'pendente' end,
  (select jsonb_agg(jsonb_build_object('name', i.nome, 'done', i.feito) || case when i.proprio then '{"proprio": true}'::jsonb else '{}'::jsonb end order by i.ordem)
     from unnest(n.nomes, v.feitos, v.proprios) with ordinality as i(nome, feito, proprio, ordem)),
  v.progresso, now() - v.ha
from (values
  ('d1111111-1111-1111-1111-111111111111'::uuid, 100, interval '6 days', array[true, true, true, true, true, true], array[false, false, false, false, false, false]),
  ('d2222222-2222-2222-2222-222222222222'::uuid, 67, interval '20 days', array[true, false, true, true, false, true], array[false, false, false, false, false, false]),
  ('d3333333-3333-3333-3333-333333333333'::uuid, 33, interval '45 days', array[true, false, false, false, false, true], array[false, false, false, false, false, false]),
  ('d4444444-4444-4444-4444-444444444444'::uuid, 86, interval '9 days', array[true, true, true, true, false, true, true], array[false, false, false, false, false, false, true]),
  ('d6666666-6666-6666-6666-666666666666'::uuid, 50, interval '70 days', array[false, true, true, false, false, true], array[false, false, false, false, false, false]),
  ('d8888888-8888-8888-8888-888888888888'::uuid, 67, interval '12 days', array[true, true, true, false, false, true], array[false, false, false, false, false, false])
) as v(rt, progresso, ha, feitos, proprios)
cross join lateral (select (array['Documento de RT (TRT, ART ou CRT) vigente e assinado', 'Comunicação ao CRQ protocolada',
  'Documentos cadastrais da empresa (CNPJ, alvará e licenças)', 'FISPQs dos produtos disponíveis para a equipe', 'POPs disponíveis e revisados',
  'Livro de ocorrências ou diário técnico atualizado', 'Planilha de monitoramento do efluente em dia'])[1:cardinality(v.feitos)] as nomes) n
on conflict (rt_id) do nothing;

-- Tipo de serviço criado pelo escritório (fora do catálogo da plataforma)
insert into public.service_types (id, tenant_id, name, description, active, sort_order, recurring, is_rt)
values ('5e000001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Monitoramento de efluentes',
  'Coleta trimestral, análise em laboratório parceiro e laudo.', true, 100, true, false)
on conflict (id) do nothing;

-- Mais serviços: um da Carla, um concluído, um cancelado, um atrasado com etapa travada, uma proposta recusada,
-- um recorrente do tipo próprio do escritório e uma proposta para a farmácia da RT vencida
insert into public.services (id, tenant_id, client_id, service_type_id, user_id, title, status, price_cents, billing_note, start_date, due_date, recurring,
  scope, conditions, valid_until, notes, done_at, canceled_at, proposed_at, accepted_at, declined_at, decline_reason)
values
  ('f0000001-0000-0000-0000-000000000010', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000003',
    (select id from public.service_types where tenant_id is null and name = 'Elaboração de POP'), '44444444-4444-4444-4444-444444444444',
    'POPs da linha de produção: QuimNova', 'active', 320000, 'Metade no aceite, metade na entrega', current_date - 30, current_date + 25, false,
    E'POP de recebimento de matérias-primas\nPOP de envase\nPOP de limpeza dos reatores', null, null, null, null, null,
    now() - interval '35 days', now() - interval '32 days', null, null),
  ('f0000001-0000-0000-0000-000000000011', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000003',
    (select id from public.service_types where tenant_id is null and name = 'Elaboração e revisão de FDS'), '22222222-2222-2222-2222-222222222222',
    'Revisão das FDS: QuimNova', 'done', 280000, 'À vista na entrega', current_date - 75, current_date - 20, false,
    E'Revisão das 12 FDS da linha de solventes\nAtualização para a ABNT NBR 14725', null, null, null, now() - interval '20 days', null,
    now() - interval '80 days', now() - interval '76 days', null, null),
  ('f0000001-0000-0000-0000-000000000012', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000001',
    (select id from public.service_types where tenant_id is null and name = 'Treinamento'), '22222222-2222-2222-2222-222222222222',
    'Treinamento de biossegurança: BioLab', 'canceled', 150000, null, current_date - 30, current_date - 10, false,
    null, null, null, 'A BioLab passou o treinamento para o ano que vem.', null, now() - interval '15 days', null, null, null, null),
  ('f0000001-0000-0000-0000-000000000013', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000003',
    (select id from public.service_types where tenant_id is null and name = 'Produtos controlados'), '22222222-2222-2222-2222-222222222222',
    'Licença de produtos controlados (Polícia Federal): QuimNova', 'active', 450000, 'Em 3 parcelas', current_date - 60, current_date - 4, false,
    null, null, null, null, null, null, now() - interval '65 days', now() - interval '62 days', null, null),
  ('f0000001-0000-0000-0000-000000000014', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000014',
    (select id from public.service_types where tenant_id is null and name = 'Diagnóstico técnico'), '22222222-2222-2222-2222-222222222222',
    'Diagnóstico da água de lavagem: Brilho Total', 'declined', 90000, null, current_date + 5, current_date + 20, false,
    E'Visita ao lava-rápido\nColeta e análise da água de descarte\nRelatório com as adequações necessárias', null, current_date - 10, null, null, null,
    now() - interval '25 days', null, now() - interval '8 days', 'Achou caro; vai esperar a fiscalização da prefeitura.'),
  ('f0000001-0000-0000-0000-000000000015', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000002',
    '5e000001-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222',
    'Monitoramento trimestral do efluente: Aqua Pura', 'active', 85000, 'Por coleta', current_date - 200, null, true,
    null, null, null, null, null, null, null, null, null, null),
  ('f0000001-0000-0000-0000-000000000016', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'c0000001-0000-0000-0000-000000000011',
    (select id from public.service_types where tenant_id is null and name = 'Consultoria técnica'), '22222222-2222-2222-2222-222222222222',
    'Adequação da sala de manipulação: Farmácia Vida', 'proposal', 220000, 'Na entrega do relatório', current_date + 10, current_date + 40, false,
    E'Vistoria da sala de manipulação\nPlano de adequação à RDC 67/2007\nAcompanhamento das obras', 'Obras por conta da farmácia.', current_date + 10, null, null, null,
    now() - interval '2 days', null, null, null)
on conflict (id) do nothing;

insert into public.service_stages (tenant_id, service_id, position, name, status, due_date, blocked_reason)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', v.servico, v.posicao, v.nome, v.situacao, v.prazo, v.motivo
from (values
  ('f0000001-0000-0000-0000-000000000010'::uuid, 1, 'Levantar o processo de cada linha', 'done', null::date, null),
  ('f0000001-0000-0000-0000-000000000010'::uuid, 2, 'Redigir os POPs', 'doing', current_date + 5, null),
  ('f0000001-0000-0000-0000-000000000010'::uuid, 3, 'Treinar a equipe e colher as assinaturas', 'todo', null, null),
  ('f0000001-0000-0000-0000-000000000011'::uuid, 1, 'Receber as FDS dos fornecedores', 'done', null, null),
  ('f0000001-0000-0000-0000-000000000011'::uuid, 2, 'Revisar as 12 FDS', 'done', null, null),
  ('f0000001-0000-0000-0000-000000000011'::uuid, 3, 'Entregar as FDS revisadas', 'done', null, null),
  ('f0000001-0000-0000-0000-000000000013'::uuid, 1, 'Cadastrar a empresa no SIPROQUIM', 'done', null, null),
  ('f0000001-0000-0000-0000-000000000013'::uuid, 2, 'Vistoria da Polícia Federal', 'blocked', current_date - 4, 'Aguardando a Polícia Federal agendar a vistoria'),
  ('f0000001-0000-0000-0000-000000000013'::uuid, 3, 'Emitir a licença', 'todo', null, null)
) as v(servico, posicao, nome, situacao, prazo, motivo)
where not exists (select 1 from public.service_stages s where s.service_id = v.servico);

-- Modelo de etapas para AFE Anvisa (o da Licença sanitária já existe)
insert into public.service_stage_templates (tenant_id, service_type_id, stages)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', t.id,
  '["Reunir documentos da empresa", "Peticionar no sistema da Anvisa", "Responder exigências", "Publicação no Diário Oficial"]'::jsonb
from public.service_types t
where t.tenant_id is null and t.name = 'AFE Anvisa'
  and not exists (select 1 from public.service_stage_templates m where m.tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and m.service_type_id = t.id);

-- Diário técnico: cinco meses de visitas mensais das RTs ativas, mais coletas, análises, laudos e os registros
-- da RT vencida, da encerrada e da RT da Carla. O diário não se edita nem se apaga (RN-008): só cresce.
insert into public.technical_actions (id, tenant_id, rt_id, client_id, category, description, action_date)
select md5('seed-diario-' || r.rt || '-' || k)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', r.rt, r.cliente, 'visita', r.textos[k],
  ((current_date - (k * 30 + r.dia)) + time '09:30') at time zone 'America/Sao_Paulo'
from (values
  ('d1111111-1111-1111-1111-111111111111'::uuid, 'c0000001-0000-0000-0000-000000000001'::uuid, 2, array[
    'Visita mensal: livro de registros em dia; dois reagentes vencidos separados para descarte.',
    'Visita mensal: conferência da geladeira de amostras (2 a 8 °C) e do registro de temperatura.',
    'Visita mensal: revisão do plano de gerenciamento de resíduos com a Renata.',
    'Visita mensal: inspeção da capela de exaustão; manutenção pedida ao fornecedor.',
    'Visita mensal: equipe orientada sobre a rotulagem dos frascos de descarte.']),
  ('d2222222-2222-2222-2222-222222222222'::uuid, 'c0000001-0000-0000-0000-000000000002'::uuid, 5, array[
    'Visita mensal: dosagem de cloro conferida nos três pontos da rede.',
    'Visita mensal: tanque de hipoclorito com vazamento na válvula; troca pedida com urgência.',
    'Visita mensal: treinamento rápido do operador novo sobre o teste de turbidez.',
    'Visita mensal: conferência das FISPQs do almoxarifado.',
    'Visita mensal: livro de operação da estação assinado e sem pendências.']),
  ('d4444444-4444-4444-4444-444444444444'::uuid, 'c0000001-0000-0000-0000-000000000004'::uuid, 8, array[
    'Visita mensal: pH do efluente tratado em 7,2; dentro do limite da licença.',
    'Visita mensal: lodo do decantador acima do normal; descarte antecipado.',
    'Visita mensal: calibração do pHmetro de bancada conferida com padrão 4 e 7.',
    'Visita mensal: operador seguindo o POP da ETE; registro sem falhas.',
    'Visita mensal: revisão da planilha de monitoramento com o Anderson.'])
) as r(rt, cliente, dia, textos)
cross join generate_series(1, 5) as k
on conflict (id) do nothing;

insert into public.technical_actions (id, tenant_id, rt_id, client_id, service_id, category, description, action_date)
select md5('seed-diario-extra-' || v.ordem)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', v.rt, v.cliente, v.servico, v.categoria, v.texto,
  ((current_date - v.dias) + v.hora) at time zone 'America/Sao_Paulo'
from (values
  (1, 'd4444444-4444-4444-4444-444444444444'::uuid, 'c0000001-0000-0000-0000-000000000004'::uuid, null::uuid, 'coleta',
    'Coleta de amostra do efluente tratado na saída da ETE, frasco lacrado e enviado ao laboratório parceiro.', 14, time '08:00'),
  (2, 'd4444444-4444-4444-4444-444444444444'::uuid, 'c0000001-0000-0000-0000-000000000004'::uuid, null::uuid, 'analise',
    'Resultado do laboratório: DBO de 38 mg/L e óleos e graxas de 12 mg/L, abaixo dos limites da licença.', 10, time '15:00'),
  (3, 'd2222222-2222-2222-2222-222222222222'::uuid, 'c0000001-0000-0000-0000-000000000002'::uuid, null::uuid, 'laudo',
    'Laudo trimestral da qualidade da água entregue ao Cláudio, assinado e com cópia no arquivo da estação.', 22, time '11:00'),
  (4, 'd1111111-1111-1111-1111-111111111111'::uuid, 'c0000001-0000-0000-0000-000000000001'::uuid, null::uuid, 'orientacao',
    'Orientei a equipe sobre a segregação do lixo infectante e do químico; fiz um cartaz para a sala de descarte.', 17, time '10:30'),
  (5, 'd3333333-3333-3333-3333-333333333333'::uuid, 'c0000001-0000-0000-0000-000000000003'::uuid, null::uuid, 'visita',
    'Primeira visita depois da assinatura da CRT: levantamento dos produtos controlados e das licenças.', 40, time '09:00'),
  (6, 'd3333333-3333-3333-3333-333333333333'::uuid, 'c0000001-0000-0000-0000-000000000003'::uuid, 'f0000001-0000-0000-0000-000000000013'::uuid, 'outro',
    'Pedido de vistoria enviado à Polícia Federal pelo SIPROQUIM; prazo informado de até 30 dias.', 33, time '16:00'),
  (7, null::uuid, 'c0000001-0000-0000-0000-000000000003'::uuid, 'f0000001-0000-0000-0000-000000000011'::uuid, 'laudo',
    'Entrega das 12 FDS revisadas para a Patrícia, com o comparativo do que mudou em cada uma.', 20, time '14:00'),
  (8, 'd6666666-6666-6666-6666-666666666666'::uuid, 'c0000001-0000-0000-0000-000000000011'::uuid, null::uuid, 'visita',
    'Visita mensal: sala de manipulação limpa; balança analítica com a calibração vencida.', 40, time '10:00'),
  (9, 'd6666666-6666-6666-6666-666666666666'::uuid, 'c0000001-0000-0000-0000-000000000011'::uuid, null::uuid, 'orientacao',
    'Avisei o Sérgio por WhatsApp que a TRT vence em uma semana e mandei a proposta de renovação.', 12, time '18:00'),
  (10, 'd7777777-7777-7777-7777-777777777777'::uuid, 'c0000001-0000-0000-0000-000000000012'::uuid, null::uuid, 'visita',
    'Última visita: banhos de cromo e níquel com os registros em dia; passei o histórico ao químico novo da empresa.', 36, time '09:00'),
  (11, 'd7777777-7777-7777-7777-777777777777'::uuid, 'c0000001-0000-0000-0000-000000000012'::uuid, null::uuid, 'outro',
    'Encerramento da RT comunicado ao CRQ-IV. Protocolo 2026/011873.', 33, time '11:00'),
  (12, 'd8888888-8888-8888-8888-888888888888'::uuid, 'c0000001-0000-0000-0000-000000000013'::uuid, null::uuid, 'visita',
    'Visita da Carla: casa de química organizada; cloro e algicida longe dos ácidos.', 6, time '08:30'),
  (13, null::uuid, 'c0000001-0000-0000-0000-000000000010'::uuid, null::uuid, 'visita',
    'Visita à piscina do condomínio para montar a proposta: casa de máquinas sem ventilação e sem FISPQ do cloro.', 9, time '10:00')
) as v(ordem, rt, cliente, servico, categoria, texto, dias, hora)
on conflict (id) do nothing;

-- "Registrado em" (RTQ-23): o seed grava a atuação no dia em que aconteceu; o resultado do laboratório foi anotado
-- só na manhã seguinte, e a tela mostra as duas datas. Correção (RTQ-20): a DBO saiu errada e foi corrigida no dia
-- seguinte, sem mexer no registro original.
update public.technical_actions set created_at = action_date
where tenant_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and corrects_id is null and created_at > action_date + interval '1 hour';
update public.technical_actions set created_at = action_date + interval '17 hours'
where id = md5('seed-diario-extra-2')::uuid;

insert into public.technical_actions (id, tenant_id, client_id, category, description, corrects_id, action_date, created_at)
select md5('seed-diario-correcao-1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', o.client_id, o.category,
  'A DBO certa é 28 mg/L, não 38 mg/L: copiei a linha errada do laudo do laboratório. A conclusão não muda.',
  o.id, o.action_date + interval '18 hours', o.action_date + interval '18 hours'
from public.technical_actions o where o.id = md5('seed-diario-extra-2')::uuid
on conflict (id) do nothing;

-- Financeiro da Mariana: seis meses de honorários recebidos (um pago com atraso), a consultoria mensal, despesas do
-- dia a dia (contador, coworking, combustível, material, congresso) e lançamentos que ainda vão vencer.
insert into public.financial_entries (id, tenant_id, user_id, kind, rt_id, service_id, client_id, payer_type, payer_name, payer_document, description,
  amount_cents, withheld_tax_cents, due_date, paid_on)
select md5('seed-fin-' || h.rt || '-' || k)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita',
  h.rt, null, h.cliente, 'pj', h.pagador, h.cnpj, 'Honorários de RT', h.valor, h.retido,
  (date_trunc('month', current_date) - make_interval(months => k))::date + 9,
  (date_trunc('month', current_date) - make_interval(months => k))::date + 9 + case when h.rt = 'd2222222-2222-2222-2222-222222222222'::uuid and k = 2 then 12 else k % 3 end
from (values
  ('d1111111-1111-1111-1111-111111111111'::uuid, 'c0000001-0000-0000-0000-000000000001'::uuid, 'BioLab Análises', '12.345.678/0001-90', 180000, 2700, 2),
  ('d2222222-2222-2222-2222-222222222222'::uuid, 'c0000001-0000-0000-0000-000000000002'::uuid, 'Aqua Pura Ambiental', '28.491.730/0001-44', 150000, 0, 1),
  ('d4444444-4444-4444-4444-444444444444'::uuid, 'c0000001-0000-0000-0000-000000000004'::uuid, 'Verde Ciclo Efluentes', '09.441.875/0001-31', 220000, 0, 1),
  ('d6666666-6666-6666-6666-666666666666'::uuid, 'c0000001-0000-0000-0000-000000000011'::uuid, 'Farmácia Vida', '27.315.648/0001-03', 95000, 0, 1)
) as h(rt, cliente, pagador, cnpj, valor, retido, primeiro_mes)
cross join generate_series(1, 6) as k
where k >= h.primeiro_mes
on conflict (id) do nothing;

insert into public.financial_entries (id, tenant_id, user_id, kind, service_id, client_id, payer_type, payer_name, payer_document, description, amount_cents, due_date, paid_on)
select md5('seed-fin-consultoria-' || k)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita',
  'f0000001-0000-0000-0000-000000000006', 'c0000001-0000-0000-0000-000000000007', 'pj', 'Essenza Perfumaria Artesanal Ltda', '17.652.098/0001-73',
  'Consultoria mensal', 120000,
  (date_trunc('month', current_date) - make_interval(months => k))::date + 9,
  case when (date_trunc('month', current_date) - make_interval(months => k))::date + 9 <= current_date
       then (date_trunc('month', current_date) - make_interval(months => k))::date + 9 end
from generate_series(-1, 5) as k
on conflict (id) do nothing;

insert into public.financial_entries (id, tenant_id, user_id, kind, category, deductible, description, amount_cents, due_date, paid_on)
select md5('seed-fin-despesa-' || d.chave || '-' || k)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'despesa',
  d.categoria, d.dedutivel, d.descricao, d.valor + (k % 3) * d.variacao,
  (date_trunc('month', current_date) - make_interval(months => k))::date + d.dia - 1,
  case when (date_trunc('month', current_date) - make_interval(months => k))::date + d.dia - 1 <= current_date
       then (date_trunc('month', current_date) - make_interval(months => k))::date + d.dia - 1 end
from (values
  ('contador', 'contador', true, 'Honorários do contador (carnê-leão)', 25000, 0, 5),
  ('coworking', 'escritorio', true, 'Sala no coworking', 60000, 0, 8),
  ('combustivel', 'deslocamento', false, 'Combustível das visitas', 28000, 3500, 25)
) as d(chave, categoria, dedutivel, descricao, valor, variacao, dia)
cross join generate_series(-1, 5) as k
on conflict (id) do nothing;

insert into public.financial_entries (id, tenant_id, user_id, kind, service_id, client_id, category, deductible, payer_type, payer_name, payer_document,
  description, amount_cents, withheld_tax_cents, due_date, paid_on)
values
  (md5('seed-fin-avulso-1')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'despesa', null, null, 'material', true, null, null, null,
    'Kit de reagentes para teste de cloro e pH', 38900, 0, current_date - 47, current_date - 47),
  (md5('seed-fin-avulso-2')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'despesa', null, null, 'curso', true, null, null, null,
    'Inscrição no congresso de química ambiental', 89000, 0, current_date - 95, current_date - 95),
  (md5('seed-fin-avulso-3')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'despesa', null, null, 'outros', false, null, null, null,
    'Assinatura do RTQuímico', 9700, 0, current_date - 5, current_date - 5),
  (md5('seed-fin-avulso-4')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'f0000001-0000-0000-0000-000000000011', 'c0000001-0000-0000-0000-000000000003',
    null, false, 'pj', 'QuimNova Indústria Química S.A.', '43.981.275/0001-08', 'Revisão das FDS', 280000, 4200, current_date - 20, current_date - 18),
  (md5('seed-fin-avulso-5')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'f0000001-0000-0000-0000-000000000013', 'c0000001-0000-0000-0000-000000000003',
    null, false, 'pj', 'QuimNova Indústria Química S.A.', '43.981.275/0001-08', 'Produtos controlados: parcela 1 de 3', 150000, 0, current_date - 55, current_date - 55),
  (md5('seed-fin-avulso-6')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'f0000001-0000-0000-0000-000000000013', 'c0000001-0000-0000-0000-000000000003',
    null, false, 'pj', 'QuimNova Indústria Química S.A.', '43.981.275/0001-08', 'Produtos controlados: parcela 2 de 3', 150000, 0, current_date - 25, null),
  (md5('seed-fin-avulso-7')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'f0000001-0000-0000-0000-000000000013', 'c0000001-0000-0000-0000-000000000003',
    null, false, 'pj', 'QuimNova Indústria Química S.A.', '43.981.275/0001-08', 'Produtos controlados: parcela 3 de 3', 150000, 0, current_date + 5, null),
  (md5('seed-fin-avulso-8')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', 'f0000001-0000-0000-0000-000000000003', 'c0000001-0000-0000-0000-000000000006',
    null, false, 'pj', 'Expresso Litoral Logística Ltda', '50.873.214/0001-19', 'Entrada da licença sanitária (50%)', 175000, 0, current_date - 5, null),
  (md5('seed-fin-avulso-9')::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'receita', null, 'c0000001-0000-0000-0000-000000000008',
    null, false, 'pf', 'José Pereira', '123.456.789-09', 'Visita extra ao poço (reclamação de gosto na água)', 45000, 0, current_date - 70, current_date - 70)
on conflict (id) do nothing;

-- Financeiro da Carla (cada químico vê só o seu): a RT da Hidrotec
insert into public.financial_entries (id, tenant_id, user_id, kind, rt_id, client_id, payer_type, payer_name, payer_document, description, amount_cents, due_date, paid_on)
select md5('seed-fin-carla-' || k)::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'receita',
  'd8888888-8888-8888-8888-888888888888', 'c0000001-0000-0000-0000-000000000013', 'pj', 'Hidrotec Piscinas', '46.208.371/0001-64',
  'Nota fiscal de serviços de RT', 80000, (date_trunc('month', current_date) - make_interval(months => k))::date + 14,
  case when k > 0 then (date_trunc('month', current_date) - make_interval(months => k))::date + 14 end
from generate_series(0, 3) as k
on conflict (id) do nothing;

-- Agenda: visitas que já aconteceram (feitas), uma cancelada, um compromisso hoje, um plantão que passa da meia-noite,
-- um congresso de três dias e uma visita da Carla
insert into public.appointments (id, tenant_id, user_id, client_id, service_id, title, kind, notes, location, starts_at, ends_at, all_day, reminders, status)
values
  ('ab000001-0000-0000-0000-000000000005', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000001', null,
    'Visita técnica mensal à BioLab', 'visit', null, 'BioLab Análises, Campinas',
    ((current_date - 32) + time '09:00') at time zone 'America/Sao_Paulo', ((current_date - 32) + time '11:00') at time zone 'America/Sao_Paulo', false, '{1440,60}', 'done'),
  ('ab000001-0000-0000-0000-000000000006', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000004', null,
    'Coleta do efluente da Verde Ciclo', 'visit', 'Levar frascos de 1 L e caixa térmica.', 'Verde Ciclo, Sumaré',
    ((current_date - 14) + time '07:30') at time zone 'America/Sao_Paulo', ((current_date - 14) + time '09:00') at time zone 'America/Sao_Paulo', false, '{1440}', 'done'),
  ('ab000001-0000-0000-0000-000000000007', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000002', null,
    'Visita técnica mensal à Aqua Pura', 'visit', null, 'Aqua Pura, Jundiaí',
    ((current_date - 5) + time '14:00') at time zone 'America/Sao_Paulo', ((current_date - 5) + time '16:00') at time zone 'America/Sao_Paulo', false, '{60}', 'done'),
  ('ab000001-0000-0000-0000-000000000008', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000003', 'f0000001-0000-0000-0000-000000000013',
    'Vistoria da Polícia Federal na QuimNova', 'other', 'Remarcada pela PF; aguardando nova data.', 'QuimNova, Paulínia',
    ((current_date - 2) + time '10:00') at time zone 'America/Sao_Paulo', ((current_date - 2) + time '12:00') at time zone 'America/Sao_Paulo', false, '{1440}', 'canceled'),
  ('ab000001-0000-0000-0000-000000000009', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000011', 'f0000001-0000-0000-0000-000000000016',
    'Ligar para o Sérgio sobre a renovação da TRT', 'meeting', 'A TRT da Farmácia Vida venceu: renovar ou encerrar e comunicar o CRQ.', 'Telefone',
    (current_date + time '16:00') at time zone 'America/Sao_Paulo', (current_date + time '16:30') at time zone 'America/Sao_Paulo', false, '{15}', 'scheduled'),
  ('ab000001-0000-0000-0000-000000000010', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000003', null,
    'Plantão na parada de manutenção da QuimNova', 'visit', 'Acompanhar a limpeza dos reatores e a troca dos solventes.', 'QuimNova, Paulínia',
    ((current_date + 12) + time '22:00') at time zone 'America/Sao_Paulo', ((current_date + 13) + time '06:00') at time zone 'America/Sao_Paulo', false, '{1440,120}', 'scheduled'),
  ('ab000001-0000-0000-0000-000000000011', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', null, null,
    'Congresso de química ambiental', 'training', null, 'São Paulo',
    (current_date + 20)::timestamp at time zone 'America/Sao_Paulo', (current_date + 22)::timestamp at time zone 'America/Sao_Paulo', true, '{10080}', 'scheduled'),
  ('ab000001-0000-0000-0000-000000000012', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'c0000001-0000-0000-0000-000000000013', null,
    'Visita mensal à Hidrotec', 'visit', null, 'Hidrotec Piscinas, Vinhedo',
    ((current_date + 2) + time '08:00') at time zone 'America/Sao_Paulo', ((current_date + 2) + time '10:00') at time zone 'America/Sao_Paulo', false, '{1440}', 'scheduled')
on conflict (id) do nothing;

-- POP próprio do escritório: a Mariana adaptou o modelo da ETE para a Verde Ciclo
insert into public.sop_templates (id, tenant_id, title, segment, content, summary, sources)
select '50900001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Operação da ETE: Verde Ciclo', m.segment,
  m.content || E'\n\nAjustes da Verde Ciclo: medir o pH na saída a cada 2 horas e anotar na planilha da sala de controle.', m.summary, m.sources
from public.sop_templates m
where m.tenant_id is null and m.slug = 'operacao-ete'
on conflict (id) do nothing;

-- Radar: as dez publicações mais antigas já lidas (as demais aparecem como novas)
insert into public.regulatory_reads (user_id, item_id, read_at)
select '22222222-2222-2222-2222-222222222222', i.id, now() - interval '3 days'
from (select id from public.regulatory_items order by published_at limit 10) i
on conflict do nothing;

-- Avisos de prazo no celular: 7 dias antes, 1 dia antes e no dia
insert into public.push_preferences (user_id, tenant_id, deadline_offsets)
values ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '{10080,1440,0}')
on conflict (user_id) do nothing;

-- Conversa com o assistente: uma geral e uma na ficha da BioLab
insert into public.ai_messages (id, tenant_id, user_id, client_id, role, content, created_at)
values
  ('a1000001-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', null, 'user',
    'O que vence nos próximos 30 dias?', now() - interval '2 days'),
  ('a1000001-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', null, 'assistant',
    E'Nos próximos 30 dias vencem duas RTs:\n\n- QuimNova Indústria (CRT-2025-2210): vence em 18 dias.\n- Aqua Pura Ambiental (ART-2025-0941): vence em 25 dias.\n\nA TRT da Farmácia Vida já venceu: renove em Editar RT ou encerre a RT e comunique o CRQ.',
    now() - interval '2 days' + interval '20 seconds'),
  ('a1000001-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000001', 'user',
    'Resuma as últimas visitas à BioLab.', now() - interval '1 day'),
  ('a1000001-0000-0000-0000-000000000004', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'c0000001-0000-0000-0000-000000000001', 'assistant',
    E'Nas últimas visitas à BioLab:\n\n- o livro de registros estava em dia;\n- dois reagentes vencidos foram separados para descarte;\n- a equipe foi orientada sobre a segregação do lixo infectante e do químico.\n\nA conformidade da RT está em 100%.',
    now() - interval '1 day' + interval '15 seconds')
on conflict (id) do nothing;

-- Assinatura: compra e renovação vindas da Kiwify (aparecem na Gestão, na ficha do escritório)
insert into public.billing_events (event_id, event_type, buyer_email, tenant_id, status, payload, created_at)
values
  ('seed-mariana:order_approved', 'order_approved', 'mariana@rtquimico.local', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aplicado',
    '{"webhook_event_type": "order_approved", "order_id": "seed-mariana"}', now() - interval '35 days'),
  ('seed-mariana:subscription_renewed', 'subscription_renewed', 'mariana@rtquimico.local', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aplicado',
    '{"webhook_event_type": "subscription_renewed", "order_id": "seed-mariana"}', now() - interval '5 days')
on conflict (event_id) do nothing;

-- Alertas de vigência pelas mesmas funções do cron diário: RT vencida e RT vence em N dias
select public.vencer_rts();
select public.alertas_de_vigencia();

-- Modelos de POP: vêm da migration 20261025100000_biblioteca_pops.sql

-- Reserva da Google Agenda (migration 20261211140000): no local, o banco chama as functions pelo kong da rede do Docker.
-- No remoto este segredo é criado à mão com o endereço do projeto (docs/GOOGLE_AGENDA.md).
select vault.create_secret('http://kong:8000', 'project_url', 'Endereço do projeto para o pg_net chamar as functions (local).')
where not exists (select 1 from vault.secrets where name = 'project_url');
