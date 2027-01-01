import { modules } from '../data/modules';

/**
 * Convivência entre versões: o que um aparelho mais novo mandou e esta versão não conhece fica
 * guardado, vai nas cópias e volta na sincronização, sem ser mostrado nem alterado.
 * Formato incompatível (número de versão maior) é recusado inteiro: nada é lido pela metade.
 */
const NEWER_KEY = 'alexandria:versao-nova';
const FORMAT = 1;
const FIELDS = new Set(['app', 'v', 'at', 'modules', 'appearance', 'route']);
const KNOWN = new Set(modules.map((m) => m.storageKey));

type Obj = Record<string, unknown>;

export const tooNew = (version: unknown): boolean => typeof version === 'number' && version > FORMAT;
export const isKnownModule = (key: string): boolean => KNOWN.has(key);

/** Chave com a cara de um módulo publicado depois desta versão (nada de chaves quaisquer do navegador). */
export function isNewerModule(key: string, value: unknown): boolean {
  return !KNOWN.has(key) && /^miller-hub:[a-z0-9-]{1,40}:v\d{1,3}$/.test(key) && !!value && typeof value === 'object' && !Array.isArray(value);
}

/** Campos gerais do salvamento que esta versão não conhece. */
export function newerFields(data: object): Obj {
  return Object.fromEntries(Object.entries(data).filter(([k, v]) => !FIELDS.has(k) && k !== '__proto__' && v !== undefined));
}

/** O que há guardado de versões mais novas: campos gerais e as chaves dos módulos. */
export function readNewer(storage: Pick<Storage, 'getItem'>): { fields: Obj; modules: string[] } {
  try {
    const v = JSON.parse(storage.getItem(NEWER_KEY) ?? '{}') as { fields?: unknown; modules?: unknown };
    return {
      fields: v.fields && typeof v.fields === 'object' ? newerFields(v.fields) : {},
      modules: Array.isArray(v.modules) ? v.modules.filter((k): k is string => typeof k === 'string' && isNewerModule(k, {})) : [],
    };
  } catch {
    return { fields: {}, modules: [] };
  }
}

export function writeNewer(storage: Pick<Storage, 'getItem' | 'setItem'>, data: { modules: Obj }): void {
  const old = readNewer(storage);
  const next = {
    fields: { ...old.fields, ...newerFields(data) },
    modules: [...new Set([...old.modules, ...Object.entries(data.modules).filter(([k, v]) => isNewerModule(k, v)).map(([k]) => k)])],
  };
  if (Object.keys(next.fields).length + next.modules.length > 0) storage.setItem(NEWER_KEY, JSON.stringify(next));
}

/** Junta os campos gerais desconhecidos. Faltar num lado não é apagar: uma versão antiga não os envia. */
export function mergeNewer(base: object | null, local: object, remote: object, resolve: (b: unknown, l: unknown, r: unknown) => unknown): Obj {
  const [b, l, r] = [newerFields(base ?? {}), newerFields(local), newerFields(remote)];
  const text = JSON.stringify;
  return Object.fromEntries([...new Set([...Object.keys(l), ...Object.keys(r)])].map((k) => {
    if (!(k in r) || text(r[k]) === text(b[k])) return [k, l[k] ?? r[k]];
    if (!(k in l) || text(l[k]) === text(b[k])) return [k, r[k]];
    return [k, resolve(b[k], l[k], r[k])];
  }));
}
