import { DAY, dayKey, startOfDay, type CardState } from './srs';
import { isKnownModule, mergeNewer, newerFields } from './saveFormat';
import { emptyProgress, normalizeProgress, type Progress } from './progress';
import type { Route } from './route';
import type { SaveData } from './saves';

/**
 * Junta o progresso de dois aparelhos sem perder o que foi feito em nenhum (funções puras).
 *
 * Junção de três vias: `base` é o último estado que os dois tinham em comum. Com ela dá para saber o
 * que cada lado MUDOU: contadores somam só a diferença, e o que foi apagado de propósito continua
 * apagado. Sem base (primeira vez ou arquivo), vale a união: nada some, e contadores ficam no maior
 * valor (somar contaria duas vezes o que veio de uma cópia).
 */

type Json = unknown;
type Obj = Record<string, unknown>;
type Resolve = (base: Json, local: Json, remote: Json) => Json;

const isObj = (v: Json): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: Json): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export function same(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (!isObj(a) || !isObj(b)) return false;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[k], b[k])) return false;
  return true;
}

/**
 * Só um lado mudou: vale ele. Um apagou e o outro mudou: vale o que mudou. Os dois mudaram: `resolve`
 * (mesmo que tenham chegado ao mesmo número: 10 → 15 nos dois aparelhos são 10 respostas, não 5).
 */
function three(base: Json, local: Json, remote: Json, resolve: Resolve): Json {
  if (same(remote, base)) return local;
  if (same(local, base)) return remote;
  if (local === undefined) return remote;
  if (remote === undefined) return local;
  return resolve(base, local, remote);
}

function mapOf(resolve: Resolve): Resolve {
  return (base, local, remote) => {
    const b = isObj(base) ? base : {};
    const l = isObj(local) ? local : {};
    const r = isObj(remote) ? remote : {};
    const out: Obj = {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const v = three(b[k], l[k], r[k], resolve);
      if (v !== undefined) out[k] = v;
    }
    return out;
  };
}

const max: Resolve = (_b, l, r) => Math.max(num(l), num(r));
const min: Resolve = (_b, l, r) => Math.min(num(l), num(r));
/** Contador: soma o que cada lado avançou desde a base. */
const counter = (known: boolean): Resolve => (b, l, r) => (known ? Math.max(0, num(l) + num(r) - num(b)) : Math.max(num(l), num(r)));

/** Os dois escreveram no mesmo texto: fica com os dois (ou com o maior, se um contém o outro). */
const text: Resolve = (_b, l, r) => {
  if (typeof l !== 'string' || typeof r !== 'string') return l;
  return l.includes(r) ? l : r.includes(l) ? r : `${l}\n\n${r}`;
};

const idOf = (v: Json): string | null => {
  if (!isObj(v)) return null;
  const id = v.id ?? v.itemId ?? v.at;
  return typeof id === 'string' || typeof id === 'number' ? String(id) : null;
};

/** Lista de registros com identificador (ou data): junta por ele, na ordem deste aparelho. */
function listOf(resolve: Resolve, sort?: (a: Obj, b: Obj) => number): Resolve {
  return (base, local, remote) => {
    const index = (list: Json) => Object.fromEntries((Array.isArray(list) ? list : []).flatMap((v) => { const id = idOf(v); return id === null ? [] : [[`#${id}`, v]]; }));
    const merged = Object.values(mapOf(resolve)(index(base), index(local), index(remote)) as Obj) as Obj[];
    return sort ? merged.sort(sort) : merged;
  };
}

/** Conjunto de textos: entra o que qualquer um somou, sai o que qualquer um tirou. */
const setOf: Resolve = (base, local, remote) => {
  const [b, l, r] = [base, local, remote].map((v) => new Set<Json>(Array.isArray(v) ? v : [])) as [Set<Json>, Set<Json>, Set<Json>];
  return [...new Set([...l, ...r])].filter((v) => !b.has(v) || (l.has(v) && r.has(v)));
};

const byAt = (a: Obj, b: Obj) => num(a.at) - num(b.at);

/** Regra geral: objetos campo a campo, listas com id por id; no impasse, `prefer`. */
function deep(prefer: 'local' | 'remote'): Resolve {
  const resolve: Resolve = (b, l, r) => {
    if (isObj(l) && isObj(r)) return fields(prefer, {})(b, l, r);
    if (Array.isArray(l) && Array.isArray(r) && (l.length > 0 || r.length > 0)) {
      if ([...l, ...r].every((v) => idOf(v) !== null)) return listOf(resolve)(b, l, r);
      // Mesma lista de linhas nos dois (versos de uma música): junta linha a linha.
      if (l.length === r.length && [...l, ...r].every(isObj)) return l.map((v, i) => three(Array.isArray(b) ? b[i] : undefined, v, r[i], resolve));
    }
    return prefer === 'local' ? l : r;
  };
  return resolve;
}

/** Objeto com regras próprias para alguns campos; os outros seguem a regra geral. */
function fields(prefer: 'local' | 'remote', rules: Record<string, Resolve>): Resolve {
  return (base, local, remote) => {
    const b = isObj(base) ? base : {};
    const l = isObj(local) ? local : {};
    const r = isObj(remote) ? remote : {};
    const out: Obj = {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const v = three(b[k], l[k], r[k], Object.hasOwn(rules, k) ? (rules[k] as Resolve) : deep(prefer));
      if (v !== undefined) out[k] = v;
    }
    return out;
  };
}

/** Cartão revisto nos dois: vale a revisão mais recente (na dúvida, a que volta antes); acertos somam. */
function card(known: boolean): Resolve {
  return (base, local, remote) => {
    const l = local as CardState;
    const r = remote as CardState;
    const newer = l.lastSeen === r.lastSeen ? (l.due <= r.due ? l : r) : l.lastSeen > r.lastSeen ? l : r;
    const b = (base ?? {}) as Partial<CardState>;
    return { ...newer, correct: counter(known)(b.correct, l.correct, r.correct), wrong: counter(known)(b.wrong, l.wrong, r.wrong) };
  };
}

/** Contagem que vale só para um dia: o dia mais novo ganha; no mesmo dia, junta. */
function daily(key: string, resolve: Resolve): Resolve {
  return (base, local, remote) => {
    const l = local as Obj;
    const r = remote as Obj;
    if (l.day !== r.day) return String(l.day) > String(r.day) ? l : r;
    const b = isObj(base) && base.day === l.day ? base[key] : undefined;
    return { day: l.day, [key]: three(b, l[key], r[key], resolve) };
  };
}

/** Dias seguidos com respostas, contando para trás a partir do último dia de estudo. */
function streakFrom(history: Progress['history'], last: string | null): number {
  if (!last) return 0;
  let n = 0;
  let at = new Date(`${last}T12:00:00`).getTime();
  while (Number.isFinite(at) && (history[dayKey(at)]?.answers ?? 0) > 0) {
    n += 1;
    at = startOfDay(at) - DAY / 2;
  }
  return n;
}

/** Sem cartões nem respostas: progresso zerado (navegador limpo, dado ilegível). */
const isBlank = (p: Progress) => Object.keys(p.cards).length === 0 && p.totalAnswers === 0;
const plain = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function mergeProgress(baseRaw: Partial<Progress> | null, localRaw: Partial<Progress>, remoteRaw: Partial<Progress>): Progress {
  const l = plain(normalizeProgress(localRaw));
  const r = plain(normalizeProgress(remoteRaw));
  let b = baseRaw ? plain(normalizeProgress(baseRaw)) : null;
  // Um lado zerado não é "apagou tudo": sem base, a união traz o progresso de volta.
  if (b && !isBlank(b) && (isBlank(l) || isBlank(r))) b = null;
  const known = b !== null;
  const prefer = known ? 'local' : 'remote';
  const add = counter(known);
  // Na primeira vez, ajuste ainda no padrão não conta como escolha: vale o do outro aparelho.
  const defaults = plain(emptyProgress());
  const base = b ?? { settings: defaults.settings, hangar: defaults.hangar };

  const rules: Record<string, Resolve> = {
    cards: mapOf(card(known)),
    pairs: mapOf(card(known)),
    totalAnswers: add,
    totalCorrect: add,
    totalMs: add,
    bestCombo: max,
    bestStreak: max,
    newToday: daily('count', add),
    bonusNew: daily('count', add),
    today: daily('done', setOf),
    history: mapOf(fields(prefer, { answers: add, correct: add, newItems: add, ms: add })),
    situations: mapOf(fields(prefer, { done: add, best: max })),
    stories: mapOf(fields(prefer, { done: add, best: max })),
    ear: fields(prefer, { dictation: add, shadowing: add }),
    calls: fields(prefer, { done: add, lastAt: max }),
    voyage: fields(prefer, { trips: add, tasks: mapOf(add), landed: mapOf(min) }),
    medals: mapOf(min),
    hangar: fields(prefer, { found: mapOf(min) }),
    capsules: listOf(deep(prefer), byAt),
    custom: listOf(fields(prefer, { usedAt: max })),
    notes: listOf(fields(prefer, { text }), byAt),
    writing: mapOf(fields(prefer, { text })),
    placement: fields(prefer, { tried: setOf }),
    explanations: mapOf(listOf(deep(prefer), byAt)),
    missions: mapOf(listOf(deep(prefer), byAt)),
    aiQueue: listOf((x, y, z) => ((z as Obj).status === 'done' ? z : (y as Obj).status === 'done' ? y : deep(prefer)(x, y, z)), (x, y) => byAt(y, x)),
    confusions: mapOf((x, y, z) => (setOf(x, y, z) as string[]).slice(0, 5)),
    saved: mapOf(fields(prefer, { at: max })),
    anchors: mapOf((_x, y, z) => (num((y as Obj).at) >= num((z as Obj).at) ? y : z)),
    palace: fields(prefer, { best: max, walks: add, images: mapOf(text) }),
  };
  const out = fields(prefer, rules)(base, l, r) as unknown as Progress;
  // Nenhuma tela apaga anotações. Se uma falta num dos lados, foi uma versão antiga que não a entendeu.
  if (out.notes) {
    const have = new Set(out.notes.map((n) => n.id));
    out.notes = [...out.notes, ...[...(l.notes ?? []), ...(r.notes ?? [])].filter((n) => !have.has(n.id) && have.add(n.id))].sort((x, y) => x.at - y.at);
  }

  // Do aparelho: pausas de áudio/microfone e claro/escuro não viajam.
  out.pauses = l.pauses;
  out.settings = { ...out.settings, appearance: l.settings.appearance };
  // Sequência: conta de novo com os dias dos dois aparelhos.
  const later = (l.lastStudyDay ?? '') >= (r.lastStudyDay ?? '') ? l : r;
  const tie = l.lastStudyDay === r.lastStudyDay ? Math.max(l.streak, r.streak) : later.streak;
  out.lastStudyDay = later.lastStudyDay;
  out.streak = Math.max(tie, streakFrom(out.history, later.lastStudyDay));
  out.bestStreak = Math.max(out.bestStreak, out.streak);
  return plain(normalizeProgress(out));
}

function mergeRoute(base: Route | undefined, local: Route | undefined, remote: Route | undefined, prefer: 'local' | 'remote'): Route | undefined {
  // Rotas diferentes: vale a que começou por último.
  return three(base, local, remote, (b, l, r) => {
    const [x, y] = [l as Route, r as Route];
    if (x.startedAt !== y.startedAt) return x.startedAt > y.startedAt ? x : y;
    return deep(prefer)(b, l, r);
  }) as Route | undefined;
}

/** Junta dois salvamentos completos. Módulo que só existe de um lado entra inteiro. */
export function mergeSaves(base: SaveData | null, local: SaveData, remote: SaveData): SaveData {
  const prefer = base ? 'local' : 'remote';
  const out: SaveData = { ...mergeNewer(base, local, remote, deep(prefer)), app: 'alexandria', v: 1, at: Math.max(local.at, remote.at), modules: {} };
  for (const key of new Set([...Object.keys(local.modules), ...Object.keys(remote.modules)])) {
    const l = local.modules[key] as Partial<Progress> | undefined;
    const r = remote.modules[key] as Partial<Progress> | undefined;
    const b = base?.modules[key] as Partial<Progress> | undefined;
    // Módulo que esta versão não conhece: junta campo a campo, sem completar nem corrigir nada.
    out.modules[key] = !l || !r ? (l ?? r) : isKnownModule(key) ? mergeProgress(b ?? null, l, r) : three(b, l, r, deep(prefer));
  }
  // Rota que sumiu de um lado só some de verdade se o outro não mexeu nela.
  const route = mergeRoute(base?.route, local.route, remote.route, prefer);
  if (route) out.route = route;
  // Claro/escuro é de cada aparelho.
  if (local.appearance) out.appearance = local.appearance;
  return out;
}

/** O mesmo progresso, sem olhar data, pausas nem aparência (que são de cada aparelho). */
export function sameProgress(a: SaveData, b: SaveData): boolean {
  const view = (s: SaveData) => ({
    route: s.route ? plain(s.route) : undefined,
    newer: newerFields(s),
    modules: Object.fromEntries(Object.entries(s.modules).map(([k, p]) => {
      if (!isKnownModule(k)) return [k, p];
      const n = plain(normalizeProgress(p as Partial<Progress>)) as unknown as Obj;
      return [k, { ...n, pauses: undefined, settings: { ...(n.settings as Obj), appearance: undefined } }];
    })),
  });
  return same(view(a), view(b));
}
