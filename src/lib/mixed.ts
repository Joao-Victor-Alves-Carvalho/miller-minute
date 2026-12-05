import { isDue, type CardState } from './srs';

/**
 * Viagem mista (beta): revisões de vários módulos numa sequência só, em blocos curtos de cada
 * disciplina. Misturar assuntos (prática intercalada) ajuda a fixar e a escolher a resposta certa
 * sem depender do contexto. Cada bloco usa o motor e o progresso do próprio módulo.
 */
export const MIXED_BLOCK = 6;
export const MIXED_MAX_MODULES = 5;

export interface MixedEntry {
  id: string;
  due: number;
}

/** Quantas revisões vencidas um progresso tem. */
export function dueCount(cards: Readonly<Record<string, CardState>>, now: number): number {
  return Object.values(cards).filter((c) => isDue(c, now)).length;
}

/** Ordem dos módulos na viagem: os com mais revisões primeiro, até 5. */
export function mixedQueue(entries: readonly MixedEntry[], maxModules = MIXED_MAX_MODULES): string[] {
  return entries
    .filter((e) => e.due > 0)
    .sort((a, b) => b.due - a.due)
    .slice(0, maxModules)
    .map((e) => e.id);
}

/** Total de revisões que a viagem vai fazer (até um bloco por módulo). */
export function mixedReviews(entries: readonly MixedEntry[], queue: readonly string[], block = MIXED_BLOCK): number {
  return queue.reduce((n, id) => n + Math.min(block, entries.find((e) => e.id === id)?.due ?? 0), 0);
}
