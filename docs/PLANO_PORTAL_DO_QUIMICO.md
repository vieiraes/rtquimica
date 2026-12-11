# Plano: RTQuímico como portal do químico consultor

> Tipo: plano de refatoração de produto
> Status: **implementado no código em 10/12/2026 (fases 1 a 5 e a IA da carteira da fase 6); pendências na seção 10. Modelo de serviços (seção 4.4) aplicado em 10/12/2026: a palavra "projeto" saiu do produto e do banco. Prospecção e proposta comercial (seção 4.5) implementadas no código em 11/12/2026, ainda não publicadas**
> Data: 10/12/2026 (atualizado em 10/12/2026 com o que foi entregue; decisão de produto do mesmo dia: a RT é apenas um tipo de serviço e nada na plataforma dá destaque exclusivo a ela)
> Board: `docs/BOARD_PLANO_PORTAL_DO_QUIMICO.md`
> Fonte das regras de domínio: validação com químico consultor do mercado e regras de produto definidas em 10/12/2026. Não há dados de pessoas nem material de conversas neste repositório, que é público.

---

## 1. Por que mudar

O RTQuímico foi feito como **sistema de RT**. A validação com um químico consultor do mercado mostrou que a RT é só uma das frentes do consultor: ele vende vários **serviços** ao mesmo cliente.

- **RT:** o contrato de responsabilidade técnica, com honorário mensal e vigência. O CRQ limita de quantas empresas ele pode ser RT ao mesmo tempo (limite configurável).
- **Outros serviços:** licença sanitária, AFE Anvisa, parecer técnico, elaboração de FDS, água de poço, piscina, consultoria mensal, entre outros. Uns são **recorrentes** (valor por mês), outros **não recorrentes** (valor do serviço inteiro; são mais curtos, exigem mais documentação e são os mais difíceis de controlar). Podem andar por **etapas** e **travar** em alguma delas.

Hoje esse químico controla cada cliente com **um agente de IA genérico por empresa**: alimenta o agente com as informações e pergunta "em que etapa está?" e "quanto falta?". Essa é a dor a resolver e o diferencial do produto.

**Destino:** um portal onde o químico vê, num lugar só, os clientes, os serviços de cada um (a RT é um deles; recorrentes ou não, com etapas quando fizer sentido), o dinheiro de cada frente e uma IA que conhece cada cliente.

## 2. Decisões já tomadas (dono do produto, 10/12/2026)

| # | Decisão |
|---|---|
| D1 | **Duas regras de limite, separadas.** Regra do CRQ: até N empresas com RT em vigor por químico, em todos os planos, número ajustável pelo superadmin. Limite do plano: só químicos no escritório e pedidos à IA por mês (clientes e serviços não têm limite). |
| D2 | **Refatoração ampla é permitida.** Os dados de produção são de demonstração e teste. Mesmo assim, as migrations convertem o que existe (é barato) e não apagam contas. |
| D3 | **O químico monta as etapas** de cada serviço e pode salvar como modelo do serviço. A plataforma não inventa etapas de AFE, licença etc. Quando o químico consultor mandar as etapas típicas, elas viram o modelo padrão (a tabela já aceita modelo da plataforma; falta a tela, ver seção 10). |
| D4 | **Plano escrito antes do código**, em fases pequenas, cada uma com testes. |
| D5 | O nome **RTQuímico continua por ora**. O código novo não depende do termo "RT": o domínio é `clients`, `services`, `service_types` (antes `projects`; ver D6). |
| D6 | **Clientes e serviços (regra de produto definida em 10/12/2026).** O químico cadastra o cliente e cria os serviços que vende a ele. A palavra "projeto" sai do produto e do banco. Todo serviço é declarado **recorrente** (valor por mês) ou **não recorrente** (valor do serviço inteiro). A **RT é um dos serviços**, com as regras extras do CRQ. Etapas são opcionais em qualquer serviço. Detalhes na seção 4.4. |
| D7 | **A RT é apenas um tipo de serviço; nada na plataforma dá destaque exclusivo a ela (10/12/2026).** Serviços é uma lista única; a comunicação ao CRQ e a Conformidade ficam na ficha do serviço da RT; o Dashboard é por serviços; o limite do CRQ aparece só no cadastro da RT e na ficha da RT (nunca no menu nem no Dashboard). Saíram a aba RT, o Quadro do CRQ (kanban) e o botão "Nova RT". |

O que não muda: a stack (Supabase + Firebase Hosting), o modelo de escritório (`tenants`) com titular e equipe, RLS por escritório, Kiwify, Google Agenda, Radar regulatório, Biblioteca de POPs e Conformidade.

## 3. Como estava antes da refatoração (diagnóstico de 10/12/2026)

| Tema | Antes | Situação hoje |
|---|---|---|
| Limite de RT | Trigger contava **RTs em vigor por químico** (ativas + pendentes) com o número vindo do plano (`plan_limits.rts_per_chemist`). A Ajuda dizia "não é regra do CRQ". | **Resolvido.** Regra do CRQ por empresas, fora do plano (migration `20261210090100_regra_crq.sql`). |
| Cliente | Não existia. A empresa era texto dentro da RT. | **Resolvido.** Tabela `clients` e tela Clientes. |
| Serviço / etapa | Não existia. | **Resolvido.** `service_types`, `services` (criada como `projects`), `service_stages`, tela Serviços. |
| Documentos e diário | `documents` e `technical_actions` exigiam `rt_id`. | **Resolvido.** `rt_id` opcional; `client_id` obrigatório; `service_id` opcional. |
| Financeiro | `financial_entries.rt_id` opcional, sem serviço. | **Resolvido.** `client_id` e `service_id`; recebimentos recorrentes × não recorrentes × avulsos. |
| IA | 3 operações pontuais, sem conversa e sem contexto do cliente. | **Resolvido.** `cliente_conversar` e `carteira_conversar`, com conversa salva. |
| Papéis | `tenant_external_client` só existe no enum, sem tela. | Continua assim (fica para depois). |

## 4. Modelo de dados (como ficou implementado)

> Nomes atuais após a migration `20261210100000_servicos.sql` (seção 4.4): `projects` → `services`, `project_stages` → `service_stages`, `project_id` → `service_id`. As subseções 4.1 a 4.3 já usam os nomes novos; o arquivo da migration original continua `20261210090200_projetos.sql`.

Schema em inglês, como manda o CLAUDE.md. Status em `text` com `check`, para não depender de enum novo.

```
tenants (escritório) ─┬─ profiles (químicos: titular e equipe)
                      │
                      ├─ clients ──────────────┬─ technical_responsibilities (RT = complemento 1:1 de um serviço)
                      │  empresa ou pessoa      │    + client_id, + monthly_fee_cents, + service_id
                      │  atendida               │    └─ checklists (Conformidade), como antes
                      │                         │
                      │                         ├─ services (recorrente ou não; a RT também é um serviço)
                      │                         │    ├─ service_type_id → service_types
                      │                         │    └─ service_stages (etapas ordenadas, opcionais)
                      │                         │
                      │                         ├─ technical_actions (Diário/Histórico): rt_id opcional, + client_id, + service_id
                      │                         ├─ documents: rt_id opcional, + client_id, + service_id
                      │                         ├─ financial_entries: + client_id, + service_id
                      │                         └─ ai_messages (IA do cliente; client_id nulo = IA da carteira)
                      │
                      └─ service_stage_templates (modelos de etapas salvos pelo escritório)

service_types (catálogo): tenant_id nulo = catálogo da plataforma (superadmin); com tenant_id = serviço próprio do escritório
platform_settings: regras gerais configuráveis pelo superadmin (hoje: crq_max_active_rts)
```

### 4.1 Tabelas novas

**`clients`** (`20261210090000_clientes.sql`): quem o químico atende.
- `tenant_id`, `document_kind` (`cnpj` | `cpf` | `none`: água de poço e piscina podem ser de pessoa física, e há RT antiga sem documento), `document` (só letras e dígitos em maiúsculas, para aceitar o CNPJ alfanumérico), `name` (razão social ou nome), `trade_name`, `cnae`, `cnae_description`, `city`, `state`, `contact_name`, `contact_phone`, `contact_email`, `notes`, `active`, `created_at`, `updated_at`.
- Único por (`tenant_id`, `document`) quando há documento. A consulta de CNPJ que já existia preenche o cadastro.

**`service_types`** (`20261210090200_projetos.sql`): catálogo configurável (ganhou `recurring` e `is_rt` na seção 4.4).
- `tenant_id` (nulo = da plataforma), `name`, `description`, `active`, `sort_order`.
- Carga inicial da plataforma: Licença sanitária, AFE Anvisa, Parecer técnico, Elaboração de FDS, Água de poço, Piscina, Outro serviço. Em 11/12/2026 (seção 4.5): "Elaboração de FDS" virou "Elaboração e revisão de FDS" e entraram Regularização no CRQ, Produtos controlados, GHS e rotulagem, Elaboração de POP, Treinamento, Diagnóstico técnico, Transporte de produtos químicos e Consultoria técnica (todos não recorrentes, sem etapas prontas).
- O escritório cria serviço próprio pela tela de novo serviço (`src/lib/portal-dados.ts`).
- ~~A RT não entra no catálogo.~~ Substituído em 10/12/2026 (seção 4.4): a RT entra no catálogo como o tipo "Responsabilidade técnica" e continua com as regras próprias (TRT/ART/CRT, comunicação ao CRQ em 24 h, limite do CRQ) em `technical_responsibilities`.

**`services`** (criada como `projects`): um serviço de um cliente.
- `tenant_id`, `client_id`, `service_type_id`, `user_id` (químico responsável), `title`, `status` (`active` | `done` | `canceled`; em 11/12/2026 ganhou `proposal` e `declined`, seção 4.5), `price_cents`, `billing_note` (texto livre), `start_date`, `due_date`, `done_at`, `canceled_at`, `notes`.
- **Travado** e **% concluído** não são digitados: vêm das etapas (4.3).

**`service_stages`** (criada como `project_stages`): etapas do serviço.
- `project_id`, `tenant_id`, `position`, `name`, `status` (`todo` | `doing` | `blocked` | `done`), `due_date`, `blocked_reason` (obrigatório quando `blocked`, por `check`), `blocked_at`, `done_at`, `notes`.

**`service_stage_templates`**: modelo de etapas que o escritório salva.
- `tenant_id` (nulo = modelo padrão da plataforma), `service_type_id`, `stages` (jsonb: lista de nomes em ordem, de 1 a 40), um modelo por escritório e serviço.
- Ao criar um serviço, o químico escolhe o serviço. Se houver modelo (do escritório, ou o padrão da plataforma), as etapas vêm preenchidas e ele edita. Se não houver, cria as dele e pode marcar "guardar estas etapas como modelo deste serviço" (também no menu ⋮ da ficha do serviço).

**`platform_settings`** (`20261210090100_regra_crq.sql`): chave e valor, só o superadmin altera e todos leem. Primeira chave: `crq_max_active_rts`.

**`ai_messages`** (`20261210090300_ia_cliente.sql`): histórico da conversa com a IA por químico e cliente (`client_id` nulo = conversa da carteira). Pessoal: cada químico lê e apaga só a sua; só a função `ia` (service role) grava.

> Divergência do plano original: não foi criada a tabela `ai_conversations`. A conversa é uma lista de mensagens por (`user_id`, `client_id`).

### 4.2 Tabelas que mudaram

| Tabela | Mudança implementada |
|---|---|
| `technical_responsibilities` | + `client_id` (obrigatório), + `monthly_fee_cents` (e, em 10/12/2026, `service_id`, ver 4.4). **As colunas `company_*` foram MANTIDAS** como cópia do cadastro: o gatilho `link_rt_client` copia nome e documento do cliente quando a RT vem com `client_id` e, quando a RT vem só com o CNPJ (formulário antigo), acha ou cria o cliente pelo documento. (O plano original previa remover as colunas.) |
| `technical_actions` | `rt_id` opcional, + `client_id` (obrigatório), + `project_id`. **Não ganhou `stage_id`** (previsto no plano). O Diário técnico vira o **histórico do cliente e do serviço**. |
| `documents` | `rt_id` opcional, + `client_id` (obrigatório), + `project_id`, e também `storage_path`, `uploaded_by`, `size_bytes` (arquivo guardado no cliente). |
| `financial_entries` | + `client_id`, + `project_id`. Receita ligada a RT ou a serviço; o Financeiro classifica em recorrente, não recorrente e avulsa. Gatilho `fill_client_from_rt` completa o cliente pela RT ou pelo serviço e barra cliente de outro escritório. |
| `alerts` | **Não mudou.** O plano previa `client_id` e `project_id` para alertas de etapa vencida e serviço travado; isso hoje é calculado na tela (Dashboard), sem gravar alerta. |
| `plan_limits` / `tenants` | Saíram `rts_per_chemist` e `limit_rts_per_chemist`. Ficam pedidos à IA por mês e químicos no escritório. |
| `ai_operation_settings` | Aceita as operações `cliente_conversar` e `carteira_conversar` (aba IA da gestão). |

**Migração dos dados atuais:** para cada escritório, um `client` por documento distinto das RTs (RT sem documento aproveitável ganha um cliente sem documento). Cada RT, diário, documento e receita recebe o `client_id` correspondente; diário e documentos sem RT correspondente são removidos (eram só dado de teste). O seed local (`mariana@`, `carla@`, `joao@`) foi refeito com clientes, serviços e etapas de exemplo (`supabase/seed.sql`).

### 4.3 Regras

| ID | Regra | Situação |
|---|---|---|
| PQ-R1 | **Limite do CRQ:** um químico pode ter RT em vigor (ativa ou pendente) em no máximo `crq_max_active_rts` **empresas distintas**. Vale em todos os planos. A mensagem diz que é regra do CRQ e cita o número configurado. Baixar o número não apaga nada: só barra RT nova ou troca de responsável/cliente. | Implementado (gatilho `rt_crq_limit`) |
| PQ-R2 | **Limite do plano** é outra conta e nunca usa RT, clientes ou serviços: limita só químicos no escritório e pedidos à IA por mês. | Implementado (`meus_limites()`, `limites_do_escritorio()`) |
| PQ-R3 | **% do serviço** = etapas concluídas ÷ total, arredondado. Serviço sem etapas = 0% (etapas são opcionais). Todas as etapas pesam igual (a confirmar). | Implementado (`src/lib/portal.ts`, `progresso`) |
| PQ-R4 | **Serviço travado** = tem etapa `blocked`. Travar uma etapa exige motivo. A tela mostra em que etapa parou, o motivo e desde quando. | Implementado (constraint `service_stages_travada_tem_motivo`) |
| PQ-R5 | Serviço **não recorrente** só pode ser concluído com todas as etapas `done`. Cancelar é sempre possível e guarda a data. Serviço **recorrente** é encerrado (e pode ser reativado) sem exigir etapas. | Implementado (gatilho `check_service`) |
| PQ-R6 | **Recorrente por mês** (Dashboard) = valor por mês das RTs **ativas** mais o dos demais serviços recorrentes **ativos**. **Em andamento** = valor (`price_cents`) dos serviços não recorrentes ativos. O Financeiro mostra "Recebido no ano" separando recorrentes (RT inclusa), não recorrentes e avulsos. | Implementado, com diferença: o plano previa o "variável do mês" por lançamentos; o Dashboard mostra o valor combinado dos serviços em andamento |
| PQ-R7 | A IA só responde com base nos dados do escritório (cliente, RTs, serviços, etapas, histórico, documentos, financeiro do cliente) e não inventa regra, prazo nem exigência de órgão. O contexto é montado **no servidor**: o navegador manda só o `client_id` e a pergunta. | Implementado (`supabase/functions/_shared/ia-cliente.ts`, `prepararConversa` em `supabase/functions/ia/index.ts`) |
| PQ-R9 | **Todo serviço é recorrente ou não** (`services.recurring`). Recorrente: valor por mês; situação Ativo até Encerrado, pode reativar; fim do contrato opcional, só mostrado, sem alerta. Não recorrente: valor do serviço inteiro; Em andamento até Concluído (só com todas as etapas concluídas) ou Cancelado. O tipo do catálogo define o padrão (`service_types.recurring`) e o serviço pode mudar ao ser criado. | Implementado (migration `20261210100000_servicos.sql`) |
| PQ-R10 | **A RT é um serviço.** Cada RT tem `service_id` 1:1 e o gatilho `sync_rt_service` cria e mantém o serviço (cliente, honorário → valor por mês, vigência, situação). Os dados da RT só mudam pelo formulário da RT (Editar RT / Encerrar RT); do serviço, só o nome é editável. Honorário da RT segue opcional. O limite do CRQ (PQ-R1) continua valendo só para a RT. | Implementado (`check_service`, `sync_rt_service`) |
| PQ-R11 | **Empresa em prospecção** é um cliente com `prospect = true`; vira cliente sozinha quando um serviço dela fica ativo ou por "Virar cliente (já contratou)". Fora do total "Clientes ativos" e do filtro "Clientes". | Implementado (gatilho `client_from_active_service`) |
| PQ-R12 | **Proposta é o serviço antes do aceite** (`proposal`, `declined`). Contratado não volta a proposta; no aceite `accepted_at` = agora e o início vira hoje se a data prevista já passou; etapas podem ser montadas na proposta, mas só se marcam depois do aceite. Proposta não entra nos totais do Dashboard. | Implementado (`check_service`, `src/lib/portal.ts`) |
| PQ-R13 | **Proposta de RT** não conta no limite do CRQ. No aceite abre o formulário da RT; ao cadastrar a RT, `sync_rt_service` reaproveita o serviço da proposta. Só então valem o limite e o prazo de 24 h de comunicação ao CRQ. | Implementado (`check_service`, `sync_rt_service`) |
| PQ-R8 | Toda tabela nova tem RLS por escritório. A equipe vê os clientes do escritório e o superadmin não abre dados do químico. | Implementado nas migrations |

### 4.4 Clientes e serviços (migration `20261210100000_servicos.sql`, 10/12/2026)

Regra de produto definida em 10/12/2026: o químico cadastra o **cliente** e cria os **serviços** que vende a ele. A palavra "projeto" saiu do produto e do banco.

| Tema | Como ficou |
|---|---|
| Renomeações | `projects` → `services`, `project_stages` → `service_stages`; coluna `project_id` → `service_id` em `service_stages`, `technical_actions`, `documents` e `financial_entries`. Políticas e índices seguiram as tabelas. |
| Recorrente ou não | `services.recurring`. Recorrente = valor por mês, Ativo até Encerrado (pode reativar), fim do contrato opcional (só mostrado, sem alerta). Não recorrente = valor do serviço inteiro, Em andamento até Concluído (só com todas as etapas concluídas) ou Cancelado. Regras no gatilho `check_service` (substitui `check_project` e `check_project_stage`). |
| Etapas | Opcionais em qualquer serviço, inclusive recorrente. |
| Catálogo | `service_types` ganhou `recurring` (padrão do tipo) e `is_rt`. Tipos da plataforma: "Responsabilidade técnica" (fixo, recorrente, não se exclui nem desativa; só descrição e ordem mudam) e "Consultoria mensal" (recorrente). Só existe um tipo de RT (gatilho `check_service_type`). |
| RT = um serviço | `technical_responsibilities.service_id` (1:1). O gatilho `sync_rt_service` cria e mantém o serviço da RT (cliente, honorário → valor por mês, vigência, situação). A RT é cadastrada só pelo formulário da RT; o serviço de RT não se cria nem se altera direto (só o nome). A RT continua com as regras do CRQ (documento, vigência, comunicação ao CRQ, limite de empresas). |
| Menu e rotas | Menu do químico: Dashboard, Clientes, Serviços, Diário técnico, POPs, Financeiro. RT, Projetos e Conformidade saíram do menu, e o menu não mostra contador do limite do CRQ. Serviços é uma lista única, sem aba RT nem visões Lista/Quadro/Conformidade (a RT é só um tipo de serviço, sem destaque exclusivo). Rotas: `/servicos` (lista e ficha via `?id=`); `/projetos` abre Serviços e `/responsabilidades` e `/conformidade` abrem Serviços já filtrado pelo tipo Responsabilidade técnica. |
| Painel e Financeiro | Dashboard por serviços: Clientes ativos, Serviços ativos, "Recorrente por mês" e "Em andamento" (sem cartões de RT). Financeiro: recebimentos classificados em recorrentes (RT inclusa), não recorrentes e avulsos. |
| Ficha do cliente | Abas Resumo, Serviços, Histórico, Documentos e IA do cliente (a aba RT foi absorvida por Serviços). |

### 4.5 Prospecção e proposta comercial (migration `20261211090000_propostas_prospeccao.sql`, 11/12/2026)

Do contato ao serviço: o químico anota a empresa em prospecção, faz a proposta e, quando o cliente aceita, a proposta vira o serviço ativo.

| Tema | Como ficou |
|---|---|
| Catálogo | "Elaboração de FDS" virou "Elaboração e revisão de FDS". Tipos globais novos, não recorrentes e sem etapas prontas: Regularização no CRQ, Produtos controlados, GHS e rotulagem, Elaboração de POP, Treinamento, Diagnóstico técnico, Transporte de produtos químicos e Consultoria técnica. |
| Segmento | `clients.segment` (texto livre, até 80). As sugestões de segmento e o mapa segmento → serviços sugeridos ficam em `src/lib/segmentos.ts`: só sugestão, só tipos ativos do catálogo. |
| Prospecção | `clients.prospect` (boolean) e `clients.need` (necessidade, até 1000). Fica em Clientes, filtro **Prospecção**; o filtro "Ativos" passou a se chamar **"Clientes"** e exclui a prospecção. Vira cliente quando um serviço dela fica ativo (gatilho `client_from_active_service`) ou pelo menu ⋮ "Virar cliente (já contratou)". |
| Proposta | `services.status` ganhou `proposal` e `declined`; colunas `scope` (o que será entregue; obrigatório na proposta pela tela), `conditions`, `valid_until`, `proposed_at`, `accepted_at`, `declined_at`. Regras no `check_service` (PQ-R12). |
| Proposta de RT | Permitida como proposta; fora da sincronização, o tipo RT só se insere como proposta. Não conta no limite do CRQ; no aceite abre "RT da proposta aceita" e `sync_rt_service` reaproveita o serviço (PQ-R13). |
| PDF | "Baixar PDF da proposta" (`src/lib/proposta.ts` e `src/lib/proposta-pdf.ts`): Cliente, Serviço, O que será entregue, Etapas, Prazo, Investimento, Condições, Validade e linha de aceite. As Observações não vão no PDF. |
| IA | `supabase/functions/_shared/ia-cliente.ts` passa a conhecer segmento, prospecção, necessidade e propostas (escopo, condições, validade). |

## 5. Telas (como ficaram)

Seguem as regras do projeto: ações de linha no menu ⋮, conferência no celular, referência de ferramentas de mercado antes de codar e nada de "cara de IA".

**Menu do químico:** Dashboard · Clientes · Serviços · Diário técnico · Financeiro (+ Equipe, Assinatura e Perfil). Abaixo, o grupo **Consulta**, recolhido por padrão, com os cartões informativos Radar regulatório e Biblioteca de POPs. A **Central de ajuda** fica no menu do nome, no canto de cima. Desde o redesenho de 11/12/2026 (`docs/UIUX.md`), cada tela tem só o título e as ações na mesma linha, sem descrição nem "Como usar esta tela"; confirmações abrem dentro do sistema; telefone e e-mail têm o ícone de copiar. A RT e a Conformidade vivem na ficha do serviço da RT (seção 4.4). O rótulo continua **"Dashboard"** (o plano previa renomear para "Painel"; não foi feito).

1. **Dashboard** (`src/components/pages.tsx`), por serviços: cartões Clientes ativos, Serviços ativos (X recorrentes · Y não recorrentes), "Recorrente por mês" e "Em andamento"; lista única "O que fazer agora" (serviços travados, comunicação pendente ao CRQ, etapas e prazos da semana, contratos e vigências que terminam em 30 dias e propostas com a validade na semana, vencida = urgente); "Clientes ativos" não conta a prospecção e mostra "N em prospecção", e proposta não entra nos totais; "Serviços por tipo", "Honorários" e "Diário técnico". Saíram os cartões de RT (Empresas com RT, Conformidade média, Vencem em 30 dias), o donut da carteira de RTs, o painel de vencimentos de RT e o painel "Serviços travados" separado; o limite do CRQ não aparece mais aqui.
2. **Clientes** (`src/components/clientes.tsx`): visões **Lista** (com logo e coluna **Status**) e **Funil** de prospecção (Prospect, Proposta enviada, Ganho, Perdido; RN-030); lista com busca e filtros Clientes, Prospecção, Com RT e Desativados. O cliente pode ter logo ou foto (RN-031). A empresa em prospecção tem na ficha o painel com a necessidade e os botões "Propor <serviço>" sugeridos pelo segmento, além do painel "Propostas em aberto"; o menu ⋮ traz "Virar cliente (já contratou)". Na ficha, as abas **Resumo**, **Serviços**, **Histórico**, **Documentos** e **IA do cliente**.
3. **Serviços** (`src/components/servicos.tsx`): visões **Lista** (com a coluna **Status**, RN-028) e **Quadro** (`/servicos?visao=quadro`: A iniciar, Em andamento, Travado, Concluído; RN-029), sem aba RT nem visão de Conformidade. Filtros de status (Ativos, Propostas, Travados, Concluídos, Cancelados, Todos), botão "Nova proposta" e, no "Novo serviço", a escolha Contratado/Proposta. Na ficha da proposta: "Baixar PDF da proposta", "Cliente aceitou" e, no menu ⋮, Cliente recusou, Reabrir proposta, Editar e Excluir. Também há filtros de tipo e de recorrência, busca por serviço, cliente ou tipo, e barra de % nos que têm etapas. A RT aparece como uma linha de serviço (tipo Responsabilidade técnica, recorrente, com documento e o chip "CRQ: comunicar início/encerramento/comunicado"). O menu ⋮ da linha mostra o cliente no rótulo ("Mais detalhes: Cliente · Título"). Ficha do serviço (`/servicos?id=`): etapas em lista ordenada (marcar, travar com motivo, renomear, mover para cima ou para baixo, adicionar), histórico, documentos e valor. Botão da **IA da carteira** na lista. (Não há filtro por responsável.)
4. **RT** (ficha do serviço da RT, `/servicos?id=`, `src/components/servicos.tsx`): painel "Responsabilidade técnica" (documento, regional, vigência, honorário e a linha "Regra do CRQ: Você é RT de X de Y empresas que o CRQ permite"), painel "Comunicação ao CRQ" com Início e Encerramento e os botões "Comunicar início" e "Comunicar encerramento", e o bloco de Conformidade (sem seletor de empresa; some quando a RT está encerrada). O menu ⋮ (lista e ficha) mantém Comunicação ao CRQ, desfazer, Editar RT, Encerrar RT e Desfazer encerramento. O Quadro do CRQ (kanban só da RT) foi removido; a RT aparece no Quadro de serviços. O cadastro é por "Novo serviço" → Serviço "Responsabilidade técnica (RT)" → "Continuar no formulário da RT" (o campo Cliente oferece "Empresa nova (cadastrar pelo CNPJ)"); tem o honorário mensal (opcional) e a nota "Regra do CRQ: você é RT de X de Y empresas ao mesmo tempo.". Editar RT e Encerrar RT são o único caminho para mudar os dados que o serviço da RT espelha.
5. **Financeiro** (`src/components/financeiro.tsx`), no padrão de home banking desde 11/12/2026: abas Honorários, Despesas, Carnê-leão e Imposto de renda; seletor de período; faixa de resumo clicável (Recebido, A receber, Em atraso, Total do período); extrato agrupado por dia, com seleção para marcar recebidos, editar e cobrar. O honorário é lançado para um cliente e, a escolher, a RT, um serviço recorrente, um não recorrente ou "outro serviço deste cliente" (avulso). "Recebido no ano" separa recorrentes (RT inclusa), não recorrentes e avulsos.
6. **Busca geral do topo** (`src/components/busca-geral.tsx`): acha clientes e serviços; a RT aparece no grupo "Serviços" e abre a ficha do serviço dela.
7. **Gestão (superadmin):** Planos ganhou o painel **"Regra do CRQ"** (`src/components/gestao-planos.tsx`) e perdeu o limite de RT; a aba IA ganhou as duas operações novas. A aba **Serviços** (`src/components/gestao-servicos.tsx`) cuida do catálogo da plataforma (a RT é um tipo fixo, que não se exclui nem desativa) e das etapas padrão de cada serviço, além de mostrar os serviços criados pelos escritórios. A regra do CRQ ficou em Planos, não em "Configurações".

## 6. IA

- **IA do cliente** (`cliente_conversar`): o servidor monta o contexto do cliente (dados, RTs, serviços com etapas e bloqueios, últimos registros do histórico, documentos, financeiro) e a conversa fica salva por químico e cliente (aba "IA do cliente"). Prompt e modelo configuráveis na aba IA da gestão, como as outras operações.
  - Exemplos: "O que falta no parecer?", "Em que etapa está a AFE?", "Resume o que fiz neste cliente em novembro."
- **IA da carteira** (`carteira_conversar`): a pergunta sem cliente usa um resumo dos serviços (a RT inclusa) do químico. Aberta pela lista de Serviços.
- As duas IAs sabem o segmento, se a empresa está em prospecção, a necessidade e as propostas (escopo, condições e validade).
- **Depois:** ler o conteúdo dos PDFs anexados (hoje a IA vê só o nome do arquivo).

## 7. Fases de entrega

Cada fase termina com testes unitários (Vitest) da regra, E2E (Playwright) **só da área mexida** e Ajuda e site atualizados juntos (a landing lê o produto ao vivo).

| Fase | Entrega | Situação |
|---|---|---|
| 1 | **Clientes:** tabela, migração das RTs atuais, tela Clientes com a ficha, RT ligada ao cliente com honorário mensal. Diário e documentos ligados ao cliente. | Entregue |
| 2 | **Regra do CRQ separada do plano:** `platform_settings`, gatilho por empresas distintas, sai o limite de RT dos planos, gestão e textos (Ajuda, site, RN-001 da visão de produto). | Entregue |
| 3 | **Catálogo e serviços:** `service_types`, `services` (criada como `projects`), `service_stages`, modelos de etapas; tela Serviços e ficha do serviço; aba Serviços no cliente. | Entregue (com a aba Serviços na gestão) |
| 4 | **Dinheiro e painel:** financeiro com cliente e serviço, recorrente × não recorrente × avulso, Dashboard novo (serviços travados, etapas da semana). | Entregue, **exceto alertas gravados** (etapa vencida e serviço travado aparecem no Dashboard, mas não viram linha em `alerts`) |
| 5 | **IA do cliente** (aba IA na ficha). | Entregue |
| 6 | **IA da carteira** + posicionamento "portal do químico". | Entregue: IA da carteira e posicionamento da landing, do login e do SEO para o químico consultor (o nome RTQuímico fica até a troca de marca) |
| 7 | **Clientes e serviços (10/12/2026):** renomeia projeto → serviço, todo serviço recorrente ou não, RT como serviço (`sync_rt_service`), menu e rotas novos, catálogo com `recurring` e `is_rt`. Seção 4.4. | Entregue no código; falta publicar |
| 8 | **Prospecção e proposta comercial (11/12/2026):** segmento, empresa em prospecção, proposta com PDF e aceite, proposta de RT, catálogo ampliado, IA e Ajuda. Seção 4.5. | Publicado (v0.1.6, 10/12/2026) |
| 9 | **Redesenho das telas (11/12/2026):** coluna Status, Quadro de serviços, Funil de prospecção com motivo da recusa, Financeiro no padrão home banking, Dashboard enxuto, grupo Consulta, Central de ajuda no menu do nome, confirmações na tela, ícone de copiar, logo do cliente. `docs/UIUX.md`; RN-028 a RN-031. | Entregue no código; falta publicar (migrations `20261211110000_motivo_da_recusa.sql` e `20261211120000_logo_do_cliente.sql`) |
| depois | Convite somente leitura para o cliente, central de FDS (`PLANO_IMPLEMENTACAO_FISPQ.md`), IA lendo PDFs, nome definitivo. | Aberto |

**Testes que cobrem a entrega:** `src/lib/portal.test.ts`, `src/lib/ia-cliente.test.ts`, `src/lib/proposta.test.ts`, `src/lib/planos.test.ts`, `src/lib/quadro-servicos.test.ts`, `src/lib/funil.test.ts`, `src/lib/status-cliente.test.ts`, `src/lib/financeiro.test.ts` (Vitest); `e2e/clientes-servicos.spec.ts`, `e2e/propostas-prospeccao.spec.ts`, `e2e/limite-rts.spec.ts`, `e2e/planos-limites.spec.ts`, `e2e/regressao-financeiro.spec.ts` (Playwright). **Ajuda:** `src/lib/ajuda/clientes-servicos.ts` (tópico "propostas").

## 8. Riscos

- **O químico consultor está testando a versão atual em produção.** Publicar a refatoração muda a tela que ele está avaliando. Sugestão: avisar antes e publicar só quando o dono do produto declarar (como sempre).
- **Etapas e serviços sem validação:** mitigado pela D3. A plataforma não afirma nenhuma etapa regulatória.
- **Ajuda grande** (`src/lib/ajuda/`): cada fase muda telas descritas lá. O custo de texto é alto e precisa entrar no escopo de cada fase.
- **Contexto da IA:** cliente com muito histórico estoura o contexto. O servidor corta pelos registros mais recentes.
- ~~**Textos de venda desalinhados:** o card do plano Personalizado prometia "mais RTs em vigor por químico".~~ Corrigido: o Personalizado fala só de equipe e pedidos à IA.

## 9. Perguntas em aberto

**Para o dono do produto:**
1. ~~O que o plano de assinatura limita no lugar de RT?~~ **Decidido:** só químicos no escritório e pedidos à IA por mês. Clientes e projetos sem limite em qualquer plano.

**Para o químico consultor:**
2. Lista completa de serviços que um químico oferece.
3. Etapas típicas de cada serviço (viram os modelos padrão).
4. O limite de empresas do CRQ vale igual em todos os CRQs regionais? Uma empresa pode ter mais de um RT ao mesmo tempo? (Hoje o produto conta empresas distintas: duas RTs da mesma empresa contam uma vez.)
5. ~~Há serviço recorrente além da RT?~~ **Decidido em 10/12/2026:** todo serviço é declarado recorrente ou não (seção 4.4); "Consultoria mensal" nasce como tipo recorrente da plataforma.
6. Como se cobra o serviço não recorrente: valor fechado, por etapa, por hora? Há sinal na entrada?
7. Há prazos e renovações (licença sanitária, AFE) que a plataforma deve alertar? Com quanta antecedência?
8. O cliente precisa acompanhar (login somente leitura) ou receber documentos pela plataforma?
9. Quais documentos têm modelo e quais são sempre únicos?

## 10. Pendências depois da entrega

| Pendência | Detalhe |
|---|---|
| ~~Aba **Serviços** na Gestão~~ | ~~Catálogo da plataforma e modelos padrão de etapas editáveis pela tela.~~ Entregue em 10/12/2026 (`src/components/gestao-servicos.tsx`). |
| Conferência visual no celular | As telas novas (Clientes, Serviços, Dashboard) ainda não foram conferidas no celular. |
| Respostas do químico consultor | Seção 9, perguntas 2 a 9. |
| ~~Posicionamento "portal do químico"~~ | Entregue em 10/12/2026. Fica a troca do nome do produto (RTQuímico), a decidir. |
| Alertas de etapa vencida e serviço travado | Hoje só no Dashboard; não gravam em `alerts`. Decidir se vale gravar (notificações, Google Agenda). |
| Rótulo "Dashboard" | O plano previa "Painel"; decidir se renomeia. |
| `stage_id` no diário | Previsto no plano, não implementado; o histórico liga ao serviço, não à etapa. |
| ~~Texto do plano Personalizado~~ | Corrigido na landing. |
