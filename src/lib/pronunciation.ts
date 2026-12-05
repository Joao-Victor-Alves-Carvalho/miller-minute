import { PAIRS, type MinimalPair } from '../data/pairs';
import { shuffle, type Rng } from './session';
import { grade, isDue, newCard, type CardState } from './srs';

/**
 * Treino de pronúncia com pares parecidos (ship × sheep): o app fala uma das duas palavras e o
 * João escolhe qual ouviu. Cada par é um cartão na revisão espaçada (FSRS).
 */
export interface PairQuestion {
  pair: MinimalPair;
  /** Qual das duas palavras foi dita. */
  said: 'a' | 'b';
}

export const ROUND_SIZE = 10;

/** Rodada: pares vencidos primeiro, depois os nunca vistos, depois os mais errados. */
export function pickRound(cards: Readonly<Record<string, CardState>>, now: number, rng: Rng, size = ROUND_SIZE, pairs: readonly MinimalPair[] = PAIRS): PairQuestion[] {
  const due = shuffle(pairs.filter((p) => cards[p.id] && isDue(cards[p.id] as CardState, now)), rng);
  const fresh = pairs.filter((p) => !cards[p.id]);
  const rest = shuffle(pairs.filter((p) => cards[p.id] && !isDue(cards[p.id] as CardState, now)), rng).sort(
    (x, y) => (cards[y.id]?.wrong ?? 0) - (cards[x.id]?.wrong ?? 0),
  );
  const chosen: MinimalPair[] = [];
  for (const p of [...due, ...fresh, ...rest]) {
    if (chosen.length >= size) break;
    if (!chosen.some((c) => c.id === p.id)) chosen.push(p);
  }
  return shuffle(chosen, rng).map((pair) => ({ pair, said: rng() < 0.5 ? 'a' : 'b' }));
}

/** Resultado de uma resposta: atualiza o cartão do par. */
export function answerPair(cards: Readonly<Record<string, CardState>>, pairId: string, correct: boolean, now: number): Record<string, CardState> {
  const card = cards[pairId] ?? newCard(now);
  return { ...cards, [pairId]: grade(card, correct, now) };
}

/** Palavras que precisam de voz gravada (todas as dos pares). */
export function pairWords(pairs: readonly MinimalPair[] = PAIRS): string[] {
  return [...new Set(pairs.flatMap((p) => [p.a, p.b]))];
}
