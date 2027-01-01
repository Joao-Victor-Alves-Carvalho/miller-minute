import { hasTranslation } from './translationScripts';
import { modules } from '../data/modules';
import { writeProgress } from './progressStore';
import { isNewerModule, newerFields, readNewer, tooNew, writeNewer } from './saveFormat';
import { normalizeProgress, type Progress } from './progress';
import { isMastered } from './srs';
import { normalizeRoute, ROUTE_KEY, type Route } from './route';

/**
 * Salvamentos da Alexandria (todos os módulos de uma vez).
 * - Automáticos: fotos do progresso guardadas no próprio celular (IndexedDB), ao abrir o app, ao
 *   terminar uma viagem e ao sair. Protegem contra erro de atualização ou dado corrompido.
 * - Cópia fora do celular: um arquivo para guardar no Drive, no WhatsApp ou em Arquivos. É o único
 *   que sobrevive se o app for removido ou os dados do navegador forem apagados.
 */
export interface SaveData {
  app: 'alexandria';
  v: 1;
  at: number;
  /** Progresso de cada módulo, pela chave de armazenamento. */
  modules: Record<string, unknown>;
  appearance?: string;
  /** Rota de 4 semanas (central, fora dos módulos). */
  route?: Route;
}

export interface Snapshot {
  id?: number;
  at: number;
  reason: string;
  data: SaveData;
}

const APPEARANCE_KEY = 'miller-hub:appearance';
export const LAST_EXPORT_KEY = 'alexandria:last-export';
const KNOWN_KEYS = new Set(modules.map((m) => m.storageKey));

function readRoute(raw: unknown): Route | null {
  try {
    return normalizeRoute(typeof raw === 'string' ? JSON.parse(raw) : raw);
  } catch {
    return null;
  }
}

/** Junta o progresso guardado de todos os módulos. */
export function collectSave(storage: Pick<Storage, 'getItem'>, now: number): SaveData {
  const newer = readNewer(storage);
  const data: SaveData = { ...newer.fields, app: 'alexandria', v: 1, at: now, modules: {} };
  for (const key of new Set([...KNOWN_KEYS, ...newer.modules])) {
    const raw = storage.getItem(key);
    if (!raw) continue;
    try {
      data.modules[key] = JSON.parse(raw);
    } catch {
      // dado ilegível: fica de fora (não sobrescreve nada)
    }
  }
  const appearance = storage.getItem(APPEARANCE_KEY);
  if (appearance) data.appearance = appearance;
  const route = readRoute(storage.getItem(ROUTE_KEY));
  if (route) data.route = route;
  return data;
}

function asProgress(value: unknown): Progress | null {
  if (!value || typeof value !== 'object') return null;
  const obj = value as Record<string, unknown>;
  if (typeof obj.cards !== 'object' || obj.cards === null) return null;
  return normalizeProgress(obj as Partial<Progress>);
}

export interface ModuleSummary {
  id: string;
  area: string;
  seen: number;
  mastered: number;
  cases: number;
  notes?: number;
  ownCards?: number;
  writing?: number;
  translationScripts?: number;
  lyrics?: number;
  saved?: number;
}

/** Quanto tem em cada módulo (para conferir antes de restaurar). */
export function summarizeSave(data: SaveData): ModuleSummary[] {
  const out: ModuleSummary[] = [];
  for (const m of modules) {
    const p = asProgress(data.modules[m.storageKey]);
    if (!p) continue;
    const cards = Object.values(p.cards);
    const cases = Object.keys(p.cases).length;
    const notes = p.notes?.length ?? 0;
    const ownCards = p.custom.length;
    const writing = Object.values(p.writing ?? {}).filter((day) => day.notebook || day.text?.trim()).length;
    const translationScripts = Object.values(p.translationDrafts ?? {}).filter(hasTranslation).length;
    const lyrics = p.lyrics?.length ?? 0;
    const saved = Object.keys(p.saved ?? {}).length;
    if (cards.length === 0 && p.totalAnswers === 0 && cases === 0 && notes === 0 && ownCards === 0 && writing === 0 && translationScripts === 0 && lyrics === 0 && saved === 0) continue;
    out.push({
      id: m.id,
      area: m.area,
      seen: cards.length,
      mastered: cards.filter((c) => isMastered(c)).length,
      cases,
      ...(notes > 0 ? { notes } : {}),
      ...(ownCards > 0 ? { ownCards } : {}),
      ...(writing > 0 ? { writing } : {}),
      ...(translationScripts > 0 ? { translationScripts } : {}),
      ...(lyrics > 0 ? { lyrics } : {}),
      ...(saved > 0 ? { saved } : {}),
    });
  }
  return out;
}

export function describeSave(data: SaveData): string {
  const s = summarizeSave(data);
  const route = data.route && !data.route.endedAt ? `Rota de 4 semanas: ${modules.find((m) => m.id === data.route?.main)?.area ?? ''}` : '';
  if (s.length === 0) return route || 'sem progresso';
  return [...s.map((m) => {
    const cards = (!m.cases && !m.notes && !m.ownCards && !m.writing && !m.translationScripts && !m.lyrics && !m.saved) || m.seen > 0 ? `${m.seen} ${m.seen === 1 ? 'palavra' : 'palavras'}` : '';
    const cases = m.cases ? `${m.cases} ${m.cases === 1 ? 'caso' : 'casos'}` : '';
    const notes = m.notes ? `${m.notes} ${m.notes === 1 ? 'anotação' : 'anotações'}` : '';
    const ownCards = m.ownCards ? `${m.ownCards} ${m.ownCards === 1 ? 'cartão próprio' : 'cartões próprios'}` : '';
    const writing = m.writing ? `${m.writing} ${m.writing === 1 ? 'desafio de escrita' : 'desafios de escrita'}` : '';
    const scripts = m.translationScripts ? `${m.translationScripts} ${m.translationScripts === 1 ? 'roteiro praticado' : 'roteiros praticados'}` : '';
    const lyrics = m.lyrics ? `${m.lyrics} ${m.lyrics === 1 ? 'letra' : 'letras'}` : '';
    const saved = m.saved ? `${m.saved} ${m.saved === 1 ? 'guardado' : 'guardados'}` : '';
    return `${m.area}: ${[cards, cases, notes, ownCards, writing, scripts, lyrics, saved].filter(Boolean).join(', ')}`;
  }), route].filter(Boolean).join(' · ');
}

/** Tem algum progresso para salvar? */
export function hasProgress(data: SaveData): boolean {
  return summarizeSave(data).length > 0 || !!data.route;
}

const NEWER_FILE = { ok: false, error: 'Esse progresso é de uma versão mais nova da Alexandria. Atualize o app neste aparelho e tente de novo.' } as const;

export type ParseResult = { ok: true; data: SaveData } | { ok: false; error: string };

const fromBase64Url = (code: string) => {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/**
 * Lê um arquivo de salvamento. Aceita o completo da Alexandria e também o backup antigo de um
 * módulo só (código "MM1." ou arquivo do Miller Minute), que volta para o inglês.
 */
export function parseSave(text: string, now: number): ParseResult {
  const t = text.trim();
  let value: unknown;
  try {
    value = t.startsWith('MM1.') ? JSON.parse(fromBase64Url(t.slice(4))) : JSON.parse(t);
  } catch {
    return { ok: false, error: 'Não consegui ler esse arquivo. Escolha o arquivo de salvamento da Alexandria (.json).' };
  }
  if (!value || typeof value !== 'object') return { ok: false, error: 'O arquivo está vazio ou corrompido.' };
  const obj = value as Record<string, unknown>;
  if (obj.app === 'alexandria' && obj.modules && typeof obj.modules === 'object') {
    if (tooNew(obj.v)) return NEWER_FILE;
    const mods: Record<string, unknown> = {};
    for (const [key, p] of Object.entries(obj.modules as Record<string, unknown>)) {
      if (!KNOWN_KEYS.has(key)) {
        if (isNewerModule(key, p)) mods[key] = p;
        continue;
      }
      if (p && typeof p === 'object' && tooNew((p as { version?: unknown }).version)) return NEWER_FILE;
      if (asProgress(p)) mods[key] = p;
    }
    const data: SaveData = { ...newerFields(obj), app: 'alexandria', v: 1, at: typeof obj.at === 'number' ? obj.at : now, modules: mods };
    if (typeof obj.appearance === 'string') data.appearance = obj.appearance;
    const route = readRoute(obj.route);
    if (route) data.route = route;
    return { ok: true, data };
  }
  const single = obj.app === 'miller-minute' ? obj.progress : obj;
  if (asProgress(single)) return { ok: true, data: { app: 'alexandria', v: 1, at: now, modules: { 'loop-english:v1': single } } };
  return { ok: false, error: 'Isso não parece um salvamento da Alexandria.' };
}

/** Grava um salvamento no aparelho (só os módulos que ele tem; os outros ficam como estão). Tudo ou nada. */
export function applySave(data: SaveData, target: Pick<Storage, 'setItem'> & Partial<Pick<Storage, 'getItem'>>): void {
  const storage = { getItem: (k: string) => target.getItem?.(k) ?? null, setItem: (k: string, v: string) => target.setItem(k, v) };
  const undo: [string, string][] = [];
  const keep = (key: string) => {
    const before = storage.getItem(key);
    if (before !== null) undo.push([key, before]);
  };
  try {
    // Primeiro o que esta versão não conhece: assim já fica na lista das próximas cópias.
    writeNewer(storage, data);
    for (const [key, p] of Object.entries(data.modules)) {
      if (KNOWN_KEYS.has(key) ? !asProgress(p) : !isNewerModule(key, p)) continue;
      keep(key);
      writeProgress(storage, key, JSON.stringify(p));
    }
    if (data.appearance) {
      keep(APPEARANCE_KEY);
      storage.setItem(APPEARANCE_KEY, data.appearance);
    }
    if (data.route) {
      keep(ROUTE_KEY);
      storage.setItem(ROUTE_KEY, JSON.stringify(data.route));
    }
  } catch (error) {
    // Não coube tudo: volta ao que era, em vez de deixar metade de cada.
    for (const [key, before] of undo.reverse()) {
      try {
        if (KNOWN_KEYS.has(key)) writeProgress(storage, key, before);
        else storage.setItem(key, before);
      } catch {
        // segue desfazendo o resto
      }
    }
    throw error;
  }
}

const DAY = 86_400_000;

/**
 * Quais salvamentos automáticos manter: os 10 mais recentes e, além deles, o último de cada dia
 * dos últimos 30 dias. Devolve os ids para apagar.
 */
export function snapshotsToDrop(list: readonly Snapshot[], now: number): number[] {
  const sorted = [...list].sort((a, b) => b.at - a.at);
  const keep = new Set<Snapshot>(sorted.slice(0, 10));
  const days = new Set<number>();
  for (const s of sorted) {
    if (now - s.at > 30 * DAY) continue;
    const day = Math.floor(s.at / DAY);
    if (!days.has(day)) {
      days.add(day);
      keep.add(s);
    }
  }
  return sorted.filter((s) => !keep.has(s) && s.id !== undefined).map((s) => s.id as number);
}

/** Mesmo conteúdo do último salvamento (para não guardar repetido). */
export function sameContent(a: SaveData, b: SaveData): boolean {
  return JSON.stringify(a.modules) === JSON.stringify(b.modules) && JSON.stringify(newerFields(a)) === JSON.stringify(newerFields(b)) && JSON.stringify(a.route ?? null) === JSON.stringify(b.route ?? null);
}

/** Dias desde a última cópia fora do celular (null = nunca). */
export function daysSinceExport(lastExport: number | null, now: number): number | null {
  return lastExport ? Math.floor((now - lastExport) / DAY) : null;
}

// ---------- IndexedDB (salvamentos automáticos) ----------

const DB = 'alexandria-saves';
const STORE = 'snapshots';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
        tx.oncomplete = () => db.close();
      }),
  );
}

export function listSnapshots(): Promise<Snapshot[]> {
  if (typeof indexedDB === 'undefined') return Promise.resolve([]);
  return run<Snapshot[]>('readonly', (s) => s.getAll() as IDBRequest<Snapshot[]>)
    .then((list) => list.sort((a, b) => b.at - a.at))
    .catch(() => []);
}

/** Tira uma foto do progresso agora (se mudou desde a última). */
export async function takeSnapshot(reason: string): Promise<void> {
  if (typeof indexedDB === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    const now = Date.now();
    const data = collectSave(localStorage, now);
    if (!hasProgress(data)) return;
    const list = await listSnapshots();
    const last = list[0];
    if (last && sameContent(last.data, data)) return;
    await run('readwrite', (s) => s.add({ at: now, reason, data }));
    for (const id of snapshotsToDrop(await listSnapshots(), now)) await run('readwrite', (s) => s.delete(id));
    // Cópia na nuvem (se o servidor estiver configurado; no máximo a cada 6 horas).
    void import('./cloud').then((c) => c.maybeCloudBackup()).catch(() => undefined);
  } catch {
    // sem IndexedDB (aba anônima): segue sem salvamento automático
  }
}

const VERSION_KEY = 'alexandria:version';
let lastLeave = 0;

/** Liga os salvamentos automáticos: ao abrir (e antes de cada versão nova) e ao sair do app. */
export function installAutoSaves(version: string): void {
  if (typeof window === 'undefined') return;
  let before: string | null = null;
  try {
    before = localStorage.getItem(VERSION_KEY);
    localStorage.setItem(VERSION_KEY, version);
  } catch {
    // ignora
  }
  void takeSnapshot(before && before !== version ? `antes da versão ${version}` : 'ao abrir o app');
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden' || Date.now() - lastLeave < 5 * 60_000) return;
    lastLeave = Date.now();
    void takeSnapshot('ao sair do app');
  });
}
