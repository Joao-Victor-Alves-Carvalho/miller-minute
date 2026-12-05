import { describe, expect, it } from 'vitest';
import { writingThemes } from '../data/writingThemes';
import { rowsToItems } from '../data/types';
import { nextWritingDay, saveWriting, usedWritingWords, writingForDay } from './dailyWriting';
import { normalizeProgress } from './progress';
import { collectSave, hasProgress } from './saves';
import { DAY, dayKey, newCard } from './srs';

const now = new Date(2026, 11, 5, 14).getTime();
const items = rowsToItems('words', [
  ['la rue', 'a rua', 'substantivo'], ['la maison', 'a casa', 'substantivo'],
  ['la gare', 'a estação', 'substantivo'], ['parler', 'falar', 'verbo'],
  ['café', 'café', 'substantivo'], ['je ne sais pas', 'eu não sei', 'frase'],
]);
const ids = Object.fromEntries(items.map((item) => [item.en, item.id]));

describe('desafio diário de escrita', () => {
  it('escolhe um tema novo no dia seguinte e prefere revisões próximas e itens recentes', () => {
    const progress = normalizeProgress({ cards: {
      [ids['café']!]: { ...newCard(now), due: now + DAY },
      [ids['parler']!]: { ...newCard(now), due: now + 30 * DAY },
    } });
    const day = writingForDay(progress, items, now);
    expect(writingThemes.length).toBeGreaterThanOrEqual(30);
    expect(day.words).toHaveLength(4);
    expect(day.words.slice(0, 2).map(({ en }) => en)).toEqual(['café', 'parler']);
    expect(writingForDay(progress, items, now + 3600_000)).toEqual(day);
    expect(writingForDay(progress, items, nextWritingDay(now)).topic).not.toBe(day.topic);
  });

  it('guarda texto, anota esforço no caderno e recupera o desafio em uma cópia', () => {
    const progress = normalizeProgress({});
    const initial = writingForDay(progress, items, now);
    const key = dayKey(now);
    const saved = saveWriting(progress, key, initial, { text: 'Je marche dans la rue.', notebook: true });
    const restored = normalizeProgress(JSON.parse(JSON.stringify(saved)));
    expect(writingForDay(restored, [], now)).toEqual({ ...initial, text: 'Je marche dans la rue.', notebook: true });
    expect(hasProgress(collectSave({ getItem: () => JSON.stringify(restored) }, now))).toBe(true);
    expect(restored.cards).toEqual({});
  });

  it('reconhece palavras inteiras e frases contínuas sem confundir partes de palavras', () => {
    const words = items.map(({ en, pt }) => ({ en, pt }));
    expect(usedWritingWords('Je ne sais pas. Dans la rue, on parle: un CAFÉ!', words).map(({ en }) => en))
      .toEqual(['la rue', 'café', 'je ne sais pas']);
    expect(usedWritingWords('Une gare, la ruelle et un cafeteria.', words)).toEqual([]);
  });
});
