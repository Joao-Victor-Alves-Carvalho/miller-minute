import { grade, newCard } from './srs';
import { configuredPalaceStops } from './memory';
import { minePack } from '../data/packs';
import { describe, expect, it } from 'vitest';
import { archiveNote, appendNote, newNotes, nextNote, noteCardId, noteCards, processNote, recordNoteUse, noteExcerpt, sharedNote, type Note } from './notes';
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

describe('processamento das anotações', () => {
  const note: Note = { id: 'abc', text: 'texto pessoal', at: 10, status: 'nova' };
  const next: Note = { ...note, id: 'def' };
  const progress = normalizeProgress({ notes: [note, next] });

  it('transforma os modelos simples em um cartão e mantém os IDs com as mesmas notas', () => {
    for (const model of ['qa', 'definition', 'why'] as const) {
      const cards = noteCards(note, { model, front: 'Termo', back: 'Resposta' });
      expect(cards).toMatchObject([{ id: 'mine:note:abc:0', en: 'Termo', pt: 'Resposta' }]);
      expect(noteCards(note, { model, front: 'Reescrito', back: 'Resposta' })[0]?.id).toBe(cards[0]?.id);
      expect(noteCards(next, { model, front: 'Termo', back: 'Resposta' })[0]?.id).not.toBe(cards[0]?.id);
    }
    const draft = { model: 'qa', front: 'Termo', back: 'Resposta' } as const;
    const saved = processNote(progress, note.id, draft);
    expect(saved.notes?.[0]?.status).toBe('processada');
    expect(saved.custom).toHaveLength(1);
    expect(processNote(saved, note.id, draft)).toBe(saved);
  });

  it('preserva a ordem e acrescenta o passo a passo ao caminho existente', () => {
    const first = processNote(progress, note.id, {
      model: 'steps', front: 'Conferir', steps: 'Ler\n\nAssinar', toPalace: true, places: 'Porta\nMesa',
    });
    const second = processNote(first, next.id, {
      model: 'steps', front: 'Enviar', steps: 'Copiar\nEnviar', toPalace: true,
    });
    const restored = normalizeProgress(JSON.parse(JSON.stringify(second)));
    expect(restored.custom.map((item) => item.id)).toEqual([
      noteCardId(note.id, 0), noteCardId(note.id, 1), noteCardId(next.id, 0), noteCardId(next.id, 1),
    ]);
    expect(configuredPalaceStops(restored.palace!, minePack(restored.custom), restored.custom)
      .map(({ place, item }) => [place, item.pt])).toEqual([
      ['Porta', 'Ler'], ['Mesa', 'Assinar'], ['Parada extra 3', 'Copiar'], ['Parada extra 4', 'Enviar'],
    ]);
  });

  it('adiar mantém a nota nova e arquivar tira da fila sem apagar o texto', () => {
    expect(nextNote(progress.notes, [note.id])).toEqual(next);
    expect(nextNote(progress.notes, [])).toEqual(note);
    const archived = archiveNote(progress, note.id);
    expect(archived.notes?.[0]).toEqual({ ...note, status: 'arquivada' });
    expect(newNotes(archived.notes)).toEqual([next]);
  });
});

describe('origem e uso de um cartão', () => {
  const note: Note = { id: 'fonte', text: 'Descobri o modo de envio na reunião.', at: 1, status: 'nova' };
  const id = noteCardId(note.id, 0);
  const now = new Date(2026, 11, 5, 12).getTime();
  const base = processNote(normalizeProgress({ notes: [note] }), note.id, { model: 'qa', front: 'Como envio?', back: 'Pelo portal' });

  it('preserva a data e recupera a origem nos cartões anteriores à atualização', () => {
    const { noteOrigin, ...oldCard } = base.custom[0]!;
    expect(noteOrigin).toEqual({ id: note.id, at: note.at });
    expect(normalizeProgress({ ...base, custom: [oldCard] }).custom[0]?.noteOrigin).toEqual(noteOrigin);
    expect(noteExcerpt('a   b   c  d', 5)).toBe('a b c…');
  });

  it('guarda o exemplo no mesmo cartão e aplica uma nota de acerto no FSRS', () => {
    const used = recordNoteUse(base, id, '  Enviei pelo portal. ', now, false);
    expect(used.custom[0]).toMatchObject({ id, en: 'Como envio?', ex: 'Enviei pelo portal.', usedAt: now });
    expect(used.cards[id]).toEqual(grade(newCard(now), 'good', now));
    expect(used.cards[id]?.box).toBe(1);
    expect(recordNoteUse(used, id, '', now + 1000, false)).toBe(used);
  });

  it('reaproveita um acerto já registrado no próprio resultado', () => {
    const card = grade(newCard(now), 'good', now);
    const progress = { ...base, cards: { [id]: card } };
    const used = recordNoteUse(progress, id, '', now, true);
    expect(used.cards).toBe(progress.cards);
    expect(used.custom[0]?.usedAt).toBe(now);
    expect(used.custom[0]?.ex).toBeUndefined();
  });
});
