import { describe, expect, it } from 'vitest';
import { rowsToItems, type Pack } from '../data/types';
import { importNotebook, previewNotebook } from './notebookImport';
import { addCustomItems, normalizeProgress } from './progress';
import { collectSave, hasProgress } from './saves';

const packs: Pack[] = [{
  id: 'base', title: 'Base', subtitle: '', kind: 'core',
  items: rowsToItems('base', [['Buongiorno', 'Bom dia', 'frase', 'Buongiorno a tutti!', 'Bom dia a todos!']]),
}];
const initial = addCustomItems(normalizeProgress({}), [{ en: 'Arrivederci!', pt: 'Até logo!' }], 0);
const input = 'Posso venire? = Posso ir?\r\n\nDa quanto tempo? - Há quanto tempo?\nHo sete.\tEstou com sede.\nBuongiorno = Bom dia\nBuongiorno a tutti = Bom dia a todos\narrivederci = até logo\nHo sete = Com sede\nlinha sem separador\nL’altra stanza =  ';

describe('Colar do caderno', () => {
  it('divide as linhas pelos três separadores e aponta repetidas e incompletas', () => {
    const preview = previewNotebook(input, packs, initial);
    expect(preview.map(({ number, status }) => [number, status])).toEqual([
      [1, 'ready'], [3, 'ready'], [4, 'ready'], [5, 'duplicate'], [6, 'duplicate'], [7, 'duplicate'],
      [8, 'duplicate'], [9, 'invalid'], [10, 'invalid'],
    ]);
    expect(preview[2]).toMatchObject({ en: 'Ho sete.', pt: 'Estou com sede.' });
  });

  it('cria as frases válidas juntas, sem duplicar se a importação for repetida', () => {
    const updated = importNotebook(initial, input, packs, 1);
    expect(updated.custom).toHaveLength(4);
    expect(updated.cards).toEqual({});
    expect(importNotebook(updated, input, packs, 2)).toBe(updated);
    const saved = collectSave({ getItem: () => JSON.stringify(updated) }, 3);
    expect(hasProgress(saved)).toBe(true);
  });
});
