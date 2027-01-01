import type { Item } from '../data/types';
import { addPalaceNoteSteps } from './memory';
import { dayKey, grade, newCard } from './srs';
import type { Progress } from './progress';

export type NoteKind = 'note' | 'phrase';

export interface Note {
  id: string;
  text: string;
  at: number;
  /** Uma versão mais nova pode gravar outras situações: a anotação fica guardada, fora da caixa de entrada. */
  status: 'nova' | 'processada' | 'arquivada';
  kind?: NoteKind;
}

export function normalizeNotes(value: unknown): Note[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((note): note is Note =>
    note != null && typeof note.id === 'string' && typeof note.text === 'string' &&
    Number.isFinite(note.at) && typeof note.status === 'string',
  );
}

export function newNotes(notes: readonly Note[] = [], kind: NoteKind = 'note'): Note[] {
  return notes.filter((note) => note.status === 'nova' && (note.kind ?? 'note') === kind);
}

export function appendNote(
  notes: readonly Note[] = [], id: string, text: string, at: number, kind: NoteKind = 'note',
): Note[] {
  const clean = text.trim();
  if (!clean || notes.some((note) => note.id === id)) return [...notes];
  return [...notes, { id, text: clean, at, status: 'nova', ...(kind === 'phrase' && { kind }) }];
}

/** O service worker entrega o texto compartilhado no fragmento local da URL. */
export function sharedNote(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get('anotar');
}

export function nextNote(notes: readonly Note[] | undefined, later: readonly string[], kind: NoteKind = 'note', first?: string): Note | undefined {
  const inbox = newNotes(notes, kind);
  const waiting = inbox.filter((note) => !later.includes(note.id));
  return waiting.find((note) => note.id === first) ?? waiting[0];
}

export function archiveNote(progress: Progress, id: string): Progress {
  return setNoteStatus(progress, id, 'arquivada');
}

export function setNoteStatus(progress: Progress, id: string, status: Note['status']): Progress {
  if (!progress.notes?.some((note) => note.id === id && note.status === 'nova')) return progress;
  return { ...progress, notes: progress.notes.map((note) => note.id === id ? { ...note, status } : note) };
}

export type NoteDraft =
  | { model: 'qa' | 'definition' | 'why'; front: string; back: string }
  | { model: 'steps'; front: string; steps: string; toPalace: boolean; places?: string };

export function noteCardId(noteId: string, index: number): string {
  return `mine:note:${noteId}:${index}`;
}

export function noteCards(note: Note, draft: NoteDraft): Item[] {
  const front = draft.front.trim();
  if (!front) return [];
  const make = (en: string, pt: string, index: number): Item => ({
    id: noteCardId(note.id, index), en, pt, pos: 'frase', noteOrigin: { id: note.id, at: note.at },
  });
  if (draft.model !== 'steps') {
    const back = draft.back.trim();
    return back ? [make(front, back, 0)] : [];
  }
  const steps = draft.steps.split(/\r?\n/).map((step) => step.trim()).filter(Boolean);
  return steps.map((step, index) => make(`${front} · Qual é o passo ${index + 1}?`, step, index));
}

export function processNote(progress: Progress, id: string, draft: NoteDraft): Progress {
  const note = newNotes(progress.notes).find((candidate) => candidate.id === id);
  if (!note) return progress;
  const cards = noteCards(note, draft);
  if (cards.length === 0) return progress;
  const known = new Set(progress.custom.map((item) => item.id));
  const fresh = cards.filter((item) => !known.has(item.id));
  const next = setNoteStatus(progress, id, 'processada');
  return {
    ...next,
    custom: [...next.custom, ...fresh],
    palace: draft.model === 'steps' && draft.toPalace
      ? addPalaceNoteSteps(next.palace, cards, draft.places?.split(/\r?\n/))
      : next.palace,
  };
}

/** Recupera a origem dos cartões criados antes de ela ser guardada explicitamente. */
export function restoreNoteOrigins(items: Item[], notes: readonly Note[] = []): Item[] {
  const byId = new Map(notes.map((note) => [note.id, note]));
  return items.map((item) => {
    if (typeof item?.id !== 'string' || item.noteOrigin || !item.id.startsWith('mine:note:')) return item;
    const note = byId.get(item.id.slice('mine:note:'.length, item.id.lastIndexOf(':')));
    return note ? { ...item, noteOrigin: { id: note.id, at: note.at } } : item;
  });
}

export function noteExcerpt(text: string, length = 220): string {
  const excerpt = text.trim().replace(/\s+/g, ' ');
  return excerpt.length > length ? `${excerpt.slice(0, length).trimEnd()}…` : excerpt;
}

export function usedOnDay(item: Item, now: number): boolean {
  return item.usedAt !== undefined && dayKey(item.usedAt) === dayKey(now);
}

/** Uma revisão pela memória do FSRS, salvo se este mesmo resultado já tiver contado um acerto. */
export function recordNoteUse(progress: Progress, id: string, example: string, now: number, alreadyGraded: boolean): Progress {
  const item = progress.custom.find((candidate) => candidate.id === id);
  if (!item?.noteOrigin || usedOnDay(item, now)) return progress;
  const clean = example.trim();
  const updated = { ...item, usedAt: now, ...(clean && { ex: clean, exPt: undefined }) };
  const cards = alreadyGraded
    ? progress.cards
    : { ...progress.cards, [id]: grade(progress.cards[id] ?? newCard(now), 'good', now) };
  return { ...progress, cards, custom: progress.custom.map((candidate) => candidate.id === id ? updated : candidate) };
}
