// Ajuda do portal do químico consultor: clientes (a ficha de cada empresa ou pessoa atendida), projetos avulsos com
// etapas (licença sanitária, AFE, parecer, FDS, água de poço, piscina...) e a IA que conhece cada cliente.
import type { Topico } from "./tipos";

export const TOPICOS_CLIENTES_PROJETOS: Topico[] = [
  {
    id: "clientes",
    grupo: "carteira",
    titulo: "Clientes: a ficha de cada empresa que você atende",
    resumo:
      "Cada empresa (ou pessoa) que você atende tem uma ficha com a RT, os projetos, o histórico, os documentos e a IA daquele cliente. Cadastre o cliente uma vez e use em tudo.",
    pagina: "clientes",
    palavras: ["cliente", "empresa", "carteira", "ficha", "cnpj", "cpf", "contato", "whatsapp", "documento", "arquivo", "pdf", "desativar", "excluir"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O químico consultor tem dois tipos de trabalho com o mesmo cliente: a **responsabilidade técnica** (a RT, com honorário todo mês) e os **projetos avulsos** (licença sanitária, AFE Anvisa, parecer técnico, FDS, água de poço, piscina e outros). Em **Clientes** fica tudo de cada um junto. Quem já tem RT cadastrada não precisa fazer nada: o cliente foi criado sozinho, pelo CNPJ da RT.",
      },
      {
        tipo: "passos",
        titulo: "Cadastrar um cliente",
        passos: [
          "No menu lateral, clique em **Clientes** e depois em **Novo cliente**.",
          "Em **Tipo de documento**, escolha **CNPJ (empresa)**, **CPF (pessoa)** ou **Sem documento** (por exemplo, um sítio sem CNPJ que pediu análise de poço).",
          "Digite o CNPJ: a razão social, o nome fantasia, a atividade, a cidade e a UF são preenchidos sozinhos. Confira e ajuste se precisar.",
          "Preencha o contato (nome, celular e e-mail), se quiser, e as **Observações**: tudo o que você precisa lembrar do cliente. A IA também lê esse campo.",
          "Clique em **Cadastrar cliente**. A ficha do cliente abre.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que preencher",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Tipo de documento", "CNPJ, CPF ou Sem documento. O mesmo CNPJ ou CPF não entra duas vezes no escritório.", "CNPJ (empresa)"],
          ["Nome", "Razão social ou nome da pessoa", "Transportadora Rota Sul Ltda"],
          ["Nome fantasia (como você chama)", "O nome que aparece nas listas", "Rota Sul"],
          ["Atividade", "O ramo do cliente; vem do CNAE do CNPJ", "Transporte rodoviário de carga"],
          ["Cidade e UF", "Onde o cliente fica", "Campinas / SP"],
          ["Nome do contato, Celular do contato (WhatsApp), E-mail do contato", "Com quem você fala no cliente", "Marta, (19) 98888-0000"],
          ["Observações", "O que vale lembrar. A IA do cliente lê.", "Portaria fecha às 17h; falar com a Marta antes de visitar."],
        ],
      },
      {
        tipo: "tabela",
        titulo: "As partes da ficha",
        colunas: ["Aba", "O que mostra"],
        linhas: [
          ["**Resumo**", "Contato, a RT em vigor e onde está cada projeto (etapa atual, % e se travou), com os últimos registros."],
          ["**RT**", "As responsabilidades técnicas com este cliente, com vigência, status e honorário mensal. O botão **Nova RT** já vem com a empresa preenchida."],
          ["**Projetos**", "Os projetos avulsos do cliente. O botão **Novo projeto** já vem com o cliente escolhido."],
          ["**Histórico**", "Tudo o que foi registrado no diário para este cliente: da RT, dos projetos ou só do cliente."],
          ["**Documentos**", "Os arquivos do cliente: FDS, laudo, parecer, licença, protocolo. Até 20 MB cada."],
          ["**IA do cliente**", "Uma conversa com a IA que já conhece os dados deste cliente (veja “IA do cliente”)."],
        ],
      },
      {
        tipo: "passos",
        titulo: "Guardar um documento",
        passos: [
          "Abra a ficha do cliente e clique na aba **Documentos**.",
          "Clique em **Guardar documento** e escolha o arquivo (PDF, imagem, planilha, até 20 MB).",
          "Aparece “Documento guardado.” e o arquivo entra na lista. Para ver, abra o menu ⋮ da linha e clique em **Abrir**; para apagar, **Remover**.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Cliente sem RT, só com projeto",
        texto:
          "A Essenza Cosméticos não tem você como RT, mas contratou um parecer técnico. Em **Clientes**, você clica em **Novo cliente**, digita o CNPJ, confere os dados e salva. Na ficha, aba **Projetos**, clica em **Novo projeto** e escolhe o serviço **Parecer técnico**. A Essenza não entra na conta das 6 empresas do CRQ, porque não tem RT. Os nomes deste exemplo são fictícios.",
      },
      {
        tipo: "dica",
        texto:
          "Use os filtros no alto da lista: **Ativos**, **Com RT**, **Com projeto** e **Desativados**. A busca acha por nome, CNPJ ou cidade.",
      },
      {
        tipo: "atencao",
        texto:
          "Cliente com RT não pode ser excluído: encerre a RT e use **Desativar cliente** no menu ⋮. Em cliente sem RT, **Excluir cliente** apaga também os projetos, o histórico e os documentos dele, sem volta. Na dúvida, desative.",
      },
    ],
    perguntas: [
      {
        pergunta: "Já tenho RTs cadastradas. Preciso cadastrar os clientes de novo?",
        resposta:
          "Não. Cada RT já está ligada a um cliente, criado pelo CNPJ dela. Duas RTs com o mesmo CNPJ ficam no mesmo cliente. Abra **Clientes** e complete o contato e as observações.",
      },
      {
        pergunta: "Mudei o CNPJ na RT. O cliente muda?",
        resposta: "A RT passa para o cliente desse CNPJ (e, se ele não existir, é criado). O cliente antigo continua na lista, com o que já tinha.",
      },
      {
        pergunta: "Cliente conta no limite do CRQ?",
        resposta: "Só se tiver RT em vigor com você. Clientes só com projetos, ou sem nada, não contam.",
      },
    ],
  },

  {
    id: "projetos",
    grupo: "carteira",
    titulo: "Projetos: licença, AFE, parecer e outros serviços com etapas",
    resumo:
      "O trabalho avulso (a renda variável): cada projeto tem cliente, serviço, valor, prazo e etapas que você monta. A plataforma mostra o % concluído, onde travou e o que vence na semana.",
    pagina: "projetos",
    palavras: ["projeto", "serviço", "servico", "etapa", "etapas", "licença sanitária", "licenca", "afe", "anvisa", "parecer", "fds", "poço", "poco", "piscina", "travado", "travar", "prazo", "modelo", "renda variável", "andamento", "porcentagem"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Um projeto é um serviço avulso para um cliente: uma licença sanitária, uma AFE na Anvisa, um parecer técnico, uma FDS, uma análise de água de poço ou de piscina. Ele anda por **etapas** que **você** define, porque cada órgão e cada cidade têm o seu caminho. O % concluído é a conta das etapas feitas sobre o total. Quando uma etapa trava (falta documento do cliente, órgão parado), você diz o motivo e o projeto aparece como **Travado** no painel.",
      },
      {
        tipo: "passos",
        titulo: "Criar um projeto",
        passos: [
          "No menu lateral, clique em **Projetos** e depois em **Novo projeto**. Também dá para começar pela ficha do cliente, aba **Projetos**.",
          "Em **Cliente**, escolha o cliente. Em **Serviço**, escolha o tipo (por exemplo **Licença sanitária**). Se o seu serviço não está na lista, escolha **+ Outro serviço (adicionar ao catálogo)** e digite o nome em **Nome do novo serviço**.",
          "Confira o **Nome do projeto** (vem preenchido com o serviço e o cliente).",
          "Em **Etapas, uma por linha, na ordem**, escreva as etapas. Se você já guardou um modelo para esse serviço, ou se o catálogo do RTQuímico traz etapas sugeridas para ele, elas aparecem aqui: mude o que precisar.",
          "Preencha, se quiser, **Valor combinado (opcional)**, **Como vai cobrar (opcional)**, **Início** e **Prazo de entrega (opcional)**.",
          "Marque **Guardar estas etapas como modelo** para o próximo projeto do mesmo serviço já vir com elas.",
          "Clique em **Criar projeto**. A ficha do projeto abre.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que preencher",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Cliente", "Para quem é o serviço", "Rota Sul"],
          ["Serviço", "O tipo de trabalho; dá para criar um novo", "Licença sanitária"],
          ["Nome do projeto", "Como você chama este trabalho", "Licença sanitária 2027: Rota Sul"],
          ["Etapas, uma por linha, na ordem", "O caminho até entregar. Pode numerar; a numeração é tirada.", "Levantar documentos / Protocolar na vigilância / Vistoria / Retirar a licença"],
          ["Valor combinado (opcional)", "Quanto o cliente vai pagar pelo projeto, em reais", "4.800,00"],
          ["Como vai cobrar (opcional)", "Como combinou o pagamento", "50% na entrada, 50% na entrega"],
          ["Início e Prazo de entrega (opcional)", "As datas do projeto. Passou do prazo sem concluir, aparece como **Atrasado**.", "01/12/2026 e 31/01/2027"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Andar com as etapas",
        passos: [
          "Abra o projeto (na lista, clique no nome ou use o menu ⋮ e **Abrir projeto**).",
          "Clique no círculo à esquerda da etapa quando ela for feita. O % do projeto sobe na hora. Clicar de novo desmarca.",
          "No menu ⋮ da etapa você tem: **Começar esta etapa**, **Travar (dizer o motivo)**, **Destravar**, **Renomear**, **Mover para cima**, **Mover para baixo** e **Remover etapa**. O prazo da etapa fica no campo de data ao lado dela.",
          "Para uma etapa nova, digite o nome no campo do fim da lista e clique em **Adicionar etapa**.",
          "Para registrar o que aconteceu (uma ligação, um protocolo), clique em **Registrar no histórico**: o registro vai para o diário, ligado ao projeto e ao cliente.",
          "Com todas as etapas feitas, clique em **Concluir projeto**.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Licença travada esperando o cliente",
        texto:
          "Na licença sanitária da Rota Sul, as etapas **Levantar documentos** e **Pagar a taxa** estão feitas (50%). Na etapa **Protocolar na vigilância**, falta o alvará dos bombeiros. Você abre o menu ⋮ da etapa, clica em **Travar (dizer o motivo)**, escreve “Aguardando o cliente enviar o alvará atualizado” e clica em **Travar etapa**. O projeto passa a **Travado** e aparece no painel em **Projetos travados**, com o motivo. Quando o alvará chega, menu ⋮ da etapa, **Destravar**. Os nomes deste exemplo são fictícios.",
      },
      {
        tipo: "tabela",
        titulo: "A situação de cada projeto",
        colunas: ["Situação", "Quando aparece"],
        linhas: [
          ["**Em andamento**", "Projeto aberto, sem etapa travada e dentro do prazo."],
          ["**Travado**", "Alguma etapa está travada. Vale mais que o atraso: o painel mostra onde e por quê."],
          ["**Atrasado**", "O prazo de entrega passou e o projeto não foi concluído."],
          ["**Concluído**", "Todas as etapas feitas e o projeto concluído."],
          ["**Cancelado**", "O cliente desistiu. Dá para reabrir no menu ⋮ (**Reabrir projeto**)."],
        ],
      },
      {
        tipo: "dica",
        texto:
          "Montou as etapas de um projeto e gostou? No menu ⋮ do projeto, **Salvar etapas como modelo do serviço**. Os próximos projetos desse serviço já começam com elas.",
      },
      {
        tipo: "atencao",
        texto:
          "Só dá para concluir com todas as etapas feitas: se faltar alguma, aparece “Ainda há N etapas para concluir”. **Excluir projeto** apaga o projeto e as etapas; o histórico e os documentos continuam no cliente.",
      },
    ],
    perguntas: [
      {
        pergunta: "Por que a maioria dos serviços não traz as etapas prontas?",
        resposta:
          "Porque o caminho muda de órgão para órgão e de cidade para cidade, e uma etapa errada atrapalha mais do que ajuda. Só os serviços com etapas que valem em qualquer lugar vêm com sugestão. Nos outros, você monta as suas uma vez e guarda como modelo.",
      },
      {
        pergunta: "Onde vejo quanto tenho a receber dos projetos?",
        resposta:
          "No painel, o quadro de renda mostra a **renda fixa** (honorários mensais das RTs ativas) e a **renda variável** (valor combinado dos projetos em andamento).",
      },
      {
        pergunta: "Projeto conta no limite do CRQ?",
        resposta: "Não. O CRQ limita só as empresas com RT. Projetos avulsos não têm limite.",
      },
    ],
  },

  {
    id: "ia-do-cliente",
    grupo: "carteira",
    titulo: "IA do cliente: pergunte o andamento em linguagem natural",
    resumo:
      "Uma IA que já conhece os dados de cada cliente (RT, projetos, etapas, histórico, documentos) e responde perguntas como “em que pé está a licença?”. Também há uma conversa sobre a carteira toda.",
    pagina: "clientes",
    palavras: ["ia", "inteligência artificial", "assistente", "chat", "chatgpt", "conversa", "perguntar", "andamento", "carteira", "resumo"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Em vez de manter um assistente de IA separado para cada empresa, use a aba **IA do cliente** da ficha. A IA lê na hora os dados que estão na plataforma daquele cliente: RT, projetos com etapas e motivos de trava, os últimos registros do histórico, o nome dos documentos, as observações e os seus lançamentos do Financeiro com ele. Ela responde só com base nesses dados e diz quando algo não está registrado.",
      },
      {
        tipo: "passos",
        titulo: "Perguntar sobre um cliente",
        passos: [
          "No menu lateral, clique em **Clientes** e abra o cliente.",
          "Clique na aba **IA do cliente**.",
          "Clique numa das sugestões (por exemplo “Em que pé está cada projeto deste cliente?”) ou escreva a sua pergunta em **Sua pergunta**.",
          "Clique em **Perguntar**. A resposta aparece em alguns segundos, e a conversa fica guardada para você continuar depois.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Perguntar sobre a carteira toda",
        passos: [
          "No menu lateral, clique em **Projetos** e depois em **Perguntar à IA**.",
          "Pergunte, por exemplo, “Quais projetos estão travados e por quê?” ou “O que vence nesta semana?”.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Antes de ligar para o cliente",
        texto:
          "A Marta, da Rota Sul, liga perguntando da licença. Você abre a ficha, aba **IA do cliente**, e pergunta “O que falta para concluir e o que está travado?”. A IA responde: a licença está em 50%, travada em “Protocolar na vigilância” desde 02/12 esperando o alvará dos bombeiros, e a AFE está em 25%, na etapa “Montar o dossiê”. Os nomes deste exemplo são fictícios.",
      },
      {
        tipo: "dica",
        texto:
          "Quanto mais você registra (etapas, motivos de trava, histórico, observações), melhor a IA responde. Para começar uma conversa do zero, clique em **Apagar conversa**: a IA continua conhecendo o cliente, some só o histórico das perguntas.",
      },
      {
        tipo: "atencao",
        texto:
          "A IA não lê o conteúdo dos arquivos guardados, só o nome. Cada pergunta conta no limite mensal de pedidos à IA (o mesmo do diário, dos POPs e do radar). A conversa é sua: outro químico do escritório não vê as suas perguntas.",
      },
    ],
    perguntas: [
      {
        pergunta: "A IA inventa prazo ou exigência de órgão?",
        resposta:
          "Ela é instruída a usar só os dados da plataforma e a não inventar normas, prazos legais nem exigências. Mesmo assim, confira antes de passar ao cliente qualquer informação que dependa de regra de órgão.",
      },
      {
        pergunta: "O que vai para a IA?",
        resposta:
          "Os dados daquele cliente na plataforma e a sua pergunta. O seu e-mail e o seu CPF não vão. Evite escrever dados pessoais de terceiros nas observações.",
      },
    ],
  },
];

/** Gestão do produto: o catálogo de serviços (fica no fim, junto dos outros assuntos da gestão). */
export const TOPICOS_GESTAO_SERVICOS: Topico[] = [
  {
    id: "gestao-servicos",
    grupo: "gestao",
    titulo: "Serviços: o catálogo dos projetos e as etapas padrão",
    resumo:
      "Na aba Serviços de Clientes e contas, a gestão do produto define os serviços que o químico escolhe em “Novo projeto” (licença sanitária, AFE, parecer...), a ordem deles e, se quiser, as etapas que já vêm sugeridas.",
    pagina: "plataforma",
    papeis: ["superadmin"],
    palavras: ["serviço", "servico", "catálogo", "catalogo", "etapas padrão", "modelo", "projeto", "licença", "afe", "parecer", "fds"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O catálogo vale para todos os escritórios. Cada químico também pode criar serviços só dele (no “Novo projeto”, em **+ Outro serviço**) e guardar o próprio modelo de etapas; quando o escritório tem modelo próprio, ele vale mais que as etapas padrão do catálogo.",
      },
      {
        tipo: "passos",
        titulo: "Cadastrar um serviço",
        passos: [
          "No menu lateral, clique em **Clientes e contas** e depois na aba **Serviços**.",
          "Clique em **Novo serviço**.",
          "Preencha **Nome do serviço** e, se quiser, **Descrição (opcional)**.",
          "Em **Etapas padrão, uma por linha (opcional)**, escreva as etapas na ordem, ou deixe em branco para o químico escrever as dele.",
          "Clique em **Cadastrar serviço**. Aparece “[nome] salvo no catálogo.” e o serviço entra no fim da lista (antes de “Outro serviço”).",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que preencher",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Nome do serviço", "De 2 a 80 caracteres. Não pode repetir um nome do catálogo.", "Laudo de potabilidade"],
          ["Descrição (opcional)", "Uma frase, até 300 caracteres", "Análise da água para consumo humano"],
          ["Etapas padrão, uma por linha (opcional)", "Até 40 etapas, cada uma com até 160 caracteres. Pode numerar; a numeração é tirada.", "Coletar a amostra / Enviar ao laboratório / Emitir o laudo"],
        ],
      },
      {
        tipo: "tabela",
        titulo: "O menu ⋮ de cada serviço",
        colunas: ["Ação", "O que faz"],
        linhas: [
          ["**Editar serviço e etapas**", "Muda nome, descrição e etapas padrão. Projetos que já existem não mudam: as etapas valem para os próximos."],
          ["**Mover para cima** / **Mover para baixo**", "Muda a ordem em que o serviço aparece no “Novo projeto”."],
          ["**Desativar** / **Reativar**", "Desativado some do “Novo projeto”; os projetos que já usam o serviço continuam como estão."],
          ["**Excluir**", "Só aparece em serviço sem nenhum projeto. Apaga o serviço e as etapas padrão dele."],
        ],
      },
      {
        tipo: "dica",
        texto:
          "O painel **Criados pelos escritórios** mostra os serviços que os químicos acrescentaram por conta própria e em quantos escritórios cada um aparece (sem dizer quais). Nome repetido em vários escritórios é candidato a entrar no catálogo.",
      },
      {
        tipo: "atencao",
        texto:
          "Ponha etapas padrão só quando valem em qualquer cidade e órgão. Caminho de licença ou de AFE muda de lugar para lugar: na dúvida, deixe em branco e cada químico monta as dele.",
      },
    ],
    perguntas: [
      {
        pergunta: "Mudei as etapas padrão. Os projetos em andamento mudam?",
        resposta: "Não. As etapas de um projeto são dele; as padrão só aparecem quando alguém cria um projeto novo do serviço.",
      },
      {
        pergunta: "Por que não aparece Excluir num serviço?",
        resposta: "Porque há projetos com ele. Use **Desativar**: ele some do “Novo projeto” e o histórico continua certo.",
      },
    ],
  },
];
