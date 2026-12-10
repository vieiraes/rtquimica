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
          "O RTQuímico é o lugar onde você, químico responsável técnico (RT), organiza o que assume em cada empresa. Em um minuto, a plataforma faz isto por você: guarda as suas **responsabilidades técnicas** (TRT, ART ou CRT) com empresa, CNPJ, regional do CRQ e vigência; monta o texto pronto da **comunicação de início e de encerramento ao CRQ** e avisa quando ela está pendente; mantém o seu **diário técnico** (visitas, coletas, análises, laudos e orientações) com anexos; traz um **checklist de conformidade** e uma biblioteca de **POPs**; controla os **honorários**, as despesas e o **carnê-leão**; e reúne no **Radar regulatório** as novidades do CFQ, dos CRQs, do CONAMA, do MMA e do Ibama.",
      },
      {
        tipo: "texto",
        texto:
          "Você não precisa configurar tudo de uma vez. Siga o roteiro abaixo: em cerca de dez minutos a sua primeira RT está cadastrada, comunicada ao CRQ e com o primeiro registro no diário.",
      },
      {
        tipo: "passos",
        titulo: "Seu primeiro dia, em cinco passos",
        passos: [
          "**1. Complete o seu perfil.** Clique no seu nome, no canto superior direito, e depois em **Perfil e configurações**. Em **Número CRQ**, digite o número do seu registro; em **Estado do registro**, a sigla do estado (por exemplo, SP). Em **Como você recebe pela RT**, escolha pessoa física ou empresa. Clique em **Salvar alterações**. O número do CRQ vai no texto da comunicação ao conselho: sem ele, o texto sai com “[informar]” no lugar.",
          "**2. Cadastre a sua primeira RT.** No menu lateral, clique em **RT**. No alto da página, clique em **Nova RT**. Digite o **CNPJ** da empresa (o nome aparece sozinho), confira a **Regional** e as datas e clique em **Cadastrar RT**. Veja o passo a passo completo em “Cadastrar uma RT”.",
          "**3. Comunique o início ao CRQ.** Ainda na página **RT**, clique na aba **Quadro do CRQ**. No cartão da empresa, clique em **Comunicar ao CRQ**. Na janela, copie o texto, envie pelo canal do seu CRQ, digite o **Número do protocolo** e clique em **Marcar como comunicada**. Veja “Comunicar início e encerramento ao CRQ”.",
          "**4. Registre a primeira ação no diário.** No menu lateral, clique em **Diário técnico** e, no alto da página, em **Registrar ação**. Escolha a **Empresa** e a **Categoria** (por exemplo, Visita técnica), escreva a **Descrição da ação** e clique em **Salvar no diário**. Depois de salvo, o registro não pode ser alterado nem apagado.",
          "**5. Lance o primeiro honorário.** No menu lateral, clique em **Financeiro**. Na aba **Honorários**, clique em **Novo honorário**. Escolha a **Empresa**, digite o **Valor (R$)** e o **Vencimento** e clique em **Salvar**. Se você já recebeu, marque **Já recebi este valor**.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "O primeiro dia da química Marina",
        texto:
          "Marina abre o perfil, informa o número do CRQ-IV e salva. Em **RT > Nova RT**, digita o CNPJ 11.222.333/0001-81: o nome “BioLab Análises” aparece sozinho. Ela escolhe o tipo **TRT**, digita **TRT-2026-0182** no número do documento, mantém a regional **CRQ-IV** e cadastra. No **Quadro do CRQ**, clica em **Comunicar ao CRQ**, envia o texto pelo canal do conselho, recebe o protocolo 2026/004512, digita no campo e clica em **Marcar como comunicada**. A RT passa a **Ativa**. Em seguida registra no **Diário técnico** a primeira visita à BioLab e, em **Financeiro**, lança o honorário do mês.",
      },
      {
        tipo: "tela",
        imagem: "painel",
        legenda: "O Dashboard é a primeira tela depois do login. Olhe o menu à esquerda (é por ele que você chega a cada passo do roteiro) e os cartões do alto, que vão se encher à medida que você cadastra RTs.",
      },
      {
        tipo: "dica",
        texto: "Se a RT já estava em andamento antes de você usar o RTQuímico e o CRQ já foi avisado, marque **O início desta RT já foi comunicado ao CRQ** ao cadastrar. Ela entra como Ativa e você pula o passo 3.",
      },
      {
        tipo: "atencao",
        texto: "Pela regra do CRQ, cada químico pode ser responsável técnico de até 6 empresas ao mesmo tempo. O contador ao lado de **RT**, no menu lateral (por exemplo **3/6**), mostra de quantas empresas você já é RT e qual é o máximo. Clientes e projetos avulsos (licença, AFE, parecer, FDS) não entram nessa conta.",
      },
    ],
    perguntas: [
      {
        pergunta: "Preciso fazer os cinco passos hoje?",
        resposta: "Não. Os passos 1 e 2 já deixam a plataforma útil. Os outros você faz quando a situação aparecer: a comunicação ao CRQ tem prazo de 24 horas, o diário e o financeiro você usa no seu ritmo.",
      },
      {
        pergunta: "Por onde eu volto ao começo?",
        resposta: "Clique em **Dashboard**, o primeiro item do menu lateral, ou no “Início” que aparece no alto de cada página.",
      },
      {
        pergunta: "Onde fica o número do meu CRQ?",
        resposta: "Em **Perfil e configurações** (menu do seu nome, no canto superior direito), no campo **Número CRQ**. Ele é usado no texto da comunicação ao CRQ.",
      },
      {
        pergunta: "E se eu errar algum dado da RT?",
        resposta: "Dá para corrigir. Abra o menu ⋮ da RT e clique em **Editar RT**. Veja “Corrigir os dados de uma RT”.",
      },
    ],
  },

  {
    id: "conhecendo-a-tela",
    grupo: "comece",
    titulo: "Conhecendo a tela",
    resumo: "Para que serve cada parte do painel: menu lateral, Radar regulatório, sininho, busca, menu do seu nome e cada cartão do Dashboard.",
    pagina: "dashboard",
    palavras: ["dashboard", "painel", "menu lateral", "início", "inicio", "tela inicial", "cartões", "visão geral", "panorama", "radar", "3/6", "sino", "busca", "perfil", "sair", "logout", "menu"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Depois do login você cai no **Dashboard**. No alto, uma saudação com o seu primeiro nome (“Bom dia, Marina”) e a data de hoje. A tela tem três áreas fixas: o **menu lateral** (à esquerda), a **barra do topo** (busca, sininho e o seu nome) e o **conteúdo** da página aberta.",
      },
      {
        tipo: "tela",
        imagem: "painel",
        legenda: "Olhe o menu à esquerda com o Radar regulatório em destaque, a barra do topo com a busca, o sininho e o seu nome, e os quatro cartões coloridos logo abaixo da saudação.",
      },
      {
        tipo: "tabela",
        titulo: "Menu lateral",
        colunas: ["Item", "Para que serve", "O que mais aparece"],
        linhas: [
          ["**Radar regulatório** (destaque, no alto)", "Novidades do CFQ, dos CRQs, do CONAMA, do MMA e do Ibama num lugar só.", "“Leitura do dia” e, embaixo, “3 novidades para ler” ou “Tudo lido por hoje”. Um pontinho indica que há novidade."],
          ["**Dashboard**", "Panorama das suas responsabilidades técnicas.", "Os cartões descritos mais abaixo."],
          ["**RT**", "Cadastrar, acompanhar, comunicar ao CRQ, corrigir e encerrar as suas responsabilidades técnicas.", "O contador **3/6**: empresas com RT em vigor (ativa ou pendente) e o máximo que o CRQ permite. Passe o mouse para ver “Empresas com RT em vigor: 3 de 6 (regra do CRQ)”."],
          ["**Diário técnico**", "Registrar visitas, coletas, análises, laudos e orientações, com anexos.", ""],
          ["**Conformidade**", "Checklist de conformidade por empresa.", ""],
          ["**Biblioteca de POPs**", "Procedimentos operacionais padrão para adaptar à sua operação.", ""],
          ["**Financeiro**", "Honorários, despesas, carnê-leão e o resumo do imposto de renda.", "Um número vermelho indica quantos honorários estão em atraso."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "O menu lateral não tem **Perfil**, **Equipe** nem **Assinatura**: eles ficam no menu do seu nome, no canto superior direito (veja abaixo). No celular, o menu lateral fica escondido: toque no ícone de três linhas, no canto superior esquerdo, para abrir.",
      },
      {
        tipo: "passos",
        titulo: "A barra do topo",
        passos: [
          "**Busca geral** (campo com lupa, no alto). Clique nele e digite parte do que procura: nome da empresa, CNPJ, número do CRQ, POP, honorário, pessoa. Os resultados aparecem logo abaixo, separados por grupo (RTs, Pessoas, Diário técnico, POPs, Financeiro, Alertas, Páginas). Use as setas ↑ ↓ e a tecla Enter, ou clique no resultado: a página abre já filtrada pelo termo.",
          "**Sininho** (ícone de sino). O número vermelho mostra quantos alertas você ainda não leu. Clique para abrir a lista rápida com os mais recentes; clicar num alerta o marca como lido; **Ver todos os alertas** abre a página completa. Veja “Alertas e o sininho”.",
          "**Seu nome** (canto superior direito). Clique para abrir o menu da conta: **Perfil e configurações**, **Equipe** (aparece só para o titular do escritório), **Assinatura** e **Sair da conta**. Para fechar o menu, clique fora dele ou aperte Esc.",
        ],
      },
      {
        tipo: "tela",
        imagem: "busca",
        legenda: "Digite “BioLab” na busca do topo. Olhe como o trecho digitado fica destacado e como os resultados se agrupam: a RT da empresa, os registros do diário e os alertas que citam o nome.",
      },
      {
        tipo: "tabela",
        titulo: "Os cartões do Dashboard",
        colunas: ["Cartão", "O que mostra", "Exemplo"],
        linhas: [
          ["**Empresas com RT**", "De quantas empresas você é RT agora (RT ativa ou pendente), de quantas o CRQ permite, e quantas ainda pode assumir. Duas RTs da mesma empresa contam uma vez.", "“2 de 6” e “O CRQ ainda permite mais 4 empresas”. No máximo, aparece “Limite do CRQ atingido”."],
          ["**Vencem em 30 dias**", "RTs em vigor com a vigência terminando nos próximos 30 dias. Embaixo, quantas já constam como vencidas.", "“1” e “Nenhuma vencida”."],
          ["**Alertas pendentes**", "Alertas que você ainda não leu. Embaixo, quantos são urgentes.", "“2” e “Nada urgente”."],
          ["**Conformidade média**", "Média do checklist das RTs que você já revisou em **Conformidade**. Sem nenhuma revisão, mostra um traço.", "“78%” e “1 RT sem revisão”."],
          ["**Renda fixa por mês**", "Soma dos honorários mensais das RTs ativas. Embaixo, quantas RTs ainda estão sem honorário informado (edite a RT para preencher).", "“R$ 7.600,00” e “4 RTs ativas · 1 sem honorário informado”."],
          ["**Renda variável em andamento**", "Soma do valor combinado dos projetos em andamento, com quantos estão travados ou atrasados.", "“R$ 12.300,00” e “4 projetos em andamento · 1 travado”."],
          ["**Projetos travados**", "Até quatro projetos com etapa travada: o nome do projeto, a etapa e o motivo. Clique para abrir o projeto.", "“Licença sanitária 2027: Rota Sul” e “Protocolar na vigilância: Aguardando o alvará dos bombeiros”."],
          ["**Etapas desta semana**", "Etapas abertas com prazo nos próximos 7 dias e as já vencidas, as mais urgentes primeiro. Clique para abrir o projeto.", "“Vistoria” e “Rota Sul · faltam 3 dias · 50% do projeto”."],
          ["**Panorama das RTs**", "Gráfico em rosca com ativas, pendentes, vencidas e vagas livres; no centro, o total na carteira.", "“2 RTs na carteira”: 1 ativa, 1 pendente, 4 vagas livres."],
          ["**Próximos vencimentos**", "As cinco RTs em vigor com a vigência mais próxima, com a data e quantos dias faltam.", "“BioLab Análises: TRT, faltam 22 dias”."],
          ["**Honorários**", "Do mês atual: recebido no mês, a receber até o fim do mês, em atraso e recebido no ano.", "“Recebido no mês: R$ 1.500,00”."],
          ["**Diário técnico**", "Últimos 30 dias: quantos registros, o último registro e quantas RTs ficaram sem nenhum registro no período.", "“RTs sem registro no período: 1” e o nome da empresa logo abaixo."],
          ["**Comunicação ao CRQ**", "RTs com comunicação pendente (até quatro): início dentro das 24 horas, início atrasado ou encerramento a comunicar. Sem pendência, mostra “Todas as RTs estão comunicadas ao CRQ.”", "“BioLab Análises: Comunicar início (até 24 h após o cadastro)”."],
        ],
      },
      {
        tipo: "dica",
        texto: "Comece o dia pelo **Dashboard**: o cartão **Comunicação ao CRQ** e o **Alertas pendentes** mostram o que não pode esperar.",
      },
    ],
    perguntas: [
      {
        pergunta: "O que significa o 3/6 ao lado de RT?",
        resposta: "Você é RT de 3 empresas agora (RT ativa ou pendente) e o CRQ permite até 6 ao mesmo tempo. Encerrar a RT de uma empresa libera uma vaga. O número vale para todos os planos.",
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
          ["Menu lateral sempre aberto.", "Escondido: toque no ícone de três linhas, no canto superior esquerdo, para abrir e no **X** para fechar."],
          ["Campo de busca aberto no topo.", "Só a lupa: toque nela para abrir o campo."],
          ["Botão **Nova RT** no alto da página.", "Além do alto da página, a lista de RTs tem um botão **Nova RT** largo, logo abaixo da busca por empresa."],
          ["Quadro do CRQ: arrastar o cartão para outra coluna.", "Arrastar não funciona bem no toque: use o menu ⋮ do cartão e escolha **Mover para** a coluna desejada."],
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
        resposta: "Abra o menu (três linhas), toque em **RT**, depois na aba **Quadro do CRQ** e em **Comunicar ao CRQ** no cartão. Na janela, toque em **Copiar texto** e cole no canal do seu CRQ.",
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
        resposta: "Até 6 empresas ao mesmo tempo, por químico: é a regra do CRQ, e vale para todos os planos. O contador ao lado de **RT** mostra quantas você já usa. Contam as empresas com RT **Ativa** ou **Pendente**; as encerradas não contam, e duas RTs da mesma empresa contam uma vez. Se tentar passar disso, a plataforma avisa: “O CRQ permite ser responsável técnico de até 6 empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.” Clientes e projetos avulsos não têm limite.",
      },
      {
        pergunta: "O que acontece se a assinatura vencer?",
        resposta: "Há uma tolerância de 5 dias depois do vencimento, em que você segue usando e vê um aviso para atualizar o pagamento. Passado esse prazo (ou se o teste grátis terminar, ou a assinatura for cancelada), só as telas **Assinatura** e **Perfil e configurações** continuam abertas. Os seus dados ficam guardados e o acesso volta inteiro assim que o pagamento é confirmado. Quem assina é o titular do escritório; o pagamento é feito na Kiwify (cartão, Pix ou boleto) e a confirmação chega sozinha em alguns minutos: depois, clique em **Já paguei, atualizar**.",
      },
      {
        pergunta: "Sou da equipe e o acesso foi bloqueado. O que faço?",
        resposta: "Fale com o titular do escritório: só ele vê o botão de assinar. Quem é da equipe vê apenas a situação em **Assinatura**.",
      },
      {
        pergunta: "A plataforma envia a comunicação ao CRQ por mim?",
        resposta: "Não. O RTQuímico monta o texto pronto, que você copia ou imprime e envia pelo canal do seu CRQ (serviços online ou protocolo). Depois você registra o protocolo e marca como comunicada, e o registro vai para o diário técnico.",
      },
      {
        pergunta: "Posso apagar uma RT?",
        resposta: "A RT não tem botão de apagar. Quando o vínculo terminar, use **Encerrar RT** no menu ⋮ da linha: ela sai das RTs em vigor, libera a vaga e fica registrada no histórico como **Cancelada**. Se encerrou por engano e o CRQ ainda não foi avisado, use **Desfazer encerramento**.",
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
    resumo: "Como cadastrar uma responsabilidade técnica nova: cada campo, a consulta automática de CNPJ, o status Pendente ou Ativa e o máximo de empresas que o CRQ permite.",
    pagina: "rts",
    palavras: ["nova rt", "cadastrar rt", "adicionar rt", "criar rt", "responsabilidade técnica", "anotação de responsabilidade", "art", "trt", "crt", "cnpj", "empresa", "regional", "vigência", "vigencia", "limite 6", "pendente", "ativa", "lista", "quadro", "cnpj alfanumérico"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "A RT é o vínculo entre você e uma empresa: guarda o documento (TRT, ART ou CRT), a regional do CRQ, o CNPJ e o período de vigência. Todo o resto da plataforma (comunicação ao CRQ, diário, conformidade, financeiro) parte dela.",
      },
      {
        tipo: "passos",
        titulo: "Passo a passo",
        passos: [
          "No menu lateral, clique em **RT**.",
          "No canto superior direito da página, clique em **Nova RT**. (No celular, também há um botão **Nova RT** largo abaixo da busca.)",
          "No campo **CNPJ**, digite o número da empresa. Quando completar os 14 caracteres, a plataforma consulta a Receita e preenche o **Nome da empresa**.",
          "Escolha o **Tipo de documento**, digite o **Número do documento** (se tiver), confira a **Regional** e as datas de **Data de início** e **Data de vigência**.",
          "Se quiser, escreva **Observações**.",
          "Se o CRQ já foi avisado do início desta RT, marque **O início desta RT já foi comunicado ao CRQ**. Se não, deixe desmarcado.",
          "Clique em **Cadastrar RT**. A janela fecha e aparece o aviso no rodapé da tela.",
        ],
      },
      {
        tipo: "tela",
        imagem: "nova-rt",
        legenda: "A janela Nova RT. Olhe o campo CNPJ no alto (o nome da empresa e a situação na Receita aparecem logo abaixo dele), a caixa de marcar sobre o CRQ e o lembrete das 24 horas no rodapé do formulário.",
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
          ["**Observações**", "Qualquer informação complementar do vínculo. Opcional.", "Contrato anual; visitas mensais às quartas."],
          ["**O início desta RT já foi comunicado ao CRQ**", "Caixa de marcar. Use para RT que já estava em andamento: ela entra como Ativa e sem o alerta de 24 horas.", "Marcada, para uma RT assumida em 2025."],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Cadastrando a BioLab Análises",
        texto:
          "Você digita o CNPJ 11.222.333/0001-81. Alguns segundos depois, abaixo do campo, aparece a razão social, a situação “Ativa” na Receita, o CNAE e o município; o **Nome da empresa** fica “BioLab Análises”. Você escolhe **TRT**, digita **TRT-2026-0182**, mantém **CRQ-IV**, início em 08/12/2026 e vigência em 08/12/2027, deixa a caixa do CRQ desmarcada e clica em **Cadastrar RT**. Aparece: “RT cadastrada. Alerta de comunicação ao CRQ criado.” A RT entra como **Pendente**.",
      },
      {
        tipo: "tabela",
        titulo: "CNPJ: o que a plataforma faz e o que cada mensagem significa",
        colunas: ["O que aparece abaixo do campo", "O que significa", "O que fazer"],
        linhas: [
          ["Buscando a empresa na Receita...", "A consulta está em andamento.", "Aguarde alguns segundos."],
          ["Nome em negrito, “Ativa”, CNAE e município", "Empresa encontrada. O nome é preenchido sozinho se o campo estiver vazio.", "Confira os dados e siga."],
          ["Empresa sem situação ativa na Receita: confirme antes de assumir a RT.", "A empresa existe, mas a Receita não a mostra como ativa.", "Confirme com a empresa antes de assumir a responsabilidade. O cadastro não é impedido."],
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
          "**Status: Pendente ou Ativa.** O status acompanha a comunicação do início ao CRQ. Enquanto o CRQ não foi avisado, a RT fica **Pendente** e um alerta de 24 horas é criado. Quando você registra a comunicação, ela passa a **Ativa**. Se desfizer a comunicação, volta a Pendente. A caixa **O início desta RT já foi comunicado ao CRQ** faz a RT nascer Ativa, sem o alerta, e é a escolha certa para o que já estava em andamento. Ao encerrar, a RT passa a aparecer como **Cancelada**.",
      },
      {
        tipo: "atencao",
        texto: "Pela regra do CRQ, cada químico pode ser RT de até **6 empresas** ao mesmo tempo, contando as RTs Ativas e Pendentes. A plataforma confere ao salvar: passou disso, o cadastro é recusado com a mensagem “O CRQ permite ser responsável técnico de até 6 empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.” RTs encerradas não contam, e uma segunda RT da mesma empresa não ocupa outra vaga. O contador ao lado de **RT**, no menu lateral (por exemplo **3/6**), mostra quantas você já usa.",
      },
      {
        tipo: "texto",
        texto:
          "**Lista ou Quadro do CRQ.** No alto da página **RT** há duas abas. **Lista** mostra uma linha por RT, com as colunas Empresa, Documento, Vigência, Conformidade e Status, mais uma etiqueta sobre o CRQ (“CRQ: comunicar início”, “CRQ: comunicar encerramento” ou “CRQ: comunicado”). Use a busca **Buscar por empresa...** e os filtros **Todas**, **Ativa**, **Pendente** e **Vencida**; as RTs encerradas aparecem em **Todas**. **Quadro do CRQ** mostra as mesmas RTs em colunas, de acordo com a etapa da comunicação ao CRQ (veja “Comunicar início e encerramento ao CRQ”). O número ao lado do nome da aba indica quantas RTs têm comunicação pendente.",
      },
      {
        tipo: "tela",
        imagem: "rts-lista",
        legenda: "A página RT em lista. Olhe o contador 3/6 no menu, as abas Lista e Quadro do CRQ no alto, a coluna Status com a etiqueta do CRQ e o menu ⋮ no fim de cada linha.",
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
        pergunta: "A RT entrou como Pendente. Está errado?",
        resposta: "Não. Pendente quer dizer que o início ainda não foi comunicado ao CRQ. Comunique no **Quadro do CRQ** e ela passa a Ativa. Pendentes e Ativas contam para o máximo de 6 empresas do CRQ.",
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
    resumo: "Como usar o Quadro do CRQ para comunicar ao conselho quando você assume ou deixa uma responsabilidade técnica, registrar o protocolo e desfazer se precisar.",
    pagina: "rts",
    palavras: ["comunicar crq", "comunicação ao crq", "comunicacao", "quadro do crq", "kanban", "protocolo", "24 horas", "24h", "início da rt", "baixa", "comunicar encerramento", "arrastar", "desfazer comunicação", "marcar como comunicada", "carta", "texto do crq", "prazo"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Sempre que você assume ou deixa uma RT, o CRQ precisa ser avisado. O RTQuímico acompanha esse prazo de **24 horas** e mostra, no **Quadro do CRQ**, em que etapa cada RT está. O texto da comunicação vem pronto: ele é montado a partir de um modelo com os dados da RT e do seu perfil, sem nada inventado. A plataforma não envia o documento: você envia pelo canal do seu CRQ e registra aqui que foi feito.",
      },
      {
        tipo: "passos",
        titulo: "Abrir o Quadro do CRQ",
        passos: [
          "No menu lateral, clique em **RT**.",
          "No alto da página, clique na aba **Quadro do CRQ**. O número ao lado do nome indica quantas RTs têm comunicação pendente.",
        ],
      },
      {
        tipo: "tela",
        imagem: "rts-quadro",
        legenda: "O Quadro do CRQ. Olhe as quatro colunas com o número de cartões no topo de cada uma, o botão Comunicar ao CRQ e a linha de prazo nos cartões pendentes, e o texto de ajuda no rodapé do quadro.",
      },
      {
        tipo: "tabela",
        titulo: "As quatro colunas",
        colunas: ["Coluna", "O que significa", "O que fazer"],
        linhas: [
          ["**Comunicar início**", "RT nova: comunique ao CRQ em até 24 horas.", "Clique em **Comunicar ao CRQ** no cartão."],
          ["**Início comunicado**", "RT em andamento, comunicação feita. Mostra a data e o protocolo.", "Nada: está em dia."],
          ["**Comunicar encerramento**", "RT encerrada: comunique a baixa ao CRQ.", "Clique em **Comunicar ao CRQ** no cartão."],
          ["**Encerramento comunicado**", "Ciclo completo.", "Nada."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "Cada cartão mostra o nome da empresa, o documento, o número e a regional. Nas colunas pendentes ele traz a linha de prazo: **Prazo: até 24 h após o cadastro** ou, passando de um dia, **Atrasada: cadastrada há 2 dias**. Nas colunas concluídas mostra **Comunicada em 08/12/2026 · protocolo 2026/004512**.",
      },
      {
        tipo: "passos",
        titulo: "Registrar a comunicação do início",
        passos: [
          "No Quadro do CRQ, no cartão da empresa na coluna **Comunicar início**, clique em **Comunicar ao CRQ**. (Outro caminho: na **Lista**, abra o menu ⋮ da linha e clique em **Comunicação ao CRQ**.)",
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
          ["**O que comunicar**", "Início da responsabilidade técnica ou Encerramento da responsabilidade técnica. Já vem escolhido conforme o cartão em que você clicou. Trocar apaga as suas edições no texto.", "Início da responsabilidade técnica"],
          ["**Data do encerramento**", "Só aparece quando o assunto é encerramento. Começa em hoje. A data entra no texto da comunicação.", "08/12/2026"],
          ["**Texto (revise e ajuste se precisar)**", "O texto pronto: destinatário (o CRQ da regional da RT), assunto, o seu nome e o número do CRQ, a empresa, o CNPJ, o documento e as datas. Você pode editar à vontade.", "“Ao Conselho Regional de Química (CRQ-IV)... comunico a este Conselho o início da minha responsabilidade técnica pela empresa BioLab Análises...”"],
          ["**Número do protocolo (opcional)**", "O número que o CRQ devolveu ao receber a comunicação. Pode ficar em branco e ser corrigido depois desfazendo e refazendo a comunicação.", "2026/004512"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Comunicando a RT da BioLab Análises",
        texto:
          "A RT TRT-2026-0182, no CRQ-IV, foi cadastrada hoje e está na coluna **Comunicar início**, com “Prazo: até 24 h após o cadastro”. Você clica em **Comunicar ao CRQ**, confere o texto (que já traz o seu nome e o número do CRQ do perfil), clica em **Copiar texto** e envia pelo serviço online do CRQ-IV. O conselho devolve o protocolo 2026/004512. Você digita esse número e clica em **Marcar como comunicada**. Aparece: “Comunicação registrada: a RT mudou de coluna no Quadro do CRQ e o registro foi para o diário técnico.” O cartão vai para **Início comunicado**, com “Comunicada em 08/12/2026 · protocolo 2026/004512”, a RT passa a **Ativa**, o alerta de 24 horas é fechado e o registro, com o protocolo, aparece no **Diário técnico**.",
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
        tipo: "tabela",
        titulo: "Arrastar os cartões",
        colunas: ["De", "Para", "O que acontece"],
        linhas: [
          ["**Comunicar início**", "**Início comunicado**", "Abre a janela de comunicação. O cartão só muda de coluna depois de **Marcar como comunicada**."],
          ["**Início comunicado**", "**Comunicar início**", "Pergunta se quer desfazer a comunicação do início. Se confirmar, a RT volta a Pendente e o alerta é reaberto."],
          ["**Comunicar início** ou **Início comunicado**", "**Comunicar encerramento**", "Pergunta se quer encerrar a RT. Se confirmar, a RT é encerrada e o cartão muda de coluna. A janela de comunicação não abre: clique em **Comunicar ao CRQ** no cartão."],
          ["**Comunicar encerramento**", "**Encerramento comunicado**", "Abre a janela de comunicação do encerramento."],
          ["**Encerramento comunicado**", "**Comunicar encerramento**", "Pergunta se quer desfazer a comunicação do encerramento."],
          ["**Comunicar encerramento**", "**Início comunicado** ou **Comunicar início**", "Desfaz o encerramento (só se o CRQ ainda não foi avisado da baixa). A RT volta para a coluna conforme o início tenha sido comunicado ou não."],
          ["Qualquer outro caminho", "—", "Não acontece nada e um aviso explica o motivo. Por exemplo: “Primeiro encerre a RT (coluna “Comunicar encerramento”) e depois comunique o encerramento.”"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "Enquanto você arrasta, as colunas que aceitam o cartão ficam destacadas com “Solte aqui”. **No celular**, não há arrastar: abra o menu ⋮ do cartão e escolha **Mover para** a coluna desejada. O menu do cartão também tem **Editar RT**.",
      },
      {
        tipo: "passos",
        titulo: "Desfazer a comunicação",
        passos: [
          "Para desfazer o início: na **Lista**, abra o menu ⋮ da RT e clique em **Desfazer comunicação do início**. Ele aparece quando o início foi comunicado e a RT não está encerrada. (No quadro, arraste o cartão de **Início comunicado** de volta para **Comunicar início**.)",
          "Para desfazer o encerramento: o menu ⋮ da RT encerrada mostra **Desfazer comunicação do encerramento** quando a baixa foi comunicada. (No quadro, arraste de volta para **Comunicar encerramento**.)",
          "Confirme a pergunta que aparece. Depois aparece: “Comunicação desfeita: a RT voltou para a coluna de pendentes.”",
        ],
      },
      {
        tipo: "atencao",
        texto: "Desfazer a comunicação do início devolve a RT para **Pendente** e reabre o alerta. O registro que a comunicação deixou no diário técnico continua lá, porque o diário não pode ser apagado.",
      },
      {
        tipo: "tela",
        imagem: "rts-menu",
        legenda: "O menu ⋮ de uma RT na lista. Olhe os itens: Editar RT, Comunicação ao CRQ, os de desfazer (que variam com a situação da RT) e Encerrar RT em vermelho.",
      },
      {
        tipo: "dica",
        texto: "No **Dashboard**, o cartão **Comunicação ao CRQ** lista as RTs pendentes. O número vermelho no sininho também indica o alerta enquanto a comunicação não for registrada.",
      },
    ],
    perguntas: [
      {
        pergunta: "Cadastrei a RT ontem e o cartão diz “Atrasada”. E agora?",
        resposta: "Comunique ao CRQ o quanto antes: clique em **Comunicar ao CRQ** no cartão, envie o texto e registre o protocolo. Assim que marcar como comunicada, a linha de atraso some.",
      },
      {
        pergunta: "Esqueci de anotar o protocolo. Dá para corrigir?",
        resposta: "Sim: desfaça a comunicação (menu ⋮ da RT, **Desfazer comunicação do início**) e registre de novo com o protocolo certo. O registro anterior continua no diário técnico.",
      },
      {
        pergunta: "Posso mudar o texto antes de enviar?",
        resposta: "Pode, no campo **Texto (revise e ajuste se precisar)**. O que você edita vale para copiar e imprimir; a plataforma não guarda o texto editado.",
      },
      {
        pergunta: "Marquei como comunicada sem querer. E agora?",
        resposta: "Desfaça: menu ⋮ da RT, **Desfazer comunicação do início** (ou, no quadro, arraste o cartão de volta para **Comunicar início**) e confirme.",
      },
      {
        pergunta: "Preciso comunicar uma RT que já estava em andamento?",
        resposta: "Se o CRQ já foi avisado, não: marque **O início desta RT já foi comunicado ao CRQ** ao cadastrar e ela já entra como Ativa, na coluna **Início comunicado**.",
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
          "Errou o CNPJ, a data ou o número do documento? Dá para corrigir sem cadastrar de novo. As regras dependem da situação da RT: o que você pode mudar, e se a mudança vai para o diário, muda conforme o CRQ já tenha sido avisado ou não.",
      },
      {
        tipo: "passos",
        titulo: "Passo a passo",
        passos: [
          "No menu lateral, clique em **RT**.",
          "Na linha da RT (ou no cartão, no Quadro do CRQ), clique no menu **⋮** (“Mais detalhes”, ícone de três pontos em pé, no fim da linha).",
          "Clique em **Editar RT**. Abre a janela **Editar RT**; a frase abaixo do título diz em que regra você está.",
          "Mude o que precisar. Os campos que não podem mudar nessa situação ficam desabilitados (cinza).",
          "Clique em **Salvar alterações**. Se você não mudou nada, a janela só fecha.",
        ],
      },
      {
        tipo: "tela",
        imagem: "rts-menu",
        legenda: "O menu ⋮ de uma RT na lista. Olhe o primeiro item, Editar RT: é por ele que você abre a janela de correção.",
      },
      {
        tipo: "tabela",
        titulo: "O que você pode mudar em cada situação",
        colunas: ["Situação da RT", "Frase na janela", "O que pode mudar", "O que acontece ao salvar"],
        linhas: [
          [
            "**Pendente** (o CRQ ainda não foi avisado)",
            "“O início ainda não foi comunicado ao CRQ: corrija o que precisar.”",
            "Tudo: CNPJ, nome da empresa, tipo e número do documento, regional, datas e observações.",
            "Só salva. É tratado como correção de digitação e não deixa registro no diário.",
          ],
          [
            "**Ativa** (o início já foi comunicado)",
            "“O início já foi comunicado ao CRQ: as mudanças ficam registradas no diário técnico.”",
            "Tudo. Observações mudam livremente. Os demais campos mudam, mas deixam registro.",
            "Cada mudança (exceto observações) vira um registro automático no **Diário técnico**, com o valor antes e o depois. Aparece: “RT atualizada. As mudanças foram registradas no diário técnico.”",
          ],
          [
            "**Cancelada** (encerrada)",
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
          "A RT TRT-2026-0182 da BioLab Análises está **Ativa**, com início comunicado ao CRQ-IV (protocolo 2026/004512). Você percebe que digitou a vigência errada: 08/12/2027 devia ser 08/06/2027. Abre **⋮ > Editar RT**, muda a **Data de vigência** e clica em **Salvar alterações**. No **Diário técnico** surge um registro automático dizendo que os dados da RT foram corrigidos depois da comunicação ao CRQ-IV, com “Data de vigência: 08/12/2027 → 08/06/2027”. Nenhuma confirmação reforçada foi pedida, porque vigência não é um dos campos sensíveis. Já para trocar o CNPJ, a caixa **O CRQ foi comunicado com os dados antigos** seria obrigatória.",
      },
      {
        tipo: "dica",
        texto: "Antes de comunicar ao CRQ, confira os dados com calma: enquanto a RT está **Pendente**, você corrige tudo sem deixar rastro no diário.",
      },
      {
        tipo: "texto",
        texto:
          "Editar não muda o status da RT nem quem é o responsável, então também não mexe na conta das 6 empresas do CRQ. Para mudar o status, use a comunicação ao CRQ (veja “Comunicar início e encerramento ao CRQ”) ou **Encerrar RT** (veja “Encerrar uma RT”).",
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
        pergunta: "Mudei só as observações de uma RT Ativa. Vai para o diário?",
        resposta: "Não. Observações mudam livremente e não geram registro. Os outros campos, depois da comunicação, geram.",
      },
      {
        pergunta: "Como peço renovação da vigência?",
        resposta: "Abra **Editar RT** e ajuste a **Data de vigência**. Se a RT já foi comunicada, a mudança fica registrada no diário com o antes e o depois.",
      },
    ],
  },

  {
    id: "encerrar-rt",
    grupo: "rts",
    titulo: "Encerrar uma RT",
    resumo: "Como encerrar uma responsabilidade técnica, comunicar a baixa ao CRQ, desfazer um encerramento por engano e acompanhar o vencimento.",
    pagina: "rts",
    palavras: ["encerrar rt", "baixa", "baixar rt", "cancelar rt", "cancelada", "fim da responsabilidade", "sair da empresa", "desfazer encerramento", "reabrir rt", "vencimento", "vigência", "encerramento", "liberar vaga", "comunicar encerramento"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Quando o seu vínculo com uma empresa termina, você **encerra** a RT. Ela sai das RTs em vigor (libera uma vaga nas 6 empresas que o CRQ permite), passa a aparecer com o status **Cancelada** e o RTQuímico cria um alerta para você comunicar a baixa ao CRQ.",
      },
      {
        tipo: "passos",
        titulo: "Encerrar e comunicar a baixa",
        passos: [
          "No menu lateral, clique em **RT** e, na **Lista**, localize a RT.",
          "No fim da linha, clique no menu **⋮** (“Mais detalhes”) e escolha **Encerrar RT** (o item em vermelho).",
          "Confirme a pergunta “Encerrar a RT da [empresa]? Ela sai das RTs ativas e fica o alerta para comunicar o CRQ.”",
          "Aparece o aviso “RT encerrada. Comunique o CRQ.” e abre a janela **Comunicação ao CRQ** já com **Encerramento da responsabilidade técnica**.",
          "Confira a **Data do encerramento** (começa em hoje), revise o texto e clique em **Copiar texto** (ou **Imprimir**). Envie pelo canal do seu CRQ.",
          "Digite o **Número do protocolo (opcional)** e clique em **Marcar como comunicada**.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Encerrando a RT da BioLab Análises",
        texto:
          "O contrato com a BioLab Análises terminou. Em **RT**, você abre o ⋮ da linha e clica em **Encerrar RT**; confirma. A RT TRT-2026-0182 passa a **Cancelada**, o contador do menu cai de 3/6 para 2/6 e o cartão vai para a coluna **Comunicar encerramento** do quadro. Na janela que abriu, você mantém a data de hoje no campo **Data do encerramento**, envia o texto pelo serviço online do CRQ-IV, recebe o protocolo 2026/004512, digita no campo e clica em **Marcar como comunicada**. O cartão vai para **Encerramento comunicado** e o registro, com o protocolo, aparece no **Diário técnico**.",
      },
      {
        tipo: "tela",
        imagem: "rts-menu",
        legenda: "O menu ⋮ da RT. Olhe o item Encerrar RT, em vermelho, no fim da lista. Numa RT já encerrada, no lugar dele aparecem os itens de desfazer.",
      },
      {
        tipo: "texto",
        texto:
          "**Pelo Quadro do CRQ** também dá para encerrar: arraste o cartão para a coluna **Comunicar encerramento** (ou use o menu ⋮ do cartão, **Mover para “Comunicar encerramento”**). A plataforma pergunta se quer encerrar e, ao confirmar, move o cartão sem abrir a janela de comunicação: depois, clique em **Comunicar ao CRQ** no próprio cartão.",
      },
      {
        tipo: "passos",
        titulo: "Desfazer o encerramento (encerrei por engano)",
        passos: [
          "Na **Lista**, abra o menu ⋮ da RT encerrada e clique em **Desfazer encerramento**. (No quadro, arraste o cartão de **Comunicar encerramento** de volta para **Início comunicado** ou **Comunicar início**.)",
          "Confirme a pergunta “Desfazer o encerramento da RT da [empresa]? Ela volta para as RTs em vigor e o alerta de comunicar o encerramento é fechado.”",
          "Aparece “Encerramento desfeito: a RT voltou como Ativa.” (ou “como Pendente”, se o início nunca tinha sido comunicado). Um registro automático vai para o **Diário técnico**.",
        ],
      },
      {
        tipo: "atencao",
        texto: "**Desfazer encerramento** só existe enquanto o CRQ **não** foi avisado da baixa. Depois de **Marcar como comunicada** no encerramento, a RT não volta mais: o aviso é “O encerramento já foi comunicado ao CRQ: para assumir a empresa de novo, cadastre uma nova RT.”",
      },
      {
        tipo: "atencao",
        texto: "Ao desfazer um encerramento, a RT volta a contar nas 6 empresas que o CRQ permite. Se você já estiver no máximo, a plataforma recusa e mostra a mensagem do CRQ: encerre outra RT antes.",
      },
      {
        tipo: "texto",
        texto:
          "**Vencimento.** A **Data de vigência** que você informou no cadastro alimenta o cartão **Vencem em 30 dias** e o painel **Próximos vencimentos**, no Dashboard, que mostram quantos dias faltam. Se você conectou a Google Agenda em **Perfil e configurações**, os vencimentos também viram lembretes na agenda. A data de vigência chegando não encerra a RT sozinha: se o vínculo terminar, encerre e comunique. Se ele for renovado, atualize a data em **Editar RT**.",
      },
    ],
    perguntas: [
      {
        pergunta: "Encerrar a RT apaga o histórico?",
        resposta: "Não. A RT continua na lista (filtro **Todas**) com o status **Cancelada**, e os registros do diário técnico ficam como estão.",
      },
      {
        pergunta: "Encerrei a RT errada. Dá para voltar?",
        resposta: "Dá, se o CRQ ainda não foi avisado da baixa: menu ⋮ da RT, **Desfazer encerramento**. Se você já marcou o encerramento como comunicado, a RT não volta: cadastre uma nova RT para a empresa.",
      },
      {
        pergunta: "A vaga nas 6 empresas do CRQ é liberada?",
        resposta: "Sim, assim que a RT é encerrada. O contador ao lado de **RT** no menu lateral diminui na hora.",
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
        ],
      },
      {
        tipo: "texto",
        texto:
          "Os alertas são do escritório: se alguém da equipe marcar como lido, o alerta fica lido para todos. Os vencimentos de vigência não geram alerta no sininho: você os acompanha no **Dashboard** (**Vencem em 30 dias** e **Próximos vencimentos**) e, se quiser, nos lembretes da Google Agenda.",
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
        resposta: "O painel mostra os alertas no sino e na página Alertas. Para lembretes fora do painel, conecte a Google Agenda em **Perfil e configurações**: os vencimentos de RT e os honorários viram eventos na sua agenda.",
      },
      {
        pergunta: "Meu colega marcou como lido e eu não vi. Como acompanho?",
        resposta: "Os alertas são do escritório e o estado de lido vale para todos. Para saber o que está pendente de comunicação ao CRQ, olhe o **Quadro do CRQ** ou o cartão **Comunicação ao CRQ** do Dashboard, que mostram a situação real de cada RT.",
      },
    ],
  },
];
