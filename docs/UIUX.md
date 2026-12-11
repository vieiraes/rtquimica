# RTQuímico: redesenho de telas (UI/UX)

> Especificação para implementar. Cobre Dashboard, Clientes, Serviços (lista e quadro), Financeiro, cabeçalho e menu do usuário, com a versão celular de cada uma. Base: fotos de 11/12/2026 em `tmp/uiux/antes/`, `CLAUDE.md`, RN-022 a RN-027 e `src/styles.css`. Nenhuma regra de negócio muda; onde algo depende de decisão do dono do produto, está marcado com **[Decidir]** e consolidado na seção 6.
>
> Referências de mercado citadas (Conta Azul, Omie, Bling, Nibo, Granatum, Nubank PJ, Inter Empresas, Cora, Itaú Empresas) são padrões recorrentes desses produtos, usados como direção; conferir as telas atuais deles antes de copiar qualquer detalhe fino.

## 1. Princípios

1. **Densidade de ferramenta de gestão**: linhas de 56 a 64 px, alinhamento em colunas, números tabulares (`font-variant-numeric: tabular-nums`) alinhados à direita, datas à esquerda. Nada de cartão-com-sombra em grade.
2. **Rótulo no cabeçalho da coluna, valor na célula.** Se a coluna se chama "Prazo", a célula não repete "prazo". Se o resumo se chama "A receber", o texto embaixo não diz "dentro do prazo".
3. **Uma tela = título + ação.** Sem descrição sob o título, sem breadcrumb (só "‹ Voltar" nas fichas), sem subtítulo de painel que repete o título.
4. **Status é uma palavra, com cor fixa**, igual em toda a plataforma (lista, quadro, ficha, Dashboard). Cor só carrega significado de estado; o resto do texto é preto ou cinza.
5. **Ícone só quando substitui texto** (⋮, copiar, setas do mês). Ícone decorativo em cartão, em linha de lista e em KPI sai.
6. **Ação de linha só no ⋮.** Sem atalhos de teclado. Todo arrastar tem a alternativa "Mover para" no ⋮.
7. **Celular primeiro na leitura**: cada tela tem a versão de 390 px descrita aqui; linha de tabela vira linha de extrato (sem "Rótulo: valor"), a barra de filtros rola na horizontal.
8. **A RT é um serviço como os outros** (RN-023): nenhuma coluna, filtro, quadro ou cartão exclusivo dela. O específico da RT aparece só dentro de modal ou ficha, quando a regra do CRQ exige.

**Regra geral de texto (reaplicável a qualquer tela nova).** Antes de deixar uma frase na tela, passe por este teste: (a) o rótulo está duplicado no cabeçalho, no título ou na célula vizinha? Corte. (b) É explicação de regra? Vai para tooltip, para "detalhes" recolhido ou para a Central de ajuda, nunca fixa na tela. (c) É aviso permanente? Só fica se pede uma ação, e então com o botão da ação. (d) Estado vazio: uma frase e um botão. (e) Tempo relativo curto ("em 19 dias", "há 3 dias"), só na segunda linha da célula e só quando importa (até 30 dias ou vencido).

## 2. Kanban: recomendação

**Dois quadros, não um, e nenhum deles exclusivo da RT.**

| | Funil de prospecção | Quadro de serviços |
|---|---|---|
| Pergunta que responde | "O que eu preciso fechar?" | "O que eu preciso entregar?" |
| Onde mora | Clientes, alternância **Lista \| Funil** | Serviços, alternância **Lista \| Quadro** |
| Unidade do cartão | oportunidade: prospect sem proposta, ou proposta em aberto | serviço contratado (ativo, travado ou concluído) |
| Valor para o químico | alto: é o único lugar que mostra quanto está em negociação e o que vence | médio: o quadro lista, mas o trabalho de verdade (etapas) fica na ficha |
| Prioridade de entrega | 1º | 2º |

**Por que não um quadro só.**
1. As unidades são de natureza diferente. O prospect é um *cliente* sem serviço; a proposta e o serviço são *serviços*. Um quadro único faria o cartão trocar de entidade no meio do caminho (e o valor de "Prospect" seria potencial, o de "Ativo" seria contratado: somar tudo no cabeçalho da coluna mentiria).
2. Serviço recorrente nunca conclui. Num quadro único, as colunas finais ficam vazias para metade da carteira e a coluna "ativo" vira depósito.
3. As regras de arrastar são de domínios diferentes: no funil, o aceite dispara gatilho (cliente vira ativo, RT abre formulário, limite do CRQ barra); na execução, mexe em etapa (travar, destravar, concluir só com todas feitas).
4. A proposta não entra nos totais do Dashboard (RN-026). Mantê-la fora do quadro de execução preserva essa regra visualmente.
5. A "Proposta" que o dono viu como coluna é, sim, de kanban: ela pertence ao **funil**, onde também mora o "Ganho" (aceita) e o "Perdido" (recusada).

**Por que o funil mora em Clientes e não em Serviços.** O prospect não existe como serviço; só existe como cliente (RN-025). Em Clientes já há o filtro Prospecção. As propostas de clientes que já contrataram (venda adicional) também aparecem no funil, com a marca "Cliente" no cartão; a lista de Serviços continua com o filtro Propostas e o botão de proposta para quem prefere a lista. **[Decidir 3]**

### 2.1 Funil de prospecção (Clientes → Funil)

| Coluna | Entra quando | Cartão mostra |
|---|---|---|
| **Prospect** | cliente com `prospect = true` e nenhuma proposta em aberto | nome, segmento, necessidade (1 linha), "há N dias" |
| **Proposta enviada** | serviço `proposal` (de prospect ou de cliente ativo) | nome, serviço proposto, valor (com /mês se recorrente), validade |
| **Ganho** | serviço aceito nos últimos 30 dias (`accepted_at`) | nome, serviço, valor, "aceita em 08/12", link para o serviço |
| **Perdido** | proposta recusada nos últimos 30 dias (`declined_at`) | nome, serviço, valor, "recusada em 05/12" |

Cabeçalho da coluna: nome, contagem e soma do valor (Prospect não soma; Proposta enviada, Ganho e Perdido somam; valor recorrente soma o mensal e o cabeçalho indica "/mês" só se todos forem recorrentes, senão mostra os dois totais em duas linhas). Ordenação: Prospect por cadastro mais recente; Proposta enviada por validade mais próxima; Ganho e Perdido por data mais recente. Passou de 30 cartões: "Ver mais (N)".

Campos do cartão (máximo 3 linhas): linha 1 nome do cliente (600, 1 linha, reticências) e ⋮; linha 2 o que se propõe (título do serviço) ou, no Prospect, a necessidade; linha 3 valor à esquerda (tabular) e, à direita, a validade ("vence em 5 dias", âmbar até 7 dias, vermelho vencida) ou "há N dias" no Prospect.

**O que acontece ao soltar** (a transição é validada por função pura `transicaoFunil(de, para, ctx)` com teste Vitest, no mesmo padrão de `transicaoCrq`; destino inválido mostra aviso com o motivo e o cartão volta):

| De → Para | Resultado | Confirmação |
|---|---|---|
| Prospect → Proposta enviada | abre o modal **Nova proposta** com o cliente já escolhido; só move quando salvar | modal (escopo e valor são obrigatórios) |
| Prospect → Ganho | abre **Novo serviço** como Contratado para esse cliente; ao salvar, o gatilho `client_from_active_service` converte o cliente | modal |
| Proposta enviada → Ganho | "Cliente aceitou" (data do aceite, hoje por padrão). **Proposta de RT abre o formulário "RT da proposta aceita"** (RN-027); se o limite do CRQ barrar, o aviso aparece e a proposta continua em aberto | modal (formulário da RT quando for RT) |
| Proposta enviada → Perdido | "Cliente recusou" | confirmação simples ("Marcar como recusada?") |
| Perdido → Proposta enviada | "Reabrir proposta" | confirmação simples |
| Ganho → qualquer | bloqueado: "Este serviço já foi contratado: não volta a ser proposta." | aviso |
| Proposta enviada → Prospect, Prospect → Perdido | bloqueado; usar ⋮ (Excluir proposta, Desativar cliente) | aviso |

⋮ do cartão: **Mover para…** (só destinos válidos), Abrir ficha, Baixar PDF da proposta (se proposta), Editar, Excluir proposta / Desativar (perigo).
Botão do topo no funil: **Nova proposta**. A lista não duplica esse botão (ver 3.2).

### 2.2 Quadro de serviços (Serviços → Quadro)

Só serviços contratados; proposta e recusada ficam fora. Filtros do topo valem (busca, tipo, recorrência); os chips de status somem no quadro, porque as colunas são o status.

| Coluna | Regra de derivação (sem estado novo no banco) | Cartão mostra |
|---|---|---|
| **A iniciar** | `active` e `inicio > hoje` | serviço, cliente, início em dd/mm, valor |
| **Em andamento** | `active`, sem etapa travada, `inicio <= hoje` | serviço, cliente, barra de progresso fina + % (se tem etapas), etapa atual, prazo (vermelho se vencido, selo "Atrasado") |
| **Travado** | `active` com etapa `blocked` | serviço, cliente, etapa travada, motivo (1 linha, âmbar), "travado há N dias" |
| **Concluído** | `done` nos últimos 30 dias (concluído ou encerrado) | serviço, cliente, data de conclusão |

Cancelado não é coluna (fica na lista, filtro Cancelados). "Atrasado" não é coluna: é atributo (prazo vencido) do cartão em Em andamento; na lista ele é um status (3.2). Serviço recorrente entra no quadro como os demais (cartão com "/mês" no valor); **[Decidir 5]** se o quadro abre sem os recorrentes por padrão.

| De → Para | Resultado | Confirmação |
|---|---|---|
| A iniciar → Em andamento | `inicio = hoje` | toast "Início ajustado para hoje" com **Desfazer** (sem modal) |
| Em andamento → Travado | modal "Travar serviço": escolhe a etapa aberta e escreve o motivo (obrigatório). Serviço sem etapas: o modal pede o nome de uma etapa, que é criada já travada | modal |
| Travado → Em andamento | destrava a etapa (volta para "Em andamento") | confirmação simples |
| Em andamento → Concluído | só com todas as etapas concluídas (`podeConcluir`); senão aviso "Faltam N etapas" com botão **Abrir ficha** e o cartão volta | modal (data de conclusão, hoje por padrão) |
| Em andamento → Concluído, recorrente | vira **Encerrado**: modal pede a data de fim | modal |
| Concluído (recorrente) → Em andamento | reativa | confirmação simples |
| Concluído (não recorrente) → qualquer | bloqueado: "Serviço concluído não reabre." | aviso |
| qualquer → A iniciar | bloqueado | aviso |
| **Serviço do tipo RT**, soltar em Concluído | não altera direto (RN-022): abre o modal **Encerrar RT** | modal da RT |
| Cancelar | só pelo ⋮ (Cancelar serviço, perigo, com confirmação) | modal |

⋮ do cartão: **Mover para…**, Abrir ficha, Editar, Cancelar serviço (perigo); na RT, também as ações já existentes (Comunicação ao CRQ, Editar RT, Encerrar RT).

### 2.3 Mecânica de arrastar e celular (os dois quadros)

- **Arrastar nativo (HTML5 drag and drop), sem biblioteca.** O padrão já existiu no commit `80ddf5b` (Quadro do CRQ): `draggable` no cartão, `onDragStart` guarda o cartão, `onDragOver` da coluna chama `preventDefault` e marca o destino, `onDrop` chama `mover(cartao, coluna)`, classes `arrastando`, `pode-soltar` e `destino`, e um `destinoOk(coluna)` que consulta a função de transição. Reaproveitar isso num componente genérico `Quadro<T>` (colunas, cartões, `transicao`, `renderCartao`) usado pelos dois quadros. O Quadro do CRQ já sumiu; o componente novo não conhece RT.
- **Por que não `@dnd-kit` agora.** O drag nativo custa 0 kB e cobre mouse, que é o uso de computador. O que falta (toque e teclado) é coberto pela alternativa **Mover para** no ⋮, que atende o critério de acessibilidade para arrastar (alternativa de ponteiro único, WCAG 2.5.7). `@dnd-kit/core` é leve (da ordem de dezenas de kB minificado) e acessível, mas traz sensores de toque e teclado que a regra "sem atalhos de teclado" já dispensa; só vale se o dono quiser arrastar com o dedo. **[Decidir 7]**
- **Feedback**: cartão arrastado a 50% de opacidade; colunas de destino válido ganham contorno tracejado 2 px `--primary-2` e fundo `--blue-soft`; destino inválido não muda e o cursor vira `not-allowed`; soltar em inválido mostra o aviso com o motivo (reaproveitar `showToast`).
- **Celular (390 px)**: sem arrastar. O quadro vira uma faixa de colunas com rolagem horizontal e `scroll-snap-type: x mandatory`; cada coluna ocupa 84% da largura, então a próxima aparece pela borda. Acima da faixa, uma linha de chips (nome da coluna e contagem) que também rola e leva à coluna tocada. Mover é pelo ⋮ do cartão, **Mover para "Coluna"**, listando só destinos válidos; usa as mesmas funções de transição e os mesmos modais. Cartão no celular mostra no máximo 2 linhas de texto, valor e prazo.

## 3. Especificação por tela

### 3.0 Estrutura comum (todas as telas)

| Elemento | Hoje | Novo |
|---|---|---|
| Breadcrumb "Dashboard › Gestão › Clientes" | em todas as páginas | **sai**. Fichas (`?id=`) têm só o link "‹ Clientes" / "‹ Serviços" acima do título |
| Título | 32 px, com "eyebrow" e descrição | 26 px (22 px no celular), sem eyebrow e sem descrição |
| "Como usar esta tela" | sob o título | **sai** (já decidido). A ajuda contextual vai para o menu do nome (3.5) |
| Linha do título | título, e botão primário à parte | título à esquerda, ações à direita na mesma linha; no celular o botão fica na linha do título, compacto ("+ Novo"), e não ocupa linha própria |
| Painel de lista | raio 16, sombra | raio 10, borda 1 px `--border`, **sem sombra** (sombra só em menu e modal) |
| Rodapé "© 2026 RTQuímico · CNPJ …" em toda página | sim | rodapé só com Privacidade, Termos, Cookies, Contato; CNPJ e razão social ficam nas páginas legais **[Decidir 6]** |
| Menu lateral | rótulo "GESTÃO", cartão "Leitura do dia", item "Central de ajuda" | sem rótulo "GESTÃO"; o Radar continua como cartão destacado no alto do menu (é notícia, não área de trabalho); "Central de ajuda" sai do menu lateral |

### 3.1 Clientes (`/clientes`)

**Estrutura:** título e ação ("Novo cliente" / "Nova proposta" no funil) → barra: busca, chips de status, alternância Lista \| Funil → painel com a tabela.

**Status do cliente** (derivado, nada novo no banco; função pura `statusCliente(cliente, servicos)`; primeira regra que casar vence):

| Status | Regra | Estilo (seção 4.1) |
|---|---|---|
| **Desativado** | `ativo = false` | cinza, contorno |
| **Ativo** | tem ao menos um serviço `active` | azul |
| **Proposta enviada** | `prospect = true` e tem proposta `proposal` | azul, contorno tracejado |
| **Prospect** | `prospect = true` e nenhuma proposta em aberto (inclui quem só tem recusada) | cinza, contorno tracejado |
| **Sem serviço ativo** | `prospect = false`, nenhum serviço ativo (só concluídos, encerrados ou cancelados, ou nenhum) | cinza, preenchido |

Cliente Ativo com proposta de venda adicional continua **Ativo**; a proposta aparece na coluna Serviços ("+ 1 proposta"). O filtro que se chamava "Clientes" (que excluía a prospecção) deixa de existir.

**Chips de filtro:** Todos (sem os desativados) · Ativos · Prospecção (Prospect e Proposta enviada) · Sem serviço ativo · Desativados. Cada chip com contagem. O filtro "Com RT" sai (ver abaixo).

**Colunas (tabela, 1366 px, largura útil ≈ 1040 px):**

| Coluna | Alinh. | Largura | Conteúdo |
|---|---|---|---|
| Cliente | esq. | 2fr | nome fantasia (600) e, abaixo, documento formatado · cidade/UF (muted). Sem avatar de iniciais; razão social só na ficha e no tooltip |
| Status | esq. | 128 px | badge (tabela acima) |
| Serviços | esq. | 1.1fr | "3 ativos" e, se houver, marcas curtas na mesma linha: "1 travado" (âmbar), "1 proposta", "1 recusada". Zero serviços: "—" (nunca "Nenhum") |
| Recorrente | dir. | 110 px | soma do valor mensal dos recorrentes ativos, `R$ 3.800,00`; sem recorrente: "—". O sufixo "/mês" vai no cabeçalho ("Recorrente /mês") |
| Contato | esq. | 1.5fr, só ≥ 1180 px | celular e e-mail, um por linha, cada um com o ícone copiar (4.2). Sem contato: "—" |
| ⋮ | — | 40 px | Mais detalhes, Novo serviço, Nova proposta, Virar cliente (prospect), Desativar |

**Sai:** coluna **RT** e filtro **Com RT** (coluna e filtro exclusivos da RT contrariam RN-023; quem quer clientes com RT filtra Serviços por tipo) **[Decidir 2]**; descrição sob o título; breadcrumb; avatar de iniciais; razão social truncada na 2ª linha; "Sem RT" e "Nenhum" como texto; rótulos "RT:", "Outros serviços:", "Cidade:" do celular.

**Celular:** linha-cartão sem rótulos. Linha 1: nome (600, até 2 linhas) e ⋮. Linha 2: documento · cidade/UF. Linha 3: badge de status e, ao lado, "3 ativos · 1 travado". Linha 4 (só se houver): celular com copiar e, abaixo, e-mail com copiar. Chips de filtro em uma faixa rolável; alternância Lista \| Funil à direita da busca, ou numa 2ª linha se não couber. Funil: ver 2.3.

### 3.2 Serviços (`/servicos`)

**Estrutura:** título e ações à direita (**Novo serviço** primário; "Perguntar à IA" secundário) → barra: busca, chips de status, select Tipo, select Recorrência, alternância Lista \| Quadro → painel.

**Status do serviço** (função `situacao()` em `src/lib/portal.ts` passa a devolver estes valores; **o texto "Situação" some da interface**, inclusive do tipo `SituacaoProjeto` e dos `data-rotulo`):

| Status | Regra | Estilo |
|---|---|---|
| **Proposta** | `proposal` | azul, contorno tracejado |
| **Proposta recusada** | `declined` | cinza, contorno |
| **Ativo** | `active`, sem etapa travada e sem prazo vencido | azul |
| **Travado** | `active` com etapa travada | âmbar (hoje é vermelho) |
| **Atrasado** | `active`, não recorrente, prazo vencido, sem etapa travada | vermelho |
| **Concluído** | `done`, não recorrente | verde |
| **Encerrado** | `done`, recorrente | cinza, preenchido |
| **Cancelado** | `canceled` | cinza, contorno |

Revisão dos valores de hoje: "Em andamento" (não recorrente) e "Ativo" (recorrente) viram **Ativo**: a diferença já está na coluna Valor ("/mês") **[Decidir 1]**. "Ativa" (RT) e "Pendente" (RT) deixam de ser status do serviço: a RT mostra o status do serviço dela (Ativo, Encerrado, Cancelado) e o "pendente" real é a comunicação ao CRQ, que vira a marca âmbar "CRQ: comunicar início" na coluna Andamento. Concordância: os adjetivos concordam com "serviço" (masculino); só o par de pré-venda concorda com "proposta" e por isso traz o substantivo. Travado e Atrasado deixam de ter a mesma cor: travado costuma aguardar o cliente (alerta), atrasado é prazo vencido (falha).

**Chips:** Ativos (Ativo, Travado, Atrasado) · Propostas (Proposta, Proposta recusada) · Travados · Concluídos (Concluído e Encerrado; o rótulo longo "Concluídos e encerrados" sai) · Cancelados · Todos.

**Colunas:**

| Coluna | Alinh. | Largura | Conteúdo |
|---|---|---|---|
| Serviço | esq. | 2fr | título (600). 2ª linha: cliente (muted), **omitida quando o título já contém o nome do cliente** (hoje aparece duas vezes: "Licença sanitária: Cliente X" e "Cliente X · Licença…") |
| Andamento | esq. | 1.5fr | etapa atual (1 linha) e, abaixo, mini barra de 4 px com "60%"; travado: cadeado + etapa e motivo (âmbar); proposta: "Aguardando o cliente" e "enviada 03/12"; RT: documento ("ART 0941") e a marca de comunicação ao CRQ; sem etapas: "—" |
| Valor | dir. | 130 px | `R$ 1.500,00` com "/mês" em cinza menor quando recorrente; sem valor: "—" |
| Prazo | esq. | 110 px | data (`30/12/2026`) e, abaixo, "em 19 dias" ou "há 3 dias" (vermelho se vencido). Proposta: a validade. Recorrente e RT: o fim do contrato ou da vigência. Sem data: "—". Tooltip do cabeçalho: "Prazo de entrega, fim do contrato ou validade da proposta" |
| Status | esq. | 128 px | badge |
| ⋮ | — | 40 px | Mais detalhes, Editar, ações de proposta, ações da RT (como hoje) |

**Sai:** ícone verde da maleta em toda linha; descrição de duas linhas sob o título; "Onde está:", "Valor:", "Prazo:", "Situação:" do celular; os prefixos "prazo", "vigência", "até", "termina em", "faltam"; "Recorrente" como texto na coluna Onde está; "Não informado" e "Sem data de fim" (viram "—"); botão **Nova proposta** na lista (o formulário de Novo serviço já pergunta Contratado ou Proposta; no Funil o botão do topo é Nova proposta); coluna "Situação" (agora Status); fonte maior só do valor.

**Selects:** "Todos os tipos" e "Recorrentes e não recorrentes" ficam como selects de 40 px de altura e largura automática, lado a lado.

**Celular:** linha-cartão sem rótulos. Linha 1: título (até 2 linhas) e ⋮. Linha 2: cliente (se não estiver no título). Linha 3: badge de status, valor e prazo na mesma linha, separados por "·" ("Ativo · R$ 1.500,00/mês · 04/01/2027"); prazo vencido em vermelho. Linha 4 só se houver algo urgente: etapa travada com motivo, ou a marca do CRQ. Chips de status e os dois selects em uma faixa rolável (os selects viram chips que abrem um menu). Botão "+ Novo" na linha do título.

### 3.3 Financeiro (`/financeiro`)

**Padrão geral (vale para as 4 abas):** título e ação contextual à direita (Novo honorário, Nova despesa) → abas → barra de período → faixa de resumo → filtros rápidos e busca → extrato agrupado por data. Sem cartões com ícone; sem subtítulo de painel.

Direção de mercado: contas a receber e a pagar de Conta Azul, Omie, Bling e Nibo (seletor de mês com ‹ ›, chips de status com total, ação em lote, totais ao fim da lista); fluxo de caixa do Granatum (realizado × previsto); extratos de Nubank PJ, Inter Empresas, Cora e Itaú Empresas (lista agrupada por dia, cabeçalho de dia fixo, valor à direita, filtro Entradas/Saídas, busca, cobranças com status Pago/Em aberto/Vencido).

| Bloco | Especificação |
|---|---|
| **Seletor de período** | componente 4.3: `‹ dezembro de 2026 ›` e link "Hoje" quando o mês não é o atual. Na aba IR, `‹ 2026 ›` (ano). Substitui o `input type=month` solto e o select de ano |
| **Faixa de resumo** | um painel único com 4 células (4.4), cada uma é também um filtro. Honorários: **Recebido** · **A receber** · **Em atraso** · **Total do período**. Em atraso ignora o mês (mostra tudo que está vencido) e fica vermelho só se > 0. "Recebido no ano" sai daqui (vai para a aba IR e para o Dashboard) |
| **Filtros rápidos** | chips com contagem: Todos · A receber · Em atraso · Recebidos; busca por cliente ou descrição; select de origem (Recorrente, Não recorrente, Avulso) no lugar da frase "Recebido no ano: … de serviços recorrentes…" |
| **Extrato** | linhas agrupadas por data (4.5). Data de referência = data do recebimento se recebido, senão o vencimento (o carnê-leão e o IR usam a data de recebimento, então o extrato precisa mostrar o que entrou quando entrou) **[Decidir 9]**. Cabeçalho do dia com a data ("sex., 11 de dezembro") à esquerda e o subtotal do dia à direita |
| **Rodapé da lista** | "Total do período" (soma, tabular, negrito) e "Carregar mais" depois de 50 linhas |

**Aba Honorários**

| Coluna | Alinh. | Conteúdo |
|---|---|---|
| Cliente | esq. | nome (600) e, abaixo, o serviço (sem o prefixo "Serviço:"; sem "· pessoa física", que vira marca "PF" cinza ao lado do nome) |
| Origem | esq. (110 px) | Recorrente · Não recorrente · Avulso, em cinza, sem badge |
| Status | esq. (120 px) | **A receber** (azul) · **Vence hoje** (âmbar) · **Em atraso** (vermelho, com "há 12 dias" em cinza ao lado) · **Recebido** (verde). "Em aberto" deixa de existir |
| Valor | dir. (130 px) | `R$ 6.000,00`, tabular; vermelho só quando em atraso |
| ⋮ | | **Marcar como recebido** (pede a data, hoje por padrão) ou, no recebido, **Desfazer recebimento** (confirma; volta para a receber), Cobrar pelo WhatsApp (link `wa.me` com mensagem pronta, mesmo padrão de `whatsapp.tsx`; só se o cliente tem celular), Abrir serviço, Editar (todos os campos menos o tipo; na despesa, trocar ou tirar o comprovante; lançamento recebido ou pago em mês anterior mostra o aviso amarelo de que muda o carnê-leão daquele mês e o IR do ano, `avisoMesAnterior` em `src/lib/financeiro.ts`), Excluir (perigo) |

Seleção em lote (caixa na primeira coluna, só no computador) com a barra "N selecionados · Marcar como recebidos": padrão de ERP, fase 3.

**Aba Despesas.** Resumo: **Pagas no período** · **Dedutíveis** · **Sem comprovante** (contagem; é o que invalida a dedução, então merece destaque âmbar quando > 0). Chips: Todas · Dedutíveis · Não dedutíveis · Sem comprovante; select de categoria. Colunas: Descrição (600) e categoria (muted) · Status (**Dedutível** verde, **Não dedutível** cinza; **Sem comprovante** âmbar quando for dedutível sem anexo) · Comprovante (ícone de clipe, só quando existe, abre o anexo; sem clipe quando não há) · Valor · ⋮ (Ver comprovante, Anexar comprovante, Excluir). Agrupa por data de pagamento. A frase "Guarde o comprovante: sem ele a despesa não vale na declaração" sai da tela e vai para a ajuda; a marca âmbar já mostra o problema.

**Aba Carnê-leão.** Não é lista; é demonstrativo. Seletor de mês no topo. Faixa de resumo: **Recebido de pessoas físicas** · **Base de cálculo** · **Imposto estimado** · **DARF vence em** (data; "sem imposto" quando zero). Abaixo, o cálculo como tabela de duas colunas (descrição à esquerda, valor tabular à direita), com a linha "Imposto estimado" em negrito e borda superior; as linhas de desconto aparecem com sinal "− ". O parágrafo longo de aviso vira um bloco recolhido "Como é calculado" (fechado por padrão). O aviso de regime só aparece como faixa quando exige ação (regime não informado: botão "Informar regime"; regime PJ: uma linha "Você recebe pela empresa: o carnê-leão não se aplica", sem o resto).

**Aba Imposto de renda.** Seletor de ano e, na mesma linha, os botões **Baixar guia do IR (PDF)** (primário) e **Planilha** (secundário). Faixa de resumo: **Recebido de empresas** · **Recebido de pessoas físicas** · **IR retido** · **Despesas dedutíveis** (livro-caixa). Em seguida três tabelas compactas com cabeçalho de coluna e linha de total: Rendimentos de empresas (Fonte pagadora · CNPJ · Rendimento · IR retido), Carnê-leão (Mês · Rendimentos · Base · Imposto estimado) e Livro-caixa (Categoria · Valor). Títulos curtos, sem subtítulo; o texto de "onde clicar no programa da Receita" fica só no PDF e na ajuda. Aviso do informe oficial: uma linha em cinza abaixo das tabelas.

**Alerta de atraso fora da aba Honorários** (faixa "N honorários em atraso, somando R$ …"): fica, mas vira um chip vermelho ao lado das abas ("Em atraso 1") que leva à aba Honorários já filtrada.

**Celular (390 px):**

| Bloco | Mobile |
|---|---|
| Abas | faixa rolável horizontal (hoje quebra em 2 linhas) |
| Período | linha inteira: ‹ › de 44×44 e o mês no centro |
| Resumo | grade 2×2, altura ≈ 64 px por célula, valor 18 px, sem ícone; toque filtra |
| Filtros | chips em faixa rolável, busca em ícone que abre o campo |
| Extrato | lista plana (sem caixas): cabeçalho de dia fixo abaixo do topo (36 px); cada item com 64 px: à esquerda cliente (600, 1 linha) e serviço (muted, 1 linha); à direita valor e, embaixo, o badge de status; ⋮ de 40 px na ponta |
| Ação primária | "+ Novo" na linha do título |

### 3.4 Dashboard (`/painel`)

**Estrutura:** saudação (h1 "Bom dia, [nome]", 24 px) → faixa de indicadores → "O que fazer agora" → grade de 3 painéis (Honorários, Serviços por tipo, Diário técnico).

| Bloco | Hoje | Novo |
|---|---|---|
| Cabeçalho | eyebrow com a data, saudação, parágrafo, "Como usar esta tela" | só a saudação. A data sai (o computador mostra). O aviso "Primeira vez aqui?" continua até ser dispensado |
| Indicadores | 4 cartões com ícone em quadrado colorido e subtexto de 2 linhas | uma faixa única (4.4, sem ícone): **Clientes ativos** (subtexto "2 em prospecção") · **Serviços ativos** (subtexto "4 não recorrentes") · **Recorrente por mês** · **Não recorrentes ativos** (valor). O rótulo "Em andamento" do cartão sai por colidir com o status **[Decidir 1]**. Subtexto máximo de uma fração de frase; "1 serviço sem valor informado" vira "1 sem valor" |
| O que fazer agora | título + subtítulo de uma linha, ícone colorido por linha, duas colunas, "E mais 1 item: veja em Serviços" | título com a contagem ("O que fazer agora · 9"), sem subtítulo; lista de uma coluna estilo tabela: marca vertical de 3 px à esquerda (vermelho = urgente, âmbar = normal), **título** em uma linha, cliente em cinza, e à direita o **quando** ("vencida há 3 dias", "em 17 dias", "até 24 h") alinhado à direita. A função `pendencias()` passa a devolver `quando` separado de `detalhe`. Máximo de 8 linhas e link "Ver todos" que abre Serviços já filtrado. Sem ícones |
| Honorários | subtítulo "dezembro de 2026"; rótulos longos ("A receber até o fim do mês") | cabeçalho com o título e, à direita, "dez/2026" e link "Abrir"; linhas "Recebido", "A receber", "Em atraso" (vermelho), "No ano" |
| Serviços por tipo | subtítulo "Ativos agora" | sem subtítulo; mesmas barras (sem mudança) |
| Diário técnico | subtítulo "Últimos 30 dias"; "Último registro" em 2 linhas; caixa azul com nomes | "30 dias" à direita do título; linhas "Registros", "Último" (data e cliente em uma linha); "Sem registro: Cliente A, Cliente B" como link, sem a caixa azul |
| Rodapé | linha com © e CNPJ | ver 3.0 |

**Celular:** indicadores em 2×2 compactos; "O que fazer agora" em uma coluna, com o "quando" na segunda linha à direita; ordem dos painéis: Honorários, Serviços por tipo, Diário técnico.

### 3.5 Cabeçalho e menu do usuário

- **Barra superior:** busca (esquerda), sino com contador, menu do nome (direita). O botão "?" **sai**.
- **Menu do nome** (apenas texto, sem ícone; uma linha divisória antes de Sair): *Perfil e configurações* · *Equipe* (titular) · *Assinatura* · **Central de ajuda** · *Sair* (vermelho). **Central de ajuda abre o assunto da tela atual** (o mapeamento de `busca.ts` continua valendo; é o que o link "Como usar esta tela" e o botão "?" faziam) e, dentro dela, a lista de todos os assuntos. O item "Central de ajuda" do menu lateral sai.
- **Celular:** menu hambúrguer, busca em ícone, sino e avatar; o menu do nome tem os mesmos itens.

### 3.6 Telefone e e-mail

Onde houver telefone ou e-mail de pessoa ou cliente (lista e ficha de Clientes, Equipe, Gestão de clientes, Perfil), o valor vem seguido do ícone copiar (4.2). O telefone continua sendo link `wa.me`; o ícone fica ao lado e não faz parte do link. O que se copia é o texto exatamente como exibido (celular formatado `(11) 91234-5678`; e-mail inteiro).

### 3.7 Efeitos colaterais a atualizar junto

`CLAUDE.md` (regra de Navegação: breadcrumb em todas as páginas, link "Como usar esta tela"; descrição de Serviços e do Quadro), `VISAO_DE_PRODUTO.md` (RN-023 diz "sem visões Lista/Quadro": reescrever para "sem visão exclusiva da RT"; RN-025 e RN-026 ganham o funil), Central de ajuda e capturas (`npm run ajuda:telas`), testes E2E que citam "Situação", "Como usar esta tela", "Com RT", "Em aberto" ou o breadcrumb, e `ajuda.test.ts` (link página → assunto).

## 4. Tokens e componentes novos

Todas as cores vêm de `:root` em `src/styles.css`; nenhuma cor nova de marca. Fonte mínima 13 px (a plataforma pediu fontes maiores); números em `font-variant-numeric: tabular-nums`.

### 4.1 Badge de status (`.status` + modificador)

Altura 24 px, padding `0 9px`, raio 6 px (sai a pílula totalmente redonda), fonte 13 px / peso 700, sem caixa-alta, `white-space: nowrap`. Uma única variação com ponto ou ícone: nenhuma.

| Modificador | Texto | Fundo | Borda | Usado em |
|---|---|---|---|---|
| `st-ativo` | `--primary` | `--blue-soft` | — | Ativo (serviço e cliente), A receber |
| `st-proposta` | `--primary-2` | `--surface` | 1 px tracejada `--primary-2` | Proposta, Proposta enviada |
| `st-prospect` | `--muted` | `--surface` | 1 px tracejada `--field-border` | Prospect |
| `st-alerta` | `--amber` | `--amber-soft` | — | Travado, Vence hoje, Sem comprovante |
| `st-atraso` | `--red` | `--red-soft` | — | Atrasado, Em atraso |
| `st-ok` | `--green-strong` | `--green-soft` | — | Concluído, Recebido, Dedutível |
| `st-fim` | `--muted` | `--surface-2` | — | Encerrado, Sem serviço ativo, Não dedutível |
| `st-inativo` | `--muted` | `--surface` | 1 px sólida `--border` | Cancelado, Proposta recusada, Desativado |

Substitui `status.pq-sit-*`, `status.aberto/recebido/atrasado/neutro` e `status.ativa/pendente`. Menores variantes (`pq-mini`) mantêm 13 px.

### 4.2 Copiar (`<CopiarTexto valor rotulo />`)

| Item | Medida |
|---|---|
| Ícone | `Copy` 14 px, traço 1,75, cor `--muted` |
| Botão | 24×24, raio 6, fundo transparente; em `pointer: coarse`, 36×36 (a área clicável cresce, o ícone não) |
| Posição | 6 px depois do texto, alinhado à linha de base |
| Repouso | opacidade .55 no computador, 1 no celular (não existe hover) |
| Hover e foco | fundo `--surface-2`, ícone `--primary`, opacidade 1; foco visível com o contorno padrão de 3 px |
| Copiado | ícone vira `Check` 14 px `--green-strong` por 1,6 s e aparece o tooltip "Copiado" acima (fundo `--heading`, texto branco, 13 px, raio 6, padding 4×8, entrada de 120 ms); `aria-live="polite"` anuncia "Telefone copiado" / "E-mail copiado". Sem toast |
| Acessibilidade | `aria-label="Copiar telefone"` / "Copiar e-mail"; usa `navigator.clipboard.writeText` com reserva por `textarea` e `execCommand` |

### 4.3 Seletor de mês (`<SeletorPeriodo tipo="mes" | "ano" />`)

Grupo de 40 px de altura: botão ‹ (40×40, `icon-button`), rótulo central ("dezembro de 2026", 16 px, peso 700, `min-width` 168 px, centralizado, clicável: abre `input type="month"` nativo), botão › (40×40). Link "Hoje" (14 px, `--primary`) à direita, visível só fora do período atual. Na aba IR, o seletor de ano não passa do ano atual. Celular: ocupa a largura toda, botões 44×44. Rótulo com `aria-live="polite"`; botões com `aria-label="Mês anterior"` e "Próximo mês".

### 4.4 Faixa de resumo (`.resumo-faixa`)

Painel único, borda 1 px `--border`, raio 10, sem sombra; grade de 4 colunas separadas por borda de 1 px. Célula: padding 12×16, rótulo 13 px `--muted`, valor 22 px Manrope 800 tabular, subtexto opcional 13 px. Célula clicável (botão): hover `--surface-2`; ativa tem 2 px de borda inferior `--primary`. Valor negativo ou em atraso: `--red`; sem valor: "—". Celular: grade 2×2, valor 18 px, padding 10×12. Substitui `stat-grid` e `stat-card` nas telas Financeiro e Dashboard.

### 4.5 Linha de extrato e cabeçalho de dia

| Item | Medida |
|---|---|
| Cabeçalho de dia | 36 px, fundo `--surface-2`, 13 px / 700 `--muted`, data à esquerda e subtotal tabular à direita; `position: sticky`, `top` = altura da barra superior (68 px; 56 px no celular) |
| Linha | `min-height` 56 px (64 no celular), grade `minmax(0,1fr) 110px 120px 130px 40px`, borda inferior 1 px `--border`, hover `--surface-2` |
| Valor | 16 px, 700, tabular, alinhado à direita; sem sinal "+" (a aba já diz o sentido) |
| Linha clicável | a linha toda abre o item; o ⋮ não propaga o clique |

### 4.6 Quadro (`<Quadro>`) e cartão

| Item | Medida |
|---|---|
| Faixa de colunas | grade com `gap` 12 px; cada coluna `minmax(240px, 1fr)`; abaixo de 240 px de largura útil, rola na horizontal. Celular: colunas de 84% da tela com `scroll-snap` |
| Coluna | fundo `--surface-2`, raio 10, padding 8, borda superior de 3 px na cor da etapa (cinza `--field-border`, azul `--primary-2`, âmbar `--amber`, verde `--green`), altura máxima `calc(100vh - 260px)` com rolagem vertical própria |
| Cabeçalho da coluna | 40 px: nome (14 px, 700), contagem (cinza) e, à direita, a soma do valor (tabular) |
| Cartão | fundo `--surface`, borda 1 px `--border`, raio 8, padding 10×12, **sem sombra**, `gap` 4 px; hover: borda `--field-border`; arrastando: opacidade .5. Linha 1 nome (600, 1 linha) e ⋮ (28×28, 36×36 no celular); linhas 2 e 3 em 14 px (`--muted` na 2ª); valor tabular; prazo vermelho se vencido |
| Destino de soltar | contorno tracejado 2 px `--primary-2`, fundo `--blue-soft` |
| Vazio | "Nada aqui." 14 px `--muted`, centralizado |
| Alternância Lista \| Quadro / Funil | dois botões de 36 px de altura, borda 1 px; ativo com fundo `--blue-soft` e texto `--primary`; `role="tablist"` |

## 5. Ordem de implementação sugerida

| Fase | Entrega | Observação |
|---|---|---|
| 1 | Cortes globais: remover breadcrumb, "Como usar esta tela", botão "?", item da Central no menu lateral; Central de ajuda no menu do nome (contextual); título 26 px; painéis sem sombra | só apresentação; atualizar `CLAUDE.md` e os testes que citam esses textos |
| 2 | Componentes: badge `st-*`, `CopiarTexto`, `SeletorPeriodo`, `.resumo-faixa`, linha de extrato | base das fases seguintes; Vitest para `statusCliente` e a nova `situacao()` |
| 3 | **Serviços (lista):** colunas novas, Status, celular sem rótulos | maior ganho de densidade; muda `portal.ts` (`SituacaoProjeto` → status) |
| 4 | **Clientes (lista):** Status derivado, colunas, contato com copiar, sai RT | |
| 5 | **Financeiro:** período, resumo, extrato agrupado, chips, status de cobrança; depois Despesas, Carnê-leão e IR | maior reescrita de `financeiro.tsx` (546 linhas) |
| 6 | **Dashboard:** faixa de indicadores, "O que fazer agora" em tabela (`pendencias()` devolve `quando`), cortes de subtítulos | |
| 7 | `Quadro<T>` genérico + **Funil** em Clientes (`transicaoFunil`, modais de aceite e recusa, formulário da RT no aceite) | maior valor de produto entre os quadros |
| 8 | **Quadro de serviços** (`transicaoExecucao`, modal de travar) | |
| 9 | Fase 3 do Financeiro: seleção em lote, Cobrar pelo WhatsApp, Editar lançamento | Editar lançamento é funcionalidade nova (hoje só se marca como recebido e se exclui) |
| 10 | Regerar capturas da ajuda, E2E do que mudou (só os fluxos mexidos), atualizar RN-023, RN-025, RN-026 | |

Cada fase é entregável sozinha. Testes: funções puras de status e de transição com Vitest; E2E apenas das telas mexidas na fase.

## 6. Pontos que dependiam do dono do produto

**Decidido em 11/12/2026:** valem as recomendações de todos os itens abaixo (1: "Ativo"; 2: sai a coluna RT e o filtro "Com RT"; 3: funil em Clientes com propostas de clientes ativos; 4: motivo da recusa, com migration; 5: o quadro de serviços abre sem os recorrentes, com o chip "Incluir recorrentes"; 6: rodapé do painel sem CNPJ; 7: sem arrastar com o dedo, "Mover para" no ⋮; 9: extrato pela data do recebimento e Editar lançamento; 10: Travado âmbar, Atrasado vermelho), **exceto o 8**: o Radar fica como o cartão destacado de antes, porque é um link de notícias, separado das áreas de trabalho.


1. **"Em andamento" vira "Ativo"** para serviço não recorrente (um status só, diferença em "/mês"). O cartão do Dashboard "Em andamento" passa a "Não recorrentes ativos". Alternativa: manter "Em andamento" só para não recorrente (volta a ter dois status azuis).
2. **Tirar a coluna RT e o filtro "Com RT" de Clientes**, por RN-023. Alternativa: manter só o filtro, sem a coluna.
3. **Funil em Clientes** (inclui propostas de clientes que já contrataram, com a marca "Cliente"). Alternativa: funil só de prospects, e a lista de Serviços com filtro Propostas cobre os demais.
4. **Motivo da recusa** (campo curto ao arrastar para Perdido): exige migration; não está especificado. Vale para entender perdas.
5. **Recorrentes no quadro de serviços**: entram junto, ou o quadro abre só com não recorrentes (e um chip "Incluir recorrentes")?
6. **Rodapé sem CNPJ** nas telas do painel (fica nas páginas legais). Conferir com a exigência de identificação da LGPD.
7. **Arrastar com o dedo no celular**: a recomendação é não (Mover para no ⋮). Se o dono quiser, adotar `@dnd-kit/core` só no componente `Quadro`.
8. **Cartão "Leitura do dia" (Radar)**: manter destacado, ou item comum com contador. A recomendação é item comum.
9. **Extrato de honorários agrupado pela data do recebimento (ou vencimento, se em aberto)** em vez de sempre pelo vencimento; e **Editar lançamento** como funcionalidade nova.
10. **Travado em âmbar e Atrasado em vermelho** (hoje os dois são vermelhos).
