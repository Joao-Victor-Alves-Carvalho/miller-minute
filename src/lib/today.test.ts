import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { scenes } from '../data/scenes';
import { situations } from '../data/situations';
import { stories } from '../data/stories';
import { HOME_GROUPS, HOSTS, homeGroups } from './homeGroups';
import { completeStory, doneToday, emptyProgress, markActivity } from './progress';
import { DAY } from './srs';
import { buildTodayPlan, pickNext, type PlanContent } from './today';

const NOW = new Date(2026, 11, 24, 10).getTime();
const all: PlanContent = { stories, chats: [...situations, ...scenes], has: { ear: true, flight: true, cases: false, explain: false }, flightWaiting: false, hasWork: true };
const none: PlanContent = { stories: [], chats: [], has: { ear: false, flight: false, cases: false, explain: false }, flightWaiting: false, hasWork: true };

describe('plano de hoje', () => {
  it('idiomas: revisar, ouvir ou ler, falar', () => {
    const plan = buildTodayPlan(emptyProgress(), NOW, all);
    expect(plan.map((s) => s.slot)).toEqual(['review', 'input', 'speak']);
    expect(plan.every((s) => !s.done)).toBe(true);
  });

  it('em 4 dias passa por história, ditado, conversa e voo de teste', () => {
    const seen = new Set([0, 1, 2, 3].flatMap((d) => buildTodayPlan(emptyProgress(), NOW + d * DAY, all).map((s) => s.activity)));
    expect(seen).toEqual(new Set(['session', 'story', 'ear', 'chat', 'flight']));
  });

  it('qualquer atividade do tipo cumpre a etapa, e o dia seguinte começa limpo', () => {
    let p = markActivity(markActivity(emptyProgress(), NOW, 'session'), NOW, 'call');
    p = completeStory(p, 'manha-tom', 3, NOW);
    expect(buildTodayPlan(p, NOW, all).every((s) => s.done)).toBe(true);
    expect(buildTodayPlan(p, NOW + DAY, all).some((s) => s.done)).toBe(false);
    expect(doneToday(p, NOW)).toEqual(['session', 'call', 'story']);
  });

  it('voo em andamento ou reteste passa na frente da conversa', () => {
    for (const d of [0, 1, 2, 3]) expect(buildTodayPlan(emptyProgress(), NOW + d * DAY, { ...all, flightWaiting: true })[2]?.activity).toBe('flight');
  });

  it('sem nada para revisar, a etapa de revisão já conta como em dia', () => {
    expect(buildTodayPlan(emptyProgress(), NOW, { ...all, hasWork: false })[0]).toMatchObject({ done: true, desc: 'Em dia' });
  });

  it('conceitos: revisar e aplicar; sem outras atividades, só revisar', () => {
    expect(buildTodayPlan(emptyProgress(), NOW, { ...none, has: { ...none.has, cases: true, explain: true } }).map((s) => s.slot)).toEqual(['review', 'apply']);
    expect(buildTodayPlan(emptyProgress(), NOW, none).map((s) => s.slot)).toEqual(['review']);
  });

  it('a próxima história é uma ainda não lida, quando liberada', () => {
    expect(pickNext(stories, { 'manha-tom': { done: 1, best: 3 } }, 40)?.id).toBe('cafe-ana');
    expect(pickNext(stories, { 'manha-tom': { done: 1, best: 3 } }, 0)?.id).toBe('manha-tom');
  });
});

describe('grupos da tela inicial', () => {
  // Recursos que não têm cartão: são do motor, da central ou ficam dentro de outra tela.
  const NO_TILE = ['notes', 'note-context', 'repeat-lines', 'mixed', 'route', 'metro'];

  it('toda ferramenta de todo módulo é alcançável: cartão num grupo ou dentro de uma tela que tem cartão', () => {
    for (const m of modules) {
      const available = new Set<string>(m.features);
      const shown = homeGroups(available).flatMap((g) => g.tiles);
      expect(new Set(shown).size).toBe(shown.length);
      for (const f of m.features) if (!NO_TILE.includes(f)) expect(shown.includes(f) || shown.includes(HOSTS[f] ?? ''), `${m.id}: ${f} fora de src/lib/homeGroups.ts`).toBe(true);
    }
  });

  it('nenhuma ferramenta em dois grupos', () => {
    const ids = HOME_GROUPS.flatMap((g) => g.tiles);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
