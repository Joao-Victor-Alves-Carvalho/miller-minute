import { earthYearsIfOnMiller, formatEarth, formatMiller, formatStudy, millerSeconds } from './miller';
import { subject } from './subject';

/**
 * Personalização ("sabor") de cada módulo: o cartão do tempo de estudo, a frase do pouso, a frase
 * do Progresso, duas medalhas de tempo e uma curiosidade do dia. A estrutura é a mesma em todos;
 * só muda o tema. Idiomas usam o tema de Miller (Interstellar); música, livros e trabalho, o seu.
 *
 * Uma linha é uma lista de trechos: os de posição ímpar aparecem em negrito.
 */
export type FlavorId = 'miller' | 'musica' | 'livros' | 'trabalho' | 'casos';
export type Line = { emoji: string; parts: string[] };

export interface Flavor {
  /** Título do cartão do tempo na tela inicial. */
  title: string;
  /** Linhas do cartão, sobre o tempo de hoje. */
  today: (ms: number) => Line[];
  /** Rodapé do cartão, sobre o tempo total. */
  total: (ms: number) => string;
  /** Frase do pouso, sobre o tempo da viagem. */
  landing: (ms: number) => Line;
  /** Frase da tela de Progresso, sobre o tempo total. */
  progress: (ms: number) => Line;
  /** Curiosidades (uma por dia). Vazio = sem curiosidade (tema de Miller). */
  facts: readonly string[];
  /** Medalhas de 1 hora e de 10 horas de estudo. */
  medals: { hour: { title: string; desc: string }; tenhours: { emoji: string; title: string; desc: string } };
}

/** Número curto em português: "0,4", "12", "1.250". */
export function num(value: number, digits = 1): string {
  return value.toLocaleString('pt-BR', { maximumFractionDigits: value < 10 ? digits : 0 });
}

const minutes = (ms: number) => ms / 60_000;

/** "0,4 pomodoro", "1 pomodoro", "2 pomodoros" (em português, menos de 2 fica no singular). */
export function count(value: number, singular: string, pluralWord: string): string {
  const shown = num(value);
  return `${shown} ${Number(shown.replace(/\./g, '').replace(',', '.')) < 2 ? singular : pluralWord}`;
}

const MILLER: Flavor = {
  title: 'Tempo de Miller',
  today: (ms) => [
    { emoji: '🪐', parts: ['Durante seus ', formatStudy(ms), ' de estudo hoje, passaram só ', formatMiller(millerSeconds(ms)), ' no planeta de Miller.'] },
    { emoji: '⏳', parts: ['Se tivesse estudado esse tempo lá em Miller, teriam passado ', formatEarth(earthYearsIfOnMiller(ms)), ' aqui na Terra.'] },
  ],
  total: (ms) => `No total: ${formatStudy(ms)} de estudo · ${formatMiller(millerSeconds(ms))} em Miller · ${formatEarth(earthYearsIfOnMiller(ms))} na Terra`,
  landing: (ms) => ({
    emoji: '🪐',
    parts: ['Durante seus ', formatStudy(ms), ' de viagem, passaram só ', formatMiller(millerSeconds(ms)), ' no planeta de Miller. Lá, esse tempo valeria ', formatEarth(earthYearsIfOnMiller(ms)), ' aqui na Terra.'],
  }),
  progress: (ms) => ({
    emoji: '🪐',
    parts: [`Em ${formatStudy(ms)} de estudo, passaram ${formatMiller(millerSeconds(ms))} em Miller. Se fosse lá, seriam ${formatEarth(earthYearsIfOnMiller(ms))} na Terra.`],
  }),
  facts: [],
  medals: {
    hour: { title: 'Uma hora em Miller', desc: '60 min de estudo (seriam 7 anos na Terra)' },
    tenhours: { emoji: '🕳️', title: 'Gargantua', desc: '10 horas de estudo (70 anos na Terra, se fosse em Miller)' },
  },
};

/** "Bohemian Rhapsody" tem 5 min 55 s; uma música média de rádio, uns 3 min 30 s. */
const RHAPSODY_MIN = 5 + 55 / 60;
const SONG_MIN = 3.5;

const MUSICA: Flavor = {
  title: 'Tempo de ensaio',
  today: (ms) => [
    { emoji: '🎸', parts: ['Com seus ', formatStudy(ms), ' de estudo hoje, dava para ouvir ', count(minutes(ms) / RHAPSODY_MIN, 'vez', 'vezes'), ' "Bohemian Rhapsody" (5 min 55 s).'] },
    { emoji: '🥁', parts: ['A 60 BPM, cada semínima dura 1 segundo: nesse tempo cabem ', count(Math.floor(ms / 1000), 'semínima', 'semínimas'), '.'] },
  ],
  total: (ms) => `No total: ${formatStudy(ms)} de estudo · ${count(minutes(ms) / SONG_MIN, 'música', 'músicas')} de 3 min e meio`,
  landing: (ms) => ({ emoji: '🎵', parts: ['Nessa viagem de ', formatStudy(ms), ', dava para ouvir ', count(minutes(ms) / SONG_MIN, 'música', 'músicas'), ' de 3 min e meio.'] }),
  progress: (ms) => ({ emoji: '🎼', parts: [`Em ${formatStudy(ms)} de estudo, daria para ouvir ${count(minutes(ms) / SONG_MIN, 'música', 'músicas')} de 3 min e meio.`] }),
  facts: [
    'O Lá usado para afinar orquestras costuma vibrar a 440 Hz.',
    'Os nomes Dó, Ré, Mi… vêm das sílabas de um hino em latim usado por Guido d’Arezzo no século XI (o Dó era "Ut").',
    'O piano tem 88 teclas: 52 brancas e 36 pretas.',
    'Beethoven compôs a Nona Sinfonia quando já estava praticamente surdo.',
    'Uma oitava acima é a mesma nota com o dobro da frequência.',
    'O nome "piano" vem de "pianoforte": o instrumento podia tocar suave (piano) e forte.',
    'Entre o acorde maior e o menor muda só uma nota: a terça, meio tom abaixo no menor.',
    'O compasso 3/4 é o da valsa: forte, fraco, fraco.',
    'Mozart compunha desde criança: as primeiras peças dele são de quando tinha uns 5 anos.',
    'A escala cromática tem 12 semitons em cada oitava.',
  ],
  medals: {
    hour: { title: 'Uma hora de ensaio', desc: '60 min de estudo (umas 17 músicas de 3 min e meio)' },
    tenhours: { emoji: '🎻', title: 'Maestro', desc: '10 horas de estudo' },
  },
};

/** Ritmo de leitura atenta: 1 página a cada 2 minutos. */
const PAGE_MIN = 2;

const LIVROS: Flavor = {
  title: 'Tempo de leitura',
  today: (ms) => [
    { emoji: '📖', parts: ['Com seus ', formatStudy(ms), ' de estudo hoje, dava para ler cerca de ', count(minutes(ms) / PAGE_MIN, 'página', 'páginas'), ' (1 página a cada 2 minutos).'] },
    {
      emoji: '📚',
      parts: ms >= 60_000 ? ['Nesse ritmo diário, um livro de 300 páginas levaria ', count((300 * PAGE_MIN) / minutes(ms), 'dia', 'dias'), '. Revisando, você lembra do que leu.'] : ['Estude alguns minutos e veja quantas páginas isso vale.'],
    },
  ],
  total: (ms) => `No total: ${formatStudy(ms)} de estudo · o mesmo que ler ${count(minutes(ms) / PAGE_MIN, 'página', 'páginas')}`,
  landing: (ms) => ({ emoji: '📖', parts: ['Nessa viagem de ', formatStudy(ms), ', dava para ler ', count(minutes(ms) / PAGE_MIN, 'página', 'páginas'), '. E agora elas ficam na memória.'] }),
  progress: (ms) => ({ emoji: '📚', parts: [`Em ${formatStudy(ms)} de estudo, daria para ler ${count(minutes(ms) / PAGE_MIN, 'página', 'páginas')}.`] }),
  facts: [
    'A Biblioteca de Alexandria, que inspira o nome deste app, foi fundada no século III a.C. e juntava rolos de papiro de muitos povos.',
    'Pela curva do esquecimento (Ebbinghaus, 1885), boa parte do que lemos some em poucos dias sem revisão.',
    'Tentar lembrar (prática de recuperação) fixa mais do que reler o mesmo texto.',
    'Explicar uma ideia com as próprias palavras ajuda a guardá-la: é o efeito de geração.',
    'Ler em voz alta ajuda a lembrar: é o chamado efeito de produção.',
    'A prensa de Gutenberg, por volta de 1450, barateou os livros e espalhou a leitura pela Europa.',
    'Espaçar as revisões rende mais do que estudar tudo de uma vez na véspera.',
    'Robert Greene ilustra cada lei de As 48 Leis do Poder com histórias de personagens históricos.',
  ],
  medals: {
    hour: { title: 'Uma hora de leitura', desc: '60 min de estudo (umas 30 páginas)' },
    tenhours: { emoji: '📚', title: 'Leitor voraz', desc: '10 horas de estudo' },
  },
};

const POMODORO_MIN = 25;

const TRABALHO: Flavor = {
  title: 'Tempo de foco',
  today: (ms) => [
    { emoji: '🍅', parts: ['Seus ', formatStudy(ms), ' de estudo hoje equivalem a ', count(minutes(ms) / POMODORO_MIN, 'pomodoro', 'pomodoros'), ' de 25 minutos.'] },
    { emoji: '🗂️', parts: ['Cada cartão revisado agora é uma consulta ao manual a menos depois.'] },
  ],
  total: (ms) => `No total: ${formatStudy(ms)} de estudo · ${count(minutes(ms) / POMODORO_MIN, 'pomodoro', 'pomodoros')} de foco`,
  landing: (ms) => ({ emoji: '🍅', parts: ['Nessa viagem de ', formatStudy(ms), ', você fez ', count(minutes(ms) / POMODORO_MIN, 'pomodoro', 'pomodoros'), ' de foco.'] }),
  progress: (ms) => ({ emoji: '🍅', parts: [`Em ${formatStudy(ms)} de estudo, ${minutes(ms) / POMODORO_MIN < 2 ? 'foi' : 'foram'} ${count(minutes(ms) / POMODORO_MIN, 'pomodoro', 'pomodoros')} de foco.`] }),
  facts: [
    'A técnica Pomodoro (Francesco Cirillo, anos 1980) alterna 25 minutos de foco e 5 de pausa.',
    'Cartões curtos funcionam melhor: uma ideia por cartão.',
    'Transformar um procedimento em pergunta e resposta ajuda a lembrar na hora de usar.',
    'Misturar assuntos na revisão (prática intercalada) treina a escolher o procedimento certo.',
    'Dormir bem depois de estudar ajuda o cérebro a consolidar o que foi aprendido.',
    'Explicar um processo a um colega é um ótimo teste: onde você travar é o ponto a revisar.',
  ],
  medals: {
    hour: { title: 'Uma hora de foco', desc: '60 min de estudo (mais de 2 pomodoros)' },
    tenhours: { emoji: '🏆', title: 'Especialista', desc: '10 horas de estudo' },
  },
};

const CASOS: Flavor = {
  title: 'Tempo de prática',
  today: (ms) => [{ emoji: '🧭', parts: ['Você dedicou ', formatStudy(ms), ' à prática hoje.'] }],
  total: (ms) => `No total: ${formatStudy(ms)} de prática`,
  landing: (ms) => ({ emoji: '🧭', parts: ['Nesta viagem, você praticou por ', formatStudy(ms), '.'] }),
  progress: (ms) => ({ emoji: '🧭', parts: ['Tempo de prática: ', formatStudy(ms)] }),
  facts: [],
  medals: {
    hour: { title: 'Uma hora de prática', desc: '60 minutos de estudo' },
    tenhours: { emoji: '🧭', title: 'Explorador', desc: '10 horas de estudo' },
  },
};

const FLAVORS: Record<FlavorId, Flavor> = { miller: MILLER, musica: MUSICA, livros: LIVROS, trabalho: TRABALHO, casos: CASOS };

export function flavorOf(id: FlavorId): Flavor {
  return FLAVORS[id];
}

/** Tema do módulo aberto agora. */
export function flavor(): Flavor {
  return FLAVORS[subject().flavor];
}

/** Curiosidade do dia (a mesma o dia todo, troca no dia seguinte). */
export function factOfDay(f: Flavor, now: number): string | null {
  if (f.facts.length === 0) return null;
  const day = Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 86_400_000);
  return f.facts[day % f.facts.length] ?? null;
}
