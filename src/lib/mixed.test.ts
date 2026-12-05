import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { dueCount, MIXED_BLOCK, mixedQueue, mixedReviews } from './mixed';
import { DAY, newCard } from './srs';

const NOW = Date.UTC(2026, 11, 5, 12);

describe('viagem mista', () => {
  it('conta só as revisões vencidas', () => {
    const cards = { a: { ...newCard(NOW), due: NOW - DAY }, b: { ...newCard(NOW), due: NOW + DAY } };
    expect(dueCount(cards, NOW)).toBe(1);
  });

  it('fila: só módulos com revisão, os mais atrasados primeiro, até 5', () => {
    const entries = [
      { id: 'ingles', due: 30 },
      { id: 'frances', due: 0 },
      { id: 'livros', due: 4 },
      { id: 'musica', due: 12 },
      { id: 'a', due: 1 },
      { id: 'b', due: 2 },
      { id: 'c', due: 3 },
    ];
    expect(mixedQueue(entries)).toEqual(['ingles', 'musica', 'livros', 'c', 'b']);
    expect(mixedReviews(entries, ['ingles', 'livros'])).toBe(MIXED_BLOCK + 4);
  });

  it('todo módulo participa da viagem mista', () => {
    for (const m of modules) expect(m.features, m.id).toContain('mixed');
  });
});
