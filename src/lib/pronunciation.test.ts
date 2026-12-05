import { describe, expect, it } from 'vitest';
import { PAIR_GROUPS, PAIRS } from '../data/pairs';
import { answerPair, pairWords, pickRound } from './pronunciation';
import { emptyProgress, normalizeProgress } from './progress';
import { DAY } from './srs';
import { voiceTexts } from './voiceTexts';

const NOW = Date.UTC(2026, 11, 5, 12);
function seeded(seed = 9): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('pares de pronúncia', () => {
  it('ids únicos, grupos conhecidos e palavras diferentes em cada par', () => {
    expect(new Set(PAIRS.map((p) => p.id)).size).toBe(PAIRS.length);
    const groups = new Set(PAIR_GROUPS.map((g) => g.id));
    for (const p of PAIRS) {
      expect(groups.has(p.group), p.id).toBe(true);
      expect(p.a).not.toBe(p.b);
    }
  });

  it('rodada: 10 pares diferentes, cada um com a palavra dita', () => {
    const round = pickRound({}, NOW, seeded());
    expect(round).toHaveLength(10);
    expect(new Set(round.map((q) => q.pair.id)).size).toBe(10);
    for (const q of round) expect(['a', 'b']).toContain(q.said);
  });

  it('pares vencidos entram primeiro', () => {
    let cards = {};
    for (const p of PAIRS.slice(0, 3)) cards = answerPair(cards, p.id, false, NOW - 10 * DAY);
    const round = pickRound(cards, NOW, seeded(), 5);
    for (const p of PAIRS.slice(0, 3)) expect(round.map((q) => q.pair.id)).toContain(p.id);
  });

  it('resposta vira cartão de revisão; erro volta antes que acerto', () => {
    const right = answerPair({}, 'ship-sheep', true, NOW)['ship-sheep']!;
    const wrong = answerPair({}, 'ship-sheep', false, NOW)['ship-sheep']!;
    expect(right.due).toBeGreaterThan(wrong.due);
    expect(wrong.wrong).toBe(1);
  });

  it('todas as palavras têm voz gravada (entram em voiceTexts)', () => {
    const en = new Set(voiceTexts().filter((t) => t.key === 'en').map((t) => t.text));
    for (const w of pairWords()) expect(en.has(w), w).toBe(true);
  });

  it('progresso antigo ganha os pares vazios', () => {
    expect(normalizeProgress({ streak: 1 } as never).pairs).toEqual({});
    expect(emptyProgress().pairs).toEqual({});
  });
});
