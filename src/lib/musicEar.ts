import { shuffle, type Rng } from './session';

export const INTERVALS = ['Terça menor', 'Terça maior', 'Quinta justa', 'Oitava justa'] as const;
export const CHORDS = ['Acorde menor', 'Acorde maior'] as const;
export type EarStage = 'intervalos' | 'acordes';

const distances: Record<string, readonly number[]> = {
  'Terça menor': [0, 3],
  'Terça maior': [0, 4],
  'Quinta justa': [0, 7],
  'Oitava justa': [0, 12],
  'Acorde menor': [0, 3, 7],
  'Acorde maior': [0, 4, 7],
};

export interface EarQuestion {
  answer: string;
  notes: number[];
}

export function earOptions(stage: EarStage): readonly string[] {
  return stage === 'intervalos' ? INTERVALS : CHORDS;
}

export function musicEarRound(stage: EarStage, rng: Rng): EarQuestion[] {
  const options = shuffle(earOptions(stage), rng);
  const answers = Array.from({ length: 10 }, (_, i) => options[i % options.length]!);
  return shuffle(answers, rng).map((answer) => {
    const root = 55 + Math.floor(rng() * 12);
    return { answer, notes: distances[answer]!.map((distance) => root + distance) };
  });
}

export function musicEarTones(notes: readonly number[], stage: EarStage) {
  const chord = stage === 'acordes';
  return notes.map((note, i) => ({
    freq: 440 * 2 ** ((note - 69) / 12),
    at: chord ? 0 : i * 0.53,
    dur: chord ? 0.8 : 0.43,
    type: 'triangle' as const,
    gain: chord ? 0.11 : 0.19,
  }));
}

export function musicEarExplanation(question: EarQuestion, stage: EarStage): string {
  const [first, second] = question.notes;
  const size = second! - first!;
  const distance = size === 1 ? 'semitom' : 'semitons';
  return stage === 'intervalos'
    ? `A segunda nota está ${size} ${distance} acima da primeira.`
    : `O acorde tem quinta justa. A distância da fundamental até a terça é de ${size} ${distance}.`;
}
