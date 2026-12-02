import type { Item } from '../data/types';
import { recordAnswer, type Progress } from './progress';
import { grade } from './srs';

export function radioAnswer(item: Item): { text: string; devicePortuguese: boolean }[] {
  const parts = [{ text: item.en, devicePortuguese: false }];
  if (item.ex) parts.push({ text: item.ex, devicePortuguese: false });
  if (item.ex && item.exPt && item.exPt !== item.ex) parts.push({ text: item.exPt, devicePortuguese: true });
  return parts;
}

export function recordRadioMiss(progress: Progress, itemId: string, now: number): Progress {
  const card = progress.cards[itemId];
  if (!card) return progress;
  return {
    ...recordAnswer(progress, now, false),
    cards: { ...progress.cards, [itemId]: grade(card, 'again', now) },
  };
}

export function waitForRecall(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);

  return new Promise((resolve) => {
    function finish(done: boolean) {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      resolve(done);
    }
    const abort = () => finish(false);
    const timer = setTimeout(() => finish(true), ms);
    signal.addEventListener('abort', abort, { once: true });
  });
}
