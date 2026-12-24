import { describe, expect, it } from 'vitest';
import { EXPLAIN_CONCEPTS } from '../data/selfExplain';
import { modules } from '../data/modules';
import { addCustomItems, normalizeProgress } from './progress';
import {
  EXPLAIN_KEEP, explainEntries, missingPoints, normalizeExplanations, pointCard, pointCarded, reviewed, saveExplanation,
} from './selfExplain';
import { newCard } from './srs';

const NOW = 1_800_000_000_000;
const allItems = modules.flatMap((m) => m.packs.flatMap((p) => p.items));

describe('explique com suas palavras', () => {
  it('começa com 12 conceitos, todos apontando para cartões publicados, com 2 a 4 pontos', () => {
    expect(EXPLAIN_CONCEPTS).toHaveLength(12);
    const ids = new Set(allItems.map((i) => i.id));
    for (const c of EXPLAIN_CONCEPTS) {
      expect(ids.has(c.itemId), c.itemId).toBe(true);
      expect(c.points.length).toBeGreaterThanOrEqual(2);
      expect(c.points.length).toBeLessThanOrEqual(4);
    }
  });

  it('os conceitos ficam só em módulos com o recurso explain', () => {
    for (const c of EXPLAIN_CONCEPTS) {
      const owner = modules.find((m) => m.packs.some((p) => p.items.some((i) => i.id === c.itemId)));
      expect(owner?.features.includes('explain'), c.itemId).toBe(true);
    }
  });

  it('só libera conceitos já revisados, e os nunca explicados vêm primeiro', () => {
    const [a, b, c] = EXPLAIN_CONCEPTS.filter((x) => x.itemId.startsWith('est1:'));
    const cards = {
      [a!.itemId]: { ...newCard(NOW), correct: 1 },
      [b!.itemId]: { ...newCard(NOW), wrong: 1 },
      [c!.itemId]: newCard(NOW),
    };
    expect(reviewed(cards[c!.itemId])).toBe(false);
    const saved = { [a!.itemId]: [{ text: 'x', at: NOW, cited: [] }] };
    const list = explainEntries(EXPLAIN_CONCEPTS, allItems.filter((i) => i.id.startsWith('est1:')), cards, saved);
    expect(list.map((e) => [e.concept.itemId, e.open])).toEqual([[b!.itemId, true], [a!.itemId, true], [c!.itemId, false]]);
  });

  it('guarda as explicações para comparar, limitando o histórico', () => {
    let p = normalizeProgress({});
    expect(saveExplanation(p, 'k', '   ', [], NOW)).toBe(p);
    for (let i = 0; i < EXPLAIN_KEEP + 2; i++) p = saveExplanation(p, 'k', `v${i}`, [1, 0, 1], NOW + i);
    expect(p.explanations?.k).toHaveLength(EXPLAIN_KEEP);
    expect(p.explanations?.k?.at(-1)).toEqual({ text: `v${EXPLAIN_KEEP + 1}`, at: NOW + EXPLAIN_KEEP + 1, cited: [0, 1] });
  });

  it('pontos que faltaram viram cartão uma vez só', () => {
    const concept = EXPLAIN_CONCEPTS[3]!;
    const item = allItems.find((i) => i.id === concept.itemId)!;
    expect(missingPoints(concept, [0])).toEqual([1, 2]);
    const card = pointCard(concept, item, 1)!;
    expect(card.en).toBe(`${item.en} · ${concept.points[1]!.cue}`);
    let p = addCustomItems(normalizeProgress({}), [card], NOW);
    expect(pointCarded(concept, item, 1, p.custom)).toBe(true);
    p = addCustomItems(p, [card], NOW);
    expect(p.custom).toHaveLength(1);
    expect(pointCard(concept, item, 9)).toBeNull();
  });

  it('progresso antigo abre e dados estranhos são descartados', () => {
    expect(normalizeProgress({}).explanations).toBeUndefined();
    expect(normalizeExplanations({ a: [{ text: 't', at: 1, cited: [0, 'x'] }, { bad: 1 }], b: 'x' })).toEqual({ a: [{ text: 't', at: 1, cited: [0] }] });
  });
});
