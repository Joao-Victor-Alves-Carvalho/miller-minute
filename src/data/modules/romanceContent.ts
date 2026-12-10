import type { ChatStep, Situation } from '../../lib/chat';
import type { Story } from '../stories';

type Language = 'fr' | 'it';
type Line = readonly [pt: string, fr: string, it: string];
type Choice = { goal: string; right: Line; wrong: Line; why: string };

function situation(lang: Language, id: string, title: string, subtitle: string, emoji: string,
  partner: string, role: string, opening: Line, choices: readonly [Choice, Line][]): Situation {
  const col = lang === 'fr' ? 1 : 2;
  const them = (line: Line): ChatStep => ({ kind: 'them', text: line[col], pt: line[0] });
  return {
    id: `${lang}-${id}`, title, subtitle, emoji, partner: { name: partner, role }, unlockAt: 0,
    steps: [them(opening), ...choices.flatMap(([{ goal, right, wrong, why }, reply]): ChatStep[] => [
      { kind: 'choose', goal, options: [
        { text: right[col], pt: right[0], ok: true },
        { text: wrong[col], pt: wrong[0], ok: false, why },
      ] },
      them(reply),
    ])],
  };
}

export function travelSituations(lang: Language): Situation[] {
  return [
    situation(lang, 'bistro', 'Almoço no bistrô', 'Peça o prato do dia e a conta', '🍽️',
      lang === 'fr' ? 'Nina' : 'Giulia', 'Garçonete',
      ['Boa tarde. Já escolheu?', 'Bonjour. Vous avez choisi ?', 'Buongiorno. Ha già scelto?'], [
        [{ goal: 'Pergunte qual é o prato do dia.',
          right: ['Qual é o prato do dia?', 'Quel est le plat du jour ?', 'Qual è il piatto del giorno?'],
          wrong: ['Onde fica a saída?', 'Où est la sortie ?', 'Dov’è l’uscita?'],
          why: 'Essa pergunta procura a saída. Você quer saber o que a cozinha preparou hoje.' },
        ['Hoje temos frango com arroz.', 'Aujourd’hui, on a du poulet avec du riz.', 'Oggi abbiamo pollo con riso.']],
        [{ goal: 'Peça o frango e uma água.',
          right: ['Vou querer o frango e uma água, por favor.', 'Je prends le poulet et une eau, s’il vous plaît.', 'Prendo il pollo e un’acqua, per favore.'],
          wrong: ['Vou querer só uma água.', 'Je prends juste une eau.', 'Prendo solo un’acqua.'],
          why: 'Essa resposta pede somente a bebida. Inclua o frango no pedido.' },
        ['Claro, já trago.', 'Bien sûr, je vous apporte ça.', 'Certo, le porto tutto subito.']],
        [{ goal: 'Peça a conta.',
          right: ['Pode me trazer a conta?', 'Vous pouvez m’apporter l’addition ?', 'Mi può portare il conto?'],
          wrong: ['Pode me trazer o cardápio?', 'Vous pouvez m’apporter la carte ?', 'Mi può portare il menù?'],
          why: 'O cardápio serve para pedir. No fim da refeição, você quer pagar a conta.' },
        ['Claro. Pode pagar direto na mesa.', 'Bien sûr. Vous pouvez payer à table.', 'Certo. Può pagare direttamente al tavolo.']],
      ]),
    situation(lang, 'quarto', 'A chave do quarto', 'Confirme a reserva e o horário do café', '🏨',
      lang === 'fr' ? 'Camille' : 'Elena', 'Recepcionista',
      ['Boa noite. Tem uma reserva?', 'Bonsoir. Vous avez une réservation ?', 'Buonasera. Ha una prenotazione?'], [
        [{ goal: 'Diga que tem uma reserva no seu nome.',
          right: ['Sim, tenho uma reserva no meu nome.', 'Oui, j’ai une réservation à mon nom.', 'Sì, ho una prenotazione a mio nome.'],
          wrong: ['Não, preciso encontrar um hotel.', 'Non, je dois trouver un hôtel.', 'No, devo trovare un albergo.'],
          why: 'Essa resposta afirma que você ainda precisa achar um hotel. Nesta situação, a reserva já existe.' },
        ['Achei. Seu quarto fica no segundo andar.', 'J’ai trouvé. Votre chambre est au deuxième étage.', 'Trovata. La sua camera è al secondo piano.']],
        [{ goal: 'Pergunte a que horas começa o café da manhã.',
          right: ['A que horas começa o café da manhã?', 'À quelle heure commence le petit déjeuner ?', 'A che ora comincia la colazione?'],
          wrong: ['O café da manhã está incluído?', 'Le petit déjeuner est compris ?', 'La colazione è inclusa?'],
          why: 'Saber se está incluído esclarece o preço. A pergunta agora é sobre o horário.' },
        ['A partir das sete. Aqui está sua chave.', 'À partir de sept heures. Voici votre clé.', 'Dalle sette. Ecco la sua chiave.']],
      ]),
    situation(lang, 'praca', 'A praça e o museu', 'Pergunte o caminho e confirme o lado certo', '🗺️',
      lang === 'fr' ? 'Hugo' : 'Luca', 'Pessoa da cidade',
      ['Bom dia, posso ajudar?', 'Bonjour, je peux vous aider ?', 'Buongiorno, posso aiutarla?'], [
        [{ goal: 'Pergunte onde fica o museu.',
          right: ['Com licença, onde fica o museu?', 'Excusez-moi, où est le musée ?', 'Mi scusi, dov’è il museo?'],
          wrong: ['A que horas sai o trem?', 'À quelle heure part le train ?', 'A che ora parte il treno?'],
          why: 'Essa pergunta é sobre transporte. Você procura o endereço do museu.' },
        ['Siga em frente até a praça. Depois, vire à direita.', 'Allez tout droit jusqu’à la place. Ensuite, tournez à droite.', 'Vada dritto fino alla piazza. Poi giri a destra.']],
        [{ goal: 'Confirme se é à direita depois da praça.',
          right: ['Então é à direita depois da praça?', 'Donc, à droite après la place ?', 'Quindi a destra dopo la piazza?'],
          wrong: ['Então é à esquerda antes da praça?', 'Donc, à gauche avant la place ?', 'Quindi a sinistra prima della piazza?'],
          why: 'Você ouviu duas pistas: à direita e depois da praça. Essa opção troca as duas.' },
        ['Isso mesmo. A entrada fica em frente à fonte.', 'C’est ça. L’entrée est en face de la fontaine.', 'Esatto. L’ingresso è di fronte alla fontana.']],
      ]),
    situation(lang, 'farmacia', 'Uma pergunta na farmácia', 'Peça um termômetro e confirme o preço', '🏪',
      lang === 'fr' ? 'Sarah' : 'Sofia', 'Farmacêutica',
      ['Bom dia. O que você procura?', 'Bonjour. Qu’est-ce que vous cherchez ?', 'Buongiorno. Che cosa cerca?'], [
        [{ goal: 'Peça um termômetro.',
          right: ['Tem um termômetro, por favor?', 'Vous avez un thermomètre, s’il vous plaît ?', 'Ha un termometro, per favore?'],
          wrong: ['Tem uma garrafa de água?', 'Vous avez une bouteille d’eau ?', 'Ha una bottiglia d’acqua?'],
          why: 'A garrafa de água é outro produto. Você quer o aparelho de medir a temperatura.' },
        ['Temos, sim. Este é digital.', 'Oui. Celui-ci est numérique.', 'Sì. Questo è digitale.']],
        [{ goal: 'Pergunte quanto custa.',
          right: ['Quanto custa?', 'Combien ça coûte ?', 'Quanto costa?'],
          wrong: ['A que horas a farmácia abre?', 'À quelle heure ouvre la pharmacie ?', 'A che ora apre la farmacia?'],
          why: 'A pergunta sobre abertura pede um horário. Você precisa saber o preço.' },
        ['São nove euros. Pode pagar aqui.', 'Ça fait neuf euros. Vous pouvez payer ici.', 'Sono nove euro. Può pagare qui.']],
      ]),
  ];
}

type Question = readonly [q: string, right: string, wrong1: string, wrong2: string, line: number];
function story(lang: Language, id: string, title: Line, subtitle: string, emoji: string, unlockAt: number,
  lines: readonly Line[], questions: readonly Question[]): Story {
  const col = lang === 'fr' ? 1 : 2;
  return {
    id: `${lang}-${id}`, title: title[col], subtitle, emoji, unlockAt,
    sentences: lines.map((line) => ({ en: line[col], pt: line[0] })),
    questions: questions.map(([q, right, a, b, line]) => ({
      q, options: [{ text: right, ok: true }, { text: a, ok: false }, { text: b, ok: false }],
      why: `“${lines[line]![col]}” corresponde a “${lines[line]![0]}”.`,
    })),
  };
}

export function travelStories(lang: Language): Story[] {
  return [
    story(lang, 'guarda-chuva', ['O guarda-chuva amarelo', 'Le parapluie jaune', 'L’ombrello giallo'], 'Uma manhã de chuva', '☔', 0, [
      ['Lia sai de casa às oito.', 'Lia sort de chez elle à huit heures.', 'Lia esce di casa alle otto.'],
      ['Está chovendo.', 'Il pleut.', 'Piove.'],
      ['Ela pega um guarda-chuva amarelo.', 'Elle prend un parapluie jaune.', 'Prende un ombrello giallo.'],
      ['No café, ela deixa o guarda-chuva perto da porta.', 'Au café, elle laisse le parapluie près de la porte.', 'Al bar lascia l’ombrello vicino alla porta.'],
      ['Ela termina o café e vai até a saída.', 'Elle finit son café et va vers la sortie.', 'Finisce il caffè e va verso l’uscita.'],
      ['O atendente entrega o guarda-chuva a ela.', 'Le serveur lui tend le parapluie.', 'Il barista le porge l’ombrello.'],
    ], [
      ['A que horas Lia sai?', 'Às oito', 'Às nove', 'Ao meio-dia', 0],
      ['Qual é a cor do guarda-chuva?', 'Amarelo', 'Roxo', 'Branco', 2],
      ['Quem entrega o guarda-chuva?', 'O atendente', 'O motorista', 'Uma amiga', 5],
    ]),
    story(lang, 'plataforma', ['A outra plataforma', 'L’autre quai', 'L’altro binario'], 'Uma mudança antes da partida', '🚆', 20, [
      ['Ivo vai para a estação de manhã.', 'Ivo va à la gare le matin.', 'Ivo va alla stazione di mattina.'],
      ['O trem dele sai às dez.', 'Son train part à dix heures.', 'Il suo treno parte alle dieci.'],
      ['No painel, o trem aparece na plataforma três.', 'Sur le panneau, le train est annoncé au quai trois.', 'Sul tabellone il treno è indicato al binario tre.'],
      ['Depois de cinco minutos, ele ouve um aviso.', 'Après cinq minutes, il entend une annonce.', 'Dopo cinque minuti sente un annuncio.'],
      ['O trem agora sai da plataforma seis.', 'Le train part maintenant du quai six.', 'Ora il treno parte dal binario sei.'],
      ['Ele segue as placas e chega a tempo.', 'Il suit les panneaux et arrive à temps.', 'Segue i cartelli e arriva in tempo.'],
    ], [
      ['A que horas sai o trem?', 'Às dez', 'Às oito', 'Às cinco', 1],
      ['De qual plataforma ele sai agora?', 'Seis', 'Três', 'Dois', 4],
      ['O que Ivo segue?', 'As placas', 'Uma cobradora', 'Um mapa no celular', 5],
    ]),
    story(lang, 'jantar', ['Jantar em casa', 'Un dîner à la maison', 'Una cena a casa'], 'Um convite para a vizinha', '🥘', 45, [
      ['Marta convida a vizinha para jantar.', 'Marta invite sa voisine à dîner.', 'Marta invita la vicina a cena.'],
      ['Ela prepara arroz com legumes.', 'Elle prépare du riz avec des légumes.', 'Prepara il riso con le verdure.'],
      ['Às sete e meia, alguém toca a campainha.', 'À sept heures et demie, quelqu’un sonne à la porte.', 'Alle sette e mezza qualcuno suona alla porta.'],
      ['A vizinha traz um bolo de maçã.', 'La voisine apporte un gâteau aux pommes.', 'La vicina porta una torta di mele.'],
      ['Primeiro, elas comem o arroz.', 'D’abord, elles mangent le riz.', 'Prima mangiano il riso.'],
      ['Depois, elas dividem o bolo e conversam na cozinha.', 'Ensuite, elles partagent le gâteau et discutent dans la cuisine.', 'Poi dividono la torta e chiacchierano in cucina.'],
    ], [
      ['Quem é convidada?', 'A vizinha', 'A irmã', 'A chefe', 0],
      ['O que a vizinha leva?', 'Um bolo de maçã', 'Uma sopa', 'Uma salada', 3],
      ['Onde elas conversam?', 'Na cozinha', 'Na varanda', 'Na rua', 5],
    ]),
  ];
}
