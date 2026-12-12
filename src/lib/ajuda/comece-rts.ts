// Central de Ajuda: "Comece por aqui" e "Responsabilidades técnicas". Cada assunto confere com o código (nomes de botões,
// campos e mensagens vêm de modals.tsx, pages.tsx, layout.tsx e App.tsx). Se a tela mudar, ajuste o texto junto.
import type { Topico } from "./tipos";

export const TOPICOS_COMECE_RTS: Topico[] = [
  // ───────────────────────────── COMECE POR AQUI ─────────────────────────────
  {
    id: "primeiros-passos",
    grupo: "comece",
    titulo: "Primeiros passos: seu primeiro dia",
    resumo: "O que o RTQuímico faz e um roteiro de cinco passos para sair do primeiro dia com tudo no lugar.",
    pagina: "dashboard",
    palavras: ["começar", "inicio", "início", "tutorial", "como usar", "primeiro acesso", "primeiro dia", "roteiro", "passo a passo", "onboarding", "por onde começo"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O RTQuímico é o lugar onde você, químico, organiza os seus clientes e os serviços que vende a cada um. A responsabilidade técnica (RT) é um desses serviços, com as regras do CRQ. Em um minuto, a plataforma faz isto por você: acompanha os **serviços** de cada cliente (recorrentes, como uma consultoria mensal, ou não recorrentes, como uma licença sanitária), com etapas se você quiser; nos serviços de **responsabilidade técnica** (TRT, ART ou CRT), guarda empresa, CNPJ, regional do CRQ e vigência, monta o texto pronto da **comunicação de início e de encerramento ao CRQ** e avisa quando ela está pendente; mantém o seu **diário técnico** (visitas, coletas, análises, laudos e orientações) com anexos; traz um **checklist de conformidade** na ficha da RT e uma biblioteca de **POPs**; controla os **honorários**, as despesas e o **carnê-leão**; e reúne no **Radar regulatório** as novidades do CFQ, dos CRQs, do CONAMA, do MMA e do Ibama.",
      },
      {
        tipo: "texto",
        texto:
          "Você não precisa configurar tudo de uma vez. Siga o roteiro abaixo: em cerca de dez minutos o seu primeiro serviço de RT está cadastrado, comunicado ao CRQ e com o primeiro registro no diário.",
      },
      {
        tipo: "passos",
        titulo: "Seu primeiro dia, em cinco passos",
        passos: [
          "**1. Complete o seu perfil.** Clique no seu nome, no canto superior direito, e depois em **Perfil e configurações**. Em **Número CRQ**, digite o número do seu registro; em **Estado do registro**, a sigla do estado (por exemplo, SP). Em **Como você recebe pela RT**, escolha pessoa física ou empresa. Clique em **Salvar alterações**. O número do CRQ vai no texto da comunicação ao conselho: sem ele, o texto sai com “[informar]” no lugar.",
          "**2. Cadastre o seu primeiro serviço de RT.** No menu lateral, clique em **Serviços** e, à direita do título da página, em **Novo serviço**. Deixe marcado **Contratado**; em **Serviço**, escolha **Responsabilidade técnica (RT)**; em **Cliente**, escolha o cliente ou deixe **Empresa nova (cadastrar pelo CNPJ)**. Clique em **Continuar no formulário da RT**. Na janela **Nova RT**, digite o **CNPJ** da empresa (o nome aparece sozinho), confira a **Regional** e as datas e clique em **Cadastrar RT**. Com a empresa nova, o cliente é criado sozinho pelo CNPJ. Veja o passo a passo completo em “Cadastrar uma RT”.",
          "**3. Comunique o início ao CRQ.** Em **Serviços**, clique na linha da RT para abrir a ficha do serviço. No painel **Comunicação ao CRQ**, na linha **Início**, clique em **Comunicar início**. Na janela, copie o texto, envie pelo canal do seu CRQ, digite o **Número do protocolo** e clique em **Marcar como comunicada**. Veja “Comunicar início e encerramento ao CRQ”.",
          "**4. Registre a primeira ação no diário.** No menu lateral, clique em **Diário e agenda** e, à direita do título da página, em **Registrar ação**. Escolha o **Cliente**, em **Sobre** a RT dele, e a **Categoria** (por exemplo, Visita técnica), escreva a **Descrição da ação** e clique em **Salvar no diário**. Depois de salvo, o registro não pode ser alterado nem apagado.",
          "**5. Lance o primeiro honorário.** No menu lateral, clique em **Financeiro**. Na aba **Honorários**, clique em **Novo honorário**, à direita do título. Escolha o **Cliente** e, em **Referente a**, a RT dele, digite o **Valor (R$)** e o **Vencimento** e clique em **Salvar**. Se você já recebeu, marque **Já recebi este valor**.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "O primeiro dia da química Marina",
        texto:
          "Marina abre o perfil, informa o número do CRQ-IV e salva. Em **Serviços › Novo serviço**, escolhe **Responsabilidade técnica (RT)**, deixa **Empresa nova (cadastrar pelo CNPJ)** e clica em **Continuar no formulário da RT**. Na janela **Nova RT**, digita o CNPJ 11.222.333/0001-81: o nome “BioLab Análises” aparece sozinho. Ela escolhe o tipo **TRT**, digita **TRT-2026-0182** no número do documento, mantém a regional **CRQ-IV** e cadastra. Na ficha do serviço da RT, no painel **Comunicação ao CRQ**, clica em **Comunicar início**, envia o texto pelo canal do conselho, recebe o protocolo 2026/004512, digita no campo e clica em **Marcar como comunicada**. Na lista de **Serviços**, a etiqueta da RT passa a **CRQ: comunicado**. Em seguida registra no **Diário técnico** a primeira visita à BioLab e, em **Financeiro**, lança o honorário do mês.",
      },
      {
        tipo: "tela",
        imagem: "painel",
        legenda: "O Dashboard é a primeira tela depois do login. Olhe o menu à esquerda (é por ele que você chega a cada passo do roteiro) e a faixa de resumo no alto, que vai se enchendo à medida que você cadastra clientes e serviços.",
      },
      {
        tipo: "dica",
        texto: "Se a RT já estava em andamento antes de você usar o RTQuímico e o CRQ já foi avisado, marque **O início desta RT já foi comunicado ao CRQ** ao cadastrar. Ela já entra com a etiqueta **CRQ: comunicado** e você pula o passo 3.",
      },
      {
        tipo: "atencao",
        texto: "Pela regra do CRQ, cada químico pode ser responsável técnico de um número limitado de empresas ao mesmo tempo. A sua conta aparece no alto da janela **Nova RT** (“Regra do CRQ: você é RT de X de Y empresas ao mesmo tempo.”, com os seus números no lugar de X e Y) e, na ficha de qualquer serviço de RT, no painel **Responsabilidade técnica**, na linha **Regra do CRQ**: ela mostra de quantas empresas você já é RT e o número que o CRQ permite. Clientes sem RT e os outros serviços (licença, AFE, parecer, FDS, consultoria) não entram nessa conta.",
      },
    ],
    perguntas: [
      {
        pergunta: "Preciso fazer os cinco passos hoje?",
        resposta: "Não. Os passos 1 e 2 já deixam a plataforma útil. Os outros você faz quando a situação aparecer: a comunicação ao CRQ tem prazo de 24 horas, o diário e o financeiro você usa no seu ritmo.",
      },
      {
        pergunta: "Por onde eu volto ao começo?",
        resposta: "Clique em **Dashboard**, o primeiro item do menu lateral. Dentro de uma ficha de cliente ou de serviço, o link com a seta, acima da ficha (**Clientes** ou **Serviços**), volta para a lista.",
      },
      {
        pergunta: "Onde fica o número do meu CRQ?",
        resposta: "Em **Perfil e configurações** (menu do seu nome, no canto superior direito), no campo **Número CRQ**. Ele é usado no texto da comunicação ao CRQ.",
      },
      {
        pergunta: "E se eu errar algum dado da RT?",
        resposta: "Dá para corrigir. Abra a ficha do serviço da RT e clique em **Editar RT** (ou use o menu ⋮ da linha da RT, em **Serviços**). Veja “Corrigir os dados de uma RT”.",
      },
    ],
  },

  {
    id: "conhecendo-a-tela",
    grupo: "comece",
    titulo: "Conhecendo a tela",
    resumo: "Para que serve cada parte do painel: menu lateral, grupo Consulta (Radar regulatório e POPs), sininho, busca, menu do seu nome (onde fica a Central de ajuda) e a faixa de resumo e os painéis do Dashboard.",
    pagina: "dashboard",
    palavras: ["dashboard", "painel", "menu lateral", "início", "inicio", "tela inicial", "cartões", "visão geral", "panorama", "radar", "consulta", "pops", "central de ajuda", "ajuda", "copiar", "confirmação", "status", "serviços", "clientes", "recorrente", "em andamento", "o que fazer agora", "pendências", "sino", "busca", "perfil", "sair", "logout", "menu"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Depois do login você cai no **Dashboard**. O título da página é uma saudação com o seu primeiro nome (“Bom dia, Marina”). A tela tem três áreas fixas: o **menu lateral** (à esquerda), a **barra do topo** (busca, sininho e o seu nome) e o **conteúdo** da página aberta.",
      },
      {
        tipo: "tela",
        imagem: "painel",
        legenda: "Olhe o menu à esquerda, com o grupo Consulta embaixo, a barra do topo com a busca, o sininho e o seu nome, e a faixa de resumo com quatro números logo abaixo da saudação.",
      },
      {
        tipo: "tabela",
        titulo: "Menu lateral",
        colunas: ["Item", "Para que serve", "O que mais aparece"],
        linhas: [
          ["**Dashboard**", "Panorama dos seus serviços: quantos clientes e serviços estão ativos, o que entra por mês, os não recorrentes ativos e o que pede ação agora.", "A faixa de resumo e os painéis descritos mais abaixo."],
          ["**Clientes**", "A ficha de cada empresa ou pessoa que você atende, com os serviços, o histórico, os documentos e a IA do cliente.", "Duas visões: **Lista** (com a coluna **Status**) e **Funil**, o funil de prospecção."],
          ["**Serviços**", "Todos os serviços que você vendeu, a responsabilidade técnica (RT) inclusa. Clique numa linha para abrir a ficha do serviço.", "Duas visões: **Lista** (filtros por status e por tipo) e **Quadro**, com colunas para acompanhar a execução. Para ver só as RTs, escolha **Responsabilidade técnica** em **Todos os tipos**."],
          ["**Diário e agenda**", "O calendário com os seus compromissos (visitas, reuniões, treinamentos), os prazos dos serviços e das RTs e os registros do diário; e o **Diário técnico**, onde você registra visitas, coletas, análises, laudos e orientações, com anexos.", "Logo abaixo do título, duas abas: **Agenda** (o calendário, com as visões **Semana**, **Mês** e **Lista**; no celular, também **Dia**) e **Diário técnico**."],
          ["**Financeiro**", "Honorários, despesas, carnê-leão e o resumo do imposto de renda.", "Um número vermelho indica quantos honorários estão em atraso."],
          ["**Consulta** (grupo no fim do menu)", "Material de consulta: o **Radar regulatório** (“Leitura do dia”, com as novidades do CFQ, dos CRQs, do CONAMA, do MMA e do Ibama) e a **Biblioteca de POPs** (“Modelos prontos”).", "Fica recolhido: clique em **Consulta** para abrir os dois cartões. Fechado, mostra ao lado o número de novidades do Radar para ler. Quando você está no Radar ou nos POPs, ele já aparece aberto."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "O menu lateral não tem **Perfil**, **Equipe**, **Assinatura** nem a **Central de ajuda**: eles ficam no menu do seu nome, no canto superior direito (veja abaixo). No celular, o menu lateral fica escondido: toque no ícone de três linhas, no canto superior esquerdo, para abrir.",
      },
      {
        tipo: "passos",
        titulo: "A barra do topo",
        passos: [
          "**Busca geral** (campo com lupa, no alto, com o texto “Buscar cliente, serviço, CNPJ, POP, honorário...”). Clique nele e digite parte do que procura: nome da empresa, CNPJ, número do CRQ, POP, honorário, pessoa. Os resultados aparecem logo abaixo, separados por grupo (Clientes, Serviços, Pessoas, Diário técnico, POPs, Financeiro, Alertas, Páginas). A RT aparece no grupo **Serviços**, com “Responsabilidade técnica” no detalhe. Clique no resultado: cliente e serviço abrem direto na ficha; os demais abrem a página já filtrada pelo termo.",
          "**Sininho** (ícone de sino). O número vermelho mostra quantos alertas você ainda não leu. Clique para abrir a lista rápida com os mais recentes; clicar num alerta o marca como lido; **Ver todos os alertas** abre a página completa. Veja “Alertas e o sininho”.",
          "**Seu nome** (canto superior direito). Clique para abrir o menu da conta: **Perfil e configurações**, **Equipe** (aparece só para o titular do escritório), **Assinatura**, **Central de ajuda** (abre o assunto da tela em que você está) e **Sair da conta**. Para fechar o menu, clique fora dele.",
        ],
      },
      {
        tipo: "tela",
        imagem: "busca",
        legenda: "Digite “BioLab” na busca do topo. Olhe como o trecho digitado fica destacado e como os resultados se agrupam: o serviço da RT da empresa aparece no grupo Serviços, junto dos registros do diário e dos alertas que citam o nome.",
      },
      {
        tipo: "tabela",
        titulo: "A faixa de resumo e os painéis do Dashboard",
        colunas: ["Parte", "O que mostra", "Exemplo"],
        linhas: [
          ["**Clientes ativos** (faixa de resumo)", "Quantos clientes ativos você tem, sem contar as empresas em prospecção. Embaixo, quando há, quantas empresas estão em prospecção.", "“8” e “2 em prospecção”."],
          ["**Serviços ativos** (faixa de resumo)", "Quantos serviços estão ativos agora, a RT inclusa (a RT em vigor conta como serviço recorrente). Embaixo, quantos deles são não recorrentes.", "“9” e “3 não recorrentes”."],
          ["**Recorrente por mês** (faixa de resumo)", "Soma dos honorários mensais das RTs em vigor e do valor por mês dos outros serviços recorrentes ativos. Embaixo, quando há, quantos estão sem valor informado (edite o serviço, ou a RT, para preencher).", "“R$ 8.800,00” e “1 sem valor”."],
          ["**Não recorrentes ativos** (faixa de resumo)", "Soma do valor dos serviços não recorrentes ativos. Embaixo, quando há, quantos estão travados e quantos atrasados.", "“R$ 12.300,00” e “1 travado”."],
          ["**O que fazer agora** (painel)", "Uma lista só com o que pede ação, de todos os serviços: serviços travados, comunicação ao CRQ pendente, etapas e prazos da semana e contratos e vigências que terminam em até 30 dias. Travados e vencidos aparecem em vermelho e primeiro. Clique num item para abrir a ficha do serviço. O título mostra quantos itens há (“O que fazer agora · 5”). O painel mostra até oito; havendo mais, o botão **Ver todos** abre **Serviços** no filtro **O que fazer agora**, com todos os serviços da lista. Sem nada pendente, aparece “Nada pendente: nenhum serviço travado, prazo nesta semana ou comunicação ao CRQ.”", "“Licença sanitária 2027: Rota Sul”, com “Rota Sul · Protocolar na vigilância: Aguardando o alvará dos bombeiros” e “travado”; ou “Responsabilidade técnica: BioLab Análises”, com “Comunicar o início ao CRQ” e “até 24 h”."],
          ["**Serviços por tipo** (painel)", "Quantos serviços ativos há de cada tipo, em barras. A RT conta pelas RTs ativas e pendentes.", "“Responsabilidade técnica 3” e “Licença sanitária 2”."],
          ["**Honorários** (painel)", "Do mês atual (o mês aparece ao lado do título): **Recebido**, **A receber** até o fim do mês, **Em atraso** (valor e quantidade) e **No ano** (recebido no ano). O botão **Abrir** leva ao **Financeiro**.", "“Recebido: R$ 1.500,00”."],
          ["**Diário técnico** (painel)", "Últimos 30 dias: **Registros** (quantos), **Último** (data e empresa) e, quando há, a linha **Sem registro**, com os clientes de serviço ativo que ficaram sem nenhum registro no período. Clique nela para abrir o diário.", "“Sem registro: Transportadora Rota Sul”."],
        ],
      },
      {
        tipo: "tabela",
        titulo: "Detalhes que se repetem em todas as telas",
        colunas: ["O que você vê", "Como funciona"],
        linhas: [
          ["**Linha do título**", "Cada página tem só o título e, à direita, os botões da página (por exemplo, **Novo serviço** em **Serviços** e **Novo compromisso** e **Registrar ação** em **Diário e agenda**). A ajuda da tela fica no menu do seu nome, em **Central de ajuda**."],
          ["**Status** colorido", "Clientes, serviços e cobranças mostram o status numa etiqueta, sempre com a mesma cor para o mesmo significado: azul para ativo ou a receber, verde para concluído ou recebido, âmbar para travado ou vence hoje, vermelho para atrasado ou em atraso, cinza para encerrado, cancelado ou desativado. A proposta tem a borda tracejada."],
          ["Menu **⋮** (“Mais detalhes”)", "Os três pontos em pé, no fim de cada linha ou cartão, reúnem as ações daquela linha: abrir, editar, desativar, excluir. As que apagam ou cancelam aparecem em vermelho."],
          ["**Confirmação na tela**", "Antes de cancelar, excluir, encerrar ou desfazer algo, abre uma janela do próprio RTQuímico com a pergunta, o que vai acontecer e dois botões: **Voltar** (desiste) e o da ação (por exemplo, **Excluir cliente**). Quando a ação apaga ou cancela, o botão é vermelho."],
          ["Ícone de **copiar**", "Ao lado de cada telefone e e-mail há um ícone discreto de copiar. Clique nele e o número ou o endereço vai para a área de transferência, pronto para colar."],
        ],
      },
      {
        tipo: "dica",
        texto: "Comece o dia pelo **Dashboard**: o painel **O que fazer agora** mostra o que não pode esperar, e o sininho, os alertas que você ainda não leu.",
      },
    ],
    perguntas: [
      {
        pergunta: "Onde vejo de quantas empresas sou RT?",
        resposta: "Na janela **Nova RT**, no alto (“Regra do CRQ: você é RT de X de Y empresas ao mesmo tempo.”), e na ficha de qualquer serviço de RT, no painel **Responsabilidade técnica**, linha **Regra do CRQ** (“Você é RT de X de Y empresas que o CRQ permite”). O primeiro número é de quantas empresas você já é RT; o segundo é sempre o que o CRQ permite. Contam as RTs em vigor, com o início comunicado ou não; encerrar a RT de uma empresa libera uma vaga. O limite vale para todos os planos e conta só as RTs: os outros serviços não entram.",
      },
      {
        pergunta: "Para onde foram os cartões de RT do Dashboard (Empresas com RT, Vencem em 30 dias, Conformidade média)?",
        resposta: "O Dashboard trata a RT como um serviço entre os outros. A comunicação ao CRQ pendente e as vigências que terminam em até 30 dias entram no painel **O que fazer agora**; a regra do CRQ e a conformidade ficam na ficha do serviço da RT. Os alertas que você ainda não leu ficam no sininho.",
      },
      {
        pergunta: "Onde fica a Central de ajuda?",
        resposta: "No menu do seu nome, no canto superior direito: clique no nome e depois em **Central de ajuda**. Ela abre no assunto da tela em que você está.",
      },
      {
        pergunta: "Onde ficam o Radar regulatório e a Biblioteca de POPs?",
        resposta: "No grupo **Consulta**, no fim do menu lateral. Ele começa recolhido: clique em **Consulta** para ver os dois cartões. O número ao lado de **Consulta** é a quantidade de novidades do Radar que você ainda não leu.",
      },
      {
        pergunta: "Não vejo a opção Equipe no menu do meu nome. Por quê?",
        resposta: "A tela **Equipe** é só do titular do escritório, que convida as outras pessoas. Quem entrou como químico da equipe não a vê.",
      },
      {
        pergunta: "Onde saio da conta?",
        resposta: "Clique no seu nome, no canto superior direito, e depois em **Sair da conta**.",
      },
      {
        pergunta: "O número vermelho no Financeiro, o que é?",
        resposta: "É a quantidade de honorários em atraso. Clique em **Financeiro** para ver quais.",
      },
    ],
  },

  {
    id: "celular",
    grupo: "comece",
    titulo: "Usar no celular e instalar como app",
    resumo: "O RTQuímico funciona no navegador do celular e pode ser instalado na tela inicial, sem passar pela loja de aplicativos.",
    palavras: ["celular", "smartphone", "iphone", "android", "app", "aplicativo", "instalar", "tela inicial", "pwa", "mobile", "safari", "chrome", "adicionar à tela de início"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Você usa o mesmo login e os mesmos dados no computador e no celular: basta abrir o endereço do RTQuímico no navegador do aparelho. Para abrir com um toque, como um aplicativo, instale o RTQuímico na tela inicial. Não é preciso baixar nada de uma loja.",
      },
      {
        tipo: "tela",
        imagem: "celular",
        legenda: "O Dashboard no celular. Olhe o ícone de três linhas no canto superior esquerdo (abre o menu), a lupa da busca, o sininho e o seu nome.",
      },
      {
        tipo: "texto",
        texto:
          "Depois do login, no celular, aparece no alto do painel o aviso **Instale o RTQuímico no celular**. Ele só aparece no celular ou tablet, só depois do login e deixa de aparecer quando o app já está instalado.",
      },
      {
        tipo: "passos",
        titulo: "Instalar no Android (Chrome, Edge ou Samsung Internet)",
        passos: [
          "Abra o RTQuímico no navegador e faça o login.",
          "No aviso **Instale o RTQuímico no celular**, toque em **Instalar** e confirme.",
          "Se o aviso não tiver o botão **Instalar**, toque no menu **⋮** do navegador e escolha **Instalar app** ou **Adicionar à tela inicial**.",
          "Pronto: o ícone do RTQuímico aparece na tela inicial e abre em tela cheia.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Instalar no iPhone ou iPad (Safari)",
        passos: [
          "Abra o RTQuímico no **Safari** e faça o login.",
          "Toque em **Compartilhar** (o quadrado com uma seta para cima) na barra de baixo.",
          "Role a lista e toque em **Adicionar à Tela de Início**.",
          "Confirme em **Adicionar**. O ícone aparece na tela inicial.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que muda na tela do celular",
        colunas: ["No computador", "No celular"],
        linhas: [
          ["Menu lateral sempre aberto.", "Escondido: toque no ícone de três linhas, no canto superior esquerdo, para abrir e no **X** para fechar. O grupo **Consulta** fica no fim do menu."],
          ["Campo de busca aberto no topo.", "Só a lupa: toque nela para abrir o campo."],
          ["Botões da página à direita do título (por exemplo, **Novo serviço** e **Perguntar à IA**, em **Serviços**).", "Continuam na linha do título. **Perguntar à IA** aparece só com o ícone de brilho e, no **Financeiro**, o botão diz só **Novo**. Em **Diário e agenda**, os botões viram **Novo** e **Registrar**, e na visão **Diário técnico** há também um botão **Registrar ação** largo, abaixo da busca."],
          ["No **Funil** (em **Clientes**) e no **Quadro** (em **Serviços**), você arrasta o cartão de uma coluna para outra.", "Não dá para arrastar. As colunas rolam para o lado e, no alto, um índice com o nome e o número de cartões de cada coluna leva direto a ela. Para mudar um cartão de coluna, toque no menu ⋮ do cartão e escolha **Mover para** a coluna."],
          ["**Diário e agenda** abre o calendário na visão **Semana**, e você arrasta um compromisso ou um prazo para outro dia.", "Abre na visão **Dia**, com as setas para ir ao dia anterior e ao seguinte. Não dá para arrastar: toque no item e use **Editar** (compromisso) ou **Abrir o serviço** (prazo)."],
        ],
      },
      {
        tipo: "dica",
        texto: "Tocou em **Agora não** no aviso? Ele volta a aparecer em 30 dias. Se quiser instalar antes, use o menu do navegador (**⋮** no Android, **Compartilhar** no iPhone) como nos passos acima.",
      },
      {
        tipo: "atencao",
        texto: "O RTQuímico precisa de internet para mostrar e salvar os seus dados, mesmo instalado na tela inicial.",
      },
    ],
    perguntas: [
      {
        pergunta: "O aviso de instalar não aparece no meu computador. É defeito?",
        resposta: "Não. O aviso só aparece no celular e no tablet. No computador, use o RTQuímico direto no navegador.",
      },
      {
        pergunta: "Preciso de conta diferente no celular?",
        resposta: "Não. É o mesmo login e os mesmos dados do computador.",
      },
      {
        pergunta: "Como comunico uma RT ao CRQ pelo celular?",
        resposta: "Abra o menu (três linhas), toque em **Serviços**, toque na linha da RT para abrir a ficha e, no painel **Comunicação ao CRQ**, toque em **Comunicar início** (ou **Comunicar encerramento**). Na janela, toque em **Copiar texto** e cole no canal do seu CRQ.",
      },
      {
        pergunta: "Instalei e não gostei. Como removo?",
        resposta: "Como qualquer app: pressione o ícone na tela inicial e escolha remover. Os seus dados continuam na conta.",
      },
    ],
  },

  {
    id: "perguntas-frequentes",
    grupo: "comece",
    titulo: "Perguntas frequentes",
    resumo: "Respostas curtas para as dúvidas mais comuns de quem está começando: dados, equipe, celular, mais de um CRQ, o máximo de empresas com RT e assinatura.",
    palavras: ["dúvidas", "duvidas", "faq", "segurança", "seguranca", "privacidade", "lgpd", "quem vê", "equipe", "assinatura vencida", "limite", "ajuda", "perguntas", "apagar conta", "baixar meus dados"],
    blocos: [
      {
        tipo: "texto",
        texto: "Aqui estão as perguntas que um químico costuma fazer no primeiro uso. Cada resposta indica a tela onde você confere. Para o passo a passo de cada assunto, procure o tópico correspondente na Central de Ajuda.",
      },
    ],
    perguntas: [
      {
        pergunta: "Os meus dados estão seguros?",
        resposta: "Os dados de cada escritório ficam separados dos de outros escritórios, e os arquivos que você anexa (fotos, PDFs, comprovantes) ficam em uma área privada do seu escritório. Você também pode baixar uma cópia de tudo e pedir a exclusão da conta: clique no seu nome, em **Perfil e configurações**, e procure **Privacidade e dados**. A Política de Privacidade completa fica acessível no mesmo lugar.",
      },
      {
        pergunta: "Quem vê os meus dados?",
        resposta: "Você e as pessoas que o titular do escritório convidar em **Equipe**: quem é convidado entra como químico da equipe e vê e registra as RTs do escritório. Outros clientes do RTQuímico não veem os seus dados. A gestão do RTQuímico administra as contas (clientes, assinaturas e logins) e o suporte.",
      },
      {
        pergunta: "Funciona no celular?",
        resposta: "Sim, no navegador do celular, e dá para instalar na tela inicial como aplicativo. Veja o tópico “Usar no celular e instalar como app”.",
      },
      {
        pergunta: "Posso usar com mais de um CRQ ou regional?",
        resposta: "Sim. A regional é escolhida em cada RT (campo **Regional**, de CRQ-I a CRQ-XXI), então você pode ter uma RT no CRQ-IV e outra no CRQ-II. Atenção: o perfil guarda um único **Número CRQ**, e é ele que entra no texto da comunicação. Se o seu número for diferente em outra regional, corrija direto no campo **Texto (revise e ajuste se precisar)** da janela de comunicação antes de copiar.",
      },
      {
        pergunta: "Quantas RTs posso ter?",
        resposta: "O número de empresas que o CRQ permite ao mesmo tempo, por químico: é a regra do CRQ, e vale para todos os planos. A sua conta aparece no alto da janela **Nova RT** e, na ficha de qualquer serviço de RT, no painel **Responsabilidade técnica**, linha **Regra do CRQ**: quantas você já usa e o limite. Contam as empresas com RT em vigor, com o início já comunicado ou ainda por comunicar; as encerradas não contam, e duas RTs da mesma empresa contam uma vez. Se tentar passar disso, a plataforma avisa: “O CRQ permite ser responsável técnico de até N empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.”, com o limite no lugar do N. Clientes sem RT e os outros serviços não têm limite.",
      },
      {
        pergunta: "O que acontece se a assinatura vencer?",
        resposta: "Há uma tolerância de 5 dias depois do vencimento, em que você segue usando e vê um aviso para atualizar o pagamento. Passado esse prazo (ou se o teste grátis terminar, ou a assinatura for cancelada), só as telas **Assinatura** e **Perfil e configurações** continuam abertas. Os seus dados ficam guardados e o acesso volta inteiro assim que o pagamento é confirmado. Quem assina é o titular do escritório; o pagamento é feito na Kiwify (cartão, Pix ou boleto) e a confirmação chega sozinha em alguns minutos: depois, clique em **Já paguei, atualizar**.",
      },
      {
        pergunta: "Sou da equipe e o acesso foi bloqueado. O que faço?",
        resposta: "Fale com o titular do escritório: só ele vê o botão de assinar. Quem é da equipe vê apenas o status em **Assinatura**.",
      },
      {
        pergunta: "A plataforma envia a comunicação ao CRQ por mim?",
        resposta: "Não. O RTQuímico monta o texto pronto, que você copia ou imprime e envia pelo canal do seu CRQ (serviços online ou protocolo). Depois você registra o protocolo e marca como comunicada, e o registro vai para o diário técnico.",
      },
      {
        pergunta: "Posso apagar uma RT?",
        resposta: "A RT não tem botão de apagar. Quando o vínculo terminar, use **Encerrar RT** no menu ⋮ da ficha do serviço (ou da linha, em **Serviços**): ela sai das RTs em vigor, libera a vaga e continua na lista com o status **Encerrado**. Se encerrou por engano e o CRQ ainda não foi avisado, use **Desfazer encerramento**.",
      },
      {
        pergunta: "Posso corrigir ou apagar um registro do diário técnico?",
        resposta: "Não. Depois de salvo, o registro não pode ser alterado nem apagado: ele é a prova da sua atuação técnica. Por isso, confira o texto antes de clicar em **Salvar no diário**.",
      },
    ],
  },

  // ─────────────────────────── RESPONSABILIDADES TÉCNICAS ───────────────────────────
  {
    id: "cadastrar-rt",
    grupo: "rts",
    titulo: "Cadastrar uma RT",
    resumo: "Como cadastrar uma responsabilidade técnica nova: cada campo, a consulta automática de CNPJ, a comunicação do início ao CRQ e o máximo de empresas que o CRQ permite.",
    pagina: "rts",
    palavras: ["nova rt", "cadastrar rt", "adicionar rt", "criar rt", "novo serviço", "empresa nova", "responsabilidade técnica", "anotação de responsabilidade", "art", "trt", "crt", "cnpj", "empresa", "regional", "vigência", "vigencia", "limite do crq", "pendente", "ativa", "cnpj alfanumérico"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "A RT é o vínculo entre você e uma empresa: guarda o documento (TRT, ART ou CRT), a regional do CRQ, o CNPJ e o período de vigência. Na plataforma, ela é um dos **serviços** do cliente, sempre recorrente (o honorário é por mês), com as regras extras do CRQ. A comunicação ao CRQ e a conformidade ficam na ficha do serviço da RT; o diário e o financeiro ligam os registros e os honorários a ela.",
      },
      {
        tipo: "passos",
        titulo: "Passo a passo",
        passos: [
          "No menu lateral, clique em **Serviços** e, à direita do título da página, em **Novo serviço**. (Também dá para começar pela ficha do cliente, no botão **Novo serviço** do cabeçalho da ficha: aí o cliente já vem escolhido.)",
          "No formulário **Novo serviço**, deixe marcado **Contratado** (o cliente já fechou). Em **Serviço**, escolha **Responsabilidade técnica (RT)**, a primeira opção da lista.",
          "Em **Cliente**, escolha o cliente da empresa. Se a empresa ainda não é cliente, deixe **Empresa nova (cadastrar pelo CNPJ)**: o formulário da RT cadastra a empresa pelo CNPJ.",
          "Clique em **Continuar no formulário da RT**. Abre a janela **Nova RT**. No alto dela aparece a conta da regra do CRQ: “Regra do CRQ: você é RT de X de Y empresas ao mesmo tempo.”, em que X é de quantas empresas você já é RT e Y, o máximo que o CRQ permite.",
          "No campo **CNPJ**, digite o número da empresa (se você escolheu um cliente com CNPJ, ele já vem preenchido). Quando completar os 14 caracteres, a plataforma consulta a Receita e preenche o **Nome da empresa**.",
          "Escolha o **Tipo de documento**, digite o **Número do documento** (se tiver), confira a **Regional** e as datas de **Data de início** e **Data de vigência**.",
          "Se quiser, escreva **Observações**.",
          "Se o CRQ já foi avisado do início desta RT, marque **O início desta RT já foi comunicado ao CRQ**. Se não, deixe desmarcado.",
          "Clique em **Cadastrar RT**. A janela fecha, aparece o aviso no rodapé da tela e a RT entra na lista de **Serviços** com o status **Ativo** e a etiqueta **CRQ: comunicar início** (ou **CRQ: comunicado**, se você marcou a caixa).",
        ],
      },
      {
        tipo: "tela",
        imagem: "nova-rt",
        legenda: "A janela Nova RT. Olhe o campo CNPJ no alto (o nome da empresa e o status na Receita aparecem logo abaixo dele), a caixa de marcar sobre o CRQ e o lembrete das 24 horas no rodapé do formulário.",
      },
      {
        tipo: "tabela",
        titulo: "Campos da janela Nova RT",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["**CNPJ**", "O CNPJ da empresa em que você assume a RT. A máscara (pontos, barra e traço) é colocada sozinha. Obrigatório.", "11.222.333/0001-81"],
          ["**Nome da empresa**", "Vem preenchido pela consulta do CNPJ (nome fantasia ou, se não houver, a razão social). Pode trocar. Se a consulta não responder, digite à mão. Obrigatório.", "BioLab Análises"],
          ["**Tipo de documento**", "TRT, ART ou CRT: o documento que formaliza a sua responsabilidade. Começa em TRT.", "TRT"],
          ["**Número do documento (opcional)**", "O número que consta no documento. Se deixar em branco, a RT aparece como “Sem número”.", "TRT-2026-0182"],
          ["**Regional**", "O CRQ em que a RT está registrada. A lista vai de CRQ-I a CRQ-XXI; para CRQ-II (Minas Gerais), CRQ-III (Rio de Janeiro) e CRQ-IV (São Paulo) o estado aparece ao lado. Começa em CRQ-IV.", "CRQ-IV • São Paulo"],
          ["**Data de início**", "O dia em que a sua responsabilidade começa. Começa com a data de hoje. Obrigatório.", "08/12/2026"],
          ["**Data de vigência**", "O dia em que o documento vence. Começa com a data de hoje mais um ano. Não pode ser anterior ao início. Obrigatório.", "08/12/2027"],
          ["**Honorário mensal (opcional)**", "Quanto o cliente paga por mês por esta RT, em reais. Entra no cartão **Recorrente por mês** do Dashboard.", "1.900,00"],
          ["**Observações**", "Qualquer informação complementar do vínculo. Opcional.", "Contrato anual; visitas mensais às quartas."],
          ["**O início desta RT já foi comunicado ao CRQ**", "Caixa de marcar. Use para RT que já estava em andamento: ela entra como Ativa e sem o alerta de 24 horas.", "Marcada, para uma RT assumida em 2025."],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Cadastrando a BioLab Análises",
        texto:
          "Em **Serviços › Novo serviço**, você escolhe **Responsabilidade técnica (RT)**, deixa **Empresa nova (cadastrar pelo CNPJ)** e clica em **Continuar no formulário da RT**. Na janela **Nova RT**, digita o CNPJ 11.222.333/0001-81. Alguns segundos depois, abaixo do campo, aparece a razão social, o status “Ativa” na Receita, o CNAE e o município; o **Nome da empresa** fica “BioLab Análises”. Você escolhe **TRT**, digita **TRT-2026-0182**, mantém **CRQ-IV**, início em 08/12/2026 e vigência em 08/12/2027, deixa a caixa do CRQ desmarcada e clica em **Cadastrar RT**. Aparece: “RT cadastrada. Alerta de comunicação ao CRQ criado.” Na lista de **Serviços**, a RT aparece com o status **Ativo** e a etiqueta **CRQ: comunicar início**.",
      },
      {
        tipo: "tabela",
        titulo: "CNPJ: o que a plataforma faz e o que cada mensagem significa",
        colunas: ["O que aparece abaixo do campo", "O que significa", "O que fazer"],
        linhas: [
          ["Buscando a empresa na Receita...", "A consulta está em andamento.", "Aguarde alguns segundos."],
          ["Nome em negrito, “Ativa”, CNAE e município", "Empresa encontrada. O nome é preenchido sozinho se o campo estiver vazio.", "Confira os dados e siga."],
          ["“Status na Receita” (por exemplo, baixada) e “Empresa sem status ativo na Receita: confirme antes de assumir a RT.”", "A empresa existe, mas a Receita não a mostra como ativa.", "Confirme com a empresa antes de assumir a responsabilidade. O cadastro não é impedido."],
          ["Esse CNPJ não é válido. Confira os números.", "Os dígitos verificadores não batem: provável erro de digitação. O cadastro fica barrado.", "Corrija o número."],
          ["Não achei esse CNPJ na Receita. Confira os números.", "O número é válido, mas não foi encontrado na consulta.", "Confira o número. Se estiver certo, digite o nome da empresa à mão."],
          ["A consulta de CNPJ não respondeu agora. Preencha o nome da empresa à mão.", "Os serviços de consulta estavam fora do ar ou sem internet.", "Digite o nome da empresa. O cadastro funciona normalmente."],
          ["CNPJ incompleto: são 14 caracteres.", "Faltam caracteres. O navegador barra o envio.", "Complete o número."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**CNPJ alfanumérico.** Desde julho de 2026 a Receita emite CNPJ com letras nas 12 primeiras posições; as duas últimas continuam sendo números. O campo aceita os dois formatos, passa as letras para maiúsculas sozinho e confere os dígitos verificadores. Exemplo do formato novo: **12.ABC.345/01DE-35**. Os CNPJs antigos, só com números, continuam valendo.",
      },
      {
        tipo: "texto",
        texto:
          "**Comunicação do início: pendente ou feita.** Enquanto o CRQ não foi avisado, a RT mostra a etiqueta **CRQ: comunicar início** e um alerta de 24 horas é criado. Quando você registra a comunicação, a etiqueta passa a **CRQ: comunicado**. Se desfizer a comunicação, volta a **CRQ: comunicar início**. A caixa **O início desta RT já foi comunicado ao CRQ** faz a RT nascer já comunicada, sem o alerta, e é a escolha certa para o que já estava em andamento. Na coluna **Status**, a RT em vigor aparece como **Ativo** e, depois de encerrada, como **Encerrado**.",
      },
      {
        tipo: "atencao",
        texto: "Pela regra do CRQ, cada químico pode ser RT de um número limitado de empresas ao mesmo tempo, contando as RTs em vigor, com o início comunicado ou não. A plataforma confere ao salvar: passou do número que o CRQ permite, o cadastro é recusado com a mensagem “O CRQ permite ser responsável técnico de até N empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.”, com o limite no lugar do N. RTs encerradas não contam, e uma segunda RT da mesma empresa não ocupa outra vaga. A sua conta aparece no alto da janela **Nova RT** e, na ficha de qualquer serviço de RT, na linha **Regra do CRQ**.",
      },
      {
        tipo: "texto",
        texto:
          "**Onde a RT aparece depois.** Na página **Serviços**, a RT é uma linha da lista, como os outros serviços: mostra o documento e o número, a etiqueta do CRQ (“CRQ: comunicar início”, “CRQ: comunicar encerramento” ou “CRQ: comunicado”), a vigência e o **Status** (**Ativo** ou, depois de encerrada, **Encerrado**). Para ver só as RTs, escolha **Responsabilidade técnica** em **Todos os tipos**. As RTs encerradas aparecem no filtro **Concluídos** (e em **Todos**). Na visão **Quadro**, a RT aparece quando o chip **Incluir recorrentes** está ligado. Clique na linha para abrir a ficha do serviço, onde ficam os dados da RT, a comunicação ao CRQ e a conformidade (veja “Comunicar início e encerramento ao CRQ” e “Conformidade: revisar cada empresa”).",
      },
      {
        tipo: "dica",
        texto: "O CNPJ é o campo mais rápido: digite só ele primeiro e deixe a plataforma preencher o nome da empresa.",
      },
    ],
    perguntas: [
      {
        pergunta: "Digitei o CNPJ e nada aconteceu. O que houve?",
        resposta: "A consulta só começa quando o CNPJ está completo (14 caracteres). Se aparecer “A consulta de CNPJ não respondeu agora”, digite o nome da empresa à mão: o cadastro funciona do mesmo jeito.",
      },
      {
        pergunta: "A RT aparece com a etiqueta “CRQ: comunicar início”. Está errado?",
        resposta: "Não. A etiqueta quer dizer que o início ainda não foi comunicado ao CRQ. Abra a ficha do serviço da RT e clique em **Comunicar início**: depois de registrar, ela passa a **CRQ: comunicado**. Comunicada ou não, a RT em vigor conta para o número de empresas que o CRQ permite.",
      },
      {
        pergunta: "Não tenho o número do documento ainda. Posso cadastrar?",
        resposta: "Pode: o campo **Número do documento (opcional)** pode ficar em branco. A RT aparece como “Sem número”. Depois, use **Editar RT** para completar.",
      },
      {
        pergunta: "O que é o campo Regional?",
        resposta: "É o Conselho Regional de Química em que a RT está registrada. Escolha na lista, de CRQ-I a CRQ-XXI. Cada RT pode ter a sua.",
      },
      {
        pergunta: "A data de vigência não deixa salvar. Por quê?",
        resposta: "A vigência não pode ser anterior à data de início. Corrija uma das duas datas.",
      },
    ],
  },

  {
    id: "comunicar-crq",
    grupo: "rts",
    titulo: "Comunicar início e encerramento ao CRQ",
    resumo: "Como comunicar ao conselho, pela ficha do serviço da RT, quando você assume ou deixa uma responsabilidade técnica, registrar o protocolo e desfazer se precisar.",
    pagina: "rts",
    palavras: ["comunicar crq", "comunicação ao crq", "comunicacao", "ficha do serviço", "protocolo", "24 horas", "24h", "início da rt", "baixa", "comunicar encerramento", "comunicar início", "desfazer comunicação", "marcar como comunicada", "carta", "texto do crq", "prazo"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Sempre que você assume ou deixa uma RT, o CRQ precisa ser avisado. O RTQuímico acompanha esse prazo de **24 horas** e mostra, na ficha do serviço da RT, no painel **Comunicação ao CRQ**, em que ponto ela está. O texto da comunicação vem pronto: ele é montado a partir de um modelo com os dados da RT e do seu perfil, sem nada inventado. A plataforma não envia o documento: você envia pelo canal do seu CRQ e registra aqui que foi feito.",
      },
      {
        tipo: "passos",
        titulo: "Abrir o painel Comunicação ao CRQ",
        passos: [
          "No menu lateral, clique em **Serviços**. A linha da RT mostra a etiqueta do CRQ (“CRQ: comunicar início”, “CRQ: comunicar encerramento” ou “CRQ: comunicado”). Para ver só as RTs, escolha **Responsabilidade técnica** em **Todos os tipos**.",
          "Clique na linha da RT para abrir a ficha do serviço. Abaixo do cabeçalho ficam dois painéis: **Responsabilidade técnica** e **Comunicação ao CRQ**.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "As duas linhas do painel",
        colunas: ["Linha e momento", "O que mostra", "O que fazer"],
        linhas: [
          ["**Início**, pendente", "RT nova: “Pendente: comunique em até 24 h após o cadastro” ou, passando de um dia, “Pendente: atrasada há 2 dias”.", "Clique em **Comunicar início**."],
          ["**Início**, comunicado", "“Comunicado em 08/12/2026 · protocolo 2026/004512”. O botão some.", "Nada: está em dia."],
          ["**Encerramento**, a RT ainda vale", "“Quando a RT terminar, use Encerrar RT no menu ⋮”.", "Nada por enquanto."],
          ["**Encerramento**, pendente", "A RT foi encerrada: “Pendente: a RT foi encerrada, comunique a baixa”.", "Clique em **Comunicar encerramento**."],
          ["**Encerramento**, comunicado", "“Comunicado em 08/12/2026 · protocolo 2026/004512”. Ciclo completo.", "Nada."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "Cada linha tem um ícone de envio enquanto falta comunicar e um visto quando já foi feito, e o botão só aparece quando falta comunicar: **Comunicar início** na linha **Início** e **Comunicar encerramento** na linha **Encerramento** (esta só depois de encerrar a RT). O painel **Comunicação ao CRQ** fica ao lado do painel **Responsabilidade técnica**, que mostra o documento, a regional, a vigência, o honorário e a regra do CRQ.",
      },
      {
        tipo: "passos",
        titulo: "Registrar a comunicação do início",
        passos: [
          "Na ficha do serviço da RT, no painel **Comunicação ao CRQ**, na linha **Início**, clique em **Comunicar início**. (Outro caminho: na lista de **Serviços** ou no cabeçalho da ficha, abra o menu ⋮ e clique em **Comunicação ao CRQ**.)",
          "Abre a janela **Comunicação ao CRQ**. Em **O que comunicar**, confirme **Início da responsabilidade técnica**.",
          "Leia o texto no campo **Texto (revise e ajuste se precisar)** e corrija o que for preciso.",
          "Clique em **Copiar texto** (ou **Imprimir**) e envie pelo canal do seu CRQ, nos serviços online ou por protocolo.",
          "Com o número que o CRQ devolver, digite em **Número do protocolo (opcional)**.",
          "Clique em **Marcar como comunicada**.",
        ],
      },
      {
        tipo: "tela",
        imagem: "comunicar-crq",
        legenda: "A janela Comunicação ao CRQ. Olhe o texto pronto no meio, os botões Copiar texto e Imprimir logo abaixo dele e, no fim, o campo do protocolo e o botão Marcar como comunicada.",
      },
      {
        tipo: "tabela",
        titulo: "Campos da janela Comunicação ao CRQ",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["**O que comunicar**", "Início da responsabilidade técnica ou Encerramento da responsabilidade técnica. Já vem escolhido conforme o botão em que você clicou (pelo menu ⋮, conforme a RT: a encerrada abre o encerramento). Trocar apaga as suas edições no texto.", "Início da responsabilidade técnica"],
          ["**Data do encerramento**", "Só aparece quando o assunto é encerramento. Começa em hoje. A data entra no texto da comunicação.", "08/12/2026"],
          ["**Texto (revise e ajuste se precisar)**", "O texto pronto: destinatário (o CRQ da regional da RT), assunto, o seu nome e o número do CRQ, a empresa, o CNPJ, o documento e as datas. Você pode editar à vontade.", "“Ao Conselho Regional de Química (CRQ-IV)... comunico a este Conselho o início da minha responsabilidade técnica pela empresa BioLab Análises...”"],
          ["**Número do protocolo (opcional)**", "O número que o CRQ devolveu ao receber a comunicação. Pode ficar em branco e ser corrigido depois desfazendo e refazendo a comunicação.", "2026/004512"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Comunicando a RT da BioLab Análises",
        texto:
          "A RT TRT-2026-0182, no CRQ-IV, foi cadastrada hoje. Na ficha do serviço, o painel **Comunicação ao CRQ** mostra, na linha **Início**, “Pendente: comunique em até 24 h após o cadastro”. Você clica em **Comunicar início**, confere o texto (que já traz o seu nome e o número do CRQ do perfil), clica em **Copiar texto** e envia pelo serviço online do CRQ-IV. O conselho devolve o protocolo 2026/004512. Você digita esse número e clica em **Marcar como comunicada**. Aparece um aviso de que a comunicação foi registrada. A linha **Início** passa a mostrar “Comunicado em 08/12/2026 · protocolo 2026/004512” e o botão some, a etiqueta da RT na lista de **Serviços** passa a **CRQ: comunicado**, o alerta de 24 horas é fechado e o registro, com o protocolo, aparece no **Diário técnico**.",
      },
      {
        tipo: "atencao",
        texto: "**Marcar como comunicada** só registra no RTQuímico que você comunicou: não envia nada ao CRQ. Envie o texto pelo canal do conselho antes de marcar. O texto que você edita na janela não fica guardado na plataforma: copie ou imprima antes de fechar.",
      },
      {
        tipo: "texto",
        texto:
          "Se o seu número do CRQ não estiver no perfil, o texto sai com “[informar]” no lugar. Preencha em **Perfil e configurações** (menu do seu nome) ou corrija no próprio texto.",
      },
      {
        tipo: "passos",
        titulo: "Desfazer a comunicação",
        passos: [
          "Para desfazer o início: na ficha do serviço da RT (ou na linha da lista de **Serviços**), abra o menu ⋮ e clique em **Desfazer comunicação do início**. Ele aparece quando o início foi comunicado e a RT não está encerrada.",
          "Para desfazer o encerramento: o menu ⋮ da RT encerrada mostra **Desfazer comunicação do encerramento** quando a baixa foi comunicada.",
          "Abre a confirmação **Desfazer a comunicação do início?** (ou do encerramento), avisando que a RT da empresa volta para **Comunicar início**. Clique em **Desfazer comunicação** (ou em **Voltar**, para desistir). Depois o botão **Comunicar início** (ou **Comunicar encerramento**) volta a aparecer no painel.",
        ],
      },
      {
        tipo: "atencao",
        texto: "Desfazer a comunicação do início devolve a RT para **CRQ: comunicar início** e reabre o alerta. O registro que a comunicação deixou no diário técnico continua lá, porque o diário não pode ser apagado, e ganha logo abaixo uma correção automática dizendo que a comunicação foi desfeita, com a data e o protocolo que ela tinha. Assim o diário não fica dizendo que a comunicação foi enviada.",
      },
      {
        tipo: "tela",
        imagem: "rts-menu",
        legenda: "O menu ⋮ de uma RT na lista de Serviços (o da ficha do serviço é parecido, mas começa por Mudar o nome do serviço e Abrir cliente e não repete Editar RT, que é um botão do cabeçalho). Olhe os itens: Editar RT, Comunicação ao CRQ, os de desfazer (que mudam conforme a RT esteja em vigor ou encerrada) e Encerrar RT em vermelho.",
      },
      {
        tipo: "dica",
        texto: "No **Dashboard**, o painel **O que fazer agora** lista a comunicação ao CRQ pendente; clicar no item abre a ficha da RT. O número vermelho no sininho também indica o alerta enquanto a comunicação não for registrada.",
      },
    ],
    perguntas: [
      {
        pergunta: "Cadastrei a RT ontem e a ficha diz “atrasada”. E agora?",
        resposta: "Comunique ao CRQ o quanto antes: abra a ficha do serviço da RT, clique em **Comunicar início**, envie o texto e registre o protocolo. Assim que marcar como comunicada, o aviso de atraso some.",
      },
      {
        pergunta: "Esqueci de anotar o protocolo. Dá para corrigir?",
        resposta: "Sim: desfaça a comunicação (menu ⋮ da RT, **Desfazer comunicação do início**) e registre de novo com o protocolo certo. O registro anterior continua no diário técnico, com uma correção logo abaixo dizendo que ele foi desfeito.",
      },
      {
        pergunta: "Posso mudar o texto antes de enviar?",
        resposta: "Pode, no campo **Texto (revise e ajuste se precisar)**. O que você edita vale para copiar e imprimir; a plataforma não guarda o texto editado.",
      },
      {
        pergunta: "Marquei como comunicada sem querer. E agora?",
        resposta: "Desfaça: menu ⋮ da RT, **Desfazer comunicação do início**, e, na confirmação, clique em **Desfazer comunicação**.",
      },
      {
        pergunta: "Preciso comunicar uma RT que já estava em andamento?",
        resposta: "Se o CRQ já foi avisado, não: marque **O início desta RT já foi comunicado ao CRQ** ao cadastrar e ela já entra como comunicada, sem o aviso de comunicação pendente.",
      },
    ],
  },

  {
    id: "editar-rt",
    grupo: "rts",
    titulo: "Corrigir os dados de uma RT",
    resumo: "Como corrigir empresa, CNPJ, regional, datas e observações de uma RT, e o que muda quando o início já foi comunicado ao CRQ.",
    pagina: "rts",
    palavras: ["editar rt", "corrigir rt", "alterar rt", "mudar cnpj", "trocar empresa", "mudar regional", "mudar data", "corrigir data de início", "alterar vigência", "atualizar rt", "renovar vigência", "editar", "corrigir dados"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Errou o CNPJ, a data ou o número do documento? Dá para corrigir sem cadastrar de novo. As regras dependem de em que ponto a RT está: o que você pode mudar, e se a mudança vai para o diário, depende de o CRQ já ter sido avisado ou não.",
      },
      {
        tipo: "passos",
        titulo: "Passo a passo",
        passos: [
          "No menu lateral, clique em **Serviços** e clique na linha da RT para abrir a ficha do serviço.",
          "No cabeçalho da ficha, clique em **Editar RT**. (Também dá para usar o menu **⋮** (“Mais detalhes”, ícone de três pontos em pé, no fim da linha) da RT na lista de **Serviços** e escolher **Editar RT**.)",
          "Abre a janela **Editar RT**; a frase abaixo do título diz em que regra você está.",
          "Mude o que precisar. Os campos que não podem mudar nesse caso ficam desabilitados (cinza).",
          "Clique em **Salvar alterações**. Se você não mudou nada, a janela só fecha.",
        ],
      },
      {
        tipo: "tela",
        imagem: "rts-menu",
        legenda: "O menu ⋮ de uma RT na lista de Serviços. Olhe o item Editar RT: é por ele (ou pelo botão Editar RT da ficha do serviço) que você abre a janela de correção.",
      },
      {
        tipo: "tabela",
        titulo: "O que você pode mudar em cada caso",
        colunas: ["Em que ponto a RT está", "Frase na janela", "O que pode mudar", "O que acontece ao salvar"],
        linhas: [
          [
            "**Início não comunicado** (etiqueta “CRQ: comunicar início”)",
            "“O início ainda não foi comunicado ao CRQ: corrija o que precisar.”",
            "Tudo: CNPJ, nome da empresa, tipo e número do documento, regional, datas e observações.",
            "Só salva. É tratado como correção de digitação e não deixa registro no diário.",
          ],
          [
            "**Início comunicado** (etiqueta “CRQ: comunicado”)",
            "“O início já foi comunicado ao CRQ: as mudanças ficam registradas no diário técnico.”",
            "Tudo. Observações mudam livremente. Os demais campos mudam, mas deixam registro.",
            "Cada mudança (exceto observações) vira um registro automático no **Diário técnico**, com o valor antes e o depois. Aparece: “RT atualizada. As mudanças foram registradas no diário técnico.”",
          ],
          [
            "**Encerrada** (status **Encerrado**)",
            "“RT encerrada: só as observações podem mudar.”",
            "Só **Observações**.",
            "Só salva. Aparece: “RT atualizada.”",
          ],
        ],
      },
      {
        tipo: "atencao",
        texto: "Depois que o CRQ foi avisado, mudar **Nome da empresa**, **CNPJ** ou **Regional** pede uma confirmação reforçada: aparece a caixa **O CRQ foi comunicado com os dados antigos**, com o texto “Você está mudando [os campos]. Confirmo que vou acertar isso também no CRQ, se for o caso.” Você precisa marcá-la para salvar. Isso lembra que o conselho recebeu os dados antigos e que a correção também precisa chegar a ele: a plataforma não altera nada no CRQ.",
      },
      {
        tipo: "texto",
        texto:
          "Se você mudar a **Data de início** depois da comunicação, aparece o aviso **A data de início mudou**: “O CRQ registrou a data antiga. Se a data comunicada estava errada, corrija também no CRQ.” Ao trocar o **CNPJ**, a plataforma busca de novo os dados da nova empresa na Receita, como no cadastro.",
      },
      {
        tipo: "exemplo",
        titulo: "Corrigindo uma data depois de comunicar",
        texto:
          "A RT TRT-2026-0182 da BioLab Análises está em vigor, com início comunicado ao CRQ-IV (protocolo 2026/004512). Você percebe que digitou a vigência errada: 08/12/2027 devia ser 08/06/2027. Abre **⋮ > Editar RT**, muda a **Data de vigência** e clica em **Salvar alterações**. No **Diário técnico** surge um registro automático dizendo que os dados da RT foram corrigidos depois da comunicação ao CRQ-IV, com “Data de vigência: 08/12/2027 → 08/06/2027”. Nenhuma confirmação reforçada foi pedida, porque vigência não é um dos campos sensíveis. Já para trocar o CNPJ, a caixa **O CRQ foi comunicado com os dados antigos** seria obrigatória.",
      },
      {
        tipo: "dica",
        texto: "Antes de comunicar ao CRQ, confira os dados com calma: enquanto o início não foi comunicado, você corrige tudo sem deixar rastro no diário.",
      },
      {
        tipo: "texto",
        texto:
          "Editar não muda o status da RT nem quem é o responsável, então também não mexe na conta das empresas que o CRQ permite. O valor e as datas do serviço da RT (o que aparece em **Serviços** e na ficha do cliente) vêm da própria RT: é em **Editar RT** que você os muda. Só o nome do serviço muda à parte: no menu ⋮ da ficha, **Mudar o nome do serviço**. A comunicação ao CRQ tem o seu painel (veja “Comunicar início e encerramento ao CRQ”) e, para encerrar, use **Encerrar RT** (veja “Encerrar uma RT”).",
      },
    ],
    perguntas: [
      {
        pergunta: "Não consigo mudar o CNPJ de uma RT encerrada. É defeito?",
        resposta: "Não. RT encerrada só aceita mudança em **Observações**. Para assumir a empresa de novo, cadastre uma nova RT.",
      },
      {
        pergunta: "Por que a janela pede para marcar “O CRQ foi comunicado com os dados antigos”?",
        resposta: "Porque o CRQ já recebeu a empresa, o CNPJ e a regional antigos. Ao marcar, você confirma que vai acertar isso também no conselho, se for o caso. Sem marcar, o botão não salva.",
      },
      {
        pergunta: "Mudei só as observações de uma RT já comunicada ao CRQ. Vai para o diário?",
        resposta: "Não. Observações mudam livremente e não geram registro. Os outros campos, depois da comunicação, geram.",
      },
      {
        pergunta: "Como peço renovação da vigência?",
        resposta: "Abra **Editar RT** e ajuste a **Data de vigência**. Se a RT já foi comunicada, a mudança fica registrada no diário com o antes e o depois. Vale também para a RT **Vencida**: com a vigência nova ela volta a valer (se você já estiver no número de empresas que o CRQ permite, a plataforma recusa e mostra a mensagem do CRQ).",
      },
    ],
  },

  {
    id: "encerrar-rt",
    grupo: "rts",
    titulo: "Encerrar uma RT",
    resumo: "Como encerrar uma responsabilidade técnica, comunicar a baixa ao CRQ, desfazer um encerramento por engano e acompanhar o vencimento.",
    pagina: "rts",
    palavras: ["encerrar rt", "baixa", "baixar rt", "cancelar rt", "cancelada", "encerrado", "quadro", "fim da responsabilidade", "sair da empresa", "desfazer encerramento", "reabrir rt", "vencimento", "vigência", "encerramento", "liberar vaga", "comunicar encerramento"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Quando o seu vínculo com uma empresa termina, você **encerra** a RT. Ela sai das RTs em vigor (libera uma vaga no número de empresas que o CRQ permite), passa a aparecer com o status **Encerrado** e o RTQuímico cria um alerta para você comunicar a baixa ao CRQ.",
      },
      {
        tipo: "passos",
        titulo: "Encerrar e comunicar a baixa",
        passos: [
          "No menu lateral, clique em **Serviços** e localize a RT na lista (para ver só as RTs, escolha **Responsabilidade técnica** em **Todos os tipos**). Clique na linha para abrir a ficha do serviço, ou use direto o menu ⋮ da linha.",
          "No cabeçalho da ficha (ou no fim da linha), clique no menu **⋮** (“Mais detalhes”) e escolha **Encerrar RT** (o item em vermelho).",
          "Abre a confirmação **Encerrar a RT da [empresa]?**, com o aviso “Ela sai das RTs ativas e fica o alerta para comunicar o CRQ.” Clique em **Encerrar RT**, em vermelho (ou em **Voltar**, para desistir).",
          "Aparece o aviso “RT encerrada. Comunique o CRQ.” e abre a janela **Comunicação ao CRQ** já com **Encerramento da responsabilidade técnica**.",
          "Confira a **Data do encerramento** (começa em hoje), revise o texto e clique em **Copiar texto** (ou **Imprimir**). Envie pelo canal do seu CRQ.",
          "Digite o **Número do protocolo (opcional)** e clique em **Marcar como comunicada**.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Encerrando a RT da BioLab Análises",
        texto:
          "O contrato com a BioLab Análises terminou. Em **Serviços**, você abre a ficha da RT, clica no menu ⋮ e em **Encerrar RT** e, na confirmação, em **Encerrar RT** de novo. A RT TRT-2026-0182 passa ao status **Encerrado**, a vaga é liberada na conta do CRQ (o primeiro número de “Você é RT de X de Y empresas que o CRQ permite” diminui um) e, no painel **Comunicação ao CRQ**, a linha **Encerramento** passa a pedir a baixa. Na janela que abriu, você mantém a data de hoje no campo **Data do encerramento**, envia o texto pelo serviço online do CRQ-IV, recebe o protocolo 2026/004512, digita no campo e clica em **Marcar como comunicada**. A linha **Encerramento** passa a mostrar “Comunicado em 08/12/2026 · protocolo 2026/004512” e o registro, com o protocolo, aparece no **Diário técnico**.",
      },
      {
        tipo: "tela",
        imagem: "rts-menu",
        legenda: "O menu ⋮ da RT. Olhe o item Encerrar RT, em vermelho, no fim da lista. Numa RT já encerrada, no lugar dele aparecem os itens de desfazer.",
      },
      {
        tipo: "texto",
        texto:
          "**Fechou a janela sem registrar a comunicação?** Nada se perde: a RT continua encerrada e a linha **Encerramento** do painel **Comunicação ao CRQ** mostra o botão **Comunicar encerramento**. Clique nele quando for enviar o texto ao CRQ.",
      },
      {
        tipo: "passos",
        titulo: "Desfazer o encerramento (encerrei por engano)",
        passos: [
          "Na ficha da RT encerrada (ou na linha da lista de **Serviços**), abra o menu ⋮ e clique em **Desfazer encerramento**.",
          "Abre a confirmação **Desfazer o encerramento da RT da [empresa]?**, com o aviso “Ela volta para as RTs em vigor e o alerta de comunicar o encerramento é fechado.” Clique em **Desfazer encerramento**.",
          "Aparece “Encerramento desfeito: a RT voltou como Ativa.” (ou “como Pendente”, se o início nunca tinha sido comunicado). Um registro automático vai para o **Diário técnico**.",
        ],
      },
      {
        tipo: "atencao",
        texto: "**Desfazer encerramento** só existe enquanto o CRQ **não** foi avisado da baixa. Depois de **Marcar como comunicada** no encerramento, a RT não volta mais: o aviso é “O encerramento já foi comunicado ao CRQ: para assumir a empresa de novo, cadastre uma nova RT.”",
      },
      {
        tipo: "atencao",
        texto: "Ao desfazer um encerramento, a RT volta a contar no número de empresas que o CRQ permite. Se você já estiver no máximo, a plataforma recusa e mostra a mensagem do CRQ: encerre outra RT antes.",
      },
      {
        tipo: "texto",
        texto:
          "**Vencimento.** A **Data de vigência** que você informou no cadastro aparece na ficha do serviço (painel **Responsabilidade técnica**, linha **Vigência**) e na coluna **Prazo** da lista de **Serviços**. Quando faltam 30 dias ou menos (ou a vigência já passou), a RT entra no painel **O que fazer agora**, no Dashboard, com os dias que faltam. Se você conectou a Google Agenda em **Perfil e configurações**, os vencimentos também viram lembretes na agenda. No dia seguinte ao fim da vigência, a RT vira **Vencida** sozinha: aparece em vermelho na lista de **Serviços**, deixa de contar no número de empresas que o CRQ permite e no recorrente por mês, fica em **O que fazer agora** e ganha o alerta **RT vencida**. Antes disso, aos 30 e aos 7 dias do fim, chegam os alertas **RT vence em N dias** no sininho. Vencer não encerra a RT: se o vínculo foi renovado, ponha a nova data em **Editar RT** e ela volta a valer; se terminou, use **Encerrar RT** e comunique o CRQ.",
      },
    ],
    perguntas: [
      {
        pergunta: "Encerrar a RT apaga o histórico?",
        resposta: "Não. A RT continua na lista de **Serviços** (filtros **Concluídos** e **Todos**) com o status **Encerrado**, e os registros do diário técnico ficam como estão.",
      },
      {
        pergunta: "Dá para encerrar a RT pelo Quadro de serviços?",
        resposta: "Dá. Em **Serviços**, na visão **Quadro**, ligue o chip **Incluir recorrentes** e leve o cartão da RT para a coluna **Concluído**: abre a mesma confirmação de **Encerrar RT** e, depois, a janela da comunicação ao CRQ. A RT encerrada não volta pelo quadro: para desfazer, use **Desfazer encerramento** no menu ⋮ da ficha.",
      },
      {
        pergunta: "Encerrei a RT errada. Dá para voltar?",
        resposta: "Dá, se o CRQ ainda não foi avisado da baixa: menu ⋮ da RT, **Desfazer encerramento**. Se você já marcou o encerramento como comunicado, a RT não volta: cadastre uma nova RT para a empresa.",
      },
      {
        pergunta: "A vaga no limite do CRQ é liberada?",
        resposta: "Sim, assim que a RT é encerrada. A conta “Você é RT de X de Y empresas que o CRQ permite”, na ficha de qualquer serviço de RT e na janela **Nova RT**, diminui na hora.",
      },
      {
        pergunta: "Posso mudar a data do encerramento depois?",
        resposta: "A plataforma não grava essa data: ela só aparece no texto da comunicação. Para refazer o texto com outra data, abra **Comunicação ao CRQ** de novo (menu ⋮) e ajuste o campo **Data do encerramento**.",
      },
      {
        pergunta: "A empresa me chamou de volta. Reabro a RT?",
        resposta: "Só dá para reabrir se o CRQ ainda não foi avisado da baixa. Caso contrário, cadastre uma nova RT para a empresa.",
      },
    ],
  },

  {
    id: "alertas",
    grupo: "rts",
    titulo: "Alertas e o sininho",
    resumo: "Onde aparecem os avisos da plataforma, o que cada um significa e como marcar como lido.",
    pagina: "alertas",
    palavras: ["alertas", "alerta", "sino", "sininho", "notificações", "notificacoes", "avisos", "pendências", "pendencias", "marcar como lido", "lidos", "não lidos", "urgente", "prazo", "comunicação pendente", "google agenda", "lembrete"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Os alertas avisam o que está pendente. Eles aparecem em dois lugares: no **sininho**, no canto superior direito de qualquer tela, e na página **Alertas e notificações**. Alerta não lido tem um pontinho colorido e o título em destaque; alerta lido fica esmaecido.",
      },
      {
        tipo: "tabela",
        titulo: "Quando a plataforma cria um alerta",
        colunas: ["Alerta", "Quando aparece", "Como some"],
        linhas: [
          ["**Comunicação ao CRQ pendente**: “Comunique o início ou encerramento da responsabilidade técnica ao CRQ em até 24 horas.”", "Ao cadastrar uma RT sem marcar **O início desta RT já foi comunicado ao CRQ**, e ao encerrar uma RT.", "Sozinho, quando você registra a comunicação (**Marcar como comunicada**). Se você desfizer a comunicação, o alerta reabre."],
          ["**RT vence em N dias** (amarelo): “A vigência da TRT … termina em dd/mm/aaaa. Combine a renovação com a empresa…”", "Quando faltam 30 dias ou menos para o fim da vigência (a plataforma confere uma vez por dia, logo depois da meia-noite).", "Sozinho, quando você põe uma vigência nova em **Editar RT**, quando a RT vence ou é encerrada, ou quando chega o de 7 dias."],
          ["**RT vence em N dias**, **amanhã** ou **hoje** (vermelho): “… Renovou com a empresa? Atualize a vigência em Editar RT. Se o vínculo vai terminar, encerre a RT e comunique o CRQ.”", "Quando faltam 7 dias ou menos.", "Sozinho, quando você põe uma vigência nova em **Editar RT** ou quando a RT vence ou é encerrada."],
          ["**RT vencida** (vermelho): “A vigência da TRT … terminou em dd/mm/aaaa. Renove a vigência em Editar RT ou encerre a RT e comunique o encerramento ao CRQ.”", "No dia seguinte ao fim da vigência, quando a RT vira **Vencida**.", "Sozinho, quando você põe uma vigência nova em **Editar RT** ou usa **Encerrar RT**."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "Os alertas são do escritório: se alguém da equipe marcar como lido, o alerta fica lido para todos. Os vencimentos de vigência também aparecem no **Dashboard**, no painel **O que fazer agora** (vigências que terminam em até 30 dias), e, se você quiser, nos lembretes da Google Agenda e nas notificações do celular.",
      },
      {
        tipo: "passos",
        titulo: "Usar o sininho",
        passos: [
          "Olhe o sino no canto superior direito. O número vermelho é a quantidade de alertas não lidos (acima de 99, aparece “99+”).",
          "Clique no sino. Abre uma lista com até 6 alertas, os não lidos primeiro. No topo, “3 não lidos” ou “Tudo lido”.",
          "Clique em um alerta para marcá-lo como lido, ou em **Marcar todos como lidos** (no topo da lista) para limpar todos.",
          "Clique em **Ver todos os alertas** (no rodapé da lista) para abrir a página completa.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Usar a página Alertas",
        passos: [
          "No sino, clique em **Ver todos os alertas**. (Você também chega pela busca do topo, digitando “alertas”.)",
          "No alto, o resumo mostra “2 pendentes” e “Nada urgente agora” (ou quantos avisos urgentes).",
          "Clique em um alerta da lista para marcá-lo como lido. Os que já foram lidos ficam desabilitados.",
          "Para limpar de uma vez, clique em **Marcar todos como lidos** (no canto do resumo; fica desabilitado quando não há pendentes).",
        ],
      },
      {
        tipo: "tela",
        imagem: "alertas",
        legenda: "A página Alertas. Olhe o resumo no alto com o botão Marcar todos como lidos, a lista com os não lidos em destaque e o painel Como você é avisado, à direita.",
      },
      {
        tipo: "texto",
        texto:
          "Ao lado da lista, o painel **Como você é avisado** mostra onde os prazos aparecem: **Aqui no painel** (comunicação ao CRQ pendente, vencimentos e o número no menu); **Na sua Google Agenda** (vencimentos com lembrete 28 e 7 dias antes, honorários e carnê-leão), com o botão **Conectar ou ver a agenda**, que leva a **Perfil e configurações**; e **Radar regulatório** (novidades do CFQ, CRQ, CONAMA, MMA e Ibama), com o botão **Abrir o radar**.",
      },
      {
        tipo: "exemplo",
        titulo: "O alerta da BioLab Análises",
        texto:
          "Você cadastra a RT da BioLab Análises (TRT-2026-0182, CRQ-IV) sem marcar a caixa do CRQ. No mesmo instante o sino ganha um número vermelho e a página **Alertas** mostra “Comunicação ao CRQ pendente”. Você comunica ao CRQ e clica em **Marcar como comunicada** com o protocolo 2026/004512: o alerta é fechado sozinho e o número do sino diminui. Se você desfizer a comunicação, o alerta volta a aparecer como não lido.",
      },
      {
        tipo: "dica",
        texto: "Não precisa marcar como lido o alerta de comunicação ao CRQ: registre a comunicação e ele fecha sozinho. Marque como lido só o que você já resolveu por fora.",
      },
    ],
    perguntas: [
      {
        pergunta: "O número do sino não diminui. O que fazer?",
        resposta: "Clique em cada alerta ou em **Marcar todos como lidos**. Mas lembre-se: o alerta de comunicação ao CRQ pendente só deixa de ser um problema de verdade quando a comunicação é registrada.",
      },
      {
        pergunta: "Um alerta sumiu da lista?",
        resposta: "Não some: ao ser lido, ele fica esmaecido e desabilitado na página **Alertas**. Se for o alerta de comunicação ao CRQ, você o reabre desfazendo a comunicação.",
      },
      {
        pergunta: "Vou receber e-mail dos alertas?",
        resposta: "O painel mostra os alertas no sino e na página Alertas. Para lembretes fora do painel, ative as **Notificações** neste aparelho (avisos de compromissos e prazos no celular ou no computador) ou conecte a Google Agenda, os dois em **Perfil e configurações**: os vencimentos de RT e os honorários viram eventos na sua agenda.",
      },
      {
        pergunta: "Meu colega marcou como lido e eu não vi. Como acompanho?",
        resposta: "Os alertas são do escritório e o estado de lido vale para todos. Para saber o que está pendente de comunicação ao CRQ, olhe o painel **Comunicação ao CRQ** na ficha de cada RT ou o painel **O que fazer agora** do Dashboard, que mostram a situação real de cada RT.",
      },
    ],
  },
];
