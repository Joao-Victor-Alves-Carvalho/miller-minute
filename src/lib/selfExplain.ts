import type { ExplainConcept } from '../data/selfExplain';
import type { Item } from '../data/types';
import type { CardState } from './srs';

/**
 * "Explique com suas palavras": recuperação + produção com correção. O João vê só o nome de um
 * conceito que já revisou, escreve a explicação sem consultar e depois compara com a referência,
 * marcando os pontos essenciais que citou. Cada ponto que faltou pode virar cartão.
 */

export interface Explanation {
  text: string;
  /** Quando escreveu (ms). */
  at: number;
  /** Índices dos pontos que marcou como citados. */
  cited: number[];
}

/** Explicações guardadas por conceito (id do cartão), da mais antiga para a mais nova. */
export type Explanations = Record<string, Explanation[]>;

/** Quantas explicações guardar por conceito (as mais novas). */
export const EXPLAIN_KEEP = 10;

export function normalizeExplanations(value: unknown): Explanations | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const out: Explanations = {};
  for (const [id, list] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const clean = list
      .filter((e): e is Explanation => !!e && typeof e.text === 'string' && typeof e.at === 'number')
      .map((e) => ({ ...e, text: e.text, at: e.at, cited: Array.isArray(e.cited) ? e.cited.filter((n) => typeof n === 'number') : [] }));
    if (clean.length) out[id] = clean.slice(-EXPLAIN_KEEP);
  }
  return out;
}

/** Já passou por pelo menos uma revisão (respondeu certo ou errado alguma vez). */
export function reviewed(card: CardState | undefined): boolean {
  return !!card && card.correct + card.wrong > 0;
}

export interface ExplainEntry {
  concept: ExplainConcept;
  item: Item;
  /** Já revisado: pode ser explicado. */
  open: boolean;
  last?: Explanation;
}

/**
 * Conceitos deste módulo (os que têm cartão nos pacotes dele). Os já revisados primeiro, e entre
 * eles os nunca explicados ou explicados há mais tempo.
 */
export function explainEntries(
  concepts: readonly ExplainConcept[], items: readonly Item[], cards: Readonly<Record<string, CardState>>, saved: Explanations | undefined,
): ExplainEntry[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const out: ExplainEntry[] = [];
  for (const concept of concepts) {
    const item = byId.get(concept.itemId);
    if (!item) continue;
    const last = saved?.[concept.itemId]?.at(-1);
    out.push({ concept, item, open: reviewed(cards[item.id]), ...(last && { last }) });
  }
  return out.sort((a, b) => Number(b.open) - Number(a.open) || (a.last?.at ?? 0) - (b.last?.at ?? 0));
}

export function saveExplanation<P extends { explanations?: Explanations }>(p: P, itemId: string, text: string, cited: readonly number[], now: number): P {
  const clean = text.trim();
  if (!clean) return p;
  const list = [...(p.explanations?.[itemId] ?? []), { text: clean, at: now, cited: [...new Set(cited)].sort((a, b) => a - b) }];
  return { ...p, explanations: { ...p.explanations, [itemId]: list.slice(-EXPLAIN_KEEP) } };
}

/** Pontos que não foram marcados como citados. */
export function missingPoints(concept: ExplainConcept, cited: readonly number[]): number[] {
  return concept.points.map((_, i) => i).filter((i) => !cited.includes(i));
}

/** Cartão de um ponto que faltou: frente "Conceito · ponto", verso o ponto explicado. */
export function pointCard(concept: ExplainConcept, item: Item, index: number): { en: string; pt: string; origin: string; deviceVoice: true } | null {
  const point = concept.points[index];
  if (!point) return null;
  return { en: `${item.en} · ${point.cue}`, pt: point.text, origin: 'Explique com suas palavras', deviceVoice: true };
}

/** O ponto já virou cartão? (o texto da frente já está em "Meus cartões"). */
export function pointCarded(concept: ExplainConcept, item: Item, index: number, custom: readonly Pick<Item, 'en'>[]): boolean {
  const card = pointCard(concept, item, index);
  if (!card) return false;
  const key = card.en.trim().toLowerCase();
  return custom.some((c) => c.en.trim().toLowerCase() === key);
}
