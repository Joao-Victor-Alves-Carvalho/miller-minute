import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { minePack } from '../data/packs';
import type { Item, Pack } from '../data/types';
import { awardFinds } from './hangar';
import {
  MISSION_MIN_EXPRESSIONS, foundExpressions, missionDone, missionGaps, missionPacks, missionPlanets, missionReady,
  normalizeMissions, pendingMissions, saveMission,
} from './mission';
import { normalizeProgress } from './progress';
import { newCard } from './srs';

const NOW = 1_800_000_000_000;
const it_ = (id: string, en: string): Item => ({ id: `p:${id}`, en, pt: id, pos: 'frase' } as Item);
const pack: Pack = {
  id: 'p', title: 'Viagem', kind: 'core',
  items: [it_('a', 'ticket'), it_('b', 'How much is it?'), it_('c', 'run'), it_('d', 'the / a'), it_('e', 'city')],
} as Pack;

describe('missão final do planeta', () => {
  it('todo módulo com o recurso tem tipo de missão no registro', () => {
    for (const m of modules) if (m.features.includes('mission')) expect(m.mission, m.id).toBeTruthy();
  });

  it('aparece com 80% do pacote visto', () => {
    const cards = Object.fromEntries(pack.items.slice(0, 3).map((i) => [i.id, newCard(NOW)]));
    expect(missionReady(pack, cards)).toBe(false);
    cards['p:d'] = newCard(NOW);
    expect(missionReady(pack, cards)).toBe(true);
    expect(pendingMissions([pack], cards, undefined)).toBe(1);
    expect(pendingMissions([pack], cards, { p: [{ at: NOW, kind: 'language', text: 'x' }] })).toBe(0);
  });

  it('reconhece expressões do pacote no texto (frases inteiras e formas básicas)', () => {
    const found = foundExpressions('I was running to buy two tickets. How much is it? An old city.', pack.items, 'en-US');
    expect(found.map((i) => i.en).sort()).toEqual(['How much is it?', 'city', 'run', 'ticket'].sort());
    expect(foundExpressions('how much', pack.items, 'en-US')).toEqual([]);
  });

  it('pede o relato completo, sem nota', () => {
    expect(missionGaps('language', 'texto', {}, MISSION_MIN_EXPRESSIONS - 1)).toEqual(['expressoes']);
    expect(missionGaps('language', 'texto', {}, MISSION_MIN_EXPRESSIONS)).toEqual([]);
    expect(missionGaps('concept', 'situação', { decisao: 'd' }, 0)).toEqual(['resultado']);
    expect(missionGaps('music', 'foi bem', {}, 0)).toEqual(['modo']);
    expect(missionGaps('work', '', {}, 0)).toEqual(['texto']);
  });

  it('"Minhas frases" só vira planeta no trabalho', () => {
    const mine = minePack([it_('m', 'meu passo')]);
    expect(missionPacks([pack, mine], 'language').map((p) => p.id)).toEqual(['p']);
    expect(missionPacks([pack, mine], 'work')).toHaveLength(2);
  });

  it('concluir marca o planeta, pode refazer e dá um achado do hangar', () => {
    let p = normalizeProgress({});
    p = saveMission(p, 'p', { at: NOW, kind: 'language', text: 'um' });
    p = saveMission(p, 'p', { at: NOW + 1, kind: 'language', text: 'dois' });
    expect(missionDone(p.missions, 'p')).toBe(true);
    expect(p.missions?.p).toHaveLength(2);
    expect(missionPlanets(p.missions)).toBe(1);
    const { found } = awardFinds(p, NOW);
    expect(found.map((c) => c.id)).toContain('pioneiro');
  });

  it('progresso antigo abre e dados estranhos são descartados', () => {
    expect(normalizeProgress({}).missions).toBeUndefined();
    expect(normalizeMissions({ p: [{ at: 1, kind: 'language', text: 't', used: ['a', 2] }, { at: 1, kind: 'x', text: 't' }], q: 3 }))
      .toEqual({ p: [{ at: 1, kind: 'language', text: 't', used: ['a'] }] });
  });
});
