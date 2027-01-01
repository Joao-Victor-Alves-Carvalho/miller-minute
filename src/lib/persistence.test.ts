import { describe, expect, it } from 'vitest';
import { appendNote } from './notes';
import { emptyProgress, loadProgress, normalizeProgress, recordAnswer, saveProgress, type Progress } from './progress';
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
  globalThis.localStorage = storage as unknown as Storage;
  let p = loadProgress(KEY);
  return {
    get p() { return p; },
    change(fn: (p: Progress) => Progress) {
      p = fn(p);
      saveProgress(p, KEY);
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
      testFlights: { novo: 1, flights: [{ id: 'f', topicId: 't', startedAt: 1, stage: 'takeoff', novo: 1, first: { at: 1, novo: 1 }, snags: [{ id: 's', pt: 'x', cause: 'word', novo: 1 }] }] },
    };
    expect(normalizeProgress(p as unknown as Partial<Progress>)).toMatchObject(p);
  });
});

describe('falhas de gravação', () => {
  it('restauração interrompida por falta de espaço volta ao estado anterior', () => {
    const before = { [KEY]: JSON.stringify(answered(emptyProgress(), 'p1:antes')), 'miller-hub:frances:v1': JSON.stringify(emptyProgress()) };
    const s = memory(before);
    const full = { getItem: s.getItem, setItem: (k: string, v: string) => { if (v.includes('p1:cheio')) throw new Error('QuotaExceededError'); s.setItem(k, v); } };
    const incoming = read(file({ [KEY]: answered(emptyProgress(), 'p1:depois'), 'miller-hub:frances:v1': answered(emptyProgress(), 'p1:cheio') }));
    expect(() => applySave(incoming, full)).toThrow();
    for (const [k, v] of Object.entries(before)) expect(s.data.get(k)).toBe(v);
  });
});
