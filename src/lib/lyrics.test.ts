import { afterEach, describe, expect, it, vi } from 'vitest';
import { modules } from '../data/modules';
import {
  createSong, deleteSong, editSong, LYRIC_LINE_LIMIT, lyricsToCards, saveLyricTranslation, splitLyrics, toggleLyricMark,
} from './lyrics';
import { addCustomItems, normalizeProgress } from './progress';
import { applySave, collectSave, describeSave, parseSave } from './saves';
import { speakOnDevice } from './speech';
import { voiceTexts } from './voiceTexts';

const verses = ['Amber rectangles hover', 'Tiny paper circles rotate'];
const details = { title: 'Formas inventadas', artist: '', verses };

describe('letras de música', () => {
  it('separa os versos e só agrupa repetições seguidas quando solicitado', () => {
    const raw = `   [Verse 1: sample]\r\n ${verses[0]}\r\n\r\n${verses[0]}\r\n [Chorus] ${verses[1]} (x2)\r\n(x2)\r\n${verses[0]}  `;
    expect(splitLyrics(raw)).toEqual([verses[0], verses[0], verses[1], verses[0]]);
    expect(splitLyrics(raw, true)).toEqual([verses[0], verses[1], verses[0]]);
    expect(splitLyrics('[Outro dia]\n[Abrir a caixa] no ensaio')).toEqual(['[Outro dia]', '[Abrir a caixa] no ensaio']);
    expect(splitLyrics(Array.from({ length: 215 }, (_, i) => `Sample line ${i + 1}`).join('\n'))).toHaveLength(LYRIC_LINE_LIMIT);
  });

  it('cria, edita, marca e apaga uma música preservando a tradução de versos mantidos', () => {
    const song = createSong('sample', details, 21);
    const translated = saveLyricTranslation(song, 0, 'Retângulos âmbar flutuam');
    const marked = toggleLyricMark(translated, 0);
    expect(song.lines[0]?.translation).toBeUndefined();
    expect(toggleLyricMark(marked, 0).lines[0]?.marked).toBe(false);
    const changed = editSong(marked, { ...details, title: ' Formas no ar ', artist: ' Teste ', verses: [...verses].reverse() });
    expect(changed).toMatchObject({ id: 'sample', title: 'Formas no ar', artist: 'Teste', createdAt: 21 });
    expect(changed.lines[1]).toEqual({ text: verses[0], translation: 'Retângulos âmbar flutuam', marked: true });
    expect(deleteSong([song, { ...changed, id: 'outro' }], 'sample')).toEqual([{ ...changed, id: 'outro' }]);
  });

  it('leva somente versos marcados e traduzidos à revisão e não duplica cartões', () => {
    const song = createSong('sample', { ...details, verses: [...verses, verses[0]!] }, 1);
    const markedFirst = toggleLyricMark(saveLyricTranslation(song, 0, ' Retângulos âmbar flutuam '), 0);
    const markedEmpty = toggleLyricMark(markedFirst, 1);
    const markedDuplicate = toggleLyricMark(saveLyricTranslation(markedEmpty, 2, 'Retângulos âmbar no ar'), 2);
    const items = lyricsToCards(markedDuplicate);
    expect(items).toEqual([{ en: verses[0], pt: 'Retângulos âmbar flutuam', origin: 'Letra: Formas inventadas', deviceVoice: true }]);
    const progress = addCustomItems(normalizeProgress({}), items, 2);
    expect(progress.custom).toMatchObject(items);
    expect(addCustomItems(progress, lyricsToCards(markedDuplicate), 3)).toBe(progress);
    expect(voiceTexts().some(({ text }) => verses.includes(text))).toBe(false);
  });

  it('cria cartões distintos para versos compridos com o mesmo começo e preserva o ID antigo', () => {
    const prefix = 'Invented rectangles slowly crossed the long painted corridor before ';
    const en = prefix + 'turning blue';
    const other = prefix + 'turning green';
    const old = addCustomItems(normalizeProgress({}), [{ en, pt: 'Primeiro verso' }], 1, true);
    const updated = addCustomItems(old, [{ en: other, pt: 'Segundo verso' }], 2);
    expect(updated.custom).toHaveLength(2);
    expect(updated.custom[0]).toBe(old.custom[0]);
    expect(updated.cards).toEqual(old.cards);
    const derived = updated.custom[1]!.id;
    expect(derived).toMatch(new RegExp(`^${old.custom[0]!.id}-`));
    expect(addCustomItems(old, [{ en: other, pt: 'Segundo verso' }], 3).custom[1]?.id).toBe(derived);
    expect(addCustomItems(updated, [{ en: other, pt: 'Repetido' }], 3)).toBe(updated);
  });

  it('lê progressos antigos e salva uma letra mesmo sem cartões vistos', () => {
    const key = 'miller-hub:frances:v1';
    expect(normalizeProgress({ cards: {} }).lyrics).toBeUndefined();
    const original = createSong('sample', details, 21);
    const progress = normalizeProgress({ lyrics: [original] });
    const save = collectSave({ getItem: (name) => name === key ? JSON.stringify(progress) : null }, 22);
    expect(describeSave(save)).toBe('Francês: 1 letra');
    const parsed = parseSave(JSON.stringify(save), 23);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = new Map<string, string>();
    applySave(parsed.data, { setItem: (name, value) => { store.set(name, value); } });
    expect(normalizeProgress(JSON.parse(store.get(key)!)).lyrics).toEqual([original]);
    expect(modules.filter((module) => module.features.includes('lyrics')).map((module) => module.speechLang))
      .toEqual(['en-US', 'fr-FR', 'it-IT']);
  });
});

describe('voz dos versos', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('só toca se houver uma voz local no mesmo idioma', () => {
    const play = vi.fn();
    const remote = { lang: 'fr-FR', localService: false };
    const foreign = { lang: 'it-IT', localService: true };
    const local = { lang: 'fr-CA', localService: true };
    let voices = [remote, foreign];
    vi.stubGlobal('window', { speechSynthesis: { getVoices: () => voices, speak: play, cancel: vi.fn() } });
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      constructor(public text: string) {}
    });
    expect(speakOnDevice(verses[0]!, 0.9, 'fr-FR')).toBe(false);
    expect(play).not.toHaveBeenCalled();

    voices = [remote, foreign, local];
    expect(speakOnDevice(verses[0]!, 0.9, 'fr-FR')).toBe(true);
    expect(play).toHaveBeenCalledOnce();
    expect(play).toHaveBeenCalledWith(expect.objectContaining({ text: verses[0], lang: 'fr-FR', voice: local }));
  });
});
