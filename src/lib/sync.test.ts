import { describe, expect, it } from 'vitest';
import { BackupStore } from '../../worker/src/backups';
import { addCustomItems, addStudyTime, completeStory, emptyProgress, recordAnswer, registerNewItems, registerStudyDay, type Progress } from './progress';
import type { SaveData } from './saves';
import { readRemote, syncOnce, type SyncDeps, type SyncState } from './sync';
import { mergeProgress, mergeSaves, sameProgress } from './syncMerge';
import type { CardState } from './srs';

const DAY = 86_400_000;
const NOW = new Date(2027, 0, 5, 12).getTime();
const KEY = 'loop-english:v1';

const card = (at: number, extra: Partial<CardState> = {}): CardState => ({ box: 1, due: at + DAY, correct: 1, wrong: 0, lastSeen: at, ...extra });
const answer = (p: Progress, id: string, at: number): Progress => {
  const prev = p.cards[id];
  return recordAnswer({ ...p, cards: { ...p.cards, [id]: card(at, { box: (prev?.box ?? 0) + 1, correct: (prev?.correct ?? 0) + 1 }) } }, at, true);
};
const save = (p: Progress): SaveData => ({ app: 'alexandria', v: 1, at: NOW, modules: { [KEY]: p } });

describe('juntar o progresso de dois aparelhos', () => {
  const base = answer(answer(emptyProgress(), 'p1:a', NOW - 3 * DAY), 'p1:b', NOW - 3 * DAY);

  it('soma o que cada um fez, mesmo quando os números são iguais', () => {
    const phone = answer(base, 'p1:c', NOW);
    const tablet = answer(base, 'p1:d', NOW + 1000);
    const m = mergeProgress(base, phone, tablet);
    expect(Object.keys(m.cards).sort()).toEqual(['p1:a', 'p1:b', 'p1:c', 'p1:d']);
    expect(m.totalAnswers).toBe(4);
    expect(Object.values(m.history).reduce((n, d) => n + d.answers, 0)).toBe(4);
  });

  it('cartão revisto nos dois: fica a revisão mais recente e os acertos somam', () => {
    const m = mergeProgress(base, answer(base, 'p1:a', NOW), answer(answer(base, 'p1:a', NOW + 5), 'p1:a', NOW + 9));
    expect(m.cards['p1:a']).toMatchObject({ lastSeen: NOW + 9, box: 3, correct: 4 });
  });

  it('sem base nada some e nada conta em dobro', () => {
    expect(mergeProgress(null, base, base)).toEqual(mergeProgress(null, base, emptyProgress()));
    expect(mergeProgress(null, base, base).totalAnswers).toBe(2);
    const m = mergeProgress(null, answer(emptyProgress(), 'p1:x', NOW), base);
    expect(Object.keys(m.cards)).toHaveLength(3);
  });

  it('frase apagada num aparelho continua apagada; frase nova do outro entra', () => {
    const b = addCustomItems(base, [{ en: 'one more', pt: 'mais um' }, { en: 'see you', pt: 'até mais' }], NOW);
    const phone = { ...b, custom: b.custom.filter((i) => i.en !== 'one more') };
    const tablet = addCustomItems(b, [{ en: 'my bad', pt: 'foi mal' }], NOW);
    expect(mergeProgress(b, phone, tablet).custom.map((i) => i.en)).toEqual(['see you', 'my bad']);
  });

  it('aparelho zerado (dados apagados) não apaga o progresso do outro', () => {
    expect(mergeProgress(base, emptyProgress(), base).cards).toEqual(base.cards);
    expect(mergeProgress(base, base, emptyProgress()).cards).toEqual(base.cards);
  });

  it('texto escrito nos dois aparelhos não se perde', () => {
    const day = { topic: 'x', words: [] };
    const m = mergeProgress({ ...base, writing: { '2027-01-05': { ...day, text: '' } } }, { ...base, writing: { '2027-01-05': { ...day, text: 'phone' } } }, { ...base, writing: { '2027-01-05': { ...day, text: 'tablet' } } });
    expect(m.writing?.['2027-01-05']?.text).toBe('phone\n\ntablet');
  });

  it('aparelho novo recebe os ajustes do antigo; depois, cada mudança vale', () => {
    const old = { ...base, settings: { ...base.settings, newPerDay: 10 } };
    expect(mergeProgress(null, emptyProgress(), old).settings.newPerDay).toBe(10);
    expect(mergeProgress(null, old, emptyProgress()).settings.newPerDay).toBe(10);
    const changed = { ...old, settings: { ...old.settings, newPerDay: 15 } };
    expect(mergeProgress(old, old, changed).settings.newPerDay).toBe(15);
  });

  it('pausas e claro/escuro são de cada aparelho', () => {
    const l = { ...base, pauses: { audio: 5, mic: 0 }, settings: { ...base.settings, appearance: 'light' as const } };
    const m = mergeProgress(base, l, answer(base, 'p1:z', NOW));
    expect(m.pauses.audio).toBe(5);
    expect(m.settings.appearance).toBe('light');
  });

  it('sequência de dias conta os dias dos dois aparelhos', () => {
    let b = emptyProgress();
    b = registerStudyDay(recordAnswer(b, NOW - 2 * DAY, true), NOW - 2 * DAY);
    const phone = registerStudyDay(recordAnswer(b, NOW - DAY, true), NOW - DAY);
    const tablet = registerStudyDay(recordAnswer(b, NOW, true), NOW);
    expect(tablet.streak).toBe(1);
    expect(mergeProgress(b, phone, tablet).streak).toBe(3);
  });

  it('palavras novas de hoje somam no limite do dia', () => {
    const b = registerNewItems(base, NOW, 4);
    expect(mergeProgress(b, registerNewItems(b, NOW, 3), registerNewItems(b, NOW, 3)).newToday.count).toBe(10);
  });

  it('módulo que só existe num aparelho entra inteiro', () => {
    const other: SaveData = { app: 'alexandria', v: 1, at: NOW, modules: { 'miller-hub:frances:v1': base } };
    expect(Object.keys(mergeSaves(null, save(base), other).modules)).toHaveLength(2);
  });
});

// ---------- Dois aparelhos e o servidor de verdade (com armazenamento de mentira) ----------

function server() {
  const data = new Map<string, unknown>();
  const storage = {
    get: async (k: string | string[]) => (Array.isArray(k) ? new Map(k.filter((x) => data.has(x)).map((x) => [x, data.get(x)])) : data.get(k)),
    put: async (entries: Record<string, unknown>) => void Object.entries(entries).forEach(([k, v]) => data.set(k, structuredClone(v))),
    delete: async (keys: string[]) => keys.filter((k) => data.delete(k)).length,
    list: async ({ prefix }: { prefix: string }) => new Map([...data].filter(([k]) => k.startsWith(prefix))),
  };
  const store = new BackupStore({ storage } as unknown as ConstructorParameters<typeof BackupStore>[0]);
  const call = async (op: string, body: Record<string, unknown>) =>
    (await (await store.fetch(new Request('https://cofre/', { method: 'POST', body: JSON.stringify({ ...body, op }) }))).json()) as Record<string, unknown>;
  return { call, data };
}

type Fault = 'lost-request' | 'lost-reply' | 'crash-before-store' | null;

function device(name: string, call: ReturnType<typeof server>['call']) {
  const local = new Map<string, string>();
  let state: SyncState | null = null;
  let n = 0;
  const d = {
    local,
    busy: false,
    fault: null as Fault,
    beforePush: undefined as undefined | (() => Promise<void> | void),
    get p(): Progress {
      return JSON.parse(local.get(KEY) ?? JSON.stringify(emptyProgress())) as Progress;
    },
    set p(v: Progress) {
      local.set(KEY, JSON.stringify(v));
    },
    clear() {
      local.clear();
    },
    sync: () => syncOnce(deps),
  };
  const deps: SyncDeps = {
    storage: { getItem: (k) => local.get(k) ?? null, setItem: (k, v) => void local.set(k, v) },
    load: async () => structuredClone(state),
    store: async (s) => {
      if (d.fault === 'crash-before-store' && s.attempts.length === 0) throw new Error('fechou');
      state = structuredClone(s);
    },
    pull: async (rev) => readRemote(await call('sync-get', { rev }), NOW),
    push: async (rev, id, data) => {
      await d.beforePush?.();
      if (d.fault === 'lost-request') throw new Error('sem rede');
      const res = await call('sync-put', { rev, id, at: NOW, data: JSON.stringify(data) });
      if (d.fault === 'lost-reply') throw new Error('sem rede');
      return res.conflict ? null : (res.rev as number);
    },
    busy: () => d.busy,
    now: () => NOW,
    id: () => `${name}-${++n}`,
  };
  return d;
}

describe('rodada de sincronização', () => {
  it('tablet novo recebe tudo do celular; aparelho vazio não envia nada', async () => {
    const s = server();
    const [phone, tablet] = [device('c', s.call), device('t', s.call)];
    expect(await tablet.sync()).toBe('empty');
    phone.p = completeStory(answer(emptyProgress(), 'p1:a', NOW), 'h1', 3, NOW);
    expect(await phone.sync()).toBe('sent');
    expect(await tablet.sync()).toBe('applied');
    expect(tablet.p.cards).toEqual(phone.p.cards);
    expect(await phone.sync()).toBe('same');
  });

  it('envio simultâneo: o segundo lê de novo e junta', async () => {
    const s = server();
    const [phone, tablet] = [device('c', s.call), device('t', s.call)];
    phone.p = answer(emptyProgress(), 'p1:a', NOW);
    await phone.sync();
    await tablet.sync();
    phone.p = answer(phone.p, 'p1:b', NOW);
    tablet.p = answer(tablet.p, 'p1:c', NOW);
    phone.beforePush = async () => {
      phone.beforePush = undefined;
      await tablet.sync();
    };
    await phone.sync();
    await tablet.sync();
    expect(phone.p.totalAnswers).toBe(3);
    expect(tablet.p.totalAnswers).toBe(3);
  });

  it('com um módulo aberto só envia; na volta não conta em dobro', async () => {
    const s = server();
    const [phone, tablet] = [device('c', s.call), device('t', s.call)];
    phone.p = answer(emptyProgress(), 'p1:a', NOW);
    await phone.sync();
    await tablet.sync();
    tablet.p = answer(tablet.p, 'p1:t', NOW);
    await tablet.sync();
    phone.busy = true;
    for (const id of ['p1:b', 'p1:c', 'p1:d']) {
      phone.p = answer(phone.p, id, NOW);
      expect(await phone.sync()).toBe('sent');
      expect(phone.p.cards['p1:t']).toBeUndefined();
    }
    await tablet.sync();
    expect(tablet.p.totalAnswers).toBe(5);
    phone.busy = false;
    expect(await phone.sync()).toBe('applied');
    expect(phone.p.totalAnswers).toBe(5);
  });

  it('dados do navegador apagados: o progresso volta do servidor', async () => {
    const s = server();
    const phone = device('c', s.call);
    phone.p = answer(emptyProgress(), 'p1:a', NOW);
    await phone.sync();
    phone.clear();
    await phone.sync();
    expect(phone.p.cards['p1:a']).toBeDefined();
  });

  it('servidor antigo (sem a sincronização) não mexe em nada', () => {
    expect(() => readRemote({ error: 'operação desconhecida' }, NOW)).toThrow();
  });

  it('nada se perde nem conta em dobro com falhas em qualquer ponto (sorteio)', async () => {
    let seed = 7;
    const rnd = (n: number) => ((seed = (seed * 48271) % 2147483647) % n);
    for (let round = 0; round < 25; round++) {
      const s = server();
      const devices = [device('a', s.call), device('b', s.call), device('c', s.call)];
      // Todos partem do mesmo progresso já sincronizado.
      const first = devices[0]!;
      first.p = answer(emptyProgress(), 'p1:zero', NOW);
      for (const d of devices) await d.sync();
      const done = new Set(['p1:zero']);
      let ms = 0;
      for (let step = 0; step < 30; step++) {
        const d = devices[rnd(3)]!;
        const id = `p1:${step}`;
        d.p = addStudyTime(answer(d.p, id, NOW + step), NOW, 1000);
        done.add(id);
        ms += 1000;
        d.busy = rnd(3) === 0;
        d.fault = ([null, null, 'lost-request', 'lost-reply', 'crash-before-store'] as Fault[])[rnd(5)] ?? null;
        await d.sync().catch(() => undefined);
      }
      for (const d of devices) {
        d.busy = false;
        d.fault = null;
      }
      for (const d of [...devices, ...devices]) await d.sync();
      for (const d of devices) {
        expect(new Set(Object.keys(d.p.cards))).toEqual(done);
        expect(d.p.totalAnswers).toBe(done.size);
        expect(d.p.totalMs).toBe(ms);
        expect(sameProgress(save(d.p), save(first.p))).toBe(true);
      }
    }
  });
});
