import { writingThemes } from '../data/writingThemes';
import type { Item } from '../data/types';
import { phraseKey, type PhrasePair } from './phraseText';
import type { Progress } from './progress';
import { DAY, dayKey, type CardState } from './srs';

export interface WritingDay {
  topic: string;
  words: PhrasePair[];
  text?: string;
  notebook?: boolean;
}

export function normalizeWriting(value: unknown): Record<string, WritingDay> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const entries = Object.entries(value as Record<string, Partial<WritingDay> | null>);
  return Object.fromEntries(entries.flatMap(([key, entry]): [string, WritingDay][] => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || typeof entry?.topic !== 'string' || !Array.isArray(entry.words)) return [];
    return [[key, {
      ...entry,
      topic: entry.topic,
      words: entry.words.filter((word) => typeof word?.en === 'string' && typeof word?.pt === 'string'),
      text: typeof entry.text === 'string' ? entry.text : undefined,
      notebook: entry.notebook === true || undefined,
    }]];
  }));
}

export function nextWritingDay(now: number): number {
  const date = new Date(now);
  return date.setHours(24, 0, 0, 0);
}

function currentWords(items: readonly Item[], cards: Readonly<Record<string, CardState>>, now: number): PhrasePair[] {
  const ranked = items.map((item) => {
    const card = cards[item.id];
    if (!card) return { item, priority: 3, distance: 0 };
    if (card.due <= now + 3 * DAY) return { item, priority: 0, distance: Math.abs(card.due - now) };
    if (card.lastSeen >= now - 14 * DAY) return { item, priority: 1, distance: now - card.lastSeen };
    return { item, priority: 2, distance: now - card.lastSeen };
  }).sort((a, b) => a.priority - b.priority || a.distance - b.distance);
  const choices = new Map<string, PhrasePair>();
  for (const { item } of ranked) {
    const key = phraseKey(item.en);
    if (key && !choices.has(key)) choices.set(key, { en: item.en, pt: item.pt });
    if (choices.size >= 4) break;
  }
  return [...choices.values()];
}

export function writingForDay(progress: Progress, items: readonly Item[], now: number): WritingDay {
  const saved = progress.writing?.[dayKey(now)];
  if (saved) return saved;
  const date = new Date(now);
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
  const themeIndex = ((day % writingThemes.length) + writingThemes.length) % writingThemes.length;
  return { topic: writingThemes[themeIndex]!, words: currentWords(items, progress.cards, now) };
}

export function saveWriting(
  progress: Progress, day: string, initial: WritingDay, changes: Partial<Pick<WritingDay, 'text' | 'notebook'>> = {},
): Progress {
  const previous = progress.writing?.[day];
  const updated = { ...(previous ?? initial), ...changes };
  if (previous && previous.text === updated.text && previous.notebook === updated.notebook) return progress;
  return { ...progress, writing: { ...progress.writing, [day]: updated } };
}

export function usedWritingWords(text: string, words: readonly PhrasePair[]): PhrasePair[] {
  const normalized = ` ${phraseKey(text)} `;
  return words.filter(({ en }) => {
    const phrase = phraseKey(en);
    return phrase && normalized.includes(` ${phrase} `);
  });
}
