import { describe, expect, it } from 'vitest';
import { appendNote } from './notes';
import { addCustomItems, addStudyTime, emptyProgress, normalizeProgress, recordAnswer, type Progress } from './progress';
import { createProgressStore, updateStoredProgress, writeProgress } from './progressStore';
import { applySave, collectSave, parseSave, type SaveData } from './saves';
import { readRemote, syncOnce, type SyncState } from './sync';
import { mergeSaves } from './syncMerge';

/**
 * Estabilização da persistência: cada teste reproduz um caso em que o app perdia dados
 * (duas abas, versões diferentes, falha no meio de uma gravação).
 */
const KEY = 'loop-english:v1';
const NEW_KEY = 'miller-hub:novo:v1';
const NOW = new Date(2027, 0, 5, 12).getTime();

function memory(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

const answered = (p: Progress, id: string, at = NOW): Progress =>
  recordAnswer({ ...p, cards: { ...p.cards, [id]: { box: 1, due: at, correct: 1, wrong: 0, lastSeen: at } } }, at, true);
const noted = (p: Progress, id: string, text = id): Progress => ({ ...p, notes: appendNote(p.notes, id, text, NOW) });
const stored = (s: ReturnType<typeof memory>, key = KEY) => JSON.parse(s.data.get(key) ?? '{}') as Progress;
const file = (modules: Record<string, unknown>, extra: Record<string, unknown> = {}) => JSON.stringify({ app: 'alexandria', v: 1, at: NOW, modules, ...extra });
const read = (text: string): SaveData => {
  const r = parseSave(text, NOW);
  if (!r.ok) throw new Error(r.error);
  return r.data;
};

/** Uma aba com o módulo aberto: progresso na memória, gravado a cada mudança (como em App.tsx). */
function tab(storage: ReturnType<typeof memory>) {
  const store = createProgressStore(KEY, storage);
  let p = store.load();
  return {
    get p() { return p; },
    change(fn: (p: Progress) => Progress) {
      p = store.save(fn(p)).progress;
    },
  };
}

describe('duas abas abertas', () => {
  it('anotação salva numa aba sobrevive ao estudo na outra', () => {
    const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:a')) });
    const [a, b] = [tab(s), tab(s)];
    b.change((p) => noted(p, 'nota-b'));
    a.change((p) => answered(p, 'p1:b'));
    expect(stored(s).notes?.map((n) => n.id)).toEqual(['nota-b']);
    expect(Object.keys(stored(s).cards)).toEqual(['p1:a', 'p1:b']);
    expect(stored(s).totalAnswers).toBe(2);
  });

  it('exclusão vista no meio da gravação da outra aba não é desfeita', () => {
    const s = memory({ [KEY]: JSON.stringify({ ...answered(emptyProgress(), 'p1:a'), saved: { 'nota:fica': { at: 1 }, 'nota:sai': { at: 1 } } }) });
    const a = tab(s);
    // A aba já estudou: o que ela tem na memória não é mais o texto guardado ao abrir.
    a.change((p) => answered(p, 'p1:b'));
    let peeked = false;
    const slow = { getItem: s.getItem, setItem: (k: string, v: string) => {
      s.setItem(k, v);
      // O progresso chegou e a linhagem ainda não: a outra aba reage agora.
      if (k === KEY && !peeked) { peeked = true; a.change((p) => answered(p, 'p1:c')); }
    } };
    updateStoredProgress(KEY, slow, (p) => ({ ...p, saved: { 'nota:fica': { at: 1 } } }));
    expect(peeked).toBe(true);
    expect(Object.keys(stored(s).saved ?? {})).toEqual(['nota:fica']);
    expect(Object.keys(stored(s).cards)).toEqual(['p1:a', 'p1:b', 'p1:c']);
  });

  it('a aba parada recebe as mudanças da outra sem regravar nem repetir', () => {
    const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:a')) });
    const [a, b] = [tab(s), tab(s)];
    for (const id of ['p1:b', 'p1:c']) b.change((p) => answered(p, id));
    const raw = s.data.get(KEY);
    a.change((p) => p);
    expect(a.p).toEqual(b.p);
    expect(s.data.get(KEY)).toBe(raw);
  });

  it('respostas dadas nas duas abas somam; frase apagada numa continua apagada', () => {
    const start = addCustomItems(answered(emptyProgress(), 'p1:a'), [{ en: 'my bad', pt: 'foi mal' }], NOW);
    const s = memory({ [KEY]: JSON.stringify(start) });
    const [a, b] = [tab(s), tab(s)];
    a.change((p) => answered(p, 'p1:b'));
    b.change((p) => answered({ ...p, custom: [] }, 'p1:c'));
    a.change((p) => p);
    expect(a.p.totalAnswers).toBe(3);
    expect(stored(s).custom).toEqual([]);
  });

  it('gravações quase simultâneas (uma aba leu antes de a outra gravar): nada some nem conta em dobro', () => {
    const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:a')) });
    const frozen = new Map(s.data);
    let late = true;
    const slow = { ...s, getItem: (k: string) => (late ? frozen.get(k) ?? null : s.getItem(k)) };
    const [a, b] = [tab(s), tab(slow as ReturnType<typeof memory>)];
    a.change((p) => noted(answered(p, 'p1:b'), 'nota-a'));
    b.change((p) => noted(answered(p, 'p1:c'), 'nota-b'));
    late = false;
    for (let i = 0; i < 3; i++) {
      a.change((p) => p);
      b.change((p) => p);
    }
    expect(stored(s).notes?.map((n) => n.id).sort()).toEqual(['nota-a', 'nota-b']);
    expect(stored(s).totalAnswers).toBe(3);
    expect(a.p.totalAnswers).toBe(3);
    expect(b.p.totalAnswers).toBe(3);
  });

  it('aba com a versão antiga do app grava por cima: a aba nova traz de volta o que sumiu', () => {
    const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:a')) });
    const old = stored(s);
    const a = tab(s);
    a.change((p) => noted(answered(p, 'p1:b'), 'nota'));
    s.data.set(KEY, JSON.stringify(answered(old, 'p1:velha')));
    a.change((p) => p);
    expect(Object.keys(stored(s).cards).sort()).toEqual(['p1:a', 'p1:b', 'p1:velha']);
    expect(stored(s).notes).toHaveLength(1);
  });

  it('restaurar uma cópia antiga vale também para a aba que estava aberta', () => {
    const copy = JSON.stringify(answered(emptyProgress(), 'p1:antiga'));
    const s = memory({ [KEY]: copy });
    const a = tab(s);
    a.change((p) => answered(p, 'p1:b'));
    applySave(read(file({ [KEY]: JSON.parse(copy) })), s);
    a.change((p) => p);
    expect(Object.keys(a.p.cards)).toEqual(['p1:antiga']);
  });

  it('três abas em ordem sorteada: tudo chega a todas, uma vez só', () => {
    let seed = 11;
    const rnd = (n: number) => ((seed = (seed * 48271) % 2147483647) % n);
    for (let round = 0; round < 40; round++) {
      const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:zero')) });
      const tabs = [tab(s), tab(s), tab(s)];
      const notes = new Set<string>();
      for (let step = 0; step < 40; step++) {
        const t = tabs[rnd(3)]!;
        if (rnd(4) === 0) t.change((p) => p);
        else if (rnd(3) === 0) {
          notes.add(`n${step}`);
          if (rnd(2)) t.change((p) => noted(p, `n${step}`));
          else updateStoredProgress(KEY, s, (p) => noted(p, `n${step}`));
          t.change((p) => addStudyTime(answered(p, `p1:${step}`, NOW + step), NOW, 1000));
        } else t.change((p) => addStudyTime(answered(p, `p1:${step}`, NOW + step), NOW, 1000));
      }
      for (const t of [...tabs, ...tabs]) t.change((p) => p);
      const end = s.data.get(KEY);
      for (const t of tabs) {
        t.change((p) => p);
        expect(t.p).toEqual(tabs[0]!.p);
        expect(new Set(t.p.notes?.map((n) => n.id))).toEqual(notes);
        expect(t.p.totalAnswers).toBe(Object.keys(t.p.cards).length);
        expect(t.p.totalMs).toBe((t.p.totalAnswers - 1) * 1000);
      }
      expect(s.data.get(KEY)).toBe(end);
    }
  });
});

describe('versões diferentes do app', () => {
  const future = { cards: {}, totalAnswers: 3, somenteNoNovo: { x: 1 } };

  it('módulo desconhecido não some ao ler, guardar e exportar', () => {
    const s = memory();
    applySave(read(file({ [KEY]: emptyProgress(), [NEW_KEY]: future })), s);
    expect(collectSave(s, NOW).modules[NEW_KEY]).toEqual(future);
  });

  it('campo geral desconhecido não some ao ler, guardar e exportar', () => {
    const s = memory();
    applySave(read(file({ [KEY]: emptyProgress() }, { campoNovo: { a: 1 } })), s);
    expect(collectSave(s, NOW)).toMatchObject({ campoNovo: { a: 1 } });
  });

  it('formato de uma versão mais nova é recusado, sem ser lido como v1', () => {
    expect(parseSave(JSON.stringify({ app: 'alexandria', v: 2, at: 1, modules: {} }), NOW).ok).toBe(false);
    expect(parseSave(file({ [KEY]: { ...emptyProgress(), version: 2 } }), NOW).ok).toBe(false);
  });

  it('aparelho que não conhece o módulo novo sincroniza sem apagá-lo do servidor', async () => {
    const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:a')) });
    let server = { rev: 1, ids: [] as string[], data: file({ [KEY]: emptyProgress(), [NEW_KEY]: future }, { campoNovo: 1 }) };
    let state: SyncState | null = null;
    let n = 0;
    await syncOnce({
      storage: s, load: async () => state, store: async (x) => void (state = x), busy: () => false, now: () => NOW, id: () => `e${++n}`,
      pull: async () => readRemote(server, NOW),
      push: async (rev, id, data) => { server = { rev: rev + 1, ids: [id], data: JSON.stringify(data) }; return rev + 1; },
    });
    const after = JSON.parse(server.data) as SaveData;
    expect(server.rev).toBe(2);
    expect(after.modules[NEW_KEY]).toEqual(future);
    expect(after).toMatchObject({ campoNovo: 1 });
  });

  it('anotação com situação desconhecida continua guardada', () => {
    const note = { id: 'x', text: 'ideia', at: 1, status: 'aguardando' };
    expect(normalizeProgress({ notes: [note] } as unknown as Partial<Progress>).notes).toEqual([note]);
  });

  it('anotação que um aparelho antigo deixou de fora volta na junção', () => {
    const base = noted(answered(emptyProgress(), 'p1:a'), 'n1');
    const old = answered({ ...base, notes: [] }, 'p1:b');
    const m = mergeSaves(read(file({ [KEY]: base })), read(file({ [KEY]: base })), read(file({ [KEY]: old })));
    expect((m.modules[KEY] as Progress).notes?.map((n) => n.id)).toEqual(['n1']);
  });

  it('campos novos dentro dos registros são preservados', () => {
    const p = {
      lyrics: [{ id: 'm', title: 't', createdAt: 1, lines: [{ text: 'a', novo: 1 }], novo: 1 }],
      cases: { c: { nodeId: 'n', novo: 1 } },
      writing: { '2027-01-05': { topic: 't', words: [], novo: 1 } },
      explanations: { e: [{ text: 't', at: 1, cited: [], novo: 1 }] },
      missions: { p1: [{ at: 1, kind: 'language', text: 't', novo: 1 }] },
      placement: { tried: [], novo: 1 },
      testFlights: { novo: 1, flights: [{ id: 'f', topicId: 't', startedAt: 1, stage: 'takeoff', novo: 1, first: { at: 1, novo: 1 }, snags: [{ id: 's', pt: 'x', cause: 'unknown', novo: 1 }] }] },
    };
    expect(normalizeProgress(p as unknown as Partial<Progress>)).toMatchObject(p);
  });
});

describe('falhas de gravação', () => {
  it('sem espaço: avisa, mantém o que estava guardado e grava quando couber', () => {
    const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:a')) });
    const before = s.data.get(KEY);
    let full = true;
    const store = createProgressStore(KEY, { getItem: s.getItem, setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); s.setItem(k, v); } });
    const p = answered(store.load(), 'p1:b');
    expect(store.save(p)).toEqual({ progress: p, saved: false });
    expect(s.data.get(KEY)).toBe(before);
    full = false;
    expect(store.save(p).saved).toBe(true);
    expect(stored(s).totalAnswers).toBe(2);
  });

  it('progresso ilegível: o original é guardado antes de gravar por cima', () => {
    const s = memory({ [KEY]: '{"cards":{"p1:a"' });
    const store = createProgressStore(KEY, s);
    const p = store.load();
    expect(store.damaged).toBe(true);
    store.save(answered(p, 'p1:b'));
    expect([...s.data].filter(([k]) => k.startsWith('alexandria:ilegivel:')).map(([, v]) => v)).toEqual(['{"cards":{"p1:a"']);
    expect(Object.keys(stored(s).cards)).toEqual(['p1:b']);
  });

  it('dados apagados com o módulo aberto: a aba grava de novo o que tem', () => {
    const s = memory({ [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:a')) });
    const a = tab(s);
    s.data.clear();
    a.change((p) => p);
    expect(Object.keys(stored(s).cards)).toEqual(['p1:a']);
  });

  it('a anotação da linhagem fica fora das cópias', () => {
    const s = memory();
    writeProgress(s, KEY, JSON.stringify(emptyProgress()));
    // O progresso e as duas anotações (antes e depois da gravação).
    expect(s.data.size).toBe(3);
    expect(Object.keys(collectSave(s, NOW))).toEqual(['app', 'v', 'at', 'modules']);
  });

  it('restauração interrompida por falta de espaço volta ao estado anterior', () => {
    const before = { [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:antes')), 'miller-hub:frances:v1': JSON.stringify(emptyProgress()) };
    const s = memory(before);
    const full = { getItem: s.getItem, setItem: (k: string, v: string) => { if (v.includes('p1:cheio')) throw new Error('QuotaExceededError'); s.setItem(k, v); } };
    const incoming = read(file({ [KEY]: answered(emptyProgress(), 'p1:depois'), 'miller-hub:frances:v1': answered(emptyProgress(), 'p1:cheio') }));
    expect(() => applySave(incoming, full)).toThrow();
    for (const [k, v] of Object.entries(before)) expect(s.data.get(k)).toBe(v);
  });
});
