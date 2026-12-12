# Plano: IA imersiva no RTQuímico

**Data:** 12/12/2026. **Situação:** proposta, sem nada implementado.

**De onde veio.** Este documento é o acordo entre um especialista de produto e um especialista de arquitetura de software. Os dois foram chamados pelo PO (Bruno) e debateram em três rodadas: proposta de cada um, crítica cruzada e fechamento. O especialista de produto redigiu o acordo, e o de arquitetura validou a parte técnica.

**Motivação do PO:** "a IA está integrada, mas não é destaque. Muitos fluxos são manuais; quero a IA mais imersiva, ajudando o químico."

**Ressalvas:**
- **Provedor (conferido na documentação da DeepSeek em 12/12/2026):** o modelo que o produto já usa, `deepseek-flash`, lê imagem junto com o texto (JPEG, PNG, GIF e WebP) desde a linha V4 com visão (agosto de 2026). A API também tem envio de arquivos (`POST /files`) para PDF e Office. Leitura de foto entra no plano sem provedor novo (decisão do PO, 12/12/2026). O `deepseek-v4-pro` é só texto.
- Os custos são estimativas do arquiteto e precisam ser conferidos no preço atual da DeepSeek.
- O que se diz sobre a rotina dos químicos é hipótese a validar com o Mateus.

Base técnica atual: [PLANO_IA.md](PLANO_IA.md).

---

## 1. Diagnóstico: por que a IA não aparece

**O que o químico vê hoje.** A IA está em quatro botões, cada um numa tela:
- **Redigir com IA**, no diário;
- **Explicar com IA**, no Radar;
- **Gerar rascunho com IA**, nos POPs;
- **Perguntar à IA**, em Serviços.

Ela só age quando alguém clica. Só produz texto, e cada botão resolve um pedaço do trabalho, sem ligação com os outros.

**Trabalho que continua manual:**
- registrar a visita depois que ela acontece;
- transformar uma norma nova ou um documento em prazo e tarefa;
- cadastrar, montar proposta, lançar no financeiro e marcar o checklist.

**Por que a arquitetura atual não deixa a IA ir além:**
1. **Nada dispara sozinho.**
   - Nenhuma chamada à IA acontece por um evento do sistema.
   - Até a coleta do Radar só roda quando alguém abre a tela, embora o pg_cron já exista.
2. **A IA não propõe ações.** Ela não consegue sugerir "criar compromisso" ou "concluir etapa".
3. **O contexto vai inteiro a cada pergunta.**
   - Até 60 mil caracteres por chamada, sem resumo por cliente.
   - Não há memória entre telas.
4. **A IA não lê documentos.** Os PDFs e as fotos ficam só como arquivo, embora o modelo já aceite imagem.
5. **A mesma norma é paga várias vezes.** O cache do Radar é por usuário.
6. **Não há medida de qualidade.** O sistema não sabe se o químico aceitou, editou ou descartou o que a IA sugeriu. O log de uso não tem escritório nem custo.

## 2. Problema de LGPD encontrado: corrigir já

O contexto enviado à DeepSeek pela conversa sobre o cliente leva CPF ou CNPJ, razão social e o nome do contato do cliente. Isso está em `contextoDoCliente`, no arquivo `supabase/functions/_shared/ia-cliente.ts`.

**Situação (12/12/2026):** corrigido no código (card RTQ-65); vai para produção na próxima entrega. Cards da etapa 1: RTQ-66 a RTQ-72; decisões do Mateus: RTQ-73.

**A correção não depende de nenhuma etapa do plano:**
- `contextoDoCliente` deixa de mandar `document`, `document_kind` e `contact_name`, e esses campos saem do tipo `LinhaCliente`. O número da ART ou da TRT continua, porque é dado do serviço e não da pessoa.
- `supabase/functions/ia/index.ts` troca `clients.select("*")` por colunas explícitas, sem documento, contato, e-mail e telefone.
- Um teste em `src/lib/ia-cliente.test.ts` garante que o contexto não leva CNPJ, CPF nem contato, mesmo quando o cadastro tem esses dados.

**O que fica de fora:** texto livre (observações e diário) pode conter dado pessoal. Isso fica para a revisão jurídica.

## 3. Princípios comuns

- **A IA sugere e o químico confirma.** Nada vai para o diário, o CRQ ou o cliente sem confirmação, e a IA nunca grava direto em `technical_actions`.
- **Regra fica no banco, em SQL; o modelo só entra onde há linguagem** (redigir, ler, explicar, extrair). Isso mantém o custo baixo.
- **A IA aparece no lugar e na hora do trabalho:** painel do dia, ficha do cliente, Radar e Registrar ação. Sem chat flutuante e sem brilhinhos.
- **Um formato único para tudo:** a tabela `ai_suggestions`, com o retorno do químico (aceita, editada, dispensada ou expirada) e a trilha.
- **A IA automática nunca usa nem bloqueia a cota do químico.** O "Redigir com IA" funciona sempre.
- **O mínimo de dados vai ao modelo:** sem CPF, CNPJ ou contato. Para cruzar normas, só o CNAE e a atividade.

## 4. As propostas

| # | Proposta | O que muda para o químico | Esforço | Etapa |
|---|---|---|---|---|
| P1 | Caixa de entrada e resumo do dia | Ao abrir o painel, vê poucos cartões com o que pede atenção | M | 1 |
| P2 | Radar que conhece a carteira | Só as normas que afetam os clientes dele, com a tarefa já proposta | M | 1 |
| P3 | Fim de visita (ditado → diário) | Fala o que fez no celular e confirma o registro pronto | P–M | 1 |
| P4 | Documento vira prazo | Sobe a licença e confirma a validade extraída | G, em partes | 1.5, depende de teste |
| P5 | Copiloto em cada tela, relatório e fechamento do mês | Texto aparecendo enquanto é gerado; relatório do período e resumo do mês prontos | M | 2 |
| P6 | Assistente que propõe ações | "Cria um serviço de RT para a empresa X": a IA monta o formulário | G | 3 |

### P1. Caixa de entrada e resumo do dia
- **Para o químico:**
  - Ao abrir o painel, vê poucos cartões priorizados ("a vigência de X vence em 12 dias", "etapa travada") e um texto curto.
  - Aceitar abre o formulário normal já preenchido; dispensar é um toque.
  - Cartão ignorado expira em 7 dias.
- **Técnico:**
  - Uma view SQL `pendencias_do_quimico` decide o que entra.
  - Um job diário do pg_cron chama, via pg_net, uma Edge Function nova, `ia-worker`, com a operação `briefing_redigir`. Ela só redige.
  - O resultado vai para `ai_suggestions`.
- **Limite da etapa 1:** três tipos de sugestão. Cada formulário precisa aprender a receber dados de fora, e é isso que deixa o esforço em M.
  - compromisso;
  - nota no cliente;
  - rascunho de diário.
- **Custo:** cerca de 5 mil tokens por químico por dia, menos de US$ 0,50 por escritório por mês (estimativa).
- **Risco:** ruído. A mitigação é o teto de cartões, a expiração e o botão "não é relevante".

### P2. Radar que conhece a carteira (o diferencial do produto)
- **Para o químico:** o Radar mostra o cartão "A norma X afeta a empresa Y: criar tarefa?", com a justificativa e o trecho da norma. Ele também pode anotar no cliente.
- **Técnico:**
  - A coleta passa a ser automática, a cada 3 horas. A Edge Function `radar` passa a aceitar o segredo do cron, guardado no Vault, no mesmo padrão de `lembretes-agenda`.
  - Uma tabela nova, `regulatory_item_tags`, guarda para cada norma as divisões CNAE, os temas, o órgão, o tipo de ato, a vigência, o resumo e os trechos de origem. Cada norma é classificada uma vez para todos os escritórios, e o resumo global substitui o cache por usuário (`ai_radar_explanations`).
  - O cruzamento com os clientes é um join no banco. Para isso entra a coluna gerada `cnae_divisao` (2 dígitos) em `clients` e em `technical_responsibilities`.
  - A IA só roda por escritório onde houve correspondência, e recebe os CNAEs, não os nomes dos clientes.
  - A classificação global é uso "de sistema", sem químico dono: `ai_usage_log.user_id` passa a aceitar nulo e há um teto próprio.
- **Custo:** poucos dólares por mês, fixos, para a classificação global (estimativa).
- **Risco:**
  - **Cobertura do CNAE.** `clients.cnae` é texto livre e pode estar vazio. Medido em produção em 12/12/2026:
    - nenhum cliente e nenhuma RT, em nenhum escritório, tem o código CNAE;
    - a descrição da atividade está em 9 de 14 clientes da Mariana e em 14 de 15 do Mateus;
    - o segmento está em 13 de 14 e em 14 de 15;
    - o CNPJ está em 13 de 14 e em 13 de 15.

    O app já grava o código quando o químico busca o CNPJ no cadastro (`src/lib/cnpj.ts`); o vazio vem da massa de teste, que só tem a descrição. Consequências para o P2:
    - a massa de teste ganha o código CNAE coerente com a descrição (seed e produção), senão o cruzamento não tem o que testar;
    - o cruzamento usa o código quando existe e, sem ele, a descrição e o segmento;
    - o Radar tem 91 normas de 7 fontes, 50 delas dos últimos 30 dias: a classificação inicial cabe numa execução só.
  - **Invenção de normas.** A mitigação é o trecho de origem e as normas vindas só da base do Radar.

### P3. Fim de visita (ditado → diário)
- **Para o químico:**
  - No celular, ele usa o microfone do próprio teclado, fala o que fez e recebe um rascunho com cliente, serviço, categoria, data e texto.
  - Recebe também os acompanhamentos sugeridos, que viram sugestões de compromisso.
  - Ele confirma e o registro vai para o diário.
- **Técnico:**
  - Operação nova `visita_estruturar`, que amplia a `diario_redigir`. Cliente, serviço e demais campos são conferidos contra as listas do escritório.
  - `technical_actions` ganha `origem` (manual ou ia_assistida) e `ai_suggestion_id`. Um gatilho confere se a sugestão é do mesmo escritório e do mesmo usuário.
  - O diário continua imutável.
  - O áudio não é guardado: só o texto ditado.
- **Por que o ditado do teclado:**
  - é grátis e não exige código;
  - funciona em qualquer navegador;
  - não cria provedor novo.

  A Web Speech API do Chrome manda o áudio para o Google. O Whisper só entra se o ditado do teclado falhar na prática.

### P4. Documento vira prazo
- **Para o químico:** sobe a licença, vê a validade extraída com o trecho de origem ao lado e confirma o alerta de vigência.
- **Para o químico, no celular:** fotografa a licença ou o alvará na parede da empresa e recebe os campos para conferir.
- **Técnico:** cada tipo de documento segue um caminho.
  - **PDF com texto:** o navegador tira o texto com pdf.js e manda só o texto à DeepSeek. Não tem custo de leitura, e o arquivo não fica guardado na DeepSeek.
  - **Foto ou PDF escaneado:** vai como imagem no próprio pedido (`image_url` em base64) ao `deepseek-flash`.
    - O PDF escaneado é convertido em imagem página por página no navegador (pdf.js), até um limite de páginas.
    - A foto é reduzida no navegador antes de ir, para gastar menos tokens.
    - Não usa o envio de arquivos (`POST /files`): assim nada fica guardado nos servidores da DeepSeek.
  - Operação nova `documento_extrair`, com campos definidos por tipo de documento (licença ou alvará, laudo, nota fiscal, FISPQ). Com imagem, ela é chamada de `documento_ler_imagem` e tem cota e teto de tamanho próprios.
  - Tabela nova `document_extractions`, com o trecho de origem de cada campo. Na imagem, o trecho é o texto que a IA diz ter lido ali, mostrado ao lado da foto para o químico conferir.
  - O OCR tesseract.js do Financeiro fica como reserva sem custo, se a cota de imagem acabar.
- **Risco:**
  - **Custo por imagem:** a documentação não diz quantos tokens uma imagem gasta. Isso se mede no teste.
  - **Leitura errada de data ou número:** mitigada pela conferência obrigatória e pelas datas validadas por código.
  - **Texto escrito na foto dando ordem à IA:** a imagem é tratada como dado, e a operação não tem nenhuma ferramenta que grave.
- **Condição para começar:** testar uns 20 documentos reais do Mateus, entre PDF e foto, medindo:
  - acerto dos campos;
  - tokens e custo por documento;
  - tempo de resposta.
- **Prova real obrigatória (pedido do PO, 12/12/2026):** a leitura de foto pela API só foi conferida na documentação, e o PO tem dúvida de que funcione. Depois de implementar, antes de considerar o P4 pronto:
  - mandar fotos reais pela edge function até a API da DeepSeek;
  - mostrar ao PO o resultado de cada documento (campos lidos × campos certos, tokens e tempo).

  Se a API recusar a imagem ou ler mal, a foto volta para o caminho do OCR no navegador (tesseract.js), e o PO decide.

### P5. Copiloto em cada tela, relatório e fechamento do mês
- **O que entra:**
  - o texto aparecendo enquanto a IA escreve, só na conversa, que é texto livre (as operações que devolvem JSON não ganham nada com isso);
  - um resumo compacto por cliente (`ai_client_digest`) no lugar do envio de 60 mil caracteres;
  - o rascunho da comunicação ao CRQ;
  - `relatorio_periodo` e `fechamento_resumo`, com citações conferidas pelo id do registro;
  - um registro único das operações de IA.
- **Proposta comercial a partir de uma frase:** etapa 2, a menos que o Mateus peça antes.

### P6. Assistente que propõe ações (futuro)
- **Técnico:**
  - Ferramentas de leitura restritas ao escritório, que substituem o envio do contexto inteiro.
  - Ferramentas de proposta, que não gravam nada: `propor_compromisso`, `propor_registro_diario`, `propor_conclusao_etapa` e outras.
  - Uma busca por comando (Cmd+K): o texto vira um filtro, que vira uma consulta no banco.
- **Quando:** só depois de P1 a P5 estarem em uso e medidos.

## 5. Ordem das etapas

- **Agora:** a correção de LGPD (seção 2).
- **Etapa 1:**
  - a base mínima (seção 6) mais P1, P2 e P3;
  - ela só conta como entregue quando houver algo visível para o químico: o cartão da norma e o resumo do dia no painel;
  - critério de pronto: um teste E2E com dois escritórios provando que nada vaza entre eles.
- **Etapa 1.5:** P4, depois do teste com documentos reais.
- **Etapa 2:** P5 e a proposta comercial a partir de uma frase.
- **Etapa 3:** P6.

## 6. Base mínima da etapa 1 (cada item vira um card)

1. **Migration `ai_suggestions`:**
   - colunas: id, tenant_id, user_id, tipo, alvo_tipo, alvo_id, origem, payload jsonb, estado (proposta, aceita, editada, dispensada ou expirada), expira_em (7 dias), input_hash, modelo, tokens, created_at, decidido_em;
   - RLS por escritório e usuário;
   - UPDATE liberado só em `estado` e `decidido_em`;
   - índice único em (tenant_id, input_hash) e índice em (user_id, estado).
2. **`ai_usage_log`:**
   - ganha `tenant_id` (preenchido para os registros antigos a partir de `profiles`);
   - ganha `tipo` (interativo, automatico ou sistema);
   - `user_id` passa a aceitar nulo.
3. **Limites:**
   - `plan_limits.ai_auto_tokens_month` e `tenants.limit_ai_auto_tokens_month`, para o plano personalizado;
   - `limites_do_escritorio` atualizada.
4. **Reserva de cota:**
   - `reservar_uso_ia` passa a contar só o uso interativo;
   - função nova `reservar_uso_ia_automatico(p_tenant, p_operation)`, com o orçamento em tokens do escritório e o teto global.
   - Quando o orçamento automático acaba, a IA automática simplesmente não gera nada.
5. **`technical_actions`:**
   - `origem` (padrão manual) e `ai_suggestion_id`;
   - gatilho BEFORE INSERT que confere escritório e usuário;
   - a trava atual, que impede UPDATE, já cobre essas colunas.
6. **`_shared/ia-chamada.ts`:**
   - a chamada à DeepSeek (reservar a cota, chamar, ler a resposta, registrar o uso) sai de `ia/index.ts` para este arquivo;
   - assim o `ia-worker` não duplica a lógica de cota e estorno.
7. **Edge Function `ia-worker`:**
   - autenticada pelo segredo guardado no Vault;
   - roda os jobs do resumo do dia (P1) e da classificação do Radar (P2).
8. **Jobs agendados (pg_cron + pg_net):**
   - `ia-briefing`: uma vez por dia, de madrugada;
   - `radar-coleta`: a cada 3 horas;
   - `ai-sugestoes-expirar`: uma vez por dia.
9. **Migration `regulatory_item_tags`** e a coluna gerada `cnae_divisao` em `clients` e `technical_responsibilities`.
10. **View `pendencias_do_quimico`** (security invoker), reaproveitando a lógica que já calcula vigência, CRQ e lembretes.
11. **Teste E2E de isolamento entre dois escritórios.**

## 7. Riscos e proteções

- **Custo:**
  - orçamento da IA automática separado do uso pelo químico;
  - teto por escritório;
  - sem gerar a mesma sugestão duas vezes (input_hash);
  - expiração em 7 dias.
- **Texto de terceiros dando ordem à IA (prompt injection):**
  - texto de normas, PDFs e e-mails entra marcado como dado;
  - quem lê texto de terceiros não tem nenhuma ferramenta que grave;
  - os ids que a IA devolve são conferidos no servidor;
  - a saída nunca é inserida na página como HTML;
  - ao ler um documento do cliente A, o contexto não traz dados dos outros clientes.
- **Invenção (alucinação):**
  - trecho de origem ao lado de cada campo;
  - datas validadas por código;
  - normas só da base do Radar.
- **LGPD:**
  - a DeepSeek é transferência internacional, o que pede base legal e aviso nos termos;
  - nada de CPF;
  - na leitura de documento (P4) a imagem vai inteira, com o que estiver escrito nela (CNPJ, endereço, nomes): só o documento que o químico escolheu, sem guardar na DeepSeek;
  - apelidos ("Cliente 3") nas conversas sobre a carteira, trocados de volta no servidor;
  - os dados enviados e as sugestões ficam guardados por 90 dias.
- **Diário:**
  - a IA nunca grava;
  - a origem fica registrada no próprio registro, e o rascunho original fica em `ai_suggestions`.
- **Isolamento entre escritórios:**
  - o worker lê só por funções que recebem o escritório;
  - `ai_suggestions` tem RLS;
  - teste E2E entre dois escritórios.

## 8. O que ficou de fora, e por quê

- **Chat flutuante genérico:** não resolve nenhum trabalho específico.
- **Envio de arquivos para a DeepSeek (`POST /files`):** guardaria os documentos dos clientes nos servidores dela. O PDF com texto vai como texto, e a foto e o escaneado vão como imagem no próprio pedido.
- **Outro provedor de IA:** não é preciso, porque a DeepSeek já lê imagem.
- **IA que grava sozinha:** o risco legal recai sobre o químico.
- **pgvector e embeddings:** só se surgir uma busca livre que o filtro com SQL não resolva.
- **Whisper e transcrição no servidor:** só se o ditado do teclado falhar.

## 9. Decisões do PO e do Mateus

| # | Decisão | Quem | Opções |
|---|---|---|---|
| 1 | Teto da IA automática por escritório (ligado ao RTQ-60) | Bruno | (a) incluída no plano, com teto interno invisível; (b) teto mensal visível por plano; (c) só nos planos pagos |
| 2 | Mostrar no diário e no PDF de defesa que o registro teve ajuda da IA | Mateus, com visão jurídica | (a) só na trilha interna; (b) uma linha discreta no PDF; (c) visível e destacado |
| 3 | Quantos cartões por dia o químico aguenta | Mateus | até 3; até 5; sem limite. Push só para o que é urgente? |
| 4 | Documentos reais para testar o P4 | Mateus | enviar uns 20 (licença, alvará, laudo, FISPQ), entre PDF e foto de celular, para medir acerto e custo da leitura |
| 5 | Dados fora do Brasil | Bruno, com revisão jurídica | (a) seguir com a DeepSeek, com aviso e base legal; (b) exigir provedor com dados no Brasil para clientes sensíveis |
| 6 | Ditado em campo | Mateus | confirmar que usaria o microfone do teclado do celular |
| 7 | Proposta comercial a partir de uma frase | Mateus | etapa 1 ou etapa 2 |
