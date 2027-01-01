import { AiError, loadAiConfig, makeCaller, type AiCaller } from './ai';
import { experimentEnabled } from './beta';
import { applySave, collectSave, hasProgress, parseSave, takeSnapshot, type SaveData } from './saves';
import { mergeSaves, sameProgress } from './syncMerge';

/**
 * Sincronização entre aparelhos (beta), pelo mesmo servidor da cópia na nuvem.
 *
 * O servidor guarda UM estado com número de revisão e só aceita gravar em cima da revisão que o
 * aparelho leu (senão devolve conflito, e o aparelho lê e junta de novo). Cada envio tem um id: se a
 * resposta se perder ou o app fechar no meio, o próximo encontro reconhece o envio e não conta duas
 * vezes. Com um módulo aberto, o progresso está na memória do App: aí só ENVIA; o que veio do outro
 * aparelho entra ao voltar para a central.
 */
const MARK_KEY = 'alexandria:sync-mark';
const LAST_KEY = 'alexandria:sync-last';
const MAX_TRIES = 4;
const KEEP_ATTEMPTS = 6;

export interface Attempt {
  id: string;
  /** O que havia no aparelho e o que resultou da junção. */
  local: SaveData;
  merged: SaveData;
}

export interface SyncState {
  /** Marca gravada junto com o progresso: se ele sumiu (navegador limpo), a base não vale mais. */
  mark: string;
  rev: number;
  base: SaveData | null;
  attempts: Attempt[];
}

export type Remote = { rev: number; ids: string[]; data?: SaveData };

export interface SyncDeps {
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  load(): Promise<SyncState | null>;
  store(state: SyncState): Promise<void>;
  /** Lê o estado do servidor (`data` ausente = ainda não há nada, ou nada mudou desde `rev`). */
  pull(rev: number): Promise<Remote>;
  /** Grava em cima de `rev`; null = outro aparelho gravou antes. */
  push(rev: number, id: string, data: SaveData): Promise<number | null>;
  /** Há um módulo aberto (progresso na memória)? */
  busy(): boolean;
  /** Antes de trazer novidades para o aparelho (salvamento automático). */
  beforeApply?(): Promise<void>;
  now(): number;
  id(): string;
}

export type SyncResult = 'applied' | 'sent' | 'same' | 'empty';

/** Uma rodada completa: ler, juntar, enviar e aplicar. */
export async function syncOnce(deps: SyncDeps): Promise<SyncResult> {
  for (let i = 0; i < MAX_TRIES; i++) {
    const saved = await deps.load();
    const mark = deps.storage.getItem(MARK_KEY);
    let state: SyncState = { mark: '', rev: 0, base: null, attempts: [] };
    if (saved && mark) {
      const applied = saved.attempts.find((a) => a.id === mark);
      if (applied) state = { ...saved, mark, base: applied.merged, attempts: [] };
      else if (saved.mark === mark) state = saved;
    }

    const raw = collectSave(deps.storage, deps.now());
    const remote = await deps.pull(state.base ? state.rev : 0);
    let base = state.base;
    let local = raw;
    // Envio anterior que chegou ao servidor sem este aparelho terminar a rodada.
    const landed = [...state.attempts].reverse().find((a) => remote.ids.includes(a.id));
    if (landed) {
      local = mergeSaves(landed.local, raw, landed.merged);
      base = landed.merged;
    }
    const theirs = remote.data ?? (remote.rev > 0 && remote.rev === state.rev ? state.base : null);
    if (remote.rev > 0 && !theirs) throw new Error('O servidor não devolveu o progresso.');
    if (!theirs && !hasProgress(raw)) return 'empty';

    const merged = theirs ? mergeSaves(base, local, theirs) : local;
    const attempt: Attempt = { id: deps.id(), local: raw, merged };
    // O primeiro encontro ainda não tem marca: grava uma para o próximo saber que a base é deste progresso.
    const nextMark = state.mark || `inicio-${attempt.id}`;
    if (!state.mark) deps.storage.setItem(MARK_KEY, nextMark);
    // Guarda o que chegou e tudo o que veio depois (um envio atrasado ainda pode chegar).
    const open = [...state.attempts.slice(landed ? state.attempts.indexOf(landed) : 0), attempt];
    const attempts = open.length > KEEP_ATTEMPTS ? [open[0] as Attempt, ...open.slice(1 - KEEP_ATTEMPTS)] : open;
    const pending: SyncState = { ...state, mark: nextMark, attempts };
    await deps.store(pending);

    let rev = remote.rev;
    const changed = !theirs || !sameProgress(merged, theirs);
    if (changed) {
      const next = await deps.push(remote.rev, attempt.id, merged);
      if (next === null) continue;
      rev = next;
    }

    const incoming = !sameProgress(merged, raw);
    if (incoming && !deps.busy()) await deps.beforeApply?.();
    // Com um módulo aberto não mexe no aparelho. O envio que chegou é reconhecido na próxima rodada.
    if (deps.busy()) return changed ? 'sent' : 'same';

    // Daqui até a marca não há espera: progresso e marca mudam juntos.
    const current = collectSave(deps.storage, deps.now());
    const final = sameProgress(current, raw) ? merged : mergeSaves(raw, current, merged);
    if (!sameProgress(final, current)) applySave(final, deps.storage);
    deps.storage.setItem(MARK_KEY, attempt.id);
    await deps.store({ mark: attempt.id, rev, base: merged, attempts: [] });
    return incoming ? 'applied' : changed ? 'sent' : 'same';
  }
  throw new Error('Outro aparelho está sincronizando agora. Tente de novo em instantes.');
}

// ---------- Estado guardado no aparelho (IndexedDB) ----------

function db<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('alexandria-sync', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('state');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('state', mode);
      const req = fn(tx.objectStore('state'));
      tx.oncomplete = () => {
        open.result.close();
        resolve(req.result);
      };
      tx.onerror = tx.onabort = () => {
        open.result.close();
        reject(tx.error);
      };
    };
  });
}

/** Lê a resposta do servidor (exportado para os testes). */
export function readRemote(res: Record<string, unknown>, now: number): Remote {
  if (typeof res.rev !== 'number') throw new Error('O servidor ainda não tem a sincronização. Publique o servidor de novo.');
  const ids = Array.isArray(res.ids) ? res.ids.filter((id): id is string => typeof id === 'string') : [];
  if (typeof res.data !== 'string') return { rev: res.rev, ids };
  const parsed = parseSave(res.data, now);
  if (!parsed.ok) throw new Error(parsed.error);
  return { rev: res.rev, ids, data: parsed.data };
}

function browserDeps(call: AiCaller): SyncDeps {
  return {
    storage: localStorage,
    load: async () => (await db<SyncState | undefined>('readonly', (s) => s.get('state') as IDBRequest<SyncState | undefined>)) ?? null,
    store: async (state) => void (await db('readwrite', (s) => s.put(state, 'state'))),
    pull: async (rev) => readRemote(await call('/backup/sync-get', { rev }), Date.now()),
    push: async (rev, id, data) => {
      const res = await call('/backup/sync-put', { rev, id, at: data.at, data: JSON.stringify(data) });
      if (res.conflict === true) return null;
      if (typeof res.rev !== 'number') throw new Error('O servidor não confirmou o envio.');
      return res.rev;
    },
    busy: () => moduleOpen,
    beforeApply: () => takeSnapshot('antes de sincronizar'),
    now: Date.now,
    id: () => crypto.randomUUID(),
  };
}

// ---------- Quando sincronizar ----------

let moduleOpen = false;
let running: Promise<void> | null = null;
let again = false;
let error: string | null = null;
const listeners = new Set<(applied: boolean) => void>();

export function syncAvailable(): boolean {
  return experimentEnabled('sync') && loadAiConfig() !== null && typeof indexedDB !== 'undefined';
}

export interface SyncStatus {
  running: boolean;
  error: string | null;
  last: number | null;
}

export function syncStatus(): SyncStatus {
  let last: number | null = null;
  try {
    last = Number(localStorage.getItem(LAST_KEY)) || null;
  } catch {
    // sem armazenamento
  }
  return { running: running !== null, error, last };
}

/** Avisa quando o estado muda; `applied` = chegou progresso do outro aparelho. */
export function onSync(fn: (applied: boolean) => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
const emit = (applied = false) => listeners.forEach((fn) => fn(applied));

/** Uma aba por vez: as abas dividem o estado da sincronização. Se outra já está cuidando disso, não faz nada. */
function oneTab(round: () => Promise<SyncResult>): Promise<SyncResult> {
  if (!navigator.locks) return round();
  return navigator.locks.request('alexandria-sync', { ifAvailable: true }, (lock) => (lock ? round() : 'empty' as const));
}

/** Sincroniza agora (uma rodada por vez; pedido no meio de outra roda em seguida). */
export function syncNow(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  const cfg = loadAiConfig();
  if (!cfg || !syncAvailable()) return Promise.resolve();
  if (navigator.onLine === false) return Promise.resolve();
  running = (async () => {
    let applied = false;
    try {
      const result = await oneTab(() => syncOnce(browserDeps(makeCaller(cfg))));
      applied = result === 'applied';
      error = null;
      if (result !== 'empty') localStorage.setItem(LAST_KEY, String(Date.now()));
    } catch (err) {
      // Sem internet é normal (metrô): tenta de novo quando ela voltar.
      error = err instanceof AiError && err.kind === 'offline' && navigator.onLine === false ? null : err instanceof Error ? err.message : 'Não consegui sincronizar.';
    }
    running = null;
    emit(applied);
    if (again) {
      again = false;
      void syncNow();
    }
  })();
  emit();
  return running;
}

/** A central avisa ao abrir e ao fechar um módulo. Ao fechar, sincroniza. */
export function setModuleOpen(open: boolean): void {
  if (moduleOpen === open) return;
  moduleOpen = open;
  if (!open) void syncNow();
}

const EVERY_MS = 5 * 60_000;

/** Liga os gatilhos: ao abrir, ao voltar para o app, ao sair dele, com a internet de volta e a cada 5 minutos em uso. */
export function installSync(): void {
  void syncNow();
  window.addEventListener('online', () => void syncNow());
  document.addEventListener('visibilitychange', () => void syncNow());
  setInterval(() => {
    if (document.visibilityState === 'visible') void syncNow();
  }, EVERY_MS);
}
