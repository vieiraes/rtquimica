# Plano: RTQuímico como portal do químico consultor

> Tipo: plano de refatoração de produto
> Status: **implementado no código em 10/12/2026 (fases 1 a 5 e a IA da carteira da fase 6); pendências na seção 10**
> Data: 10/12/2026 (atualizado em 10/12/2026 com o que foi entregue)
> Board: `docs/BOARD_PLANO_PORTAL_DO_QUIMICO.md`
> Fonte das regras de domínio: validação com químico consultor do mercado. Não há dados de pessoas nem material de conversas neste repositório, que é público.

---

## 1. Por que mudar

O RTQuímico foi feito como **sistema de RT**. A validação com um químico consultor do mercado mostrou que a RT é só uma das frentes do consultor:

- **Renda fixa:** os contratos de RT. Honorário mensal, recorrente. O CRQ permite ser RT de **até 6 empresas**.
- **Renda variável:** projetos avulsos, como licença sanitária, AFE Anvisa, parecer técnico, elaboração de FDS, água de poço e piscina, entre outros. São mais curtos, muitas vezes pagam melhor, exigem mais documentação e são os mais difíceis de controlar. Andam por **etapas** e **travam** em alguma delas.

Hoje esse químico controla cada cliente com **um agente de IA genérico por empresa**: alimenta o agente com as informações e pergunta "em que etapa está?" e "quanto falta?". Essa é a dor a resolver e o diferencial do produto.

**Destino:** um portal onde o químico vê, num lugar só, os clientes, as RTs (fixo), os projetos com etapas (variável), o dinheiro de cada frente e uma IA que conhece cada cliente.

## 2. Decisões já tomadas (dono do produto, 10/12/2026)

| # | Decisão |
|---|---|
| D1 | **Duas regras de limite, separadas.** Regra do CRQ: até 6 empresas com RT em vigor por químico, em todos os planos, número ajustável pelo superadmin. Limite do plano: só químicos no escritório e pedidos à IA por mês (clientes e projetos não têm limite). |
| D2 | **Refatoração ampla é permitida.** Os dados de produção são de demonstração e teste. Mesmo assim, as migrations convertem o que existe (é barato) e não apagam contas. |
| D3 | **O químico monta as etapas** de cada projeto e pode salvar como modelo do serviço. A plataforma não inventa etapas de AFE, licença etc. Quando o químico consultor mandar as etapas típicas, elas viram o modelo padrão (a tabela já aceita modelo da plataforma; falta a tela, ver seção 10). |
| D4 | **Plano escrito antes do código**, em fases pequenas, cada uma com testes. |
| D5 | O nome **RTQuímico continua por ora**. O código novo não depende do termo "RT": o domínio é `clients`, `projects`, `service_types`. |

O que não muda: a stack (Supabase + Firebase Hosting), o modelo de escritório (`tenants`) com titular e equipe, RLS por escritório, Kiwify, Google Agenda, Radar regulatório, Biblioteca de POPs e Conformidade.

## 3. Como estava antes da refatoração (diagnóstico de 10/12/2026)

| Tema | Antes | Situação hoje |
|---|---|---|
| Limite de RT | Trigger contava **RTs em vigor por químico** (ativas + pendentes) com o número vindo do plano (`plan_limits.rts_per_chemist`, 6 no Profissional). A Ajuda dizia "não é regra do CRQ". | **Resolvido.** Regra do CRQ por empresas, fora do plano (migration `20261210090100_regra_crq.sql`). |
| Cliente | Não existia. A empresa era texto dentro da RT. | **Resolvido.** Tabela `clients` e tela Clientes. |
| Serviço avulso / projeto / etapa | Não existia. | **Resolvido.** `service_types`, `projects`, `project_stages`, telas Projetos. |
| Documentos e diário | `documents` e `technical_actions` exigiam `rt_id`. | **Resolvido.** `rt_id` opcional; `client_id` obrigatório; `project_id` opcional. |
| Financeiro | `financial_entries.rt_id` opcional, sem projeto. | **Resolvido.** `client_id` e `project_id`; fixa × variável. |
| IA | 3 operações pontuais, sem conversa e sem contexto do cliente. | **Resolvido.** `cliente_conversar` e `carteira_conversar`, com conversa salva. |
| Papéis | `tenant_external_client` só existe no enum, sem tela. | Continua assim (fica para depois). |

## 4. Modelo de dados (como ficou implementado)

Schema em inglês, como manda o CLAUDE.md. Status em `text` com `check`, para não depender de enum novo.

```
tenants (escritório) ─┬─ profiles (químicos: titular e equipe)
                      │
                      ├─ clients ──────────────┬─ technical_responsibilities (RT = vínculo fixo)
                      │  empresa ou pessoa      │    + client_id, + monthly_fee_cents
                      │  atendida               │    └─ checklists (Conformidade), como antes
                      │                         │
                      │                         ├─ projects (serviço avulso = variável)
                      │                         │    ├─ service_type_id → service_types
                      │                         │    └─ project_stages (etapas ordenadas)
                      │                         │
                      │                         ├─ technical_actions (Diário/Histórico): rt_id opcional, + client_id, + project_id
                      │                         ├─ documents: rt_id opcional, + client_id, + project_id
                      │                         ├─ financial_entries: + client_id, + project_id
                      │                         └─ ai_messages (IA do cliente; client_id nulo = IA da carteira)
                      │
                      └─ service_stage_templates (modelos de etapas salvos pelo escritório)

service_types (catálogo): tenant_id nulo = catálogo da plataforma (superadmin); com tenant_id = serviço próprio do escritório
platform_settings: regras gerais configuráveis pelo superadmin (hoje: crq_max_active_rts = 6)
```

### 4.1 Tabelas novas

**`clients`** (`20261210090000_clientes.sql`): quem o químico atende.
- `tenant_id`, `document_kind` (`cnpj` | `cpf` | `none`: água de poço e piscina podem ser de pessoa física, e há RT antiga sem documento), `document` (só letras e dígitos em maiúsculas, para aceitar o CNPJ alfanumérico), `name` (razão social ou nome), `trade_name`, `cnae`, `cnae_description`, `city`, `state`, `contact_name`, `contact_phone`, `contact_email`, `notes`, `active`, `created_at`, `updated_at`.
- Único por (`tenant_id`, `document`) quando há documento. A consulta de CNPJ que já existia preenche o cadastro.

**`service_types`** (`20261210090200_projetos.sql`): catálogo configurável.
- `tenant_id` (nulo = da plataforma), `name`, `description`, `active`, `sort_order`.
- Carga inicial da plataforma: Licença sanitária, AFE Anvisa, Parecer técnico, Elaboração de FDS, Água de poço, Piscina, Outro serviço.
- O escritório cria serviço próprio pela tela de novo projeto (`src/lib/portal-dados.ts`).
- A RT **não entra no catálogo** de projetos: ela tem regras próprias (TRT/ART/CRT, comunicação ao CRQ em 24 h, limite do CRQ) e continua como entidade própria, ligada ao cliente.

**`projects`**: um serviço avulso para um cliente.
- `tenant_id`, `client_id`, `service_type_id`, `user_id` (químico responsável), `title`, `status` (`active` | `done` | `canceled`), `price_cents`, `billing_note` (texto livre), `start_date`, `due_date`, `done_at`, `canceled_at`, `notes`.
- **Travado** e **% concluído** não são digitados: vêm das etapas (4.3).

**`project_stages`**: etapas do projeto.
- `project_id`, `tenant_id`, `position`, `name`, `status` (`todo` | `doing` | `blocked` | `done`), `due_date`, `blocked_reason` (obrigatório quando `blocked`, por `check`), `blocked_at`, `done_at`, `notes`.

**`service_stage_templates`**: modelo de etapas que o escritório salva.
- `tenant_id` (nulo = modelo padrão da plataforma), `service_type_id`, `stages` (jsonb: lista de nomes em ordem, de 1 a 40), um modelo por escritório e serviço.
- Ao criar um projeto, o químico escolhe o serviço. Se houver modelo (do escritório, ou o padrão da plataforma), as etapas vêm preenchidas e ele edita. Se não houver, cria as dele e pode marcar "guardar estas etapas como modelo deste serviço" (também no menu ⋮ da ficha do projeto).

**`platform_settings`** (`20261210090100_regra_crq.sql`): chave e valor, só o superadmin altera e todos leem. Primeira chave: `crq_max_active_rts = 6`.

**`ai_messages`** (`20261210090300_ia_cliente.sql`): histórico da conversa com a IA por químico e cliente (`client_id` nulo = conversa da carteira). Pessoal: cada químico lê e apaga só a sua; só a função `ia` (service role) grava.

> Divergência do plano original: não foi criada a tabela `ai_conversations`. A conversa é uma lista de mensagens por (`user_id`, `client_id`).

### 4.2 Tabelas que mudaram

| Tabela | Mudança implementada |
|---|---|
| `technical_responsibilities` | + `client_id` (obrigatório), + `monthly_fee_cents`. **As colunas `company_*` foram MANTIDAS** como cópia do cadastro: o gatilho `link_rt_client` copia nome e documento do cliente quando a RT vem com `client_id` e, quando a RT vem só com o CNPJ (formulário antigo), acha ou cria o cliente pelo documento. (O plano original previa remover as colunas.) |
| `technical_actions` | `rt_id` opcional, + `client_id` (obrigatório), + `project_id`. **Não ganhou `stage_id`** (previsto no plano). O Diário técnico vira o **histórico do cliente e do projeto**. |
| `documents` | `rt_id` opcional, + `client_id` (obrigatório), + `project_id`, e também `storage_path`, `uploaded_by`, `size_bytes` (arquivo guardado no cliente). |
| `financial_entries` | + `client_id`, + `project_id`. Receita ligada a RT = **fixa**; ligada a projeto = **variável**. Gatilho `fill_client_from_rt` completa o cliente pela RT ou pelo projeto e barra cliente de outro escritório. |
| `alerts` | **Não mudou.** O plano previa `client_id` e `project_id` para alertas de etapa vencida e projeto travado; isso hoje é calculado na tela (Dashboard), sem gravar alerta. |
| `plan_limits` / `tenants` | Saíram `rts_per_chemist` e `limit_rts_per_chemist`. Ficam pedidos à IA por mês e químicos no escritório. |
| `ai_operation_settings` | Aceita as operações `cliente_conversar` e `carteira_conversar` (aba IA da gestão). |

**Migração dos dados atuais:** para cada escritório, um `client` por documento distinto das RTs (RT sem documento aproveitável ganha um cliente sem documento). Cada RT, diário, documento e receita recebe o `client_id` correspondente; diário e documentos sem RT correspondente são removidos (eram só dado de teste). O seed local (`mariana@`, `carla@`, `joao@`) foi refeito com clientes, projetos e etapas de exemplo (`supabase/seed.sql`).

### 4.3 Regras

| ID | Regra | Situação |
|---|---|---|
| PQ-R1 | **Limite do CRQ:** um químico pode ter RT em vigor (ativa ou pendente) em no máximo `crq_max_active_rts` **empresas distintas**. Vale em todos os planos. A mensagem diz que é regra do CRQ e cita o número configurado. Baixar o número não apaga nada: só barra RT nova ou troca de responsável/cliente. | Implementado (gatilho `rt_crq_limit`) |
| PQ-R2 | **Limite do plano** é outra conta e nunca usa RT, clientes ou projetos: limita só químicos no escritório e pedidos à IA por mês. | Implementado (`meus_limites()`, `limites_do_escritorio()`) |
| PQ-R3 | **% do projeto** = etapas concluídas ÷ total, arredondado. Projeto sem etapas = 0%. Todas as etapas pesam igual (a confirmar). | Implementado (`src/lib/portal.ts`, `progresso`) |
| PQ-R4 | **Projeto travado** = tem etapa `blocked`. Travar uma etapa exige motivo. A tela mostra em que etapa parou, o motivo e desde quando. | Implementado (constraint `project_stages_travada_tem_motivo`) |
| PQ-R5 | Projeto só pode ser concluído com todas as etapas `done`. Cancelar é sempre possível e guarda a data. | Implementado (gatilho `check_project`) |
| PQ-R6 | **Renda fixa por mês** = soma de `monthly_fee_cents` das RTs **ativas**. **Renda variável** exibida no Dashboard = valor combinado (`price_cents`) dos projetos **em andamento**. O Financeiro mostra "Recebido no ano" separando fixa (lançamentos de RT), variável (lançamentos de projeto) e avulsa. | Implementado, com diferença: o plano previa "variável do mês" por lançamentos; o Dashboard mostra o valor combinado dos projetos em andamento |
| PQ-R7 | A IA só responde com base nos dados do escritório (cliente, RTs, projetos, etapas, histórico, documentos, financeiro do cliente) e não inventa regra, prazo nem exigência de órgão. O contexto é montado **no servidor**: o navegador manda só o `client_id` e a pergunta. | Implementado (`supabase/functions/_shared/ia-cliente.ts`, `prepararConversa` em `supabase/functions/ia/index.ts`) |
| PQ-R8 | Toda tabela nova tem RLS por escritório. A equipe vê os clientes do escritório e o superadmin não abre dados do químico. | Implementado nas migrations |

## 5. Telas (como ficaram)

Seguem as regras do projeto: ações de linha no menu ⋮, conferência no celular, referência de ferramentas de mercado antes de codar e nada de "cara de IA".

**Menu do químico:** Dashboard · Clientes · Projetos · RT · Diário técnico · Conformidade · Biblioteca de POPs · Financeiro · Radar · Ajuda (+ Equipe, Assinatura e Perfil). O rótulo continua **"Dashboard"** (o plano previa renomear para "Painel"; não foi feito).

1. **Dashboard** (`src/components/pages.tsx`): renda fixa por mês, renda variável em andamento, projetos travados (onde parou e por quê), etapas desta semana (prazos até 7 dias e os vencidos), "Empresas com RT x de N" (regra do CRQ) e comunicação ao CRQ pendente.
2. **Clientes** (`src/components/clientes.tsx`): lista com busca. Na ficha, as abas **Resumo**, **RT**, **Projetos**, **Histórico**, **Documentos** e **IA do cliente**.
3. **Projetos** (`src/components/projetos.tsx`): lista com filtro por situação (em andamento, travados, concluídos, cancelados, todos), filtro por serviço, busca por projeto, cliente ou serviço, e barra de % em cada linha. Ficha do projeto: etapas em lista ordenada (marcar, travar com motivo, renomear, mover para cima ou para baixo, adicionar), histórico do projeto, documentos do projeto e valor. Botão da **IA da carteira** na lista. (Não há filtro por responsável.)
4. **RT:** continua como antes; o cadastro ganhou o campo honorário mensal e liga ao cliente (a partir da ficha ou pelo CNPJ).
5. **Financeiro** (`src/components/financeiro.tsx`): o honorário é lançado para um cliente e, a escolher, a RT (fixa) ou um projeto (variável). Ganhou a linha "Recebido no ano" separando fixa × variável × avulsa.
6. **Busca geral do topo** (`src/components/busca-geral.tsx`): acha clientes e projetos.
7. **Gestão (superadmin):** Planos ganhou o painel **"Regra do CRQ"** (`src/components/gestao-planos.tsx`) e perdeu o limite de RT; a aba IA ganhou as duas operações novas. A aba **Serviços** (`src/components/gestao-servicos.tsx`) cuida do catálogo da plataforma e das etapas padrão de cada serviço, além de mostrar os serviços criados pelos escritórios. A regra do CRQ ficou em Planos, não em "Configurações".

## 6. IA

- **IA do cliente** (`cliente_conversar`): o servidor monta o contexto do cliente (dados, RTs, projetos com etapas e bloqueios, últimos registros do histórico, documentos, financeiro) e a conversa fica salva por químico e cliente (aba "IA do cliente"). Prompt e modelo configuráveis na aba IA da gestão, como as outras operações.
  - Exemplos: "O que falta no parecer?", "Em que etapa está a AFE?", "Resume o que fiz neste cliente em novembro."
- **IA da carteira** (`carteira_conversar`): a pergunta sem cliente usa um resumo dos projetos e RTs do químico. Aberta pela lista de Projetos.
- **Depois:** ler o conteúdo dos PDFs anexados (hoje a IA vê só o nome do arquivo).

## 7. Fases de entrega

Cada fase termina com testes unitários (Vitest) da regra, E2E (Playwright) **só da área mexida** e Ajuda e site atualizados juntos (a landing lê o produto ao vivo).

| Fase | Entrega | Situação |
|---|---|---|
| 1 | **Clientes:** tabela, migração das RTs atuais, tela Clientes com a ficha, RT ligada ao cliente com honorário mensal. Diário e documentos ligados ao cliente. | Entregue |
| 2 | **Regra do CRQ separada do plano:** `platform_settings`, gatilho por empresas distintas, sai o limite de RT dos planos, gestão e textos (Ajuda, site, RN-001 da visão de produto). | Entregue |
| 3 | **Catálogo e projetos:** `service_types`, `projects`, `project_stages`, modelos de etapas; telas Projetos e ficha do projeto; aba Projetos no cliente. | Entregue (com a aba Serviços na gestão) |
| 4 | **Dinheiro e painel:** financeiro com cliente e projeto, fixa × variável, Dashboard novo (projetos travados, etapas da semana). | Entregue, **exceto alertas gravados** (etapa vencida e projeto travado aparecem no Dashboard, mas não viram linha em `alerts`) |
| 5 | **IA do cliente** (aba IA na ficha). | Entregue |
| 6 | **IA da carteira** + posicionamento "portal do químico". | IA da carteira entregue; **posicionamento da landing e do SEO não** (o título e o texto principal continuam de RT; a Ajuda e os preços já falam de clientes e projetos) |
| depois | Convite somente leitura para o cliente, central de FDS (`PLANO_IMPLEMENTACAO_FISPQ.md`), IA lendo PDFs, nome definitivo. | Aberto |

**Testes que cobrem a entrega:** `src/lib/portal.test.ts`, `src/lib/ia-cliente.test.ts`, `src/lib/planos.test.ts` (Vitest); `e2e/clientes-projetos.spec.ts`, `e2e/limite-rts.spec.ts`, `e2e/planos-limites.spec.ts`, `e2e/regressao-financeiro.spec.ts` (Playwright). **Ajuda:** `src/lib/ajuda/clientes-projetos.ts`.

## 8. Riscos

- **O químico consultor está testando a versão atual em produção.** Publicar a refatoração muda a tela que ele está avaliando. Sugestão: avisar antes e publicar só quando o dono do produto declarar (como sempre).
- **Etapas e serviços sem validação:** mitigado pela D3. A plataforma não afirma nenhuma etapa regulatória.
- **Ajuda grande** (`src/lib/ajuda/`): cada fase muda telas descritas lá. O custo de texto é alto e precisa entrar no escopo de cada fase.
- **Contexto da IA:** cliente com muito histórico estoura o contexto. O servidor corta pelos registros mais recentes.
- **Textos de venda desalinhados:** o card do plano Personalizado na landing ainda promete "mais RTs em vigor por químico", o que contradiz a regra do CRQ igual para todos (ver seção 10).

## 9. Perguntas em aberto

**Para o dono do produto:**
1. ~~O que o plano de assinatura limita no lugar de RT?~~ **Decidido:** só químicos no escritório e pedidos à IA por mês. Clientes e projetos sem limite em qualquer plano.

**Para o químico consultor:**
2. Lista completa de serviços que um químico oferece.
3. Etapas típicas de cada serviço (viram os modelos padrão).
4. O limite de 6 empresas vale igual em todos os CRQs regionais? Uma empresa pode ter mais de um RT ao mesmo tempo? (Hoje o produto conta empresas distintas: duas RTs da mesma empresa contam uma vez.)
5. Há serviço recorrente além da RT (ex.: piscina ou água de poço com análise mensal)?
6. Como se cobra o projeto: valor fechado, por etapa, por hora? Há sinal na entrada?
7. Há prazos e renovações (licença sanitária, AFE) que a plataforma deve alertar? Com quanta antecedência?
8. O cliente precisa acompanhar (login somente leitura) ou receber documentos pela plataforma?
9. Quais documentos têm modelo e quais são sempre únicos?

## 10. Pendências depois da entrega

| Pendência | Detalhe |
|---|---|
| ~~Aba **Serviços** na Gestão~~ | ~~Catálogo da plataforma e modelos padrão de etapas editáveis pela tela.~~ Entregue em 10/12/2026 (`src/components/gestao-servicos.tsx`). |
| Conferência visual no celular | As telas novas (Clientes, Projetos, Dashboard) ainda não foram conferidas no celular. |
| Respostas do químico consultor | Seção 9, perguntas 2 a 9. |
| Posicionamento "portal do químico" | Landing (`src/components/landing.tsx`), título e descrição (`src/lib/seo.ts`, `index.html`). |
| Alertas de etapa vencida e projeto travado | Hoje só no Dashboard; não gravam em `alerts`. Decidir se vale gravar (notificações, Google Agenda). |
| Rótulo "Dashboard" | O plano previa "Painel"; decidir se renomeia. |
| `stage_id` no diário | Previsto no plano, não implementado; o histórico liga ao projeto, não à etapa. |
| Texto do plano Personalizado | Landing promete "mais RTs em vigor por químico" (ver seção 8); pedir ajuste no código. |
