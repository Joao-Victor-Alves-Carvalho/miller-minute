import { phraseKey, type PhrasePair } from './phraseNeeds';
import { addCustomItems, customId, type Progress } from './progress';
import type { Pack } from '../data/types';

interface SourceLine {
  number: number;
  raw: string;
}

export type NotebookLine =
  | (SourceLine & { status: 'invalid' })
  | (SourceLine & PhrasePair & { status: 'ready' | 'duplicate' });

export function previewNotebook(text: string, packs: readonly Pack[], progress: Progress): NotebookLine[] {
  const knownPhrases = new Set([
    ...packs.flatMap((pack) => pack.items.flatMap((item) => [phraseKey(item.en), ...(item.ex ? [phraseKey(item.ex)] : [])])),
    ...progress.custom.map((item) => phraseKey(item.en)),
  ]);
  const knownIds = new Set(progress.custom.map((item) => item.id));
  return text.split(/\r?\n/).flatMap((raw, index): NotebookLine[] => {
    if (!raw.trim()) return [];
    const base = { number: index + 1, raw };
    const separator = /\t|=| +[-] +/.exec(raw);
    if (!separator) return [{ ...base, status: 'invalid' }];
    const en = raw.slice(0, separator.index).trim();
    const pt = raw.slice(separator.index + separator[0].length).trim();
    if (!en || !pt) return [{ ...base, status: 'invalid' }];
    const key = phraseKey(en);
    const id = customId(en);
    if (knownPhrases.has(key) || knownIds.has(id)) return [{ ...base, en, pt, status: 'duplicate' }];
    knownPhrases.add(key);
    knownIds.add(id);
    return [{ ...base, en, pt, status: 'ready' }];
  });
}

export function importNotebook(progress: Progress, text: string, packs: readonly Pack[], now: number): Progress {
  const fresh = previewNotebook(text, packs, progress).flatMap((line) => line.status === 'ready' ? [line] : []);
  return addCustomItems(progress, fresh, now);
}
