import { countByVoice, missingClips, pathOfUrl, type VoiceCount, type VoiceIndexData } from './voiceStatus';

/**
 * Download das vozes gravadas para o aparelho (uso offline), com progresso visível.
 * Os áudios ficam no Cache Storage "alexandria-voices" (o mesmo que o service worker usa),
 * baixados aos poucos e retomando de onde parou na próxima abertura.
 */
export const VOICE_CACHE = 'alexandria-voices';
const INDEX_URL = './voices/index.json';

export type VoicePhase = 'idle' | 'checking' | 'downloading' | 'done' | 'offline' | 'error' | 'unsupported' | 'none';

export interface VoiceState {
  phase: VoicePhase;
  /** Lista de áudios publicada (null = ainda não carregada). */
  index: VoiceIndexData | null;
  counts: VoiceCount[];
  total: number;
  saved: number;
  /** Mensagem do último erro de download. */
  error: string | null;
}

let state: VoiceState = { phase: 'idle', index: null, counts: [], total: 0, saved: 0, error: null };
const listeners = new Set<() => void>();
let running = false;

function set(patch: Partial<VoiceState>): void {
  state = { ...state, ...patch };
  for (const fn of listeners) fn();
}

export function voiceState(): VoiceState {
  return state;
}

export function subscribeVoices(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const abs = (path: string) => new URL(path, document.baseURI).href;

function hasCaches(): boolean {
  return typeof caches !== 'undefined';
}

/** Lista de áudios: da internet (versão mais nova) ou, offline, a guardada. */
export async function fetchVoiceIndex(): Promise<VoiceIndexData | null> {
  const url = abs(INDEX_URL);
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.clone().json()) as { files?: VoiceIndexData };
      if (hasCaches()) await (await caches.open(VOICE_CACHE)).put(url, res);
      return data.files ?? {};
    }
  } catch {
    // offline: tenta a guardada
  }
  try {
    if (!hasCaches()) return null;
    const hit = await (await caches.open(VOICE_CACHE)).match(url);
    if (!hit) return null;
    return ((await hit.json()) as { files?: VoiceIndexData }).files ?? {};
  } catch {
    return null;
  }
}

async function cachedPaths(): Promise<Set<string>> {
  const out = new Set<string>();
  if (!hasCaches()) return out;
  const cache = await caches.open(VOICE_CACHE);
  for (const req of await cache.keys()) {
    const p = pathOfUrl(req.url);
    if (p) out.add(p);
  }
  return out;
}

function summarize(index: VoiceIndexData, cached: ReadonlySet<string>): Pick<VoiceState, 'counts' | 'total' | 'saved'> {
  const counts = countByVoice(index, cached);
  return { counts, total: counts.reduce((n, c) => n + c.total, 0), saved: counts.reduce((n, c) => n + c.saved, 0) };
}

/** Confere o que já está no aparelho e baixa o que falta (4 de cada vez). */
export async function syncVoices(): Promise<void> {
  if (running) return;
  if (!hasCaches()) {
    set({ phase: 'unsupported' });
    return;
  }
  running = true;
  try {
    set({ phase: 'checking', error: null });
    const index = await fetchVoiceIndex();
    if (!index) {
      set({ phase: navigator.onLine ? 'none' : 'offline' });
      return;
    }
    const cached = await cachedPaths();
    set({ index, ...summarize(index, cached) });
    const queue = missingClips(index, cached);
    if (queue.length === 0) {
      set({ phase: 'done' });
      return;
    }
    if (!navigator.onLine) {
      set({ phase: 'offline' });
      return;
    }
    set({ phase: 'downloading' });
    const cache = await caches.open(VOICE_CACHE);
    let failed = 0;
    let lastError: string | null = null;
    const worker = async () => {
      for (let path = queue.shift(); path; path = queue.shift()) {
        if (!navigator.onLine) return;
        try {
          const url = abs(path);
          const res = await fetch(url);
          if (!res.ok) throw new Error(`erro ${res.status}`);
          await cache.put(url, res);
          cached.add(path);
          set(summarize(index, cached));
        } catch (err) {
          failed++;
          lastError = err instanceof Error ? err.message : String(err);
          // Muitas falhas seguidas: para e tenta de novo na próxima abertura.
          if (failed >= 20) queue.length = 0;
        }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    const done = summarize(index, cached);
    set({ ...done, phase: done.saved >= done.total ? 'done' : navigator.onLine ? 'error' : 'offline', error: done.saved >= done.total ? null : lastError });
  } catch (err) {
    set({ phase: 'error', error: err instanceof Error ? err.message : String(err) });
  } finally {
    running = false;
  }
}

/** Retoma o download quando a internet volta (saída do metrô). */
export function installVoiceSync(): void {
  if (typeof window === 'undefined') return;
  void syncVoices();
  window.addEventListener('online', () => void syncVoices());
}
