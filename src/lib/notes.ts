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
