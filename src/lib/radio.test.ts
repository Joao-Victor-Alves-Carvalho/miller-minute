import { describe, expect, it, vi } from 'vitest';
import { emptyProgress } from './progress';
import { newCard } from './srs';
import { mistakeItems } from './session';
import { radioAnswer, recordRadioMiss, waitForRecall } from './radio';
import type { Item } from '../data/types';

const item: Item = {
  id: 'p1:hello', en: 'hello', pt: 'olá', pos: 'frase',
  ex: 'Say hello!', exPt: 'Diga olá!',
};

describe('Rádio Miller', () => {
  it('separa a resposta e o exemplo da tradução falada no aparelho', () => {
    expect(radioAnswer(item)).toEqual([
      { text: 'hello', devicePortuguese: false },
      { text: 'Say hello!', devicePortuguese: false },
      { text: 'Diga olá!', devicePortuguese: true },
    ]);
  });

  it('leva o cartão esquecido ao caderno sem alterar outros cartões', () => {
    const now = Date.UTC(2026, 11, 2);
    const progress = emptyProgress();
    progress.cards = { [item.id]: newCard(now - 1000), other: newCard(now) };
    const result = recordRadioMiss(progress, item.id, now);
    expect(mistakeItems([item], result.cards, now)).toEqual([item]);
    expect(result.cards.other).toBe(progress.cards.other);
    expect(progress.cards[item.id]?.lastWrong).toBeUndefined();
  });

  it('cancela a espera imediatamente quando interrompida', async () => {
    vi.useFakeTimers();
    try {
      const run = new AbortController();
      const wait = waitForRecall(4200, run.signal);
      run.abort();
      await expect(wait).resolves.toBe(false);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
