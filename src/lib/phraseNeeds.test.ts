import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { situations } from '../data/situations';
import { stories } from '../data/stories';
import { appendNote, newNotes } from './notes';
import { phraseSources, resolvePhraseNeed, similarPhrases } from './phraseNeeds';
import { normalizeProgress } from './progress';

describe('Procurar como se diz', () => {
  it('encontra sentido próximo no próprio módulo por palavras relevantes', () => {
    const pairs = [
      { en: 'I want a coffee.', pt: 'Quero um café.' },
      { en: 'I’d like to book a room.', pt: 'Eu gostaria de reservar um quarto.' },
      { en: 'A room.', pt: 'Um quarto.' },
    ];
    expect(similarPhrases('Queria fazer uma reserva de quarto', pairs)[0]).toEqual(pairs[1]);
    expect(similarPhrases('trilhos de metrô', pairs)).toEqual([]);
    const english = modules.find((module) => module.features.includes('situations'))!;
    expect(phraseSources(english.packs, situations, stories)).toContainEqual(stories[0]?.sentences[0]);
  });

  it('salva a frente no idioma estudado, em fila à parte da caixa de entrada', () => {
    const notes = appendNote(appendNote(undefined, 'geral', 'Anotação', 1), 'dizer', 'Quero outro horário.', 2, 'phrase');
    const progress = normalizeProgress({ notes });
    expect(newNotes(progress.notes).map(({ id }) => id)).toEqual(['geral']);
    expect(newNotes(progress.notes, 'phrase').map(({ id }) => id)).toEqual(['dizer']);
    const updated = resolvePhraseNeed(progress, 'dizer', 'Je voudrais un autre horaire.', 3);
    expect(newNotes(updated.notes, 'phrase')).toEqual([]);
    expect(updated.custom[0]).toMatchObject({
      en: 'Je voudrais un autre horaire.', pt: 'Quero outro horário.', noteOrigin: { id: 'dizer', at: 2 },
    });
    expect(resolvePhraseNeed(updated, 'dizer', 'Outro texto', 4)).toBe(updated);
  });
});
