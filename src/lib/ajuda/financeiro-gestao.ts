// Central de Ajuda: Financeiro (honorários, despesas, carnê-leão, resumo do IR, Google Agenda) e Gestão da plataforma
// (clientes, contas de químicos e uso da IA). Fonte da verdade: src/components/financeiro.tsx, src/lib/impostos.ts,
// src/lib/valor.ts, src/components/google-agenda.tsx, src/components/plataforma.tsx e src/components/gestao.tsx.
// Os números do exemplo do carnê-leão foram calculados com calcularCarneLeao (src/lib/impostos.ts).
import type { Topico } from "./tipos";

export const TOPICOS_FINANCEIRO_GESTAO: Topico[] = [
  {
    id: "financeiro",
    grupo: "financeiro",
    titulo: "Financeiro: honorários e despesas",
    resumo:
      "Lance o que cada cliente paga pelos serviços, a RT inclusa (honorários), e os gastos da atividade (despesas). O RTQuímico mostra o que está a receber, o que atrasou e prepara o carnê-leão e o resumo do imposto de renda.",
    pagina: "financeiro",
    palavras: [
      "honorário",
      "honorarios",
      "receita",
      "recebimento",
      "receber",
      "cobrança",
      "nota fiscal",
      "recibo",
      "despesa",
      "gasto",
      "anuidade",
      "comprovante",
      "livro-caixa",
      "imposto",
      "IR retido",
      "atrasado",
      "em atraso",
      "pagador",
      "pessoa física",
      "CPF",
      "CNPJ",
      "extrato",
      "status",
      "a receber",
      "vence hoje",
      "recebido",
      "marcar como recebido",
      "vários",
      "lote",
      "editar lançamento",
      "cobrar",
      "whatsapp",
      "mês",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "O **Financeiro** é só seu: o que você lança aqui não aparece para os outros químicos do escritório. Ele funciona como o extrato do banco e tem quatro abas: **Honorários**, **Despesas**, **Carnê-leão** e **Imposto de renda**. Nesta página você aprende as duas primeiras. As outras duas têm páginas próprias na Central de Ajuda.",
      },
      {
        tipo: "tela",
        imagem: "financeiro",
        legenda:
          "A aba Honorários. Olhe o seletor do mês (‹ dezembro de 2026 ›), a faixa de resumo com Recebido, A receber, Em atraso e Total do período, os chips de filtro e o extrato agrupado por dia, com o status de cada cobrança.",
      },
      {
        tipo: "tabela",
        titulo: "As partes da aba Honorários",
        colunas: ["Parte", "Para que serve"],
        linhas: [
          ["**Seletor do mês**", "‹ dezembro de 2026 ›: as setas vão para o mês anterior ou o seguinte, e clicar no nome do mês abre o calendário. Fora do mês atual aparece **Hoje**, que volta para ele. O mês escolhido vale para a faixa de resumo e para o extrato."],
          ["**Faixa de resumo**", "Quatro números: **Recebido** (o que entrou no mês), **A receber** (o que vence no mês e ainda não entrou), **Em atraso** (tudo o que venceu e não entrou, de qualquer mês, com a quantidade de cobranças) e **Total do período**. Cada número também é um filtro: clique para ver só aqueles honorários no extrato (o escolhido fica destacado)."],
          ["**Chips de filtro**", "**Todos**, **A receber**, **Em atraso** e **Recebidos**, cada um com a quantidade. Ao lado ficam o seletor **Todas as origens** (Recorrente, Não recorrente ou Avulso) e a lupa, que abre a busca por cliente ou descrição."],
          ["**Extrato**", "Os honorários agrupados por dia (o dia do recebimento, se já entrou; senão, o do vencimento), com o subtotal de cada dia. Cada linha mostra o cliente (com a marca **PF** quando quem paga é pessoa física), o serviço, a **Origem**, o **Status** e o **Valor**. Clique na linha para editar. No fim ficam o **Total do período** (ou **Total em atraso**) e, se a lista for longa, **Carregar mais**."],
        ],
      },
      {
        tipo: "tabela",
        titulo: "O status de cada honorário",
        colunas: ["Status", "Quando aparece"],
        linhas: [
          ["**A receber**", "Ainda não entrou e vence depois de hoje."],
          ["**Vence hoje**", "Ainda não entrou e vence hoje."],
          ["**Em atraso**", "Venceu e não entrou (a partir do dia seguinte ao vencimento). Embaixo do status aparece há quantos dias: “há 12 dias”."],
          ["**Recebido**", "Já entrou. A linha fica no dia do recebimento."],
        ],
      },
      {
        tipo: "passos",
        titulo: "Lançar um honorário (dinheiro que você recebe)",
        passos: [
          "No menu lateral, clique em **Financeiro**.",
          "Na aba **Honorários**, clique em **Novo honorário**, à direita do título (no celular, o botão diz só **Novo**).",
          "No campo **Cliente**, escolha quem paga. A lista mostra os seus clientes ativos (veja “Clientes”). Se quem paga não está cadastrado, escolha **Outro pagador (sem cadastro)**.",
          "Em **Referente a**, escolha a que o pagamento se refere: a RT do cliente (aparece como “RT <número> (recorrente)”), um dos serviços dele (“<nome> (recorrente)” quando o serviço é recorrente) ou **Outro serviço deste cliente**. O campo já vem com a RT ou, se não houver RT, com um serviço ativo.",
          "Em **Quem paga**, deixe **Empresa (CNPJ)** ou troque para **Pessoa física (CPF)**.",
          "Só no caso de **Outro pagador (sem cadastro)**: preencha **Nome do pagador** (obrigatório) e o **CNPJ** ou **CPF** (opcional).",
          "Em **Descrição**, escreva o que é (opcional). Se deixar em branco, o sistema grava “Honorários de RT” (RT), “Mensalidade: <nome do serviço>” (serviço recorrente), “Serviço: <nome do serviço>” (não recorrente) ou “Serviço avulso”.",
          "Em **Valor (R$)**, digite o valor combinado, no formato brasileiro. Exemplo: 1.800,00.",
          "Em **Vencimento**, escolha a data em que o pagamento deve cair.",
          "Se a empresa paga como **Empresa (CNPJ)** e já descontou imposto de renda na fonte, preencha **IR retido pela empresa (R$)**. Se não retém nada, deixe em branco.",
          "Se o dinheiro já entrou, marque **Já recebi este valor**. Neste caso o recebimento fica registrado na data escolhida em **Vencimento**.",
          "Clique em **Salvar**. Aparece o aviso “Honorário registrado.”",
        ],
      },
      {
        tipo: "tela",
        imagem: "financeiro-novo",
        legenda:
          "Veja os campos do formulário “Novo honorário”: cliente, a que se refere, quem paga, valor, vencimento, IR retido e a caixa “Já recebi este valor”.",
      },
      {
        tipo: "tabela",
        titulo: "Formulário “Novo honorário”",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Cliente", "Quem paga, entre os seus clientes ativos, ou “Outro pagador (sem cadastro)”.", "BioLab Análises"],
          ["Referente a", "A RT do cliente, um dos serviços dele (recorrente ou não) ou outro serviço. Com RT, o valor sugerido é o honorário mensal dela; com um serviço, o valor dele (por mês, se for recorrente).", "RT TRT-2026-0182 (recorrente)"],
          ["Quem paga", "“Empresa (CNPJ)” ou “Pessoa física (CPF)”. Ao escolher o cliente, o sistema já marca pelo documento dele (CPF ou CNPJ).", "Empresa (CNPJ)"],
          ["Nome do pagador", "Só aparece em “Outro pagador”. Obrigatório. Quem vai pagar.", "Sítio Boa Água"],
          ["CNPJ ou CPF", "Só aparece em “Outro pagador”. Opcional, mas ajuda no resumo do imposto de renda.", "11.222.333/0001-81"],
          ["Descrição", "O que está sendo pago. Em branco vira “Honorários de RT”, “Mensalidade: <serviço>” ou “Serviço: <serviço>”, conforme o **Referente a**.", "Honorários de RT, dezembro/2026"],
          ["Valor (R$)", "Valor bruto, com vírgula nos centavos. Pode usar ponto nos milhares.", "1.800,00"],
          ["Vencimento", "Data prevista do pagamento.", "10/12/2026"],
          ["IR retido pela empresa (R$)", "Só aparece quando quem paga é empresa. Imposto de renda que a empresa descontou na fonte, conforme o informe ou recibo dela. Não pode ser maior que o valor. Opcional.", "27,00"],
          ["Já recebi este valor", "Marque se o dinheiro já entrou. Sem marcar, o honorário fica **A receber** (ou **Em atraso**, depois do vencimento) até você marcar como recebido.", "Desmarcado"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Honorário mensal da BioLab Análises",
        texto:
          "A química Mariana Tavares é RT da BioLab Análises (CNPJ 11.222.333/0001-81) e recebe R$ 1.800,00 por mês. Em dezembro, a empresa vai pagar dia 10 e informou que reteve R$ 27,00 de imposto de renda. Mariana abre **Financeiro**, clica em **Novo honorário**, escolhe **BioLab Análises** em **Cliente** e deixa a RT em **Referente a**, digita **1.800,00** em **Valor (R$)**, escolhe **10/12/2026** em **Vencimento** e **27,00** em **IR retido pela empresa (R$)**. Clica em **Salvar**. Quando o dinheiro cai, ela abre o menu ⋮ “Mais detalhes” da linha, clica em **Marcar como recebido**, confere a data e confirma.",
      },
      {
        tipo: "exemplo",
        titulo: "Laudo pago por pessoa física",
        texto:
          "Mariana fez um laudo de potabilidade para o Sítio Boa Água, uma pessoa física cadastrada em **Clientes**, e vai receber R$ 2.400,00. Em **Novo honorário**, ela escolhe **Sítio Boa Água** em **Cliente** e o serviço **Água de poço** em **Referente a**; **Quem paga** já vem como **Pessoa física (CPF)**. Em **Descrição**, escreve “Laudo de potabilidade”. Em **Valor (R$)**, digita **2.400,00**. Como é pessoa física, o campo de IR retido não aparece. Esse dinheiro entra no cálculo do carnê-leão do mês em que for recebido.",
      },
      {
        tipo: "passos",
        titulo: "Marcar um ou vários honorários como recebidos",
        passos: [
          "Na aba **Honorários**, ache a linha. Os chips **A receber** e **Em atraso** ajudam a achar mais rápido.",
          "Para um só: na ponta direita da linha, clique nos três pontinhos em pé (menu ⋮ “Mais detalhes”) e em **Marcar como recebido**.",
          "Para vários de uma vez: marque a caixa à esquerda de cada linha (a caixa do cabeçalho marca todos os honorários em aberto do extrato). Aparece a barra “N selecionados”; clique em **Marcar como recebidos**. **Limpar seleção** desmarca tudo.",
          "Abre a janela **Marcar como recebido?** (ou **Marcar N honorários como recebidos?**, com a soma). Confira a **Data do recebimento**: ela começa em hoje e você pode trocar pelo dia em que o dinheiro entrou (data futura não vale). Com vários, a data vale para todos.",
          "Clique em **Marcar como recebido** (ou **Marcar como recebidos**). Aparece “Marcado como recebido.” e a linha passa ao status **Recebido**, no dia do recebimento. Para desistir, clique em **Voltar**.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Corrigir um lançamento",
        passos: [
          "Clique na linha do honorário ou da despesa (ou abra o menu ⋮ da linha e clique em **Editar**).",
          "Abre **Editar honorário** (ou **Editar despesa**), com os mesmos campos do lançamento já preenchidos.",
          "Mude o que precisar. No honorário, o campo **Recebido em (deixe vazio se ainda não recebeu)** traz a data do recebimento: apague a data para desfazer um recebimento marcado por engano. Na despesa, **Trocar o comprovante** põe outro arquivo e **Tirar o comprovante (sem pôr outro)** deixa a despesa sem.",
          "Se o lançamento foi recebido (ou pago) num mês que já passou, a janela avisa no topo, em amarelo, que a mudança muda o carnê-leão daquele mês e o resumo do imposto de renda do ano. Nada é bloqueado: se você já pagou o carnê-leão desse mês, confira com o seu contador.",
          "Clique em **Salvar**. Aparece “Lançamento atualizado.”",
        ],
      },
      {
        tipo: "passos",
        titulo: "Cobrar pelo WhatsApp",
        passos: [
          "Num honorário que ainda não entrou, abra o menu ⋮ da linha e clique em **Cobrar pelo WhatsApp**. O item só aparece quando o cliente tem o **Celular do contato (WhatsApp)** preenchido na ficha.",
          "O WhatsApp abre (Web no computador, aplicativo no celular) com a mensagem pronta para o contato do cliente: a saudação, o valor, o serviço e a data de vencimento (“vence hoje”, “vence em…” ou “venceu em…”), terminando com “Se já pagou, é só me avisar.”",
          "Revise a mensagem e envie. Quando o dinheiro entrar, marque como recebido.",
        ],
      },
      {
        tipo: "texto",
        texto:
          "**Atrasados e o número no menu:** quando existe honorário em atraso, aparece um número ao lado de **Financeiro** no menu lateral (ao passar o mouse, ele mostra “Honorários em atraso”). Nas outras abas do Financeiro, ao lado das abas, aparece o botão **Em atraso** com a quantidade: clique nele para voltar à aba **Honorários** já filtrada pelos atrasados. O número some quando você marca os atrasados como recebidos ou os exclui.",
      },
      {
        tipo: "passos",
        titulo: "Lançar uma despesa (gasto da atividade)",
        passos: [
          "No menu lateral, clique em **Financeiro** e depois na aba **Despesas**.",
          "Clique em **Nova despesa**, à direita do título.",
          "Em **Categoria**, escolha o tipo do gasto.",
          "Em **Descrição**, escreva o que foi (opcional). Em branco, o sistema usa o nome da categoria.",
          "Em **Valor (R$)**, digite o valor pago. Exemplo: 780,00.",
          "Em **Data do pagamento**, escolha o dia em que você pagou.",
          "Em **Comprovante**, anexe a foto ou o PDF do recibo (opcional, mas recomendado).",
          "Se anexou uma foto, clique em **Ler valores da foto**. O sistema tenta preencher valor, data, descrição e categoria. Confira tudo antes de salvar.",
          "Veja a caixa **Dedutível no livro-caixa**. Ela já vem marcada ou desmarcada conforme a categoria. Você pode mudar.",
          "Clique em **Salvar**. Aparece o aviso “Despesa registrada.”",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Formulário “Nova despesa”",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Categoria", "Anuidade do CRQ, Cursos e congressos, Material de consumo, Aluguel e contas do escritório e Contador já vêm como dedutíveis. Deslocamento e combustível e Outros vêm como não dedutíveis.", "Anuidade do CRQ"],
          ["Descrição", "O que foi pago. Em branco vira o nome da categoria.", "Anuidade CRQ-IV 2026"],
          ["Valor (R$)", "Valor pago, com vírgula nos centavos.", "780,00"],
          ["Data do pagamento", "O dia em que você pagou. É este dia que define o mês da despesa.", "05/12/2026"],
          ["Comprovante", "Foto (imagem) ou PDF do recibo. Sem comprovante, a despesa fica com o status **Sem comprovante**; dá para anexar depois, pelo menu ⋮ da linha, em **Anexar comprovante**.", "anuidade-crq.pdf"],
          ["Dedutível no livro-caixa", "Marque se o gasto é necessário à atividade, foi pago e tem comprovante. Deslocamento não entra. Na dúvida, confirme com o contador.", "Marcado"],
        ],
      },
      {
        tipo: "tabela",
        titulo: "As partes da aba Despesas",
        colunas: ["Parte", "Para que serve"],
        linhas: [
          ["**Seletor do mês**", "O mesmo da aba **Honorários**: escolhe o mês das despesas mostradas."],
          ["**Faixa de resumo**", "**Pagas no período** (soma do mês), **Dedutíveis** (o que entra no livro-caixa) e **Sem comprovante** (quantas despesas estão sem anexo, em âmbar quando há). Cada número também é um filtro."],
          ["**Chips e busca**", "**Todas**, **Dedutíveis**, **Não dedutíveis** e **Sem comprovante**, o seletor **Todas as categorias** e a lupa, que busca por descrição ou categoria."],
          ["**Extrato**", "As despesas agrupadas pelo dia do pagamento, com o subtotal. Cada linha mostra a descrição, o status (**Dedutível**, **Não dedutível** ou **Sem comprovante**), o clipe do comprovante (quando há) e o valor. No fim, o **Total do período**."],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Duas despesas da Mariana",
        texto:
          "Mariana pagou a anuidade do CRQ-IV de R$ 780,00 e um curso de R$ 450,00 no mesmo mês. Para cada uma ela clica em **Nova despesa**. Na primeira escolhe a categoria **Anuidade do CRQ** e digita **780,00**. Na segunda escolhe **Cursos e congressos** e digita **450,00**. Anexa o comprovante nas duas e deixa **Dedutível no livro-caixa** marcado. Na aba **Despesas**, com esse mês no seletor, **Dedutíveis** passa a somar R$ 1.230,00.",
      },
      {
        tipo: "passos",
        titulo: "Abrir o comprovante ou excluir um lançamento",
        passos: [
          "No extrato, ache o honorário ou a despesa.",
          "Nas despesas com anexo, clique no clipe ao lado do valor (ou, no menu ⋮ “Mais detalhes”, em **Ver comprovante**): o arquivo abre em outra aba. Sem anexo, o menu ⋮ traz **Anexar comprovante**.",
          "Para apagar, abra o menu ⋮ da linha e clique em **Excluir**. Abre a confirmação **Excluir lançamento?**, com o cliente (ou a descrição) e o valor. Clique em **Excluir**, em vermelho, ou em **Voltar** para desistir. O lançamento e o anexo saem de vez, sem volta.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Como digitar o valor",
        colunas: ["Você digita", "O que acontece", "Mensagem na tela"],
        linhas: [
          ["1.500,00", "Vale R$ 1.500,00 (é o formato recomendado).", "Nenhuma"],
          ["1500 ou 1500,5", "Aceito. Vale R$ 1.500,00 e R$ 1.500,50.", "Nenhuma"],
          ["R$ 1.500,00", "Aceito: o “R$” e os espaços são ignorados.", "Nenhuma"],
          ["(campo vazio)", "Não salva.", "Informe o valor. Exemplo: 1.500,00."],
          ["0 ou 0,00", "Não salva.", "Informe um valor maior que zero. Exemplo: 1.500,00."],
          ["-100", "Não salva.", "O valor não pode ser negativo."],
          ["1,500.00", "Não salva (formato americano).", "Use o formato brasileiro, com vírgula nos centavos. Exemplo: 1.500,00."],
          ["mil e quinhentos", "Não salva (só números).", "Valor inválido. Use só números, com vírgula nos centavos. Exemplo: 1.500,00."],
          ["IR retido maior que o valor", "Não salva.", "O IR retido não pode ser maior que o valor do honorário."],
        ],
      },
      {
        tipo: "dica",
        texto:
          "O erro aparece em vermelho embaixo do campo e o cursor volta para ele. Corrija o valor e clique em **Salvar** de novo. Um ponto com três números depois (como em 1.500) é lido como milhar, então vale R$ 1.500,00.",
      },
      {
        tipo: "texto",
        texto:
          "**Filtros e busca:** em **Honorários** e **Despesas**, o seletor do mês escolhe o período; a faixa de resumo, os chips, o seletor de origem (ou de categoria) e a lupa filtram o extrato. **Em atraso** é a exceção: mostra tudo o que venceu e não foi recebido, de qualquer mês. Na aba **Carnê-leão** o seletor também é de mês; na aba **Imposto de renda**, é de ano.",
      },
      {
        tipo: "dica",
        texto:
          "Lance o honorário assim que combinar o valor, mesmo antes de receber. Assim ele aparece em **A receber**, vira lembrete na sua Google Agenda (se você conectou) e, se atrasar, acende o aviso no menu.",
      },
      {
        tipo: "atencao",
        texto:
          "Excluir um lançamento não tem volta. Se você só errou o valor, a data ou o cliente, use **Editar** em vez de excluir. Se o dinheiro entrou num dia diferente de hoje, troque a **Data do recebimento** na janela de marcar como recebido.",
      },
    ],
    perguntas: [
      {
        pergunta: "Por que não consigo salvar o honorário?",
        resposta:
          "Quase sempre é o valor. Leia a mensagem em vermelho embaixo do campo **Valor (R$)** ou de **IR retido pela empresa (R$)**: ela diz o que está errado. O formato certo é 1.500,00, com vírgula nos centavos. Outros motivos: faltou o **Nome do pagador** (em “Outro pagador”) ou a data de **Vencimento**.",
      },
      {
        pergunta: "Quando devo preencher o IR retido?",
        resposta:
          "Só quando quem paga é uma empresa que descontou imposto de renda na fonte, e você sabe o valor pelo informe ou recibo dela. Se a empresa não retém nada, deixe em branco. Para pessoa física o campo não existe.",
      },
      {
        pergunta: "O que significa o número ao lado de Financeiro no menu?",
        resposta:
          "É a quantidade de honorários em atraso: cobranças que venceram e ainda não foram marcadas como recebidas. Abra **Financeiro**, aba **Honorários**, e clique em **Em atraso** (na faixa de resumo ou nos chips). Marque como recebido o que já entrou e, para o que não entrou, use **Cobrar pelo WhatsApp** no menu ⋮ da linha.",
      },
      {
        pergunta: "Dá para marcar vários honorários como recebidos de uma vez?",
        resposta:
          "Dá. Marque a caixa à esquerda de cada linha e clique em **Marcar como recebidos**, na barra que aparece. Na janela, escolha a **Data do recebimento**: ela vale para todos.",
      },
      {
        pergunta: "Posso lançar uma despesa sem comprovante?",
        resposta:
          "Pode, e ela fica com o status **Sem comprovante**. Mas sem comprovante a despesa não vale na declaração do imposto de renda, então guarde o recibo e anexe depois, pelo menu ⋮ da linha, em **Anexar comprovante**.",
      },
      {
        pergunta: "Marquei “Já recebi” sem querer. Como corrijo?",
        resposta:
          "Abra o menu ⋮ da linha do honorário e clique em **Desfazer recebimento**, depois em **Desfazer recebimento** na confirmação. Aparece “Recebimento desfeito: o honorário voltou para a receber.” e ele volta para **A receber** (ou **Em atraso**, se já venceu). Também dá pela edição: clique na linha, apague a data em **Recebido em (deixe vazio se ainda não recebeu)** e salve.",
      },
    ],
  },

  {
    id: "carne-leao",
    grupo: "financeiro",
    titulo: "Carnê-leão: imposto mensal de quem recebe no CPF",
    resumo:
      "Se você recebe honorários no seu CPF, a Receita cobra um imposto mensal chamado carnê-leão. O RTQuímico estima o valor de cada mês e mostra até quando pagar. Se você recebe pela sua empresa, ele não se aplica.",
    pagina: "financeiro",
    palavras: [
      "carnê-leão",
      "carne leao",
      "carnê leão",
      "DARF",
      "imposto",
      "imposto de renda",
      "IR",
      "autônomo",
      "pessoa física",
      "livro-caixa",
      "desconto simplificado",
      "tabela progressiva",
      "recebimento",
      "Receita Federal",
      "e-CAC",
      "pagar imposto",
      "PJ",
      "CNPJ",
    ],
    blocos: [
      {
        tipo: "atencao",
        texto:
          "O cálculo do RTQuímico é uma estimativa para você se planejar e não substitui o seu contador. O valor que vale é o do Carnê-Leão Web, no e-CAC da Receita Federal. Na dúvida, mostre a tela ao contador.",
      },
      {
        tipo: "texto",
        texto:
          "**Quem paga carnê-leão:** quem recebe de pessoa física (por exemplo, um laudo pago por um cliente com CPF) e recebe no próprio CPF, como autônomo. O imposto é mensal. O dinheiro que vem de empresa não entra nesta conta, porque a empresa é quem retém o imposto. Se você recebe pela sua própria empresa (CNPJ), o carnê-leão não existe para você.",
      },
      {
        tipo: "passos",
        titulo: "Informar como você recebe (uma vez só)",
        passos: [
          "Clique no seu nome, no canto superior direito da tela.",
          "Clique em **Perfil e configurações**.",
          "No campo **Como você recebe pela RT**, escolha **No meu CPF (autônomo, pessoa física)** ou **Pela minha empresa (CNPJ, pessoa jurídica)**.",
          "Clique em **Salvar alterações**.",
        ],
      },
      {
        tipo: "tela",
        imagem: "perfil",
        legenda:
          "Em “Dados profissionais”, olhe o campo “Como você recebe pela RT”: ele define se a aba Carnê-leão faz a conta para você.",
      },
      {
        tipo: "passos",
        titulo: "Ver o carnê-leão do mês",
        passos: [
          "Antes, lance os honorários recebidos de pessoa física: em **Financeiro**, aba **Honorários**, **Novo honorário**, com **Quem paga** em **Pessoa física (CPF)**. Só entra na conta o que está **Recebido**, no mês em que foi recebido.",
          "Lance também as despesas dedutíveis em **Nova despesa**, na aba **Despesas**. Entram as pagas no mês, com **Dedutível no livro-caixa** marcado.",
          "No **Financeiro**, clique na aba **Carnê-leão**.",
          "No seletor do mês, no alto da aba (‹ dezembro de 2026 ›), use as setas ou clique no nome do mês para escolher o mês que quer ver.",
          "Olhe a faixa de resumo: **Recebido de pessoas físicas**, **Base de cálculo**, **Imposto estimado** e **DARF vence em** (a data limite, ou “sem imposto”).",
          "Logo abaixo, leia a conta, linha por linha, até **Imposto estimado**. Para entender de onde sai cada número, abra **Como é calculado**, embaixo da conta.",
        ],
      },
      {
        tipo: "tela",
        imagem: "financeiro-carne",
        legenda: "A aba Carnê-leão. Olhe o seletor do mês, a faixa de resumo com o imposto estimado e a data do DARF e, abaixo, a conta linha por linha.",
      },
      {
        tipo: "tabela",
        titulo: "As linhas da conta na tela",
        colunas: ["Linha", "O que é", "De onde vem"],
        linhas: [
          ["Recebido de pessoas físicas", "Soma dos honorários de pessoa física recebidos no mês.", "Aba Honorários, com “Pessoa física (CPF)” e status Recebido."],
          ["Desconto simplificado ou Livro-caixa", "O que se tira do rendimento. O sistema usa o que for maior: o desconto simplificado de R$ 607,20 ou as suas despesas dedutíveis pagas no mês.", "Aba Despesas, com “Dedutível no livro-caixa” marcado."],
          ["Base de cálculo", "Rendimento menos o desconto usado.", "Calculado."],
          ["Imposto pela tabela", "A base passa pela tabela progressiva (veja abaixo).", "Calculado."],
          ["Redução de 2026", "Só aparece quando há redução. Vale para rendimento de até R$ 7.350 no mês.", "Calculado."],
          ["Imposto estimado", "O que sobra a pagar no mês.", "Calculado."],
        ],
      },
      {
        tipo: "tabela",
        titulo: "Tabela progressiva mensal usada na conta",
        colunas: ["Base de cálculo no mês", "Alíquota", "Parcela a deduzir"],
        linhas: [
          ["Até R$ 2.428,80", "Isento", "R$ 0,00"],
          ["De R$ 2.428,81 a R$ 2.826,65", "7,5%", "R$ 182,16"],
          ["De R$ 2.826,66 a R$ 3.751,05", "15%", "R$ 394,16"],
          ["De R$ 3.751,06 a R$ 4.664,68", "22,5%", "R$ 675,49"],
          ["Acima de R$ 4.664,68", "27,5%", "R$ 908,73"],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**Como o imposto da tabela é calculado:** base × alíquota − parcela a deduzir. **Desconto simplificado × livro-caixa:** o sistema compara o desconto simplificado (R$ 607,20) com as suas despesas dedutíveis pagas no mês e usa o maior. Por isso, com pouca despesa, você nem precisa lançar o livro-caixa para ter o desconto. A tela avisa qual dos dois foi usado.",
      },
      {
        tipo: "texto",
        texto:
          "**A redução de 2026:** olha o total recebido no mês de pessoas físicas, não a base. Até R$ 5.000,00 de rendimento, o imposto fica zerado. De R$ 5.000,01 a R$ 7.350,00, a redução é R$ 978,62 menos 0,133145 vezes o rendimento (e nunca passa do imposto da tabela). Acima de R$ 7.350,00 não há redução.",
      },
      {
        tipo: "exemplo",
        titulo: "Mariana em novembro de 2026: rendimento de R$ 6.000,00 de pessoas físicas",
        texto:
          "Mariana recebeu, em novembro, R$ 6.000,00 de pessoas físicas: o laudo de R$ 2.400,00 mais R$ 3.600,00 de outros trabalhos. Sem lançar despesas, o desconto simplificado (R$ 607,20) é o que vale. Base de cálculo: R$ 6.000,00 − R$ 607,20 = R$ 5.392,80. Imposto pela tabela (27,5% menos R$ 908,73): R$ 574,29. Redução de 2026 (R$ 978,62 − 0,133145 × R$ 6.000): R$ 179,75. **Imposto estimado: R$ 394,54.** O DARF vence em 31/12/2026, o último dia útil de dezembro.",
      },
      {
        tipo: "exemplo",
        titulo: "O mesmo mês, agora com as despesas lançadas",
        texto:
          "Mariana pagou em novembro a anuidade do CRQ-IV (R$ 780,00) e um curso (R$ 450,00), ambos dedutíveis: o livro-caixa do mês soma R$ 1.230,00, que é maior que o desconto simplificado. A linha da conta passa a ser “Livro-caixa (despesas dedutíveis pagas no mês)”. Base de cálculo: R$ 6.000,00 − R$ 1.230,00 = R$ 4.770,00. Imposto pela tabela (27,5% menos R$ 908,73): R$ 403,02. Redução: R$ 179,75. **Imposto estimado: R$ 223,27.** Lançar as despesas fez o imposto cair R$ 171,27.",
      },
      {
        tipo: "exemplo",
        titulo: "Um mês pequeno: só o laudo de R$ 2.400,00",
        texto:
          "Em outro mês, Mariana recebeu só o laudo de R$ 2.400,00 de pessoa física e pagou R$ 1.230,00 de despesas dedutíveis. A base é R$ 2.400,00 − R$ 1.230,00 = R$ 1.170,00, que cai na faixa isenta. **Imposto estimado: R$ 0,00.** Na faixa de resumo, **DARF vence em** mostra “sem imposto”, e **Como é calculado** lembra que os recebimentos ainda devem ser lançados no Carnê-Leão Web até o prazo.",
      },
      {
        tipo: "texto",
        texto:
          "**Prazo do DARF:** o DARF do carnê-leão vence no último dia útil do mês seguinte ao do recebimento. Recebeu em novembro, paga até o último dia útil de dezembro. O RTQuímico só descarta sábados e domingos nessa conta: feriados não entram. Em um mês com feriado no fim, confira a data no Carnê-Leão Web. Mesmo sem imposto a pagar, você deve lançar os recebimentos no Carnê-Leão Web dentro do prazo.",
      },
      {
        tipo: "passos",
        titulo: "Pagar o carnê-leão do mês",
        passos: [
          "No RTQuímico, abra **Financeiro**, aba **Carnê-leão**, escolha o mês no seletor e anote o **Imposto estimado** e a data de **DARF vence em**.",
          "Entre no **e-CAC** da Receita Federal e abra o **Carnê-Leão Web**.",
          "Lance os rendimentos de pessoas físicas do mês e as despesas do livro-caixa.",
          "Gere o DARF com o valor que o próprio Carnê-Leão Web calcular e pague até a data limite.",
        ],
      },
      {
        tipo: "texto",
        texto:
          "**Resumo anual:** na aba **Imposto de renda**, o painel **Carnê-leão** lista, mês a mês, o rendimento, a base e o imposto estimado do ano escolhido. Veja o assunto “Resumo para o imposto de renda” para baixar o guia em PDF e a planilha.",
      },
      {
        tipo: "texto",
        texto:
          "**Se você recebe pela sua empresa (PJ):** a aba **Carnê-leão** não faz conta. Ela mostra o aviso de que o carnê-leão não se aplica, porque os impostos saem na empresa (Simples ou outro regime). No imposto de renda da pessoa física entram o pró-labore e os lucros distribuídos que o seu contador informar. Na aba **Imposto de renda**, o resumo vira uma lista do que a empresa recebeu no ano, para levar ao contador. A Google Agenda também deixa de criar o lembrete mensal do carnê-leão.",
      },
      {
        tipo: "texto",
        texto:
          "**Se você ainda não informou como recebe:** a aba **Carnê-leão** mostra a faixa “Informe se você recebe no CPF ou pela empresa. A conta abaixo vale para quem recebe no CPF.”, com o botão **Informar regime**, que leva a **Perfil e configurações**, e faz a conta como se você recebesse no CPF. A Google Agenda só cria o lembrete mensal depois que você escolhe **No meu CPF**.",
      },
      {
        tipo: "tela",
        imagem: "financeiro-ir",
        legenda:
          "Olhe o painel “Carnê-leão”: uma linha por mês com o rendimento, a base e o imposto estimado do ano.",
      },
      {
        tipo: "dica",
        texto:
          "Marque o honorário como recebido no dia certo. O carnê-leão conta o dinheiro no mês em que ele foi recebido, não no mês do vencimento. Um honorário que ainda não foi marcado como recebido não entra na conta.",
      },
    ],
    perguntas: [
      {
        pergunta: "Qual é a diferença entre desconto simplificado e livro-caixa?",
        resposta:
          "Os dois diminuem o rendimento antes de calcular o imposto, mas só se aplica um por mês. O desconto simplificado é um valor fixo de R$ 607,20. O livro-caixa é a soma das suas despesas dedutíveis pagas no mês. O RTQuímico usa o que for maior e mostra na tela qual foi.",
      },
      {
        pergunta: "Recebi de uma empresa. Entra no carnê-leão?",
        resposta:
          "Não. O carnê-leão é só para o que você recebe de pessoa física. O que vem de empresa aparece na aba **Imposto de renda**, em “Rendimentos de empresas”, com o IR retido por cada uma.",
      },
      {
        pergunta: "Até quando pago o DARF?",
        resposta:
          "Até o último dia útil do mês seguinte ao do recebimento. A faixa de resumo da aba mostra a data exata, em **DARF vence em**. O sistema só conta sábados e domingos como dias sem expediente; se houver feriado, confira a data no Carnê-Leão Web.",
      },
      {
        pergunta: "O valor do RTQuímico é o que devo pagar?",
        resposta:
          "É uma estimativa. O valor oficial é o do Carnê-Leão Web, no e-CAC da Receita. Use o RTQuímico para se planejar durante o mês e leve a tela ao contador para conferir.",
      },
      {
        pergunta: "Meu carnê-leão mostra R$ 0,00 mesmo com recebimentos. Está certo?",
        resposta:
          "Provavelmente sim: até R$ 5.000,00 de rendimento no mês a redução de 2026 zera o imposto, e a base também pode cair na faixa isenta. Mesmo assim, lance os recebimentos no Carnê-Leão Web até a data que a tela mostra.",
      },
    ],
  },

  {
    id: "resumo-ir",
    grupo: "financeiro",
    titulo: "Resumo para o imposto de renda",
    resumo:
      "Na aba Imposto de renda você vê o ano inteiro organizado: rendimentos de empresas, carnê-leão e livro-caixa. Dá para baixar um guia em PDF e uma planilha para levar ao contador.",
    pagina: "financeiro",
    palavras: [
      "imposto de renda",
      "IR",
      "declaração",
      "informe de rendimentos",
      "guia",
      "PDF",
      "planilha",
      "contador",
      "ano-calendário",
      "fonte pagadora",
      "livro-caixa",
      "IR retido",
    ],
    blocos: [
      {
        tipo: "passos",
        titulo: "Abrir o resumo do ano",
        passos: [
          "No menu lateral, clique em **Financeiro**.",
          "Clique na aba **Imposto de renda**.",
          "No seletor do ano, no alto da aba (‹ 2026 ›), use as setas para escolher o ano-calendário. Exemplo: 2026 vale para a declaração entregue em 2027. O seletor não passa do ano atual.",
          "Olhe a faixa de resumo do ano (**Recebido de empresas**, **Recebido de pessoas físicas**, **IR retido** e **Despesas dedutíveis**) e confira os três painéis: **Rendimentos de empresas**, **Carnê-leão** e **Livro-caixa**.",
        ],
      },
      {
        tipo: "tela",
        imagem: "financeiro-ir",
        legenda:
          "Olhe o seletor do ano, os botões “Baixar guia do IR (PDF)” e “Planilha” ao lado dele, a faixa de resumo do ano e os painéis logo abaixo.",
      },
      {
        tipo: "tabela",
        titulo: "O que cada painel mostra",
        colunas: ["Painel", "O que mostra", "Exemplo"],
        linhas: [
          ["Rendimentos de empresas", "Uma linha por empresa que pagou: nome, CNPJ, total recebido no ano e o IR retido por ela. Só entra o que está como recebido.", "BioLab Análises, 11.222.333/0001-81, R$ 21.600,00 e R$ 324,00 de IR retido (12 meses de R$ 1.800,00 e R$ 27,00)"],
          ["Carnê-leão", "Uma linha por mês em que você recebeu de pessoa física: rendimento, base de cálculo e imposto estimado.", "Novembro de 2026: R$ 6.000,00, base R$ 5.392,80, imposto estimado R$ 394,54"],
          ["Livro-caixa", "As despesas dedutíveis pagas no ano, somadas por categoria.", "Anuidade do CRQ R$ 780,00 e Cursos e congressos R$ 450,00"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Baixar o guia e a planilha",
        passos: [
          "Na aba **Imposto de renda**, escolha o ano no seletor.",
          "Clique em **Baixar guia do IR (PDF)**. O arquivo mostra, passo a passo, em qual ficha do programa da Receita clicar e o que digitar em cada campo, com os valores do seu ano.",
          "Clique em **Planilha** para baixar um arquivo que abre no Excel, com os rendimentos de empresas, o carnê-leão e o livro-caixa do ano.",
          "Leve os dois ao contador, junto com os informes de rendimentos das empresas.",
        ],
      },
      {
        tipo: "texto",
        texto:
          "O guia e a planilha usam o que você lançou no Financeiro. Se faltar lançamento, vai faltar no guia. Os rendimentos de empresas também aparecem no informe que cada uma deve mandar até fevereiro: se algum valor for diferente, vale o do informe. Se você recebe pela sua empresa, o resumo mostra os recebimentos dela no ano e lembra que na declaração da pessoa física entram o pró-labore e os lucros distribuídos que o contador informar.",
      },
      {
        tipo: "atencao",
        texto:
          "O resumo e o guia são uma ajuda para organizar a declaração e não substituem o seu contador. Confira cada valor com os informes das empresas antes de entregar.",
      },
    ],
    perguntas: [
      {
        pergunta: "Um honorário recebido não aparece no resumo. Por quê?",
        resposta:
          "O resumo conta pela data em que o dinheiro foi recebido. Confira se o honorário está como **Recebido** (e não **A receber** ou **Em atraso**) e se a data de recebimento cai no ano escolhido no seletor.",
      },
      {
        pergunta: "O valor do informe da empresa é diferente do meu. Qual vale?",
        resposta:
          "Para a declaração vale o do informe de rendimentos que a empresa mandou. Use o resumo do RTQuímico para achar a diferença e, se for o caso, corrija o lançamento.",
      },
      {
        pergunta: "A despesa não aparece no Livro-caixa. O que faço?",
        resposta:
          "O painel só soma despesas com **Dedutível no livro-caixa** marcado e pagas no ano escolhido. Deslocamento e combustível e Outros vêm desmarcados. Se o seu contador confirmar que o gasto entra, clique na linha da despesa (ou menu ⋮, **Editar**), marque **Dedutível no livro-caixa** e clique em **Salvar**.",
      },
    ],
  },

  {
    id: "google-agenda",
    grupo: "financeiro",
    titulo: "Google Agenda: prazos no seu celular",
    resumo:
      "Conecte o Google uma vez e o RTQuímico cria no seu Google uma agenda chamada RTQuímico, com os seus compromissos, os prazos dos serviços e das RTs, os honorários a receber e o prazo do carnê-leão, tudo com lembrete.",
    pagina: "perfil",
    palavras: [
      "agenda",
      "Google",
      "calendário",
      "lembrete",
      "alerta",
      "prazo",
      "vencimento",
      "notificação",
      "celular",
      "conectar",
      "desconectar",
      "sincronizar",
      "dois sentidos",
      "mudar no Google",
      "carnê-leão",
      "honorário a receber",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Com a **Google Agenda** conectada, os prazos aparecem no aplicativo de agenda do seu celular, mesmo quando você não abriu o RTQuímico. O RTQuímico só mexe na agenda **RTQuímico**, que ele mesmo cria. Suas outras agendas ficam intactas.",
      },
      {
        tipo: "passos",
        titulo: "Conectar o Google",
        passos: [
          "Clique no seu nome, no canto superior direito da tela.",
          "Clique em **Perfil e configurações**.",
          "Role a página até o painel **Google Agenda**.",
          "Clique em **Conectar Google Agenda**.",
          "Na tela do Google, entre com a conta que você quer usar.",
          "Na tela de permissão, marque a caixa que diz “Criar agendas secundárias do Google…”. Sem ela, a conexão não funciona.",
          "Clique em **Continuar**.",
          "Você volta ao RTQuímico com o aviso “Google Agenda conectada. Os prazos já estão na agenda RTQuímico.”",
          "Abra o Google Agenda no celular ou no computador e procure a agenda **RTQuímico** na lista de agendas. Se ela estiver desmarcada, marque para ver os eventos.",
        ],
      },
      {
        tipo: "tela",
        imagem: "perfil",
        legenda:
          "Role a tela até o painel “Google Agenda”: ele mostra o botão “Conectar Google Agenda” ou, depois de conectado, o e-mail ligado e os botões “Atualizar agora” e “Desconectar”.",
      },
      {
        tipo: "tabela",
        titulo: "O que entra na agenda RTQuímico",
        colunas: ["Evento", "Quando aparece e quando avisa", "Exemplo"],
        linhas: [
          ["Vence a (documento) da (empresa)", "Um evento no dia de vencimento de cada RT em vigor (ativa ou pendente). Lembretes 28 dias e 7 dias antes.", "Vence a ART da BioLab Análises"],
          ["Receber: (pagador) (valor)", "Um evento no dia de vencimento de cada honorário ainda não recebido. Lembrete 1 dia antes. Quando você marca como recebido, o evento sai da agenda.", "Receber: BioLab Análises (R$ 1.800,00)"],
          ["Carnê-leão: lançar recebimentos e pagar o DARF", "Um evento que se repete todo mês, no último dia útil, com lembrete 3 dias antes. Só para quem escolheu “No meu CPF” em Perfil e configurações.", "Último dia útil de cada mês"],
          ["(título do compromisso)", "Cada compromisso seu em **Diário e agenda**, no dia e no horário marcados (ou o dia inteiro), com os lembretes que você escolheu no compromisso. Ao cancelar, o evento sai da agenda.", "Visita técnica mensal à BioLab, 09:00 às 11:00"],
          ["Prazo da etapa: (etapa)", "O prazo de cada etapa não concluída dos serviços ativos. Lembrete 1 dia antes.", "Prazo da etapa: Redigir o parecer"],
          ["Prazo do serviço: (serviço)", "O prazo de entrega de cada serviço não recorrente ativo. Lembretes 3 dias e 1 dia antes.", "Prazo do serviço: Licença sanitária: Transportadora Rota Sul"],
          ["Fim do contrato: (serviço)", "O fim de cada serviço recorrente ativo que tem data de término. Lembrete 7 dias antes.", "Fim do contrato: Consultoria ambiental"],
          ["Validade da proposta: (serviço)", "O último dia de validade de cada proposta ainda em aberto. Lembrete 2 dias antes.", "Validade da proposta: AFE Anvisa: Limpa Bem"],
          ["Comunicar o início (ou o encerramento) da RT ao CRQ: (empresa)", "Enquanto a comunicação ao CRQ estiver pendente: no dia do prazo de 24 horas do início, ou no dia de hoje se já passou ou se a RT foi encerrada sem comunicar. Lembrete na hora.", "Comunicar o início da RT ao CRQ: BioLab Análises"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "A agenda da Mariana",
        texto:
          "Mariana conectou o Google em Perfil e configurações. Na agenda RTQuímico ela vê “Receber: BioLab Análises (R$ 1.800,00)” no dia 10/12/2026, com aviso na véspera. Vê também “Carnê-leão: lançar recebimentos e pagar o DARF” no último dia útil de cada mês. Quando o dinheiro da BioLab entra e ela marca o honorário como recebido no Financeiro, o evento do dia 10 some da agenda.",
      },
      {
        tipo: "texto",
        texto:
          "**A agenda se atualiza sozinha, nos dois sentidos:** logo depois de conectar, sempre que você salva uma RT, um serviço, uma etapa ou um compromisso, sempre que você muda algo no Financeiro, ao abrir **Diário e agenda** e, de reserva, a cada 10 minutos. No painel **Google Agenda** aparece a data e a hora da “Última atualização”. Se quiser forçar, clique em **Atualizar agora**: aparece “Agenda atualizada.” ou, se algo do Google mudou o RTQuímico, “Agenda atualizada com o Google: 2 mudanças.” (com o número de mudanças).",
      },
      {
        tipo: "tabela",
        titulo: "O que você muda na agenda RTQuímico do Google",
        colunas: ["No Google você...", "O que acontece no RTQuímico"],
        linhas: [
          ["Cria um evento na agenda RTQuímico", "Vira um compromisso seu do tipo **Outro**, com o título, o horário (ou dia inteiro), o local, a descrição como observações e os lembretes do evento. Eventos que se repetem (toda semana, todo mês) ficam só no Google."],
          ["Muda um compromisso (título, horário, dia inteiro, local, descrição)", "O compromisso muda igual em **Diário e agenda**."],
          ["Apaga um compromisso", "O compromisso fica com o status **Cancelado** (não some do histórico)."],
          ["Muda a data de um **Prazo da etapa** ou de um **Prazo do serviço**", "O prazo muda e o histórico do serviço ganha o registro “Prazo da etapa \"…\" mudou de 15/12/2026 para 18/12/2026 (pelo Google Agenda).”. O prazo do serviço não pode ficar antes do início: nesse caso a data volta."],
          ["Apaga um **Prazo da etapa** ou um **Prazo do serviço**", "Nada é apagado: o evento volta na atualização seguinte."],
          ["Mexe em vencimento de RT, comunicação ao CRQ, honorário, validade de proposta, carnê-leão ou fim de contrato", "Nada muda: estes só mudam no RTQuímico, e o evento volta a ser como era na atualização seguinte."],
        ],
      },
      {
        tipo: "atencao",
        texto:
          "Se você mudar o mesmo item nos dois lugares antes da atualização, vale a mudança mais recente.",
      },
      {
        tipo: "passos",
        titulo: "Desconectar",
        passos: [
          "Clique no seu nome, no canto superior direito, e depois em **Perfil e configurações**.",
          "No painel **Google Agenda**, clique em **Desconectar**.",
          "Abre a confirmação **Desconectar a Google Agenda?** (“A agenda RTQuímico sai do seu Google.”). Clique em **Desconectar**, ou em **Voltar** para desistir.",
          "Aparece o aviso “Google Agenda desconectada.” A agenda RTQuímico some do seu Google e o RTQuímico perde o acesso.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Avisos que podem aparecer ao conectar",
        colunas: ["Aviso", "O que significa", "O que fazer"],
        linhas: [
          ["Conexão com o Google cancelada.", "Você saiu da tela do Google sem concluir.", "Clique em Conectar Google Agenda de novo."],
          ["O tempo para conectar acabou. Tente de novo.", "A tela do Google ficou aberta tempo demais.", "Clique em Conectar Google Agenda de novo e conclua em poucos minutos."],
          ["Faltou marcar a permissão da agenda…", "Na tela do Google, a caixa de criar agendas ficou desmarcada.", "Conecte de novo e marque a caixa “Criar agendas secundárias do Google…” antes de Continuar."],
          ["Não consegui conectar ao Google. Tente de novo.", "Erro na volta do Google.", "Tente de novo. Se persistir, avise o suporte."],
          ["A última atualização falhou: …", "O RTQuímico não conseguiu escrever na agenda agora.", "Clique em Atualizar agora. Se continuar, desconecte e conecte de novo."],
        ],
      },
      {
        tipo: "dica",
        texto:
          "Para ter os lembretes no celular, abra o aplicativo Google Agenda com a mesma conta e confira se a agenda **RTQuímico** está marcada na lista.",
      },
    ],
    perguntas: [
      {
        pergunta: "O RTQuímico mexe nas minhas outras agendas?",
        resposta:
          "Não. A permissão pedida é só para criar e cuidar da agenda **RTQuímico**. Suas outras agendas, pessoais ou de trabalho, não são lidas nem alteradas.",
      },
      {
        pergunta: "Por que o lembrete do carnê-leão não aparece?",
        resposta:
          "Ele só é criado para quem escolheu **No meu CPF (autônomo, pessoa física)** no campo **Como você recebe pela RT**, em **Perfil e configurações**. Escolha essa opção, salve e clique em **Atualizar agora** no painel **Google Agenda**.",
      },
      {
        pergunta: "Marquei o honorário como recebido, mas o evento ainda está na agenda.",
        resposta:
          "A agenda se atualiza logo depois de você mexer no Financeiro, mas pode levar um instante. Em **Perfil e configurações**, clique em **Atualizar agora** para forçar.",
      },
      {
        pergunta: "Como mudo a conta Google da agenda?",
        resposta:
          "Clique em **Desconectar** e depois em **Conectar Google Agenda**. Na tela do Google, escolha a outra conta.",
      },
      {
        pergunta: "A conexão com o Google caiu. O que faço?",
        resposta:
          "Em **Perfil e configurações**, painel **Google Agenda**, clique em **Conectar Google Agenda** de novo e conclua a tela do Google. Se o painel mostrar “A última atualização falhou”, tente **Atualizar agora** primeiro.",
      },
    ],
  },

  {
    id: "gestao-clientes",
    grupo: "gestao",
    titulo: "Gestão de clientes: cadastrar, pausar, arquivar e excluir",
    resumo:
      "Na tela Clientes e contas a gestão do produto cadastra cada cliente (um escritório com equipe ou um químico independente), acompanha a assinatura e decide quem pode entrar.",
    pagina: "plataforma",
    papeis: ["superadmin"],
    palavras: [
      "WhatsApp",
      "celular",
      "cliente",
      "escritório",
      "cadastrar cliente",
      "novo cliente",
      "senha temporária",
      "assinatura",
      "teste grátis",
      "reativar",
      "liberar acesso",
      "pausar",
      "arquivar",
      "restaurar",
      "excluir",
      "LGPD",
      "cobrança",
      "Kiwify",
      "plataforma",
      "ficha do cliente",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "No menu lateral, clique em **Clientes e contas**. A tela tem cinco abas: **Clientes** (abre primeiro), **Contas** (veja o assunto “Gestão de químicos e contas”), **Planos** (veja “Planos e limites”), **Serviços** (veja “Serviços: o catálogo de tipos de serviço”) e **IA** (veja “Gestão da IA”). Na aba **Clientes** ficam quatro cartões (**Clientes**, **Químicos**, **Pausados** e **RTs ativas**) e, abaixo, a lista **Clientes**, com busca e filtros. Cada linha mostra o plano do cliente (por exemplo “Profissional · 3 químicos”).",
      },
      {
        tipo: "tela",
        imagem: "plataforma",
        legenda:
          "Olhe a lista de clientes: o selo de status (verde, âmbar ou vermelho), a quantidade de químicos, as RTs ativas e o menu ⋮ de cada linha.",
      },
      {
        tipo: "texto",
        texto:
          "Cada linha da lista de clientes mostra o nome do escritório, o titular com o e-mail, o selo do status da assinatura (por exemplo “Teste grátis até 15/12/2026”), se é **Independente** ou quantos químicos tem e “x de y RTs ativas”. Para achar alguém, digite na caixa **Buscar por escritório, titular ou e-mail**. Os filtros são **Em uso**, **Pausados**, **Arquivados** e **Todos**. O selo é verde quando a assinatura está em dia, âmbar no teste grátis ou com pagamento pendente, e vermelho quando o cliente está sem acesso.",
      },
      {
        tipo: "passos",
        titulo: "Cadastrar um novo cliente",
        passos: [
          "No menu lateral, clique em **Clientes e contas**.",
          "Clique no botão azul **Novo cliente** (no canto superior direito da lista **Clientes**).",
          "Preencha **Nome do químico titular**.",
          "Preencha **E-mail de login do titular**.",
          "Em **Nome do escritório**, escreva o nome da assessoria ou deixe em branco para um químico independente (vale o nome dele).",
          "Em **E-mail de cobrança (opcional)**, escreva o e-mail para onde vão os assuntos de pagamento. Em branco, vale o e-mail do titular.",
          "Clique em **Criar cliente**. Aparece o aviso “Cliente … criado.”",
          "Na janela **Cliente criado**, anote o **E-mail** e a **Senha temporária**. Clique em **Copiar acesso** para copiar o texto pronto para enviar.",
          "Clique em **Pronto**. O cliente já aparece na lista, com 7 dias de teste grátis.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Formulário “Novo cliente”",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Nome do químico titular", "Nome da pessoa que vai usar e responder pela conta. Obrigatório, pelo menos 2 letras.", "Paulo Mendes"],
          ["E-mail de login do titular", "O e-mail que será o login. Obrigatório. Não pode já ter conta no RTQuímico.", "paulo@exemplo.com.br"],
          ["Nome do escritório", "Nome da assessoria. Em branco, usa o nome do químico (cliente independente).", "Assessoria Paulo Mendes"],
          ["Celular do titular (WhatsApp, opcional)", "Celular com DDD. Com ele, a janela do acesso ganha o botão **Enviar pelo WhatsApp**, e a aba Contas mostra o número como link para abrir a conversa.", "(11) 98765-4321"],
          ["E-mail de cobrança (opcional)", "E-mail para a cobrança. Em branco, usa o e-mail do titular.", "financeiro@exemplo.com.br"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Cadastrando a Assessoria Paulo Mendes",
        texto:
          "Paulo Mendes contratou o RTQuímico para a sua assessoria. Em **Clientes e contas**, você clica em **Novo cliente** e preenche **Nome do químico titular** com Paulo Mendes, **E-mail de login do titular** com paulo@exemplo.com.br e **Nome do escritório** com Assessoria Paulo Mendes. Deixa o e-mail de cobrança em branco. Clica em **Criar cliente**. A janela **Cliente criado** mostra o e-mail paulo@exemplo.com.br e a senha temporária. Você clica em **Copiar acesso** e cola a mensagem numa conversa direta com o Paulo. A assessoria aparece na lista com “Teste grátis até” daqui a 7 dias.",
      },
      {
        tipo: "tabela",
        titulo: "Mensagens ao cadastrar",
        colunas: ["Mensagem", "O que significa", "O que fazer"],
        linhas: [
          ["Informe o nome do químico titular.", "O nome ficou vazio ou com menos de 2 letras.", "Preencha o nome."],
          ["E-mail do titular inválido.", "O e-mail não tem o formato nome@dominio.com.", "Corrija o e-mail."],
          ["E-mail de cobrança inválido.", "O e-mail de cobrança está fora do formato.", "Corrija ou deixe em branco."],
          ["Esse e-mail já tem conta no RTQuímico.", "Já existe um login com esse e-mail.", "Confira se o cliente já foi cadastrado. Use outro e-mail se for outra pessoa."],
        ],
      },
      {
        tipo: "texto",
        texto:
          "**A senha temporária:** ela aparece só na janela **Cliente criado** (e na janela “Nova senha temporária de …”). A janela avisa: “Esta senha aparece só agora.” Entregue o acesso por uma conversa direta com o cliente (mensagem particular ou e-mail dele), nunca em grupo. O texto copiado traz o endereço de entrada (/entrar), o e-mail, a senha temporária e o aviso de que no primeiro acesso ele cria a própria senha. Se você fechar a janela sem anotar, gere outra em **Contas**, no menu ⋮ do químico, em **Gerar senha temporária**.",
      },
      {
        tipo: "texto",
        texto:
          "**Troca obrigatória no primeiro login:** o cliente entra com o e-mail e a senha temporária e cai direto na tela **Troque a senha temporária**. Ele digita a **Nova senha** (mínimo de 6 caracteres) e **Repita a senha** e clica em **Salvar senha e entrar**. Enquanto ele não trocar, a lista **Contas** mostra o selo **Senha temporária** ao lado do nome.",
      },
      {
        tipo: "passos",
        titulo: "Abrir a ficha do cliente e ajustar a assinatura",
        passos: [
          "Na lista **Clientes**, clique no nome do cliente. Ou clique no menu ⋮ “Mais detalhes” da linha e depois em **Abrir ficha do cliente**.",
          "Na parte **Dados e assinatura**, ajuste **Nome do escritório** e **E-mail de cobrança** se precisar.",
          "Em **Status da assinatura**, escolha **Teste grátis**, **Ativa**, **Pagamento pendente**, **Cancelada** ou **Pausada**.",
          "Em **Fim do teste grátis**, escolha a data até a qual o teste vale. Em **Pago até**, escolha a data até a qual o pagamento vale.",
          "Clique em **Salvar dados**. Aparece o aviso “Dados do cliente salvos.”",
          "Mais abaixo, a ficha lista as **Pessoas**, as **RTs** e os **Pagamentos na Kiwify** do cliente.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Liberar 30 dias para um cliente que ficou sem acesso",
        texto:
          "O teste grátis da Assessoria Paulo Mendes terminou e o pagamento ainda não entrou, mas você combinou liberar mais 30 dias. Abra a ficha do cliente, escolha **Ativa** em **Status da assinatura**, escolha em **Pago até** a data daqui a 30 dias e clique em **Salvar dados**. O acesso volta até essa data (mais 5 dias de tolerância depois dela).",
      },
      {
        tipo: "passos",
        titulo: "Pausar e reativar a assinatura",
        passos: [
          "Na lista **Clientes**, clique no menu ⋮ “Mais detalhes” da linha do cliente.",
          "Clique em **Pausar assinatura**. Na confirmação **Pausar a assinatura de …?**, clique em **Pausar assinatura** de novo. Aparece “Assinatura de … pausada.”",
          "Para voltar, abra o mesmo menu e clique em **Reativar assinatura**. Aparece “Assinatura de … reativada.”",
        ],
      },
      {
        tipo: "texto",
        texto:
          "**Pausar** corta o acesso do cliente às telas de trabalho: os químicos só veem **Assinatura** e **Configurações**, e os dados ficam guardados. O cliente aparece em **Pausados**. **Reativar** deixa a assinatura **Ativa**: se o “Pago até” ainda está no futuro, ele é mantido; se já passou, o sistema libera 30 dias a partir de hoje. Um pagamento aprovado na Kiwify também reativa um cliente pausado sozinho. Esse botão **Reativar assinatura** só aparece para cliente pausado.",
      },
      {
        tipo: "passos",
        titulo: "Arquivar e restaurar um cliente",
        passos: [
          "Na lista **Clientes**, clique no menu ⋮ “Mais detalhes” da linha do cliente.",
          "Clique em **Arquivar cliente**. Na confirmação **Arquivar …?**, clique em **Arquivar cliente** de novo. Aparece “… arquivado.”",
          "Para ver os arquivados, clique no filtro **Arquivados**.",
          "Para trazer de volta, abra o menu ⋮ do cliente arquivado e clique em **Restaurar cliente**. Aparece “… restaurado.”",
        ],
      },
      {
        tipo: "texto",
        texto:
          "**Arquivar** bloqueia o login de todas as pessoas do escritório e tira o cliente da lista **Em uso**, mas guarda todos os dados. **Restaurar** devolve o login de quem não estava desativado nem excluído antes. O status da assinatura continua como estava.",
      },
      {
        tipo: "passos",
        titulo: "Excluir um cliente de vez",
        passos: [
          "Arquive o cliente primeiro (só cliente arquivado pode ser excluído de vez).",
          "Clique no filtro **Arquivados**.",
          "No menu ⋮ “Mais detalhes” da linha, clique em **Excluir de vez**.",
          "Na janela **Excluir cliente de vez**, digite o nome do escritório exatamente como aparece no campo (maiúsculas e espaços a mais não atrapalham). Exemplo: Assessoria Paulo Mendes.",
          "O botão vermelho **Excluir de vez** só fica ativo quando o nome confere. Clique nele.",
          "Aparece o aviso “… excluído de vez.”",
        ],
      },
      {
        tipo: "atencao",
        texto:
          "Excluir de vez não tem volta. A janela avisa: apaga logins, RTs, diário, POPs, financeiro e arquivos do escritório inteiro. Use só para pedido de eliminação de dados (LGPD). Para qualquer outro caso, prefira **Arquivar cliente**, que guarda tudo e permite restaurar.",
      },
      {
        tipo: "tabela",
        titulo: "O que cada status faz com o acesso do cliente",
        colunas: ["Status", "O cliente consegue usar o RTQuímico?", "Como sair dele"],
        linhas: [
          ["Teste grátis (dentro do prazo)", "Sim, tudo. A tela de Assinatura mostra os dias que faltam.", "O cliente assina, ou você ajusta a ficha."],
          ["Teste grátis terminado", "Não. Só vê Assinatura e Configurações.", "O cliente assina na Kiwify, ou você muda para Ativa com “Pago até” na ficha."],
          ["Ativa", "Sim, até a data de “Pago até” e mais 5 dias de tolerância.", "Renovação paga na Kiwify."],
          ["Pagamento pendente", "Sim, enquanto estiver dentro dos 5 dias de tolerância depois do “Pago até”. Passou disso, só vê Assinatura e Configurações.", "O cliente regulariza o pagamento."],
          ["Cancelada", "Não. Só vê Assinatura e Configurações.", "Nova assinatura do cliente, ou você reativa pela ficha."],
          ["Pausada", "Não. Só vê Assinatura e Configurações.", "Pagamento aprovado na Kiwify, ou você clica em Reativar assinatura."],
          ["Arquivado", "Ninguém do escritório consegue entrar.", "Você clica em Restaurar cliente."],
        ],
      },
      {
        tipo: "dica",
        texto:
          "Para achar um cliente rápido, digite parte do nome do escritório, do titular ou do e-mail na caixa de busca. A busca ignora acento e maiúsculas. Para ver o histórico de pagamentos, abra a ficha e olhe **Pagamentos na Kiwify**.",
      },
    ],
    perguntas: [
      {
        pergunta: "Como entrego a senha temporária ao cliente?",
        resposta:
          "Na janela **Cliente criado**, clique em **Copiar acesso** e cole o texto numa conversa direta com ele (mensagem particular ou e-mail). O texto já traz o endereço, o e-mail, a senha e o aviso de que ele vai criar a própria senha no primeiro acesso. Não mande em grupo.",
      },
      {
        pergunta: "Fechei a janela e perdi a senha. E agora?",
        resposta:
          "Na lista **Contas**, abra o menu ⋮ “Mais detalhes” do químico e clique em **Gerar senha temporária**. A senha antiga deixa de valer e a nova aparece na tela, uma vez só.",
      },
      {
        pergunta: "Qual a diferença entre Pausar, Arquivar e Excluir de vez?",
        resposta:
          "**Pausar** só tira o acesso às telas de trabalho (o cliente ainda entra para ver Assinatura) e volta quando o pagamento entra ou você reativa. **Arquivar** bloqueia o login de todos e guarda os dados, e dá para restaurar. **Excluir de vez** apaga tudo e não tem volta.",
      },
      {
        pergunta: "Por que não vejo Excluir de vez no menu do cliente?",
        resposta:
          "Ele só aparece para cliente arquivado. Arquive primeiro, clique no filtro **Arquivados** e abra o menu ⋮ da linha.",
      },
      {
        pergunta: "Como libero mais dias para um cliente com o teste vencido?",
        resposta:
          "Abra a ficha do cliente, escolha **Ativa** em **Status da assinatura**, escolha a nova data em **Pago até** e clique em **Salvar dados**. O botão **Reativar assinatura** só serve para cliente pausado.",
      },
    ],
  },

  {
    id: "gestao-quimicos",
    grupo: "gestao",
    titulo: "Gestão de químicos e contas",
    resumo:
      "Na lista Contas, a gestão do produto edita o nome e o e-mail de um químico, gera nova senha temporária, desativa o acesso e exclui ou restaura contas.",
    pagina: "plataforma",
    papeis: ["superadmin"],
    palavras: [
      "WhatsApp",
      "celular",
      "químico",
      "conta",
      "usuário",
      "login",
      "trocar e-mail",
      "senha temporária",
      "esqueci a senha",
      "desativar acesso",
      "excluir conta",
      "restaurar conta",
      "titular",
      "equipe",
      "limite de RTs",
      "plano",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Em **Clientes e contas**, clique na aba **Contas**. Ela mostra todo mundo que tem login no RTQuímico, com papel (titular ou químico da equipe), registro no CRQ, escritório e status. Use a caixa **Buscar por nome ou e-mail** e os filtros **Todos**, **Químicos**, **Gestão** e **Excluídos**. Contas da gestão do produto não têm menu de ações.",
      },
      {
        tipo: "tela",
        imagem: "plataforma-contas",
        legenda:
          "Aba Contas: cada linha mostra papel, CRQ, escritório e status; cada químico tem o menu ⋮ “Mais detalhes” com as ações.",
      },
      {
        tipo: "tabela",
        titulo: "Ações do menu ⋮ “Mais detalhes” de cada químico",
        colunas: ["Ação", "O que faz", "Exemplo"],
        linhas: [
          ["Editar nome, e-mail e celular", "Muda o nome, o e-mail de login e o celular (WhatsApp). O novo e-mail vale como login na hora. Celular vazio apaga o número.", "Corrigir um e-mail digitado errado"],
          ["Gerar senha temporária", "Cria uma senha nova que aparece na tela uma única vez. A senha antiga deixa de valer e o químico precisa trocar no próximo login.", "O químico esqueceu a senha"],
          ["Tornar titular do escritório / Tornar químico da equipe", "Troca o papel da pessoa. Titular é quem responde pela conta do escritório; químico da equipe vê e registra as RTs sem a tela Equipe.", "Passar a titularidade para outro químico"],
          ["Desativar acesso / Reativar acesso", "Bloqueia ou devolve o login, guardando todos os dados.", "Químico que saiu do escritório"],
          ["Excluir conta", "Tira a conta das listas e bloqueia o login. As RTs, o diário e o financeiro ficam guardados.", "Conta aberta por engano"],
          ["Restaurar conta", "Só aparece para conta excluída. Devolve a conta e o login.", "Excluí a pessoa errada"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Editar o nome ou trocar o e-mail de um químico",
        passos: [
          "Em **Clientes e contas**, clique na aba **Contas** e ache a pessoa (use a busca, se precisar).",
          "Clique no menu ⋮ “Mais detalhes” da linha.",
          "Clique em **Editar nome, e-mail e celular**.",
          "Na janela **Editar conta**, corrija o **Nome completo** e/ou o **E-mail de login**.",
          "Clique em **Salvar**. Aparece o aviso “Dados de … salvos.”",
          "Avise a pessoa: a partir de agora ela entra com o novo e-mail.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "Janela “Editar conta”",
        colunas: ["Campo", "O que preencher", "Exemplo"],
        linhas: [
          ["Nome completo", "Nome da pessoa. Obrigatório, pelo menos 2 letras.", "Mariana Tavares"],
          ["E-mail de login", "O e-mail que passa a ser o login. Não pode já estar em uso por outra conta.", "mariana@exemplo.com.br"],
          ["Celular (WhatsApp, opcional)", "Celular com DDD, do jeito que quiser digitar. Vazio apaga o número.", "(11) 98765-4321"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Trocando o e-mail do Paulo Mendes",
        texto:
          "Paulo Mendes pediu para entrar com paulo.mendes@exemplo.com.br em vez de paulo@exemplo.com.br. Em **Contas**, você abre o menu ⋮ da linha dele, clica em **Editar nome, e-mail e celular**, troca o **E-mail de login** e clica em **Salvar**. Se o e-mail novo já tiver conta, a tela mostra “Esse e-mail já tem conta no RTQuímico.” e nada muda. Depois de salvar, você avisa o Paulo que o login mudou. A senha dele continua a mesma.",
      },
      {
        tipo: "passos",
        titulo: "Falar com um químico pelo WhatsApp",
        passos: [
          "Na aba **Contas** (ou na seção **Pessoas** da ficha do cliente), ache a pessoa. Quem tem celular cadastrado mostra o número em verde, embaixo do e-mail, por exemplo **(11) 98765-4321**.",
          "Clique no número. Abre uma aba nova com o WhatsApp (no computador, o WhatsApp Web; no celular, o aplicativo), já com “Olá, Mariana!” escrito.",
          "Complete a mensagem e clique em enviar no próprio WhatsApp. O RTQuímico não manda nada sozinho.",
          "Sem número na linha? Abra o menu ⋮, clique em **Editar nome, e-mail e celular**, preencha **Celular (WhatsApp, opcional)** e salve.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Gerar uma nova senha temporária",
        passos: [
          "Na aba **Contas**, abra o menu ⋮ “Mais detalhes” da linha do químico.",
          "Clique em **Gerar senha temporária**.",
          "Na janela “Nova senha temporária de …”, anote o **E-mail** e a **Senha temporária**, ou clique em **Copiar acesso**.",
          "Se a pessoa tem celular, clique em **Enviar pelo WhatsApp**: abre a conversa já com o endereço, o e-mail e a senha temporária escritos. Sem celular, clique em **Copiar acesso** e cole numa conversa direta.",
          "Clique em **Pronto**.",
          "No próximo login, ela vê a tela **Troque a senha temporária** e cria a própria senha. Até lá, a lista mostra o selo **Senha temporária**.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Desativar, excluir e restaurar",
        passos: [
          "Para suspender o acesso mantendo tudo: menu ⋮ da linha, **Desativar acesso** e, na confirmação, **Desativar acesso** de novo. A lista passa a mostrar **Acesso desativado**. Para devolver, o mesmo menu mostra **Reativar acesso**.",
          "Para excluir a conta: menu ⋮ da linha, **Excluir conta** e, na confirmação **Excluir a conta de …?**, **Excluir conta** de novo. A pessoa some das listas e perde o login.",
          "Para ver as contas excluídas, clique no filtro **Excluídos**.",
          "Para trazer uma conta de volta, no filtro **Excluídos** abra o menu ⋮ e clique em **Restaurar conta**.",
        ],
      },
      {
        tipo: "atencao",
        texto:
          "**Excluir conta** não apaga os dados: o login é bloqueado e os registros ficam guardados, por isso dá para restaurar. Se o escritório da pessoa estiver arquivado, restaurar a conta não devolve o login até você restaurar o escritório. Para apagar tudo de verdade, use **Excluir de vez** no cliente arquivado (veja “Gestão de clientes”).",
      },
      {
        tipo: "texto",
        texto:
          "**A regra do CRQ:** cada químico pode ser responsável técnico de um número limitado de empresas ao mesmo tempo, contando as RTs ativas e as pendentes de comunicação ao CRQ (duas RTs da mesma empresa contam uma vez). Vale por químico, para todos os planos, e não é um limite de assinatura: num escritório com 3 químicos, cada um pode ser RT do número que o CRQ permite. Quem passa disso vê “O CRQ permite ser responsável técnico de até N empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.”, com o limite no lugar do N. O número fica em **Regra do CRQ**, no alto da aba **Planos**, e só muda se o conselho mudar a regra. Clientes sem RT e os outros serviços não têm limite.",
      },
    ],
    perguntas: [
      {
        pergunta: "O químico esqueceu a senha. O que eu faço?",
        resposta:
          "Na aba **Contas**, abra o menu ⋮ “Mais detalhes” da pessoa e clique em **Gerar senha temporária**. Passe a senha que aparece (ela aparece uma vez só). No próximo login a pessoa cria uma senha nova.",
      },
      {
        pergunta: "Posso trocar o e-mail de login de um químico?",
        resposta:
          "Pode. Menu ⋮ da linha, **Editar nome, e-mail e celular**, altere o **E-mail de login** e salve. O novo e-mail vale na hora. Avise a pessoa. Não pode ser um e-mail que já tem conta.",
      },
      {
        pergunta: "Desativar acesso e Excluir conta são a mesma coisa?",
        resposta:
          "Não. **Desativar acesso** bloqueia o login e a pessoa continua na lista, com o selo “Acesso desativado”. **Excluir conta** também bloqueia o login, mas tira a pessoa das listas (ela passa a aparecer só no filtro **Excluídos**). Nos dois casos os dados ficam guardados e dá para voltar.",
      },
      {
        pergunta: "Um químico diz que não consegue cadastrar mais uma RT. É erro?",
        resposta:
          "Se ele já chegou ao limite configurado em **Regra do CRQ**, não: é a regra do CRQ, por químico, em qualquer plano. Ele precisa encerrar a RT de uma empresa para assumir outra. Um plano maior não muda isso. Clientes e os outros serviços (consultoria, licença, AFE, parecer) ele pode cadastrar à vontade.",
      },
    ],
  },

  {
    id: "gestao-planos",
    grupo: "gestao",
    titulo: "Planos e limites: Básico, Profissional, Empresarial e Personalizado",
    resumo:
      "Na aba Planos de Clientes e contas, a gestão do produto define os limites de cada plano (químicos no escritório e pedidos à IA) e a regra do CRQ, que vale para todos. Na ficha do cliente, troca o plano dele, combina limites próprios no Personalizado e liga a cobrança manual.",
    pagina: "plataforma",
    papeis: ["superadmin"],
    palavras: [
      "plano",
      "planos",
      "Personalizado",
      "Profissional",
      "Básico",
      "Empresarial",
      "limite",
      "limites",
      "sem limite",
      "regra do CRQ",
      "químicos no escritório",
      "equipe",
      "pedidos à IA",
      "cobrança manual",
      "Kiwify",
      "histórico",
      "landing",
      "site",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "Cada cliente está em um plano. Os planos **Básico**, **Profissional** e **Empresarial** têm limites que você define uma vez e valem para todos os clientes do plano. O **Personalizado** não tem limites próprios na aba: cada cliente nele tem os limites que você combinou com ele, preenchidos na ficha. O **Profissional** é o plano vendido no site, por R$ 79,90/mês, e todo cliente novo (teste grátis ou criado em **Novo cliente**) entra nele.",
      },
      {
        tipo: "tabela",
        titulo: "Os limites dos planos e a regra do CRQ",
        colunas: ["Limite", "O que conta", "O que o químico vê ao chegar no limite"],
        linhas: [
          ["Empresas com RT em vigor por químico (regra do CRQ, igual em todos os planos)", "As empresas com RT ativa ou pendente de comunicação ao CRQ de cada químico. Duas RTs da mesma empresa contam uma vez; encerradas e vencidas não contam.", "“O CRQ permite ser responsável técnico de até N empresas ao mesmo tempo. Encerre uma RT para assumir outra empresa.” (N é o limite configurado) ao cadastrar ou reabrir uma RT. A conta mostrada na janela **Nova RT** e na ficha do serviço de RT fica com os dois números iguais (por exemplo, “6 de 6”)."],
          ["Químicos no escritório", "O titular e quem está na equipe com acesso ativo. Quem foi desativado ou excluído libera a vaga.", "Na tela **Equipe**, o botão **Convidar químico** fica bloqueado e aparece o aviso do limite. Reativar alguém além do limite também é recusado."],
          ["Pedidos à IA por químico no mês", "Os pedidos de **Redigir com IA**, **Explicar com IA** e **Gerar rascunho com IA** de cada químico no mês. Pedido que falha não conta.", "“Você usou todos os pedidos à IA deste mês.”"],
        ],
      },
      {
        tipo: "tela",
        imagem: "plataforma-planos",
        legenda: "Aba Planos: um cartão por plano, com os limites e a caixa Sem limite de cada um. O Profissional traz o selo “À venda no site”.",
      },
      {
        tipo: "passos",
        titulo: "Mudar a regra do CRQ (só se o conselho mudar)",
        passos: [
          "No menu lateral, clique em **Clientes e contas** e depois na aba **Planos**.",
          "No primeiro painel, **Regra do CRQ**, digite o número em **Empresas com RT em vigor por químico** (de 1 a 99): o número que o CRQ permite hoje.",
          "Clique em **Salvar regra do CRQ**. Aparece “Regra do CRQ salva: até N empresas com RT por químico.” O site, a conta mostrada na janela **Nova RT** e na ficha da RT e a trava do cadastro passam a usar o número novo na hora.",
        ],
      },
      {
        tipo: "passos",
        titulo: "Mudar os limites de um plano",
        passos: [
          "No menu lateral, clique em **Clientes e contas** e depois na aba **Planos**.",
          "No cartão do plano (por exemplo **Profissional**), digite o novo número em **Químicos no escritório** ou **Pedidos à IA por químico no mês**. Para tirar o limite, marque **Sem limite** embaixo do campo.",
          "Clique em **Salvar limites dos planos**, na barra do fim da tela. Aparece o aviso “Limites dos planos salvos. Valem na hora para os clientes desses planos.”",
          "A mudança aparece em **Histórico dos planos**, com a data e quem mudou. Se mudou o **Profissional**, o site passa a mostrar os novos limites.",
        ],
      },
      {
        tipo: "tabela",
        titulo: "O que preencher em cada campo",
        colunas: ["Campo", "Valores aceitos", "Padrão de partida"],
        linhas: [
          ["Químicos no escritório", "De 1 a 999, ou **Sem limite**", "Sem limite"],
          ["Pedidos à IA por químico no mês", "De 0 a 99.999, ou **Sem limite**. Zero desliga a IA para os clientes do plano.", "60"],
        ],
      },
      {
        tipo: "tela",
        imagem: "plataforma-ficha-plano",
        legenda: "Ficha do cliente, seção Plano e limites: o plano, os limites que valem para ele, o uso de hoje, a cobrança manual e o histórico.",
      },
      {
        tipo: "passos",
        titulo: "Colocar um cliente no plano Personalizado",
        passos: [
          "Na aba **Clientes**, clique no nome do cliente para abrir a ficha.",
          "Desça até **Plano e limites** e, em **Plano**, escolha **Personalizado**. Os campos já vêm com os limites que o cliente tinha.",
          "Preencha os limites combinados com o cliente, ou marque **Sem limite** onde não houver limite.",
          "Se o valor é combinado direto com você, fora da Kiwify, marque **Cobrança manual** (veja abaixo).",
          "Clique em **Salvar plano e limites**. Aparece “Plano e limites do cliente salvos.” e a mudança entra no **Histórico** da ficha.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Escritório com 4 químicos e muitos clientes",
        texto:
          "A Assessoria Exemplo tem 4 químicos e usa a IA o dia todo para acompanhar os serviços dos clientes. O Profissional não dá conta disso. Você combina um valor mensal com o titular, abre a ficha do cliente e, em **Plano e limites**, escolhe **Personalizado**. Preenche **Químicos no escritório** = 4, marca **Sem limite** em **Pedidos à IA por químico no mês**, marca **Cobrança manual** e salva. O máximo de empresas com RT de cada químico continua o que o CRQ permite: esse número não muda por plano. Os nomes e números deste exemplo são fictícios.",
      },
      {
        tipo: "texto",
        texto:
          "**Cobrança manual:** com a caixa marcada, os avisos da Kiwify (pagamento, atraso, cancelamento) desse cliente ficam registrados em **Pagamentos na Kiwify** como “cobrança manual (não aplicado)” e não mudam nada. Quem controla o status e o **Pago até** é você, em **Dados e assinatura**, na mesma ficha. Na tela **Assinatura** do cliente, o botão de assinar pela Kiwify some e aparece “A cobrança do seu escritório é combinada direto com o RTQuímico”.",
      },
      {
        tipo: "atencao",
        texto:
          "Baixar um limite não apaga nada. Quem já tem mais químicos ou já usou mais IA do que o novo limite continua com tudo o que tem. O que fica barrado é convidar ou reativar alguém além do limite e pedir à IA além do mês. A ficha avisa “Acima do limite” quando isso acontece.",
      },
      {
        tipo: "dica",
        texto:
          "Com cobrança manual, lembre de atualizar o **Pago até** do cliente a cada pagamento. Quando a data passar, o acesso do escritório fica restrito até você renovar.",
      },
    ],
    perguntas: [
      {
        pergunta: "Mudei o limite do Profissional. Os clientes Personalizados mudam também?",
        resposta:
          "Não. O cliente Personalizado tem os limites próprios, que só mudam na ficha dele. A aba **Planos** muda só os clientes do Básico, do Profissional e do Empresarial.",
      },
      {
        pergunta: "Tirei um cliente do Personalizado. O que acontece com os limites dele?",
        resposta:
          "Ele passa a seguir os limites do plano escolhido na hora, e os limites próprios são apagados. Se ele tinha mais químicos do que o plano permite, nada é apagado: ele só não convida além do limite.",
      },
      {
        pergunta: "O site mostra os limites de qual plano?",
        resposta:
          "Do **Profissional**, o plano vendido. O cartão de preço e as perguntas frequentes leem os limites salvos na aba **Planos**, e o número de empresas com RT vem da **Regra do CRQ**. Ao lado aparece o cartão **Personalizado**, “Sob consulta”, que abre um e-mail para contato@appleads.com.br.",
      },
      {
        pergunta: "Onde eu vejo quem mudou um limite?",
        resposta:
          "Os limites dos planos ficam em **Histórico dos planos**, na aba **Planos**. As mudanças de um cliente (plano, limites e cobrança manual) ficam em **Histórico**, dentro de **Plano e limites** na ficha dele. Cada linha mostra o que mudou, a data e quem mudou.",
      },
    ],
  },

  {
    id: "gestao-ia",
    grupo: "gestao",
    titulo: "Gestão da IA: modelo, raciocínio, instruções e limites",
    resumo:
      "Na aba IA de Clientes e contas, a gestão do produto confere a conexão com a DeepSeek, escolhe o modelo, decide quanto a IA pensa e quais instruções segue em cada funcionalidade, e define os limites de uso.",
    pagina: "plataforma",
    papeis: ["superadmin"],
    palavras: [
      "IA",
      "inteligência artificial",
      "DeepSeek",
      "modelo",
      "raciocínio",
      "thinking",
      "prompt",
      "instruções",
      "chave",
      "saldo",
      "testar conexão",
      "tokens",
      "limite",
      "teto",
      "pedidos",
      "diário técnico",
      "POP adaptado",
      "radar explicado",
      "custo",
      "desligar IA",
    ],
    blocos: [
      {
        tipo: "texto",
        texto:
          "A IA do RTQuímico (DeepSeek) aparece para o químico em três lugares: no **Diário técnico**, em **Registrar ação**, o botão **Redigir com IA**; no **Radar regulatório**, o botão **Explicar com IA** de cada novidade; e na **Biblioteca de POPs**, em **Usar este modelo**, o botão **Gerar rascunho com IA**. Tudo o que controla essas três funcionalidades fica em **Clientes e contas**, aba **IA**.",
      },
      {
        tipo: "tela",
        imagem: "plataforma-ia",
        legenda:
          "Aba IA: no alto, a conexão com a DeepSeek (chave, saldo, modelo em uso e se a IA está ligada) e o botão Testar conexão; abaixo, a escolha do modelo.",
      },
      {
        tipo: "tabela",
        titulo: "Os quatro blocos da aba IA",
        colunas: ["Bloco", "O que mostra ou muda", "Exemplo"],
        linhas: [
          ["Conexão com a DeepSeek", "Se a chave está configurada no servidor, o saldo da conta na DeepSeek, o modelo em uso e se a IA está ligada. **Testar conexão** faz uma pergunta curta à IA e mostra o tempo e os tokens.", "Respondeu em 1,4 s com deepseek-flash (81 tokens)"],
          ["Modelo", "A lista de modelos vem da DeepSeek na hora (botão **Atualizar lista**). O modelo escolhido vale para as três funcionalidades. Cada cartão mostra o tamanho do contexto e os níveis de raciocínio que o modelo aceita.", "deepseek-flash (rápido e barato) ou deepseek-v4-pro (mais forte e mais caro)"],
          ["Funcionalidades", "Para cada uma das três: onde aparece para o químico, o **Raciocínio** (quanto a IA pensa antes de responder) e as **Instruções para a IA**.", "Adaptar POP com raciocínio Baixo"],
          ["Uso deste mês e limites", "Pedidos atendidos, falhas e tokens do mês, por funcionalidade, a caixa que liga e desliga a IA e os limites por químico e no total.", "1.180 pedidos, 84% do teto"],
        ],
      },
      {
        tipo: "tabela",
        titulo: "Níveis de raciocínio",
        colunas: ["Nível", "Quando usar", "Custo e demora"],
        linhas: [
          ["Sem raciocínio", "Redação simples, como passar a anotação do diário a limpo. É o padrão das três funcionalidades.", "O mais rápido e barato"],
          ["Baixo", "Quando a IA precisa cruzar informações, como relacionar uma norma do Radar com as empresas do químico.", "Alguns segundos a mais; gasta mais tokens"],
          ["Alto", "Textos longos e técnicos, como adaptar um POP a uma empresa.", "Bem mais lento e mais caro"],
          ["Máximo", "Só para testar. Raramente compensa no dia a dia.", "O mais lento e caro"],
        ],
      },
      {
        tipo: "passos",
        titulo: "Trocar o modelo ou o raciocínio de uma funcionalidade",
        passos: [
          "No menu lateral, clique em **Clientes e contas** e depois na aba **IA**.",
          "Em **Modelo**, clique no cartão do modelo que quer usar. Se a lista estiver vazia ou antiga, clique em **Atualizar lista**.",
          "Em **Funcionalidades**, ache a funcionalidade (por exemplo **Adaptar POP**) e, em **Raciocínio**, clique no nível (por exemplo **Baixo**). Nível que o modelo não aceita fica apagado.",
          "Clique em **Salvar configuração da IA**, na barra do fim da tela. Aparece o aviso “Configuração da IA salva. Vale a partir do próximo pedido de qualquer químico.”",
          "Para conferir, clique em **Testar conexão** no alto da aba.",
        ],
      },
      {
        tipo: "tela",
        imagem: "plataforma-ia-instrucoes",
        legenda:
          "Funcionalidade Redigir o diário: os níveis de raciocínio, as instruções abertas para editar, o contador de caracteres e o botão Restaurar padrão.",
      },
      {
        tipo: "passos",
        titulo: "Mudar as instruções que a IA segue",
        passos: [
          "Na aba **IA**, em **Funcionalidades**, clique em **Instruções para a IA** na funcionalidade que quer mudar.",
          "Edite o texto. Ele precisa ter entre 20 e 4.000 caracteres; o contador embaixo mostra quanto falta. Fora disso, o contador fica vermelho e o salvar fica bloqueado.",
          "Logo abaixo aparece **O sistema acrescenta sempre (não muda)**: é o formato da resposta e a proteção para o texto do químico nunca virar instrução. Não precisa repetir isso nas suas instruções.",
          "Clique em **Salvar configuração da IA**. A funcionalidade passa a mostrar o selo **instruções personalizadas**.",
          "Para voltar ao texto original, clique em **Restaurar padrão** e salve.",
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Deixando o diário em terceira pessoa",
        texto:
          "Um cliente pediu que o diário saia em terceira pessoa (“O responsável técnico orientou…”), e não em primeira (“Orientei…”). Na aba **IA**, em **Redigir o diário**, você abre **Instruções para a IA**, troca a frase “na primeira pessoa (\"Realizei\", \"Orientei\")” por “na terceira pessoa (\"O responsável técnico realizou\")” e clica em **Salvar configuração da IA**. No próximo **Redigir com IA** de qualquer químico, o texto já sai na terceira pessoa. Atenção: a mudança vale para todos os clientes, não só para quem pediu.",
      },
      {
        tipo: "tabela",
        titulo: "Limites de uso (bloco “Uso deste mês e limites”)",
        colunas: ["Campo", "O que preencher", "Valor de partida"],
        linhas: [
          ["IA ligada para todos os químicos", "Caixa para ligar ou desligar a IA de todo mundo. Desligada, o químico vê “A IA está desligada no momento.”", "Ligada"],
          ["Pedidos por químico no mês", "Não fica mais aqui: depende do plano de cada cliente. Mude na aba **Planos** ou, no Personalizado, na ficha do cliente. Ao esgotar, o químico vê “Você usou todos os pedidos à IA deste mês.”", "60 nos três planos"],
          ["Pedidos por químico por minuto", "Quantos pedidos seguidos cada químico pode fazer em um minuto (mínimo 1). Passou disso, vê “Muitos pedidos seguidos. Espere um minuto e tente de novo.”", "5"],
          ["Teto de tokens no mês (todos juntos)", "Limite de uso da IA somando todos os químicos no mês (token é a medida de texto que a IA lê e escreve). Estourou, a IA desliga para todos até virar o mês, e o químico vê “A IA atingiu o limite de uso do mês. Volta no próximo mês.”", "5.000.000"],
        ],
      },
      {
        tipo: "exemplo",
        titulo: "Subindo o limite de um mês de muito uso",
        texto:
          "No bloco de uso você vê **1.180 pedidos atendidos** e **4.200.000 de 5.000.000 tokens (84% do teto)**, e os químicos começam a reclamar que bateram o limite mensal. Na aba **Planos**, no cartão **Profissional**, você troca **Pedidos à IA por químico no mês** de 60 para 100 e clica em **Salvar limites dos planos**. Depois volta à aba **IA**, sobe **Teto de tokens no mês (todos juntos)** para 7.000.000, para a IA não desligar para todos antes do fim do mês, e clica em **Salvar configuração da IA**. Os números deste exemplo são fictícios.",
      },
      {
        tipo: "dica",
        texto:
          "Comece sempre pelo padrão (sem raciocínio e instruções originais) e mude uma coisa de cada vez, testando com um químico de teste. Raciocínio e modelo mais forte deixam a resposta melhor, mas gastam mais tokens: acompanhe o saldo na DeepSeek e a barra do teto depois de mudar.",
      },
      {
        tipo: "atencao",
        texto:
          "A chave da DeepSeek não aparece nem é trocada pela tela: ela fica guardada no servidor (secret DEEPSEEK_API_KEY no Supabase). Se o bloco de conexão mostrar **Ausente** ou **sem crédito**, a IA não responde para ninguém. Desmarcar **IA ligada para todos os químicos** e salvar desliga a IA para todos os clientes na hora.",
      },
    ],
    perguntas: [
      {
        pergunta: "Um químico diz que a IA parou. O que verifico?",
        resposta:
          "Primeiro o bloco **Conexão com a DeepSeek**: chave **Configurada**, saldo positivo e **Testar conexão** respondendo. Depois peça a mensagem que ele viu. “Muitos pedidos seguidos” é o limite por minuto: basta esperar. “Você usou todos os pedidos à IA deste mês” é o limite mensal do plano dele: suba **Pedidos à IA por químico no mês** na aba **Planos** (ou, se ele é Personalizado, na ficha do cliente). “A IA atingiu o limite de uso do mês” é o teto de tokens de todos. “A IA está desligada” é a caixa de ligar e desligar.",
      },
      {
        pergunta: "Mudei as instruções e a resposta piorou. Como volto?",
        resposta:
          "Abra **Instruções para a IA** da funcionalidade, clique em **Restaurar padrão** e depois em **Salvar configuração da IA**. Ela volta a seguir o texto original do sistema.",
      },
      {
        pergunta: "O modelo salvo sumiu da lista. E agora?",
        resposta:
          "A DeepSeek às vezes tira modelos de linha. A aba avisa “O modelo salvo não está na lista da DeepSeek”. Escolha outro cartão em **Modelo** e salve.",
      },
      {
        pergunta: "O que é token?",
        resposta:
          "É a medida do tamanho do texto que a IA lê e escreve: quanto maior o texto, mais tokens um pedido gasta. Com raciocínio ligado, a IA também gasta tokens pensando. O teto mensal de tokens controla o custo da IA para todos os químicos juntos.",
      },
      {
        pergunta: "O limite por químico vale por escritório ou por pessoa?",
        resposta:
          "Por pessoa. Cada químico tem seus próprios pedidos por mês e por minuto, mesmo dentro do mesmo escritório. Só o teto de tokens é de todos juntos.",
      },
    ],
  },
];
