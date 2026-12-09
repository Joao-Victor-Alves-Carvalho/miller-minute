import { describe, expect, it } from 'vitest';
import type { Item } from '../data/types';
import { createSong, normalizeLyrics, saveLyricTranslation, toggleSongWords } from './lyrics';
import {
  baseForms, itemKey, langOf, lineWords, matchSongWords, prioritizeSongItems, songItemIds, songWordCard, songWords,
} from './songWords';

// Só texto inventado: nenhuma letra real entra no repositório.
const item = (id: string, en: string): Item => ({ id, en, pt: `pt de ${en}`, pos: 'substantivo' });
const items = [
  item('p1:window', 'window'),
  item('p1:run', 'run'),
  item('p2:city', 'city'),
  item('p2:love', 'love'),
  item('p3:thank-you', 'thank you'),
  item('mine:paper-boats-drift-away', 'Paper boats drift away'),
];
const song = createSong('s1', {
  title: 'Canção de teste',
  artist: '',
  verses: ['Paper boats drift away', 'Running through the cities, I loved the window’s light', 'Oh yeah, zorblat glimmers'],
}, 1);

describe('palavras das letras de música', () => {
  it('separa palavras e tira elisões do francês e do italiano', () => {
    expect(lineWords('Running, through the CITY!', 'en')).toEqual(['running', 'through', 'the', 'city']);
    expect(lineWords("L'étoile d’or", 'fr')).toEqual(['étoile', 'or']);
    expect(lineWords("Dell'acqua e l'aria", 'it')).toEqual(['acqua', 'e', 'aria']);
    expect(songWords(createSong('x', { title: 't', artist: '', verses: ['a b a', 'b c'] }, 1), 'en')).toEqual(['a', 'b', 'c']);
    expect(langOf('fr-FR')).toBe('fr');
  });

  it('acha a chave de cartões de palavra única e ignora frases', () => {
    expect(itemKey({ en: 'The window.' }, 'en')).toBe('window');
    expect(itemKey({ en: 'la maison' }, 'fr')).toBe('maison');
    expect(itemKey({ en: "l'acqua" }, 'it')).toBe('acqua');
    expect(itemKey({ en: 'thank you' }, 'en')).toBeNull();
    expect(baseForms('cities', 'en')).toContain('city');
    expect(baseForms('running', 'en')).toContain('run');
    expect(baseForms('loved', 'en')).toContain('love');
    expect(baseForms('glass', 'en')).toEqual(['glass']);
  });

  it('liga a música aos cartões e lista só as palavras que faltam e não são comuns', () => {
    const { matched, missing } = matchSongWords(song, items, 'en');
    expect(matched.map((i) => i.id).sort()).toEqual(['mine:paper-boats-drift-away', 'p1:run', 'p1:window', 'p2:city', 'p2:love'].sort());
    expect(missing).toEqual(['paper', 'boats', 'drift', 'away', 'through', 'light', 'zorblat', 'glimmers']);
  });

  it('coloca as palavras das músicas na frente da fila, sem mudar a ordem do resto', () => {
    const ids = songItemIds([song], items, 'en');
    const queue = [item('p0:a', 'a'), items[2]!, item('p0:b', 'b'), items[0]!];
    expect(prioritizeSongItems(queue, ids).map((i) => i.id)).toEqual(['p2:city', 'p1:window', 'p0:a', 'p0:b']);
    expect(prioritizeSongItems(queue, new Set()).map((i) => i.id)).toEqual(queue.map((i) => i.id));
    expect(songItemIds([toggleSongWords(song)], items, 'en').size).toBe(0);
  });

  it('guarda o interruptor da música e lê salvamentos antigos sem ele', () => {
    const off = toggleSongWords(song);
    expect(off.wordsOff).toBe(true);
    expect(toggleSongWords(off)).not.toHaveProperty('wordsOff');
    expect(normalizeLyrics([off])?.[0]?.wordsOff).toBe(true);
    expect(normalizeLyrics([song])?.[0]).not.toHaveProperty('wordsOff');
  });

  it('cria o cartão da palavra com o verso traduzido como exemplo', () => {
    expect(songWordCard(song, 'zorblat', ' brilho ', 'en')).toEqual({
      en: 'zorblat', pt: 'brilho', origin: 'Letra: Canção de teste', deviceVoice: true,
    });
    const translated = saveLyricTranslation(song, 2, 'Ah sim, o zorblat brilha');
    expect(songWordCard(translated, 'zorblat', 'brilho', 'en')).toMatchObject({
      ex: 'Oh yeah, zorblat glimmers', exPt: 'Ah sim, o zorblat brilha',
    });
  });
});
