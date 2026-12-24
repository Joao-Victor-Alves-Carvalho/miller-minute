import { describe, expect, it } from 'vitest';
import type { Item } from '../data/types';
import { normalizeProgress } from './progress';
import {
  PLACEMENT_BOX, PLACEMENT_DAY_CAP, knownCard, markKnown, markTried, normalizePlacement, placementCounts,
  placementMode, placementQueue, placementResult, resetTried, spreadDue,
} from './placement';
import { DAY, isMastered, newCard, startOfDay, type CardState } from './srs';

const item = (id: string, en: string, pt: string): Item => ({ id, en, pt, pos: 'substantivo' } as Item);
const pack = { items: [item('p:a', 'house', 'casa'), item('p:b', 'window', 'janela'), item('p:c', 'door', 'porta')] };
const NOW = new Date('2026-03-10T12:00:00').getTime();

describe('nivelamento', () => {
  it('escolhe o formato mais exigente permitido', () => {
    expect(placementMode(null)).toBe('pt-en-type');
    expect(placementMode(['en-pt-choice', 'pt-en-choice'])).toBe('pt-en-choice');
    expect(placementMode(['en-pt-choice'])).toBe('en-pt-choice');
  });

  it('testa só itens sem cartão e ainda não testados, em blocos', () => {
    const cards = { 'p:a': newCard(NOW) };
    expect(placementQueue(pack, cards, ['p:b']).map((i) => i.id)).toEqual(['p:c']);
    expect(placementQueue(pack, {}, [], 2)).toHaveLength(2);
    expect(placementCounts(pack, cards, ['p:b'])).toEqual({ untested: 1, tried: 1 });
  });

  it('só reconhece acerto exato; erro de digitação e "Não sei" ficam para aprender', () => {
    const w = pack.items[1]!;
    expect(placementResult('pt-en-type', w, 'Window')).toBe('known');
    expect(placementResult('pt-en-type', w, 'windw')).toBe('typo');
    expect(placementResult('pt-en-type', w, 'door')).toBe('unknown');
    expect(placementResult('pt-en-type', w, null)).toBe('unknown');
    expect(placementResult('pt-en-choice', w, 'window')).toBe('known');
    expect(placementResult('en-pt-choice', w, 'janela')).toBe('known');
    expect(placementResult('en-pt-choice', w, 'porta')).toBe('unknown');
  });

  it('cria o cartão na caixa 3 com nota fácil, sem contar como dominado', () => {
    const card = knownCard({}, NOW);
    expect(card.box).toBe(PLACEMENT_BOX);
    expect(isMastered(card)).toBe(false);
    expect(card.correct).toBe(1);
    expect(card.wrong).toBe(0);
    expect(card.lastWrong).toBeUndefined();
    expect(card.due).toBeGreaterThan(NOW + DAY);
  });

  it('espalha as primeiras revisões quando o dia já está cheio', () => {
    const due = startOfDay(NOW) + 5 * DAY;
    const full: Record<string, CardState> = {};
    for (let i = 0; i < PLACEMENT_DAY_CAP; i++) full[`x${i}`] = { ...newCard(NOW), due };
    expect(spreadDue(due, {})).toBe(due);
    expect(spreadDue(due, full)).toBe(due + DAY);
  });

  it('muitos reconhecidos no mesmo dia não vencem todos juntos', () => {
    let p = normalizeProgress({});
    for (let i = 0; i < 40; i++) p = markKnown(p, `p:${i}`, NOW);
    const perDay = new Map<number, number>();
    for (const c of Object.values(p.cards)) perDay.set(startOfDay(c.due), (perDay.get(startOfDay(c.due)) ?? 0) + 1);
    expect(Math.max(...perDay.values())).toBeLessThanOrEqual(PLACEMENT_DAY_CAP);
  });

  it('não punir: errar só marca como testado; não mexe nos cartões nem no limite do dia', () => {
    const p0 = normalizeProgress({});
    const p1 = markTried(p0, 'p:a');
    expect(p1.cards).toEqual({});
    expect(p1.placement?.tried).toEqual(['p:a']);
    expect(p1.today).toEqual(p0.today);
    expect(markTried(p1, 'p:a')).toBe(p1);
    const p2 = markKnown(p1, 'p:a', NOW);
    expect(p2.placement?.tried).toEqual([]);
    expect(p2.today).toEqual(p0.today);
    expect(markKnown(p2, 'p:a', NOW + DAY)).toBe(p2);
  });

  it('"Testar de novo" devolve só os itens do pacote', () => {
    const p = markTried(markTried(normalizeProgress({}), 'p:a'), 'q:z');
    expect(resetTried(p, pack).placement?.tried).toEqual(['q:z']);
  });

  it('progresso antigo continua abrindo e dados estranhos são descartados', () => {
    expect(normalizeProgress({ cards: {} }).placement).toBeUndefined();
    expect(normalizePlacement({ tried: ['a', 3, 'a'] })).toEqual({ tried: ['a'] });
    expect(normalizePlacement({ tried: 'x' })).toBeUndefined();
    const saved = JSON.parse(JSON.stringify(markTried(normalizeProgress({}), 'p:b')));
    expect(normalizeProgress(saved).placement).toEqual({ tried: ['p:b'] });
  });
});
