/**
 * Pares de pronúncia: palavras do inglês que soam parecidas para quem fala português.
 * Cada grupo é um som que brasileiros costumam confundir, com a dica do que ouvir.
 * Não mudar a palavra de um par publicado: ela forma o id do par (e o nome do áudio gravado).
 */
export interface PairGroup {
  id: string;
  title: string;
  tip: string;
}

export interface MinimalPair {
  id: string;
  group: string;
  a: string;
  b: string;
  /** Significado de cada palavra (para ajudar depois da resposta). */
  aPt: string;
  bPt: string;
}

export const PAIR_GROUPS: PairGroup[] = [
  { id: 'i-curto-longo', title: 'i curto × i longo', tip: 'O i de "ship" é curto e relaxado, quase um "ê" rápido; o de "sheep" é longo e esticado, como em "si".' },
  { id: 'th-s', title: 'th × s / t / f', tip: 'No th, a ponta da língua encosta de leve nos dentes de cima e o ar passa. Sem a língua nos dentes, vira s, t ou f.' },
  { id: 'th-d', title: 'th × d', tip: 'O th de "they" vibra com a língua entre os dentes; o d bate a língua atrás dos dentes.' },
  { id: 'ae-e', title: 'a aberto × é', tip: 'O "a" de "bad" é bem aberto, entre "a" e "é", com a boca mais aberta; o "e" de "bed" é um "é" normal.' },
  { id: 'h-r', title: 'h × r', tip: 'Brasileiros costumam falar o r do começo da palavra como "h". O r do inglês não raspa: a língua se curva para trás sem encostar.' },
  { id: 'sh-ch', title: 'sh × ch', tip: 'O sh é um "x" contínuo; o ch começa com um "t" rápido: "tch".' },
  { id: 'n-ng', title: 'n × ng no fim', tip: 'O n final encosta a ponta da língua atrás dos dentes; o ng de "thing" fecha lá no fundo da boca, sem soltar um "g".' },
  { id: 'u-curto-longo', title: 'u curto × u longo', tip: 'O u de "full" é curto e solto; o de "fool" é longo e com os lábios mais arredondados.' },
  { id: 'vogais-o', title: 'u (cup) × ó (cop)', tip: 'O u de "cup" é um "a" curto e fechado; o o de "cop" é aberto, como em "ó".' },
];

const P = (group: string, a: string, aPt: string, b: string, bPt: string): MinimalPair => ({ id: `${a}-${b}`, group, a, b, aPt, bPt });

export const PAIRS: MinimalPair[] = [
  P('i-curto-longo', 'ship', 'navio', 'sheep', 'ovelha'),
  P('i-curto-longo', 'live', 'viver', 'leave', 'sair / deixar'),
  P('i-curto-longo', 'sit', 'sentar', 'seat', 'assento'),
  P('i-curto-longo', 'fill', 'encher', 'feel', 'sentir'),
  P('i-curto-longo', 'hit', 'bater', 'heat', 'calor'),
  P('i-curto-longo', 'bitter', 'amargo', 'beater', 'batedor'),
  P('th-s', 'think', 'pensar', 'sink', 'pia / afundar'),
  P('th-s', 'thank', 'agradecer', 'tank', 'tanque'),
  P('th-s', 'three', 'três', 'tree', 'árvore'),
  P('th-s', 'thin', 'fino', 'tin', 'lata'),
  P('th-s', 'mouth', 'boca', 'mouse', 'rato'),
  P('th-s', 'three', 'três', 'free', 'livre / grátis'),
  P('th-d', 'they', 'eles', 'day', 'dia'),
  P('th-d', 'then', 'então', 'den', 'toca / cantinho'),
  P('th-d', 'those', 'aqueles', 'doze', 'cochilar'),
  P('ae-e', 'bad', 'ruim', 'bed', 'cama'),
  P('ae-e', 'man', 'homem', 'men', 'homens'),
  P('ae-e', 'sad', 'triste', 'said', 'disse'),
  P('ae-e', 'had', 'teve', 'head', 'cabeça'),
  P('ae-e', 'pan', 'panela', 'pen', 'caneta'),
  P('h-r', 'hat', 'chapéu', 'rat', 'rato'),
  P('h-r', 'hide', 'esconder', 'ride', 'andar de (carro, bicicleta)'),
  P('h-r', 'head', 'cabeça', 'red', 'vermelho'),
  P('h-r', 'hate', 'odiar', 'rate', 'taxa / avaliar'),
  P('sh-ch', 'ship', 'navio', 'chip', 'chip / lasca'),
  P('sh-ch', 'shoes', 'sapatos', 'choose', 'escolher'),
  P('sh-ch', 'wash', 'lavar', 'watch', 'assistir / relógio'),
  P('sh-ch', 'share', 'compartilhar', 'chair', 'cadeira'),
  P('n-ng', 'thin', 'fino', 'thing', 'coisa'),
  P('n-ng', 'sin', 'pecado', 'sing', 'cantar'),
  P('n-ng', 'ran', 'correu', 'rang', 'tocou (campainha)'),
  P('u-curto-longo', 'full', 'cheio', 'fool', 'tolo'),
  P('u-curto-longo', 'pull', 'puxar', 'pool', 'piscina'),
  P('vogais-o', 'cup', 'xícara', 'cop', 'policial'),
  P('vogais-o', 'hut', 'cabana', 'hot', 'quente'),
  P('vogais-o', 'luck', 'sorte', 'lock', 'trancar'),
];
