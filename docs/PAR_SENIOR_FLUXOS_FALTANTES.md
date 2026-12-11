# Par Sênior: fluxos que faltam no RTQuímico

- **Feature avaliada:** 8 fluxos faltantes ou incompletos achados pela regressão E2E de 08/12/2026 (status da RT, editar RT, reativar RT, editar lançamento, honorário com valor 0, CNPJ inválido, POPs, diário técnico)
- **Documento-fonte:** pedido do owner + `docs/VISAO_DE_PRODUTO.md` (RN-001, RN-002, RN-006, RN-008, RN-010), `CLAUDE.md`, código em `src/App.tsx`, `src/components/{pages,modals,financeiro,pops}.tsx`, `src/lib/comunicacao-crq.ts`, migrations de `supabase/` e os testes `e2e/regressao-*.spec.ts`
- **Data:** 08/12/2026 09:51
- **Status:** Consultivo (opinião de produto)

> Escala usada: **prioridade** Alta / Média / Baixa; **esforço** P (pequeno, até 1 dia), M (médio, 2 a 4 dias), G (grande, mais de 4 dias). Esforço é palpite de produto, não estimativa de engenharia.

---

## Análise de Viabilidade

### Resumo do que entendi

O RTQuímico já cobre o caminho feliz do químico RT: cadastra a RT, comunica o início ao CRQ, registra o diário, encerra e comunica o fim. A regressão mostrou que falta o caminho do erro: o químico errou um dado, encerrou sem querer, digitou um valor ruim, e hoje a tela ou não deixa corrigir, ou deixa passar o erro, ou falha sem dizer nada. O Bruno quer fechar essas pontas e pediu minha opinião sobre o que construir agora, com que regra, e o que não construir.

### O que faz sentido aqui

- **Seis dos oito itens são buracos de confiança, não funcionalidade nova.** Num produto cuja promessa é "à prova de esquecimento" e "auditável", o químico que erra e fica sem saída (ou que clica em Salvar e nada acontece) perde a confiança rápido. Corrigir isso custa pouco e protege a retenção.
- **O item 8 (diário) está certo como está, na essência.** O registro serve de prova. Não editar nem excluir é a decisão correta; falta só dar uma saída para o erro (adendo) e avisar o usuário antes de salvar.
- **O banco já ajuda.** O limite de RTs do CRQ (RN-001, ajustado hoje) é aplicado pelo banco, então reativar e editar herdam a regra sem trabalho extra. O botão "Desfazer comunicação" e o quadro do CRQ já existem e servem de base para o status e a reativação.
- **A tela já tem as peças.** Menu ⋮, janelas de cadastro, texto de aviso e a consulta de CNPJ são reaproveitáveis. A maior parte é reaproveitar, não construir do zero.

### O que me preocupa (visão de produto/mercado)

1. **O "Pendente" que nunca vira "Ativa" é um defeito, não uma lacuna.** Hoje a lista mostra "CRQ: comunicado" ao lado de um chip "Pendente", e o Dashboard soma "Pendentes" para sempre (`pages.tsx`, linha 117). Quem comunicou tudo continua vendo pendências. O alerta que o produto existe para eliminar passa a parecer ruído. Além disso, o quadro do CRQ já sabe a verdade (a etapa vem de `crqInicioEm`), então há duas fontes dizendo coisas diferentes.

2. **Quem já tem RT em andamento nasce com alerta falso.** Esse ponto não estava na lista, mas está colado no item 1. A persona principal (Mariana, 4 a 6 empresas) vai cadastrar RTs que já foram comunicadas ao CRQ há meses ou anos. Hoje cada uma nasce "Pendente" com alerta de "comunicar em até 24 horas", e o único jeito de limpar é passar pelo fluxo de comunicar, inventando protocolo. É o pior momento para gerar ruído: o primeiro uso, justamente o da métrica de ativação (1ª RT em até 24 h). Quem vem de planilha vai achar que o produto não entendeu o caso dele.

3. **Hoje, corrigir um erro de digitação suja o histórico e dispara um alerta ao CRQ.** Sem editar RT, a única saída é "Encerrar RT", que muda para cancelada, cria o alerta de comunicação de encerramento (RN-002) e deixa uma RT cancelada para sempre, sem como apagar. Quem erra o CNPJ gera aviso de baixa de uma RT que nunca existiu.

4. **Reativar tem uma armadilha regulatória.** A tela diz hoje "RT encerrada não volta a ficar ativa. Para assumir a empresa de novo, cadastre uma nova RT" (`comunicacao-crq.ts`, linha 87). Isso bate com o que encontrei na prática do CRQ-SP: o serviço online tem "Inclusão", "Substituição" e "Baixa", ou seja, depois de uma baixa processada o caminho é nova inclusão, não "desbaixar". Reativar só faz sentido para "encerrei por engano e o CRQ ainda não foi avisado". Se o produto deixar reativar tudo, ele passa a mostrar como ativa uma RT que o CRQ já deu baixa. (Fonte da prática do CRQ-SP é a página de tutoriais; a regra exata precisa de confirmação, ver "O que eu investigaria".)

5. **O CNPJ tem uma armadilha escondida: CNPJ com letras.** Desde 31/07/2026 a Receita emite CNPJ alfanumérico (14 caracteres, letras e números; só os dois dígitos finais continuam numéricos). O código atual (`cnpj.ts`) joga fora tudo que não é número: um CNPJ com letra vira um número curto, é tratado como "incompleto" e **se o validador passar a bloquear, ele vai barrar empresas novas e legítimas**. Hoje é raro (poucas empresas novas no começo), mas cresce todo mês. Bloquear dígito errado (item 6) só é seguro junto com suporte a letras.

6. **O diário tem uma proteção só na tela.** As regras do banco hoje deixam qualquer usuário do escritório alterar ou apagar registros do diário (a regra é "tudo" para o escritório). A tela não oferece, mas a proteção não é de fato. Para vender "auditável por padrão" e, depois, o Kit de Defesa em Fiscalização (§13.7 da visão), a prova precisa ser protegida de verdade. Também notei: **"Desfazer comunicação" não deixa rastro no diário**, e o diário continua dizendo "comunicação enviada". O histórico se contradiz.

7. **O limite de RTs pode não ser regra nacional.** Procurei confirmação e não achei: uma fonte não oficial diz que o CRQ-X tem um número fixo de empresas por profissional; uma proposta de critérios do Confea fala em definir caso a caso (porte, complexidade, distância). Como o banco **barra** a RT que passa do limite, um químico pagante, de regional com regra diferente, não consegue cadastrar uma RT legítima. É risco de churn. Não muda o pacote abaixo, mas pesa no que fazer ao reativar (item 3).

### Alternativas com melhor relação custo x retorno

Cada item abaixo traz: se vale agora, o comportamento recomendado e a alternativa mais barata quando existe.

---

#### Item 1. Status da RT (Pendente nunca vira Ativa)

- **Vale agora?** Sim. Prioridade **Alta**, esforço **P**.
- **Comportamento recomendado:** o status acompanha a comunicação, sem botão manual.
  - Comunicar o início (qualquer caminho: janela, quadro, menu ⋮) → RT vira **Ativa**.
  - Desfazer a comunicação do início → volta a **Pendente**.
  - **Não** criar botão "Marcar como ativa". "Ativa sem comunicar" é exatamente o erro que o produto existe para evitar.
  - Regra num lugar só, para o quadro, a lista e o Dashboard nunca discordarem. Se a regra ficar em três telas, vai divergir de novo.
  - O limite do CRQ não é afetado: ativa e pendente já contam igual.
- **Alternativa A (mais barata): só trocar o rótulo.** Chamar "Pendente" de "Comunicar ao CRQ" e não mexer no status do banco. Esforço P-, mas deixa "Ativas" e "Pendentes" do Dashboard sem sentido. Eu não faria.
- **Extra recomendado, no mesmo pacote: "RT já em andamento" no cadastro.** No Nova RT, uma opção "Esta RT já foi comunicada ao CRQ" (com data e protocolo opcionais). Se marcada, a RT nasce **Ativa**, já com a comunicação registrada, e **não gera alerta de 24 horas**. Esforço M (o aviso hoje nasce sozinho no banco ao cadastrar; é preciso fechá-lo ou deixar de criá-lo). Retorno: tira o ruído do primeiro uso da persona principal e ajuda a métrica de ativação. Exemplo de mercado: não achei um caso direto; é analogia com ferramentas de gestão que oferecem "importar o que já existe" para não forçar o usuário a refazer histórico. É hipótese.

---

#### Item 2. Editar RT

- **Vale agora?** Sim. Prioridade **Alta**, esforço **M**. É o item de maior retorno da lista: sem ele, todo erro vira RT cancelada e alerta falso ao CRQ.
- **Comportamento recomendado.** O que pode mudar depende de a RT já ter sido comunicada ao CRQ:

| Campo | RT ainda não comunicada | RT já comunicada ao CRQ |
|---|---|---|
| Observações | Livre | Livre, sem registro |
| Número do documento | Livre | Livre + registro automático no diário (é comum preencher depois que o CRQ emite) |
| Tipo do documento (TRT/ART/CRT) | Livre | Livre + aviso + registro no diário |
| Data de início | Livre | **Aviso**: "O CRQ foi informado com início em dd/mm (protocolo X). Se mudar aqui, corrija também no CRQ." + registro no diário |
| Vigência (fim) | Livre | Livre + registro no diário (é o caminho de renovação) |
| Empresa e CNPJ | Livre; CNPJ válido, com nova consulta à Receita | **Confirmação reforçada** (caixa "Já corrigi isso junto ao CRQ") + registro no diário |
| Regional do CRQ | Livre | **Confirmação reforçada** + registro; trocar de regional costuma ser outra RT |
| Responsável, status | Não se edita aqui | Não se edita aqui |

  - **RT encerrada:** só observações. O resto fica congelado. Para mexer, reativar primeiro (item 3).
  - **Registro automático no diário**, só quando a RT já foi comunicada. Texto sugerido: "Dados da RT corrigidos em 08/12/2026 às 09:51 por Mariana Tavares: vigência de 10/03/2027 para 10/03/2028; número de (vazio) para TRT-2026-0182." Sempre com antes e depois, quem e quando. Para RT ainda não comunicada, **não registrar** (não há o que provar ainda, e vira ruído).
  - **Datas:** valem as mesmas regras do cadastro (vigência não pode ser antes do início). Depois de salvar, atualizar a Agenda do Google, como o cadastro já faz.
  - **Alertas de vencimento:** hoje não existe geração de alerta de 30 e 7 dias (RN-003, correção de 22/07), então mudar a data não precisa "refazer" alerta nenhum. Quando o motor de vencimento existir, ele lê a data nova.
  - **Limite do CRQ:** editar não muda o status nem o responsável, então não afeta.
  - **CNPJ mudado** não deve reescrever os honorários antigos (cada lançamento guarda o documento de quando foi feito); isso é desejável, e só vale deixar claro no texto.
- **Alternativa A (mais barata):** editar só **número do documento, vigência e observações** (os campos de rotina: preencher o número depois, renovar). Esforço P. Resolve a maioria dos usos reais e deixa a decisão difícil (empresa, CNPJ, regional) para depois. Trade-off: quem errou o CNPJ continua sem saída.
- **Alternativa B: "Excluir RT cadastrada por engano".** Só permitida se nunca foi comunicada e não tem diário (fora os registros automáticos). Não foi pedida e eu **não faria agora**: com editar RT, ela perde a razão de ser. Fica como ideia se aparecerem usuários com RT duplicada.
- **Exemplo de mercado:** a prática do CRQ-SP (Inclusão, Substituição, Baixa como serviços separados) sugere que mudanças de fundo são tratadas como novo ato, não como edição. Isso apoia o aviso reforçado em empresa, CNPJ e regional. É inferência minha, não regra confirmada.

---

#### Item 3. Reativar RT encerrada

- **Vale agora?** Sim, em versão restrita. Prioridade **Média**, esforço **P a M**.
- **Comportamento recomendado:** chamar de **"Desfazer encerramento"** (não "Reativar", que promete mais do que entrega). No menu ⋮ da RT cancelada.
  - **Só aparece habilitado se o encerramento ainda NÃO foi comunicado ao CRQ.** Se já foi, o menu mostra o item desabilitado com a explicação: "O CRQ já foi informado da baixa. Para voltar a assumir a empresa, cadastre uma nova RT. Se você marcou como comunicado sem ter enviado, primeiro use Desfazer comunicação do encerramento."
  - **Respeita o limite do CRQ.** Se o químico já está no limite de RTs em vigor, a ação falha com a mensagem que já existe no cadastro da RT que passa do limite, mais a saída: "Você já tem N RTs em vigor. Encerre uma antes de desfazer este encerramento."
  - Volta como **Ativa** se o início já foi comunicado, ou **Pendente** se não foi (mesma regra do item 1).
  - **Fecha o alerta** de comunicação do encerramento que nasceu quando a RT foi encerrada. Sem isso sobra um alerta fantasma.
  - **Registro no diário:** "Encerramento da RT desfeito em dd/mm por fulano." Vale também registrar o encerramento no diário (hoje não registra). Pequeno, e fecha a trilha.
  - Se a vigência já passou, abrir a janela de Editar RT em seguida, para ajustar as datas.
  - **RT "Vencida":** não precisa de reativar; é Editar RT com a nova vigência.
- **Alternativa A (mais barata):** não construir, e melhorar a **confirmação do Encerrar RT** ("Isso gera um alerta de comunicação ao CRQ e não pode ser desfeito"). Esforço P. Trade-off: o erro continua sem saída. Aceitável só se o dado mostrar que encerrar por engano é raro.
- **Exemplo de mercado:** é a lógica de "desfazer envio" de e-mail ou de cancelar assinatura com janela de arrependimento: a ação é reversível enquanto o mundo externo não foi avisado. Analogia, não caso medido.

---

#### Item 4. Editar lançamento do financeiro

- **Vale agora?** Sim, mas **depois** do pacote de RT. Prioridade **Média**, esforço **M**.
- **Por que importa mais do que parece:** o "Marcar como recebido" grava a data de **hoje**. Mas o dia em que o dinheiro entrou muda o mês do carnê-leão (recebeu 30/01, marcou 02/02, o imposto cai no mês errado). Hoje não há como corrigir essa data nem desfazer um "recebido" marcado por engano. Excluir e relançar perde o comprovante anexado.
- **Comportamento recomendado:**
  - Editar tudo, **menos o tipo** (honorário/despesa). Valor, descrição, vencimento, data do recebimento, empresa/pagador, IR retido, categoria, dedutível.
  - **Dentro da edição, dá para voltar para "em aberto"** (desmarcar "Já recebi") e **trocar ou tirar o comprovante**.
  - Mesmas validações do cadastro (item 5).
  - **Sem trava de mês fechado.** Só um aviso quando mexer em lançamento já recebido de mês anterior: "Isso muda o carnê-leão de novembro e o resumo do IR de 2026. Se você já pagou o carnê desse mês, confira com seu contador."
  - Sem histórico de versões. Financeiro é pessoal e o produto não é livro contábil; o diário é que precisa de prova.
- **Alternativa A (mais barata):** só **"Corrigir data do recebimento" e "Desfazer recebimento"** no menu ⋮. Esforço P. Resolve o erro de maior impacto fiscal e deixa o erro de valor para o "excluir e lançar de novo". Boa opção se a primeira entrega estiver cheia.
- **Exemplo de mercado:** apps de finanças pessoais e livro-caixa (por exemplo, Conta Azul, Mobills, Organizze) permitem editar lançamento; é o padrão do mercado, não um diferencial. Citei os nomes por serem conhecidos; não verifiquei o comportamento de cada um nesta análise.

---

#### Item 5. Honorário com valor 0 não salva e não avisa

- **Vale agora?** Sim, é correção. Prioridade **Alta** (falha silenciosa corrói confiança), esforço **P**.
- **Comportamento recomendado:** **bloquear e dizer por quê**, com a mensagem colada no campo (em vermelho, o cursor volta para ele):
  - Valor zero: **"Informe um valor maior que zero. Exemplo: 1.500,00."**
  - Texto que não é número (ex.: "abc", ou "1,500.00" no padrão americano, que hoje também vira zero em silêncio): **"Não consegui entender esse valor. Digite só números, com vírgula nos centavos. Exemplo: 1.500,00."**
  - IR retido maior que o valor do honorário: **"O IR retido não pode ser maior que o valor do honorário."**
  - Vale o mesmo para a Nova despesa (o código é compartilhado).
- **Permitir R$ 0,00? Não.** O banco também recusa, e honorário zero não gera dado útil nem imposto. RT sem cobrança é simplesmente RT sem lançamento.
- **Alternativa:** nenhuma melhor; é o conserto direto. O teste atual "valor vazio ou zero não salva" documenta o silêncio e deve passar a esperar a mensagem.

---

#### Item 6. CNPJ com dígito errado deixa salvar

- **Vale agora?** Sim. Prioridade **Alta**, esforço **P a M** (M por causa do suporte a letras).
- **Comportamento recomendado:**
  - **Bloquear** o salvar quando os dígitos verificadores não batem, com a mensagem que já aparece ("Esse CNPJ não é válido. Confira os números."), repetida no campo ao tentar salvar.
  - **Junto com isso, aceitar CNPJ alfanumérico** (letras e números). Sem esta parte, bloquear fica pior do que está. Engenharia deve validar com os exemplos oficiais da Receita; o cálculo dos dígitos é o mesmo, só muda como a letra vira número.
  - **Não bloquear** quando a consulta à Receita estiver fora do ar (já é assim) nem quando o CNPJ for válido mas "não achado" na Receita: pode ser empresa recém-aberta ou o serviço de consulta ainda sem suporte a letras. Nesses casos, aviso amarelo e segue.
  - Vale também no Editar RT (item 2) e no CNPJ do pagador no financeiro.
- **Alternativa A (mais barata):** só avisar, sem bloquear. Esforço zero. É o estado atual e o teste confirma que o aviso aparece. Não recomendo: erro de CNPJ numa RT vira texto de comunicação ao CRQ com número errado.
- **Fonte:** Receita Federal, CNPJ alfanumérico (links no fim).

---

#### Item 7. POPs: excluir e criar do zero

**7a. Excluir POP do escritório**
- **Vale agora?** Sim, mas sem pressa. Prioridade **Média**, esforço **P**.
- **Comportamento:** menu ⋮ do POP do escritório → "Excluir" com confirmação ("O POP X será apagado e não tem como recuperar. O modelo original da biblioteca continua disponível."). Nunca aparece nos modelos da plataforma. Faz sentido porque "Usar este modelo" cria uma cópia a cada vez, e quem testou ou duplicou fica com lixo.
- **Alternativa:** "Arquivar" em vez de apagar. Mais esforço, e sem versões o ganho é pequeno. Não recomendo.

**7b. Criar POP do zero**
- **Vale agora?** **Não agora.** Prioridade **Baixa**, esforço **M**.
- **Por quê:** o valor da biblioteca está em modelos já revisados com fonte oficial e rascunho por IA adaptado à empresa. Uma página em branco é um editor de texto dentro do app, sem vantagem sobre o Word que o químico já usa. O risco é abrir a porta para POP sem fonte, com cara de oficial, contra o aviso que a própria tela dá ("modelos de referência, não são documentos oficiais").
- **Se fizer (segunda ou terceira entrega):** não é "página em branco". É **"Novo POP" já com as seis seções da biblioteca** (objetivo, aplicação, responsabilidades, materiais, procedimento, registros) e uma opção de **colar texto** que o químico já tenha. Exige escolher a seção/segmento (o banco pede um). Esforço M.
- **Alternativa mais barata:** não fazer, e oferecer "Usar este modelo → apagar o texto e escrever o seu". Já funciona hoje. O que falta é o 7a para apagar o que sobrar.
- **Antes de decidir,** perguntar a 3 químicos se eles têm POPs próprios que querem trazer. Se a resposta for "sim, tenho vários em Word", o que eles querem é **importar arquivo**, não escrever dentro do app.

---

#### Item 8. Diário técnico: editar e excluir

- **Vale agora?** **Não editar nem excluir. Sim, adendo**, na segunda entrega. Prioridade **Média**, esforço **M**.
- **A sua leitura está certa: é intencional e deve continuar.** O registro vale como prova porque ninguém, nem o autor, reescreve o que disse. Prontuário eletrônico em saúde e livro de ocorrência seguem a mesma lógica (analogia minha, não verifiquei a norma de cada um): errou, acrescenta uma correção, o original fica.
- **Comportamento recomendado, em ordem:**
  1. **Avisar antes de salvar:** na janela "Registrar ação", uma linha "Depois de salvo, o registro não pode ser alterado. Se errar, você acrescenta uma correção." Esforço P e já muda a expectativa. Pode entrar já no pacote 1.
  2. **Adendo:** botão "Acrescentar correção" em cada registro. Cria um novo registro ligado ao original, mostrado logo abaixo, com data e hora próprias e o texto "Correção do registro de dd/mm". O original continua visível, sem marca de apagado. No relatório para imprimir, sai junto.
  3. **Rastro automático:** "Desfazer comunicação" (início ou encerramento) passa a escrever no diário "Comunicação do início desfeita em dd/mm por fulano". Hoje o diário continua dizendo que foi enviada. Também registrar encerrar e desfazer encerramento (item 3).
  4. **Proteger no banco:** impedir alteração e exclusão dos registros do diário pelo usuário (hoje o banco permite). Cuidado para não travar a exclusão de conta pedida pela LGPD, que apaga tudo do escritório. É pequeno, mas sensível: pedir ao time para testar a exclusão de conta depois.
- **Data do fato vs. data do registro (observação extra):** hoje a janela não tem campo de data; o registro leva a hora de agora. O químico que esqueceu de anotar a visita de ontem não consegue dizer quando ela foi. Vale um campo "Data da atuação" separado de "Registrado em" (que o sistema grava e ninguém altera). Isso dá mais valor probatório e mais adesão ao diário do que permitir editar. Esforço P a M, pode entrar junto do adendo.
- **Alternativa A (janela de 10 minutos para editar):** edição livre logo após salvar, com marca "editado". Esforço M. Convence menos: abre a porta que o produto quer manter fechada, e o adendo cobre o mesmo caso. Não recomendo.
- **Alternativa B (histórico de versões):** guardar cada versão da edição. Esforço G. É o padrão de quem edita sem perder prova, mas custa muito para um benefício que o adendo já entrega.
- **Trade-off:** o adendo deixa o diário um pouco mais "sujo" que a edição. É o preço da prova.

### Minha recomendação

**Se fosse meu produto, eu faria duas entregas pequenas e deixaria o resto para quando houver pedido de usuário.**

#### Tabela-resumo

| # | Item | Vale agora? | Prioridade | Esforço | Entrega |
|---|---|---|---|---|---|
| 1 | Status da RT (automático ao comunicar) + "RT já em andamento" | Sim | Alta | P + M | 1 |
| 2 | Editar RT, com regras por campo | Sim | Alta | M | 1 |
| 3 | Desfazer encerramento (só se o CRQ não foi avisado) | Sim, restrito | Média | P a M | 1 |
| 4 | Editar lançamento do financeiro | Sim | Média | M | 2 (versão mínima na 1, se sobrar fôlego) |
| 5 | Mensagem para valor 0, texto inválido e IR maior que valor | Sim | Alta | P | 1 |
| 6 | CNPJ inválido bloqueia, com suporte a CNPJ alfanumérico | Sim | Alta | P a M | 1 |
| 7a | Excluir POP do escritório | Sim | Média | P | 2 |
| 7b | Criar POP do zero | Não agora | Baixa | M | Depois, só se houver pedido |
| 8 | Diário: sem editar/excluir; adendo, rastro automático e proteção no banco | Adendo sim | Média | M | 2 (aviso "não pode ser alterado" na 1) |

#### Pacote da primeira entrega ("RT sem beco sem saída"), em ordem

1. **CNPJ válido, com letras (item 6).** Primeiro porque os itens 2 e 1-extra reaproveitam essa validação e porque é o que mais pode barrar cliente novo por engano.
2. **Mensagens de valor no financeiro (item 5).** Correção pequena, tira a falha silenciosa.
3. **Status acompanha a comunicação (item 1)** e, no mesmo passo, **"RT já foi comunicada" no cadastro** (extra do item 1).
4. **Editar RT (item 2)**, com a tabela de campos e o registro automático no diário.
5. **Desfazer encerramento (item 3)**, que usa tudo o que veio antes (status, limite, diário).
6. **Aviso "o registro não pode ser alterado"** na janela do diário (parte do item 8, esforço P).

Por que nessa ordem: do menor risco ao maior; cada passo se testa sozinho; e Editar RT e Desfazer encerramento dependem da regra de status e da validação de CNPJ já prontas.

#### Segunda entrega ("Corrigir sem perder prova")

7. **Editar lançamento (item 4).** Se a primeira sobrar tempo, antecipar só "Corrigir data do recebimento" e "Desfazer recebimento".
8. **Diário: adendo, rastro automático das ações da RT, campo "Data da atuação" e proteção no banco (item 8).**
9. **Excluir POP do escritório (item 7a).**

#### O que fica para depois ou não fazer

- **Editar ou excluir registro do diário: não fazer.** Nunca. Adendo é a resposta.
- **Botão manual "Marcar como ativa": não fazer.**
- **Reativar RT cujo encerramento já foi comunicado ao CRQ: não fazer.** Nova RT é o caminho (e é o que a tela já diz).
- **POP do zero (7b): depois, e só em formato com seções e "colar texto", se três químicos pedirem.**
- **Excluir RT cadastrada por engano: não agora.** Editar RT cobre.
- **Trava de mês fechado no financeiro e histórico de versões: não fazer.**

### O que eu investigaria antes de decidir

1. **Uma conversa de 20 minutos com um químico RT ou com o CRQ-SP (ou o regional de maior parte dos clientes).** Quatro perguntas: (a) corrigir CNPJ, regional ou data de uma RT já comunicada exige nova comunicação? (b) o prazo de 24 h vale para toda RT, inclusive as que já existiam? (c) existe "desfazer baixa" ou sempre é nova inclusão? (d) o limite do CRQ vale em todo o país? Sem essa resposta, as regras de campo do item 2 e a trava do limite ficam como hipótese. A própria visão de produto já lista isso como pergunta aberta (§19).
2. **O que o uso real mostra.** Antes de mexer: no banco de produção, quantas RTs estão canceladas pouco depois de criadas (indício de erro de cadastro), quantas ficam "Pendente" mesmo comunicadas, e quantos "recebido" foram marcados com data de hoje em lançamentos criados semanas antes. São três consultas simples e dizem se os itens 1, 2, 3 e 4 doem de verdade, ou só no teste.
3. **Quantas RTs os primeiros assinantes já tinham ao entrar.** Se a maioria cadastra RTs antigas, o "RT já em andamento" sobe para o topo e talvez valha mais do que Editar RT.

---

## Dúvidas que só o Bruno pode responder

| # | Pergunta | Opções | Minha recomendação |
|---|---|---|---|
| 1 | Como a RT passa de Pendente para Ativa? | (a) automático ao comunicar o início; (b) botão manual; (c) manter como está | **(a)**. Sem botão manual. |
| 2 | Cadastrar RT que já estava comunicada ao CRQ antes do RTQuímico: incluir a opção "já comunicada" no cadastro? | (a) sim, nasce Ativa, sem alerta de 24 h; (b) não, o químico comunica "de mentira" | **(a)**. É o primeiro uso da persona principal. |
| 3 | Em RT já comunicada, o que acontece ao mudar empresa, CNPJ ou regional? | (a) libera com confirmação reforçada e registro no diário; (b) bloqueia e manda cadastrar nova RT; (c) libera sem aviso | **(a)**. Se o CRQ disser que isso exige nova RT, passar para (b) só nesses três campos. |
| 4 | Desfazer encerramento: em que condição? | (a) só se o CRQ não foi avisado; (b) sempre; (c) nunca (nova RT) | **(a)**. |
| 5 | Diário: como corrigir erro? | (a) adendo; (b) edição por 10 minutos; (c) histórico de versões; (d) nada | **(a)**, mais aviso antes de salvar, mais proteção no banco. |
| 6 | Posso travar de verdade, no banco, a edição e exclusão do diário? | (a) sim, testando antes a exclusão de conta pela LGPD; (b) só na tela | **(a)**. Sem isso, "auditável" é promessa de tela. |
| 7 | Valor zero no honorário: bloquear ou permitir R$ 0,00? | (a) bloquear com mensagem; (b) permitir (precisa mudar o banco) | **(a)**. |
| 8 | CNPJ inválido: bloquear ou só avisar? | (a) bloquear e aceitar letras; (b) só avisar | **(a)**. Nunca bloquear sem aceitar letras. |
| 9 | Financeiro: travar lançamento de mês já fechado? | (a) só avisar; (b) travar; (c) nada | **(a)**. |
| 10 | POP do zero: fazer? | (a) não por ora; (b) modelo com as seis seções e "colar texto"; (c) importar arquivo | **(a)**. Se pedirem, **(c)** antes de **(b)** (confirmar com 3 químicos). |
| 11 | O limite de RTs do CRQ continua barrando duro em todas as regionais? | (a) mantém; (b) vira aviso forte e deixa passar até confirmar a regra com cada CRQ | **(b) até confirmar.** Barrar um pagante por regra que talvez não seja a do regional dele custa mais do que avisar. É a minha dúvida mais cara. |

---

## Fontes e limites desta análise

- Código lido: `src/App.tsx` (`saveRt`, `encerrarRt`, `registrarComunicacao`, `desfazerComunicacao`), `src/components/modals.tsx` (Nova RT), `src/components/pages.tsx` (menu ⋮, Dashboard, quadro do CRQ), `src/components/financeiro.tsx` (`enviar`, `marcarRecebido`, `excluir`), `src/components/pops.tsx`, `src/lib/comunicacao-crq.ts`, `src/lib/cnpj.ts`, migrations de RLS e do limite de RTs, testes `e2e/regressao-*.spec.ts` (só os títulos).
- Os casos de mercado e de saúde citados são **analogias**, sem estudo próprio. Os nomes de apps de finanças são exemplos conhecidos; não conferi o comportamento de cada um.
- Fatos externos que usei:
  - Prática do CRQ-SP (serviços online de Inclusão, Substituição e Baixa; prazo de 24 h para formalizar a indicação, Res. CFQ 334/2025): [Tutorial MeuCRQSP PJ](https://crqsp.org.br/wp-content/uploads/2023/02/Tutorial-MeuCRQSP-PJ.pdf) e [Resolução CFQ nº 334/2025](https://www.normasbrasil.com.br/norma/resolucao-334-2025_485062.html). Eu não consegui abrir o PDF do tutorial; usei o resumo de busca. **Confirmar no texto integral.**
  - Limite de empresas por químico: não achei regra nacional. Fonte não oficial com um número fixo no CRQ-X: [Auditório Ibirapuera](https://www.auditorioibirapuera.com.br/quais-sao-as-atribuicoes-do-responsavel-tecnico-quimico/). Proposta do Confea falando em critério caso a caso: [SEI Confea 0598176](https://www.confea.org.br/midias/uploads-imce/CCEEQ/SEI_Confea%20-%200598176%20-%20Proposta%203.pdf).
  - CNPJ alfanumérico (primeiro emitido em 31/07/2026; dígitos verificadores continuam numéricos; CNPJs antigos não mudam): [Receita Federal / Fazenda](https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/julho/receita-federal-gera-o-primeiro-cnpj-em-formato-alfanumerico/) e [Perguntas e respostas da Receita](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/cnpj/cnpj-alfanumerico.pdf).
- Este relatório é opinião de produto. Não altera código nem outros documentos; se o Bruno decidir executar, o registro vai para o board e a visão de produto pelo owner ou pelo `docs-curator`.
