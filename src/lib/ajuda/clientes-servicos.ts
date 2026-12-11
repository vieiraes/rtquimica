// Ajuda do portal do químico consultor: clientes (a ficha de cada empresa ou pessoa atendida), os serviços de
// cada um (a RT e os demais, recorrentes ou não, com etapas opcionais) e a IA que conhece cada cliente.
// Fonte da verdade: src/components/clientes.tsx, src/components/servicos.tsx e src/components/gestao-servicos.tsx.
import type { Topico } from "./tipos";

export const TOPICOS_CLIENTES_SERVICOS: Topico[] = [
  {
    id: "clientes",
    grupo: "carteira",
    titulo: "Clientes: a ficha de cada empresa que você atende",
    resumo:
      "Cada empresa (ou pessoa) que você atende tem uma ficha com os serviços que você vendeu a ela (a RT inclusa), o histórico, os documentos e a IA daquele cliente. Cadastre o cliente uma vez e use em tudo.",
    pagina: "clientes",
    palavras: ["cliente", "empresa", "carteira", "ficha", "cnpj", "cpf", "contato", "whatsapp", "documento", "arquivo", "pdf", "desativar", "excluir", "serviço", "servico", "segmento", "prospecção", "prospeccao"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Primeiro você cadastra o **cliente**; depois cria para ele os **serviços** que vendeu. A **responsabilidade técnica** (a RT) é um desses serviços, com as regras extras do CRQ. Os outros podem ser **recorrentes** (um valor todo mês, como uma consultoria mensal) ou **não recorrentes** (um valor pelo serviço inteiro, como uma licença sanitária, uma AFE Anvisa, um parecer técnico ou uma FDS). Em **Clientes** fica tudo de cada um junto. Quem já tem RT cadastrada não precisa fazer nada: o cliente foi criado sozinho, pelo CNPJ da RT.",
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
          ["Segmento", "O tipo de empresa. Escolha uma das sugestões (aparecem ao digitar) ou escreva o seu. Numa empresa em prospecção, o segmento traz os serviços que esse tipo de empresa costuma contratar.", "Saneantes e produtos de limpeza"],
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
          ["**Resumo**", "O contato, os cartões **Recorrente por mês** (a RT e os outros serviços recorrentes ativos do cliente) e **Em andamento** (os serviços não recorrentes abertos, com quantos travaram), o painel **Serviços ativos** (onde está cada um e o que travou), os últimos registros do histórico e o link **Novo serviço para <cliente>**."],
          ["**Serviços**", "Tudo o que você vende a este cliente: a RT, os recorrentes e os não recorrentes. O botão **Novo serviço** já vem com o cliente escolhido."],
          ["**Histórico**", "Tudo o que foi registrado no diário para este cliente: da RT, dos outros serviços ou só do cliente."],
          ["**Documentos**", "Os arquivos do cliente: FDS, laudo, parecer, licença, protocolo. Até 20 MB cada."],
          ["**IA do cliente**", "Uma conversa com a IA que já conhece os dados deste cliente (veja “IA do cliente”)."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "No alto da ficha ficam os botões **Novo serviço** e **Registrar no histórico** e o menu ⋮ com **Editar cliente**, **Nova proposta** e **Desativar cliente**. Numa empresa em prospecção, o botão principal é **Nova proposta** (veja “Prospecção e proposta comercial”).",
      },
      {
        tipo: "passos",
        titulo: "Criar um serviço para o cliente",
        passos: [
          "Abra a ficha do cliente e clique em **Novo serviço** (ou, na lista de clientes, abra o menu ⋮ da linha e clique em **Novo serviço**).",
          "O formulário **Novo serviço** abre com o cliente já escolhido. Em **Serviço**, escolha o tipo e preencha o resto (veja o assunto “Serviços”).",
          "Para uma RT, escolha **Responsabilidade técnica (RT)** e clique em **Continuar no formulário da RT**: a janela **Nova RT** abre já com a empresa do cliente.",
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
        tipo: "tabela",
        titulo: "A lista de clientes e o menu ⋮ de cada linha",
        colunas: ["Item", "O que faz"],
        linhas: [
          ["Filtros **Clientes**, **Prospecção**, **Com RT** e **Desativados**", "Mostram os clientes ativos (sem as empresas em prospecção), as empresas em prospecção, só os que têm RT ou os desativados. A busca **Buscar por nome, CNPJ, cidade...** acha por nome, CNPJ ou cidade."],
          ["Colunas **Cliente**, **RT**, **Outros serviços** e **Cidade**", "Quem é o cliente (com o segmento embaixo), se tem RT em vigor, quantos outros serviços ele tem e onde fica. No filtro **Prospecção**, as colunas são **Empresa**, **Necessidade**, **Propostas** (quantas em aberto) e **Cidade**."],
          ["**Abrir ficha**", "Abre a ficha do cliente (o mesmo que clicar no nome)."],
          ["**Editar cliente** (ou **Editar empresa**, em prospecção)", "Muda os dados do cadastro e o contato."],
          ["**Nova proposta**", "Abre o formulário **Nova proposta** com o cliente já escolhido."],
          ["**Novo serviço**", "Só em cliente. Abre o formulário **Novo serviço** com o cliente já escolhido."],
          ["**Virar cliente (já contratou)**", "Só em empresa em prospecção. Passa a empresa para cliente sem precisar de proposta (por exemplo, fechou por telefone)."],
          ["**Registrar no histórico**", "Abre o registro do diário já com este cliente."],
          ["**Desativar cliente** / **Reativar cliente**", "Desativado sai das listas; os dados ficam guardados e dá para reativar."],
          ["**Excluir cliente**", "Só em cliente sem RT. Apaga o cliente, os serviços e os documentos dele, sem volta."],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Cliente sem RT, só com um serviço",
        texto:
          "A Essenza Cosméticos não tem você como RT, mas contratou um parecer técnico. Em **Clientes**, você clica em **Novo cliente**, digita o CNPJ, confere os dados e salva. Na ficha, clica em **Novo serviço**, escolhe **Parecer técnico** em **Serviço** e deixa **Recorrente** desmarcado. A Essenza não entra na conta das empresas do CRQ, porque não tem RT. Os nomes deste exemplo são fictícios.",
      },
      {
        tipo: "atencao",
        texto:
          "Cliente com RT não pode ser excluído: encerre a RT e use **Desativar cliente** no menu ⋮. Em cliente sem RT, **Excluir cliente** apaga também os serviços, o histórico e os documentos dele, sem volta. Na dúvida, desative.",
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
        resposta: "Só se tiver RT em vigor com você. Clientes só com outros serviços, ou sem nada, não contam.",
      },
    ],
  },

  {
    id: "propostas",
    grupo: "carteira",
    titulo: "Prospecção e proposta comercial: da empresa interessada ao serviço contratado",
    resumo:
      "Anote a empresa que ainda não contratou e o problema dela, faça a proposta com o que será entregue, o valor, as condições e a validade, baixe o PDF para mandar e, quando o cliente responder, marque se aceitou ou recusou.",
    pagina: "clientes",
    palavras: ["proposta", "orçamento", "orcamento", "prospecção", "prospeccao", "prospect", "lead", "segmento", "necessidade", "aceitou", "recusou", "pdf", "escopo", "validade", "comercial", "venda"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Toda venda começa antes do contrato: a empresa tem um problema (uma licença pendente, uma exigência de um cliente dela, uma fiscalização) e você faz uma proposta. No RTQuímico, a empresa que ainda não contratou fica em **Clientes**, no filtro **Prospecção**. A proposta é um serviço na situação **Proposta**: ela tem o mesmo cliente, tipo, valor e etapas de um serviço, mais o que será entregue, as condições e a validade. Quando o cliente aceita, a proposta vira o serviço ativo, sem digitar nada de novo, e a empresa passa a cliente.",
      },
      {
        tipo: "passos",
        titulo: "Anotar uma empresa em prospecção",
        passos: [
          "No menu lateral, clique em **Clientes** e depois no filtro **Prospecção**.",
          "Clique em **Nova empresa em prospecção**. A caixa **Em prospecção** já vem marcada.",
          "Preencha o CNPJ (ou escolha **Sem documento**), o nome e o **Segmento** (por exemplo, **Saneantes e produtos de limpeza**).",
          "Em **Necessidade da empresa**, escreva o problema dela: é o que vai guiar a proposta.",
          "Clique em **Cadastrar empresa**. A ficha abre com o painel **Em prospecção**.",
        ],
      },
      {
        tipo: "tela",
        imagem: "prospeccao",
        legenda: "A ficha de uma empresa em prospecção, na aba Resumo. Olhe o painel Em prospecção com a necessidade e os botões Propor (os serviços que o segmento costuma contratar) e, abaixo, o painel Propostas em aberto.",
      },
      {
        tipo: "texto",
        texto:
          "**Os serviços sugeridos.** Com o segmento preenchido, o painel **Em prospecção** mostra os serviços que esse tipo de empresa costuma contratar, cada um num botão **Propor <serviço>** (por exemplo, **Propor AFE Anvisa** numa empresa de saneantes). É só sugestão, para não esquecer nada na conversa: confira as exigências do caso e as suas atribuições no CRQ.",
      },
      {
        tipo: "passos",
        titulo: "Fazer a proposta",
        passos: [
          "Na ficha da empresa, clique em **Nova proposta** ou num dos botões **Propor <serviço>**. Também dá para começar em **Serviços**, botão **Nova proposta**, ou no **Novo serviço**, escolhendo **Proposta** no alto.",
          "Confira **Cliente** e **Serviço** (no botão **Propor**, o serviço já vem escolhido) e o **Nome do serviço**.",
          "Em **O que será entregue**, escreva uma entrega por linha. É a parte principal do PDF.",
          "Preencha o valor, **Como vai cobrar (opcional)**, **Início** (o início previsto) e o prazo ou o fim do contrato.",
          "Em **Proposta válida até (opcional)**, ponha a data limite para o cliente responder.",
          "Em **Condições (opcional)**, escreva o que está incluído e o que não está (taxas dos órgãos, deslocamento, visitas).",
          "Se quiser, escreva as **Etapas**: elas vão no PDF como o roteiro do trabalho.",
          "Clique em **Criar proposta**. A ficha da proposta abre.",
        ],
      },
      {
        tipo: "tela",
        imagem: "nova-proposta",
        legenda: "A janela Nova proposta, aberta pelo botão Propor GHS e rotulagem. Olhe a escolha Contratado ou Proposta no alto, o campo O que será entregue, as Condições e a Proposta válida até.",
      },
      {
        tipo: "tabela",
        titulo: "O que a proposta tem a mais que um serviço",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["O que será entregue", "Uma entrega por linha. Obrigatório na proposta.", "Levantamento dos documentos / Petição de AFE na Anvisa / Acompanhamento até a publicação"],
          ["Condições (opcional)", "O que está incluído e o que fica por conta do cliente", "Taxas da Anvisa por conta do cliente. Visitas na fábrica incluídas."],
          ["Proposta válida até (opcional)", "Até quando o cliente pode aceitar. Perto de vencer, a proposta aparece em **O que fazer agora**, no Dashboard.", "30/12/2026"],
        ],
      },
      {
        tipo: "tela",
        imagem: "proposta-ficha",
        legenda: "A ficha de uma proposta. Olhe a etiqueta Proposta, a linha com a data, a validade e o início previsto, os botões Baixar PDF da proposta e Cliente aceitou e o painel Proposta comercial.",
      },
      {
        tipo: "passos",
        titulo: "Mandar o PDF e registrar a resposta",
        passos: [
          "Na ficha da proposta, clique em **Baixar PDF da proposta**. O PDF sai com os seus dados (nome e CRQ), o cliente, o serviço, o que será entregue, as etapas, o prazo, o valor, as condições, a validade e a linha para o aceite. As **Observações** não vão no PDF.",
          "Mande o PDF ao cliente (e-mail ou WhatsApp). Se quiser, registre o envio no histórico: menu ⋮, **Registrar no histórico**.",
          "Cliente aceitou: clique em **Cliente aceitou** e confirme. A proposta vira serviço **Ativo** (ou **Em andamento**), o início passa a ser hoje se a data prevista já passou e a empresa sai da prospecção.",
          "Cliente recusou: menu ⋮, **Cliente recusou**. A proposta fica como **Recusada** no filtro **Propostas**. Se ele mudar de ideia, menu ⋮, **Reabrir proposta**.",
        ],
      },
      {
        tipo: "texto",
        texto:
          "**A proposta de RT.** Dá para propor a responsabilidade técnica como qualquer serviço: em **Serviço**, escolha **Responsabilidade técnica (RT)** com **Proposta** marcada (ou clique em **Propor RT**). Ela é recorrente, com o honorário por mês, e **não conta no limite do CRQ** enquanto é proposta. Quando o cliente aceita, o botão **Cliente aceitou** abre a janela **RT da proposta aceita**, já com a empresa e o honorário: complete o documento e a vigência e clique em **Cadastrar RT**. Só aí a RT passa a contar no limite e o prazo de 24 h para comunicar o início ao CRQ começa. O serviço da proposta vira o serviço da RT (não nasce outro).",
      },
      {
        tipo: "tabela",
        titulo: "Onde as propostas aparecem",
        colunas: ["Lugar", "O que mostra"],
        linhas: [
          ["**Serviços**, filtro **Propostas**", "As propostas em aberto (**Proposta**, “Aguardando o cliente”) e as recusadas, com a validade na coluna **Prazo**."],
          ["Ficha do cliente, painel **Propostas em aberto**", "As propostas que esperam resposta desse cliente."],
          ["**Dashboard**, **O que fazer agora**", "Propostas sem resposta com a validade nos próximos dias; vencida aparece como urgente."],
          ["Dashboard, cartão **Clientes ativos**", "Conta só os clientes; as empresas em prospecção aparecem à parte, em “N em prospecção”."],
          ["**IA do cliente**", "A IA sabe que a empresa está em prospecção, a necessidade dela e as propostas em aberto: dá para pedir um rascunho de mensagem ou o que falta perguntar."],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Saneante que vai começar a fabricar",
        texto:
          "A Limpa Bem vai fabricar desinfetante. Em **Clientes › Prospecção**, você cadastra a empresa com o segmento **Saneantes e produtos de limpeza** e a necessidade “precisa de AFE, rótulos no padrão GHS e um responsável técnico”. Na ficha, clica em **Propor AFE Anvisa**, escreve as entregas, 5.200,00 em **Valor do serviço**, “50% no aceite, 50% no protocolo” em **Como vai cobrar** e a validade. Clica em **Criar proposta**, baixa o PDF e manda pelo WhatsApp. Uma semana depois o cliente aceita: você clica em **Cliente aceitou**, a AFE fica **Em andamento** e a Limpa Bem passa a cliente. Os nomes deste exemplo são fictícios.",
      },
      {
        tipo: "atencao",
        texto:
          "Serviço contratado não volta a ser proposta: depois do aceite, a proposta é um serviço como os outros. Na proposta, as etapas podem ser montadas, mas só são marcadas depois do aceite. **Excluir proposta** (menu ⋮ da ficha) apaga a proposta; o histórico e os documentos continuam no cliente.",
      },
    ],
    perguntas: [
      {
        pergunta: "A empresa fechou comigo por telefone, sem proposta. O que faço?",
        resposta:
          "Na ficha dela, menu ⋮, **Virar cliente (já contratou)**, e crie o serviço em **Novo serviço (já contratado)**. Ou crie o serviço direto com **Contratado** marcado: assim que um serviço fica ativo, a empresa sai da prospecção sozinha.",
      },
      {
        pergunta: "Posso fazer mais de uma proposta para a mesma empresa?",
        resposta: "Pode. Cada serviço é uma proposta (por exemplo, a AFE e a rotulagem GHS separadas). Ela pode aceitar uma e recusar a outra.",
      },
      {
        pergunta: "Proposta de RT conta no limite do CRQ?",
        resposta: "Não. Só a RT cadastrada conta. A proposta de RT passa a contar quando o cliente aceita e você cadastra a RT pela janela **RT da proposta aceita**.",
      },
      {
        pergunta: "Mudei o valor depois de mandar o PDF. E agora?",
        resposta: "Na ficha da proposta, menu ⋮, **Editar proposta**, mude o que precisar e baixe o PDF de novo. O PDF sempre sai com os dados atuais.",
      },
    ],
  },

  {
    id: "servicos",
    grupo: "carteira",
    titulo: "Serviços: tudo o que você vende a cada cliente",
    resumo:
      "Cada serviço tem cliente, tipo, valor e datas. Ele é recorrente (um valor todo mês) ou não recorrente (um valor pelo serviço inteiro) e pode ter etapas, se você quiser acompanhar o andamento. A RT é um desses serviços, com as regras do CRQ.",
    pagina: "servicos",
    palavras: [
      "serviço",
      "servico",
      "responsabilidade técnica",
      "rt",
      "ficha do serviço",
      "novo serviço",
      "recorrente",
      "não recorrente",
      "mensal",
      "mensalidade",
      "consultoria",
      "etapa",
      "etapas",
      "licença sanitária",
      "licenca",
      "afe",
      "anvisa",
      "parecer",
      "fds",
      "poço",
      "poco",
      "piscina",
      "travado",
      "travar",
      "prazo",
      "modelo",
      "andamento",
      "concluir",
      "encerrar",
      "reativar",
      "reabrir",
      "cancelar",
      "catálogo",
      "porcentagem",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Um **serviço** é o que você vendeu a um cliente: a responsabilidade técnica, uma consultoria mensal, uma licença sanitária, uma AFE na Anvisa, um parecer técnico, uma FDS, uma análise de água de poço ou de piscina. Todo serviço é marcado como **recorrente** ou **não recorrente**, e isso muda como ele aparece no painel e como termina. A RT é um serviço como os outros, sempre recorrente, com regras extras do CRQ (documento, vigência, comunicação e o limite de empresas) que ficam na ficha dela.",
      },
      {
        tipo: "tabela",
        titulo: "Recorrente ou não recorrente",
        colunas: ["", "Recorrente", "Não recorrente"],
        linhas: [
          ["Valor", "Por mês (**Valor por mês**). A lista mostra “/mês”.", "Do serviço inteiro (**Valor do serviço**)."],
          ["Situação enquanto vale", "**Ativo**", "**Em andamento** (ou **Travado**, ou **Atrasado** se passou do prazo)"],
          ["Como termina", "**Encerrar serviço**: passa a **Encerrado**. Dá para reativar.", "**Concluir serviço** (só com todas as etapas concluídas): passa a **Concluído**. Ou **Cancelar serviço**: passa a **Cancelado**. Dá para reabrir."],
          ["Data de fim", "**Fim do contrato (opcional)**", "**Prazo de entrega (opcional)**"],
          ["Onde entra no Dashboard", "Cartão **Recorrente por mês**", "Cartão **Em andamento**"],
          ["Exemplos", "Responsabilidade técnica, consultoria mensal", "Licença sanitária, AFE Anvisa, parecer técnico, FDS"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "As **etapas** são opcionais em qualquer serviço, e quem monta é você, porque cada órgão e cada cidade têm o seu caminho. Com etapas, o serviço mostra o % concluído (etapas feitas sobre o total), onde está agora e o que vence na semana. Quando uma etapa trava (falta documento do cliente, órgão parado), você diz o motivo e o serviço aparece como **Travado** no painel. Sem etapas, o serviço fica só com valor, datas e histórico.",
      },
      {
        tipo: "passos",
        titulo: "Criar um serviço",
        passos: [
          "No menu lateral, clique em **Serviços** e depois em **Novo serviço** (no canto superior direito da página; no celular há outro botão, largo, no fim da barra de busca e filtros). Também dá para começar pela ficha do cliente, botão **Novo serviço**: aí o cliente já vem escolhido.",
          "No alto, deixe **Contratado** (o cliente já fechou). Se você ainda vai mandar uma proposta, escolha **Proposta** (veja “Prospecção e proposta comercial”).",
          "Em **Cliente**, escolha o cliente. Se ele ainda não existe, cadastre antes em **Clientes** (para uma RT, dá para deixar **Empresa nova (cadastrar pelo CNPJ)**).",
          "Em **Serviço**, escolha o tipo (por exemplo **Licença sanitária**). Os tipos que você mesmo criou aparecem com “(seu)”. Se for uma RT, escolha **Responsabilidade técnica (RT)**, a primeira opção, e siga a dica logo abaixo.",
          "Confira o **Nome do serviço** (vem preenchido com o tipo e o cliente).",
          "Confira a caixa **Recorrente**: ela vem marcada ou não conforme o tipo, e você pode mudar neste serviço.",
          "Preencha, se quiser, o valor (**Valor por mês (opcional)** ou **Valor do serviço (opcional)**), **Como vai cobrar (opcional)**, **Início** e a data de fim (**Fim do contrato (opcional)** ou **Prazo de entrega (opcional)**).",
          "Em **Etapas (opcional), uma por linha, na ordem**, escreva as etapas, se quiser acompanhar o andamento. Se você já guardou um modelo para esse tipo, ou se o catálogo do RTQuímico traz etapas sugeridas para ele, elas já aparecem aqui: mude o que precisar ou apague tudo.",
          "Marque **Guardar estas etapas como modelo de <tipo>** para o próximo serviço do mesmo tipo já vir com elas.",
          "Escreva, se quiser, as **Observações** e clique em **Criar serviço**.",
        ],
      },
      {
        tipo: "tela",
        imagem: "novo-servico",
        legenda: "A janela Novo serviço com Responsabilidade técnica (RT) escolhida. Olhe o campo Cliente com Empresa nova (cadastrar pelo CNPJ), a nota sobre as regras do CRQ e o botão Continuar no formulário da RT no rodapé.",
      },
      {
        tipo: "tabela",
        titulo: "O que preencher no Novo serviço",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Cliente", "Para quem é o serviço, entre os clientes ativos", "Rota Sul"],
          ["Serviço", "O tipo de trabalho. A primeira opção é a RT; a última, **+ Outro serviço (adicionar ao seu catálogo)**", "Licença sanitária"],
          ["Nome do serviço", "Como você chama este trabalho. Aparece na ficha, no painel e para a IA.", "Licença sanitária 2027: Rota Sul"],
          ["Recorrente", "Marcado: cobra todo mês e fica ativo até você encerrar. Desmarcado: um valor pelo serviço inteiro, que termina quando é concluído.", "Desmarcado"],
          ["Valor por mês (opcional) ou Valor do serviço (opcional)", "Quanto o cliente paga, em reais: por mês, se recorrente; pelo serviço inteiro, se não", "4.800,00"],
          ["O que será entregue (opcional)", "As entregas, uma por linha. Na proposta, é obrigatório e vai no PDF.", "Levantamento dos documentos / Protocolo na vigilância"],
          ["Como vai cobrar (opcional)", "Como combinou o pagamento", "50% na entrada, 50% na entrega"],
          ["Início", "Quando o serviço começa. Obrigatório.", "01/12/2026"],
          ["Fim do contrato (opcional) ou Prazo de entrega (opcional)", "Até quando vale o contrato (recorrente) ou quando você precisa entregar (não recorrente). Não pode ser antes do início. Não recorrente que passa do prazo sem concluir aparece como **Atrasado**.", "31/01/2027"],
          ["Etapas (opcional), uma por linha, na ordem", "O caminho até entregar. Pode numerar; a numeração é tirada. Em branco, o serviço fica sem etapas.", "Levantar documentos / Protocolar na vigilância / Vistoria / Retirar a licença"],
          ["Condições (opcional)", "O que está incluído e o que fica por conta do cliente", "Taxas dos órgãos por conta do cliente"],
          ["Guardar estas etapas como modelo de <tipo>", "Caixa de marcar: o próximo serviço deste tipo já começa com estas etapas", "Marcada"],
          ["Observações", "O que vale lembrar sobre este serviço. A IA também lê.", "Cliente pediu prioridade na vistoria."],
        ],
      },
      {
        tipo: "dica",
        texto:
          "**Para uma RT**, escolha **Responsabilidade técnica (RT)** em **Serviço**: o botão do fim vira **Continuar no formulário da RT** e abre a janela **Nova RT** (veja “Cadastrar uma RT”). Em **Cliente**, escolha o cliente ou deixe **Empresa nova (cadastrar pelo CNPJ)**: o formulário cadastra a empresa pelo CNPJ. O caminho da RT é sempre o **Novo serviço**: não há um botão separado de Nova RT.",
      },
      {
        tipo: "texto",
        texto:
          "**O catálogo.** Os tipos que o RTQuímico traz hoje são: Responsabilidade técnica, Consultoria mensal (recorrente), Licença sanitária, Regularização no CRQ, AFE Anvisa, Produtos controlados, Parecer técnico, Elaboração e revisão de FDS, GHS e rotulagem, Elaboração de POP, Água de poço, Treinamento, Diagnóstico técnico, Transporte de produtos químicos, Consultoria técnica, Piscina e Outro serviço. Se o seu tipo de serviço não está na lista, crie o seu, como abaixo.",
      },
      {
        tipo: "passos",
        titulo: "Criar um tipo de serviço seu",
        passos: [
          "No **Novo serviço**, em **Serviço**, escolha **+ Outro serviço (adicionar ao seu catálogo)**.",
          "Em **Nome do novo serviço**, digite o nome (por exemplo, “Laudo de potabilidade”).",
          "Marque **Normalmente é recorrente (cobra todo mês)** se for o caso.",
          "Clique em **Adicionar**. O tipo entra no catálogo do seu escritório, com “(seu)” ao lado, e já fica escolhido. Para desistir, clique em **Voltar**.",
        ],
      },
      {
        tipo: "texto",
        texto:
          "**A lista de serviços.** A página **Serviços** é uma lista só, com todos os serviços, a RT inclusa. No alto ficam: a busca **Buscar por serviço, cliente ou número da RT...**; os filtros **Ativos**, **Propostas** (as que esperam resposta e as recusadas), **Travados**, **Concluídos e encerrados**, **Cancelados** e **Todos**, cada um com a contagem; o seletor **Todos os tipos** (para ver só um tipo: para as RTs, escolha **Responsabilidade técnica**); o seletor **Recorrentes e não recorrentes**, **Só recorrentes** ou **Só não recorrentes**; o botão **Perguntar à IA**, que abre a conversa sobre a carteira toda (veja “IA do cliente”); e o botão **Nova proposta**. Se você guardou nos favoritos o endereço antigo das RTs ou da Conformidade, ele abre esta mesma lista, já filtrada por **Responsabilidade técnica**.",
      },
      {
        tipo: "tela",
        imagem: "servicos-lista",
        legenda: "A lista de Serviços. Olhe os filtros no alto (situação, tipo e recorrência), as colunas Serviço, Onde está, Valor, Prazo e Situação e o menu ⋮ no fim de cada linha. A RT aparece como as outras, com o tipo Responsabilidade técnica.",
      },
      {
        tipo: "tabela",
        titulo: "As colunas da lista",
        colunas: ["Coluna", "O que mostra", "Exemplo"],
        linhas: [
          ["**Serviço**", "O nome, o cliente e o tipo; “recorrente” quando for. Clique para abrir a ficha do serviço.", "Licença sanitária 2027: Rota Sul · Rota Sul · Licença sanitária"],
          ["**Onde está**", "A etapa atual e o %; se travou, a etapa e o motivo. Na RT, o documento e a etiqueta do CRQ. Sem etapas, “Sem etapas”.", "Vistoria · Em andamento · 50%"],
          ["**Valor**", "O valor do serviço; nos recorrentes, com “/mês”.", "R$ 1.200,00/mês"],
          ["**Prazo**", "Nos recorrentes, “até” a data de fim e “termina em X dias”; nos não recorrentes, o prazo e quantos dias faltam (ou de atraso); na RT, a vigência.", "até 30/06/2027 · termina em 202 dias"],
          ["**Situação**", "Proposta, Recusada, Ativo, Em andamento, Travado, Atrasado, Encerrado, Concluído ou Cancelado; na RT, o status dela.", "Travado"],
        ],
      },
      {
        tipo: "tabela",
        titulo: "O menu ⋮ de um serviço na lista",
        colunas: ["Ação", "Quando aparece", "O que faz"],
        linhas: [
          ["**Abrir serviço**", "Sempre", "Abre a ficha do serviço."],
          ["**Abrir cliente**", "Sempre", "Abre a ficha do cliente."],
          ["**Encerrar serviço**", "Recorrente ativo", "Pede confirmação e passa o serviço a **Encerrado**: ele sai do recorrente por mês."],
          ["**Concluir serviço**", "Não recorrente ativo, com todas as etapas concluídas (ou sem etapas)", "Passa o serviço a **Concluído**."],
          ["**Cancelar serviço**", "Não recorrente ativo", "Pede confirmação e passa o serviço a **Cancelado**."],
          ["**Reativar serviço**", "Recorrente encerrado ou cancelado", "Volta a **Ativo**."],
          ["**Reabrir serviço**", "Não recorrente concluído ou cancelado", "Volta a **Em andamento**."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "Na linha de uma proposta, o menu ⋮ traz **Abrir proposta**, **Abrir cliente**, **Baixar PDF da proposta**, **Cliente aceitou** e **Cliente recusou** (na recusada, **Reabrir proposta**). Na linha de uma RT, o menu ⋮ traz **Abrir serviço**, **Abrir cliente** e as ações da RT, conforme a situação dela: **Editar RT**, **Comunicação ao CRQ**, **Desfazer comunicação do início**, **Desfazer comunicação do encerramento**, **Desfazer encerramento** e **Encerrar RT** (veja os assuntos do grupo “Responsabilidades técnicas”).",
      },
      {
        tipo: "passos",
        titulo: "A ficha do serviço e as etapas",
        passos: [
          "Abra o serviço (na lista, clique no nome ou use o menu ⋮ e **Abrir serviço**). No alto ficam o nome com a situação e a linha cliente · tipo · recorrente ou não recorrente · valor. O botão **Serviços** volta para a lista.",
          "Clique no círculo à esquerda da etapa quando ela for feita. A barra de % (que só aparece quando há etapas) sobe na hora. Clicar de novo desmarca.",
          "No menu ⋮ da etapa você tem: **Começar esta etapa**, **Travar (dizer o motivo)**, **Destravar**, **Renomear**, **Mover para cima**, **Mover para baixo** e **Remover etapa**. O prazo da etapa fica no campo de data ao lado dela.",
          "Para uma etapa nova, digite o nome no campo do fim do painel **Etapas** e clique em **Adicionar etapa**.",
          "Para registrar o que aconteceu (uma ligação, um protocolo), clique em **Registrar no histórico**: o registro vai para o diário, ligado ao serviço e ao cliente, e aparece no painel **Histórico do serviço**. Os arquivos do serviço ficam em **Documentos do serviço**.",
          "Para terminar: no recorrente, clique em **Encerrar serviço**; no não recorrente, com todas as etapas feitas, clique em **Concluir serviço**.",
        ],
      },
      {
        tipo: "tela",
        imagem: "servico-rt-ficha",
        legenda: "A ficha do serviço de uma RT. Olhe o cabeçalho com o cliente, o documento e a vigência, e logo abaixo os painéis Responsabilidade técnica (com a linha Regra do CRQ) e Comunicação ao CRQ (Início e Encerramento).",
      },
      {
        tipo: "tabela",
        titulo: "O menu ⋮ da ficha do serviço",
        colunas: ["Ação", "O que faz"],
        linhas: [
          ["**Editar serviço**", "Muda os dados do serviço: cliente, tipo, nome, recorrente, valor, cobrança, datas e observações. As etapas mudam na própria ficha."],
          ["**Abrir cliente**", "Abre a ficha do cliente."],
          ["**Salvar etapas como modelo do tipo**", "Só com etapas. Os próximos serviços deste tipo já começam com elas."],
          ["**Cancelar serviço**", "Só em não recorrente ativo. Pede confirmação; dá para reabrir depois."],
          ["**Reativar serviço** / **Reabrir serviço**", "Em serviço encerrado, concluído ou cancelado: volta a valer."],
          ["**Excluir serviço**", "Pede confirmação e apaga o serviço e as etapas. O histórico e os documentos continuam no cliente."],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Licença travada esperando o cliente",
        texto:
          "Na licença sanitária da Rota Sul (não recorrente), as etapas **Levantar documentos** e **Pagar a taxa** estão feitas (50%). Na etapa **Protocolar na vigilância**, falta o alvará dos bombeiros. Você abre o menu ⋮ da etapa, clica em **Travar (dizer o motivo)**, escreve “Aguardando o cliente enviar o alvará atualizado” e clica em **Travar etapa**. O serviço passa a **Travado** e aparece no Dashboard, no painel **O que fazer agora**, com o motivo. Quando o alvará chega, menu ⋮ da etapa, **Destravar**. Os nomes deste exemplo são fictícios.",
      },
      {
        tipo: "exemplo",
        titulo: "Consultoria mensal",
        texto:
          "A Rota Sul também contratou uma consultoria mensal. Em **Novo serviço**, você escolhe a Rota Sul e o tipo **Consultoria mensal**; a caixa **Recorrente** já vem marcada. Digita 1.200,00 em **Valor por mês (opcional)**, “todo dia 10, por boleto” em **Como vai cobrar (opcional)** e deixa as etapas em branco. Clica em **Criar serviço**. O serviço fica **Ativo** e os R$ 1.200,00 entram no cartão **Recorrente por mês** do Dashboard. Quando o contrato acabar, você clica em **Encerrar serviço**. Os nomes deste exemplo são fictícios.",
      },
      {
        tipo: "tabela",
        titulo: "A situação de cada serviço",
        colunas: ["Situação", "Quando aparece"],
        linhas: [
          ["**Proposta**", "Proposta enviada, esperando a resposta do cliente. Não entra nos totais do Dashboard."],
          ["**Recusada**", "O cliente recusou a proposta. Dá para reabrir."],
          ["**Ativo**", "Serviço recorrente valendo."],
          ["**Em andamento**", "Serviço não recorrente aberto, sem etapa travada e dentro do prazo."],
          ["**Travado**", "Alguma etapa está travada (em qualquer serviço). Vale mais que o atraso: o painel mostra onde e por quê."],
          ["**Atrasado**", "Serviço não recorrente com o prazo de entrega vencido e ainda não concluído."],
          ["**Encerrado**", "Serviço recorrente que você encerrou. Dá para reativar."],
          ["**Concluído**", "Serviço não recorrente concluído, com todas as etapas feitas. Dá para reabrir."],
          ["**Cancelado**", "O cliente desistiu. Dá para reativar ou reabrir no menu ⋮."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**A ficha do serviço de uma RT.** É a mesma ficha dos outros serviços, com o que a RT tem a mais. No cabeçalho ficam os botões **Editar RT** e **Registrar no histórico** e o menu ⋮ (**Mudar o nome do serviço**, **Abrir cliente**, **Comunicação ao CRQ**, os de desfazer e **Encerrar RT**). Abaixo vêm o painel **Responsabilidade técnica** (**Documento**, **Regional**, **Vigência**, **Honorário** e **Regra do CRQ**, por exemplo “Você é RT de 3 de 6 empresas que o CRQ permite”), o painel **Comunicação ao CRQ** (linhas **Início** e **Encerramento**, com os botões **Comunicar início** e **Comunicar encerramento** quando falta comunicar) e o bloco **Conformidade** (a revisão da empresa; veja “Conformidade: revisar cada empresa”), que some quando a RT é encerrada. Depois vêm, como em qualquer serviço, **Etapas**, **Histórico do serviço** e **Documentos do serviço**. O valor, as datas e a situação do serviço da RT vêm da própria RT: mude em **Editar RT** ou **Encerrar RT**.",
      },
      {
        tipo: "dica",
        texto:
          "Montou as etapas de um serviço e gostou? No menu ⋮ da ficha, **Salvar etapas como modelo do tipo**. Os próximos serviços desse tipo já começam com elas.",
      },
      {
        tipo: "atencao",
        texto:
          "Um serviço não recorrente só pode ser concluído com todas as etapas feitas: se faltar alguma, o botão **Concluir serviço** fica desabilitado com o aviso “Falta(m) N etapa(s) para concluir.” **Excluir serviço** apaga o serviço e as etapas; o histórico e os documentos continuam no cliente.",
      },
    ],
    perguntas: [
      {
        pergunta: "Preciso cadastrar etapas em todo serviço?",
        resposta:
          "Não. As etapas são opcionais. Use quando quiser acompanhar o andamento (uma licença, uma implantação). Uma consultoria mensal, por exemplo, pode ficar sem etapas: só valor, datas e histórico.",
      },
      {
        pergunta: "Por que a maioria dos tipos não traz as etapas prontas?",
        resposta:
          "Porque o caminho muda de órgão para órgão e de cidade para cidade, e uma etapa errada atrapalha mais do que ajuda. Só os tipos com etapas que valem em qualquer lugar vêm com sugestão. Nos outros, você monta as suas uma vez e guarda como modelo.",
      },
      {
        pergunta: "Marquei recorrente por engano. Dá para mudar?",
        resposta: "Dá. Na ficha do serviço, menu ⋮, **Editar serviço**, marque ou desmarque **Recorrente** e salve. O valor passa a ser lido por mês ou pelo serviço inteiro.",
      },
      {
        pergunta: "Onde vejo quanto tenho a receber dos serviços?",
        resposta:
          "No Dashboard, o cartão **Recorrente por mês** soma os honorários das RTs ativas e o valor por mês dos outros serviços recorrentes ativos; o cartão **Em andamento** soma o valor dos serviços não recorrentes em andamento. O que já foi lançado e recebido fica no **Financeiro**.",
      },
      {
        pergunta: "Onde ficaram a lista de RTs, o Quadro do CRQ e a Conformidade?",
        resposta:
          "A lista das RTs é a própria lista de **Serviços**, filtrada em **Todos os tipos › Responsabilidade técnica**. A comunicação ao CRQ e a Conformidade ficam na ficha do serviço da RT: clique na linha da RT. O Quadro do CRQ, com cartões para arrastar, não existe mais: a comunicação é feita pelo painel **Comunicação ao CRQ** da ficha.",
      },
      {
        pergunta: "Serviço conta no limite do CRQ?",
        resposta: "Só a RT cadastrada. O CRQ limita as empresas com RT; os outros serviços e a proposta de RT não contam.",
      },
    ],
  },

  {
    id: "ia-do-cliente",
    grupo: "carteira",
    titulo: "IA do cliente: pergunte o andamento em linguagem natural",
    resumo:
      "Uma IA que já conhece os dados de cada cliente (RT, serviços, etapas, histórico, documentos) e responde perguntas como “em que pé está a licença?”. Também há uma conversa sobre a carteira toda.",
    pagina: "clientes",
    palavras: ["ia", "inteligência artificial", "assistente", "chat", "chatgpt", "conversa", "perguntar", "andamento", "carteira", "resumo", "serviços"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Em vez de manter um assistente de IA separado para cada empresa, use a aba **IA do cliente** da ficha. A IA lê na hora os dados que estão na plataforma daquele cliente: a RT, os outros serviços (recorrentes ou não) com etapas e motivos de trava, os últimos registros do histórico, o nome dos documentos, as observações e os seus lançamentos do Financeiro com ele. Ela responde só com base nesses dados e diz quando algo não está registrado.",
      },
      {
        tipo: "passos",
        titulo: "Perguntar sobre um cliente",
        passos: [
          "No menu lateral, clique em **Clientes** e abra o cliente.",
          "Clique na aba **IA do cliente**.",
          "Clique numa das sugestões (por exemplo “O que falta para concluir e o que está travado?”) ou escreva a sua pergunta em **Sua pergunta**.",
          "Clique em **Perguntar**. A resposta aparece em alguns segundos, e a conversa fica guardada para você continuar depois.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Perguntar sobre a carteira toda",
        passos: [
          "No menu lateral, clique em **Serviços** e, no alto da lista, em **Perguntar à IA**.",
          "Pergunte, por exemplo, “O que vence nesta semana?” ou “Em que pé estão as licenças sanitárias?”.",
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

/** Gestão do produto: o catálogo de tipos de serviço (fica no fim, junto dos outros assuntos da gestão). */
export const TOPICOS_GESTAO_SERVICOS: Topico[] = [
  {
    id: "gestao-servicos",
    grupo: "gestao",
    titulo: "Serviços: o catálogo de tipos de serviço",
    resumo:
      "Na aba Serviços de Clientes e contas, a gestão do produto define os tipos que o químico escolhe em “Novo serviço” (RT, consultoria, licença sanitária, AFE, parecer...), se cada um é recorrente, a ordem deles e, se quiser, as etapas que já vêm sugeridas.",
    pagina: "plataforma",
    papeis: ["superadmin"],
    palavras: ["serviço", "servico", "catálogo", "catalogo", "tipo de serviço", "recorrente", "não recorrente", "etapas padrão", "modelo", "licença", "afe", "parecer", "fds", "responsabilidade técnica"],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O catálogo vale para todos os escritórios. Cada tipo mostra **Recorrente** ou **Não recorrente** (é só o padrão: o químico pode mudar em cada serviço que vende), as etapas padrão e quantos foram vendidos (“N vendidos”). Cada químico também pode criar tipos só dele (no “Novo serviço”, em **+ Outro serviço (adicionar ao seu catálogo)**) e guardar o próprio modelo de etapas; quando o escritório tem modelo próprio, ele vale mais que as etapas padrão do catálogo.",
      },
      {
        tipo: "passos",
        titulo: "Cadastrar um tipo de serviço",
        passos: [
          "No menu lateral, clique em **Clientes e contas** e depois na aba **Serviços**.",
          "Clique em **Novo serviço**.",
          "Preencha **Nome do serviço** e, se quiser, **Descrição (opcional)**.",
          "Marque **Recorrente** se o serviço normalmente cobra todo mês e fica ativo até ser encerrado.",
          "Em **Etapas padrão, uma por linha (opcional)**, escreva as etapas na ordem, ou deixe em branco para o químico escrever as dele.",
          "Clique em **Cadastrar serviço**. Aparece “[nome] salvo no catálogo.” e o tipo entra no fim da lista (antes de “Outro serviço”).",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que preencher",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Nome do serviço", "De 2 a 80 caracteres. Não pode repetir um nome do catálogo.", "Laudo de potabilidade"],
          ["Descrição (opcional)", "Uma frase, até 300 caracteres", "Análise da água para consumo humano"],
          ["Recorrente", "Marcado: cobra todo mês e fica ativo até ser encerrado. Desmarcado: um valor pelo serviço inteiro.", "Desmarcado"],
          ["Etapas padrão, uma por linha (opcional)", "Até 40 etapas, cada uma com até 160 caracteres. Pode numerar; a numeração é tirada.", "Coletar a amostra / Enviar ao laboratório / Emitir o laudo"],
        ],
      },
      {
        tipo: "tabela",
        titulo: "O menu ⋮ de cada tipo",
        colunas: ["Ação", "O que faz"],
        linhas: [
          ["**Editar serviço e etapas**", "Muda nome, descrição, recorrente e etapas padrão. Os serviços já vendidos não mudam: as etapas valem para os próximos."],
          ["**Mover para cima** / **Mover para baixo**", "Muda a ordem em que o tipo aparece no “Novo serviço”."],
          ["**Desativar** / **Reativar**", "Desativado some do “Novo serviço”; os serviços já vendidos desse tipo continuam como estão."],
          ["**Excluir**", "Só aparece em tipo que nunca foi vendido. Apaga o tipo e as etapas padrão dele."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**A Responsabilidade técnica é fixa.** Ela aparece com a etiqueta **Fixo: regras do CRQ**, é sempre recorrente e o menu ⋮ dela só tem **Editar descrição e etapas** e a ordem (**Mover para cima** / **Mover para baixo**): não dá para mudar o nome, desativar nem excluir.",
      },
      {
        tipo: "dica",
        texto:
          "O painel **Criados pelos escritórios** mostra os tipos que os químicos acrescentaram por conta própria e em quantos escritórios cada um aparece (sem dizer quais). Nome repetido em vários escritórios é candidato a entrar no catálogo.",
      },
      {
        tipo: "atencao",
        texto:
          "Ponha etapas padrão só quando valem em qualquer cidade e órgão. Caminho de licença ou de AFE muda de lugar para lugar: na dúvida, deixe em branco e cada químico monta as dele.",
      },
    ],
    perguntas: [
      {
        pergunta: "Mudei as etapas padrão. Os serviços em andamento mudam?",
        resposta: "Não. As etapas de um serviço já vendido são dele; as padrão só aparecem quando alguém cria um serviço novo do tipo.",
      },
      {
        pergunta: "Mudei um tipo para recorrente. Os serviços já vendidos mudam?",
        resposta: "Não. Recorrente ou não é só o padrão do tipo; cada serviço vendido guarda a escolha feita pelo químico, que pode mudar nele.",
      },
      {
        pergunta: "Por que não aparece Excluir num tipo?",
        resposta: "Porque há serviços vendidos dele (ou porque é a Responsabilidade técnica). Use **Desativar**: ele some do “Novo serviço” e o histórico continua certo.",
      },
    ],
  },
];
