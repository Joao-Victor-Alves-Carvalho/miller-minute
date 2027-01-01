import type { ContentKind, ContentRef } from './links';
import type { Progress } from './progress';

/**
 * Guardados: conteúdos marcados para rever depois. Ficam no progresso do módulo (campo `saved`), então
 * entram nas cópias, na junção entre abas e na sincronização sem regra especial de armazenamento.
 * Guardar é um lembrete: não cria cartão nem mexe na revisão espaçada.
 */
export interface SavedMark {
  at: number;
}
export type SavedMarks = Record<string, SavedMark>;

const keyOf = (ref: Pick<ContentRef, 'kind' | 'id'>) => `${ref.kind}:${ref.id}`;

/** Campos de versões mais novas passam intactos. Ausente continua ausente. */
export function normalizeSaved(value: unknown): SavedMarks | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return Object.fromEntries(Object.entries(value as Record<string, Partial<SavedMark> | null>).filter(
    (entry): entry is [string, SavedMark] => Number.isFinite(entry[1]?.at) && entry[0].includes(':'),
  ));
}

export const isSaved = (p: Progress, ref: ContentRef): boolean => Object.hasOwn(p.saved ?? {}, keyOf(ref));

export function setSaved(p: Progress, ref: ContentRef, on: boolean, now: number): Progress {
  if (isSaved(p, ref) === on) return p;
  const { [keyOf(ref)]: _old, ...rest } = p.saved ?? {};
  return { ...p, saved: on ? { ...rest, [keyOf(ref)]: { at: now } } : rest };
}

/** Os guardados de um módulo, do mais antigo para o mais novo (o que espera há mais tempo primeiro). */
export function savedRefs(module: string, p: Progress): (ContentRef & { at: number })[] {
  return Object.entries(p.saved ?? {})
    .map(([key, { at }]) => ({ kind: key.slice(0, key.indexOf(':')) as ContentKind, module, id: key.slice(key.indexOf(':') + 1), at }))
    .sort((a, b) => a.at - b.at);
}
