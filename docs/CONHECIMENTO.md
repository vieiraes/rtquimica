# Conhecimento do Projeto: RTQuímico

Este documento consolida o entendimento sobre a arquitetura, as tecnologias, as funcionalidades e as regras de negócio do projeto **RTQuímico**. A aplicação foi refatorada para um modelo **SaaS Multi-tenant**.

## 1. Visão Geral
O **RTQuímico** é uma plataforma SaaS B2B/B2C voltada para a gestão de **Responsabilidades Técnicas (RTs)** de profissionais da Química. Seu principal objetivo é fornecer um painel centralizado para controle de prazos, conformidade das empresas, documentações e registros de ações técnicas. Desde 10/12/2026 é o portal do químico consultor: o químico cadastra o **cliente** e cria os **serviços** que vende a ele (recorrentes ou não); a RT é um desses serviços, com as regras extras do CRQ.

A plataforma opera em arquitetura **Multi-tenant**, o que significa que atende tanto profissionais autônomos (que são seus próprios Tenants) quanto Empresas de Assessoria (que podem ter vários membros trabalhando no mesmo Tenant), com isolamento rigoroso de dados.

## 2. Tecnologias Utilizadas
- **Frontend**:
  - React 19 (Tipado com TypeScript).
  - Vite como empacotador (bundler).
  - CSS Vanilla (`styles.css`), só tema claro.
  - Ícones da biblioteca `lucide-react`.
- **Backend / Infraestrutura**:
  - **Supabase** (Auth + Postgres com RLS + Storage). **Decisão (12/07/2026):** abandonar o modo **local** (Supabase CLI) como ~~fonte principal de desenvolvimento~~ e adotar o **Supabase remoto (Cloud)** como ambiente de referência — ver [BOARD_CODE_REVIEW.md](BOARD_CODE_REVIEW.md) RTQ-4. **Pendente:** o projeto remoto ainda não foi criado/linkado (sem `supabase link`/`db push` executados; `supabase/config.toml` só define o projeto local); até lá, a validação ponta a ponta segue bloqueada.
  - Controle de Acesso Baseado em Regras (RBAC) suportado nativamente pelo Postgres.
  - Banco de dados inteiramente modelado em **inglês**.
- **Versionamento**:
  - Projeto versionado em Git e publicado no GitHub (`git@github.com:vieiraes/rtquimica.git`, branch `main`).

## 3. Arquitetura Multi-tenant e RBAC
O sistema utiliza um design de banco de dados voltado para isolamento por `tenant_id`. Cada cliente ou empresa de assessoria possui um `tenant`, e os `profiles` dos usuários são atrelados a esse workspace.

### Papéis do Sistema (`app_role`):
- `superadmin`: Gestão do produto RTQuímico (não é químico). Na tela vê só os usuários e escritórios da plataforma (`/plataforma`), com contagem de RTs, sem abrir o conteúdo delas. O RLS ainda lhe dá leitura global (para suporte).
- `tenant_admin`: O contratante principal do software. Tem permissão para visualizar todas as informações do próprio workspace e gerenciar assinaturas ou convites de membros.
- `tenant_member`: O químico atuante. Pode registrar informações e ações no workspace, mas sem privilégios administrativos dentro do Tenant.
- `tenant_external_client`: A empresa que recebe a RT (cliente final). Terá acesso de apenas-leitura a um portal dedicado para ver relatórios.

### Estrutura de Código Central
Após a modularização (RTQ-7), o `App.tsx` deixou de ser um monólito (~1.154 → ~365 linhas) e passou a orquestrar componentes/utilitários extraídos:
- `src/main.tsx`: Ponto de inicialização.
- `src/App.tsx`: Centralizador da aplicação (rotas internas por estado, estados globais e as consultas Supabase JS adaptadas ao `tenant_id`, com painéis condicionais por papel definidos em `src/lib/papeis.ts` — ex.: `/plataforma` só para `superadmin`, `/equipe` só para `tenant_admin`).
- `src/types.ts`: Tipagens dos dados mapeados e payloads de formulário (ex.: `technical_responsibilities` mapeadas para as interfaces do Frontend).
- `src/lib/format.ts` e `src/lib/mappers.ts`: utilitários de formatação e mapeadores DB↔UI (`mapRt`, `mapAlert`, `mapAction`, categorias).
- `src/lib/supabase.ts`: cliente Supabase e flag `isSupabaseConfigured` (alterna entre mock e backend real).
- `src/components/primitives.tsx`: primitivos de UI (`Brand`, `Field`, `Modal`, `PanelHeader`, `Toggle`, `Empty`).
- `src/components/modals.tsx`: modais (`NewRtModal`, `NewActionModal`, `PopModal`).
- `src/components/layout.tsx`: `Sidebar`, `Header`, `PageHeading`.
- `src/components/landing.tsx`: `Landing` e `AuthPanel`.
- `src/components/pages.tsx`: páginas (`Dashboard` com "Recorrente por mês" e "Em andamento", serviços travados e etapas da semana, `Responsibilities`, `Alerts`, `TechnicalDiary`, `Compliance`, `Profile`).
- `src/components/clientes.tsx` (lista e ficha do cliente), `src/components/servicos.tsx` (lista única de serviços, ficha e modal do serviço; a RT é uma linha da lista e a ficha dela traz os painéis "Responsabilidade técnica" e "Comunicação ao CRQ" e o bloco de Conformidade), `src/components/conversa-ia.tsx` e `src/components/documentos-cliente.tsx`; regras puras em `src/lib/portal.ts` e acesso a dados em `src/lib/portal-dados.ts`.

> As métricas do `Dashboard` são derivadas de dados reais (RTQ-8), agora por serviços (decisão de 10/12/2026: a RT é só um tipo de serviço, sem destaque exclusivo): cartões Clientes ativos (sem a prospecção; mostra "N em prospecção"), Serviços ativos (recorrentes e não recorrentes), Recorrente por mês e Em andamento (proposta não entra nos totais); lista única "O que fazer agora" (travados, comunicação pendente ao CRQ, etapas e prazos da semana, contratos e vigências que terminam em 30 dias, propostas com a validade na semana); "Serviços por tipo", "Honorários" e "Diário técnico". Não há mais cartões de RT (Empresas com RT, Conformidade média, Vencem em 30 dias).

## 4. Modelagem de Dados e Regras (Supabase)
Toda a modelagem foi migrada para nomenclatura em **inglês**. O banco adota fortemente RLS e Triggers:

### Tabelas Principais (Esquema SaaS)
- `tenants`: Representa a empresa de consultoria ou químico assinante (Workspace).
- `tenant_kyc`: Cadastro do titular do escritório (KYC, RTQ-75): tipo (pf/pj), CPF ou CNPJ, razão social, inscrição municipal, responsável legal e endereço. Tudo opcional por enquanto. Só o `tenant_admin` do escritório lê e grava; o superadmin lê. Sem delete (some com o escritório, em cascata). Entra no "baixar meus dados".
- `profiles`: Extensão do `auth.users`, liga o usuário ao `tenant_id` e a uma `role`.
- `clients`: Quem o químico atende (empresa por CNPJ, pessoa por CPF, ou sem documento). Único por (`tenant_id`, `document`). RT, serviços, diário, documentos e financeiro penduram aqui.
- `technical_responsibilities` (Antiga `rts`): RT = complemento do serviço de RT (1:1 por `service_id`) de um cliente (`client_id` obrigatório), com `monthly_fee_cents` (honorário mensal, opcional; vira o valor por mês do serviço) e as regras extras do CRQ. O gatilho `sync_rt_service` cria e mantém o serviço (cliente, honorário, vigência, situação): os dados da RT só mudam por Editar RT / Encerrar RT. As colunas `company_*` continuam como cópia do cadastro do cliente (gatilho `link_rt_client`).
- `technical_actions`: Diário técnico, que também é o histórico do cliente e do serviço (`rt_id` opcional; `client_id` obrigatório; `service_id` opcional; `action_date` = data da atuação, `created_at` = registrado em; `corrects_id` = correção de outro registro). Imutável: corrige-se com um adendo.
- `alerts`: Notificações do sistema para o usuário.
- `checklists` e `documents`: Conformidade e arquivos enviados (`documents` com `client_id` obrigatório, `rt_id` e `service_id` opcionais).
- `service_types`, `service_stage_templates`, `services`, `service_stages` (antes `projects`/`project_stages`; a palavra "projeto" saiu do produto e do banco, regra de produto definida em 10/12/2026): o serviço que o químico vende a um cliente. Todo serviço é **recorrente** (`services.recurring`; valor por mês) ou **não recorrente** (valor do serviço inteiro). Catálogo `service_types` com `recurring` (padrão do tipo) e `is_rt`; tipos da plataforma (`tenant_id` nulo) "Responsabilidade técnica" (fixo, recorrente, não se exclui nem desativa) e "Consultoria mensal" (recorrente). Etapas opcionais em qualquer serviço; o químico monta e pode guardar como modelo.
- `financial_entries`: lançamentos do Financeiro, ligados a cliente e, opcionalmente, a RT ou a um serviço (`service_id`). O Financeiro classifica recebimentos em recorrentes (RT inclusa), não recorrentes e avulsos.
- `ai_messages`: conversa pessoal do químico com a IA por cliente (`client_id` nulo = carteira).
- `platform_settings`: regras gerais do produto, só o superadmin altera (hoje: `crq_max_active_rts`).
- `sop_templates`: Modelos de Procedimento Operacional Padrão. Modelos globais (da plataforma) têm `tenant_id` nulo.

### Regras de Negócio e Triggers (SQL)
- **Criação Automática de Workspace**: A trigger `handle_new_user` intercepta registros via Auth. Se não houver um `tenant_id` no meta-dado (ex: num convite), um novo registro na tabela `tenants` é automaticamente criado para o usuário.
- **Regra do CRQ (limite de empresas com RT)**: a trigger `rt_crq_limit` (`enforce_crq_rt_limit`, migration `20261210090100`) conta as **empresas (clientes) distintas** com RT `active`/`pending` de cada químico e bloqueia a empresa seguinte quando atinge `crq_max_active_rts` (valor configurável, ajustável só pelo superadmin em Gestão › Planos). Vale em todos os planos. O plano (`plan_limits`, `tenants` para o `custom`) limita só químicos no escritório e pedidos à IA por mês; clientes e serviços não têm limite. A antiga `enforce_active_rt_limit` e os campos `rts_per_chemist`/`limit_rts_per_chemist` foram removidos.
- **Serviços**: recorrente (Ativo até Encerrado, pode reativar; fim do contrato opcional, só mostrado, sem alerta) ou não recorrente (Em andamento até Concluído, que só vale com todas as etapas `done`, ou Cancelado), regras no gatilho `check_service`. Etapa `blocked` exige motivo (constraint `service_stages_travada_tem_motivo`). O % concluído e o "travado" são calculados das etapas (`src/lib/portal.ts`). O serviço de RT só é criado e alterado pelo gatilho `sync_rt_service` (`check_service` barra mudança direta de cliente, valor, datas e situação). Migration `20261210100000_servicos.sql`.
- **Menu e rotas**: menu do químico = Dashboard, Clientes, Serviços, Diário técnico, POPs, Financeiro. Serviços é uma lista única, com filtros de situação (Ativos, Propostas, Travados, Concluídos e encerrados, Cancelados, Todos), de tipo e de recorrência; a RT é uma linha dela (tipo Responsabilidade técnica, recorrente, chip "CRQ: comunicar início/encerramento/comunicado"). Não há aba RT, Quadro do CRQ (kanban removido), coluna de conformidade nem contador do limite ao lado de Serviços no menu. A comunicação ao CRQ e a Conformidade ficam na ficha do serviço da RT (`/servicos?id=`); a Conformidade some quando a RT está encerrada. O limite do CRQ aparece só no cadastro da RT e na ficha da RT. O cadastro da RT é por "Novo serviço" → "Responsabilidade técnica (RT)" → "Continuar no formulário da RT" (o campo Cliente aceita "Empresa nova (cadastrar pelo CNPJ)"). Rotas: `/servicos` (lista e ficha via `?id=`); `/projetos` abre Serviços e `/responsabilidades` e `/conformidade` abrem Serviços já filtrado pelo tipo Responsabilidade técnica. Na busca geral a RT aparece no grupo "Serviços". Ficha do cliente: Resumo, Serviços, Histórico, Documentos, IA do cliente.
- **Prospecção e proposta comercial** (migration `20261211090000_propostas_prospeccao.sql`, 11/12/2026): `clients.segment`, `clients.prospect` e `clients.need`; Clientes tem os filtros Clientes (exclui prospecção), Prospecção, Com RT e Desativados. A empresa em prospecção vira cliente pelo gatilho `client_from_active_service` (serviço dela fica ativo) ou por "Virar cliente (já contratou)". A proposta é o serviço com `status` `proposal` ou `declined` (`scope`, `conditions`, `valid_until`, `proposed_at`, `accepted_at`, `declined_at`); `check_service` impede contratado voltar a proposta e, no aceite, grava `accepted_at` e põe o início em hoje se a data prevista já passou. Etapas se montam na proposta, mas só se marcam depois do aceite. PDF em `src/lib/proposta.ts` e `src/lib/proposta-pdf.ts` (sem as Observações). Proposta de RT não conta no limite do CRQ; no aceite abre "RT da proposta aceita" e `sync_rt_service` reaproveita o serviço da proposta. Sugestões de segmento e de serviço só em `src/lib/segmentos.ts`. Testes: `e2e/propostas-prospeccao.spec.ts`, `src/lib/proposta.test.ts`.
- **IA do cliente**: operações `cliente_conversar` e `carteira_conversar` da Edge Function `ia`; o contexto é montado no servidor (`supabase/functions/_shared/ia-cliente.ts`), e inclui segmento, prospecção, necessidade e propostas.
- **Segurança (RLS)**: O Row Level Security baseia-se em funções utilitárias (`current_user_tenant()` e `current_user_role()`) para garantir que queries comuns no Frontend sempre devolvam apenas dados do Workspace pertencente ao usuário logado, exceto para o `superadmin` que sobrepõe a regra.

## 5. Ferramentas e Integração do Agente (MCP)
O projeto pode utilizar um servidor MCP do Supabase injetado em escopo de projeto, via `.vscode/mcp.json` na raiz, restringindo a ação e análise do Supabase especificamente a este repositório sem afetar ambientes globais.

> **Atenção — portas locais (drift):** o `supabase/config.toml` foi realocado das portas padrão (`543xx`) para a faixa **`553xx`** (api `55321`, db `55322`, studio `55323`). O `.vscode/mcp.json` ainda aponta para `http://127.0.0.1:54321/mcp` (porta antiga) e está **desalinhado** com o `config.toml`. Como a decisão é migrar a operação para o **Supabase remoto** (ver §2, projeto remoto ainda não criado/linkado), o MCP local tende a ficar obsoleto; **pendência para o owner**: alinhar o `mcp.json` (55321) ou remover a integração local em favor do remoto — e, antes disso, criar/linkar o projeto remoto (RTQ-4).
