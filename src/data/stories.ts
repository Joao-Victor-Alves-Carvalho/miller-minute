/**
 * Histórias curtas (input compreensível): frases simples com áudio e tradução,
 * seguidas de perguntas de compreensão. Liberam conforme as palavras vistas.
 */
export interface StoryQuestion {
  q: string;
  options: { text: string; ok: boolean }[];
  /** Explicação mostrada depois da resposta, citando a frase da história. */
  why: string;
}

export interface Story {
  id: string;
  title: string;
  emoji: string;
  subtitle: string;
  unlockAt: number;
  sentences: { en: string; pt: string }[];
  questions: StoryQuestion[];
}

export const stories: Story[] = [
  {
    id: 'manha-tom',
    title: "Tom's morning",
    emoji: '☀️',
    subtitle: 'A manhã corrida do Tom',
    unlockAt: 0,
    sentences: [
      { en: 'Tom wakes up at seven every day.', pt: 'O Tom acorda às sete todo dia.' },
      { en: 'Today he is late.', pt: 'Hoje ele está atrasado.' },
      { en: 'He drinks a coffee very fast.', pt: 'Ele bebe um café bem rápido.' },
      { en: 'He cannot find his keys.', pt: 'Ele não consegue achar as chaves.' },
      { en: 'His cat is sleeping on the keys!', pt: 'O gato dele está dormindo em cima das chaves!' },
      { en: 'Tom laughs and takes the keys.', pt: 'O Tom ri e pega as chaves.' },
      { en: 'He runs to the bus.', pt: 'Ele corre para o ônibus.' },
      { en: 'The bus is late too. Tom is happy.', pt: 'O ônibus também está atrasado. O Tom fica feliz.' },
    ],
    questions: [
      {
        q: 'Que horas o Tom acorda normalmente?',
        options: [
          { text: 'Às sete', ok: true },
          { text: 'Às oito', ok: false },
          { text: 'Às seis', ok: false },
        ],
        why: '"Tom wakes up at seven every day": seven = sete.',
      },
      {
        q: 'Onde estavam as chaves?',
        options: [
          { text: 'Embaixo do gato', ok: true },
          { text: 'Na mesa', ok: false },
          { text: 'No ônibus', ok: false },
        ],
        why: '"His cat is sleeping on the keys": o gato estava dormindo em cima das chaves.',
      },
      {
        q: 'Por que o Tom fica feliz no final?',
        options: [
          { text: 'O ônibus também estava atrasado', ok: true },
          { text: 'Ele achou dinheiro', ok: false },
          { text: 'Ele não precisou trabalhar', ok: false },
        ],
        why: '"The bus is late too": o ônibus também estava atrasado, então ele não perdeu.',
      },
    ],
  },
  {
    id: 'cafe-ana',
    title: "Ana's coffee shop",
    emoji: '☕',
    subtitle: 'O pequeno café da Ana',
    unlockAt: 30,
    sentences: [
      { en: 'Ana has a small coffee shop.', pt: 'A Ana tem um pequeno café.' },
      { en: 'It is near the school.', pt: 'Ele fica perto da escola.' },
      { en: 'Every morning, many students come for coffee and bread.', pt: 'Toda manhã, muitos estudantes vêm tomar café e comer pão.' },
      { en: 'Ana knows the name of every student.', pt: 'A Ana sabe o nome de cada estudante.' },
      { en: 'One day, a new student comes in.', pt: 'Um dia, um estudante novo entra.' },
      { en: 'He does not speak English well.', pt: 'Ele não fala inglês bem.' },
      { en: 'Ana speaks slowly and helps him.', pt: 'A Ana fala devagar e ajuda ele.' },
      { en: 'Now he comes every day, and his English is better.', pt: 'Agora ele vem todo dia, e o inglês dele está melhor.' },
    ],
    questions: [
      {
        q: 'Onde fica o café da Ana?',
        options: [
          { text: 'Perto da escola', ok: true },
          { text: 'Perto do hospital', ok: false },
          { text: 'Longe da cidade', ok: false },
        ],
        why: '"It is near the school": near = perto de.',
      },
      {
        q: 'O que a Ana faz para ajudar o estudante novo?',
        options: [
          { text: 'Fala devagar', ok: true },
          { text: 'Dá café de graça', ok: false },
          { text: 'Fala em português', ok: false },
        ],
        why: '"Ana speaks slowly and helps him": slowly = devagar.',
      },
      {
        q: 'O que mudou com o estudante novo?',
        options: [
          { text: 'O inglês dele melhorou', ok: true },
          { text: 'Ele mudou de escola', ok: false },
          { text: 'Ele abriu um café', ok: false },
        ],
        why: '"His English is better": better = melhor.',
      },
    ],
  },
  {
    id: 'londres',
    title: 'A trip to London',
    emoji: '🇬🇧',
    subtitle: 'A primeira viagem da Maria',
    unlockAt: 60,
    sentences: [
      { en: 'Maria is from Brazil.', pt: 'A Maria é do Brasil.' },
      { en: 'This is her first trip to London.', pt: 'Esta é a primeira viagem dela para Londres.' },
      { en: 'The weather is cold and it rains a lot.', pt: 'O tempo está frio e chove muito.' },
      { en: 'She buys an umbrella in a small store.', pt: 'Ela compra um guarda-chuva numa lojinha.' },
      { en: 'She asks a man: "Where is the museum?"', pt: 'Ela pergunta para um homem: "Onde fica o museu?"' },
      { en: 'The man says: "Go straight and turn right."', pt: 'O homem diz: "Siga reto e vire à direita."' },
      { en: 'The museum is free and beautiful.', pt: 'O museu é gratuito e lindo.' },
      { en: 'Maria thinks: "I want to come back next year."', pt: 'A Maria pensa: "Quero voltar no ano que vem."' },
    ],
    questions: [
      {
        q: 'Como está o tempo em Londres?',
        options: [
          { text: 'Frio e chuvoso', ok: true },
          { text: 'Quente e ensolarado', ok: false },
          { text: 'Com neve', ok: false },
        ],
        why: '"The weather is cold and it rains a lot": cold = frio, rains = chove.',
      },
      {
        q: 'Para chegar ao museu, Maria deve...',
        options: [
          { text: 'Seguir reto e virar à direita', ok: true },
          { text: 'Virar à esquerda', ok: false },
          { text: 'Pegar um ônibus', ok: false },
        ],
        why: '"Go straight and turn right": right = direita.',
      },
      {
        q: 'Quanto custa o museu?',
        options: [
          { text: 'É de graça', ok: true },
          { text: 'É caro', ok: false },
          { text: 'A história não diz', ok: false },
        ],
        why: '"The museum is free": free aqui significa grátis.',
      },
    ],
  },
  {
    id: 'cachorro',
    title: 'The lost dog',
    emoji: '🐕',
    subtitle: 'Um cachorro perdido na rua',
    unlockAt: 100,
    sentences: [
      { en: 'On Saturday, Leo finds a small dog in the street.', pt: 'No sábado, o Leo encontra um cachorrinho na rua.' },
      { en: 'The dog is dirty and hungry.', pt: 'O cachorro está sujo e com fome.' },
      { en: 'Leo gives him water and food.', pt: 'O Leo dá água e comida para ele.' },
      { en: 'The dog has a name on his collar: "Max".', pt: 'O cachorro tem um nome na coleira: "Max".' },
      { en: 'There is also a phone number.', pt: 'Também tem um número de telefone.' },
      { en: 'Leo calls the number.', pt: 'O Leo liga para o número.' },
      { en: 'A girl answers. She is crying because she lost her dog.', pt: 'Uma menina atende. Ela está chorando porque perdeu o cachorro.' },
      { en: 'One hour later, Max is home again.', pt: 'Uma hora depois, o Max está em casa de novo.' },
    ],
    questions: [
      {
        q: 'Como o cachorro estava quando o Leo o encontrou?',
        options: [
          { text: 'Sujo e com fome', ok: true },
          { text: 'Limpo e feliz', ok: false },
          { text: 'Dormindo', ok: false },
        ],
        why: '"The dog is dirty and hungry": dirty = sujo, hungry = com fome.',
      },
      {
        q: 'Como o Leo encontrou a dona?',
        options: [
          { text: 'Ligou para o número na coleira', ok: true },
          { text: 'Perguntou aos vizinhos', ok: false },
          { text: 'Foi à polícia', ok: false },
        ],
        why: '"There is also a phone number. Leo calls the number."',
      },
      {
        q: 'Por que a menina estava chorando?',
        options: [
          { text: 'Ela tinha perdido o cachorro', ok: true },
          { text: 'Ela estava com fome', ok: false },
          { text: 'Ela perdeu o celular', ok: false },
        ],
        why: '"She is crying because she lost her dog": lost = perdeu.',
      },
    ],
  },
  {
    id: 'trabalho',
    title: 'First day at work',
    emoji: '💼',
    subtitle: 'O primeiro dia num emprego novo',
    unlockAt: 150,
    sentences: [
      { en: 'Today is my first day at a new job.', pt: 'Hoje é o meu primeiro dia num emprego novo.' },
      { en: 'I arrive early, at eight thirty.', pt: 'Eu chego cedo, às oito e meia.' },
      { en: 'My boss, Mrs. Clark, shows me the office.', pt: 'Minha chefe, a Sra. Clark, me mostra o escritório.' },
      { en: 'My desk is next to the window.', pt: 'Minha mesa fica ao lado da janela.' },
      { en: 'At lunch, my new friends invite me to a restaurant.', pt: 'No almoço, meus novos amigos me convidam para um restaurante.' },
      { en: 'In the afternoon, I have a lot of questions.', pt: 'À tarde, eu tenho muitas perguntas.' },
      { en: 'Everyone is patient and helps me.', pt: 'Todo mundo é paciente e me ajuda.' },
      { en: 'I go home tired, but very happy.', pt: 'Eu vou para casa cansado, mas muito feliz.' },
    ],
    questions: [
      {
        q: 'A que horas a pessoa chega?',
        options: [
          { text: 'Às oito e meia', ok: true },
          { text: 'Às nove', ok: false },
          { text: 'Ao meio-dia', ok: false },
        ],
        why: '"I arrive early, at eight thirty": eight thirty = oito e meia.',
      },
      {
        q: 'Onde fica a mesa?',
        options: [
          { text: 'Ao lado da janela', ok: true },
          { text: 'Perto da porta', ok: false },
          { text: 'Na cozinha', ok: false },
        ],
        why: '"My desk is next to the window": next to = ao lado de.',
      },
      {
        q: 'Como a pessoa se sente no fim do dia?',
        options: [
          { text: 'Cansada, mas muito feliz', ok: true },
          { text: 'Triste e cansada', ok: false },
          { text: 'Com raiva', ok: false },
        ],
        why: '"I go home tired, but very happy".',
      },
    ],
  },
  {
    id: 'estrelas',
    title: 'A night under the stars',
    emoji: '🌌',
    subtitle: 'Uma noite olhando o céu',
    unlockAt: 200,
    sentences: [
      { en: 'On a cold night, Sofia and her father go to the mountain.', pt: 'Numa noite fria, a Sofia e o pai vão para a montanha.' },
      { en: 'There are no city lights there.', pt: 'Lá não tem luzes da cidade.' },
      { en: 'They can see thousands of stars.', pt: 'Eles conseguem ver milhares de estrelas.' },
      { en: '"Look, Dad! A shooting star!" says Sofia.', pt: '"Olha, pai! Uma estrela cadente!", diz a Sofia.' },
      { en: 'Her father tells her about planets and black holes.', pt: 'O pai conta para ela sobre planetas e buracos negros.' },
      { en: '"Time is different near a black hole," he says.', pt: '"O tempo é diferente perto de um buraco negro", ele diz.' },
      { en: 'Sofia wants to be an astronaut one day.', pt: 'A Sofia quer ser astronauta um dia.' },
      { en: 'Her father smiles: "Then study hard. The stars can wait."', pt: 'O pai sorri: "Então estude bastante. As estrelas podem esperar."' },
    ],
    questions: [
      {
        q: 'Por que dá para ver tantas estrelas na montanha?',
        options: [
          { text: 'Não há luzes da cidade', ok: true },
          { text: 'Eles usam um telescópio', ok: false },
          { text: 'É de manhã', ok: false },
        ],
        why: '"There are no city lights there": sem as luzes da cidade, o céu fica escuro.',
      },
      {
        q: 'O que a Sofia viu?',
        options: [
          { text: 'Uma estrela cadente', ok: true },
          { text: 'Um avião', ok: false },
          { text: 'A lua', ok: false },
        ],
        why: '"A shooting star!": shooting star = estrela cadente.',
      },
      {
        q: 'O que a Sofia quer ser?',
        options: [
          { text: 'Astronauta', ok: true },
          { text: 'Professora', ok: false },
          { text: 'Médica', ok: false },
        ],
        why: '"Sofia wants to be an astronaut one day".',
      },
    ],
  },
  {
    id: "conexao-curta",
    title: "A tight connection",
    subtitle: "Rafa tem poucos minutos para trocar de trem",
    emoji: "🚆",
    unlockAt: 220,
    sentences: [
      { en: "Rafa flew from Recife to London for a short holiday.", pt: "O Rafa voou do Recife para Londres para passar uns dias de férias." },
      { en: "He took a train from the airport to a busy station.", pt: "Ele pegou um trem do aeroporto até uma estação movimentada." },
      { en: "A sign said his next train would leave from platform seven.", pt: "Uma placa dizia que o próximo trem dele sairia da plataforma sete." },
      { en: "Then the platform changed to twelve.", pt: "Então a plataforma mudou para a doze." },
      { en: "Rafa asked a station worker for the quickest way there.", pt: "O Rafa perguntou a um funcionário da estação qual era o caminho mais rápido até lá." },
      { en: "She pointed to a lift behind the ticket machines.", pt: "Ela apontou para um elevador atrás das máquinas de passagens." },
      { en: "He reached the platform just before the doors closed.", pt: "Ele chegou à plataforma pouco antes de as portas se fecharem." },
      { en: "On the train, he set his phone to alert him about changes.", pt: "No trem, ele configurou o celular para avisá-lo sobre mudanças." },
    ],
    questions: [
      {
        q: "Para qual plataforma o trem mudou?",
        options: [
          { text: "Para a doze", ok: true },
          { text: "Para a sete", ok: false },
          { text: "Para a dez", ok: false },
        ],
        why: "“Then the platform changed to twelve.”",
      },
      {
        q: "Onde ficava o elevador?",
        options: [
          { text: "Atrás das máquinas de passagens", ok: true },
          { text: "Dentro do trem", ok: false },
          { text: "Ao lado das portas da rua", ok: false },
        ],
        why: "“She pointed to a lift behind the ticket machines.”",
      },
      {
        q: "O que o Rafa configurou no celular?",
        options: [
          { text: "Avisos sobre mudanças", ok: true },
          { text: "A passagem de volta", ok: false },
          { text: "Um mapa do aeroporto", ok: false },
        ],
        why: "“On the train, he set his phone to alert him about changes.”",
      },
    ],
  },
  {
    id: "cafe-entre-reunioes",
    title: "Coffee between meetings",
    subtitle: "Lívia puxa assunto no intervalo do trabalho",
    emoji: "☕",
    unlockAt: 240,
    sentences: [
      { en: "Lívia from Curitiba joined a team in Toronto for a week.", pt: "A Lívia, de Curitiba, se juntou a uma equipe em Toronto por uma semana." },
      { en: "On Tuesday, she had ten minutes between meetings.", pt: "Na terça, ela tinha dez minutos entre reuniões." },
      { en: "She went to the kitchen and found a colleague making coffee.", pt: "Ela foi até a cozinha e encontrou um colega preparando café." },
      { en: "He asked how she was settling in.", pt: "Ele perguntou como ela estava se adaptando." },
      { en: "Lívia said she liked the city but missed coffee from home.", pt: "A Lívia disse que gostava da cidade, mas sentia falta do café de casa." },
      { en: "Her colleague asked how people made it in her family.", pt: "O colega perguntou como as pessoas da família dela preparavam o café." },
      { en: "They agreed to bring different coffees to share the next day.", pt: "Eles combinaram de trazer cafés diferentes para compartilhar no dia seguinte." },
      { en: "Back at her desk, Lívia felt more comfortable with the team.", pt: "De volta à mesa, a Lívia se sentiu mais à vontade com a equipe." },
    ],
    questions: [
      {
        q: "Quanto tempo a Lívia tinha entre reuniões?",
        options: [
          { text: "Dez minutos", ok: true },
          { text: "Meia hora", ok: false },
          { text: "Uma hora", ok: false },
        ],
        why: "“On Tuesday, she had ten minutes between meetings.”",
      },
      {
        q: "Do que ela sentia falta?",
        options: [
          { text: "Do café de casa", ok: true },
          { text: "Do ônibus", ok: false },
          { text: "Da sala de reuniões", ok: false },
        ],
        why: "“Lívia said she liked the city but missed coffee from home.”",
      },
      {
        q: "O que decidiram fazer no dia seguinte?",
        options: [
          { text: "Trazer cafés diferentes", ok: true },
          { text: "Almoçar fora", ok: false },
          { text: "Fazer outra reunião", ok: false },
        ],
        why: "“They agreed to bring different coffees to share the next day.”",
      },
    ],
  },
  {
    id: "chuva-na-feira",
    title: "Rain at the market",
    subtitle: "Bia improvisa quando começa a chover",
    emoji: "🌧️",
    unlockAt: 260,
    sentences: [
      { en: "Bia was visiting Edinburgh with a friend from Brazil.", pt: "A Bia estava visitando Edimburgo com uma amiga do Brasil." },
      { en: "They planned to buy lunch at an outdoor market.", pt: "Elas planejaram comprar almoço numa feira ao ar livre." },
      { en: "Just as they arrived, it started pouring.", pt: "Assim que chegaram, começou a chover forte." },
      { en: "A vendor waved them over to a stall with a cover.", pt: "Uma feirante fez sinal para elas irem até uma barraca coberta." },
      { en: "Bia asked whether they could wait there for a few minutes.", pt: "A Bia perguntou se elas poderiam esperar ali por alguns minutos." },
      { en: "The vendor said yes and offered them a sample of her soup.", pt: "A feirante disse que sim e ofereceu um pouco de sopa para elas experimentarem." },
      { en: "They enjoyed it so much that they ordered two bowls.", pt: "Elas gostaram tanto que pediram duas tigelas." },
      { en: "By the time they finished lunch, the rain had stopped.", pt: "Quando terminaram de almoçar, a chuva já tinha parado." },
    ],
    questions: [
      {
        q: "O que começou quando elas chegaram?",
        options: [
          { text: "Uma chuva forte", ok: true },
          { text: "Uma apresentação", ok: false },
          { text: "Uma fila para entrar", ok: false },
        ],
        why: "“Just as they arrived, it started pouring.”",
      },
      {
        q: "O que a feirante deu para provarem?",
        options: [
          { text: "Sopa", ok: true },
          { text: "Suco", ok: false },
          { text: "Pão", ok: false },
        ],
        why: "“The vendor said yes and offered them a sample of her soup.”",
      },
      {
        q: "Como estava o tempo ao terminarem o almoço?",
        options: [
          { text: "A chuva tinha parado", ok: true },
          { text: "Começava a nevar", ok: false },
          { text: "Ainda chovia forte", ok: false },
        ],
        why: "“By the time they finished lunch, the rain had stopped.”",
      },
    ],
  },
  {
    id: "arquivo-incorreto",
    title: "The wrong attachment",
    subtitle: "Caio corrige um arquivo antes de uma reunião",
    emoji: "📎",
    unlockAt: 280,
    sentences: [
      { en: "Caio worked in Belo Horizonte with colleagues in three countries.", pt: "O Caio trabalhava em Belo Horizonte com colegas em três países." },
      { en: "He sent a short report before a video call.", pt: "Ele enviou um relatório curto antes de uma videochamada." },
      { en: "A colleague in Dublin asked why one number looked different.", pt: "Uma colega em Dublin perguntou por que um número parecia diferente." },
      { en: "Caio checked his email and saw that he had attached an old file.", pt: "O Caio conferiu o e-mail e viu que tinha anexado um arquivo antigo." },
      { en: "He wrote a quick message to explain what had happened.", pt: "Ele escreveu uma mensagem rápida para explicar o que tinha acontecido." },
      { en: "He attached the latest version and highlighted the updated row.", pt: "Ele anexou a versão mais recente e destacou a linha atualizada." },
      { en: "The team used the new file during the call.", pt: "A equipe usou o novo arquivo durante a chamada." },
      { en: "Afterward, Caio added the date to each filename.", pt: "Depois, o Caio passou a colocar a data no nome de cada arquivo." },
    ],
    questions: [
      {
        q: "O que ele tinha anexado primeiro?",
        options: [
          { text: "Um arquivo antigo", ok: true },
          { text: "Uma imagem", ok: false },
          { text: "O arquivo mais recente", ok: false },
        ],
        why: "“Caio checked his email and saw that he had attached an old file.”",
      },
      {
        q: "Como ele facilitou achar a mudança?",
        options: [
          { text: "Destacou a linha atualizada", ok: true },
          { text: "Mandou outro link de reunião", ok: false },
          { text: "Mudou o título do relatório", ok: false },
        ],
        why: "“He attached the latest version and highlighted the updated row.”",
      },
      {
        q: "O que mudou na organização dos arquivos?",
        options: [
          { text: "Ele passou a incluir a data no nome", ok: true },
          { text: "Ele passou a apagar os relatórios", ok: false },
          { text: "Ele passou a reunir todos em um arquivo", ok: false },
        ],
        why: "“Afterward, Caio added the date to each filename.”",
      },
    ],
  },
  {
    id: "quarto-elevador",
    title: "A room by the lift",
    subtitle: "Joana pede a troca de um quarto barulhento",
    emoji: "🛎️",
    unlockAt: 300,
    sentences: [
      { en: "Joana from Salvador checked into a small hotel in Sydney.", pt: "A Joana, de Salvador, fez check-in num hotel pequeno em Sydney." },
      { en: "Her room was right next to the lift.", pt: "O quarto dela ficava bem ao lado do elevador." },
      { en: "She could hear the doors opening every few minutes.", pt: "Ela ouvia as portas abrirem a cada poucos minutos." },
      { en: "At the front desk, she explained that she needed a quiet room.", pt: "Na recepção, ela explicou que precisava de um quarto silencioso." },
      { en: "The clerk offered a room on the top floor.", pt: "O recepcionista ofereceu um quarto no último andar." },
      { en: "It would be ready in half an hour.", pt: "Ele estaria pronto em meia hora." },
      { en: "Joana left her bag at the desk and went out for a walk.", pt: "A Joana deixou a bolsa na recepção e saiu para caminhar." },
      { en: "When she came back, the new key was waiting for her.", pt: "Quando voltou, a nova chave estava esperando por ela." },
    ],
    questions: [
      {
        q: "O que fazia barulho perto do quarto?",
        options: [
          { text: "O elevador", ok: true },
          { text: "O ar-condicionado", ok: false },
          { text: "A rua", ok: false },
        ],
        why: "“Her room was right next to the lift.”",
      },
      {
        q: "Onde ficava o novo quarto?",
        options: [
          { text: "No último andar", ok: true },
          { text: "No térreo", ok: false },
          { text: "No mesmo andar", ok: false },
        ],
        why: "“The clerk offered a room on the top floor.”",
      },
      {
        q: "O que ela fez enquanto esperava?",
        options: [
          { text: "Saiu para caminhar", ok: true },
          { text: "Esperou no quarto antigo", ok: false },
          { text: "Foi direto ao aeroporto", ok: false },
        ],
        why: "“Joana left her bag at the desk and went out for a walk.”",
      },
    ],
  },
  {
    id: "trabalho-fusos",
    title: "Two time zones",
    subtitle: "Nando resolve uma confusão de horários",
    emoji: "🕒",
    unlockAt: 320,
    sentences: [
      { en: "Nando from Goiânia arranged a call with a colleague in Vancouver.", pt: "O Nando, de Goiânia, marcou uma chamada com uma colega em Vancouver." },
      { en: "His calendar showed the call at four in the afternoon.", pt: "O calendário dele mostrava a chamada às quatro da tarde." },
      { en: "His colleague wrote that the same time was too early for her.", pt: "A colega escreveu que aquele horário era cedo demais para ela." },
      { en: "Nando noticed that he had not included a time zone in his message.", pt: "O Nando percebeu que não tinha incluído o fuso horário na mensagem." },
      { en: "He sent two options and wrote both local times beside each one.", pt: "Ele enviou duas opções e escreveu os dois horários locais ao lado de cada uma." },
      { en: "She picked the later slot because it fit her workday.", pt: "Ela escolheu o horário mais tarde porque encaixava no expediente dela." },
      { en: "They added the choice to a calendar invitation.", pt: "Eles colocaram a escolha num convite de calendário." },
      { en: "This time, both joined the call at the same moment.", pt: "Dessa vez, os dois entraram na chamada no mesmo momento." },
    ],
    questions: [
      {
        q: "Que informação faltava na mensagem inicial?",
        options: [
          { text: "O fuso horário", ok: true },
          { text: "O nome dela", ok: false },
          { text: "O assunto da chamada", ok: false },
        ],
        why: "“Nando noticed that he had not included a time zone in his message.”",
      },
      {
        q: "Qual opção ela escolheu?",
        options: [
          { text: "A mais tarde", ok: true },
          { text: "A mais cedo", ok: false },
          { text: "Nenhuma das duas", ok: false },
        ],
        why: "“She picked the later slot because it fit her workday.”",
      },
      {
        q: "Onde registraram o horário escolhido?",
        options: [
          { text: "Num convite de calendário", ok: true },
          { text: "Num relatório", ok: false },
          { text: "No chat durante a chamada", ok: false },
        ],
        why: "“They added the choice to a calendar invitation.”",
      },
    ],
  },
];
