# BOARD_PLANO_PORTAL_DO_QUIMICO

Última atualização: 10/12/2026 22:00

- [x] ✅ Concluído PQ-1 - Diagnóstico do produto atual contra as regras do químico consultor (refs: docs/PLANO_PORTAL_DO_QUIMICO.md §3)
- [x] ✅ Concluído PQ-2 - Decisões do dono do produto (D1 a D5) e plano aprovado; implementação feita no código (refs: docs/PLANO_PORTAL_DO_QUIMICO.md §2)
- [x] ✅ Concluído PQ-3 - Fase 1: tabela `clients` e migração das RTs atuais (refs: supabase/migrations/20261210090000_clientes.sql)
- [x] ✅ Concluído PQ-4 - Fase 1: RT, diário e documentos ligados ao cliente; honorário mensal na RT. As colunas `company_*` da RT foram mantidas como cópia (gatilho `link_rt_client`) (refs: supabase/migrations/20261210090000_clientes.sql, src/components/modals.tsx, src/types.ts)
- [x] ✅ Concluído PQ-5 - Fase 1: tela Clientes e ficha do cliente (Resumo, RT, Projetos, Histórico, Documentos, IA do cliente) + seed local refeito (refs: src/components/clientes.tsx, src/components/documentos-cliente.tsx, supabase/seed.sql)
- [x] ✅ Concluído PQ-6 - Fase 2: `platform_settings` e limite do CRQ por empresas distintas, fora do plano (refs: supabase/migrations/20261210090100_regra_crq.sql, supabase/functions/_shared/planos.ts)
- [x] ✅ Concluído PQ-7 - Fase 2: gestão (painel Regra do CRQ em Planos), Ajuda, site e RN-001 da visão de produto com a regra do CRQ (refs: src/components/gestao-planos.tsx, src/lib/ajuda/, src/components/landing.tsx, docs/VISAO_DE_PRODUTO.md)
- [x] ✅ Concluído PQ-8 - Fase 3: `service_types`, `projects`, `project_stages`, `service_stage_templates` com RLS (refs: supabase/migrations/20261210090200_projetos.sql)
- [x] ✅ Concluído PQ-9 - Fase 3: telas Projetos, ficha do projeto e aba Projetos no cliente (src/components/projetos.tsx, src/components/clientes.tsx); aba Serviços na gestão com catálogo e etapas padrão (src/components/gestao-servicos.tsx, src/lib/servicos.ts, e2e/gestao-servicos.spec.ts)
- [x] ✅ Concluído PQ-10 - Fase 4: financeiro com cliente e projeto e resumo fixo × variável ("Recebido no ano") (refs: src/components/financeiro.tsx, supabase/migrations/20261210090200_projetos.sql)
- [ ] ⬜ Pendente PQ-11 - Fase 4: Dashboard com renda fixa × variável, projetos travados e etapas desta semana entregue (src/components/pages.tsx); FALTA gravar alertas de etapa vencida e projeto travado (a tabela `alerts` não mudou) e o rótulo continua "Dashboard"
- [x] ✅ Concluído PQ-12 - Fase 5: IA do cliente (`cliente_conversar`, conversa salva em `ai_messages`, aba IA da ficha) (refs: supabase/functions/ia/index.ts, supabase/functions/_shared/ia-cliente.ts, supabase/migrations/20261210090300_ia_cliente.sql, src/components/conversa-ia.tsx)
- [x] ✅ Concluído PQ-13 - Fase 6: IA da carteira (`carteira_conversar`, aberta pela lista de Projetos) e posicionamento "químico consultor" na landing, no login, no SEO, no manifest e na imagem de compartilhamento, com fotos novas de Projetos, Clientes e IA do cliente (o nome RTQuímico fica até a troca de marca) (refs: src/components/landing.tsx, src/lib/seo.ts, index.html)
- [ ] ⬜ Pendente PQ-14 - Respostas do químico consultor às perguntas da seção 9, itens 2 a 9 (refs: docs/PLANO_PORTAL_DO_QUIMICO.md §9)
- [x] ✅ Concluído PQ-15 - Métrica do limite do plano no lugar de RT: decidido que o plano limita só químicos no escritório e pedidos à IA por mês; clientes e projetos sem limite (refs: supabase/migrations/20261210090100_regra_crq.sql, supabase/functions/_shared/planos.ts)
- [ ] ⬜ Pendente PQ-16 - Conferência visual no celular das telas Clientes, Projetos e Dashboard (refs: src/components/clientes.tsx, src/components/projetos.tsx, src/components/pages.tsx)
- [x] ✅ Concluído PQ-17 - Card do plano Personalizado e dúvida "E se eu precisar de mais?" falam só de equipe e pedidos à IA; comentário do menu cita a regra do CRQ (refs: src/components/landing.tsx:208, src/components/layout.tsx:96)
