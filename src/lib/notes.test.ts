import { describe, expect, it } from 'vitest';
import { appendNote, newNotes, sharedNote } from './notes';
import { normalizeProgress } from './progress';
import { applySave, collectSave, hasProgress, parseSave } from './saves';

describe('captura de anotações', () => {
  it('guarda a nota limpa, ignora texto vazio e mantém os IDs já salvos', () => {
    const notes = appendNote(undefined, 'a', '  linha 1\nlinha 2  ', 1);
    expect(newNotes(notes)).toEqual([{ id: 'a', text: 'linha 1\nlinha 2', at: 1, status: 'nova' }]);
    expect(appendNote(notes, 'a', 'outro texto', 2)).toEqual(notes);
    expect(appendNote(notes, 'b', '   ', 2)).toEqual(notes);
    expect(newNotes([{ ...notes[0]!, status: 'arquivada' }])).toEqual([]);
  });

  it('mantém salvamentos antigos e restaura uma cópia com apenas anotações', () => {
    const key = 'miller-hub:trabalho:v1';
    const old = normalizeProgress({ cards: {} });
    expect(old.notes).toBeUndefined();
    const notes = appendNote(old.notes, 'a', 'Minha nota', 1);
    const saved = collectSave({ getItem: (name) => name === key ? JSON.stringify({ ...old, notes }) : null }, 2);
    expect(hasProgress(saved)).toBe(true);
    const parsed = parseSave(JSON.stringify(saved), 3);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const restored = new Map<string, string>();
    applySave(parsed.data, { setItem: (name, data) => { restored.set(name, data); } });
    expect(normalizeProgress(JSON.parse(restored.get(key)!)).notes).toEqual(notes);
  });

  it('recupera texto compartilhado com acentos e quebras de linha', () => {
    expect(sharedNote('#' + new URLSearchParams({ anotar: 'Olá\nhttps://example.com/?a=b' }))).toBe('Olá\nhttps://example.com/?a=b');
    expect(sharedNote('#outro')).toBeNull();
  });
});
