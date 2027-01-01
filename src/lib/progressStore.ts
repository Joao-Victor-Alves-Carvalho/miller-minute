import { emptyProgress, normalizeProgress, type Progress } from './progress';
import { mergeProgress, same } from './syncMerge';

/**
 * Gravação segura do progresso de um módulo no localStorage.
 *
 * Cada aba mantém o progresso na memória. Antes de gravar, ela lê o que está guardado: se outra aba
 * mudou alguma coisa, junta as duas (mesmas regras da sincronização) em vez de passar por cima.
 * A junção precisa do último estado em comum; por isso cada gravação anota, ao lado do progresso, de
 * quais estados ela veio. Sem essa anotação (versão antiga do app, por exemplo), vale a união.
 */
export type ProgressStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** O armazenamento do aparelho, consultado só na hora do uso (pode estar bloqueado pelo navegador). */
export const deviceStorage: ProgressStorage = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
};

const lineageKey = (key: string) => `alexandria:linhagem:${key}`;
/**
 * A mesma anotação, gravada ANTES do progresso. Entre abas, cada gravação chega separada: a outra podia ler
 * o progresso novo ainda sem a linhagem, tratar como desconhecido e trazer de volta o que foi apagado.
 */
const aheadKey = (key: string) => `${lineageKey(key)}:antes`;
const KEEP_IDS = 200;
/** Estados completos que a aba lembra para usar como base. */
const KEEP_STATES = 8;

/** Assinatura curta de um estado (cyrb53). Lembra as últimas: o mesmo texto é consultado várias vezes por gravação. */
const recent: { raw: string; id: string }[] = [];
function hashOf(raw: string): string {
  const hit = recent.find((r) => r.raw === raw);
  if (hit) return hit.id;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const id = `${(4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)}.${raw.length.toString(36)}`;
  recent.unshift({ raw, id });
  recent.length = Math.min(recent.length, 4);
  return id;
}

/** Estados dos quais `raw` veio, do mais novo ao mais antigo (ele mesmo primeiro). */
function lineageOf(storage: ProgressStorage, key: string, raw: string): string[] {
  const own = hashOf(raw);
  for (const place of [lineageKey(key), aheadKey(key)]) {
    try {
      const list = JSON.parse(storage.getItem(place) ?? '[]') as unknown;
      // Gravação de quem não anota a linhagem: a lista guardada é de outro estado.
      if (Array.isArray(list) && list[0] === own) return list.filter((id): id is string => typeof id === 'string');
    } catch {
      // ilegível: trata como desconhecida
    }
  }
  return [own];
}

/** Grava o texto do progresso e anota de onde ele veio. Lança erro se não couber. */
export function writeProgress(storage: ProgressStorage, key: string, raw: string, parents: readonly string[] = []): void {
  const previous = storage.getItem(key);
  if (previous === raw) return;
  const ids = [...new Set([hashOf(raw), ...(previous === null ? [] : lineageOf(storage, key, previous)), ...parents])];
  const note = (place: string) => {
    try {
      storage.setItem(place, JSON.stringify(ids.slice(0, KEEP_IDS)));
    } catch {
      // sem espaço para a anotação: a próxima junção usa a união, que não perde nada
    }
  };
  note(aheadKey(key));
  storage.setItem(key, raw);
  note(lineageKey(key));
}

const parse = (raw: string): Progress | null => {
  try {
    const value = JSON.parse(raw) as unknown;
    return value && typeof value === 'object' && !Array.isArray(value) ? normalizeProgress(value as Partial<Progress>) : null;
  } catch {
    return null;
  }
};

/** Progresso ilegível: guarda o texto original antes de qualquer gravação por cima. */
function quarantine(storage: ProgressStorage, key: string, raw: string): boolean {
  try {
    storage.setItem(`alexandria:ilegivel:${key}:${hashOf(raw)}`, raw);
    return true;
  } catch {
    return false;
  }
}

/** Mesmo progresso, sem olhar as pausas (que são da aba). */
const alike = (a: Progress, b: Progress) => same({ ...a, pauses: null }, { ...b, pauses: null });

export interface SaveOutcome {
  /** O progresso que vale agora: o mesmo objeto recebido, ou o que resultou da junção. */
  progress: Progress;
  /** false = não coube ou não deu para gravar; o que estava guardado continua lá. */
  saved: boolean;
}

export interface ProgressStore {
  load(): Progress;
  /** Grava (se mudou) juntando com o que outra aba tiver gravado. Também serve para só atualizar. */
  save(local: Progress): SaveOutcome;
  /** O que estava guardado não pôde ser lido ao abrir. */
  readonly damaged: boolean;
}

export function createProgressStore(key: string, storage: ProgressStorage): ProgressStore {
  /** Estados que esta aba leu ou gravou. */
  const known = new Map<string, string>();
  /** O último: o progresso na memória partiu dele. */
  let current: string | null = null;
  let damaged = false;

  const remember = (raw: string) => {
    const id = hashOf(raw);
    known.delete(id);
    known.set(id, raw);
    if (known.size > KEEP_STATES) known.delete(known.keys().next().value as string);
    current = raw;
  };
  const write = (raw: string) => {
    writeProgress(storage, key, raw, current === null ? [] : [hashOf(current)]);
    remember(raw);
  };

  return {
    get damaged() {
      return damaged;
    },
    load() {
      try {
        const raw = storage.getItem(key);
        if (raw === null) return emptyProgress();
        const progress = parse(raw);
        if (progress) remember(raw);
        else damaged = true;
        return progress ?? emptyProgress();
      } catch {
        return emptyProgress();
      }
    },
    save(local) {
      try {
        const text = JSON.stringify(local);
        const raw = storage.getItem(key);
        if (raw === text) {
          remember(raw);
          return { progress: local, saved: true };
        }
        if (raw === null || raw === current) {
          write(text);
          return { progress: local, saved: true };
        }

        // Outra aba gravou desde a última vez.
        const remote = parse(raw);
        if (!remote) {
          damaged = true;
          if (!quarantine(storage, key, raw)) return { progress: local, saved: false };
          write(text);
          return { progress: local, saved: true };
        }
        const ids = lineageOf(storage, key, raw);
        const mine = current === null ? null : hashOf(current);
        // A outra partiu do que esta aba tinha e aqui nada mudou: basta adotar.
        if (mine && text === current && ids.includes(mine)) {
          remember(raw);
          return { progress: remote, saved: true };
        }
        // As duas abas fizeram a mesma junção ao mesmo tempo: não soma de novo.
        if (alike(parse(text) as Progress, remote)) {
          remember(raw);
          return { progress: local, saved: true };
        }
        const common = mine && ids.includes(mine) ? mine : ids.find((id) => known.has(id));
        const merged = mergeProgress(common ? parse(known.get(common) as string) : null, local, remote);
        write(JSON.stringify(merged));
        return { progress: merged, saved: true };
      } catch {
        return { progress: local, saved: false };
      }
    },
  };
}

/** Mudança pontual com o módulo fechado (central): lê, muda e grava de uma vez. */
export function updateStoredProgress(key: string, storage: ProgressStorage, change: (p: Progress) => Progress): boolean {
  const store = createProgressStore(key, storage);
  return store.save(change(store.load())).saved;
}
