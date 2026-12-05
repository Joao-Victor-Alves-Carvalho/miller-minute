import type { Item } from '../data/types';
import { addPalaceNoteSteps } from './memory';
import type { Progress } from './progress';

export interface Note {
  id: string;
  text: string;
  at: number;
  status: 'nova' | 'processada' | 'arquivada';
}

export function normalizeNotes(value: unknown): Note[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((note): note is Note =>
    note != null && typeof note.id === 'string' && typeof note.text === 'string' &&
    Number.isFinite(note.at) && ['nova', 'processada', 'arquivada'].includes(note.status),
  );
}

export function newNotes(notes: readonly Note[] = []): Note[] {
  return notes.filter((note) => note.status === 'nova');
}

export function appendNote(
  notes: readonly Note[] = [], id: string, text: string, at: number,
): Note[] {
  const clean = text.trim();
  if (!clean || notes.some((note) => note.id === id)) return [...notes];
  return [...notes, { id, text: clean, at, status: 'nova' }];
}

/** O service worker entrega o texto compartilhado no fragmento local da URL. */
export function sharedNote(hash: string): string | null {
  return new URLSearchParams(hash.replace(/^#/, '')).get('anotar');
}

export function nextNote(notes: readonly Note[] | undefined, later: readonly string[]): Note | undefined {
  const inbox = newNotes(notes);
  return inbox.find((note) => !later.includes(note.id));
}

export function archiveNote(progress: Progress, id: string): Progress {
  return setNoteStatus(progress, id, 'arquivada');
}

function setNoteStatus(progress: Progress, id: string, status: Note['status']): Progress {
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
    id: noteCardId(note.id, index), en, pt, pos: 'frase',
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
