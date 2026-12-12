// Central de Ajuda: rotina técnica (diário, conformidade, POPs, radar) e sua conta (perfil, equipe, assinatura, privacidade).
// Fonte da verdade é o código: textos de tela e mensagens vêm de src/components e src/App.tsx.
import type { Topico } from "./tipos";

export const TOPICOS_ROTINA_CONTA: Topico[] = [
  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "agenda",
    grupo: "rotina",
    titulo: "Diário e agenda: compromissos e prazos no calendário",
    resumo:
      "O calendário do escritório: as suas visitas, reuniões e treinamentos, os prazos dos serviços e das RTs, os honorários a receber e o que já foi registrado no diário. Use para planejar a semana e não perder prazo.",
    pagina: "agenda",
    palavras: [
      "agenda",
      "calendário",
      "compromisso",
      "visita",
      "reunião",
      "treinamento",
      "lembrete",
      "prazo",
      "vencimento",
      "semana",
      "mês",
      "lista",
      "dia",
      "arrastar",
      "mudar prazo",
      "marcar como feito",
      "cancelar compromisso",
      "vários dias",
      "plantão",
      "registrar no diário",
      "programação",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Em **Diário e agenda** ficam, num só lugar, o que você marcou para fazer e o que já fez. Logo abaixo do título há duas abas: **Agenda** e **Diário técnico**. A aba **Agenda** mostra o calendário (o endereço é /agenda), com as visões **Semana**, **Mês** e **Lista** à direita, acima do calendário; ela volta à última visão que você usou. A aba **Diário técnico** mostra a linha do tempo dos registros (o endereço é /diario). No celular aparece também a visão **Dia**, que é a que abre primeiro.",
      },
      { tipo: "tela", imagem: "agenda-semana", legenda: "Visão Semana: no alto, as setas e o botão Hoje para andar no calendário, o período mostrado e, à direita, as visões Semana, Mês e Lista; acima, as abas Agenda e Diário técnico. Os prazos ficam na faixa Dia todo; os compromissos, no horário. Abaixo do calendário, a legenda das cores." },
      {
        tipo: "dica",
        texto:
          "Quer ser avisado perto da hora? Clique no sino ao lado de **Novo compromisso** (ou vá em **Perfil e configurações**, painel **Notificações**) para ativar os avisos no celular e no computador. Veja o assunto **Notificações**.",
      },
      {
        tipo: "passos",
        titulo: "Como abrir e andar no calendário",
        passos: [
          "No menu lateral, clique em **Diário e agenda**. Abre a visão **Semana** (no celular, **Dia**).",
          "No alto da página, clique em **Semana**, **Mês** ou **Lista** para trocar a forma de ver. A escolha fica no endereço (por exemplo, /agenda?visao=mes), então dá para salvar nos favoritos.",
          "Use a seta para a esquerda (**Período anterior**) e a seta para a direita (**Próximo período**) para andar uma semana, um mês ou um dia, conforme a visão. Clique em **Hoje** para voltar ao dia atual.",
          "Clique em qualquer item do calendário para abrir os detalhes dele, com as ações (por exemplo, **Abrir o serviço** ou **Marcar como feito**).",
          "Para ver os registros do diário em linha do tempo, clique em **Diário técnico**.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que aparece no calendário (legenda)",
        colunas: ["Cor da legenda", "O que é", "Exemplo"],
        linhas: [
          ["Compromisso", "Visita, reunião, treinamento ou outro compromisso marcado em **Novo compromisso**. Fica no horário marcado (ou na faixa **Dia todo**).", "Visita técnica mensal à BioLab, 09:00 – 11:00"],
          ["Prazo de etapa", "O prazo de uma etapa ainda não concluída de um serviço ativo.", "Redigir o parecer (Parecer técnico: linha de perfumes Essenza)"],
          ["Prazo do serviço", "O prazo de entrega de um serviço não recorrente ativo.", "Licença sanitária: Transportadora Rota Sul"],
          ["Fim de contrato", "O dia em que termina um serviço recorrente que tem data de término.", "Consultoria ambiental mensal"],
          ["Vigência da RT", "O dia em que vence o documento de uma RT ativa ou pendente.", "Vence a ART da BioLab Análises"],
          ["Comunicação ao CRQ", "A comunicação de início ou de encerramento da RT que ainda não foi feita. Se o prazo de 24 horas já passou, aparece no dia de hoje, marcada como vencida.", "Comunicar o início da RT ao CRQ"],
          ["Validade de proposta", "O último dia de validade de uma proposta comercial ainda em aberto.", "AFE Anvisa: Limpa Bem"],
          ["Honorário a receber", "O vencimento de um honorário que você lançou no Financeiro e ainda não recebeu.", "BioLab Análises, R$ 1.800,00"],
          ["Carnê-leão", "O último dia útil do mês, prazo do DARF. Só para quem escolheu “No meu CPF” em **Perfil e configurações**.", "31/12/2026"],
          ["Registro do diário", "Cada ação registrada no Diário técnico, no dia em que foi feita.", "Visita técnica na BioLab Análises"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Como marcar um compromisso",
        passos: [
          "Em **Diário e agenda**, à direita do título da página, clique em **Novo compromisso** (no celular, **Novo**). Abre a janela **Novo compromisso**. Atalho: na visão **Semana** ou **Dia**, clique num horário vazio do calendário e a janela já abre com o dia e a hora.",
          "Preencha os campos (veja a tabela abaixo). Só **Título**, **Dia** e o horário são obrigatórios.",
          "Em **Lembretes**, marque quando quer ser avisado. Os lembretes chegam pela sua Google Agenda, se ela estiver conectada.",
          "Clique em **Salvar compromisso**. Aparece o aviso “Compromisso criado.” e o calendário vai para o dia do compromisso.",
        ],
      },
      { tipo: "tela", imagem: "novo-compromisso", legenda: "Janela Novo compromisso: título, tipo, cliente, serviço do cliente, dia, até o dia, a caixa Dia inteiro, início e fim, local, observações e os lembretes." },
      {
        tipo: "tabela",
        titulo: "Campos da janela Novo compromisso",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Título", "O que vai acontecer, em poucas palavras. De 2 a 160 letras.", "Visita técnica mensal à BioLab"],
          ["Tipo", "Visita técnica, Reunião, Treinamento ou Outro.", "Visita técnica"],
          ["Cliente", "O cliente do compromisso, ou **Sem cliente** (por exemplo, um curso que você vai fazer).", "BioLab Análises"],
          ["Serviço do cliente", "Um serviço ativo ou uma proposta do cliente escolhido, ou **Nenhum serviço**. Só abre depois de escolher o cliente.", "Licença sanitária"],
          ["Dia", "O dia em que o compromisso começa.", "14/12/2026"],
          ["Até o dia", "O dia em que termina. Já vem igual ao **Dia**; mude só quando o compromisso dura vários dias ou passa da meia-noite. Se você mudar o **Dia**, o **Até o dia** anda junto.", "16/12/2026 (um treinamento de três dias)"],
          ["Dia inteiro", "Marque quando não há horário (por exemplo, uma inspeção que pode ser a qualquer hora). Os campos **Início** e **Fim** somem.", "Desmarcado"],
          ["Início e Fim", "O horário, no fuso de Brasília. O fim não pode ser antes do início (pode ser igual, para um lembrete pontual). Num compromisso de um dia só, ao mudar o início o fim vai para uma hora depois se ficar antes. Num plantão das 22:00 às 06:00, ponha no **Até o dia** o dia seguinte.", "09:00 e 11:00"],
          ["Local", "Endereço, sala ou Online. Até 200 letras.", "Rua das Acácias, 120, Campinas"],
          ["Observações", "O que levar, com quem falar. Até 2.000 letras. Vai para o texto do diário se você registrar o compromisso depois.", "Levar o checklist de reagentes e falar com a gerente do laboratório"],
          ["Lembretes", "**Na hora**, **15 min antes**, **1 hora antes** e **1 dia antes**. Pode marcar mais de um ou nenhum. Já vêm marcados 1 dia e 1 hora antes.", "1 dia antes e 1 hora antes"],
        ],
      },
      { tipo: "tela", imagem: "agenda-detalhes", legenda: "Detalhes de um compromisso: quando, cliente, local, status e lembretes, com os botões Registrar no diário, Marcar como feito, Editar e Cancelar compromisso." },
      {
        tipo: "tabela",
        titulo: "O que fazer com um compromisso (clique nele no calendário)",
        colunas: ["Botão", "O que acontece", "Aviso que aparece"],
        linhas: [
          ["Registrar no diário", "Abre a janela **Registrar ação técnica** já preenchida com o cliente, o serviço, a categoria (visita técnica vira **Visita técnica**, treinamento vira **Orientação**) e o texto do compromisso. Complete com o que aconteceu e clique em **Salvar no diário**. O compromisso fica ligado ao registro e marcado como feito.", "“Ação registrada no diário e compromisso marcado como feito.”"],
          ["Marcar como feito", "Muda o status para **Feito**, sem registro no diário. O compromisso continua no calendário, riscado.", "“Compromisso marcado como feito.”"],
          ["Editar", "Abre a janela **Editar compromisso**. Mude o que precisar e clique em **Salvar alterações**.", "“Compromisso atualizado.”"],
          ["Abrir o serviço ou Abrir o cliente", "Abre a ficha do serviço (ou do cliente) do compromisso.", ""],
          ["Cancelar compromisso", "Pede confirmação (**Cancelar o compromisso?**). Ao confirmar, ele sai do calendário e da sua Google Agenda.", "“Compromisso cancelado.”"],
        ],
      },
      { tipo: "tela", imagem: "agenda-lista", legenda: "Visão Lista: os próximos 30 dias, agrupados por dia, com o horário, a cor do tipo e o menu ⋮ em cada linha." },
      {
        tipo: "texto",
        texto:
          "Na visão **Lista**, cada linha tem o menu ⋮ (**Mais detalhes**) com as mesmas ações do painel de detalhes. A lista mostra 30 dias a partir do dia escolhido; use as setas para ver os 30 seguintes.",
      },
      {
        tipo: "passos",
        titulo: "Mudar a data arrastando (no computador)",
        passos: [
          "Na visão **Semana** ou **Mês**, clique no compromisso ou no prazo e, sem soltar, arraste até o novo dia (na Semana, também até o novo horário).",
          "**Compromisso:** muda na hora. Embaixo, no centro da tela, aparece “Compromisso movido para …” com o botão **Desfazer**, por alguns segundos.",
          "**Prazo de etapa** ou **Prazo do serviço:** abre a confirmação (por exemplo, **Mudar o prazo da etapa para 16/12/2026?**). Clique em **Mudar prazo**. A mudança é registrada no histórico do serviço, com a data antiga e a nova.",
        ],
      },
      {
        tipo: "atencao",
        texto:
          "Os outros itens (vigência da RT, comunicação ao CRQ, fim de contrato, validade de proposta, honorário, carnê-leão e registros do diário) não podem ser arrastados: mude na ficha do serviço, da RT ou no Financeiro. No celular não há arraste: toque no item e use **Editar** ou **Abrir o serviço**.",
      },
      {
        tipo: "exemplo",
        titulo: "A semana da Mariana",
        texto:
          "Na sexta-feira, Mariana abre **Diário e agenda** e vê na Semana a visita à BioLab no sábado de manhã. Ela clica na seta **Próximo período** e, na faixa Dia todo da segunda, vê o prazo da etapa “Redigir o parecer”, do parecer da linha de perfumes Essenza. Como precisa de mais dois dias, arrasta o prazo para quarta e confirma em **Mudar prazo**. Depois da visita de sábado, clica no compromisso, em **Registrar no diário**, completa o texto com o que viu e salva: a visita fica no diário e o compromisso, como feito.",
      },
      {
        tipo: "dica",
        texto:
          "Com a **Google Agenda** conectada (em **Perfil e configurações**), os compromissos e os prazos vão para a agenda RTQuímico do seu Google, com os lembretes, e o que você muda lá volta para cá: compromissos (criar, mudar e apagar, que aqui vira **Cancelado**) e a data do **Prazo da etapa** e do **Prazo do serviço** (com registro no histórico do serviço). Os demais prazos só mudam aqui. Ao abrir esta página, o RTQuímico confere o Google; se algo mudou, aparece o aviso “Agenda atualizada com o Google: 2 mudanças.”",
      },
    ],
    perguntas: [
      {
        pergunta: "Quem vê os meus compromissos?",
        resposta:
          "Toda a equipe do escritório vê os compromissos de todos no calendário. Só quem criou o compromisso ou o titular do escritório podem editar, marcar como feito, cancelar ou arrastar. Para os outros, o painel de detalhes mostra o **Responsável**.",
      },
      {
        pergunta: "Cancelei um compromisso sem querer. Dá para voltar?",
        resposta:
          "Não. O compromisso cancelado sai do calendário. Clique em **Novo compromisso** e marque de novo.",
      },
      {
        pergunta: "Apaguei sem querer um compromisso na Google Agenda. Ele volta?",
        resposta:
          "Volta. Clique em **Desfazer** no Google logo depois de apagar: o evento reaparece e, na próxima leitura do Google, o compromisso volta como **Agendado** no RTQuímico, com o horário que tinha.",
      },
      {
        pergunta: "Arrastei um prazo para o dia errado. Como desfaço?",
        resposta:
          "Arraste de novo para o dia certo e confirme. As duas mudanças ficam registradas no histórico do serviço.",
      },
      {
        pergunta: "Mudei um compromisso no Google Agenda. Quando aparece aqui?",
        resposta:
          "Em poucos instantes, ou ao abrir **Diário e agenda**, ou ao clicar em **Atualizar agora** no painel **Google Agenda** de **Perfil e configurações**. Sem isso, o RTQuímico confere o Google sozinho a cada 10 minutos. Vale só para a agenda **RTQuímico** do seu Google; as suas outras agendas não entram.",
      },
      {
        pergunta: "Apaguei um prazo no Google e ele voltou. Por quê?",
        resposta:
          "Prazos não se apagam pelo Google. No **Prazo da etapa** e no **Prazo do serviço** você pode mudar a data lá; os demais (vencimento de RT, comunicação ao CRQ, honorários, validade de proposta, carnê-leão e fim de contrato) só mudam aqui no RTQuímico, e o Google volta a mostrar como está aqui.",
      },
    ],
  },
  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "diario",
    grupo: "rotina",
    titulo: "Diário técnico: registrar o que você fez",
    resumo:
      "O diário é o seu livro de ocorrências digital: cada visita, coleta, análise, laudo ou orientação fica registrada com data e empresa. Use depois de cada atendimento.",
    pagina: "acoes",
    palavras: [
      "livro de ocorrências",
      "ocorrência",
      "registro",
      "visita",
      "relatório",
      "pdf",
      "evidência",
      "anexo",
      "foto",
      "ia",
      "inteligência artificial",
      "redigir",
      "histórico",
      "ação técnica",
      "fiscalização",
      "redigir com ia",
      "botão desabilitado",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O **Diário técnico** guarda a prova de que você atuou na empresa: o que foi feito, quando e com que orientação. Em caso de fiscalização ou dúvida do cliente, é ele que mostra a sua diligência. Registre no mesmo dia, enquanto você ainda lembra dos detalhes.",
      },
      { tipo: "tela", imagem: "diario", legenda: "Linha do tempo do diário: cada cartão mostra a categoria, a data, a empresa e o texto. À direita, o botão para exportar o relatório e o contador dos últimos 30 dias." },
      {
        tipo: "passos",
        titulo: "Como registrar uma ação",
        passos: [
          "No menu lateral, clique em **Diário e agenda** e, no alto da página, em **Diário técnico** (o endereço muda para /diario).",
          "À direita do título da página, clique em **Registrar ação** (no celular, **Registrar**; há também um botão largo logo abaixo da busca). Abre a janela **Registrar ação técnica**. Se a ação veio de um compromisso marcado no calendário, prefira clicar no compromisso e em **Registrar no diário**: a janela já vem preenchida.",
          "Em **Cliente**, escolha o cliente atendido. A lista mostra os seus clientes ativos (cadastre em **Clientes** ou, para uma RT, em **Serviços › Novo serviço › Responsabilidade técnica (RT)**).",
          "Em **Sobre**, diga a que o registro se refere: a RT do cliente (“RT: <documento>”), um serviço dele (“Serviço: <nome>”) ou **Só o cliente (sem serviço)**.",
          "Em **Categoria**, escolha o tipo da ação (veja a tabela abaixo).",
          "Em **Data da atuação**, confira quando a ação aconteceu. Já vem com a data e a hora de agora; se a visita foi ontem, troque para o dia e a hora dela. Data no futuro não é aceita.",
          "Em **Descrição da ação**, escreva o que foi realizado, as orientações dadas e as decisões tomadas. Pode ser em tópicos.",
          "Se quiser, anexe fotos ou documentos clicando em **Adicionar fotos ou documentos**.",
          "Releia tudo. Depois de salvo, não dá para mudar (se errar, você acrescenta uma correção).",
          "Clique em **Salvar no diário**. Aparece o aviso “Ação técnica registrada no diário.” e o registro entra na linha do tempo, no dia da atuação.",
        ],
      },
      { tipo: "tela", imagem: "registrar-acao", legenda: "Janela Registrar ação técnica: cliente, a que o registro se refere, categoria, data da atuação, descrição, o botão Redigir com IA, a área de anexos e o aviso de que o registro é definitivo." },
      {
        tipo: "tabela",
        titulo: "Campos da janela Registrar ação técnica",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Cliente", "O cliente em que você atuou. Vem da lista dos seus clientes ativos.", "BioLab Análises"],
          ["Sobre", "A RT do cliente, um dos serviços ativos dele ou **Só o cliente (sem serviço)**. O registro aparece no histórico do cliente e, se escolher um serviço, também no histórico do serviço.", "RT: TRT TRT-2026-0182"],
          ["Categoria", "Visita técnica, Coleta, Análise, Laudo, Orientação ou Outro. Escolha a que melhor descreve o que foi feito.", "Visita técnica"],
          ["Data da atuação", "Dia e hora em que a ação aconteceu. Vem preenchida com agora; troque se foi antes. Não aceita data no futuro. Vindo de um compromisso da agenda que já começou, vem com a data e a hora dele.", "11/12/2026 14:30"],
          ["Descrição da ação", "O que foi feito, o que você orientou e o que ficou decidido. Seja objetivo: data, local, o que viu e o que pediu para a empresa fazer.", "Vistoria na sala de preparo de amostras. Constatada falta de etiqueta de validade em 3 reagentes. Orientei a identificar todos até sexta-feira."],
          ["Adicionar fotos ou documentos", "Evidências da ação. Aceita PDF, JPG ou PNG, até 10 MB cada, no máximo 10 arquivos. Para tirar um arquivo antes de salvar, clique em **Remover** ao lado dele.", "foto-reagentes.jpg, laudo-agua-maio.pdf"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "O registro guarda **duas datas**. A **data da atuação** é a que você escolhe: quando a visita, a coleta ou a orientação aconteceu. A data em que você **registrou** é colocada pela plataforma na hora em que você salva, e ninguém muda. Quando as duas caem em dias diferentes, o cartão e o relatório mostram também “Registrado em <data e hora>”. Registrar no mesmo dia continua sendo o melhor: dá mais força ao registro como prova.",
      },
      {
        tipo: "tabela",
        titulo: "Quando usar cada categoria",
        colunas: ["Categoria", "Use quando", "Exemplo"],
        linhas: [
          ["Visita técnica", "Você foi até a empresa vistoriar ou acompanhar a operação.", "Visita mensal ao laboratório da BioLab Análises"],
          ["Coleta", "Você coletou amostras ou orientou a coleta.", "Coleta de efluente na saída da ETE da Aqua Pura Ambiental"],
          ["Análise", "Você analisou resultados ou conferiu laudos de terceiros.", "Conferência dos resultados de pH e cloro residual do mês"],
          ["Laudo", "Você emitiu ou assinou um laudo ou parecer.", "Laudo de potabilidade da água do reservatório"],
          ["Orientação", "Você orientou a equipe ou a diretoria da empresa.", "Treinamento da equipe sobre descarte de resíduos químicos"],
          ["Outro", "Não se encaixa nas anteriores.", "Reunião com a diretoria sobre renovação de licença"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Registro preenchido pela Mariana Tavares",
        texto:
          "Empresa: Aqua Pura Ambiental. Categoria: Coleta. Descrição: “Coleta de amostra de água tratada no ponto de saída da ETA, às 9h. Medi pH 7,2 e cloro residual livre 1,1 mg/L, dentro do padrão. Orientei o operador a registrar a medição a cada 2 horas na planilha de controle.” Anexo: foto-ponto-coleta.jpg. Clique em Salvar no diário.",
      },
      {
        tipo: "passos",
        titulo: "Como usar o botão Redigir com IA",
        passos: [
          "Na janela **Registrar ação técnica**, escolha o **Cliente** e a **Categoria**.",
          "Em **Descrição da ação**, escreva a sua anotação solta, do jeito que vier: frases curtas, tópicos, abreviações. Precisa ter pelo menos 10 letras.",
          "Enquanto falta algo, o botão **Redigir com IA** fica desabilitado (cinza) e uma dica logo ao lado diz o quê: “Escolha o cliente para a IA redigir.” ou “Escreva a anotação (pelo menos 10 letras) e a IA transforma no registro.”. Quando a dica some, o botão está liberado.",
          "Clique em **Redigir com IA**. O botão muda para “Redigindo...” por alguns segundos.",
          "O texto da caixa é trocado por uma versão formal, e a categoria pode mudar para a que a IA achou mais adequada. Leia o aviso “Rascunho da IA: revise antes de salvar” e as observações que vierem abaixo dele.",
          "Corrija o que for preciso na própria caixa. Se não gostou, clique em **Voltar ao meu texto** para recuperar o que você escreveu, ou em **Redigir de novo**.",
          "Quando estiver correto, clique em **Salvar no diário**.",
        ],
      },
      {
        tipo: "atencao",
        texto:
          "A IA só organiza o que você escreveu e pode errar. O registro é seu e vale como prova da sua atuação: confira se ela não acrescentou nada que você não fez nem constatou. Você responde pelo texto salvo.",
      },
      {
        tipo: "dica",
        texto:
          "Debaixo do botão aparece “N rascunhos restantes este mês”. O limite é por pessoa e vale para a IA do diário, dos POPs e do radar somados. Pedidos que dão erro não gastam o limite. Para a IA, vão apenas o texto que você escreveu, a categoria e o nome da empresa: o seu nome, e-mail e CPF não vão. Evite colocar CPF ou dados pessoais de terceiros no texto.",
      },
      {
        tipo: "atencao",
        texto:
          "Depois de salvo, o registro do diário não pode ser alterado nem apagado: não existe botão de editar ou excluir. É assim de propósito. O diário vale como prova da sua atuação, e um registro que pudesse ser reescrito depois perderia esse valor. Se errou algo, acrescente uma correção (veja abaixo): o original continua como estava e a correção fica logo abaixo dele.",
      },
      {
        tipo: "passos",
        titulo: "Como acrescentar uma correção",
        passos: [
          "Em **Diário técnico**, ache o registro errado na linha do tempo.",
          "No cartão do registro, ao lado da data, clique no botão **⋮** (Mais detalhes) e em **Acrescentar correção**.",
          "A janela **Acrescentar correção** mostra o registro original em cima. Em **Correção**, escreva o que estava errado ou faltou e o que vale. Exemplo: “A DBO certa é 28 mg/L, não 38 mg/L: copiei a linha errada do laudo.”",
          "Se quiser, anexe fotos ou documentos (por exemplo, a foto que faltou).",
          "Clique em **Salvar correção**. Aparece o aviso “Correção registrada no diário. O registro original continua como estava.”",
          "A correção aparece logo abaixo do original, com o título “Correção do registro de <data>” e a data e a hora em que você a fez. Ela também sai no relatório em PDF, junto do original, e também não pode ser alterada nem apagada.",
        ],
      },
      { tipo: "tela", imagem: "acrescentar-correcao", legenda: "Janela Acrescentar correção: o registro original em cima, o campo Correção, a área de anexos e o aviso de que a correção também é definitiva." },
      {
        tipo: "texto",
        texto:
          "**Registros automáticos.** Algumas coisas a plataforma anota no diário sozinha, na categoria **Outro**, para você não precisar lembrar: (1) quando você marca uma comunicação ao CRQ como feita, entra “Comunicação de início da responsabilidade técnica (TRT número) enviada ao CRQ-IV, protocolo ...”, ou o mesmo para o encerramento; (2) quando você muda dados de uma RT cuja comunicação de início já foi feita (empresa, CNPJ, tipo ou número do documento, regional, datas), entra um registro com o valor antes e depois; mudar só as observações não entra; (3) quando você desfaz o encerramento de uma RT, entra o registro de que ela foi encerrada por engano. Esses registros também não podem ser apagados.",
      },
      {
        tipo: "passos",
        titulo: "Como achar registros antigos e gerar o relatório em PDF",
        passos: [
          "Em **Diário técnico**, use o campo **Buscar no diário...** para procurar por empresa, categoria ou palavra do texto.",
          "Em **Período**, escolha **Últimos 30 dias**, **Últimos 90 dias**, **Últimos 12 meses** ou **Todo o histórico**.",
          "No cartão à direita (**Seu histórico técnico é sua proteção**), clique em **Exportar relatório (PDF)**. O botão fica desativado se não houver registros no filtro.",
          "Abre uma nova aba com a janela de impressão. Em **Destino**, escolha **Salvar como PDF** (ou a sua impressora).",
        ],
      },
      {
        tipo: "texto",
        texto:
          "O relatório sai com o seu nome e o número do CRQ, o período, a quantidade de registros e a data de emissão. Depois vêm os registros, um por um, com data, empresa, categoria, texto e o nome dos arquivos anexados; quando o registro tem correção, ela vem logo abaixo dele, com a data em que foi feita. As imagens e os PDFs anexados não vão dentro do relatório: só os nomes. Para ver um anexo, clique no nome do arquivo no cartão do registro (ele abre em outra aba).",
      },
      {
        tipo: "dica",
        texto:
          "Antes de exportar, preencha o seu número do CRQ em **Perfil e configurações**. Sem ele, o cabeçalho do relatório sai sem o CRQ. O contador “ações registradas nos últimos 30 dias” mostra a sua constância de registro.",
      },
    ],
    perguntas: [
      {
        pergunta: "Registrei uma ação com erro. Como corrijo?",
        resposta:
          "Não dá para editar nem apagar um registro salvo. No cartão do registro, clique em **⋮** › **Acrescentar correção**, escreva o que vale e clique em **Salvar correção**. A correção fica logo abaixo do original, os dois ficam no histórico e no relatório, e isso mostra transparência.",
      },
      {
        pergunta: "Posso registrar uma visita que fiz ontem?",
        resposta:
          "Sim. Na janela **Registrar ação técnica**, troque a **Data da atuação** para o dia e a hora da visita. O registro entra na linha do tempo nesse dia e mostra também “Registrado em” com a data e a hora em que você salvou, que a plataforma grava sozinha. Só não dá para escolher uma data no futuro.",
      },
      {
        pergunta: "A janela diz “Cadastre uma RT primeiro”. O que faço?",
        resposta:
          "O diário sempre se liga a um cliente. Cadastre o cliente em **Clientes** › **Novo cliente** ou, se for uma RT, em **Serviços** › **Novo serviço** › **Responsabilidade técnica (RT)** (deixe **Empresa nova** e o cliente é criado pelo CNPJ). Depois volte ao diário.",
      },
      {
        pergunta: "O botão Redigir com IA está cinza e não clica. Por quê?",
        resposta:
          "Falta escolher o cliente ou escrever a anotação: o botão só libera com o **Cliente** escolhido e pelo menos 10 letras em **Descrição da ação**. A dica ao lado do botão diz o que falta.",
      },
      {
        pergunta: "Apareceu “Você usou todos os pedidos à IA deste mês” ou “Muitos pedidos seguidos”. E agora?",
        resposta:
          "Você pode escrever o registro à mão normalmente: a IA é opcional. Se for o limite por minuto, espere um minuto e tente de novo. O limite mensal volta no mês seguinte.",
      },
      {
        pergunta: "Colegas da equipe veem os meus registros?",
        resposta:
          "O diário é do escritório: quem faz parte da equipe vê os registros das empresas do escritório. A tela não mostra quem escreveu cada registro, então, se vocês dividem as empresas, vale iniciar o texto com o nome de quem atendeu.",
      },
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "conformidade",
    grupo: "rotina",
    titulo: "Conformidade: revisar cada empresa",
    resumo:
      "Uma lista de verificação por RT, na ficha do serviço, para conferir se documentos, POPs e comunicações estão em dia. A porcentagem salva fica na ficha do serviço.",
    pagina: "rts",
    palavras: [
      "checklist",
      "ficha do serviço",
      "responsabilidade técnica",
      "lista de verificação",
      "revisão",
      "auditoria",
      "porcentagem",
      "percentual",
      "conforme",
      "pendência",
      "item próprio",
      "fiscalização",
      "FISPQ",
      "alvará",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "A **Conformidade** é a sua revisão periódica de cada empresa com RT. Ela fica na **ficha do serviço da RT**, num bloco chamado **Conformidade**, depois dos painéis **Responsabilidade técnica** e **Comunicação ao CRQ** (não há item próprio no menu lateral nem página separada). Você marca o que está em dia, acrescenta exigências próprias e salva. O resultado vira uma porcentagem que mostra, de relance, se a empresa precisa de atenção.",
      },
      { tipo: "tela", imagem: "conformidade", legenda: "O bloco Conformidade na ficha do serviço da RT: o anel com a porcentagem, a lista de itens com a caixa de marcar e o campo para acrescentar item." },
      {
        tipo: "passos",
        titulo: "Como fazer a revisão de uma empresa",
        passos: [
          "No menu lateral, clique em **Serviços** e, na lista, clique na linha da RT da empresa para abrir a ficha do serviço. (Para ver só as RTs, escolha **Responsabilidade técnica** em **Todos os tipos**.)",
          "Role até o bloco **Conformidade**, depois dos painéis **Responsabilidade técnica** e **Comunicação ao CRQ**. Ele mostra o anel com a porcentagem, a leitura (“Tudo em dia”, “Ótimo andamento” ou “Precisa de atenção”) e a data da última revisão salva. Se a RT foi encerrada, o bloco não aparece.",
          "Em **Itens da revisão**, marque a caixa de cada item que está em dia. Os que não estão marcados ficam com a etiqueta **Pendente**.",
          "Se a empresa tem uma exigência própria, escreva no campo **Acrescentar item (ex.: Licença da CETESB)** e clique em **Acrescentar**. O item novo entra desmarcado, com a marca “item seu”.",
          "Clique em **Salvar revisão**. Aparece o aviso “Revisão da (empresa) salva: N% conforme.”",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Itens que já vêm na revisão",
        colunas: ["Item", "O que conferir", "Exemplo"],
        linhas: [
          ["Documento de RT (TRT, ART ou CRT) vigente e assinado", "O documento está dentro da vigência e assinado por você e pela empresa.", "TRT-2026-0182 válida até 30/04/2027"],
          ["Comunicação ao CRQ protocolada", "Você comunicou o início ao CRQ e guardou o protocolo.", "Protocolo 2026/123456 no CRQ-IV"],
          ["Documentos cadastrais da empresa (CNPJ, alvará e licenças)", "Cartão CNPJ, alvará de funcionamento e licenças ambientais ou sanitárias em dia.", "Alvará e licença de operação da Aqua Pura Ambiental"],
          ["FISPQs dos produtos disponíveis para a equipe", "Cada produto químico tem a ficha de segurança acessível a quem manuseia.", "Pasta de FISPQs no laboratório da BioLab Análises"],
          ["POPs disponíveis e revisados", "Os procedimentos operacionais existem, estão ao alcance da equipe e revisados.", "POP de descarte de resíduos, revisado em novembro"],
          ["Livro de ocorrências ou diário técnico atualizado", "Os atendimentos recentes estão registrados no Diário técnico.", "Último registro há menos de 30 dias"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**O percentual.** É a quantidade de itens marcados dividida pelo total, arredondada. Ao lado do anel aparece a leitura: “Tudo em dia” (100%), “Ótimo andamento” (80% ou mais) ou “Precisa de atenção” (abaixo de 80%). Embaixo, a data da última revisão salva, ou “Esta empresa ainda não tem revisão salva.”",
      },
      {
        tipo: "texto",
        texto:
          "Quando você clica em **Salvar revisão**, a porcentagem fica guardada na ficha do serviço da RT: ao abrir a ficha de novo, o bloco **Conformidade** mostra o mesmo resultado e a data da revisão (antes da primeira revisão, aparece “Esta empresa ainda não tem revisão salva.”). Cada RT tem a sua revisão própria, e o escritório todo vê a mesma.",
      },
      {
        tipo: "exemplo",
        titulo: "Revisão da BioLab Análises",
        texto:
          "A Mariana abre a ficha do serviço da RT da BioLab Análises, em **Serviços**, e vai ao bloco **Conformidade**. Marca o TRT vigente, a comunicação ao CRQ e os documentos da empresa (3 de 6 itens). Acrescenta o item “Certificado de calibração das balanças” e marca como em dia (4 de 7). Clica em Salvar revisão: “Revisão da BioLab Análises salva: 57% conforme.” O anel mostra 57% e a leitura “Precisa de atenção”. Na semana seguinte ela marca FISPQs e POPs, salva de novo e chega a 86%, “Ótimo andamento”.",
      },
      {
        tipo: "atencao",
        texto:
          "As marcações só valem depois de **Salvar revisão**. Se você sair da ficha antes de salvar, o que marcou se perde. Um item acrescentado também não tem botão para remover: pense bem no nome antes de acrescentar.",
      },
      {
        tipo: "dica",
        texto:
          "No cartão **Como revisar**, à direita, aparece quantos itens faltam na empresa. Use uma revisão por mês e aproveite para registrar no Diário técnico o que você corrigiu.",
      },
    ],
    perguntas: [
      {
        pergunta: "Não encontro o bloco Conformidade na ficha. Por quê?",
        resposta:
          "O bloco só aparece na ficha de serviços de RT que não foram encerradas: serviços de outros tipos não têm conformidade, e a RT encerrada sai da revisão. Se você ainda não cadastrou a RT, abra **Serviços**, clique em **Novo serviço** e escolha **Responsabilidade técnica (RT)**.",
      },
      {
        pergunta: "Posso tirar um dos itens padrão que não se aplica à empresa?",
        resposta:
          "Não. Os itens não podem ser removidos. O item que não se aplica fica sem marcar, e o percentual reflete isso. Use as Observações da RT para explicar o motivo, se precisar.",
      },
      {
        pergunta: "O percentual não mudou na ficha da RT.",
        resposta:
          "Confira se clicou em **Salvar revisão** e viu o aviso com a porcentagem. Só a revisão salva atualiza a ficha do serviço.",
      },
      {
        pergunta: "Posso acrescentar o mesmo item duas vezes?",
        resposta:
          "Não. Se o nome já existe na lista, o botão **Acrescentar** não faz nada. O limite é de 140 caracteres por item.",
      },
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "pops",
    grupo: "rotina",
    titulo: "Biblioteca de POPs: procedimentos prontos para adaptar",
    resumo:
      "Modelos de procedimentos operacionais padrão, escritos a partir das normas oficiais, que você adapta à empresa (à mão ou com IA) e guarda no seu escritório.",
    pagina: "pops",
    palavras: [
      "POP",
      "procedimento",
      "procedimento operacional padrão",
      "SOP",
      "modelo",
      "rascunho",
      "norma",
      "biblioteca",
      "ia",
      "inteligência artificial",
      "gerar",
      "documento",
      "segmento",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Um POP (procedimento operacional padrão) diz como uma tarefa deve ser feita na empresa, passo a passo. A **Biblioteca de POPs** traz modelos prontos por assunto, com as normas em que cada um se baseia. Você parte do modelo, adapta para a empresa e salva a versão final no seu escritório.",
      },
      { tipo: "tela", imagem: "pops", legenda: "Biblioteca de POPs: seções à esquerda (Todas, Laboratório, Resíduos... e Do meu escritório), campo de busca e os POPs empilhados, cada um com tempo de leitura e fontes oficiais." },
      {
        tipo: "passos",
        titulo: "Como achar e ler um modelo",
        passos: [
          "No menu lateral, no grupo **Consulta** (no fim do menu), clique no cartão **Biblioteca de POPs**. Se o grupo estiver fechado, clique antes em **Consulta** para abri-lo.",
          "À esquerda, escolha a seção (por exemplo **Laboratório**, **Resíduos** ou **Segurança**). **Todas** mostra tudo. O número ao lado de cada seção é a quantidade de POPs.",
          "Se preferir, digite no campo **Buscar POP por nome, assunto ou norma...**.",
          "Clique no POP. Ele se abre ali mesmo, com o procedimento inteiro, o tempo de leitura e, no fim, as **Fontes de referência** (as normas oficiais em que o modelo se baseia).",
        ],
      },
      {
        tipo: "passos",
        titulo: "Como usar um modelo para a sua empresa",
        passos: [
          "Com o POP aberto, clique em **Usar este modelo**. Abre a janela **Personalizar POP**.",
          "Em **Empresa**, escolha a empresa para a qual o POP será adaptado.",
          "Em **Detalhes da operação (opcional)**, descreva como a empresa trabalha (equipamentos, frequência, setores). Quanto mais concreto, melhor o rascunho.",
          "Clique em **Gerar rascunho com IA**. Em alguns segundos, o **Título** e o **Conteúdo** são trocados por uma versão adaptada à empresa.",
          "Leia o aviso “Rascunho da IA: revise antes de salvar” e os pontos listados em “Confira estes pontos”. Eles mostram o que você precisa confirmar com a empresa.",
          "Edite o texto direto no campo **Conteúdo**. Para voltar ao modelo original, clique em **Voltar ao modelo**; para outra tentativa, **Gerar de novo**.",
          "Clique em **Salvar na biblioteca**. Aparece o aviso “POP salvo em Do meu escritório.”",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Campos da janela Personalizar POP",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Empresa", "A empresa que vai usar o POP. A IA usa o nome e a atividade (CNAE) dela.", "BioLab Análises"],
          ["Detalhes da operação (opcional)", "Particularidades da rotina da empresa. Até 3000 caracteres.", "pHmetro de bancada, coleta 2 vezes por semana, 4 analistas"],
          ["Título", "Nome do POP. Pode mudar para incluir a empresa.", "POP de calibração de pHmetro - BioLab Análises"],
          ["Conteúdo", "O texto do procedimento. Edite à vontade: troque passos, acrescente setores, cite os equipamentos.", "1. Lavar o eletrodo com água destilada. 2. Calibrar com tampões pH 4 e 7..."],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "POP de descarte de resíduos para a Aqua Pura Ambiental",
        texto:
          "A Mariana abre a seção Resíduos, lê o modelo de descarte de resíduos químicos e clica em Usar este modelo. Escolhe Aqua Pura Ambiental e escreve em Detalhes: “Resíduo gerado no laboratório da ETA: reagentes de cloro e ácido; coleta por empresa licenciada a cada 30 dias.” Clica em Gerar rascunho com IA, confere os pontos pedidos (por exemplo, o nome da empresa coletora), ajusta o texto e salva. O POP passa a aparecer na seção Do meu escritório.",
      },
      {
        tipo: "texto",
        texto:
          "**POPs do escritório.** Tudo o que você salva fica na seção **Do meu escritório**, separado dos modelos. Para ajustar um POP já salvo, abra-o e clique em **Abrir e editar**: a janela **POP do escritório** não tem IA, é só editar título e conteúdo e clicar em **Salvar na biblioteca**. A edição substitui o texto anterior (não há histórico de versões).",
      },
      {
        tipo: "atencao",
        texto:
          "Os modelos são do RTQuímico, escritos a partir das normas citadas, e **não são documentos oficiais**. Confira a versão vigente de cada norma e adapte à empresa antes de assinar. O POP salvo vai com a sua responsabilidade técnica.",
      },
      {
        tipo: "atencao",
        texto:
          "Cada vez que você clica em **Usar este modelo** e salva, nasce uma nova cópia em **Do meu escritório**. Para ajustar uma cópia que já existe, use **Abrir e editar** nela, em vez de começar do modelo de novo. Também não há botão para excluir um POP salvo.",
      },
      {
        tipo: "dica",
        texto:
          "A IA do POP e a do diário dividem o mesmo limite mensal por pessoa. Para a IA vão o texto do modelo, os seus detalhes e o nome e a atividade da empresa. Nada de CPF ou dados pessoais nos detalhes.",
      },
    ],
    perguntas: [
      {
        pergunta: "Dá para imprimir ou exportar um POP em PDF?",
        resposta:
          "Hoje a biblioteca não tem botão de imprimir nem de exportar. Abra o POP com **Abrir e editar**, copie o texto do campo **Conteúdo** e cole no seu editor de texto para formatar, assinar e imprimir.",
      },
      {
        pergunta: "Posso usar a biblioteca sem a IA?",
        resposta:
          "Sim. Clique em **Usar este modelo** e edite o texto à mão no campo **Conteúdo**, depois salve em **Salvar na biblioteca**. O botão da IA é opcional.",
      },
      {
        pergunta: "O botão Gerar rascunho com IA está desativado.",
        resposta:
          "Ele só funciona com uma empresa escolhida em **Empresa**. Se a lista mostra “Cadastre uma RT primeiro”, cadastre a RT em **Serviços** › **Novo serviço** › **Responsabilidade técnica (RT)**. Se a IA estiver sem limite no mês, aparece uma mensagem vermelha: edite o texto à mão.",
      },
      {
        pergunta: "Os POPs que eu salvei aparecem para os colegas da equipe?",
        resposta:
          "A seção **Do meu escritório** é do escritório: quem faz parte da equipe a vê junto com você.",
      },
      {
        pergunta: "Onde vejo as normas em que o modelo se baseia?",
        resposta:
          "No fim de cada POP aberto, em **Fontes de referência**. O número de fontes também aparece no cartão fechado (“N fontes oficiais”).",
      },
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "radar",
    grupo: "rotina",
    titulo: "Radar regulatório: novidades dos órgãos",
    resumo:
      "As novidades publicadas por CFQ, CRQ, CONAMA, MMA e Ibama num lugar só, com marcação de lidas e um botão que explica, com IA, se a norma afeta as suas empresas.",
    pagina: "radar",
    palavras: [
      "novidades",
      "norma",
      "resolução",
      "CFQ",
      "CONAMA",
      "Ibama",
      "MMA",
      "legislação",
      "notícias",
      "marcar como lido",
      "explicar",
      "ia",
      "regulatório",
      "novidades para ler",
      "consulta",
      "leitura do dia",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O **Radar regulatório** junta num lugar só o que os órgãos publicam e interessa a um químico: resoluções, notícias e pautas. Em vez de visitar cada site, você abre o radar, lê os títulos e marca o que já viu.",
      },
      { tipo: "tela", imagem: "radar", legenda: "Radar regulatório: filtro por fonte, a caixa Só as não lidas, os botões Marcar todas como lidas e Buscar novidades, e a lista com a etiqueta Nova e o botão Explicar com IA." },
      {
        tipo: "texto",
        texto:
          "**O contador no menu.** O Radar fica no grupo **Consulta**, no fim do menu lateral. O grupo começa fechado e, assim, mostra ao lado do nome **Consulta** o número de novidades que você ainda não leu (“99+” se forem muitas). Clique em **Consulta** para abrir: aparece o cartão **Radar regulatório**, com a legenda “Leitura do dia” e, embaixo, “N novidades para ler” (ou “1 novidade para ler”) e um ponto de destaque. Quando você leu tudo, aparece “Tudo lido por hoje”. Quando você está no Radar ou nos POPs, o grupo já aparece aberto. Esse contador é seu: o que você marca como lido não muda o da sua equipe.",
      },
      {
        tipo: "passos",
        titulo: "Como usar o radar no dia a dia",
        passos: [
          "No menu lateral, clique em **Consulta** (se o grupo estiver fechado) e depois no cartão **Radar regulatório**. Ao abrir, a plataforma busca em segundo plano o que for novo.",
          "Veja a lista. Cada item mostra a fonte, a data, a etiqueta **Nova** (se você ainda não leu) e o título.",
          "Clique no título para abrir o texto oficial em outra aba. Ao clicar, o item já fica marcado como lido.",
          "Se quiser marcar sem abrir, clique em **Marcar como lida** no item.",
          "Para filtrar, use a caixa **Fonte** (escolha uma fonte específica) e a opção **Só as não lidas (N)**.",
          "Para zerar o que está na tela, clique em **Marcar todas como lidas**. Vale só para os itens que estão visíveis com o filtro atual.",
          "Para forçar uma nova busca, clique em **Buscar novidades**.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Fontes acompanhadas",
        colunas: ["Fonte na lista", "O que traz", "Exemplo"],
        linhas: [
          ["CFQ · notícias", "Notícias do Conselho Federal de Química.", "Nota sobre atribuições profissionais"],
          ["CFQ · documentos", "Documentos publicados pelo CFQ.", "Ofício circular aos regionais"],
          ["CFQ · resoluções", "Resoluções do CFQ, lidas da página pública de resoluções.", "Resolução normativa sobre ART"],
          ["CRQ-IV (SP) · notícias", "Notícias do conselho regional de São Paulo.", "Prazo para a anuidade"],
          ["CONAMA em pauta", "Pauta e atos do Conselho Nacional do Meio Ambiente.", "Reunião sobre padrões de efluentes"],
          ["Ministério do Meio Ambiente", "Notícias do MMA.", "Novo programa de logística reversa"],
          ["Ibama · notícias", "Notícias do Ibama.", "Mudança no cadastro técnico federal"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Como pedir a explicação com IA",
        passos: [
          "No item que interessa, clique em **Explicar com IA**. O botão muda para “Analisando...”.",
          "Quando termina, abre uma caixa com um selo de relevância: **Afeta suas empresas**, **Pode afetar**, **Informativa** ou **Sem relação com suas empresas**.",
          "Leia o resumo em linguagem simples. Se a norma afeta alguma das suas empresas, elas aparecem listadas com o motivo (a IA compara com a atividade de cada uma).",
          "Veja o **Próximo passo** sugerido, quando houver.",
          "Para esconder a caixa, clique em **Esconder explicação**; para ler de novo, **Ver explicação**. A explicação fica guardada e não gasta de novo o seu limite.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Uma novidade que afeta a Aqua Pura Ambiental",
        texto:
          "Aparece “CONAMA em pauta · Proposta de revisão dos padrões de lançamento de efluentes”. A Mariana Tavares clica em Explicar com IA. O selo mostra Afeta suas empresas, o resumo explica a proposta e a lista aponta: “Aqua Pura Ambiental: a ETE lança efluente tratado em corpo d’água”. O Próximo passo sugere acompanhar a votação e revisar o POP de monitoramento do efluente. Ela abre o texto oficial pelo título para confirmar e registra a orientação no Diário técnico.",
      },
      {
        tipo: "atencao",
        texto:
          "O texto que vale é sempre o oficial, no link do título. A explicação da IA é só um apoio e pode errar: confira no texto oficial antes de agir. O radar ainda não traz o Diário Oficial da União.",
      },
      {
        tipo: "dica",
        texto:
          "O número do menu conta as novidades dos últimos 30 dias que você não leu. A página do radar mostra os últimos 90 dias, então o número ao lado de **Só as não lidas** pode ser maior que o do menu. Se uma fonte estiver fora do ar, aparece embaixo da lista a frase “Fora do ar na última busca”: tente de novo mais tarde.",
      },
    ],
    perguntas: [
      {
        pergunta: "O número do menu não zera. Por quê?",
        resposta:
          "O número conta o que você não leu. Abra o radar e clique em **Marcar todas como lidas** (com **Todas as fontes** e sem filtro, para valer para tudo) ou leia item por item. O contador atualiza em seguida.",
      },
      {
        pergunta: "A busca de novidades não trouxe nada.",
        resposta:
          "Clique em **Buscar novidades**. Se a mensagem “Não consegui buscar as novidades agora” aparecer, tente de novo em alguns minutos. Pode ser que o site do órgão esteja fora do ar: a frase “Fora do ar na última busca” diz qual.",
      },
      {
        pergunta: "Por que o radar não mostra a minha regional do CRQ?",
        resposta:
          "Hoje o radar acompanha as notícias do CRQ-IV (São Paulo), além do CFQ, CONAMA, MMA e Ibama. Para as demais regionais, consulte o site do seu conselho.",
      },
      {
        pergunta: "Marcar como lida afeta os meus colegas?",
        resposta:
          "Não. A marcação é pessoal, e o contador do menu de cada pessoa é só dela.",
      },
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "perfil",
    grupo: "conta",
    titulo: "Perfil e configurações: seus dados profissionais",
    resumo:
      "Nome, número do CRQ, estado, foto e como você recebe pela RT. Esses dados vão na comunicação ao CRQ, no relatório do diário e nos cálculos do Financeiro.",
    pagina: "perfil",
    palavras: [
      "WhatsApp",
      "celular",
      "perfil",
      "configurações",
      "CRQ",
      "número do CRQ",
      "UF",
      "estado",
      "foto",
      "avatar",
      "senha",
      "trocar senha",
      "esqueci a senha",
      "alterar senha",
      "CPF",
      "CNPJ",
      "pessoa física",
      "pessoa jurídica",
      "regime",
      "sair",
      "conta",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "A tela **Perfil e configurações** guarda os seus dados como profissional. Ela não fica no menu lateral: clique no **seu nome**, no canto superior direito, e escolha **Perfil e configurações**. No celular, o nome também fica no canto superior direito.",
      },
      { tipo: "tela", imagem: "perfil", legenda: "Perfil e configurações: o cartão com a foto e o CRQ, o formulário Dados profissionais, os Dados de cadastro (só para o titular) e, mais abaixo, a Google Agenda e Privacidade e dados." },
      {
        tipo: "passos",
        titulo: "Como preencher seus dados",
        passos: [
          "Clique no seu nome, no canto superior direito, e em **Perfil e configurações**.",
          "No formulário **Dados profissionais**, confira o **Nome completo**.",
          "Em **Número CRQ**, digite o número da sua carteira no conselho.",
          "Em **Estado do registro**, digite a sigla do estado do seu CRQ, com 2 letras.",
          "Em **Como você recebe pela RT**, escolha a opção que vale para você (veja a tabela abaixo).",
          "Clique em **Salvar alterações**. Aparece o aviso “Alterações salvas.”",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Campos de Dados profissionais",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Nome completo", "Seu nome como está no registro do CRQ. Aparece nos documentos e relatórios.", "Mariana Tavares"],
          ["E-mail", "É o e-mail do seu login. Fica bloqueado: não dá para trocar por aqui.", "mariana@exemplo.com.br"],
          ["Celular (WhatsApp)", "Seu celular com DDD, do jeito que quiser digitar. A gestão do RTQuímico e o titular do seu escritório usam para falar com você pelo WhatsApp. Opcional: vazio apaga.", "(11) 98765-4321"],
          ["Número CRQ", "O número da sua carteira profissional.", "04123456"],
          ["Estado do registro", "A sigla do estado do seu conselho regional, 2 letras.", "SP"],
          ["Como você recebe pela RT", "**No meu CPF (autônomo, pessoa física)**, **Pela minha empresa (CNPJ, pessoa jurídica)** ou **Ainda não informei**.", "No meu CPF (autônomo, pessoa física)"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**Por que o número do CRQ e o estado importam.** O número vai no texto pronto da comunicação ao CRQ (início e encerramento da RT), no cabeçalho do relatório do Diário técnico e nos documentos do Financeiro. Sem ele, esses documentos saem incompletos. Enquanto estiver vazio, aparece uma faixa no topo das telas: “Falta o seu número do CRQ... Informar agora”. Uma observação: quem criou a conta pelo cadastro com e-mail começa com o estado SP preenchido. Se o seu CRQ é de outro estado, corrija.",
      },
      {
        tipo: "texto",
        texto:
          "**Como você recebe pela RT.** Serve ao Financeiro. Se você recebe como autônomo, no CPF, o Financeiro calcula o carnê-leão. Se recebe pela sua empresa, o carnê-leão não se aplica (os impostos saem na empresa) e o Financeiro mostra o aviso correspondente. Se deixar “Ainda não informei”, o Financeiro pede que você informe aqui.",
      },
      {
        tipo: "passos",
        titulo: "Como preencher os dados de cadastro (só o titular do escritório)",
        passos: [
          "Abaixo de **Dados profissionais** fica o formulário **Dados de cadastro**. Ele só aparece para o titular do escritório, e só o titular e a equipe do RTQuímico veem o que estiver nele.",
          "Nenhum campo é obrigatório por enquanto. Preencha quando puder: os dados servem para identificar quem contrata a assinatura.",
          "Em **Tipo de cadastro**, escolha **Pessoa física (CPF)** se você atende no seu CPF, ou **Empresa (CNPJ)** se atende pela sua empresa.",
          "Digite o **CPF** ou o **CNPJ**. Com um CNPJ válido, o RTQuímico busca a empresa na Receita e preenche a razão social, o nome fantasia e o endereço (aparece “Achei: ...”). Confira e corrija o que for preciso.",
          "Em **CEP**, digite os 8 números: a rua, o bairro, a cidade e o estado são preenchidos sozinhos. Complete o **Número** e o **Complemento**.",
          "Clique em **Salvar dados de cadastro**. Aparece o aviso “Dados de cadastro salvos.”",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Campos de Dados de cadastro",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Tipo de cadastro", "**Pessoa física (CPF)**, **Empresa (CNPJ)** ou **Ainda não informei**. Começa igual ao que você escolheu em “Como você recebe pela RT”.", "Pessoa física (CPF)"],
          ["CPF ou CNPJ", "O documento de quem contrata. Se estiver errado, aparece “CPF inválido” ou “CNPJ inválido” e nada é salvo.", "529.982.247-25"],
          ["Nome completo ou Razão social", "Como está no CPF ou no CNPJ.", "Mariana Tavares"],
          ["Nome fantasia", "Só para empresa.", "Tavares Assessoria Química"],
          ["Inscrição municipal (se tiver)", "O número na prefeitura, se você ou a sua empresa tiver.", "1.234.567-8"],
          ["Responsável legal e CPF do responsável legal", "Só para empresa: quem responde por ela.", "Mariana Tavares, 529.982.247-25"],
          ["CEP, Rua, Número, Complemento, Bairro, Cidade, Estado (UF)", "O endereço de quem contrata. O CEP preenche o resto; o número e o complemento são com você.", "01310-100, Av. Paulista, 1000, sala 5"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Como colocar, trocar ou tirar a foto",
        passos: [
          "No cartão da esquerda, clique em **Adicionar foto** (se já tem uma, o botão se chama **Trocar foto**).",
          "Escolha uma imagem JPG, PNG ou WebP, de até 15 MB. A foto é cortada em quadrado, pelo centro: escolha uma em que o rosto esteja no meio.",
          "Aguarde o botão deixar de mostrar “Enviando...”. Aparece o aviso “Foto do perfil atualizada.”",
          "Para tirar, clique em **Remover foto**. Aparece “Foto removida.”",
        ],
      },
      {
        tipo: "passos",
        titulo: "Como trocar a senha",
        passos: [
          "Esta tela não tem campo de senha. A troca é feita pelo e-mail: clique em **Sair da conta** no menu do seu nome.",
          "Na tela de entrada, digite o seu e-mail no campo de e-mail.",
          "Clique em **Esqueci minha senha**. Aparece o aviso de que, se o e-mail tiver conta, chega uma mensagem com o link.",
          "Abra o e-mail e clique no link. Em **Nova senha** e **Repita a senha**, digite a senha nova (mínimo de 6 caracteres) e clique em **Salvar senha e entrar**.",
        ],
      },
      {
        tipo: "dica",
        texto:
          "Quem entrou com o Google não tem senha no RTQuímico: o acesso é pela conta do Google. Para trocar, use a segurança da própria conta Google.",
      },
      {
        tipo: "texto",
        texto:
          "**O que mais há nesta tela.** Abaixo dos dados profissionais (e dos dados de cadastro, para o titular), para quem é químico, fica o cartão **Google Agenda**, que mantém os prazos e os compromissos na sua agenda do Google, nos dois sentidos (veja o tópico **Google Agenda: prazos no seu celular** na Central de Ajuda). No fim da página fica **Privacidade e dados**, com o download dos seus dados, o pedido de exclusão da conta e o aceite dos termos (veja o tópico **Privacidade e seus dados**). Para sair, use **Sair da conta** no mesmo menu do seu nome.",
      },
      {
        tipo: "exemplo",
        titulo: "Primeiro acesso da Mariana Tavares",
        texto:
          "A Mariana vê a faixa “Falta o seu número do CRQ”. Clica em Informar agora, digita 04123456 em Número CRQ, confere SP em Estado do registro, escolhe No meu CPF (autônomo, pessoa física) e clica em Salvar alterações. A faixa some e o cartão da esquerda passa a mostrar “CRQ 04123456”. Em seguida, clica em Adicionar foto e escolhe uma imagem do computador.",
      },
    ],
    perguntas: [
      {
        pergunta: "Quero trocar o e-mail do meu login. Dá?",
        resposta:
          "Não por esta tela: o campo **E-mail** fica bloqueado. Fale com o suporte pelo e-mail contato@appleads.com.br.",
      },
      {
        pergunta: "Esqueci a senha e não consigo entrar. O que faço?",
        resposta:
          "Na tela de entrada, digite o e-mail e clique em **Esqueci minha senha**. Chega um e-mail com o link para criar outra. Se não chegou, olhe o spam.",
      },
      {
        pergunta: "Meu CRQ não é de São Paulo. Preciso mudar algo?",
        resposta:
          "Sim, confira o **Estado do registro** e corrija a sigla. O número do CRQ também precisa estar certo, pois vai na comunicação ao CRQ e nos relatórios.",
      },
      {
        pergunta: "A foto ficou cortada. Posso escolher o corte?",
        resposta:
          "Não. A plataforma corta em quadrado, pelo centro. Prepare a imagem antes, deixando o rosto no meio, e envie de novo em **Trocar foto**.",
      },
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "notificacoes",
    grupo: "conta",
    titulo: "Notificações: avisos de compromissos e prazos no celular",
    resumo:
      "Ative uma vez em cada aparelho e o RTQuímico avisa, perto da hora, os seus compromissos e os prazos da agenda, mesmo com o sistema fechado. Funciona no celular e no computador.",
    pagina: "perfil",
    palavras: [
      "notificação",
      "notificações",
      "notificacao",
      "push",
      "aviso",
      "lembrete",
      "celular",
      "computador",
      "antecedência",
      "ativar",
      "desativar",
      "bloqueado",
      "iPhone",
      "instalar",
      "tela inicial",
      "aviso de teste",
      "sino",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "As **Notificações** chegam no aparelho como qualquer aviso do celular ou do computador: aparece o título do compromisso ou do prazo e a hora, e ao tocar o RTQuímico abre direto no item. Cada aparelho se ativa sozinho: ative no celular e no computador se quiser nos dois. Quem conecta a **Google Agenda** continua recebendo também os lembretes do Google; as duas coisas são independentes.",
      },
      {
        tipo: "passos",
        titulo: "Ativar neste aparelho",
        passos: [
          "Clique no seu nome, no canto superior direito, e depois em **Perfil e configurações**. Role até o painel **Notificações**. (Na **Agenda**, o mesmo painel abre pelo sino, ao lado dos botões da página.)",
          "Clique em **Ativar notificações neste aparelho**.",
          "O navegador pergunta se o RTQuímico pode enviar notificações. Escolha **Permitir**.",
          "Aparece o aviso “Notificações ativadas neste aparelho.” e o painel passa a mostrar **Status: ativas neste aparelho**.",
          "Clique em **Enviar aviso de teste**: em alguns segundos chega uma notificação “RTQuímico: aviso de teste”. Se chegou, está tudo certo.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que avisa e quando",
        colunas: ["Item", "Quando avisa", "Exemplo do aviso"],
        linhas: [
          ["Compromisso", "Pelos lembretes marcados no próprio compromisso (**Na hora**, **15 min antes**, **1 hora antes**, **1 dia antes**). Só quem é o responsável pelo compromisso recebe. Compromisso feito ou cancelado não avisa.", "Visita técnica na Empresa X em 1 hora · 14:00"],
          ["Compromisso de dia inteiro", "Às 8h (horário de Brasília): um lembrete de 1 dia antes avisa às 8h da véspera; os demais viram um aviso às 8h do próprio dia.", "Reunião de equipe hoje"],
          ["Prazo de etapa, prazo do serviço, fim de contrato, validade de proposta, fim da vigência da RT, comunicação ao CRQ, honorário a receber e carnê-leão", "Às 8h (horário de Brasília), com a antecedência que você escolher no painel: **No dia, às 8h**, **1 dia antes**, **3 dias antes** e **7 dias antes**. Sem escolher, avisa **1 dia antes**. Vale para todos os seus aparelhos.", "Protocolar pedido · Vence amanhã (15/12) · Rota Sul"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Escolher a antecedência dos prazos",
        passos: [
          "Em **Perfil e configurações**, no painel **Notificações** (com as notificações ativas), olhe o bloco **Avisar os prazos**.",
          "Marque ou desmarque **No dia, às 8h**, **1 dia antes**, **3 dias antes** e **7 dias antes**. Pode marcar mais de uma.",
          "Cada clique salva na hora, com o aviso “Antecedência salva.” Desmarcar todas desliga só os avisos de prazo; os compromissos continuam avisando.",
        ],
      },
      {
        tipo: "dica",
        texto:
          "Se vários itens vencem de uma vez (por exemplo, quatro prazos na mesma manhã), o RTQuímico manda uma notificação só: “5 lembretes da agenda”, que abre a **Lista** no dia.",
      },
      {
        tipo: "passos",
        titulo: "iPhone e iPad",
        passos: [
          "No iPhone, as notificações só funcionam com o RTQuímico instalado na tela inicial (iOS 16.4 ou mais novo). No **Safari**, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.",
          "Abra o RTQuímico pelo ícone novo da tela inicial e entre na sua conta.",
          "Vá em **Perfil e configurações**, no painel **Notificações**, e toque em **Ativar notificações neste aparelho**.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Desativar neste aparelho",
        passos: [
          "Em **Perfil e configurações**, no painel **Notificações**, clique em **Desativar neste aparelho**.",
          "Abre a confirmação **Desativar as notificações neste aparelho?**. Clique em **Desativar**, ou em **Voltar** para desistir.",
          "Aparece “Notificações desativadas neste aparelho.” Os outros aparelhos continuam como estavam.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Mensagens do painel",
        colunas: ["Status ou mensagem", "O que significa", "O que fazer"],
        linhas: [
          ["Status: ativas neste aparelho", "Este aparelho recebe os avisos.", "Nada. Use **Enviar aviso de teste** se quiser conferir."],
          ["Status: bloqueadas pelo navegador", "Você negou a permissão (ou o navegador bloqueou).", "Clique no cadeado ao lado do endereço do site, libere **Notificações** e volte ao painel."],
          ["No iPhone e no iPad, as notificações só funcionam com o RTQuímico instalado na tela inicial…", "O Safari comum não recebe notificação.", "Instale na tela inicial, como no passo a passo acima."],
          ["Este navegador não aceita notificações…", "O navegador é antigo ou não tem esse recurso.", "Use o Chrome, o Edge ou o Firefox atualizado."],
          ["As notificações ainda não foram configuradas neste ambiente.", "O sistema ainda não tem as chaves de envio.", "Avise o suporte."],
          ["O navegador cancelou a inscrição deste aparelho. Ative as notificações de novo.", "O aparelho foi reinstalado, ou o navegador limpou a permissão.", "Clique em **Desativar neste aparelho** (se aparecer) e depois em **Ativar notificações neste aparelho**."],
        ],
      },
      {
        tipo: "atencao",
        texto:
          "Ao clicar em **Sair**, o aparelho para de receber os seus avisos até alguém entrar de novo nele; então ele passa a receber os avisos de quem entrou. Num computador que não é seu, clique em **Desativar neste aparelho** antes de sair e feche a aba só depois de sair.",
      },
    ],
    perguntas: [
      {
        pergunta: "Preciso das notificações se já conectei a Google Agenda?",
        resposta:
          "Não precisa, mas elas se completam: o Google avisa pelo aplicativo de agenda dele, e as notificações do RTQuímico abrem direto no item. Dá para usar as duas, uma ou nenhuma.",
      },
      {
        pergunta: "A notificação não chegou na hora do compromisso. E agora?",
        resposta:
          "Confira em **Perfil e configurações** se o painel mostra **Status: ativas neste aparelho** e clique em **Enviar aviso de teste**. Depois veja se o lembrete foi marcado no compromisso (abra o compromisso na agenda e olhe a linha **Lembretes**). Compromisso criado menos de uma hora antes não gera o aviso de 1 hora, porque a hora do aviso já passou.",
      },
    ],
  },

  {
    id: "equipe",
    grupo: "conta",
    titulo: "Equipe: convidar outros químicos para o escritório",
    resumo:
      "O titular da conta convida químicos para trabalhar no mesmo escritório, e pode desativar o acesso de quem sair. A equipe está incluída no plano.",
    pagina: "equipe",
    papeis: ["tenant_admin"],
    palavras: [
      "WhatsApp",
      "celular",
      "equipe",
      "convidar",
      "convite",
      "colega",
      "usuário",
      "membro",
      "adicionar",
      "remover",
      "desativar",
      "acesso",
      "titular",
      "permissão",
      "papel",
      "escritório",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Se você divide o trabalho com outros químicos, cada um entra com o próprio e-mail e senha, e todos usam o mesmo escritório. A tela **Equipe** é só do **titular** (quem criou a conta). Para chegar nela, clique no seu nome, no canto superior direito, e em **Equipe**.",
      },
      { tipo: "tela", imagem: "equipe", legenda: "Equipe: a lista de pessoas do escritório, o botão Convidar químico no alto e o menu de três pontos de cada pessoa da equipe." },
      {
        tipo: "passos",
        titulo: "Como convidar um químico",
        passos: [
          "Clique no seu nome, no canto superior direito, e em **Equipe**.",
          "Clique em **Convidar químico**. Abre a janela com a explicação “A pessoa recebe um e-mail para criar a senha e já entra no seu escritório.”",
          "Em **Nome completo**, digite o nome da pessoa.",
          "Em **E-mail**, digite o e-mail dela.",
          "Clique em **Enviar convite**. Aparece o aviso “Convite enviado para (e-mail).” e a pessoa surge na lista.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Campos da janela Convidar químico",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Nome completo", "Nome da pessoa, com pelo menos 2 letras.", "Carla Souza"],
          ["E-mail", "O e-mail em que ela vai receber o convite. Não pode já ter conta no RTQuímico.", "carla.souza@exemplo.com.br"],
          ["Celular (WhatsApp, opcional)", "Celular da pessoa com DDD. Com ele, o número aparece na lista da Equipe como link para abrir a conversa no WhatsApp.", "(11) 97654-3210"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**O que o convidado recebe.** Um e-mail com o link para criar a senha. Ao clicar, ele escolhe a senha (mínimo de 6 caracteres) e já entra no seu escritório, como **Responsável técnico · equipe**. No primeiro acesso ele ainda precisa ler e aceitar os Termos de Uso e a Política de Privacidade (botão **Aceitar e continuar**). Depois, deve preencher o próprio número do CRQ em **Perfil e configurações**.",
      },
      {
        tipo: "tabela",
        titulo: "O que cada um vê",
        colunas: ["Tela ou dado", "Titular", "Químico da equipe"],
        linhas: [
          ["Dashboard, Clientes, Serviços (a RT inclusa, com a comunicação ao CRQ e a Conformidade), Alertas, Diário e agenda (com o Diário técnico), Biblioteca de POPs, Radar", "Vê e usa", "Vê e usa (as empresas e os registros do escritório)"],
          ["Financeiro (honorários, carnê-leão)", "Só o dele", "Só o dele: o financeiro de cada um é pessoal"],
          ["Perfil e configurações, Google Agenda", "Os próprios", "Os próprios"],
          ["Assinatura", "Vê o status e paga", "Só vê o status; para pagar, fala com o titular"],
          ["Equipe (convidar, desativar)", "Sim", "Não aparece"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "A regra do CRQ (o número de empresas com RT em vigor que o conselho permite) vale para cada químico. Uma RT conta para o químico que a cadastrou, e a conta de cada um aparece na janela **Nova RT** e na ficha do serviço da RT (“Você é RT de X de Y empresas que o CRQ permite”, com os números dele). O plano também pode limitar quantos **químicos** o escritório tem: nesse caso, o alto da tela **Equipe** mostra, por exemplo, “3 de 5 químicos do seu plano”. No limite, o botão **Convidar químico** fica bloqueado; desativar o acesso de alguém libera a vaga.",
      },
      {
        tipo: "passos",
        titulo: "Falar com alguém da equipe pelo WhatsApp",
        passos: [
          "Em **Equipe**, quem tem celular mostra o número em verde embaixo do e-mail. Clique nele: abre o WhatsApp (Web no computador, aplicativo no celular) com “Olá, Carla!” escrito.",
          "Para cadastrar ou corrigir o número de alguém da equipe, abra o menu de três pontinhos (**Mais detalhes**) da linha e clique em **Cadastrar celular** (ou **Editar celular**). Digite e clique em **Salvar**. Vazio apaga o número.",
          "O seu próprio celular você muda em **Perfil e configurações**.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Como desativar o acesso de alguém",
        passos: [
          "Em **Equipe**, ache a pessoa na lista.",
          "Na linha dela, clique no menu de três pontinhos em pé (**Mais detalhes**).",
          "Clique em **Desativar acesso**. Na confirmação **Desativar o acesso de (nome)?** (“Os registros ficam guardados.”), clique em **Desativar acesso**, em vermelho, ou em **Voltar** para desistir.",
          "A linha passa a mostrar a etiqueta **Acesso desativado** e a pessoa não consegue mais entrar. Para voltar atrás, use o mesmo menu e clique em **Reativar acesso**.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "A Mariana convida a Carla Souza",
        texto:
          "A Mariana Tavares, titular, abre Equipe, clica em Convidar químico e digita Carla Souza e carla.souza@exemplo.com.br. Clica em Enviar convite. A Carla recebe o e-mail, cria a senha, aceita os termos e entra. Ela vê as empresas BioLab Análises e Aqua Pura Ambiental, pode registrar ações no diário e fazer a revisão de conformidade. Quando a Carla deixa o escritório, a Mariana abre o menu de três pontos da linha dela e clica em Desativar acesso. Os registros que a Carla fez continuam no diário.",
      },
      {
        tipo: "atencao",
        texto:
          "Desativar não apaga a pessoa nem os registros dela: o acesso é cortado e tudo o que ela fez fica guardado. Não existe, nesta tela, a opção de excluir a pessoa. Você não pode desativar o seu próprio acesso nem o de outro titular.",
      },
      {
        tipo: "dica",
        texto:
          "Se aparecer “Acesso criado, mas o e-mail não saiu”, peça para a pessoa clicar em **Esqueci minha senha** na tela de entrada, usando o e-mail do convite. Isso envia o link para criar a senha. Se o e-mail já tem conta no RTQuímico, o convite é recusado com a mensagem “Esse e-mail já tem conta no RTQuímico.”",
      },
    ],
    perguntas: [
      {
        pergunta: "Posso convidar alguém como titular, com os mesmos poderes que eu?",
        resposta:
          "Não. Quem você convida entra sempre como químico da equipe. O titular é quem criou a conta.",
      },
      {
        pergunta: "A pessoa convidada não recebeu o e-mail.",
        resposta:
          "Peça para olhar o spam. Se não estiver lá, ela clica em **Esqueci minha senha** na tela de entrada, com o e-mail do convite, e recebe o link para criar a senha.",
      },
      {
        pergunta: "Cada pessoa da equipe paga uma assinatura?",
        resposta:
          "Não. O plano é por escritório e a equipe está incluída, segundo os Termos de Uso. Quem paga é o titular, em **Assinatura**.",
      },
      {
        pergunta: "Como tiro uma pessoa que saiu do escritório?",
        resposta:
          "Use o menu de três pontinhos da linha dela, em **Equipe**, e clique em **Desativar acesso**. Os registros dela continuam guardados.",
      },
      {
        pergunta: "A equipe vê o meu financeiro?",
        resposta:
          "Não. O Financeiro é pessoal: cada químico vê só os próprios honorários e despesas.",
      },
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "assinatura",
    grupo: "conta",
    titulo: "Assinatura: teste grátis, pagamento e bloqueio",
    resumo:
      "Entenda o status da conta (teste grátis, ativa, pagamento atrasado, pausada ou cancelada), o que fica bloqueado quando não há pagamento e como pagar.",
    pagina: "assinatura",
    palavras: [
      "assinatura",
      "pagamento",
      "pagar",
      "plano",
      "preço",
      "mensalidade",
      "teste grátis",
      "trial",
      "cancelar",
      "cancelamento",
      "atrasado",
      "bloqueado",
      "Kiwify",
      "boleto",
      "Pix",
      "cartão",
      "R$ 79,90",
      "reativar",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O plano vendido no site é o **Profissional**, de **R$ 79,90 por mês**, por escritório. A equipe está incluída. Ele traz alertas de vencimento e de comunicação ao CRQ, diário técnico com relatório em PDF, Financeiro com carnê-leão e guia do imposto de renda, radar regulatório, clientes com ficha própria, serviços recorrentes e não recorrentes com etapas opcionais (consultoria, licença, AFE, parecer, FDS), IA no diário, nos POPs, no radar e em cada cliente, e Google Agenda, com limites de químicos na equipe e de pedidos à IA. O máximo de empresas com RT por químico é o que o CRQ permite, em qualquer plano. O cartão do plano, na tela **Assinatura**, mostra os limites do seu escritório. Quem precisa de mais pode pedir o plano **Personalizado**, com limites e valor combinados, pelo e-mail contato@appleads.com.br. Quem cria a conta ganha **7 dias de teste grátis**, sem cartão.",
      },
      { tipo: "tela", imagem: "assinatura", legenda: "Assinatura: o cartão Status do escritório (status, teste grátis até ou pago até) e o cartão do plano com o preço e o que está incluído." },
      {
        tipo: "tabela",
        titulo: "O status da conta",
        colunas: ["Status", "O que significa", "Exemplo"],
        linhas: [
          ["Teste grátis", "Você está nos 7 dias de teste. Tudo liberado. A tela mostra “Teste grátis até” a data do fim. No alto das telas aparece uma faixa com os dias que faltam.", "“Teste grátis: faltam 3 dias.”"],
          ["Assinatura ativa", "O pagamento está em dia. A tela mostra “Pago até” a data. Tudo liberado.", "Pago até 05/01/2027"],
          ["Pagamento pendente (com tolerância)", "O último pagamento não passou. Você tem **5 dias de tolerância** depois da data de “Pago até” para regularizar sem perder o acesso. Aparece uma faixa avisando.", "“O último pagamento não passou. Atualize o pagamento para não perder o acesso.”"],
          ["Pagamento vencido ou pendente (sem tolerância)", "Passou a tolerância e o pagamento não foi confirmado. O acesso é bloqueado.", "“A assinatura está com pagamento pendente.”"],
          ["Teste encerrado", "Os 7 dias acabaram e não há assinatura. O acesso é bloqueado.", "“O teste grátis terminou.”"],
          ["Pausada", "A gestão do RTQuímico pausou a assinatura do escritório. O acesso fica bloqueado até um novo pagamento aprovado ou até a gestão reativar.", "“A assinatura do escritório está pausada. Assine ou regularize o pagamento para voltar a usar.”"],
          ["Cancelada", "A assinatura foi cancelada. O acesso é bloqueado.", "“A assinatura foi cancelada.”"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**O que fica bloqueado.** Quando o acesso está bloqueado, o menu mostra só duas telas: **Assinatura** e **Perfil e configurações**. Qualquer outro endereço do painel leva você de volta para **Assinatura**. Você não consegue abrir clientes, serviços (RTs inclusas), diário, conformidade, POPs, radar nem financeiro até regularizar.",
      },
      {
        tipo: "atencao",
        texto:
          "**Seus dados ficam guardados.** O bloqueio não apaga nada: RTs, diário, checklists, POPs e financeiro continuam no escritório. Assim que o pagamento é confirmado, o acesso volta inteiro. Enquanto bloqueado, você ainda pode baixar uma cópia dos seus dados em **Perfil e configurações**.",
      },
      {
        tipo: "passos",
        titulo: "Como pagar (titular)",
        passos: [
          "Clique no seu nome, no canto superior direito, e em **Assinatura**. Ou clique em **Assinar agora**, na faixa do alto das telas.",
          "Clique no botão **Assinar por R$ 79,90/mês**. O checkout da Kiwify abre em outra aba, com o seu e-mail já preenchido.",
          "Pague por cartão, Pix ou boleto. O pagamento é feito no site da Kiwify, e o RTQuímico não guarda os dados do seu cartão.",
          "Volte à aba do RTQuímico. A confirmação chega sozinha em alguns minutos.",
          "Clique em **Já paguei, atualizar**. Aparece o aviso “Status atualizado.” e o status passa para **Assinatura ativa**, com a data de “Pago até”.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Teste que termina no escritório da Mariana",
        texto:
          "A Mariana Tavares criou a conta há 5 dias: a faixa do alto diz “Teste grátis: faltam 2 dias.” Ela clica em Assinar agora, paga com Pix na Kiwify e volta ao painel. Passados 3 minutos, clica em Já paguei, atualizar e a tela mostra Assinatura ativa e Pago até com a data do mês seguinte. A colega Carla Souza, da equipe, não precisou fazer nada: o plano cobre o escritório todo.",
      },
      {
        tipo: "texto",
        texto:
          "**Quem não é o titular.** Um químico da equipe vê o status do escritório, mas não vê o botão de pagar: aparece o aviso “Quem assina é o titular do escritório. Se o acesso estiver bloqueado, fale com ele.” A faixa do alto traz “Fale com o titular”. Para cancelar ou mudar a forma de pagamento, use a Kiwify (a área de compras que ela mostra no e-mail da compra).",
      },
      {
        tipo: "dica",
        texto:
          "Se a assinatura estiver **pausada** e não aparecer o botão de assinar, fale com o suporte pelo e-mail contato@appleads.com.br. Se o seu pagamento atrasou, pague antes do fim dos 5 dias de tolerância para não ter interrupção.",
      },
    ],
    perguntas: [
      {
        pergunta: "Paguei e a tela continua bloqueada. O que faço?",
        resposta:
          "Espere alguns minutos: a confirmação da Kiwify chega sozinha. Depois clique em **Já paguei, atualizar**. Se passar de meia hora, escreva para contato@appleads.com.br com o e-mail usado no pagamento.",
      },
      {
        pergunta: "Perco meus dados se a assinatura vencer?",
        resposta:
          "Não. O acesso fica limitado às telas Assinatura e Perfil e configurações, mas todos os dados continuam guardados. Ao regularizar, tudo volta.",
      },
      {
        pergunta: "Cada químico da equipe precisa assinar?",
        resposta:
          "Não. O plano é por escritório e inclui a equipe. Só o titular assina.",
      },
      {
        pergunta: "Como cancelo?",
        resposta:
          "O cancelamento é feito pela Kiwify, onde a compra foi feita. Depois que a Kiwify avisa o RTQuímico, o status passa para Cancelada e o acesso é bloqueado. Baixe uma cópia dos seus dados antes, em **Perfil e configurações**.",
      },
      {
        pergunta: "A faixa de aviso no alto das telas atrapalha. Posso tirar?",
        resposta:
          "Ela some quando a assinatura fica ativa. Enquanto durar o teste grátis ou o pagamento estiver pendente, a faixa permanece para você não perder o prazo.",
      },
    ],
  },

  // ------------------------------------------------------------------------------------------------------------------
  {
    id: "privacidade",
    grupo: "conta",
    titulo: "Privacidade e seus dados (LGPD)",
    resumo:
      "Baixe uma cópia de tudo o que está guardado, peça a exclusão da conta e consulte os termos que você aceitou. Fica no fim da tela Perfil e configurações.",
    pagina: "perfil",
    palavras: [
      "LGPD",
      "privacidade",
      "meus dados",
      "baixar dados",
      "exportar",
      "backup",
      "excluir conta",
      "apagar conta",
      "exclusão",
      "termos de uso",
      "política de privacidade",
      "cookies",
      "aceite",
      "JSON",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Pela LGPD, você tem direito de ver, levar e apagar os seus dados. No RTQuímico, tudo isso fica no cartão **Privacidade e dados**, no fim da tela **Perfil e configurações** (clique no seu nome, no canto superior direito, e em **Perfil e configurações**; depois role até o fim da página).",
      },
      { tipo: "tela", imagem: "perfil", legenda: "Role a página Perfil e configurações até o fim: o cartão Privacidade e dados traz Baixar meus dados, Pedir exclusão da conta e os links dos termos." },
      {
        tipo: "passos",
        titulo: "Como baixar uma cópia dos seus dados",
        passos: [
          "Abra **Perfil e configurações** e role até o cartão **Privacidade e dados**.",
          "Em **Baixar meus dados**, clique no botão **Baixar meus dados**. Ele mostra “Montando...” por alguns segundos.",
          "O navegador baixa um arquivo chamado rtquimico-meus-dados-AAAA-MM-DD.json e aparece o aviso “Cópia dos seus dados baixada.”",
          "Guarde o arquivo. Ele pode ser aberto em qualquer editor de texto.",
        ],
      },
      {
        tipo: "texto",
        texto:
          "A cópia traz tudo o que o escritório tem na plataforma: perfis, RTs, documentos, diário, checklists, POPs, financeiro, alertas, ligação com a Google Agenda (só o e-mail e datas, sem senha ou chave), o uso da IA e o que você marcou como lido no radar. Fotos e anexos aparecem como o caminho do arquivo: para ter o arquivo em si, baixe cada um pelo painel (no Diário técnico, clique no nome do anexo).",
      },
      {
        tipo: "passos",
        titulo: "Como pedir a exclusão da conta",
        passos: [
          "Se quiser, baixe antes a cópia dos seus dados (passos acima).",
          "No cartão **Privacidade e dados**, em **Excluir a conta**, clique em **Pedir exclusão da conta**.",
          "O seu programa de e-mail abre com uma mensagem pronta para contato@appleads.com.br, com o seu e-mail e o código do escritório. Envie a mensagem.",
          "A exclusão é feita em até 30 dias e você recebe a confirmação por e-mail.",
        ],
      },
      {
        tipo: "atencao",
        texto:
          "A exclusão da conta não tem volta. Se você é o **titular** do escritório, os dados da equipe e das RTs do escritório também serão apagados: avise os colegas antes e peça que cada um baixe os seus dados. Se você só quer parar de pagar, cancele a assinatura pela Kiwify: isso não precisa apagar a conta.",
      },
      {
        tipo: "texto",
        texto:
          "**Termos e cookies.** No fim do cartão aparece a data em que você aceitou os termos (“Você aceitou os termos em dd/mm/aaaa.”) e os links para a **Política de Privacidade**, os **Termos de Uso** e **Cookies**. O botão **Preferências de cookies** reabre as suas escolhas sobre cookies. Quando os termos mudam, ao entrar você vê uma janela **Termos de Uso e Privacidade**: leia os links, marque **Li e aceito os Termos de Uso e a Política de Privacidade.** e clique em **Aceitar e continuar**. Sem aceitar, a única saída é **Sair**.",
      },
      {
        tipo: "exemplo",
        titulo: "A Mariana encerra o contrato com a BioLab Análises",
        texto:
          "A Mariana Tavares precisa entregar à BioLab Análises o histórico do que registrou. Ela exporta o relatório do diário em PDF (no Diário técnico) e, por segurança, também baixa a cópia dos dados em Privacidade e dados. Guarda os dois arquivos. Como continua atendendo a Aqua Pura Ambiental, não pede exclusão da conta: apenas encerra a RT da BioLab em Serviços, aba Responsabilidade técnica.",
      },
      {
        tipo: "dica",
        texto:
          "Para a IA (diário, POPs e radar), a plataforma envia apenas o texto, o nome, a atividade e a cidade da empresa. Na **IA do cliente** e no **Perguntar à IA**, vão os dados daquele cliente ou da carteira registrados na plataforma, sem o CPF ou CNPJ e sem os dados de contato do cliente. O seu nome, e-mail e CPF não vão. O processamento acontece em servidores fora do Brasil, como descreve a Política de Privacidade.",
      },
    ],
    perguntas: [
      {
        pergunta: "O arquivo .json abriu cheio de códigos. Como leio?",
        resposta:
          "O arquivo foi feito para guardar tudo de forma organizada, e não para leitura rápida. Abra num editor de texto ou peça ajuda a quem entende de planilhas. Para um relatório de leitura fácil, use **Exportar relatório (PDF)** no Diário técnico.",
      },
      {
        pergunta: "Quanto tempo leva para excluírem a minha conta?",
        resposta:
          "Até 30 dias depois do seu pedido, com confirmação por e-mail. O pedido é feito pelo botão **Pedir exclusão da conta**.",
      },
      {
        pergunta: "Posso excluir só uma empresa ou um registro do diário?",
        resposta:
          "Os registros do diário não podem ser apagados. Uma RT pode ser encerrada em **Serviços** (menu ⋮ da RT, **Encerrar RT**), mas ela e o histórico continuam guardados. Um cliente sem RT pode ser excluído na tela **Clientes** (menu ⋮, **Excluir cliente**), o que apaga os serviços e os documentos dele. Fora isso, a exclusão é pedida para a conta toda.",
      },
      {
        pergunta: "Cliquei em Pedir exclusão e nada abriu.",
        resposta:
          "O botão abre o seu programa de e-mail. Se não houver um configurado no computador, escreva você mesmo para contato@appleads.com.br, pedindo a exclusão e informando o e-mail da conta.",
      },
    ],
  },
];
