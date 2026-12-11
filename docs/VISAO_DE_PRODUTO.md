# Visão de Produto & Regras de Negócio — RTQuímico

> **Documento:** Visão de Produto & Regras de Negócio (VP+RN)
> **Autor:** Product Owner Sênior — RTQuímico
> **Público:** Diretoria / Comitê de Produto / Stakeholders / Investidores
> **Status:** Draft
> **Data:** 12/07/2026 (última atualização: 11/12/2026, Diário e agenda, fase 2)
>
> _Documento executivo, autossuficiente para a diretoria compreender o produto sem consultar outros artefatos. Todas as regras de negócio são derivadas de evidência real no código (migrations em `supabase/` e lógica em `src/`)._

---

## 1. Sumário Executivo

O **RTQuímico** é uma plataforma SaaS multi-tenant que resolve uma dor cara, recorrente e regulada do profissional da Química: **gerir Responsabilidades Técnicas (RTs) perante o CRQ (Conselho Regional de Química) sem perder prazos e sem ficar sem prova de diligência**. Hoje esse controle vive em planilhas, e-mails e memória — um modelo que expõe o profissional a multas, advertências e risco à habilitação.

O **problema de negócio** é de compliance com impacto financeiro e reputacional direto: cada prazo perdido ou comunicação omitida ao CRQ pode virar autuação. A **oportunidade** é um mercado pulverizado, sem ferramenta dedicada, com dor aguda e clara disposição a pagar — porque o custo de **uma única multa evitada** supera meses de assinatura.

O **diferencial** do RTQuímico é ser um **motor de prazos + trilha de auditoria específico do domínio do CRQ**, e não um repositório passivo de arquivos. O produto age proativamente: monitora vigências, dispara alertas antecipados (30 e 7 dias) e **gera automaticamente o alerta de comunicação obrigatória ao CRQ** ao iniciar ou encerrar uma RT. Toda atuação técnica é registrada em um **diário auditável** que protege o profissional em fiscalizações.

A base técnica já está construída e validada: arquitetura **multi-tenant com isolamento rígido por RLS**, provisionamento automático de workspace no cadastro, a **regra do CRQ (limite de empresas com RT em vigor por químico, configurável e igual em todos os planos)** aplicada no banco, storage privado por tenant e um painel funcional. Desde 10/12/2026 o produto deixou de ser só um sistema de RT e passou a ser o **portal do químico consultor**: o químico cadastra o **cliente** e cria os **serviços** que vende a ele (RT, consultoria mensal, licença, AFE, parecer, FDS etc.), cada um declarado **recorrente** (valor por mês) ou **não recorrente** (valor do serviço inteiro, com etapas quando fizer sentido), sendo a **RT um dos serviços**; e conversa com uma **IA que conhece cada cliente** (ver §13.8 a §13.10 e RN-015 a RN-022).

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
| **Nome** | Mariana Tavares |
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
- Regra do CRQ: limite de empresas com RT em vigor por químico (número configurável, ajustável só pelo superadmin), igual em todos os planos, exposta na UI só no cadastro e na ficha da RT, como "x de N" (a RT não tem destaque exclusivo no menu nem no Dashboard, ver RN-023).
- Clientes (empresas ou pessoas atendidas) com ficha única: serviços (a RT inclusa), histórico, documentos e IA do cliente.
- Serviços recorrentes (valor por mês) ou não recorrentes (valor do serviço inteiro), com etapas opcionais montadas pelo químico, trava com motivo, % concluído e modelo de etapas por serviço; a RT é um dos serviços.
- IA do cliente e da carteira (conversa salva por químico, contexto montado no servidor).
- Prospecção e proposta comercial: empresa em prospecção (segmento e necessidade) no filtro Prospecção de Clientes; proposta com escopo, etapas, prazo, valor, condições e validade, PDF para enviar ao cliente e aceite que vira serviço ativo; proposta de RT (RN-024 a RN-027).
- Valores: honorário mensal da RT e valor dos demais serviços, com "Recorrente por mês" e "Em andamento" no Dashboard e recebimentos recorrentes, não recorrentes e avulsos no Financeiro.
- Limites do plano: apenas químicos no escritório e pedidos à IA por mês; clientes e serviços sem limite.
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

- O limite de empresas com RT por químico é regra do CRQ, informada pela validação com um químico consultor do mercado, e vale igual para todos; ainda falta confirmar se é idêntica em todos os CRQs regionais (ver §19). O número fica em configuração do produto, não no plano.
- O químico consultor vende vários serviços ao mesmo cliente, uns recorrentes (como a RT) e outros não, e hoje controla os não recorrentes fora de qualquer sistema; o diferencial é concentrá-los com etapas e IA.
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
- **Diferencial:** regra do CRQ (limite configurável de empresas com RT por químico) aplicada no banco e exposta como "X de N" no cadastro e na ficha da RT (ver RN-001 e RN-023).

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

### 13.8 Clientes e Serviços
- **Objetivo:** dar ao químico consultor um lugar só para tudo o que vende a cada empresa: a RT e os demais serviços, recorrentes ou não.
- **Problema Resolvido:** os serviços não recorrentes (licença sanitária, AFE Anvisa, parecer técnico, FDS, água de poço, piscina) são os mais difíceis de controlar: andam por etapas, travam em alguma e hoje ficam em anotações soltas.
- **Fluxo de Alto Nível:** cadastrar o cliente → criar o serviço escolhendo o tipo (o tipo sugere recorrente ou não, e o químico pode mudar) → opcionalmente montar as etapas (ou partir do modelo salvo) → marcar o que foi feito, travar com motivo quando parar → concluir (não recorrente, com todas as etapas feitas) ou encerrar (recorrente). A RT se cadastra pelo formulário da RT (Novo serviço → Responsabilidade técnica) e aparece como serviço. O Dashboard mostra, numa lista única "O que fazer agora", serviços travados, comunicação pendente ao CRQ, etapas e prazos da semana e contratos e vigências que terminam em 30 dias.
- **Valor de Negócio:** o consultor vê onde cada serviço parou e por quê, e quanto vem por mês de contratos recorrentes e quanto está em andamento; sem limite de clientes nem de serviços em nenhum plano.
- **Diferencial:** as etapas são do químico (a plataforma não inventa etapas regulatórias) e viram modelo reutilizável do serviço (RN-015 a RN-019).

### 13.9 IA do Cliente e da Carteira
- **Objetivo:** substituir o "agente de IA genérico por empresa" por uma IA que já conhece o cliente.
- **Problema Resolvido:** hoje o químico alimenta manualmente um agente por cliente para perguntar "em que etapa está?" e "o que falta?".
- **Fluxo de Alto Nível:** abrir a ficha do cliente (aba IA do cliente) ou a lista de Serviços (IA da carteira) → perguntar → o servidor monta o contexto com os dados do escritório → resposta salva na conversa do químico.
- **Valor de Negócio:** economiza tempo de consulta e reforça a retenção (a IA melhora quanto mais o químico usa o portal).
- **Diferencial:** o contexto vem do próprio portal (RTs, serviços, etapas e bloqueios, histórico, documentos, financeiro), não de texto colado (RN-020).

### 13.10 Valores: recorrente por mês × em andamento
- **Objetivo:** mostrar quanto do faturamento vem de contratos recorrentes (a RT inclusa) e quanto vem de serviços não recorrentes.
- **Problema Resolvido:** o consultor não enxerga a composição da própria renda.
- **Fluxo de Alto Nível:** informar o honorário mensal na RT (opcional) e o valor de cada serviço (por mês, se recorrente; do serviço inteiro, se não) → lançar receitas ligadas ao cliente e à RT ou ao serviço → ver "Recorrente por mês" e "Em andamento" no Dashboard e "Recebido no ano" no Financeiro.
- **Valor de Negócio:** apoio à decisão de qual frente crescer.
- **Diferencial:** a separação nasce da declaração do serviço (recorrente ou não), sem classificação manual dos lançamentos (RN-021).

### 13.11 Prospecção e Proposta Comercial
- **Objetivo:** levar o químico consultor do primeiro contato com a empresa até o serviço contratado, sem sair do portal.
- **Problema Resolvido:** a empresa que ainda não contratou, o que ela precisa e o que foi proposto ficam em conversas e anotações soltas; a proposta é refeita à mão a cada cliente.
- **Fluxo de Alto Nível:** cadastrar a empresa em prospecção (segmento e necessidade) → o produto sugere serviços do catálogo para o segmento → o químico faz a proposta (escopo, etapas, prazo, valor, condições e validade) → baixa o PDF da proposta e envia ao cliente → marca "Cliente aceitou" (vira serviço ativo e a empresa vira cliente) ou "Cliente recusou" (pode reabrir). Proposta de RT: no aceite abre o formulário da RT, que confere o limite do CRQ.
- **Valor de Negócio:** o consultor enxerga o funil (empresas em prospecção e propostas em aberto) e é lembrado das propostas que vencem; a proposta aceita já nasce como o serviço, com as etapas combinadas.
- **Diferencial:** as sugestões de serviço por segmento são só sugestão (o químico decide); a proposta e o serviço são o mesmo registro, sem redigitar (RN-024 a RN-027).

---

## 14. Jornada de Alto Nível

```
Cliente (Químico)  →  Ação                          →  Processamento (Sistema)                          →  Resultado
─────────────────    ───────────────────────────      ─────────────────────────────────────────────      ──────────────────────────────
Novo usuário       →  Cria conta (nome, CRQ, e-mail) →  Provisiona workspace + perfil admin (trigger)     →  Workspace pronto, sem fricção
Químico            →  Cadastra RT                     →  Valida a regra do CRQ (limite de empresas) + liga ao cliente + gera alerta ao CRQ → RT na carteira + comunicação pendente
Químico            →  Cria serviço (recorrente ou não); etapas opcionais →  Calcula % concluído; trava exige motivo; conclusão de não recorrente exige etapas feitas →  Serviço andando, travas visíveis no Dashboard
Químico            →  Cadastra empresa em prospecção e faz a proposta →  Guarda segmento e necessidade; proposta com escopo, valor, condições e validade; PDF; aceite ativa o serviço →  Funil visível e proposta aceita já vira serviço
Químico            →  Pergunta à IA do cliente        →  Monta o contexto no servidor e responde só com dados do escritório →  Resposta salva na conversa
Sistema            →  Monitora vigência               →  Emite alertas de 30 e 7 dias                      →  Prazo antecipado, risco evitado
Químico            →  Registra ação técnica           →  Grava no diário com anexos                        →  Evidência auditável acumulada
Químico            →  Preenche checklist              →  Calcula progresso 0–100%                          →  Conformidade visível por empresa
Empresa contratante →  Acessa portal                  →  Aplica RLS (somente leitura do tenant)            →  Vê status e documentos da sua RT
```

---

## 15. Regras de Negócio

> Catálogo derivado de evidência real. As triggers, constraints e enums estão em `supabase/migrations/` (base em `20260610085000_rtquimica_schema.sql`; portal do químico em `20261210090000` a `20261210090300`; clientes e serviços em `20261210100000_servicos.sql`); a lógica de severidade, categorias e serviços em `src/lib/mappers.ts`, `src/lib/portal.ts` e `src/`.

### RN-001 — Regra do CRQ: limite de empresas com RT em vigor por químico
- **Objetivo:** impedir que um químico assuma mais empresas com RT do que o CRQ permite. É regra regulatória, igual para todos os planos (decisão do owner em 10/12/2026; antes, desde 08/12/2026, era tratada como limite do plano).
- **Descrição:** cada químico (não o escritório) pode ter RT em vigor, ou seja, com status `active` ou `pending`, em no máximo **N empresas distintas** (clientes distintos). Duas RTs da mesma empresa contam uma vez. N é informado pela validação com um químico consultor do mercado e fica em configuração do produto (`platform_settings`, chave `crq_max_active_rts`, mínimo 1) e **só o superadmin altera**, no painel "Regra do CRQ" de Gestão › Planos. A RT cadastrada pela tela nasce `pending` (falta comunicar o início ao CRQ), mas o vínculo já é do químico e conta.
- **Gatilho:** inserção de RT, ou mudança de status, responsável (`user_id`) ou cliente (`client_id`).
- **Entradas:** `user_id`, `status`, `client_id`, valor de `crq_max_active_rts`.
- **Condições:** a RT passa a contar para o químico (nova em vigor, reaberta, trocada de responsável ou de cliente) e ele já tem RT em vigor em N outras empresas.
- **Processamento:** a trigger `rt_crq_limit` (função `enforce_crq_rt_limit`, migration `20261210090100_regra_crq.sql`) conta os clientes distintos com RT em vigor do químico, exceto o da RT em edição, e bloqueia a empresa seguinte. Roda depois da `link_rt_client` (RN-015), que define o cliente. A função `meus_limites()` devolve N para a tela mostrar "x de N" no cadastro da RT e na ficha do serviço da RT (RN-023); o menu lateral e o Dashboard não mostram mais o contador.
- **Saídas:** exceção "O CRQ permite ser responsável técnico de até N empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.", mostrada no aviso da tela; o uso aparece só no cadastro da RT (nota "Regra do CRQ: você é RT de X de Y empresas ao mesmo tempo.") e na ficha do serviço da RT ("Regra do CRQ: Você é RT de X de Y empresas que o CRQ permite").
- **Exceções:** RTs `expired` ou `canceled` e RT sem responsável (`user_id` nulo) não contam. **Proposta de RT não conta** (ainda não é RT, só um serviço em proposta, RN-027): o limite só é conferido quando a RT é cadastrada no aceite. Baixar N não apaga nada nem trava a edição das RTs existentes (editar sem mudar status, responsável ou cliente não é conferido): só barra RT nova ou troca de empresa/responsável.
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
- **Descrição:** desde 11/12/2026 (decisão do owner, RTQ-15) o sistema grava, para cada RT Ativa ou Pendente, o alerta `vencimento_30` (amarelo) quando faltam 30 dias ou menos para o fim da vigência e o `vencimento_7` (vermelho) quando faltam 7 ou menos. Só RT (fim de contrato de serviço recorrente não gera alerta gravado; aparece em "O que fazer agora").
- **Gatilho:** job diário `alertas-de-vigencia` do pg_cron (00:10 de Brasília, função `alertas_de_vigencia`), logo depois do `vencer-rts` (RN-006).
- **Entradas:** `end_date` e `status` da RT; `alerts.due_date` (a vigência a que o alerta se refere).
- **Condições:** um alerta de cada tipo por RT e por vigência (`due_date`). Faltando 7 dias ou menos sem ter passado pelos 30 (vigência curta ou RT nova), nasce só o de 7.
- **Processamento:** título "RT vence em N dias: <empresa>" (no de 7: "em N dias", "amanhã" ou "hoje"); mensagem com o documento, a data do fim e o que fazer (renovar em Editar RT; no de 7, também "encerre a RT e comunique o CRQ"). Ao nascer o de 7, o de 30 da mesma vigência fica lido. O gatilho `rt_fechar_alertas_de_vigencia` deixa lidos os alertas abertos de outra vigência quando a vigência muda (renovação) e todos quando a RT vence ou é encerrada.
- **Saídas:** alerta na página Alertas e no sino, do escritório (lido por um, lido para todos). O push do celular (RN-034) segue à parte, com a antecedência que cada pessoa escolhe.
- **Exceções:** RT vencida ou encerrada não gera (a vencida tem o alerta `rt_vencida`, RN-006).
- **Criticidade:** Alta.
- **Impacto Financeiro:** evita perda de prazo e autuação.
- **Impacto Operacional:** direciona a renovação a tempo.
- **Impacto Regulatório:** mantém a RT vigente.
- **Evidência:** `supabase/migrations/20261211180000_alertas_de_vigencia.sql`; severidade em `alertLevel` (`src/lib/mappers.ts`, RN-004).

### RN-004 — Severidade dos alertas
- **Objetivo:** priorizar a atenção do usuário por criticidade.
- **Descrição:** cada tipo de alerta recebe um nível visual.
- **Gatilho:** renderização do alerta na UI.
- **Entradas:** `type` do alerta.
- **Condições:** mapeamento por tipo.
- **Processamento:** `vencimento_7` e `rt_vencida` → `danger`; `vencimento_30` e `comunicacao_pendente` → `warning`; `renovacao` → `success`; demais → `info`.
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
- **Vencida** (desde 11/12/2026, decisão do owner, RTQ-16; migration `20261211170000_rt_vencida.sql`): Ativa ou Pendente cuja vigência (`end_date`) já passou, no dia de Brasília, vira `expired`. Acontece na hora em que a vigência é gravada no passado (gatilho `a_sincronizar_status_rt`) e, para as demais, no job diário `vencer-rts` do pg_cron (00:05 de Brasília, função `vencer_rts`). Vencida sai da regra do CRQ (RN-001), das RTs em vigor e do recorrente por mês; na tela o serviço da RT aparece como **Vencida** (vermelho, no filtro Ativos), com o atraso na coluna Prazo e o item "vigência vencida: renove ou encerre" em **O que fazer agora**. Ao vencer nasce o alerta `rt_vencida` ("RT vencida: <empresa>", vermelho): "Renove a vigência em Editar RT ou encerre a RT e comunique o encerramento ao CRQ." **Renovar:** Editar RT com uma vigência de hoje em diante devolve Ativa ou Pendente (pela comunicação do início), passando de novo pela regra do CRQ; o alerta fecha. **Encerrar RT** também vale para a vencida (nasce o alerta de comunicar o encerramento, RN-002) e fecha o alerta da vencida.
- **Editar RT** (menu ⋮ "Editar RT", regras em `src/lib/edicao-rt.ts`): antes da comunicação, tudo livre e sem registro; depois, observações livres e os demais campos com registro automático no diário (antes → depois); empresa, CNPJ e regional pedem a confirmação "O CRQ foi comunicado com os dados antigos"; mudar a data de início mostra aviso. RT encerrada só muda observações. Editar não muda o responsável; o status só muda pela vigência (vencida renovada volta a valer, vigência gravada no passado vence).
- **Desfazer encerramento** (menu ⋮ da lista ou da ficha do serviço da RT): só enquanto o encerramento não foi comunicado ao CRQ; respeita a regra do CRQ (RN-001), volta Ativa ou Pendente conforme o início, fecha o alerta do encerramento e registra no diário. Encerramento já comunicado não volta: cadastra-se nova RT.
- **CNPJ:** inválido barra o cadastro; o CNPJ alfanumérico da Receita (julho/2026) é aceito. Consulta à Receita fora do ar ou "não achado" não barra.
- **Saídas:** status mapeado para a UI (Ativa/Pendente/Vencida/Cancelada).
- **Exceções:** vigência antes do início é recusada (formulário e check `technical_responsibilities_vigencia_apos_inicio`).
- **Criticidade:** Média.
- **Impacto Financeiro:** indireto.
- **Impacto Operacional:** governa capacidade e métricas.
- **Impacto Regulatório:** reflete a situação da RT.
- **Evidência:** enum `rt_status` e mapeamento `statusToUi` em `src/lib/mappers.ts`; vencida em `supabase/migrations/20261211170000_rt_vencida.sql` (`sincronizar_status_rt`, `alerta_da_rt_vencida`, `vencer_rts`) e `statusDaRt`/`pendencias` em `src/lib/portal.ts`.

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
- **Processamento:** persistência em `technical_actions` com contagem de evidências. **Imutável no banco** desde 11/12/2026 (RTQ-22, migration `20261211190000_diario_imutavel.sql`): o escritório só lê e registra (policies de select e insert; sem GRANT de update/delete/truncate para `authenticated`, nem o superadmin altera ou apaga pela API). O arquivo anexado a um registro (bucket `documentos`, campo `attachments`) também não pode ser substituído nem apagado (função `anexo_do_diario` nas policies do Storage); arquivo da pasta sem registro continua livre. Correção é um registro novo (adendo, RTQ-20).
- **Saídas:** timeline auditável por empresa.
- **Exceções:** a exclusão do escritório pela LGPD (função `plataforma`, service role) apaga tudo; as cascatas das chaves continuam: excluir o cliente ou a RT apaga o histórico deles, excluir o serviço só solta o vínculo (`service_id` nulo).
- **Criticidade:** Alta.
- **Impacto Financeiro:** reduz custo de defesa em fiscalização.
- **Impacto Operacional:** organiza o histórico de atuação.
- **Impacto Regulatório:** prova de diligência.
- **Evidência:** tabela `technical_actions`; `categoryToUi`/`mapAction` em `src/lib/mappers.ts`; trava em `supabase/migrations/20261211190000_diario_imutavel.sql`.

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
- **Impacto Operacional:** direciona a ação de regularização. A conformidade é um bloco da ficha do serviço da RT (sem seletor de empresa) e some quando a RT está encerrada; não há coluna de conformidade na lista de serviços nem cartão de conformidade média no Dashboard (RN-023).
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
- **Descrição:** planos `basic`, `pro`, `enterprise` e `custom` (personalizado, sob consulta); novos workspaces iniciam em `basic`; trial de 7 dias sem cartão. **O limite do plano é só de dois itens:** químicos no escritório e pedidos à IA por químico no mês (nulo = sem limite). **Clientes e serviços não têm limite em nenhum plano, e o número de empresas com RT não é do plano (é a regra do CRQ, RN-001).** Os limites de cada plano ficam em `plan_limits`, editáveis pela gestão (aba Planos); o `custom` guarda os seus em `tenants`.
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
- **Descrição:** cliente é a empresa (CNPJ, inclusive o alfanumérico) ou a pessoa (CPF) que o químico atende; também existe cliente sem documento (RT antiga sem documento aproveitável). RT, serviços, histórico (diário técnico), documentos e lançamentos financeiros penduram no cliente. O documento é único por escritório. **Não há limite de clientes em nenhum plano.** O cliente também guarda o **segmento** (texto livre) e pode estar **em prospecção** (RN-025).
- **Gatilho:** cadastro de cliente; cadastro ou edição de RT; registro de diário, documento ou lançamento financeiro.
- **Entradas:** documento (só letras e dígitos, em maiúsculas), nome, dados de contato e atividade; `client_id` ou CNPJ da RT.
- **Condições:** o cliente tem de ser do mesmo escritório; com documento, `document_kind` é `cnpj` ou `cpf`; sem documento, `none`.
- **Processamento:** a trigger `link_rt_client` liga a RT ao cliente: com `client_id`, copia nome e documento do cliente para a RT (as colunas `company_*` da RT continuam existindo como cópia); só com o CNPJ, acha o cliente pelo documento ou cria um novo, e ao editar o CNPJ religa. A `fill_client_from_rt` completa o cliente do diário, dos documentos e dos lançamentos pela RT ou pelo serviço e barra cliente de outro escritório.
- **Saídas:** ficha do cliente com as abas Resumo, Serviços, Histórico, Documentos e IA do cliente; busca geral acha clientes.
- **Exceções:** erro "Cliente não encontrado neste escritório." ou "O serviço é de outro cliente."; cliente com RT não pode ser excluído (`on delete restrict`); excluir cliente sem RT apaga seus serviços, histórico e documentos (`on delete cascade`).
- **Criticidade:** Alta.
- **Impacto Financeiro:** base da visão de renda por cliente (RN-021).
- **Impacto Operacional:** elimina o texto digitado da empresa em cada RT e mantém um cadastro único.
- **Impacto Regulatório:** a empresa do cliente é a unidade de contagem da regra do CRQ (RN-001).
- **Evidência:** `supabase/migrations/20261210090000_clientes.sql` (tabela `clients`, `normalize_document`, `link_rt_client`, `fill_client_from_rt`); `src/components/clientes.tsx`.

### RN-016 — Serviço recorrente ou não recorrente e % concluído
- **Objetivo:** controlar tudo o que o químico consultor vende a cada cliente (RT, consultoria mensal, licença sanitária, AFE Anvisa, parecer técnico, elaboração de FDS, água de poço, piscina e outros) com uma regra única de valor e situação. A palavra "projeto" não faz parte do produto (regra de produto definida em 10/12/2026).
- **Descrição:** serviço é um item do catálogo (da plataforma ou do próprio escritório) vendido a um cliente, com responsável, título, valor, observação de cobrança (opcionais), início e prazo. **Todo serviço é declarado recorrente ou não recorrente** (`services.recurring`); o tipo do catálogo traz o padrão (`service_types.recurring`) e o químico pode mudar ao criar. **Recorrente:** o valor é **por mês**; a situação vai de Ativo a Encerrado e pode ser reativada; o fim do contrato é opcional, só é mostrado e não gera alerta. **Não recorrente:** o valor é do **serviço inteiro**; a situação vai de Em andamento a Concluído (só com todas as etapas concluídas, RN-018) ou Cancelado. As etapas são opcionais em qualquer serviço, inclusive recorrente (RN-017). **Não há limite de serviços em nenhum plano.** O **% concluído** é calculado (etapas concluídas ÷ total, arredondado; sem etapas = 0%; todas as etapas pesam igual) e a situação exibida é Em andamento, Travado, Atrasado (prazo vencido), Concluído ou Cancelado. Nada disso é digitado. O catálogo da plataforma traz os tipos "Responsabilidade técnica" (fixo, recorrente, não se exclui nem desativa) e "Consultoria mensal" (recorrente), além dos tipos de consultoria química (RN-024). Antes de contratado, o serviço pode ser uma **proposta** (RN-026): enquanto está em proposta ou recusada, não entra nos totais do Dashboard.
- **Gatilho:** criação ou edição de serviço ou de etapa.
- **Entradas:** cliente, tipo de serviço, recorrente ou não, título, etapas (opcionais), datas e valor.
- **Condições:** cliente do mesmo escritório; tipo da plataforma ou do mesmo escritório; a RT só se cadastra e altera pelo formulário da RT (RN-022).
- **Processamento:** a trigger `check_service` valida cliente e tipo, aplica as regras de situação (RN-018), marca `done_at` e `canceled_at` e protege o serviço de RT; a trigger `check_service_type` protege o tipo de RT; o cálculo de % e situação está em `src/lib/portal.ts`.
- **Saídas:** lista única de serviços (a RT inclusa) com filtros de situação, tipo e recorrência, ficha com etapas, histórico e documentos do serviço; Dashboard com Clientes ativos, Serviços ativos, "Recorrente por mês", "Em andamento" e a lista "O que fazer agora" (serviços travados, comunicação pendente ao CRQ, etapas e prazos da semana, contratos e vigências que terminam em 30 dias).
- **Exceções:** "Cliente não encontrado neste escritório."; "Serviço não encontrado no catálogo."; cancelar é sempre possível e a data fica registrada; serviço concluído, cancelado ou encerrado pode ser reaberto ou reativado.
- **Criticidade:** Alta.
- **Impacto Financeiro:** o valor dos serviços é a base da visão de renda do consultor (RN-021).
- **Impacto Operacional:** substitui o controle por anotações soltas.
- **Impacto Regulatório:** nenhum; a plataforma não afirma etapas regulatórias.
- **Evidência:** `supabase/migrations/20261210090200_projetos.sql` (tabelas `service_types`, `projects`, catálogo inicial da plataforma de sete serviços) e `supabase/migrations/20261210100000_servicos.sql` (renomeia para `services`/`service_stages`, `recurring`, `is_rt`, gatilhos `check_service` e `check_service_type`, tipos "Responsabilidade técnica" e "Consultoria mensal"); `src/lib/portal.ts`; `src/components/servicos.tsx`; `src/components/pages.tsx` (Dashboard).

### RN-017 — Etapas montadas pelo químico e trava com motivo
- **Objetivo:** mostrar onde cada serviço parou e por quê, sem a plataforma inventar o roteiro do serviço.
- **Descrição:** as etapas de cada serviço são **opcionais** (em qualquer serviço, inclusive recorrente) e montadas **pelo químico** (a plataforma não traz etapas prontas de AFE, licença ou outro serviço). Cada etapa tem posição, nome, prazo opcional e status `todo`, `doing`, `blocked` ou `done`. **Travar uma etapa exige informar o motivo.** O serviço é "travado" quando tem uma etapa travada; a tela mostra em que etapa parou, o motivo e desde quando, e o motivo alimenta a IA do cliente.
- **Gatilho:** criação ou edição de etapa (marcar, travar, destravar, renomear, reordenar).
- **Entradas:** nome, status, prazo, motivo da trava.
- **Condições:** etapa com status `blocked` precisa de motivo preenchido.
- **Processamento:** a constraint `service_stages_travada_tem_motivo` impede trava sem motivo; a trigger `check_service_stage` confere que a etapa é do escritório do serviço, grava `blocked_at` e `done_at` e limpa motivo e data ao destravar.
- **Saídas:** etapa travada visível na lista de serviços (filtro Travados), na ficha, no Dashboard ("O que fazer agora") e no contexto da IA.
- **Exceções:** "Serviço não encontrado neste escritório."; etapa sem motivo é recusada pelo banco.
- **Criticidade:** Alta.
- **Impacto Financeiro:** serviço travado é receita parada.
- **Impacto Operacional:** dá visibilidade do gargalo (a maior dor relatada pelo químico consultor).
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210090200_projetos.sql` (`project_stages`, constraint; renomeada para `service_stages` com `check_service_stage` em `20261210100000_servicos.sql`); `src/components/servicos.tsx` (modal "Travar etapa").

### RN-018 — Status do serviço: conclusão só com todas as etapas feitas (não recorrente)
- **Objetivo:** impedir serviço não recorrente marcado como concluído com etapa pendente e dar ao recorrente o seu ciclo próprio.
- **Descrição:** um serviço **não recorrente** só passa a `done` (Concluído) se todas as suas etapas estiverem `done`; ao concluir, grava a data de conclusão; ao reabrir, limpa. Um serviço **recorrente** passa a `done` (Encerrado) sem exigir etapas e pode ser reativado.
- **Gatilho:** mudança de status do serviço para `done`.
- **Entradas:** status do serviço, se é recorrente e status das etapas.
- **Condições:** serviço não recorrente com etapa de status diferente de `done`.
- **Processamento:** a trigger `check_service` conta as etapas pendentes e recusa a conclusão do não recorrente. A tela só oferece "Concluir serviço" quando todas as etapas estão feitas (serviço sem etapas pode ser concluído).
- **Saídas:** exceção "Ainda há N etapa(s) para concluir. Conclua todas as etapas antes de concluir o serviço."
- **Exceções:** cancelar não exige etapas feitas; recorrente não exige etapas para encerrar.
- **Criticidade:** Média.
- **Impacto Financeiro:** indireto (serviço concluído com pendência distorce a renda realizada).
- **Impacto Operacional:** garante histórico fiel do que foi entregue.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210100000_servicos.sql` (`check_service`; substitui `check_project` de `20261210090200_projetos.sql`); `src/lib/portal.ts` (`podeConcluir`).

### RN-019 — Modelo de etapas do serviço
- **Objetivo:** evitar remontar as mesmas etapas a cada serviço do mesmo tipo.
- **Descrição:** o químico pode guardar as etapas de um serviço como **modelo do tipo de serviço**. No próximo serviço do mesmo tipo, as etapas já vêm preenchidas e ele edita. Cada escritório tem um modelo por serviço. Existe espaço para um modelo padrão da plataforma (`tenant_id` nulo), usado quando o escritório não tem o seu, que o superadmin cadastra em **Gestão → Serviços** (etapas padrão, uma por linha). Nenhum modelo padrão vem cadastrado: as etapas típicas aguardam a validação do químico consultor.
- **Gatilho:** "Guardar estas etapas como modelo" na criação do serviço ou "Salvar etapas como modelo do serviço" no menu da ficha; criação de serviço.
- **Entradas:** serviço e lista de nomes de etapas (de 1 a 40).
- **Condições:** modelo do escritório tem prioridade sobre o da plataforma.
- **Processamento:** grava ou atualiza `service_stage_templates` do escritório; a criação de serviço lê o modelo e preenche as etapas editáveis.
- **Saídas:** serviço novo já com as etapas do modelo.
- **Exceções:** sem modelo, o químico escreve as etapas dele.
- **Criticidade:** Baixa.
- **Impacto Financeiro:** indireto (ganho de produtividade).
- **Impacto Operacional:** padroniza o roteiro de cada serviço no escritório.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210090200_projetos.sql` (`service_stage_templates`); `src/lib/portal-dados.ts`; `src/components/servicos.tsx` (`ServicoModal`).

### RN-020 — IA do cliente e da carteira
- **Objetivo:** responder ao químico "em que etapa está?", "o que falta?" e "o que fiz neste cliente?" com base nos dados dele.
- **Descrição:** a IA do cliente (`cliente_conversar`) conhece um cliente (dados, RTs, serviços com etapas e bloqueios, histórico recente, documentos, financeiro); a IA da carteira (`carteira_conversar`) responde sobre todos os clientes e serviços do químico. O contexto também traz o segmento, se a empresa está em prospecção, a necessidade e as propostas (escopo, condições e validade). **A conversa é pessoal: cada químico lê e apaga só a sua**, e fica salva por cliente. A IA só usa os dados fornecidos e não inventa etapas, datas, valores, normas, prazos legais nem exigências de órgãos; quando não sabe, diz que não sabe. Cada pedido conta no limite mensal de pedidos à IA do plano (RN-012); resposta que falha ou vem fora do formato não conta.
- **Gatilho:** pergunta na aba "IA do cliente" ou na IA da carteira (lista de Serviços).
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

### RN-021 — Valor recorrente por mês × não recorrente em andamento
- **Objetivo:** mostrar ao químico quanto da renda vem de contratos recorrentes (a RT inclusa) e quanto vem de serviços não recorrentes.
- **Descrição:** a RT guarda o **honorário mensal** (opcional, não negativo), que vira o valor por mês do serviço da RT (RN-022). Os demais serviços guardam o **valor** (opcional): por mês se recorrentes, do serviço inteiro se não. No Financeiro, o lançamento de receita aponta o cliente e, a escolher, a RT, um serviço recorrente, um não recorrente ou nenhum (avulso). O Dashboard mostra **"Recorrente por mês"** (valor por mês das RTs **ativas** mais o dos demais serviços recorrentes **ativos**; RT pendente não entra), as RTs sem honorário informado e **"Em andamento"** (valor dos serviços não recorrentes ativos). O Financeiro mostra "Recebido no ano" separado em recorrentes (RT inclusa), não recorrentes e avulsos. São valores de acompanhamento: o produto não emite nota nem cobra.
- **Gatilho:** cadastro de RT, serviço ou lançamento; abertura do Dashboard ou do Financeiro.
- **Entradas:** honorário mensal da RT, valor do serviço, lançamentos com cliente, RT e serviço.
- **Condições:** valores em centavos, não negativos; lançamento com serviço tem de ser do mesmo cliente do serviço.
- **Processamento:** `resumoRenda` em `src/lib/portal.ts` para o Dashboard; classificação por vínculo e por `services.recurring` no Financeiro; `fill_client_from_rt` completa o cliente e barra serviço de outro cliente ("O serviço é de outro cliente.").
- **Saídas:** cartões "Recorrente por mês" e "Em andamento" no Dashboard e na ficha do cliente; linha "Recebido no ano" no Financeiro.
- **Exceções:** RT ou serviço sem valor informado não entra na soma. Proposta (aberta ou recusada) não entra em "Recorrente por mês" nem em "Em andamento": só passa a contar quando o cliente aceita e o serviço fica ativo (RN-026).
- **Criticidade:** Média.
- **Impacto Financeiro:** apoio à decisão sobre qual frente crescer; não movimenta dinheiro.
- **Impacto Operacional:** dispensa planilha paralela de honorários.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261210090000_clientes.sql` (`monthly_fee_cents`, `client_id` em `financial_entries`); `supabase/migrations/20261210100000_servicos.sql` (`services.recurring`, `service_id`, `fill_client_from_rt`); `src/lib/portal.ts`; `src/components/financeiro.tsx`; `src/components/pages.tsx`.

### RN-022 — A RT é um serviço
- **Objetivo:** tratar a responsabilidade técnica como um dos serviços do cliente, sem perder as regras extras do CRQ.
- **Descrição:** cada RT (`technical_responsibilities`) tem um serviço 1:1 do tipo "Responsabilidade técnica" (recorrente), criado e mantido automaticamente: cliente, honorário (vira o valor por mês), vigência (início e fim) e situação (RT cancelada, que é o encerramento da RT = serviço Encerrado; as demais = Ativo). Os dados da RT só mudam pelo formulário da RT (Editar RT, Encerrar RT); no serviço, só o nome é editável. O nome nasce do tipo e do número do documento e acompanha o documento enquanto o químico não o alterar. A RT continua com as regras de CRQ (RN-001, RN-002, RN-006): comunicação ao CRQ, limite de empresas e conformidade. O honorário da RT segue opcional. Apagar a RT apaga o serviço dela. Em Serviços, a RT aparece como uma linha da lista única (tipo Responsabilidade técnica, recorrente, com documento e o chip de situação da comunicação ao CRQ); a comunicação ao CRQ e a Conformidade ficam na ficha do serviço da RT (RN-023).
- **Gatilho:** inserção, edição ou exclusão de RT.
- **Entradas:** cliente, honorário mensal, início, fim, situação e documento da RT.
- **Condições:** serviço de RT não se cria nem se altera direto (cliente, valor, datas, situação e responsável) fora da sincronização da RT.
- **Processamento:** a trigger `z_sync_rt_service` (função `sync_rt_service`) cria e atualiza o serviço da RT depois da `link_rt_client` e da regra do CRQ; `delete_rt_service` o remove com a RT; `check_service` barra a alteração direta.
- **Saídas:** o serviço da RT entra na lista de serviços, no valor "Recorrente por mês" (se a RT está ativa) e na ficha do cliente.
- **Exceções:** "A responsabilidade técnica se cadastra pelo formulário da RT."; "Esses dados vêm da RT: mude pela própria RT (Editar RT, Encerrar RT)."
- **Criticidade:** Alta.
- **Impacto Financeiro:** a RT passa a compor o valor recorrente por mês com os demais contratos.
- **Impacto Operacional:** uma visão única do que o químico vende a cada cliente, sem duplicar cadastro.
- **Impacto Regulatório:** preserva as regras do CRQ da RT; o limite de empresas (RN-001) continua só para a RT.
- **Evidência:** `supabase/migrations/20261210100000_servicos.sql` (`technical_responsibilities.service_id`, `sync_rt_service`, `delete_rt_service`, `check_service`, `titulo_servico_rt`); `src/components/servicos.tsx`; `src/components/servicos.tsx` (ficha do serviço da RT).

### RN-023 — A RT é só um tipo de serviço, sem destaque exclusivo na plataforma
- **Objetivo:** manter uma experiência única para tudo o que o químico consultor vende, deixando só na ficha da RT o que é específico do CRQ.
- **Descrição:** a RT é um serviço como os demais (RN-022) e nenhuma área, cartão ou menu da plataforma é exclusivo dela. Serviços tem duas visões, **Lista** e **Quadro** (RN-029), sem aba RT nem visão de Conformidade; a lista tem a coluna **Status** (RN-028) e os filtros Ativos, O que fazer agora (os serviços do painel do Dashboard, aberto pelo "Ver todos"; `?filtro=acao`), Propostas, Travados, Concluídos, Cancelados e Todos, além de tipo e recorrência; a RT é uma linha (tipo Responsabilidade técnica, recorrente, com documento e o chip "CRQ: comunicar início/encerramento/comunicado"). O que é específico da RT fica na ficha do serviço dela (`/servicos?id=`): painel "Responsabilidade técnica" (documento, regional, vigência, honorário e a linha "Regra do CRQ: Você é RT de X de Y empresas que o CRQ permite"), painel "Comunicação ao CRQ" (Início e Encerramento, com os botões "Comunicar início" e "Comunicar encerramento") e o bloco de Conformidade, que some quando a RT está encerrada. O Dashboard é por serviços (Clientes ativos, Serviços ativos, Recorrente por mês, Em andamento, "O que fazer agora", Serviços por tipo, Honorários e Diário técnico), sem cartões, gráficos ou painéis de RT. O limite do CRQ (RN-001) aparece só no cadastro da RT e na ficha da RT, nunca no menu nem no Dashboard. A RT se cadastra por Novo serviço → "Responsabilidade técnica (RT)" → "Continuar no formulário da RT" (o campo Cliente oferece "Empresa nova (cadastrar pelo CNPJ)"). Na busca geral a RT aparece no grupo "Serviços" e abre a ficha do serviço dela. Os endereços antigos `/responsabilidades` e `/conformidade` abrem Serviços já filtrado pelo tipo Responsabilidade técnica, e `/projetos` abre Serviços.
- **Gatilho:** abertura de Serviços, do Dashboard, da ficha da RT ou do cadastro da RT.
- **Entradas:** serviços do escritório (RT inclusa), situação da comunicação ao CRQ, vigências e a regra do CRQ de quem está logado.
- **Condições:** o serviço é do tipo Responsabilidade técnica (`is_rt`) para mostrar os painéis do CRQ.
- **Processamento:** a lista e o Dashboard tratam a RT como qualquer serviço; o chip de comunicação e a pendência "comunicação ao CRQ" entram na lista e em "O que fazer agora"; a comunicação ao CRQ segue RN-002 e as transições de `src/lib/comunicacao-crq.ts` (comunicar início, comunicar encerramento, desfazer), pelos botões da ficha ou pelo menu ⋮ (Comunicação ao CRQ, desfazer, Editar RT, Encerrar RT, Desfazer encerramento).
- **Saídas:** avisos "Comunicação registrada na ficha da RT e no diário técnico." e "Comunicação desfeita: a RT volta a ficar pendente de comunicação ao CRQ."; o quadro de arrastar cartões só do CRQ deixou de existir; o Quadro de Serviços (RN-029) mostra todos os serviços contratados, a RT inclusa.
- **Exceções:** nenhuma regra de banco mudou; é regra de apresentação e de fluxo da tela.
- **Criticidade:** Média.
- **Impacto Financeiro:** nenhum direto; a RT segue compondo o valor "Recorrente por mês" (RN-021).
- **Impacto Operacional:** uma lista, um painel e uma busca para todos os serviços; a pendência com o CRQ continua visível em "O que fazer agora" e no chip da lista.
- **Impacto Regulatório:** a obrigação de comunicar o início e o encerramento ao CRQ (RN-002) e o limite de empresas (RN-001) seguem valendo e visíveis na ficha da RT.
- **Evidência:** `src/components/servicos.tsx` (lista, painéis "Responsabilidade técnica" e "Comunicação ao CRQ", formulário), `src/components/pages.tsx` (Dashboard), `src/components/busca-geral.tsx` (grupo "Serviços"), `src/App.tsx` (rotas antigas e avisos), `src/lib/rotas.ts`, `src/lib/portal.ts` ("O que fazer agora").

### RN-024 — Catálogo de consultoria química e segmento do cliente
- **Objetivo:** dar ao químico consultor, já na instalação, os serviços mais comuns da atividade e uma forma de agrupar clientes por ramo.
- **Descrição:** o catálogo da plataforma ganhou tipos não recorrentes: Regularização no CRQ, Produtos controlados, GHS e rotulagem, Elaboração de POP, Treinamento, Diagnóstico técnico, Transporte de produtos químicos e Consultoria técnica; "Elaboração de FDS" passou a **"Elaboração e revisão de FDS"**. Nenhum deles traz etapas prontas (cada químico monta as dele, RN-017). O cliente tem o **segmento** (texto livre, até 80 caracteres). O produto oferece uma lista de segmentos e, para cada um, **serviços sugeridos** do catálogo; a sugestão só considera tipos ativos e **nunca obriga nem cria nada**: quem decide o que propor é o químico.
- **Gatilho:** cadastro ou edição do cliente; abertura da ficha de uma empresa em prospecção.
- **Entradas:** segmento do cliente e catálogo de serviços ativo.
- **Condições:** segmento com 1 a 80 caracteres quando informado.
- **Processamento:** a migration atualiza o nome do tipo de FDS e insere os novos tipos globais; `src/lib/segmentos.ts` mapeia segmento → nomes do catálogo e filtra pelos tipos ativos.
- **Saídas:** botões "Propor <serviço>" na ficha da empresa em prospecção e o segmento na ficha do cliente.
- **Exceções:** segmento fora da lista é aceito (texto livre) e simplesmente não gera sugestão.
- **Criticidade:** Baixa.
- **Impacto Financeiro:** nenhum direto; acelera a proposta.
- **Impacto Operacional:** reduz o trabalho de cadastrar os serviços mais comuns e de escolher o que propor.
- **Impacto Regulatório:** nenhum; a plataforma não afirma que um segmento exige determinado serviço.
- **Evidência:** `supabase/migrations/20261211090000_propostas_prospeccao.sql` (catálogo, `clients.segment`, `clients_segment_tamanho`); `src/lib/segmentos.ts`; `src/components/clientes.tsx`.

### RN-025 — Empresa em prospecção
- **Objetivo:** separar quem já contratou de quem ainda está sendo conquistado, sem criar outro cadastro.
- **Descrição:** a empresa em prospecção é um cliente com `prospect = true`, com a **necessidade** (o problema da empresa, até 1000 caracteres). Ela aparece em Clientes no filtro **Prospecção**; o filtro que se chamava "Ativos" passou a se chamar **"Clientes"** e **exclui** a prospecção. No Dashboard, "Clientes ativos" não conta a prospecção e mostra "N em prospecção". A empresa **vira cliente** sozinha quando um serviço dela fica ativo (proposta aceita ou serviço criado como contratado) ou manualmente, pelo menu ⋮ "Virar cliente (já contratou)". A ficha da empresa em prospecção mostra a necessidade, os botões de proposta sugeridos pelo segmento (RN-024) e o painel "Propostas em aberto". Não há limite de empresas em prospecção. Em Clientes, a visão **Funil** (RN-030) mostra prospecções e propostas em quatro colunas.
- **Gatilho:** cadastro da empresa como prospecção; serviço do cliente passando a `active`; ação "Virar cliente (já contratou)".
- **Entradas:** `prospect`, `need`, status dos serviços do cliente.
- **Condições:** necessidade com até 1000 caracteres.
- **Processamento:** a trigger `client_from_active_service` (após inserir ou atualizar `status` ou `client_id` em `services`) desmarca `prospect` quando o serviço fica `active`; o filtro e os contadores estão em `src/components/clientes.tsx` e `src/components/pages.tsx`.
- **Saídas:** lista Prospecção, painel de necessidade e de propostas em aberto, contador no Dashboard.
- **Exceções:** proposta ainda não aceita ou recusada não converte a empresa.
- **Criticidade:** Média.
- **Impacto Financeiro:** nenhum direto; dá visibilidade ao funil de vendas do consultor.
- **Impacto Operacional:** cadastro único do contato ao contrato.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261211090000_propostas_prospeccao.sql` (`clients.prospect`, `clients.need`, `client_from_active_service`); `src/components/clientes.tsx`; `src/components/pages.tsx`.

### RN-026 — Proposta comercial
- **Objetivo:** formalizar o que o químico propõe ao cliente e fazer da proposta aceita o próprio serviço.
- **Descrição:** a proposta é um serviço antes do aceite. O status do serviço ganhou `proposal` (enviada, aguardando o cliente) e `declined` (recusada), além de `active`, `done` e `canceled`. Ela guarda o **escopo** (o que será entregue; obrigatório na proposta pela tela), as **condições**, a **validade** e as datas de proposta, aceite e recusa. O formulário "Novo serviço" pergunta se o serviço é **Contratado** ou **Proposta**; Serviços tem o filtro **Propostas** e o botão **Nova proposta**. As etapas podem ser montadas na proposta (é o roteiro proposto), mas só se marcam depois do aceite. A ficha da proposta oferece **Baixar PDF da proposta** (Cliente, Serviço, O que será entregue, Etapas, Prazo, Investimento, Condições, Validade e linha de aceite; as Observações internas não vão no PDF), **Cliente aceitou** e, no menu ⋮, Cliente recusou, Reabrir proposta, Editar e Excluir. **Contratado não volta a ser proposta.** No aceite o serviço fica ativo, grava `accepted_at` e, se a data de início prevista já passou, o início vira o dia do aceite. A proposta não entra nos totais do Dashboard. Proposta com validade nos próximos 7 dias (ou vencida, que é urgente) aparece em "O que fazer agora".
- **Gatilho:** criação ou edição do serviço como proposta; aceite, recusa ou reabertura.
- **Entradas:** cliente, tipo, escopo, etapas (opcionais), prazo, valor, condições e validade.
- **Condições:** escopo preenchido para criar a proposta pela tela; limites de 4000 caracteres para o escopo e 2000 para as condições; cliente do mesmo escritório.
- **Processamento:** a trigger `check_service` carimba `proposed_at`, `declined_at` e `accepted_at`, barra a volta de contratado para proposta e ajusta o início no aceite; `src/lib/proposta.ts` e `src/lib/proposta-pdf.ts` montam o texto e o PDF; `pendencias` em `src/lib/portal.ts` inclui a validade.
- **Saídas:** PDF da proposta, serviço ativo no aceite, empresa convertida em cliente (RN-025) e avisos no Dashboard.
- **Exceções:** "Este serviço já foi contratado: não volta a ser proposta."; proposta recusada pode ser reaberta. Ao marcar "Cliente recusou", o químico pode anotar o **motivo da recusa** (opcional, até 300 caracteres, `services.decline_reason`); o motivo só vale enquanto a proposta está recusada e a trigger `limpa_motivo_da_recusa` o apaga ao reabrir ou aceitar.
- **Criticidade:** Alta.
- **Impacto Financeiro:** o valor só entra nos totais de renda (RN-021) depois do aceite.
- **Impacto Operacional:** do contato ao serviço no mesmo registro, com o lembrete das propostas que vencem.
- **Impacto Regulatório:** nenhum; o PDF é um documento comercial do químico, não um documento oficial.
- **Evidência:** `supabase/migrations/20261211090000_propostas_prospeccao.sql` (`services.status`, `scope`, `conditions`, `valid_until`, `proposed_at`, `accepted_at`, `declined_at`, `check_service`); `src/lib/proposta.ts`; `src/lib/proposta-pdf.ts`; `src/components/servicos.tsx`; `e2e/propostas-prospeccao.spec.ts`.

### RN-027 — Proposta de RT
- **Objetivo:** permitir propor a responsabilidade técnica como qualquer serviço, sem driblar a regra do CRQ.
- **Descrição:** o tipo Responsabilidade técnica pode ser inserido como **proposta**; já a RT contratada continua nascendo só pelo formulário da RT (RN-022). A proposta de RT **não conta** no limite do CRQ (RN-001), porque ainda não existe a RT. Ao marcar "Cliente aceitou", a tela abre o formulário **"RT da proposta aceita"**, com o honorário e a empresa já preenchidos. Ao cadastrar a RT, a trigger `sync_rt_service` **reaproveita o serviço da proposta** (não cria outro e mantém o nome dado pelo químico). Só então valem o limite do CRQ e o prazo de 24 h para comunicar o início ao CRQ (RN-002).
- **Gatilho:** aceite da proposta de RT; inserção da RT com o serviço da proposta.
- **Entradas:** proposta de RT em aberto, dados da RT (documento, vigência, regional, honorário).
- **Condições:** o serviço informado tem de ser do escritório, estar em `proposal` e ser do tipo de RT.
- **Processamento:** `check_service` impede aceitar a proposta de RT por fora do formulário da RT; `sync_rt_service` atualiza a proposta com cliente, responsável, valor por mês, vigência e situação e a vincula à RT (1:1).
- **Saídas:** RT cadastrada ligada ao serviço que era a proposta; erro se a proposta não existe ou já foi respondida.
- **Exceções:** "Proposta de RT não encontrada ou já respondida."; "Para aceitar a proposta de RT, cadastre a RT pelo botão \"Cliente aceitou\"."; o limite do CRQ pode barrar o cadastro no aceite (a proposta continua em aberto).
- **Criticidade:** Alta.
- **Impacto Financeiro:** o honorário só compõe o "Recorrente por mês" depois do cadastro da RT.
- **Impacto Operacional:** a mesma proposta vira RT sem redigitar.
- **Impacto Regulatório:** a regra do CRQ e a comunicação em 24 h passam a valer só no aceite, quando a RT existe de fato.
- **Evidência:** `supabase/migrations/20261211090000_propostas_prospeccao.sql` (`check_service`, `sync_rt_service`); `src/components/modals.tsx` ("RT da proposta aceita"); `src/components/servicos.tsx`; `e2e/propostas-prospeccao.spec.ts`.

### RN-028 — Status de serviços e clientes (vocabulário único)
- **Objetivo:** mostrar em todas as telas, com a mesma palavra e a mesma cor, em que pé está cada serviço e cada cliente.
- **Descrição:** a palavra da interface é **Status** (nunca "Situação"). O status do serviço é calculado, sem coluna nova no banco: **Proposta**, **Proposta recusada**, **Ativo**, **Travado** (alguma etapa travada), **Atrasado** (não recorrente com prazo vencido), **Concluído** (não recorrente feito), **Encerrado** (recorrente encerrado) e **Cancelado**. O serviço recorrente nunca fica Atrasado. A RT usa Ativo, Encerrado (vencida) e Cancelado. O status do cliente sai dos serviços dele: **Ativo** (tem serviço ativo), **Proposta enviada**, **Prospect**, **Sem serviço ativo** e **Desativado**. Clientes e Serviços têm a coluna Status na lista; as cores seguem o padrão de etiquetas do produto (`docs/UIUX.md`).
- **Gatilho:** abertura de Clientes, Serviços, Dashboard, busca geral ou ficha.
- **Entradas:** status, etapas, prazo e recorrência do serviço; serviços e cadastro do cliente.
- **Condições:** nenhuma.
- **Processamento:** `statusServico` e `statusDaRt` em `src/lib/portal.ts`; `src/lib/status-cliente.ts` para o cliente.
- **Saídas:** etiqueta de status nas listas, fichas e busca.
- **Exceções:** nenhuma; é regra de apresentação.
- **Criticidade:** Média.
- **Impacto Financeiro:** nenhum direto.
- **Impacto Operacional:** o químico vê de relance o que está travado, atrasado ou parado.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `src/lib/portal.ts`, `src/lib/status-cliente.ts`, `src/components/clientes.tsx`, `src/components/servicos.tsx`, `src/components/busca-geral.tsx`.

### RN-029 — Quadro de serviços
- **Objetivo:** dar uma visão de execução de tudo o que está contratado, com mudança de etapa por arrastar.
- **Descrição:** Serviços → Quadro mostra os serviços contratados em quatro colunas: **A iniciar** (início no futuro), **Em andamento**, **Travado** (alguma etapa travada, vale mais que "A iniciar") e **Concluído** (concluídos ou encerrados nos últimos 30 dias). Proposta, recusada e cancelado não entram. Arrastar um cartão pede confirmação na própria tela e só então grava, pelas mesmas ações da ficha: começar hoje, travar (etapa + motivo), destravar, concluir, encerrar (recorrente), encerrar a RT (fluxo da RT) ou reativar (recorrente). Movimentos proibidos não aceitam o cartão e explicam o motivo: nada volta para A iniciar depois de começar; não se trava nem conclui o que não começou; concluído não reabre (recorrente reativa); a RT encerrada só volta por "Desfazer encerramento" e o início da RT muda só em Editar RT; não recorrente com etapas abertas abre a ficha ("Faltam N etapas para concluir."). No celular o quadro vira colunas com rolagem lateral e índice de colunas, sem arrastar.
- **Gatilho:** abertura de Serviços na visão Quadro; cartão solto em outra coluna.
- **Entradas:** status, início, etapas, data de conclusão, recorrência e tipo (RT) do serviço.
- **Condições:** as mesmas das ações da ficha (RN-017, RN-018, RN-022).
- **Processamento:** funções puras `colunaDoServico` e `transicaoExecucao` em `src/lib/quadro-servicos.ts`; componente genérico `src/components/quadro.tsx`.
- **Saídas:** serviço atualizado e aviso; ou a mensagem do bloqueio.
- **Exceções:** as mensagens listadas acima.
- **Criticidade:** Média.
- **Impacto Financeiro:** nenhum direto.
- **Impacto Operacional:** acompanhamento visual de toda a carteira em execução.
- **Impacto Regulatório:** a RT segue as regras do CRQ (RN-001, RN-002) mesmo no quadro.
- **Evidência:** `src/lib/quadro-servicos.ts` e teste, `src/components/quadro.tsx`, `src/components/servicos.tsx`.

### RN-030 — Funil de prospecção
- **Objetivo:** acompanhar a venda do primeiro contato ao contrato, com o valor em jogo em cada fase.
- **Descrição:** Clientes → Funil mostra cartões em quatro colunas: **Prospect** (empresa em prospecção sem proposta), **Proposta enviada**, **Ganho** e **Perdido** (estas duas guardam os últimos 30 dias), com o total de cada coluna. Arrastar dispara a ação da ficha: Prospect → Proposta enviada abre "Nova proposta"; Prospect → Ganho abre "Novo serviço" contratado; Proposta → Ganho é "Cliente aceitou" (na proposta de RT abre o formulário "RT da proposta aceita", RN-027); Proposta → Perdido é "Cliente recusou", com o motivo (RN-026); Perdido → Proposta é "Reabrir proposta". Ficam bloqueados, com o motivo na tela: Ganho não volta (contratado não volta a ser proposta), Prospect não vai para Perdido, Proposta não volta a Prospect e Perdido não vai direto para Ganho.
- **Gatilho:** abertura de Clientes na visão Funil; cartão solto em outra coluna.
- **Entradas:** clientes em prospecção, propostas e suas datas de aceite, recusa e validade.
- **Condições:** as mesmas da proposta (RN-025 a RN-027).
- **Processamento:** `montarFunil`, `transicaoFunil` e `totalFunil` em `src/lib/funil.ts`; tela em `src/components/funil.tsx`.
- **Saídas:** proposta criada, aceita, recusada ou reaberta; total por coluna.
- **Exceções:** as mensagens de bloqueio acima.
- **Criticidade:** Média.
- **Impacto Financeiro:** mostra quanto está em proposta e quanto foi ganho ou perdido.
- **Impacto Operacional:** o químico vê o que precisa de follow-up e por que perde propostas.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `src/lib/funil.ts` e teste, `src/components/funil.tsx`, `src/components/recusar-proposta.tsx`, `supabase/migrations/20261211110000_motivo_da_recusa.sql`.

### RN-031 — Logo do cliente
- **Objetivo:** reconhecer o cliente de relance na lista e na ficha.
- **Descrição:** o químico pode enviar o logo ou uma foto da empresa no cadastro do cliente ou clicando no quadro de logo da ficha, e removê-lo pelo menu ⋮. Aceita JPG, PNG ou WebP de até 15 MB; a imagem é reduzida para caber em 256 px e gravada em WebP. Sem logo, a ficha mostra as iniciais; a lista só reserva o espaço do logo quando algum cliente tem um.
- **Gatilho:** envio ou remoção do logo.
- **Entradas:** arquivo de imagem.
- **Condições:** tipo e tamanho acima; o arquivo fica em `fotos/clientes/<escritório>/<cliente>.webp` e as políticas do Storage só deixam o próprio escritório gravar, trocar, apagar e ler essa pasta.
- **Processamento:** `src/lib/logo-cliente.ts` (redimensiona, envia e grava `clients.logo_url`).
- **Saídas:** logo na lista e na ficha.
- **Exceções:** "Use uma imagem em JPG, PNG ou WebP."; "A imagem passa de 15 MB. Escolha uma menor."
- **Criticidade:** Baixa.
- **Impacto Financeiro:** nenhum.
- **Impacto Operacional:** identificação visual mais rápida.
- **Impacto Regulatório:** nenhum.
- **Evidência:** `supabase/migrations/20261211120000_logo_do_cliente.sql`, `src/lib/logo-cliente.ts`, `src/components/logo-cliente.tsx`, `src/components/clientes.tsx`.

### RN-032 — Diário e agenda: compromissos e prazos no calendário
- **Objetivo:** dar ao químico um só lugar para planejar a semana (o que vai fazer) e provar o que fez (o diário), sem perder prazo de serviço, de RT ou do Financeiro.
- **Descrição:** o item do menu **Diário e agenda** tem duas abas abaixo do título, **Agenda** e **Diário técnico**; a Agenda tem as visões **Semana**, **Mês** e **Lista** (calendário, em `/agenda`, com a visão na URL, ex.: `/agenda?visao=mes`) e **Diário técnico** (em `/diario`); no celular entra a visão **Dia**, que é a que abre primeiro. O calendário mostra, cada tipo com sua cor e legenda: compromissos; prazos de etapa (etapas não concluídas de serviços ativos); prazo do serviço não recorrente; fim de contrato recorrente; comunicação ao CRQ pendente (no prazo de 24 horas do início ou, se vencida ou se for de encerramento, no dia de hoje); validade de proposta em aberto; fim de vigência da RT ativa ou pendente; honorários a receber; carnê-leão no último dia útil do mês (só para quem declara no CPF); e os registros do diário no dia em que foram feitos. Prazos são de dia inteiro. O **compromisso** (visita técnica, reunião, treinamento ou outro) tem título, cliente e serviço opcionais, dia, horário ou dia inteiro, local, observações e lembretes (na hora, 15 min, 1 hora, 1 dia antes; padrão 1 dia e 1 hora).
- **Gatilho:** abrir Diário e agenda; criar, editar, arrastar, marcar como feito ou cancelar um compromisso; arrastar um prazo de etapa ou do serviço.
- **Entradas:** compromissos (`appointments`; só os que terminaram há até 90 dias e todos os futuros; os mais antigos não aparecem na Agenda), serviços e etapas, RTs, ações do diário, honorários a receber, regime de imposto do perfil.
- **Condições:** toda a equipe do escritório vê os compromissos de todos; só quem criou ou o titular do escritório altera (RLS e mensagem "Só quem criou o compromisso ou o titular do escritório podem mudá-lo."). O banco confere que cliente, serviço, responsável e registro do diário são do mesmo escritório e que o serviço é do cliente escolhido; fim não pode ser antes do início. O id do evento no Google e a origem do compromisso só o servidor grava; escritório e dono só na criação (migration `20261211160000_compromissos_colunas_protegidas.sql`). Só compromissos, prazos de etapa e prazos do serviço não recorrente podem ser arrastados (no computador); os demais itens mudam na tela de origem. No celular não há arraste.
- **Processamento:** `src/lib/agenda.ts` monta os itens do período (função pura testada). Compromisso arrastado muda na hora, com **Desfazer** por alguns segundos. Prazo de etapa ou do serviço arrastado pede confirmação ("Mudar prazo") e grava um registro no histórico do serviço com a data antiga e a nova. **Registrar no diário** abre o registro já preenchido (cliente, serviço, categoria e texto) e, ao salvar, liga o registro ao compromisso e o marca como feito. Cancelar pede confirmação. Toda mudança dispara a sincronização com a Google Agenda em segundo plano, e abrir a página traz antes o que mudou no Google (RN-033).
- **Saídas:** calendário e lista atualizados; registro no histórico do serviço (prazo arrastado); registro no diário (Registrar no diário); eventos na agenda RTQuímico do Google (compromissos do próprio químico com os lembretes dele; prazos do escritório), com id fixo por item, gravado em `appointments.google_event_id`.
- **Exceções:** o compromisso pode durar vários dias ou passar da meia-noite (campo **Até o dia**), e início igual ao fim vale; "O fim precisa ser depois do início."; "O dia em que termina precisa ser o mesmo ou depois do dia de início."; "Escreva o título do compromisso."; "O prazo não pode ser antes do início do serviço."; sem permissão, a mensagem acima. O que o químico muda na agenda RTQuímico do Google volta ao RTQuímico pelas regras da RN-033.
- **Criticidade:** Alta.
- **Impacto Financeiro:** honorário a receber e carnê-leão visíveis no calendário reduzem atraso de cobrança e multa.
- **Impacto Operacional:** planejamento da semana e prazos num só lugar; registro no diário a partir do compromisso, com menos digitação.
- **Impacto Regulatório:** comunicação ao CRQ e vigência da RT no calendário; histórico do serviço guarda cada mudança de prazo.
- **Evidência:** `supabase/migrations/20261211130000_compromissos.sql`, `src/lib/agenda.ts`, `src/lib/agenda.test.ts`, `src/components/agenda.tsx`, `src/components/agenda-calendario.tsx`, `supabase/functions/_shared/agenda-eventos.ts`, `supabase/functions/_shared/google.ts`.

### RN-033 — Google Agenda nos dois sentidos
- **Objetivo:** o químico que vive no Google Agenda do celular pode mudar compromissos e datas de prazo lá, sem abrir o RTQuímico, sem que os prazos legais e financeiros saiam do controle do RTQuímico.
- **Descrição:** a agenda RTQuímico do Google de quem conectou é lida e aplicada no RTQuímico (decisões A3 e A4 de `docs/PLANO_AGENDA.md`). **Compromissos** são livres: evento novo criado na agenda RTQuímico vira compromisso do químico (tipo Outro, origem Google); mudar título, horário, dia inteiro, local, descrição ou lembretes muda o compromisso; apagar deixa o compromisso com status Cancelado, e trazer o evento de volta no Google ("Desfazer") reabre o compromisso como Agendado, se isso for mais recente que o cancelamento. **Prazo da etapa e prazo do serviço não recorrente:** mudar a data no Google muda o prazo e grava no histórico do serviço "… mudou de dd/mm/aaaa para dd/mm/aaaa (pelo Google Agenda)."; apagar não apaga nada (o evento volta). **Vigência de RT, comunicação ao CRQ, honorários, validade de proposta, carnê-leão e fim de contrato** só mudam no RTQuímico: mexer ou apagar no Google é desfeito na sincronização seguinte. Eventos repetidos criados no Google ficam só no Google.
- **Gatilho:** aviso do Google a cada mudança na agenda (canal `events.watch`, renovado antes de vencer); reserva do banco a cada 10 minutos; abrir Diário e agenda; **Atualizar agora** no Perfil; toda mudança feita no RTQuímico.
- **Entradas:** eventos alterados desde a última leitura (`syncToken`), compromissos do químico, prazos de etapa e de serviço do escritório.
- **Condições:** só químicos conectados; só compromissos do próprio químico e prazos do escritório dele (as mesmas permissões da tela; o banco continua validando). Se o mesmo item mudou nos dois lados, vale a mudança mais recente. O prazo do serviço não pode ficar antes do início (a data volta).
- **Processamento:** o evento recebido é comparado com o que o RTQuímico gravaria; igual é ignorado (sem laço). Depois da leitura, a agenda do Google é regravada só no que difere do RTQuímico.
- **Saídas:** compromissos e prazos atualizados; registro no histórico do serviço; aviso "Agenda atualizada com o Google: N mudanças." na Agenda e no Perfil.
- **Exceções:** agenda RTQuímico apagada no Google: "a agenda RTQuímico foi apagada no Google; desconecte e conecte de novo" no painel do Perfil. Mudança recusada pelo banco é desfeita no Google.
- **Criticidade:** Média.
- **Impacto Operacional:** o químico reagenda visitas pelo celular; a equipe vê a mudança no calendário do escritório.
- **Impacto Regulatório:** vigência da RT e comunicação ao CRQ não podem ser alteradas fora do RTQuímico.
- **Evidência:** `supabase/migrations/20261211140000_google_agenda_dois_sentidos.sql`, `supabase/functions/_shared/agenda-leitura.ts`, `src/lib/agenda-leitura.test.ts`, `supabase/functions/_shared/google.ts`, `supabase/functions/google-aviso/index.ts`, `docs/GOOGLE_AGENDA.md`.

### RN-034 — Notificações push da Agenda
- **Objetivo:** o químico em campo é avisado, perto da hora, do compromisso e do prazo que não pode perder, sem abrir o RTQuímico.
- **Descrição:** o químico ativa as notificações em cada aparelho (Perfil → painel **Notificações**, ou o sino da Agenda) e recebe avisos push do navegador ou do app instalado (decisão A5 de `docs/PLANO_AGENDA.md`). **Compromisso** avisa pelos lembretes marcados nele (na hora, 15 min, 1 hora, 1 dia antes), só ao responsável, enquanto estiver agendado. **Prazos do sistema** (prazo de etapa, prazo do serviço, fim de contrato, validade de proposta, fim da vigência da RT, comunicação ao CRQ, honorário a receber, carnê-leão) avisam às 8h (horário de Brasília) com a antecedência que cada usuário escolhe: no dia, 1, 3 ou 7 dias antes (sem escolha, 1 dia antes). Item de dia inteiro sempre avisa às 8h. O toque no aviso abre a Agenda no dia e nos detalhes do item. No iPhone só funciona com o RTQuímico instalado na tela inicial.
- **Gatilho:** agendamento do banco a cada 5 minutos (`pg_cron` + `pg_net`).
- **Entradas:** compromissos do químico, prazos do escritório, honorários e regime tributário do químico, aparelhos inscritos, preferência de antecedência.
- **Condições:** só químicos ativos de escritório não arquivado nem pausado, com aparelho inscrito. O aviso vale por 10 minutos depois do horário (sem aviso atrasado nem de item criado em cima da hora). Nunca repete o mesmo item no mesmo horário; mudar a data do item gera um aviso novo. Compromisso feito ou cancelado, prazo cumprido e honorário recebido não avisam.
- **Processamento:** `supabase/functions/_shared/lembretes.ts` calcula os disparos (função pura testada); a função `lembretes-agenda` reserva o aviso em `reminders_sent`, envia o Web Push (VAPID), solta a reserva se nenhum aparelho aceitou por falha de rede e apaga a inscrição que o navegador cancelou (404/410); serviço de push fora da lista não é apagado, só registrado no log. Com muitos aparelhos, a rodada lê as inscrições em páginas e para de começar usuários novos depois de 100 s (os que ficam entram na rodada seguinte, numa fila que gira). Mais de 3 avisos de uma vez viram um resumo.
- **Saídas:** notificação no aparelho; registro em `reminders_sent`.
- **Exceções:** navegador sem suporte, permissão bloqueada, iPhone sem instalar e ambiente sem chaves mostram a explicação no painel; ao sair da conta o aparelho deixa de receber os avisos de quem saiu.
- **Criticidade:** Média.
- **Impacto Operacional:** menos prazo e visita esquecidos; o aviso complementa (não substitui) os lembretes da Google Agenda.
- **Impacto Regulatório:** o aviso de comunicação ao CRQ reforça o prazo de 24 horas, sem alterar a regra.
- **Evidência:** `supabase/migrations/20261211150000_notificacoes_push.sql`, `supabase/functions/_shared/lembretes.ts`, `supabase/functions/lembretes-agenda/index.ts`, `src/lib/lembretes.test.ts`, `public/sw.js`, `src/components/notificacoes.tsx`, `e2e/notificacoes.spec.ts`, `docs/NOTIFICACOES_PUSH.md`.

### Tabela-resumo das Regras de Negócio

| ID | Nome | Área | Criticidade |
|---|---|---|---|
| RN-001 | Regra do CRQ: limite de empresas com RT em vigor por químico | Regulatória / Capacidade | Alta |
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
| RN-016 | Serviço recorrente ou não recorrente e % concluído | Domínio / Serviços | Alta |
| RN-017 | Etapas montadas pelo químico e trava com motivo | Domínio / Serviços | Alta |
| RN-018 | Status do serviço: conclusão só com todas as etapas feitas (não recorrente) | Domínio / Serviços | Média |
| RN-019 | Modelo de etapas do serviço | Produtividade | Baixa |
| RN-020 | IA do cliente e da carteira | Inteligência / Custo | Média |
| RN-021 | Valor recorrente por mês × não recorrente em andamento | Financeiro / Métricas | Média |
| RN-022 | A RT é um serviço | Domínio / Serviços | Alta |
| RN-023 | A RT é só um tipo de serviço, sem destaque exclusivo na plataforma | Produto / Experiência | Média |
| RN-024 | Catálogo de consultoria química e segmento do cliente | Domínio / Catálogo | Baixa |
| RN-025 | Empresa em prospecção | Domínio / Cadastro | Média |
| RN-026 | Proposta comercial | Domínio / Serviços | Alta |
| RN-027 | Proposta de RT | Regulatória / Serviços | Alta |
| RN-028 | Status de serviços e clientes (vocabulário único) | Produto / Experiência | Média |
| RN-029 | Quadro de serviços | Domínio / Serviços | Média |
| RN-030 | Funil de prospecção | Domínio / Vendas | Média |
| RN-031 | Logo do cliente | Domínio / Cadastro | Baixa |
| RN-032 | Diário e agenda: compromissos e prazos no calendário | Domínio / Rotina | Alta |
| RN-033 | Google Agenda nos dois sentidos | Integração / Rotina | Média |
| RN-034 | Notificações push da Agenda | Integração / Rotina | Média |

---

## 16. Papéis e Permissões

| Papel | Responsabilidade | Permissões |
|---|---|---|
| `superadmin` | Dono do SaaS | Visão global de todos os tenants, métricas e receita; sobrepõe o isolamento. Único que altera a regra do CRQ (RN-001), os limites dos planos e o catálogo/modelos da plataforma. |
| `tenant_admin` | Contratante principal do workspace | Gerencia workspace, assinatura e membros; acesso à Administração. |
| `tenant_member` | Químico atuante | Registra RTs, ações e conformidade; vê e edita os clientes e serviços do escritório e conversa com a IA (cada um vê só as próprias conversas); sem privilégios administrativos. |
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
| Aplicar a regra do CRQ (limite configurável de empresas com RT por químico) no banco (trigger) | Garantir a regra de forma inviolável | Segurança regulatória |
| Separar a regra do CRQ do limite do plano (10/12/2026) | Número de empresas com RT é regra regulatória, igual para todos; o plano deixa de vender "mais RTs" e limita só químicos no escritório e pedidos à IA | RN-001 e RN-012 mudam; o plano Personalizado não pode prometer mais RTs por químico |
| Clientes e serviços sem limite em nenhum plano (10/12/2026) | Não penalizar o consultor que cresce a carteira; custo real está na IA e na equipe | Monetização por químicos e pedidos à IA |
| O químico monta as etapas dos serviços (opcionais em qualquer um); a plataforma não traz etapas de AFE, licença etc. (10/12/2026) | Não afirmar etapa regulatória sem validação; o modelo vira padrão só depois de validado com o químico consultor | RN-016, RN-017, RN-019; modelos padrão da plataforma ficam para depois |
| Reposicionar o produto como portal do químico consultor, com serviços e IA por cliente (10/12/2026) | A RT é só um dos serviços que o consultor vende; os serviços não recorrentes e o controle por etapas são a dor mais forte | Nova camada de valor (§13.8 a §13.10); landing e SEO ainda com texto de RT |
| O químico cadastra o cliente e cria os serviços que vende a ele; a palavra "projeto" sai do produto e do banco (regra de produto definida em 10/12/2026) | Um vocabulário único e simples para tudo o que o consultor vende | Tabelas `projects`/`project_stages` viram `services`/`service_stages` (RN-016) |
| Todo serviço é declarado recorrente (valor por mês) ou não recorrente (valor do serviço inteiro) (10/12/2026) | Separar o que entra todo mês do que é entrega com começo e fim, sem classificar lançamento à mão | RN-016, RN-018, RN-021; Dashboard "Recorrente por mês" e "Em andamento" |
| A RT é um dos serviços, com as regras extras do CRQ; seus dados só mudam pelo formulário da RT (10/12/2026) | Uma visão única por cliente sem duplicar cadastro nem perder a regra do CRQ | RN-022; RT, Projetos e Conformidade saem do menu e viram parte de Serviços |
| A RT é apenas um tipo de serviço; nada na plataforma dá destaque exclusivo a ela (10/12/2026) | Um produto de consultor que vende vários serviços não pode ter uma área própria só para um deles; o que é específico da RT (CRQ) fica na ficha dela | RN-023; saem a aba RT, o Quadro do CRQ (kanban), o botão "Nova RT", os cartões de RT do Dashboard e o contador do limite no menu |
| Redesenho das telas no padrão de ERP e home banking (11/12/2026) | Menos texto e mais leitura de relance; tudo resolvido dentro do sistema | Coluna Status em Clientes e Serviços (RN-028); Quadro de serviços (RN-029) e Funil (RN-030) voltam o kanban, agora de todos os serviços; Financeiro com abas, período, faixa de resumo e extrato por dia; título sem descrição nem "Como usar esta tela"; Central de ajuda no menu do nome; Radar regulatório e Biblioteca de POPs como cartões informativos no grupo Consulta, recolhido por padrão; confirmações sempre na tela, nunca na janela do navegador; ícone de copiar ao lado de telefone e e-mail; logo do cliente (RN-031) |
| Agenda junto do Diário técnico, num item só do menu, **Diário e agenda** (11/12/2026) | O que o químico vai fazer (compromissos e prazos) e o que ele fez (diário) são a mesma rotina; o Google Agenda é a referência de uso | `/agenda` (Semana, Mês, Lista; Dia no celular) e `/diario` (Diário técnico); compromissos novos; prazos do sistema no calendário; envio ao Google com todos os prazos e os compromissos (só de ida até a fase 2 de `docs/PLANO_AGENDA.md`) |
| Notificações push do próprio RTQuímico perto dos eventos, além dos lembretes do Google (11/12/2026) | O químico em campo vive no celular e o aviso precisa abrir direto no item; o Google continua opcional | RN-034; prazos às 8h com antecedência escolhida pelo usuário; compromissos pelos lembretes de cada um; chaves VAPID só nos secrets |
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
| O limite de empresas do CRQ vale igual em todos os CRQs regionais? Uma empresa pode ter mais de um RT ao mesmo tempo? (Hoje: por químico, contando empresas distintas.) | Produto | Validar com o químico consultor e com os CRQs |
| Quais são as etapas típicas de cada serviço (licença sanitária, AFE, parecer, FDS, água de poço, piscina)? Como se cobra um serviço não recorrente (valor fechado, por etapa, por hora)? Há prazos e renovações a alertar? | Produto | Coletar com o químico consultor; as etapas viram modelo padrão da plataforma (RN-019), editável na aba Serviços da gestão |
| Etapa vencida e serviço travado devem virar alerta gravado (notificação, agenda)? Hoje só aparecem no Dashboard. | Produto + Engenharia | Decidir e, se sim, estender `alerts` |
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
- **Funcionalidades:** múltiplos membros por workspace, portal do cliente aprimorado, POPs colaborativos (RN-010), conformidade avançada (RN-009). **Entregue em 10/12/2026 (portal do químico consultor):** clientes, serviços recorrentes ou não recorrentes com etapas opcionais, a RT como um dos serviços, valores "Recorrente por mês" e "Em andamento" e IA do cliente e da carteira (RN-015 a RN-022). Também a aba **Serviços** na gestão (catálogo e etapas padrão). **Falta:** publicar o modelo de serviços (código alterado em 10/12/2026, ainda não publicado), alertas gravados de etapa vencida e serviço travado, e o nome do produto (a landing e o SEO já falam com o químico consultor desde 10/12/2026).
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
| Cliente | Empresa ou pessoa atendida pelo químico; a ficha reúne serviços (a RT inclusa), histórico, documentos e IA (RN-015). |
| Serviço | Item que o químico vende a um cliente (RT, consultoria mensal, licença sanitária, AFE, parecer, FDS etc.), declarado recorrente ou não recorrente, com etapas opcionais (RN-016). |
| Etapa | Passo de um serviço, montado pelo químico; pode ficar travada, com motivo (RN-017). |
| Recorrente × não recorrente | Recorrente: valor por mês, status Ativo até Encerrado (a RT é um serviço recorrente). Não recorrente: valor do serviço inteiro, Em andamento até Concluído ou Cancelado (RN-016, RN-021). |
| Prospecção | Empresa que o químico está conquistando e ainda não contratou; fica em Clientes, filtro Prospecção, e vira cliente quando um serviço dela fica ativo (RN-025). |
| Proposta | Serviço antes do aceite do cliente, com escopo, valor, condições e validade; aceita, vira serviço ativo (RN-026). |
| Regra do CRQ | Máximo de empresas com RT em vigor por químico (número configurável pelo superadmin), igual em todos os planos (RN-001). |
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
| 11/12/2026 | **RT vencida, alertas de vigência e diário imutável** (RTQ-16, RTQ-15 e RTQ-22, migrations `20261211170000_rt_vencida.sql`, `20261211180000_alertas_de_vigencia.sql` e `20261211190000_diario_imutavel.sql`). **RN-006:** a RT vira Vencida quando a vigência passa, sai da regra do CRQ e ganha o alerta `rt_vencida`; vigência nova renova. **RN-003:** os alertas `vencimento_30` e `vencimento_7` passam a ser gravados por um job diário (antes só existiam os tipos); saiu de §19 a questão de como dispará-los. **RN-004:** `rt_vencida` é vermelho. **RN-008:** o diário fica imutável no banco (RTQ-22): só ler e registrar; anexo do registro não muda nem some. |
| 11/12/2026 | **Diário e agenda, fase 3: notificações push** (a partir de `docs/PLANO_AGENDA.md`, `docs/NOTIFICACOES_PUSH.md`, `supabase/migrations/20261211150000_notificacoes_push.sql`, `supabase/functions/_shared/lembretes.ts`, `supabase/functions/lembretes-agenda` e `public/sw.js`; só no local, ainda não publicado em produção): nova RN-034 (avisos push de compromissos e prazos, antecedência por usuário, janela de 10 minutos, sem repetir) e decisão de produto correspondente no §18. |
| 11/12/2026 | **Diário e agenda, fase 2: Google → RTQuímico** (a partir de `docs/PLANO_AGENDA.md`, `supabase/migrations/20261211140000_google_agenda_dois_sentidos.sql`, `supabase/functions/_shared/agenda-leitura.ts`, `supabase/functions/_shared/google.ts` e `supabase/functions/google-aviso`; só no local, sem deploy). Nova RN-033 (regras A4); RN-032 deixa de dizer que o envio é só de ida. |
| 11/12/2026 | **Diário e agenda, fase 1** (a partir de `docs/PLANO_AGENDA.md`, `supabase/migrations/20261211130000_compromissos.sql`, `src/lib/agenda.ts`, `src/components/agenda.tsx` e `supabase/functions/_shared/agenda-eventos.ts`): nova RN-032 (calendário com compromissos, prazos do sistema e registros do diário; arraste com desfazer ou confirmação; Registrar no diário; envio ao Google); decisão no §18; menu "Diário técnico" passa a "Diário e agenda". |
| 11/12/2026 | **Redesenho das telas** (a partir de `docs/UIUX.md`, `src/lib/portal.ts`, `src/lib/quadro-servicos.ts`, `src/lib/funil.ts`, `src/lib/logo-cliente.ts` e das migrations `20261211110000_motivo_da_recusa.sql` e `20261211120000_logo_do_cliente.sql`; ainda não publicado em produção). Novas RN-028 (Status), RN-029 (Quadro de serviços), RN-030 (Funil de prospecção) e RN-031 (Logo do cliente). RN-018 passa a se chamar "Status do serviço"; RN-023 ganha as visões Lista e Quadro em Serviços; RN-025 cita o Funil; RN-026 ganha o motivo da recusa. Nova decisão em §18. |
| 10/12/2026 | **Prospecção e proposta comercial** (curadoria de documentação, a partir de `supabase/migrations/20261211090000_propostas_prospeccao.sql`, `src/lib/segmentos.ts`, `src/lib/proposta.ts`, `src/components/servicos.tsx` e `src/components/clientes.tsx`; ainda não publicado em produção). **RN-024 a RN-027 novas** (catálogo de consultoria química e segmento, empresa em prospecção, proposta comercial, proposta de RT); RN-001 (proposta de RT não conta no limite), RN-015, RN-016, RN-020 e RN-021 ajustadas; §9, §13.11, §14 e glossário atualizados. |
| 10/12/2026 | **A RT é só um tipo de serviço** (curadoria de documentação, a partir de `src/components/servicos.tsx`, `src/components/pages.tsx`, `src/components/layout.tsx`, `src/App.tsx` e `src/lib/rotas.ts`; decisão de produto de 10/12/2026: nada na plataforma dá destaque exclusivo à RT). **Nova RN-023.** Serviços vira uma lista única com filtros; saem a aba RT, o Quadro do CRQ (kanban), a coluna e o cartão de conformidade, o botão "Nova RT" e os cartões de RT do Dashboard; comunicação ao CRQ e Conformidade passam para a ficha do serviço da RT; o Dashboard fica por serviços ("O que fazer agora"). **RN-001:** o limite do CRQ aparece só no cadastro e na ficha da RT (saiu do menu lateral e do Dashboard) e o título deixa de trazer o número, que é configurável. **RN-009 e RN-022** ajustadas à nova tela. |
| 10/12/2026 | **Modelo de clientes e serviços** (curadoria de documentação, a partir de `supabase/migrations/20261210100000_servicos.sql` e `src/components/servicos.tsx`; regra de produto definida em 10/12/2026). A palavra "projeto" sai do produto e do banco (`projects` → `services`, `project_stages` → `service_stages`, `project_id` → `service_id`). **RN-016 reescrita:** todo serviço é declarado recorrente (valor por mês; Ativo até Encerrado, pode reativar; fim do contrato opcional e sem alerta) ou não recorrente (valor do serviço inteiro; Em andamento até Concluído ou Cancelado); etapas opcionais; catálogo com `recurring` e `is_rt` (tipos "Responsabilidade técnica" e "Consultoria mensal"). **RN-018 ajustada:** conclusão só com todas as etapas feitas vale para o não recorrente. **RN-021 reescrita:** "Recorrente por mês" e "Em andamento" no Dashboard; Financeiro em recorrentes (RT inclusa), não recorrentes e avulsos. **RN-022 nova:** a RT é um serviço 1:1 mantido por gatilho. Menu do químico passa a Dashboard, Clientes, Serviços, Diário técnico, POPs, Financeiro (RT, Projetos e Conformidade viram parte de Serviços); ficha do cliente com abas Resumo, Serviços, Histórico, Documentos e IA do cliente. Código alterado e ainda não publicado. |
| 10/12/2026 | **Portal do químico consultor** (curadoria de documentação, a partir das migrations `20261210090000` a `20261210090300` e do código de `src/` e `supabase/functions/`). **RN-001 reescrita:** deixa de ser limite do plano (RTs por químico, `enforce_active_rt_limit`, `plan_limits.rts_per_chemist`) e vira regra do CRQ por **empresas distintas**, igual em todos os planos, ajustável só pelo superadmin (`platform_settings.crq_max_active_rts`, trigger `rt_crq_limit`). **RN-012** passa a descrever que o plano limita só químicos e pedidos à IA. **Novas RN-015 a RN-021:** cliente, projeto e % concluído, etapas montadas pelo químico e trava com motivo, conclusão só com todas as etapas feitas, modelo de etapas do serviço, IA do cliente e da carteira, honorário por cliente e por serviço (RN-021, reescrita depois, ver entrada acima). Ajustados §1, §9, §10, §13 (novos 13.8 a 13.10), §14, §16, §18, §19, §20, §21, §24. A RN-001 já havia mudado em 08/12/2026 (limite por químico no banco) sem registro neste changelog. |
| 22/07/2026 | **Correção de evidência em RN-003** (curadoria de documentação): a nota anterior dava a entender que o alerta de vencimento (30/7 dias) já era gerado internamente e só faltava o canal externo (e-mail/push). Confirmado por leitura de código (`supabase/migrations/20260610085000_rtquimica_schema.sql`, `src/lib/format.ts`, `src/components/pages.tsx`) que **não existe geração alguma do registro `vencimento_30`/`vencimento_7`** — nem trigger, nem `pg_cron`, nem edge function; o único cálculo (`daysUntil()`) é client-side, sob demanda, no Dashboard, sem persistência em `alerts`. Questão em aberto (§19) reescrita para refletir essa lacuna mais fundamental. Achado originado em `docs/ANALISE_VIABILIDADE_VISAO_DE_PRODUTO.md` (análise consultiva do par-senior); esta atualização registra apenas o fato/evidência — a decisão de reordenar roadmap/prioridades (§18/§21/§23) permanece pendente de avaliação do owner. |
| 20/07/2026 | Formalizada a proposta **Kit de Defesa em Fiscalização** (§6, §13.7, §18, §19, §21, §23) como diferencial/roadmap — **proposta, ainda sem implementação no código, sem RN associada**. Registrada a decisão de priorizar esse kit como refinamento do investimento em relatório PDF, reordenando a fila em relação às notificações externas (e-mail/push), e a questão em aberto sobre validação jurídica do formato do kit com especialista do CRQ. |
| 12/07/2026 | Versão inicial do documento (Draft). |

---

_Documento de Visão de Produto & Regras de Negócio — RTQuímico. Status: Draft (última atualização: 11/12/2026, RT vencida e alertas de vigência). Base para decisão de priorização e investimento; regras de negócio derivadas de evidência no código._
