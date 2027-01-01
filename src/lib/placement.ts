import type { Item, Pack } from '../data/types';
import { checkTyped } from './answer';
import type { Mode } from './modes';
import { DAY, grade, newCard, startOfDay, type CardState } from './srs';

/**
 * Nivelamento ("Já sei isso?"): testa itens ainda sem cartão para não gastar tempo com o que o
 * João já sabe. Prática de recuperação: a resposta é puxada da memória (digitada, quando o módulo
 * permite), sem dica. Acertou de primeira: o item vira cartão com a nota "fácil" do FSRS, na
 * caixa 3 (ainda não conta como dominado: precisa ser confirmado numa revisão). Errou ou não sabia:
 * nada muda, o item segue como novo (sem caderno de erros, sem punição).
 */

/** Itens por bloco do teste. */
export const PLACEMENT_BLOCK = 20;
/** Caixa de um item reconhecido no nivelamento (dominado começa na 4). */
export const PLACEMENT_BOX = 3;
/** No máximo quantos cartões vencendo por dia ao espalhar as primeiras revisões. */
export const PLACEMENT_DAY_CAP = 15;
/** Até quantos dias depois da data do FSRS a primeira revisão pode ser empurrada. */
export const PLACEMENT_SPREAD_DAYS = 14;

/** Dados do nivelamento no progresso do módulo (opcional). */
export interface PlacementState {
  /** Itens testados que ficaram para aprender: não voltam no teste (seguem como novos). */
  tried: string[];
}

export function normalizePlacement(value: unknown): PlacementState | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const tried = (value as { tried?: unknown }).tried;
  if (!Array.isArray(tried)) return undefined;
  return { ...value, tried: [...new Set(tried.filter((id): id is string => typeof id === 'string'))] };
}

/** O formato mais exigente que o módulo permite: digitar do português para o idioma. */
export function placementMode(modes: readonly Mode[] | null): 'pt-en-type' | 'pt-en-choice' | 'en-pt-choice' {
  const order = ['pt-en-type', 'pt-en-choice', 'en-pt-choice'] as const;
  return order.find((mode) => !modes || modes.includes(mode)) ?? 'en-pt-choice';
}

/** Itens do pacote ainda sem cartão e ainda não testados, na ordem do pacote. */
export function placementQueue(
  pack: Pick<Pack, 'items'>, cards: Readonly<Record<string, CardState>>, tried: readonly string[], size = PLACEMENT_BLOCK,
): Item[] {
  const skip = new Set(tried);
  return pack.items.filter((item) => !cards[item.id] && !skip.has(item.id)).slice(0, size);
}

export function placementCounts(
  pack: Pick<Pack, 'items'>, cards: Readonly<Record<string, CardState>>, tried: readonly string[],
): { untested: number; tried: number } {
  const skip = new Set(tried);
  let untested = 0;
  let triedCount = 0;
  for (const item of pack.items) {
    if (cards[item.id]) continue;
    if (skip.has(item.id)) triedCount++;
    else untested++;
  }
  return { untested, tried: triedCount };
}

/**
 * Resultado de uma resposta. `answer` null = "Não sei".
 * Digitada: só conta como sabida se vier exata (erro de digitação fica para aprender).
 * Alternativas: a escolhida precisa ser a certa.
 */
export function placementResult(mode: Mode, item: Item, answer: string | null): 'known' | 'typo' | 'unknown' {
  if (answer === null) return 'unknown';
  if (mode === 'pt-en-type') {
    const result = checkTyped(answer, item.en);
    return result === 'exact' ? 'known' : result === 'typo' ? 'typo' : 'unknown';
  }
  const expected = mode === 'en-pt-choice' ? item.pt : item.en;
  return answer === expected ? 'known' : 'unknown';
}

/**
 * Espalha a primeira revisão: a partir do dia marcado pelo FSRS, usa o primeiro dia (até
 * PLACEMENT_SPREAD_DAYS depois) com menos de `cap` cartões vencendo. Evita uma avalanche de
 * revisões no mesmo dia quando muitos itens são reconhecidos de uma vez.
 */
export function spreadDue(due: number, cards: Readonly<Record<string, CardState>>, cap = PLACEMENT_DAY_CAP): number {
  const first = startOfDay(due);
  const load = new Map<number, number>();
  for (const card of Object.values(cards)) {
    const day = startOfDay(card.due);
    load.set(day, (load.get(day) ?? 0) + 1);
  }
  for (let i = 0; i <= PLACEMENT_SPREAD_DAYS; i++) {
    const day = first + i * DAY;
    if ((load.get(day) ?? 0) < cap) return i === 0 ? due : day;
  }
  return due;
}

/** Cartão de um item reconhecido: nota "fácil" do FSRS, caixa 3 e primeira revisão espalhada. */
export function knownCard(cards: Readonly<Record<string, CardState>>, now: number): CardState {
  const graded = grade(newCard(now), 'easy', now);
  return { ...graded, box: PLACEMENT_BOX, due: spreadDue(graded.due, cards) };
}

interface WithPlacement {
  cards: Record<string, CardState>;
  placement?: PlacementState;
}

export function markKnown<P extends WithPlacement>(p: P, itemId: string, now: number): P {
  if (p.cards[itemId]) return p;
  const tried = p.placement?.tried.filter((id) => id !== itemId);
  return {
    ...p,
    cards: { ...p.cards, [itemId]: knownCard(p.cards, now) },
    ...(p.placement && { placement: { tried: tried ?? [] } }),
  };
}

export function markTried<P extends WithPlacement>(p: P, itemId: string): P {
  const tried = p.placement?.tried ?? [];
  if (tried.includes(itemId) || p.cards[itemId]) return p;
  return { ...p, placement: { tried: [...tried, itemId] } };
}

/** "Testar de novo": os itens do pacote que ficaram para aprender voltam ao teste. */
export function resetTried<P extends WithPlacement>(p: P, pack: Pick<Pack, 'items'>): P {
  if (!p.placement) return p;
  const ids = new Set(pack.items.map((item) => item.id));
  return { ...p, placement: { tried: p.placement.tried.filter((id) => !ids.has(id)) } };
}
