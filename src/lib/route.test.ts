import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { applySave, collectSave, describeSave, hasProgress, parseSave, sameContent } from './saves';
import {
  ROUTE_KEY, ROUTE_SUGGESTION, closeRoute, nextActivity, normalizeRoute, routeAdvance, routePhase, routeWeek, startRoute,
} from './route';
import { newCard } from './srs';

const DAY = 86_400_000;
const NOW = 1_800_000_000_000;
const ids = modules.map((m) => m.id);
const snaps = { ingles: { seen: 100, mastered: 10 }, frances: { seen: 5, mastered: 0 } };

describe('rota de 4 semanas', () => {
  it('a sugestão é inglês, e todo módulo pode entrar pela feature route', () => {
    expect(ids).toContain(ROUTE_SUGGESTION.main);
    expect(modules.every((m) => m.features.includes('route'))).toBe(true);
  });

  it('principal + até 2 secundários, sem repetir o principal', () => {
    const r = startRoute({ main: 'ingles', secondary: ['ingles', 'frances', 'italiano', 'livros'], goal: '  Conversar.  ' }, snaps, NOW);
    expect(r.secondary).toEqual(['frances', 'italiano']);
    expect(r.goal).toBe('Conversar.');
    expect(r.baseline).toEqual({ ingles: snaps.ingles, frances: snaps.frances, italiano: { seen: 0, mastered: 0 } });
  });

  it('semana 1 a 4, depois revisão, sem contagem de atraso', () => {
    const r = startRoute({ main: 'ingles', secondary: [], goal: 'x' }, snaps, NOW);
    expect(routeWeek(r, NOW)).toBe(1);
    expect(routeWeek(r, NOW + 15 * DAY)).toBe(3);
    expect(routePhase(r, NOW + 27 * DAY)).toBe('active');
    expect(routePhase(r, NOW + 28 * DAY)).toBe('review');
    expect(routeWeek(r, NOW + 90 * DAY)).toBe(4);
  });

  it('mostra o que avançou e fecha com renovar, ajustar ou encerrar', () => {
    const r = startRoute({ main: 'ingles', secondary: ['frances'], goal: 'x' }, snaps, NOW);
    const later = { ingles: { seen: 160, mastered: 30 }, frances: { seen: 5, mastered: 0 } };
    expect(routeAdvance(r, later)).toEqual({ ingles: { seen: 60, mastered: 20 }, frances: { seen: 0, mastered: 0 } });
    const renewed = closeRoute(r, 'Foi bem', 'renew', later, NOW + 28 * DAY);
    expect(routePhase(renewed, NOW + 28 * DAY)).toBe('active');
    expect(renewed.baseline.ingles).toEqual(later.ingles);
    expect(renewed.history?.[0]?.text).toBe('Foi bem');
    const ended = closeRoute(r, '', 'end', later, NOW + 29 * DAY);
    expect(routePhase(ended, NOW + 29 * DAY)).toBe('ended');
  });

  it('sugere a próxima atividade, com as revisões vencidas primeiro', () => {
    const due = { a: { ...newCard(NOW), due: NOW - 1 } };
    expect(nextActivity({ cards: due, unseen: 5, missions: 1 }, NOW)).toMatch(/^Revisar 1 item/);
    expect(nextActivity({ cards: {}, unseen: 5, missions: 1 }, NOW)).toMatch(/missão/);
    expect(nextActivity({ cards: {}, unseen: 5, missions: 0 }, NOW)).toMatch(/novos/);
  });

  it('dados estranhos ou módulos desconhecidos são descartados', () => {
    expect(normalizeRoute({ main: 'nada', startedAt: 1 }, ids)).toBeNull();
    expect(normalizeRoute({ main: 'ingles', startedAt: 1, secondary: ['x', 'frances'], goal: 3 }, ids))
      .toEqual({ main: 'ingles', secondary: ['frances'], goal: '', startedAt: 1, baseline: {} });
  });

  it('vai junto no salvamento, na cópia exportada e na restauração, sem afetar os módulos', () => {
    const route = startRoute({ main: 'ingles', secondary: [], goal: 'Conversar.' }, snaps, NOW);
    const store = new Map<string, string>([[ROUTE_KEY, JSON.stringify(route)]]);
    const save = collectSave({ getItem: (k) => store.get(k) ?? null }, NOW);
    expect(save.route).toEqual(route);
    expect(hasProgress(save)).toBe(true);
    expect(describeSave(save)).toContain('Rota de 4 semanas');
    const parsed = parseSave(JSON.stringify(save), NOW);
    expect(parsed.ok && parsed.data.route).toEqual(route);
    const target = new Map<string, string>();
    if (parsed.ok) applySave(parsed.data, { setItem: (k, v) => target.set(k, v) });
    expect(JSON.parse(target.get(ROUTE_KEY) ?? 'null')).toEqual(route);
    expect(sameContent(save, { ...save, route: undefined })).toBe(false);
  });

  it('salvamento antigo (sem rota) continua abrindo', () => {
    const old = { app: 'alexandria', v: 1, at: NOW, modules: { 'loop-english:v1': { cards: {} } } };
    const parsed = parseSave(JSON.stringify(old), NOW);
    expect(parsed.ok).toBe(true);
    expect(parsed.ok && parsed.data.route).toBeUndefined();
  });
});
