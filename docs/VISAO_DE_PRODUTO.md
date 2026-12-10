# Visão de Produto & Regras de Negócio — RTQuímico

> **Documento:** Visão de Produto & Regras de Negócio (VP+RN)
> **Autor:** Product Owner Sênior — RTQuímico
> **Público:** Diretoria / Comitê de Produto / Stakeholders / Investidores
> **Status:** Draft
> **Data:** 12/07/2026 (última atualização: 10/12/2026)
>
> _Documento executivo, autossuficiente para a diretoria compreender o produto sem consultar outros artefatos. Todas as regras de negócio são derivadas de evidência real no código (migrations em `supabase/` e lógica em `src/`)._

---

## 1. Sumário Executivo

O **RTQuímico** é uma plataforma SaaS multi-tenant que resolve uma dor cara, recorrente e regulada do profissional da Química: **gerir Responsabilidades Técnicas (RTs) perante o CRQ (Conselho Regional de Química) sem perder prazos e sem ficar sem prova de diligência**. Hoje esse controle vive em planilhas, e-mails e memória — um modelo que expõe o profissional a multas, advertências e risco à habilitação.

O **problema de negócio** é de compliance com impacto financeiro e reputacional direto: cada prazo perdido ou comunicação omitida ao CRQ pode virar autuação. A **oportunidade** é um mercado pulverizado, sem ferramenta dedicada, com dor aguda e clara disposição a pagar — porque o custo de **uma única multa evitada** supera meses de assinatura.

O **diferencial** do RTQuímico é ser um **motor de prazos + trilha de auditoria específico do domínio do CRQ**, e não um repositório passivo de arquivos. O produto age proativamente: monitora vigências, dispara alertas antecipados (30 e 7 dias) e **gera automaticamente o alerta de comunicação obrigatória ao CRQ** ao iniciar ou encerrar uma RT. Toda atuação técnica é registrada em um **diário auditável** que protege o profissional em fiscalizações.

A base técnica já está construída e validada: arquitetura **multi-tenant com isolamento rígido por RLS**, provisionamento automático de workspace no cadastro, a **regra do CRQ (até 6 empresas com RT em vigor por químico, em todos os planos)** aplicada no banco, storage privado por tenant e um painel funcional. Desde 10/12/2026 o produto deixou de ser só um sistema de RT e passou a ser o **portal do químico consultor**: além da RT (renda fixa), o químico controla **clientes e projetos avulsos com etapas** (renda variável: licença, AFE, parecer, FDS etc.) e conversa com uma **IA que conhece cada cliente** (ver §13.8 a §13.10 e RN-015 a RN-021).

**Pedido à liderança:** aprovar a priorização do núcleo (gestão de RT + alertas automáticos + diário auditável) como **MVP comercializável** e liberar investimento na camada de **notificações externas (e-mail/push)** e na **geração de evidências em PDF** — os dois vetores que convertem a proposta de valor "à prova de esquecimento" em receita recorrente.

---

## 2. Contexto do Negócio

### Cenário Atual (AS IS)
- O químico responsável técnico assume, por lei, a RT de uma ou mais empresas, com obrigações de prazo (vigência de documentos, comunicação ao CRQ, comprovação de diligência).
- O controle é feito em **planilhas, e-mail e memória**, de forma manual e fragmentada.
- Não há ferramenta dedicada de mercado; o profissional depende de disciplina individual para não perder prazos.
- A prova de atuação (o que foi visitado, analisado, orientado) é dispersa e difícil de reconstituir em uma fiscalização.

### Cenário Futuro (TO BE)
- As RTs, prazos, documentos e ações vivem em um **painel único e centralizado**.
- O sistema **age proativamente**: alerta antes do vencimento e cria automaticamente a obrigação de comunicação ao CRQ.
- Cada ação técnica é registrada em um **diário auditável** que serve de prova de diligência.
- Assessorias operam múltiplos profissionais no mesmo workspace, com **isolamento de dados** entre clientes.
- A empresa contratante acompanha o status por um **portal somente leitura**.

---

## 3. Problema de Negócio

| Dimensão | Descrição |
|---|---|
| **Dor** | Controle manual de prazos e obrigações da RT; risco constante de esquecer vencimentos e a comunicação obrigatória ao CRQ. |
| **Impacto financeiro** | Multas e advertências do CRQ; custo de defesa em processos; perda de contratos por irregularidade. |
| **Impacto operacional** | Sobrecarga cognitiva que cresce com o nº de empresas atendidas; retrabalho para reconstituir histórico de atuação. |
| **Risco de não fazer** | Manter o status quo perpetua a exposição a autuações e limita a capacidade do profissional de escalar sua carteira com segurança. |

---

## 4. Oportunidade de Mercado

| Dimensão | Descrição |
|---|---|
| **Mercado** | Profissionais da Química habilitados no CRQ (autônomos) e assessorias que gerenciam RT de múltiplas empresas — segmento pulverizado e sem solução dedicada. |
| **Oportunidade** | Ser a primeira ferramenta especializada em gestão de RT, capturando um comportamento hoje disperso em planilhas. |
| **Potencial financeiro** | Assinatura recorrente (plano Profissional na faixa de ~R$ 79/mês) com expansão natural para assessorias (múltiplos membros por workspace). O ROI para o cliente é imediato: uma multa evitada paga meses de uso. |
| **Diferenciação** | Motor de prazos + trilha de auditoria específicos do domínio do CRQ; proatividade e proteção profissional, não apenas armazenamento. |

---

## 5. Objetivos Estratégicos

| Objetivo | Resultado Esperado | Indicador |
|---|---|---|
| Eliminar a perda de prazos de RT | Profissionais cumprem 100% das obrigações no prazo | % de prazos cumpridos no prazo (North Star) > 98% |
| Tornar toda atuação técnica comprovável | Diário auditável adotado como rotina | Nº médio de ações técnicas registradas / RT / mês |
| Converter dor de compliance em receita recorrente | Base de assinantes pagantes crescente | Conversão trial→pago > 25% |
| Escalar para assessorias | Workspaces com múltiplos membros | % de workspaces com > 1 membro ativo |
| Consolidar confiança e segurança dos dados | Isolamento e sigilo percebidos como diferencial | Churn mensal < 4% |

---

## 6. Visão do Produto

- **Propósito:** proteger o profissional da Química, garantindo que nenhuma obrigação da Responsabilidade Técnica seja perdida.
- **Missão:** transformar o controle manual da RT em um fluxo assistido, proativo e à prova de esquecimento.
- **Visão de Futuro:** ser a plataforma de referência para gestão de responsabilidade técnica no Brasil, do autônomo à assessoria.
- **North Star:** *nenhum prazo de RT perdido e toda atuação técnica comprovável.*
- **Proposta de Valor:** centralizar RTs, prazos, documentos e ações, agindo proativamente (alerta/lembra) e mantendo evidência auditável que protege o profissional.
- **Diferenciais Competitivos:**
  1. **Proativo, não passivo** — o sistema avisa antes do problema.
  2. **À prova de esquecimento** — o caminho fácil é o caminho correto.
  3. **Auditável por padrão** — todo registro serve como evidência.
  4. **Isolamento e confiança** — dados de cada workspace são estanques.
  5. **Kit de Defesa em Fiscalização** *(proposta — ver §13.7)* — não apenas gerar um PDF genérico, mas empacotar linha do tempo de ações técnicas, documentos vigentes e histórico de comunicações ao CRQ em um export único, pronto para o profissional entregar a um auditor no momento da fiscalização.

---

## 7. Público-Alvo e Personas

**Público Primário:** químicos/técnicos que exercem RT como autônomos.
**Público Secundário:** assessorias que gerenciam a RT de várias empresas (múltiplos membros no mesmo workspace).
**Beneficiário final:** as empresas contratantes, que ganham um portal de acompanhamento.

### Personas

| Atributo | Persona Primária |
|---|---|
| **Nome** | Mariana Vieira |
| **Cargo** | Química Industrial — CRQ-IV (SP) |
| **Responsabilidades** | Atende de 4 a 6 empresas; controla documentos (TRT/ART/CRT), vigências e comunicações ao CRQ. |
| **Dores** | Medo de perder prazos; falta de prova de atuação em fiscalização; sobrecarga com múltiplas empresas. |
| **Objetivos** | Não perder nenhum prazo; manter registros auditáveis; escalar a carteira com segurança. |
| **Benefícios** | Alertas antecipados, diário auditável, checklist de conformidade e visão única da carteira. |

| Atributo | Persona Secundária |
|---|---|
| **Nome** | Ricardo Alves |
| **Cargo** | Sócio de assessoria em compliance químico |
| **Responsabilidades** | Coordena vários químicos que atendem dezenas de empresas em um único workspace. |
| **Dores** | Padronizar procedimentos, acompanhar produtividade da equipe e evitar falhas de comunicação ao CRQ. |
| **Objetivos** | Escalar operação com controle e reduzir risco regulatório da carteira. |
| **Benefícios** | Workspace multi-membro, POPs padronizados e visão consolidada de conformidade. |

| Atributo | Persona Beneficiária |
|---|---|
| **Nome** | Contato de qualidade da empresa contratante |
| **Cargo** | Responsável pela conformidade na indústria cliente |
| **Responsabilidades** | Acompanhar a situação da RT contratada e ter acesso a documentos vigentes. |
| **Dores** | Falta de visibilidade sobre o status e os documentos da própria RT. |
| **Objetivos** | Confirmar que a empresa está regular perante o CRQ. |
| **Benefícios** | Portal somente leitura com status, responsável técnico e documentos compartilhados. |

---

## 8. Stakeholders

| Stakeholder | Área | Interesse | Impacto |
|---|---|---|---|
| Diretoria / Comitê de Produto | Estratégia | Retorno do investimento e diferenciação de mercado | Alto |
| Product Owner | Produto | Priorização do MVP e evolução do roadmap | Alto |
| Time de Engenharia | Tecnologia | Viabilidade técnica, segurança e escalabilidade | Alto |
| Profissionais da Química (clientes) | Uso | Não perder prazos e comprovar diligência | Alto |
| Assessorias | Uso / Expansão | Operar múltiplos profissionais com controle | Médio |
| Empresas contratantes | Beneficiário | Transparência sobre a RT contratada | Médio |
| CRQ (órgão regulador) | Regulatório | Cumprimento das obrigações legais | Indireto / Alto contexto |

---

## 9. Escopo do Produto

### Dentro do Escopo
- Cadastro e gestão de Responsabilidades Técnicas (empresa, CNPJ, documento, vigência, regional).
- Regra do CRQ: até 6 empresas com RT em vigor por químico (número ajustável só pelo superadmin), igual em todos os planos, exposta na UI como "x de 6".
- Clientes (empresas ou pessoas atendidas) com ficha única: RT, projetos, histórico, documentos e IA do cliente.
- Projetos avulsos (renda variável) com etapas montadas pelo químico, trava com motivo, % concluído e modelo de etapas por serviço.
- IA do cliente e da carteira (conversa salva por químico, contexto montado no servidor).
- Honorários: mensal da RT (renda fixa) e valor dos projetos (renda variável), com visão fixa × variável no Dashboard e no Financeiro.
- Limites do plano: apenas químicos no escritório e pedidos à IA por mês; clientes e projetos sem limite.
- Alertas automáticos: comunicação ao CRQ (criação/cancelamento) e vencimento (30 e 7 dias).
- Diário técnico auditável com evidências (anexos).
- Checklist de conformidade por empresa (0–100%).
- Biblioteca de POPs (globais da plataforma e do workspace).
- Portal somente leitura para a empresa contratante.
- Multi-tenant com RBAC e isolamento por RLS; storage privado por workspace.
- Provisionamento automático de workspace no cadastro; planos e trial.

### Fora do Escopo (nesta fase)
- Integração direta com sistemas do CRQ / envio automatizado da comunicação.
- Assinatura digital de documentos.
- Emissão de notas fiscais e cobrança automática (o Financeiro registra honorários e recebimentos, mas não emite nota nem cobra).
- Etapas prontas de serviços regulados (AFE, licença etc.): a plataforma não afirma etapas regulatórias; quem monta é o químico (ver RN-016 e RN-019).
- ~~Aba de gestão para o superadmin cadastrar o catálogo de serviços e os modelos padrão de etapas~~ (entregue em 10/12/2026: Gestão → Serviços).
- Aplicativo mobile nativo (a app é web responsiva).
- Camada de notificações externas (e-mail/push/SMS) — **planejada como investimento** (ver §21/§23), hoje há apenas alertas in-app.

---

## 10. Premissas

- O limite de 6 empresas com RT por químico é regra do CRQ, informada pela validação com um químico consultor do mercado, e vale igual para todos; ainda falta confirmar se é idêntica em todos os CRQs regionais (ver §19). O número fica em configuração do produto, não no plano.
- O químico consultor tem duas frentes de renda (RT recorrente e projetos avulsos) e hoje controla os projetos fora de qualquer sistema; o diferencial é concentrá-los com etapas e IA.
- A comunicação ao CRQ tem prazo de ~24h e é responsabilidade do profissional; o sistema gera o alerta, mas não substitui o envio.
- Os profissionais têm disposição a pagar por uma ferramenta que reduza risco de multa.
- Decisão de produto (12/07/2026): adotar o **Supabase remoto (Cloud)** como ambiente de referência e abandonar o modo local via CLI. **Pendente:** o projeto remoto ainda não foi criado/linkado — até a conclusão de `supabase link`/`db push` (RTQ-4), não há ambiente operacional validado ponta a ponta.
- O público aceita operar em uma aplicação web responsiva (sem app nativo no MVP).

---

## 11. Restrições

| Tipo | Restrição |
|---|---|
| **Regulatória** | Obrigações e prazos definidos pelo CRQ; regras podem variar por regional (CRQ-II, III, IV, etc.). |
| **Financeira** | Investimento incremental controlado; monetização por assinatura com trial sem cartão. |
| **Técnica** | Isolamento multi-tenant obrigatório via RLS; storage privado; base de dados modelada em inglês; frontend Vite/React. |
| **Operacional** | Deploy executado pelo owner; migrations versionadas no Supabase CLI, a serem aplicadas no remoto assim que o projeto remoto for criado/linkado (pendente — RTQ-4). |

---

## 12. Dependências

| Dependência | Tipo | Impacto |
|---|---|---|
| Supabase (Auth + Postgres/RLS + Storage) | Infraestrutura | Alto — sustenta autenticação, isolamento e persistência |
| Provedor de e-mail/push (a contratar) | Externa | Alto — habilita notificações fora da aplicação |
| Geração de PDF (a implementar) | Interna | Médio — habilita a evidência exportável |
| Regras e prazos do CRQ por regional | Regulatória | Médio — parametrização e textos precisam de validação |
| Firebase Hosting (deploy) | Infraestrutura | Médio — publicação da aplicação |

---

## 13. Funcionalidades Principais

### 13.1 Gestão de Responsabilidades Técnicas
- **Objetivo:** centralizar a carteira de RTs do profissional.
- **Problema Resolvido:** dispersão em planilhas e perda de controle sobre vigências.
- **Fluxo de Alto Nível:** cadastrar RT (empresa, CNPJ, documento, vigência, regional) → status inicial → acompanhamento na carteira.
- **Valor de Negócio:** visão única e confiável da capacidade e das obrigações.
- **Diferencial:** regra do CRQ (até 6 empresas com RT por químico) aplicada no banco e exposta como "X de 6" (ver RN-001).

### 13.2 Alertas Automáticos
- **Objetivo:** impedir que prazos e comunicações sejam esquecidos.
- **Problema Resolvido:** dependência da memória do profissional.
- **Fluxo de Alto Nível:** ao criar/cancelar RT → alerta de comunicação ao CRQ; ao aproximar-se do vencimento → alertas de 30 e 7 dias.
- **Valor de Negócio:** o coração da proposta "à prova de esquecimento".
- **Diferencial:** severidade por tipo, priorizando a atenção do usuário.

### 13.3 Diário Técnico Auditável
- **Objetivo:** registrar e comprovar a atuação técnica.
- **Problema Resolvido:** falta de evidência em fiscalizações.
- **Fluxo de Alto Nível:** registrar ação (categoria, descrição, data, anexos) → timeline auditável por empresa.
- **Valor de Negócio:** proteção profissional; base para relatório em PDF.
- **Diferencial:** trilha aditiva e datada, com evidências.

### 13.4 Conformidade por Checklist
- **Objetivo:** medir e direcionar a regularização por empresa.
- **Problema Resolvido:** falta de visão do que ainda falta cumprir.
- **Fluxo de Alto Nível:** checklist de itens obrigatórios → progresso 0–100% → próximos passos.
- **Valor de Negócio:** reduz risco de fiscalização.
- **Diferencial:** score de conformidade por empresa.

### 13.5 Biblioteca de POPs
- **Objetivo:** padronizar procedimentos operacionais.
- **Problema Resolvido:** onboarding lento e falta de padrões.
- **Fluxo de Alto Nível:** partir de POP global → personalizar no workspace.
- **Valor de Negócio:** acelera adoção e agrega valor à assessoria.
- **Diferencial:** POPs globais da plataforma coexistem com POPs do tenant.

### 13.6 Portal da Empresa Contratante
- **Objetivo:** dar transparência ao cliente final.
- **Problema Resolvido:** falta de visibilidade da empresa sobre a própria RT.
- **Fluxo de Alto Nível:** acesso somente leitura → status, responsável técnico e documentos.
- **Valor de Negócio:** fortalece a relação profissional–empresa.
- **Diferencial:** visão dedicada por papel (`tenant_external_client`).

### 13.7 Kit de Defesa em Fiscalização *(proposta — não implementada)*

> **Aviso:** esta funcionalidade **ainda não existe no código**. É uma proposta de produto formalizada em 20/07/2026, sem RN associada no catálogo §15. Nenhuma evidência de `supabase/` ou `src/` deve ser inferida a partir deste item até que haja implementação real.

- **Objetivo:** transformar os dados já coletados hoje (diário técnico, checklist de conformidade e alertas/comunicações ao CRQ) em um único export estruturado, pronto para o profissional apresentar a um auditor do CRQ no momento da fiscalização.
- **Problema Resolvido:** hoje, mesmo com o diário auditável e o checklist funcionando, o profissional fiscalizado não tem uma forma rápida e formatada de reunir "prova de diligência" — teria que montar isso manualmente, sob pressão, no momento da fiscalização.
- **Fluxo de Alto Nível (proposto):** profissional seleciona a RT/empresa fiscalizada → sistema compila linha do tempo de ações técnicas (RN-008), status de documentos vigentes e histórico de comunicações ao CRQ (RN-002) → gera um export único (formato a definir, ex. PDF estruturado) → profissional entrega ao auditor.
- **Valor de Negócio:** é o ponto de conversão mais direto entre "uso diário do produto" e "resultado tangível na hora que mais importa" (a fiscalização) — reforça o North Star de "toda atuação técnica comprovável" com um artefato concreto.
- **Diferencial:** não é um relatório em PDF genérico — é um pacote estruturado combinando três fontes de evidência já existentes no produto (diário, documentos, comunicações), pensado especificamente para o momento de defesa perante o CRQ. É um refinamento mais afiado do investimento em "geração de relatório em PDF" já previsto em §21/§23.
- **Pendência crítica:** o formato do kit precisa de validação com um especialista do CRQ antes de ser posicionado como "prova" com valor jurídico real — sem essa validação, o risco é entregar um PDF bem formatado mas sem força probatória de fato (ver §19).

### 13.8 Clientes e Projetos (renda variável)
- **Objetivo:** dar ao químico consultor um lugar só para tudo o que faz por cada empresa: RT (renda fixa) e serviços avulsos (renda variável).
- **Problema Resolvido:** os projetos avulsos (licença sanitária, AFE Anvisa, parecer técnico, FDS, água de poço, piscina) são os mais difíceis de controlar: andam por etapas, travam em alguma e hoje ficam em anotações soltas.
- **Fluxo de Alto Nível:** cadastrar o cliente → criar o projeto escolhendo o serviço → montar as etapas (ou partir do modelo salvo) → marcar o que foi feito, travar com motivo quando parar → concluir quando todas as etapas estiverem feitas. O Dashboard mostra projetos travados e etapas da semana.
- **Valor de Negócio:** o consultor vê onde cada projeto parou e por quê, e quanto da renda é fixa e quanto é variável; sem limite de clientes nem de projetos em nenhum plano.
- **Diferencial:** as etapas são do químico (a plataforma não inventa etapas regulatórias) e viram modelo reutilizável do serviço (RN-015 a RN-019).

### 13.9 IA do Cliente e da Carteira
- **Objetivo:** substituir o "agente de IA genérico por empresa" por uma IA que já conhece o cliente.
- **Problema Resolvido:** hoje o químico alimenta manualmente um agente por cliente para perguntar "em que etapa está?" e "o que falta?".
- **Fluxo de Alto Nível:** abrir a ficha do cliente (aba IA do cliente) ou a lista de Projetos (IA da carteira) → perguntar → o servidor monta o contexto com os dados do escritório → resposta salva na conversa do químico.
- **Valor de Negócio:** economiza tempo de consulta e reforça a retenção (a IA melhora quanto mais o químico usa o portal).
- **Diferencial:** o contexto vem do próprio portal (RTs, projetos, etapas e bloqueios, histórico, documentos, financeiro), não de texto colado (RN-020).

### 13.10 Honorários: renda fixa × variável
- **Objetivo:** mostrar quanto do faturamento vem da RT e quanto vem de projetos.
- **Problema Resolvido:** o consultor não enxerga a composição da própria renda.
- **Fluxo de Alto Nível:** informar o honorário mensal na RT e o valor combinado no projeto → lançar receitas ligadas ao cliente e à RT ou ao projeto → ver o resumo no Dashboard e em "Recebido no ano" no Financeiro.
- **Valor de Negócio:** apoio à decisão de qual frente crescer.
- **Diferencial:** a separação nasce do vínculo (RT = fixa, projeto = variável), sem classificação manual (RN-021).

---

## 14. Jornada de Alto Nível

```
Cliente (Químico)  →  Ação                          →  Processamento (Sistema)                          →  Resultado
─────────────────    ───────────────────────────      ─────────────────────────────────────────────      ──────────────────────────────
Novo usuário       →  Cria conta (nome, CRQ, e-mail) →  Provisiona workspace + perfil admin (trigger)     →  Workspace pronto, sem fricção
Químico            →  Cadastra RT                     →  Valida a regra do CRQ (até 6 empresas) + liga ao cliente + gera alerta ao CRQ → RT na carteira + comunicação pendente
Químico            →  Cria projeto e monta as etapas  →  Calcula % concluído; trava exige motivo; conclusão exige etapas feitas →  Projeto andando, travas visíveis no Dashboard
Químico            →  Pergunta à IA do cliente        →  Monta o contexto no servidor e responde só com dados do escritório →  Resposta salva na conversa
Sistema            →  Monitora vigência               →  Emite alertas de 30 e 7 dias                      →  Prazo antecipado, risco evitado
Químico            →  Registra ação técnica           →  Grava no diário com anexos                        →  Evidência auditável acumulada
Químico            →  Preenche checklist              →  Calcula progresso 0–100%                          →  Conformidade visível por empresa
Empresa contratante →  Acessa portal                  →  Aplica RLS (somente leitura do tenant)            →  Vê status e documentos da sua RT
```

---

## 15. Regras de Negócio

> Catálogo derivado de evidência real. As triggers, constraints e enums estão em `supabase/migrations/` (base em `20260610085000_rtquimica_schema.sql`; portal do químico em `20261210090000` a `20261210090300`); a lógica de severidade, categorias e projetos em `src/lib/mappers.ts`, `src/lib/portal.ts` e `src/`.

### RN-001 — Regra do CRQ: até 6 empresas com RT em vigor por químico
- **Objetivo:** impedir que um químico assuma mais empresas com RT do que o CRQ permite. É regra regulatória, igual para todos os planos (decisão do owner em 10/12/2026; antes, desde 08/12/2026, era tratada como limite do plano).
- **Descrição:** cada químico (não o escritório) pode ter RT em vigor, ou seja, com status `active` ou `pending`, em no máximo **N empresas distintas** (clientes distintos). Duas RTs da mesma empresa contam uma vez. N vale **6** (informado pela validação com um químico consultor do mercado), fica em configuração do produto (`platform_settings`, chave `crq_max_active_rts`, mínimo 1) e **só o superadmin altera**, no painel "Regra do CRQ" de Gestão › Planos. A RT cadastrada pela tela nasce `pending` (falta comunicar o início ao CRQ), mas o vínculo já é do químico e conta.
- **Gatilho:** inserção de RT, ou mudança de status, responsável (`user_id`) ou cliente (`client_id`).
- **Entradas:** `user_id`, `status`, `client_id`, valor de `crq_max_active_rts`.
- **Condições:** a RT passa a contar para o químico (nova em vigor, reaberta, trocada de responsável ou de cliente) e ele já tem RT em vigor em N outras empresas.
- **Processamento:** a trigger `rt_crq_limit` (função `enforce_crq_rt_limit`, migration `20261210090100_regra_crq.sql`) conta os clientes distintos com RT em vigor do químico, exceto o da RT em edição, e bloqueia a empresa seguinte. Roda depois da `link_rt_client` (RN-015), que define o cliente. A função `meus_limites()` devolve N para a tela mostrar "x de N" no menu, no Dashboard, na Equipe e na Assinatura.
- **Saídas:** exceção "O CRQ permite ser responsável técnico de até N empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.", mostrada no aviso da tela; o Dashboard ("Empresas com RT x de N") e o menu mostram o uso.
- **Exceções:** RTs `expired` ou `canceled` e RT sem responsável (`user_id` nulo) não contam. Baixar N não apaga nada nem trava a edição das RTs existentes (editar sem mudar status, responsável ou cliente não é conferido): só barra RT nova ou troca de empresa/responsável.
- **Criticidade:** Alta.
- **Impacto Financeiro:** evita exposição a irregularidade por excesso de RTs; como não depende do plano, não é motivo de upgrade.
- **Impacto Operacional:** define a capacidade máxima do profissional em empresas simultâneas.
- **Impacto Regulatório:** aderência à regra do CRQ (a confirmação de que vale igual em todos os CRQs regionais está em aberto, §19).
- **Evidência:** `supabase/migrations/20261210090100_regra_crq.sql` (trigger `rt_crq_limit`, tabela `platform_settings`, funções `crq_max_active_rts()` e `meus_limites()`); `src/lib/portal.ts` (`empresasComRt`); `src/components/gestao-planos.tsx` (painel Regra do CRQ). **Histórico:** a trigger `enforce_active_rt_limit` (migration `20261208090000`) contava RTs por químico com o número vindo do plano (`plan_limits.rts_per_chemist`); foi removida e o campo saiu de `plan_limits` e `tenants`.

### RN-002 — Alerta automático de comunicação ao CRQ
- **Objetivo:** garantir a comunicação obrigatória ao CRQ ao iniciar/encerrar RT.
- **Descrição:** ao criar uma RT ou ao cancelá-la, o sistema cria um alerta `comunicacao_pendente`.
- **Gatilho:** `INSERT` de RT ou `UPDATE` de status para `canceled` (vindo de outro status).
- **Entradas:** `tenant_id`, `rt_id`, `status`.
- **Condições:** operação de inserção ou transição para `canceled`.
- **Processamento:** a trigger `create_rt_communication_alert` insere o alerta com prazo de ~24h.
- **Saídas:** alerta "Comunicação ao CRQ pendente".
- **Exceções:** demais transições de status não disparam o alerta.
- **Criticidade:** Alta.
- **Impacto Financeiro:** evita multa por omissão de comunicação.
- **Impacto Operacional:** elimina o esquecimento manual.
- **Impacto Regulatório:** cumpre obrigação legal perante o CRQ.
- **Evidência:** `create_rt_communication_alert` / trigger `create_communication_alert`.

### RN-003 — Alertas de vencimento (30 e 7 dias)
- **Objetivo:** antecipar o vencimento da vigência da RT.
- **Descrição:** o sistema sinaliza a aproximação do fim da vigência aos 30 e aos 7 dias.
- **Gatilho:** proximidade da `end_date` da RT.
- **Entradas:** `end_date`, `type` do alerta.
- **Condições:** faltam 30 ou 7 dias para o vencimento.
- **Processamento:** alertas `vencimento_30` e `vencimento_7` classificados por severidade na UI.
- **Saídas:** alerta de atenção (30d) e alerta crítico (7d).
- **Exceções:** RTs já vencidas/canceladas.
- **Criticidade:** Alta.
- **Impacto Financeiro:** evita perda de prazo e autuação.
- **Impacto Operacional:** direciona a renovação a tempo.
- **Impacto Regulatório:** mantém a RT vigente.
- **Evidência:** os tipos `vencimento_30`/`vencimento_7` e a função `alertLevel` (severidade) existem em `src/lib/mappers.ts`, mas **não há nenhum mecanismo de backend que gere esses alertas**. Em `supabase/migrations/20260610085000_rtquimica_schema.sql` só existem duas triggers de alerta: `enforce_active_rt_limit` (RN-001) e `create_rt_communication_alert` (RN-002, que só insere `comunicacao_pendente` em `INSERT`/cancelamento de RT) — não há trigger, `pg_cron` nem edge function que insira `vencimento_30`/`vencimento_7` em `public.alerts` (confirmado por busca em `supabase/migrations/*.sql` por `cron`/`pg_cron`/"edge function": nenhuma ocorrência). O único cálculo de proximidade de vencimento é `daysUntil()` em `src/lib/format.ts`, usado apenas client-side em `src/components/pages.tsx` (`Dashboard`) para exibir contadores/ordenar renovações — roda sob demanda, só quando o usuário abre o Dashboard, e **não persiste nenhum registro em `alerts`**. **Pendência real:** não é "falta canal externo (e-mail/push) para um alerta que já existe internamente" — é que **o alerta em si (o registro `vencimento_30`/`vencimento_7`) nunca é gerado**, nem internamente. Ver questão em aberto correspondente em §19 e leitura complementar em `docs/ANALISE_VIABILIDADE_VISAO_DE_PRODUTO.md`.

### RN-004 — Severidade dos alertas
- **Objetivo:** priorizar a atenção do usuário por criticidade.
- **Descrição:** cada tipo de alerta recebe um nível visual.
- **Gatilho:** renderização do alerta na UI.
- **Entradas:** `type` do alerta.
- **Condições:** mapeamento por tipo.
- **Processamento:** `vencimento_7` → `danger`; `vencimento_30` e `comunicacao_pendente` → `warning`; `renovacao` → `success`; demais → `info`.
- **Saídas:** cor/ícone correspondentes.
- **Exceções:** nenhuma.
- **Criticidade:** Média.
- **Impacto Financeiro:** indireto (reduz risco de ignorar o crítico).
- **Impacto Operacional:** melhora a triagem de prazos.
- **Impacto Regulatório:** indireto.
- **Evidência:** função `alertLevel` em `src/lib/mappers.ts`.

### RN-005 — Tipos de documento
- **Objetivo:** padronizar os documentos que formalizam a RT.
- **Descrição:** documentos aceitos são `TRT`, `ART`, `CRT` e `other`.
- **Gatilho:** cadastro de RT ou documento.
- **Entradas:** `document_type`.
- **Condições:** valor pertencente ao enum.
- **Processamento:** validação pelo enum `document_type`.
- **Saídas:** RT/documento classificado.
- **Exceções:** valores fora do enum são rejeitados.
- **Criticidade:** Média.
- **Impacto Financeiro:** indireto.
- **Impacto Operacional:** padroniza relatórios.
- **Impacto Regulatório:** aderência ao domínio do CRQ.
- **Evidência:** `create type public.document_type as enum ('TRT','ART','CRT','other')`.

### RN-006 — Status da RT
- **Objetivo:** governar o ciclo de vida da RT e as métricas.
- **Descrição:** status possíveis: `active`, `pending`, `expired`, `canceled`.
- **Gatilho:** criação/atualização da RT.
- **Entradas:** `status`.
- **Condições:** valor pertencente ao enum `rt_status`.
- **Processamento:** `active` e `pending` contam para a regra do CRQ (RN-001). Desde 08/12/2026 o status segue a comunicação do início ao CRQ (gatilho `a_sincronizar_status_rt`, migration `20261208090000`): início comunicado = `active`, não comunicado = `pending`. Comunicar deixa Ativa; desfazer a comunicação volta para Pendente. O cadastro tem a opção "O início desta RT já foi comunicado ao CRQ" (RT em andamento): nasce Ativa e sem o alerta de 24 h da RN-002.
- **Editar RT** (menu ⋮ "Editar RT", regras em `src/lib/edicao-rt.ts`): antes da comunicação, tudo livre e sem registro; depois, observações livres e os demais campos com registro automático no diário (antes → depois); empresa, CNPJ e regional pedem a confirmação "O CRQ foi comunicado com os dados antigos"; mudar a data de início mostra aviso. RT encerrada só muda observações. Editar não muda status nem responsável.
- **Desfazer encerramento** (menu ⋮ ou arrastar no quadro do CRQ): só enquanto o encerramento não foi comunicado ao CRQ; respeita a regra do CRQ (RN-001), volta Ativa ou Pendente conforme o início, fecha o alerta do encerramento e registra no diário. Encerramento já comunicado não volta: cadastra-se nova RT.
- **CNPJ:** inválido barra o cadastro; o CNPJ alfanumérico da Receita (julho/2026) é aceito. Consulta à Receita fora do ar ou "não achado" não barra.
- **Saídas:** status mapeado para a UI (Ativa/Pendente/Vencida/Cancelada).
- **Exceções:** vigência antes do início é recusada (formulário e check `technical_responsibilities_vigencia_apos_inicio`).
- **Criticidade:** Média.
- **Impacto Financeiro:** indireto.
- **Impacto Operacional:** governa capacidade e métricas.
- **Impacto Regulatório:** reflete a situação da RT.
- **Evidência:** enum `rt_status` e mapeamento `statusToUi` em `src/lib/mappers.ts`.

### RN-007 — Isolamento multi-tenant
- **Objetivo:** garantir sigilo e conformidade entre workspaces.
- **Descrição:** cada usuário só acessa dados do próprio tenant (exceto `superadmin`).
- **Gatilho:** qualquer consulta/escrita nas tabelas do tenant.
- **Entradas:** `tenant_id` do usuário autenticado.
- **Condições:** `tenant_id = current_user_tenant()` ou papel `superadmin`.
- **Processamento:** RLS habilitado em todas as tabelas com policies de isolamento.
- **Saídas:** apenas dados do próprio workspace.
- **Exceções:** `superadmin` tem visão global.
- **Criticidade:** Alta.
- **Impacto Financeiro:** indireto (risco de vazamento/quebra de confiança).
- **Impacto Operacional:** viabiliza o modelo multi-tenant.
- **Impacto Regulatório:** LGPD e sigilo profissional.
- **Evidência:** `enable row level security`, funções `current_user_tenant`/`current_user_role` e policies "Tenant isolation *".

### RN-008 — Diário técnico auditável
- **Objetivo:** manter prova de diligência da atuação técnica.
- **Descrição:** cada ação é datada, vinculada à RT/empresa e pode ter anexos.
- **Gatilho:** registro de ação técnica.
- **Entradas:** `category`, `description`, `action_date`, `attachments`.
- **Condições:** categoria válida (visita/coleta/analise/laudo/orientacao/outro).
- **Processamento:** persistência em `technical_actions` com contagem de evidências.
- **Saídas:** timeline auditável por empresa.
- **Exceções:** nenhuma.
- **Criticidade:** Alta.
- **Impacto Financeiro:** reduz custo de defesa em fiscalização.
- **Impacto Operacional:** organiza o histórico de atuação.
- **Impacto Regulatório:** prova de diligência.
- **Evidência:** tabela `technical_actions`; `categoryToUi`/`mapAction` em `src/lib/mappers.ts`.

### RN-009 — Conformidade por checklist
- **Objetivo:** medir e direcionar a regularização por empresa.
- **Descrição:** cada RT tem um checklist com progresso de 0 a 100%.
- **Gatilho:** atualização de itens do checklist.
- **Entradas:** `items`, `progress`.
- **Condições:** `progress` entre 0 e 100; um checklist por RT.
- **Processamento:** cálculo do progresso e status.
- **Saídas:** score de conformidade e próximos passos.
- **Exceções:** nenhuma.
- **Criticidade:** Média.
- **Impacto Financeiro:** indireto (reduz risco).
- **Impacto Operacional:** direciona a ação de regularização.
- **Impacto Regulatório:** aproxima a empresa da conformidade.
- **Evidência:** tabela `checklists` com `check (progress between 0 and 100)` e `unique (rt_id)`.

### RN-010 — POPs globais vs. do workspace
- **Objetivo:** oferecer procedimentos padronizados e personalizáveis.
- **Descrição:** POPs com `tenant_id` nulo são globais (visíveis a todos); os demais pertencem ao tenant.
- **Gatilho:** consulta/uso de POPs.
- **Entradas:** `tenant_id` do POP.
- **Condições:** `tenant_id is null` (global) ou igual ao do usuário (do workspace).
- **Processamento:** policies de leitura para globais e isolamento para os do tenant.
- **Saídas:** biblioteca combinada de POPs.
- **Exceções:** `superadmin` gerencia todos.
- **Criticidade:** Baixa.
- **Impacto Financeiro:** indireto.
- **Impacto Operacional:** acelera onboarding e padronização.
- **Impacto Regulatório:** indireto.
- **Evidência:** tabela `sop_templates` e policy "Global templates are readable by all".

### RN-011 — Armazenamento privado por workspace
- **Objetivo:** garantir sigilo dos documentos.
- **Descrição:** documentos ficam em bucket privado, acessíveis apenas dentro da pasta do tenant.
- **Gatilho:** upload/leitura de arquivo.
- **Entradas:** `bucket_id`, caminho do arquivo.
- **Condições:** primeira pasta do caminho = `current_user_tenant()`.
- **Processamento:** policies de storage por pasta de tenant.
- **Saídas:** acesso restrito ao próprio workspace.
- **Exceções:** nenhuma (bucket não é público).
- **Criticidade:** Alta.
- **Impacto Financeiro:** indireto (risco de vazamento).
- **Impacto Operacional:** organiza documentos por cliente.
- **Impacto Regulatório:** LGPD e sigilo.
- **Evidência:** bucket `documentos` (`public: false`) e policies `storage_user_folder_*`.

### RN-012 — Planos e trial
- **Objetivo:** monetizar via assinatura com conversão de baixo atrito.
- **Descrição:** planos `basic`, `pro`, `enterprise` e `custom` (personalizado, sob consulta); novos workspaces iniciam em `basic`; trial de 7 dias sem cartão. **O limite do plano é só de dois itens:** químicos no escritório e pedidos à IA por químico no mês (nulo = sem limite). **Clientes e projetos não têm limite em nenhum plano, e o número de empresas com RT não é do plano (é a regra do CRQ, RN-001).** Os limites de cada plano ficam em `plan_limits`, editáveis pela gestão (aba Planos); o `custom` guarda os seus em `tenants`.
- **Gatilho:** criação/atualização do tenant; edição dos limites na gestão.
- **Entradas:** `plan`, limites de químicos e de pedidos à IA.
- **Condições:** valor pertencente ao enum `plan_type`.
- **Processamento:** default `basic` no provisionamento; trial gerido no go-to-market; `limites_do_escritorio()` e `meus_limites()` devolvem plano, pedidos à IA, químicos, cobrança manual e N da regra do CRQ (migration `20261210090100_regra_crq.sql`).
- **Saídas:** tenant com plano associado.
- **Exceções:** nenhuma.
- **Criticidade:** Média.
- **Impacto Financeiro:** direto (receita recorrente).
- **Impacto Operacional:** define pacotes de valor.
- **Impacto Regulatório:** nenhum.
- **Evidência:** enum `plan_type` (+ `custom`, migration `20261209110000`); tabela `plan_limits` (migration `20261209110100`, campo de RTs removido em `20261210090100`); default `'basic'` em `tenants`/`handle_new_user`; trial em `docs/HANDOFF_FRONTEND.md`. **Nota:** a duração do trial (7 dias) é regra comercial documentada, ainda não codificada no schema.

### RN-013 — Provisionamento automático de workspace
- **Objetivo:** onboarding sem fricção.
- **Descrição:** ao criar conta, um workspace é provisionado e o usuário vira `tenant_admin`.
- **Gatilho:** inserção de usuário em `auth.users`.
- **Entradas:** metadados do cadastro (nome, CRQ, role, tenant_id opcional).
- **Condições:** se não houver `tenant_id` nos metadados, cria novo tenant; caso contrário, vincula ao existente (convite).
- **Processamento:** trigger `handle_new_user` cria tenant (plano `basic`) e o perfil.
- **Saídas:** workspace + perfil admin prontos.
- **Exceções:** convites com `tenant_id` não criam novo workspace.
- **Criticidade:** Alta.
- **Impacto Financeiro:** melhora conversão (ativação imediata).
- **Impacto Operacional:** elimina passos manuais.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `handle_new_user` / trigger `on_auth_user_created`.

### RN-014 — Papéis e controle de acesso (RBAC)
- **Objetivo:** definir o que cada papel vê e faz.
- **Descrição:** papéis `superadmin`, `tenant_admin`, `tenant_member`, `tenant_external_client`.
- **Gatilho:** autenticação e renderização de telas/permissões.
- **Entradas:** `role` do perfil.
- **Condições:** papel do usuário autenticado.
- **Processamento:** policies e visibilidade condicional na UI (ex.: aba Administração para `superadmin`/`tenant_admin`).
- **Saídas:** acesso e visibilidade conforme papel.
- **Exceções:** `superadmin` sobrepõe o isolamento.
- **Criticidade:** Alta.
- **Impacto Financeiro:** indireto.
- **Impacto Operacional:** governa colaboração e segurança.
- **Impacto Regulatório:** sigilo e segregação de acesso.
- **Evidência:** enum `app_role`; policies por papel; visibilidade condicional descrita em `docs/CONHECIMENTO.md` e `docs/HANDOFF_FRONTEND.md`.

### RN-015 — Cliente como centro do cadastro
- **Objetivo:** organizar tudo o que o químico faz por empresa ou pessoa atendida e ligar a RT ao cadastro correto.
- **Descrição:** cliente é a empresa (CNPJ, inclusive o alfanumérico) ou a pessoa (CPF) que o químico atende; também existe cliente sem documento (RT antiga sem documento aproveitável). RT, projetos, histórico (diário técnico), documentos e lançamentos financeiros penduram no cliente. O documento é único por escritório. **Não há limite de clientes em nenhum plano.**
- **Gatilho:** cadastro de cliente; cadastro ou edição de RT; registro de diário, documento ou lançamento financeiro.
- **Entradas:** documento (só letras e dígitos, em maiúsculas), nome, dados de contato e atividade; `client_id` ou CNPJ da RT.
- **Condições:** o cliente tem de ser do mesmo escritório; com documento, `document_kind` é `cnpj` ou `cpf`; sem documento, `none`.
- **Processamento:** a trigger `link_rt_client` liga a RT ao cliente: com `client_id`, copia nome e documento do cliente para a RT (as colunas `company_*` da RT continuam existindo como cópia); só com o CNPJ, acha o cliente pelo documento ou cria um novo, e ao editar o CNPJ religa. A `fill_client_from_rt` completa o cliente do diário, dos documentos e dos lançamentos pela RT ou pelo projeto e barra cliente de outro escritório.
- **Saídas:** ficha do cliente com as abas Resumo, RT, Projetos, Histórico, Documentos e IA do cliente; busca geral acha clientes.
- **Exceções:** erro "Cliente não encontrado neste escritório." ou "O projeto é de outro cliente."; cliente com RT não pode ser excluído (`on delete restrict`); excluir cliente sem RT apaga seus projetos, histórico e documentos (`on delete cascade`).
- **Criticidade:** Alta.
- **Impacto Financeiro:** base da visão de renda por cliente (RN-021).
- **Impacto Operacional:** elimina o texto digitado da empresa em cada RT e mantém um cadastro único.
- **Impacto Regulatório:** a empresa do cliente é a unidade de contagem da regra do CRQ (RN-001).
- **Evidência:** `supabase/migrations/20261210090000_clientes.sql` (tabela `clients`, `normalize_document`, `link_rt_client`, `fill_client_from_rt`); `src/components/clientes.tsx`.

### RN-016 — Projeto avulso (renda variável) e % concluído
- **Objetivo:** controlar os serviços avulsos do químico consultor (licença sanitária, AFE Anvisa, parecer técnico, elaboração de FDS, água de poço, piscina e outros) por cliente.
- **Descrição:** projeto é um serviço do catálogo, da plataforma ou do próprio escritório, para um cliente, com responsável, título, valor combinado e observação de cobrança (opcionais), início e prazo. Status `active`, `done` ou `canceled`. A RT não é um tipo de projeto: tem regras próprias (RN-001, RN-002, RN-006). **Não há limite de projetos em nenhum plano.** O **% concluído** é calculado (etapas concluídas ÷ total, arredondado; sem etapas = 0%; todas as etapas pesam igual) e a situação exibida é Em andamento, Travado, Atrasado (prazo vencido), Concluído ou Cancelado. Nada disso é digitado.
- **Gatilho:** criação ou edição de projeto ou de etapa.
- **Entradas:** cliente, serviço, título, etapas, datas e valor.
- **Condições:** cliente do mesmo escritório; serviço da plataforma ou do mesmo escritório.
- **Processamento:** a trigger `check_project` valida cliente e serviço, marca `done_at` e `canceled_at`; o cálculo de % e situação está em `src/lib/portal.ts`.
- **Saídas:** lista de projetos por situação e serviço, ficha com etapas, histórico e documentos do projeto; Dashboard com renda variável em andamento, projetos travados e etapas da semana (prazos até 7 dias e vencidos).
- **Exceções:** "Cliente não encontrado neste escritório."; "Serviço não encontrado no catálogo."; cancelar é sempre possível e a data fica registrada; projeto concluído ou cancelado pode ser reaberto.
- **Criticidade:** Alta.
- **Impacto Financeiro:** projetos são a renda variável do consultor (RN-021).
- **Impacto Operacional:** substitui o controle por anotações soltas.
- **Impacto Regulatório:** nenhum; a plataforma não afirma etapas regulatórias.
- **Evidência:** `supabase/migrations/20261210090200_projetos.sql` (tabelas `service_types`, `projects`, gatilho `check_project`; catálogo inicial da plataforma de sete serviços); `src/lib/portal.ts`; `src/components/projetos.tsx`; `src/components/pages.tsx` (Dashboard).

### RN-017 — Etapas montadas pelo químico e trava com motivo
- **Objetivo:** mostrar onde cada projeto parou e por quê, sem a plataforma inventar o roteiro do serviço.
- **Descrição:** as etapas de cada projeto são montadas **pelo químico** (a plataforma não traz etapas prontas de AFE, licença ou outro serviço). Cada etapa tem posição, nome, prazo opcional e status `todo`, `doing`, `blocked` ou `done`. **Travar uma etapa exige informar o motivo.** O projeto é "travado" quando tem uma etapa travada; a tela mostra em que etapa parou, o motivo e desde quando, e o motivo alimenta a IA do cliente.
- **Gatilho:** criação ou edição de etapa (marcar, travar, destravar, renomear, reordenar).
- **Entradas:** nome, status, prazo, motivo da trava.
- **Condições:** etapa com status `blocked` precisa de motivo preenchido.
- **Processamento:** a constraint `project_stages_travada_tem_motivo` impede trava sem motivo; a trigger `check_project_stage` confere que a etapa é do escritório do projeto, grava `blocked_at` e `done_at` e limpa motivo e data ao destravar.
- **Saídas:** etapa travada visível na lista de projetos, na ficha, no Dashboard (Projetos travados) e no contexto da IA.
- **Exceções:** "Projeto não encontrado neste escritório."; etapa sem motivo é recusada pelo banco.
- **Criticidade:** Alta.
- **Impacto Financeiro:** projeto travado é receita variável parada.
- **Impacto Operacional:** dá visibilidade do gargalo (a maior dor relatada pelo químico consultor).
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210090200_projetos.sql` (`project_stages`, constraint e `check_project_stage`); `src/components/projetos.tsx` (modal "Travar etapa").

### RN-018 — Conclusão do projeto só com todas as etapas feitas
- **Objetivo:** impedir projeto marcado como concluído com etapa pendente.
- **Descrição:** um projeto só passa a `done` se todas as suas etapas estiverem `done`. Ao concluir, grava a data de conclusão; ao reabrir, limpa.
- **Gatilho:** mudança de status do projeto para `done`.
- **Entradas:** status do projeto e das etapas.
- **Condições:** existe etapa com status diferente de `done`.
- **Processamento:** a trigger `check_project` conta as etapas pendentes e recusa a conclusão. A tela só habilita "Concluir projeto" quando há ao menos uma etapa e todas estão feitas.
- **Saídas:** exceção "Ainda há N etapa(s) para concluir. Conclua todas as etapas antes de concluir o projeto."
- **Exceções:** cancelar não exige etapas feitas. O banco aceita concluir projeto sem nenhuma etapa; a tela não oferece essa saída.
- **Criticidade:** Média.
- **Impacto Financeiro:** indireto (projeto concluído com pendência distorce a renda realizada).
- **Impacto Operacional:** garante histórico fiel do que foi entregue.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210090200_projetos.sql` (`check_project`); `src/lib/portal.ts` (`podeConcluir`).

### RN-019 — Modelo de etapas do serviço
- **Objetivo:** evitar remontar as mesmas etapas a cada projeto do mesmo serviço.
- **Descrição:** o químico pode guardar as etapas de um projeto como **modelo do serviço**. No próximo projeto do mesmo serviço, as etapas já vêm preenchidas e ele edita. Cada escritório tem um modelo por serviço. Existe espaço para um modelo padrão da plataforma (`tenant_id` nulo), usado quando o escritório não tem o seu, que o superadmin cadastra em **Gestão → Serviços** (etapas padrão, uma por linha). Nenhum modelo padrão vem cadastrado: as etapas típicas aguardam a validação do químico consultor.
- **Gatilho:** "Guardar estas etapas como modelo" na criação do projeto ou "Salvar etapas como modelo do serviço" no menu da ficha; criação de projeto.
- **Entradas:** serviço e lista de nomes de etapas (de 1 a 40).
- **Condições:** modelo do escritório tem prioridade sobre o da plataforma.
- **Processamento:** grava ou atualiza `service_stage_templates` do escritório; a criação de projeto lê o modelo e preenche as etapas editáveis.
- **Saídas:** projeto novo já com as etapas do modelo.
- **Exceções:** sem modelo, o químico escreve as etapas dele.
- **Criticidade:** Baixa.
- **Impacto Financeiro:** indireto (ganho de produtividade).
- **Impacto Operacional:** padroniza o roteiro de cada serviço no escritório.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210090200_projetos.sql` (`service_stage_templates`); `src/lib/portal-dados.ts`; `src/components/projetos.tsx` (`ProjetoModal`).

### RN-020 — IA do cliente e da carteira
- **Objetivo:** responder ao químico "em que etapa está?", "o que falta?" e "o que fiz neste cliente?" com base nos dados dele.
- **Descrição:** a IA do cliente (`cliente_conversar`) conhece um cliente (dados, RTs, projetos com etapas e bloqueios, histórico recente, documentos, financeiro); a IA da carteira (`carteira_conversar`) responde sobre todos os clientes e projetos do químico. **A conversa é pessoal: cada químico lê e apaga só a sua**, e fica salva por cliente. A IA só usa os dados fornecidos e não inventa etapas, datas, valores, normas, prazos legais nem exigências de órgãos; quando não sabe, diz que não sabe. Cada pedido conta no limite mensal de pedidos à IA do plano (RN-012); resposta que falha ou vem fora do formato não conta.
- **Gatilho:** pergunta na aba "IA do cliente" ou na IA da carteira (lista de Projetos).
- **Entradas:** `client_id` (ausente na carteira) e a pergunta; o navegador não manda contexto.
- **Condições:** químico autenticado e dentro dos limites mensal e por minuto de pedidos.
- **Processamento:** a função `ia` (`prepararConversa`) monta o contexto no servidor a partir do escritório do químico, trata os dados como informação e não como instrução, usa as últimas mensagens da conversa e grava pergunta e resposta em `ai_messages` com a chave de serviço. Prompt e modelo ficam configuráveis na aba IA da gestão.
- **Saídas:** resposta exibida na conversa e salva.
- **Exceções:** "Você usou todos os pedidos à IA deste mês."; "Muitos pedidos seguidos. Espere um minuto e tente de novo."
- **Criticidade:** Média.
- **Impacto Financeiro:** custo variável por pedido, controlado pelo limite do plano.
- **Impacto Operacional:** substitui o agente de IA genérico montado à mão por cliente.
- **Impacto Regulatório:** a IA não afirma regra regulatória; o químico segue responsável pela decisão.
- **Evidência:** `supabase/migrations/20261210090300_ia_cliente.sql` (`ai_messages`, operações em `ai_operation_settings`); `supabase/functions/_shared/ia-cliente.ts`; `supabase/functions/ia/index.ts` (`prepararConversa`); `src/components/conversa-ia.tsx`.

### RN-021 — Honorário fixo × variável
- **Objetivo:** mostrar ao químico quanto da renda vem da RT (fixa) e quanto vem de projetos (variável).
- **Descrição:** a RT guarda o **honorário mensal** (opcional, não negativo): a renda fixa. O projeto guarda o **valor combinado** (opcional): a renda variável. No Financeiro, o lançamento de receita aponta o cliente e, a escolher, a RT (renda fixa), um projeto (renda variável) ou nenhum dos dois (avulsa). O Dashboard mostra a **renda fixa por mês** (soma dos honorários das RTs **ativas**; RT pendente não entra), as RTs sem honorário informado e a **renda variável em andamento** (valor combinado dos projetos em andamento). O Financeiro mostra "Recebido no ano" separado em RT (fixa), projetos (variável) e avulsa. São valores de acompanhamento: o produto não emite nota nem cobra.
- **Gatilho:** cadastro de RT, projeto ou lançamento; abertura do Dashboard ou do Financeiro.
- **Entradas:** honorário mensal da RT, valor do projeto, lançamentos com cliente, RT e projeto.
- **Condições:** valores em centavos, não negativos; lançamento com projeto tem de ser do mesmo cliente do projeto.
- **Processamento:** `resumoRenda` em `src/lib/portal.ts` para o Dashboard; classificação por vínculo no Financeiro; `fill_client_from_rt` completa o cliente e barra projeto de outro cliente ("O projeto é de outro cliente.").
- **Saídas:** cartões de renda fixa e variável no Dashboard e na ficha do cliente; linha "Recebido no ano" no Financeiro.
- **Exceções:** RT ou projeto sem valor informado não entra na soma.
- **Criticidade:** Média.
- **Impacto Financeiro:** apoio à decisão sobre qual frente crescer; não movimenta dinheiro.
- **Impacto Operacional:** dispensa planilha paralela de honorários.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210090000_clientes.sql` (`monthly_fee_cents`, `client_id` em `financial_entries`); `supabase/migrations/20261210090200_projetos.sql` (`price_cents`, `project_id`); `src/lib/portal.ts`; `src/components/financeiro.tsx`; `src/components/pages.tsx`.

### Tabela-resumo das Regras de Negócio

| ID | Nome | Área | Criticidade |
|---|---|---|---|
| RN-001 | Regra do CRQ: até 6 empresas com RT em vigor por químico | Regulatória / Capacidade | Alta |
| RN-002 | Alerta automático de comunicação ao CRQ | Regulatória / Alertas | Alta |
| RN-003 | Alertas de vencimento (30 e 7 dias) | Alertas | Alta |
| RN-004 | Severidade dos alertas | Experiência / Alertas | Média |
| RN-005 | Tipos de documento | Domínio | Média |
| RN-006 | Status da RT | Domínio / Métricas | Média |
| RN-007 | Isolamento multi-tenant | Segurança | Alta |
| RN-008 | Diário técnico auditável | Compliance | Alta |
| RN-009 | Conformidade por checklist | Compliance | Média |
| RN-010 | POPs globais vs. do workspace | Conteúdo | Baixa |
| RN-011 | Armazenamento privado por workspace | Segurança | Alta |
| RN-012 | Planos e trial | Monetização | Média |
| RN-013 | Provisionamento automático de workspace | Onboarding | Alta |
| RN-014 | Papéis e controle de acesso (RBAC) | Segurança | Alta |
| RN-015 | Cliente como centro do cadastro | Domínio / Cadastro | Alta |
| RN-016 | Projeto avulso (renda variável) e % concluído | Domínio / Projetos | Alta |
| RN-017 | Etapas montadas pelo químico e trava com motivo | Domínio / Projetos | Alta |
| RN-018 | Conclusão do projeto só com todas as etapas feitas | Domínio / Projetos | Média |
| RN-019 | Modelo de etapas do serviço | Produtividade | Baixa |
| RN-020 | IA do cliente e da carteira | Inteligência / Custo | Média |
| RN-021 | Honorário fixo × variável | Financeiro / Métricas | Média |

---

## 16. Papéis e Permissões

| Papel | Responsabilidade | Permissões |
|---|---|---|
| `superadmin` | Dono do SaaS | Visão global de todos os tenants, métricas e receita; sobrepõe o isolamento. Único que altera a regra do CRQ (RN-001), os limites dos planos e o catálogo/modelos da plataforma. |
| `tenant_admin` | Contratante principal do workspace | Gerencia workspace, assinatura e membros; acesso à Administração. |
| `tenant_member` | Químico atuante | Registra RTs, ações e conformidade; vê e edita os clientes e projetos do escritório e conversa com a IA (cada um vê só as próprias conversas); sem privilégios administrativos. |
| `tenant_external_client` | Empresa contratante | Somente leitura de um portal de acompanhamento. |

---

## 17. Métricas de Sucesso (KPIs)

- **North Star:** % de prazos de RT cumpridos no prazo (meta > 98%).
- **Operacionais:**
  - Ativação: % de novos usuários que cadastram a 1ª RT em ≤ 24h.
  - Engajamento: nº médio de ações técnicas registradas / RT / mês.
  - Proatividade eficaz: % de alertas críticos resolvidos antes do vencimento.
- **Financeiras:**
  - Conversão trial→pago > 25%.
  - Churn mensal < 4%; retenção de logo > 90%.
  - Expansão para assessorias (workspaces com múltiplos membros).
- **de Produto:**
  - NPS > 50.
  - % de RTs com checklist de conformidade ≥ 80%.
- **Metas de referência:** North Star > 98%; conversão > 25%; churn < 4%; NPS > 50.

---

## 18. Decisões de Produto

| Decisão | Justificativa | Impacto |
|---|---|---|
| Priorizar o núcleo (RT + alertas + diário) como MVP | É onde está a proposta de valor e a disposição a pagar | Foco de investimento e go-to-market |
| Aplicar a regra do CRQ (até 6 empresas com RT por químico) no banco (trigger) | Garantir a regra de forma inviolável | Segurança regulatória |
| Separar a regra do CRQ do limite do plano (10/12/2026) | Número de empresas com RT é regra regulatória, igual para todos; o plano deixa de vender "mais RTs" e limita só químicos no escritório e pedidos à IA | RN-001 e RN-012 mudam; o plano Personalizado não pode prometer mais RTs por químico |
| Clientes e projetos sem limite em nenhum plano (10/12/2026) | Não penalizar o consultor que cresce a carteira; custo real está na IA e na equipe | Monetização por químicos e pedidos à IA |
| O químico monta as etapas dos projetos; a plataforma não traz etapas de AFE, licença etc. (10/12/2026) | Não afirmar etapa regulatória sem validação; o modelo vira padrão só depois de validado com o químico consultor | RN-016, RN-017, RN-019; modelos padrão da plataforma ficam para depois |
| Reposicionar o produto como portal do químico consultor, com projetos e IA por cliente (10/12/2026) | A RT é só uma das frentes de renda do consultor; projetos avulsos e controle por etapas são a dor mais forte | Nova camada de valor (§13.8 a §13.10); landing e SEO ainda com texto de RT |
| Isolamento por RLS em todas as tabelas | Confiança e conformidade (LGPD/sigilo) | Base do modelo multi-tenant |
| Adotar Supabase remoto como ambiente de referência | Simplificar operação e validação (12/07/2026) | Fluxo local via CLI abandonado; projeto remoto ainda não criado/linkado (pendente — RTQ-4) |
| Provisionar workspace automaticamente no cadastro | Reduzir atrito de onboarding | Melhora ativação |
| Trial de 7 dias sem cartão | Aumentar conversão de topo de funil | Estratégia de monetização |
| Priorizar o Kit de Defesa em Fiscalização (§13.7) como reforço/refinamento do investimento em relatório PDF (20/07/2026) | É o maior diferencial ainda não explorado: converte dados já coletados (diário, checklist, comunicações ao CRQ) em prova de diligência pronta para uso em fiscalização — mais afiado que um PDF genérico | Reordena a fila de investimento: o Kit de Defesa passa a competir por prioridade com a camada de notificações externas (e-mail/push) na Fase 1 (ver §21/§23); formato ainda precisa de validação jurídica com especialista do CRQ (ver §19) |

---

## 19. Questões em Aberto

| Pergunta | Responsável | Próximo Passo |
|---|---|---|
| O formato do Kit de Defesa em Fiscalização (§13.7) tem valor jurídico/probatório real perante uma fiscalização do CRQ? | Produto + especialista jurídico/CRQ | Validar o formato do export com um especialista do CRQ antes de posicionar o kit como "prova" — sem essa validação, vira apenas um PDF bem formatado, sem força probatória |
| Qual provedor de e-mail/push para as notificações externas? | Produto + Engenharia | Avaliar opções e custo |
| Como implementar o disparo automático dos alertas de vencimento (RN-003)? Hoje **não existe geração alguma do registro `vencimento_30`/`vencimento_7`** — nem trigger, nem `pg_cron`, nem edge function no backend; o único cálculo (`daysUntil()`) é client-side, sob demanda, só quando o usuário abre o Dashboard, e não persiste nada em `alerts` (evidência em RN-003). A lacuna é mais fundamental do que "falta canal externo (e-mail/push)": falta o próprio motor de disparo temporal interno. | Engenharia | Definir e implementar o mecanismo de disparo (cron/edge function) que insira os registros em `alerts`; leitura complementar em `docs/ANALISE_VIABILIDADE_VISAO_DE_PRODUTO.md` |
| O limite de 6 empresas vale igual em todos os CRQs regionais? Uma empresa pode ter mais de um RT ao mesmo tempo? (Hoje: por químico, contando empresas distintas.) | Produto | Validar com o químico consultor e com os CRQs |
| Quais são os serviços e as etapas típicas de cada serviço (licença sanitária, AFE, parecer, FDS, água de poço, piscina)? Como se cobra um projeto (valor fechado, por etapa, por hora)? Há prazos e renovações a alertar? | Produto | Coletar com o químico consultor; as etapas viram modelo padrão da plataforma (RN-019) e exigem a aba de gestão do catálogo, ainda inexistente |
| Etapa vencida e projeto travado devem virar alerta gravado (notificação, agenda)? Hoje só aparecem no Dashboard. | Produto + Engenharia | Decidir e, se sim, estender `alerts` |
| A comunicação ao CRQ pode ser integrada/automatizada no futuro? | Produto | Investigar viabilidade regulatória |
| A duração do trial (7 dias) será codificada no schema? | Produto + Engenharia | Definir onde reforçar a regra comercial |
| Quando o projeto Supabase remoto (Cloud) será criado e linkado? | Engenharia | Executar `supabase link` + `db push` no remoto e revalidar RTQ-4 ponta a ponta |

---

## 20. Riscos e Mitigações

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| Usuário não confia os dados a um SaaS | Média | Alto | Isolamento por tenant (RN-007), storage privado (RN-011), comunicação clara de segurança |
| Notificações externas não chegam | Média | Alto | Camada de notificação confiável + alertas in-app como fallback; log de entrega |
| Regras do CRQ variam por regional | Média | Médio | Parametrização por regional; validar textos com especialista |
| Baixa adesão ao registro de ações | Média | Médio | Reduzir fricção (registro rápido + upload simples); reforçar o "porquê" (proteção) |
| Feature creep (inflar escopo) | Alta | Médio | Congelar o núcleo como MVP; roadmap disciplinado |
| Dependência de fornecedor (Supabase) | Baixa | Médio | Padrões abertos (Postgres) e portabilidade de dados |
| Etapas e serviços sem validação do químico consultor | Média | Médio | A plataforma não traz etapas prontas; o químico monta; modelos padrão só após validação (RN-017, RN-019) |
| IA responder algo incorreto sobre o cliente | Média | Alto | Contexto só com dados do escritório, instrução de não inventar norma/prazo, dado tratado como informação; decisão continua do químico (RN-020) |
| Texto de venda desalinhado com a regra do CRQ (plano Personalizado promete "mais RTs por químico") | Alta | Médio | Corrigir o texto da landing; a regra vale igual para todos (RN-001) |

---

## 21. Roadmap

### Fase 1 — MVP (núcleo comercializável)
- **Objetivos:** transformar a proposta de valor em produto vendável.
- **Funcionalidades:** gestão de RT (RN-001, RN-005, RN-006), alertas automáticos (RN-002, RN-003, RN-004), diário auditável (RN-008), isolamento/segurança (RN-007, RN-011, RN-014), provisionamento (RN-013), planos/trial (RN-012) + investimento em **geração de evidências em PDF, priorizando o Kit de Defesa em Fiscalização (§13.7 — proposta, pendente de validação jurídica)** como refinamento desse investimento, e **notificações externas (e-mail/push)** (reordenada para depois na fila, ver decisão de 20/07/2026 em §18).
- **Resultado Esperado:** MVP go-to-market com North Star e conversão trial→pago mensuráveis.

### Fase 2 — Expansão (colaboração e escala)
- **Objetivos:** atender assessorias e ampliar o valor colaborativo.
- **Funcionalidades:** múltiplos membros por workspace, portal do cliente aprimorado, POPs colaborativos (RN-010), conformidade avançada (RN-009). **Entregue em 10/12/2026 (portal do químico consultor):** clientes, projetos com etapas, honorário fixo × variável e IA do cliente e da carteira (RN-015 a RN-021). Também a aba **Serviços** na gestão (catálogo e etapas padrão). **Falta:** alertas gravados de etapa vencida e projeto travado, e o nome do produto (a landing e o SEO já falam com o químico consultor desde 10/12/2026).
- **Resultado Esperado:** crescimento da base via assessorias e maior retenção.

### Fase 3 — Escala (inteligência e integrações)
- **Objetivos:** diferenciação por inteligência e integrações.
- **Funcionalidades:** sugestões proativas de conformidade, integrações com CRQ/gov, analytics de risco.
- **Resultado Esperado:** liderança de mercado e barreiras de entrada.

---

## 22. Critérios de Sucesso

- North Star (prazos cumpridos no prazo) > 98% de forma sustentada.
- Conversão trial→pago > 25% e churn mensal < 4%.
- Ativação (1ª RT em ≤ 24h) consolidada como comportamento padrão.
- Adoção do diário técnico como rotina (média crescente de ações/RT/mês).
- Pelo menos uma prova social clara de "multa evitada" atribuível ao produto.

---

## 23. Pedido à Liderança

- **Decisão:** aprovar a Fase 1 (núcleo RT + alertas + diário) como MVP go-to-market.
- **Investimento:** liberar orçamento para a **geração de evidências em PDF**, priorizando dentro dela o **Kit de Defesa em Fiscalização** (§13.7 — proposta formalizada em 20/07/2026, ainda não implementada e pendente de validação com especialista do CRQ), e, na sequência, a **camada de notificações externas (e-mail/push)**.
- **Recursos:** alocar time de produto e engenharia para o núcleo e a parametrização por regional do CRQ.
- **Aprovações esperadas:** validação de duas métricas de sucesso (North Star + conversão trial→pago) como critério de continuidade do investimento.

---

## 24. Glossário

| Termo | Definição |
|---|---|
| RT | Responsabilidade Técnica — vínculo do profissional com uma empresa. |
| CRQ | Conselho Regional de Química — órgão fiscalizador. |
| TRT / ART / CRT | Tipos de documento que formalizam a RT. |
| Vigência | Período de validade do documento/RT (início → fim). |
| Comunicação ao CRQ | Obrigação de comunicar início/fim de RT (prazo ~24h) — gera alerta. |
| POP | Procedimento Operacional Padrão. |
| Tenant / Workspace | Espaço isolado de um cliente (autônomo ou assessoria). |
| Cliente | Empresa ou pessoa atendida pelo químico; a ficha reúne RT, projetos, histórico, documentos e IA (RN-015). |
| Projeto | Serviço avulso para um cliente (licença sanitária, AFE, parecer, FDS etc.), com etapas; é a renda variável (RN-016). |
| Etapa | Passo de um projeto, montado pelo químico; pode ficar travada, com motivo (RN-017). |
| Renda fixa × variável | Fixa: honorário mensal das RTs ativas. Variável: valor dos projetos avulsos (RN-021). |
| Regra do CRQ | Máximo de empresas com RT em vigor por químico (hoje 6), igual em todos os planos (RN-001). |
| RBAC | Controle de acesso baseado em papéis. |
| RLS | Row Level Security — isolamento de dados no Postgres por linha. |
| Trial | Período de teste gratuito (7 dias, sem cartão). |
| North Star | Métrica-guia do produto. |

---

## 25. Aprovações

| Nome | Cargo | Status |
|---|---|---|
| _(a definir)_ | Diretoria / Sponsor | Pendente |
| _(a definir)_ | Comitê de Produto | Pendente |
| _(a definir)_ | Liderança de Engenharia | Pendente |
| _(a definir)_ | Product Owner | Pendente |

---

## Changelog

| Data | Mudança |
|---|---|
| 10/12/2026 | **Portal do químico consultor** (curadoria de documentação, a partir das migrations `20261210090000` a `20261210090300` e do código de `src/` e `supabase/functions/`). **RN-001 reescrita:** deixa de ser limite do plano (RTs por químico, `enforce_active_rt_limit`, `plan_limits.rts_per_chemist`) e vira regra do CRQ por **empresas distintas**, igual em todos os planos, ajustável só pelo superadmin (`platform_settings.crq_max_active_rts`, trigger `rt_crq_limit`). **RN-012** passa a descrever que o plano limita só químicos e pedidos à IA. **Novas RN-015 a RN-021:** cliente, projeto e % concluído, etapas montadas pelo químico e trava com motivo, conclusão só com todas as etapas feitas, modelo de etapas do serviço, IA do cliente e da carteira, honorário fixo × variável. Ajustados §1, §9, §10, §13 (novos 13.8 a 13.10), §14, §16, §18, §19, §20, §21, §24. A RN-001 já havia mudado em 08/12/2026 (limite por químico no banco) sem registro neste changelog. |
| 22/07/2026 | **Correção de evidência em RN-003** (curadoria de documentação): a nota anterior dava a entender que o alerta de vencimento (30/7 dias) já era gerado internamente e só faltava o canal externo (e-mail/push). Confirmado por leitura de código (`supabase/migrations/20260610085000_rtquimica_schema.sql`, `src/lib/format.ts`, `src/components/pages.tsx`) que **não existe geração alguma do registro `vencimento_30`/`vencimento_7`** — nem trigger, nem `pg_cron`, nem edge function; o único cálculo (`daysUntil()`) é client-side, sob demanda, no Dashboard, sem persistência em `alerts`. Questão em aberto (§19) reescrita para refletir essa lacuna mais fundamental. Achado originado em `docs/ANALISE_VIABILIDADE_VISAO_DE_PRODUTO.md` (análise consultiva do par-senior); esta atualização registra apenas o fato/evidência — a decisão de reordenar roadmap/prioridades (§18/§21/§23) permanece pendente de avaliação do owner. |
| 20/07/2026 | Formalizada a proposta **Kit de Defesa em Fiscalização** (§6, §13.7, §18, §19, §21, §23) como diferencial/roadmap — **proposta, ainda sem implementação no código, sem RN associada**. Registrada a decisão de priorizar esse kit como refinamento do investimento em relatório PDF, reordenando a fila em relação às notificações externas (e-mail/push), e a questão em aberto sobre validação jurídica do formato do kit com especialista do CRQ. |
| 12/07/2026 | Versão inicial do documento (Draft). |

---

_Documento de Visão de Produto & Regras de Negócio — RTQuímico. Status: Draft (última atualização: 10/12/2026). Base para decisão de priorização e investimento; regras de negócio derivadas de evidência no código._
