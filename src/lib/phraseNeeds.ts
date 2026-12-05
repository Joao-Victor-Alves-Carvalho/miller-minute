import type { Story } from '../data/stories';
import type { Pack } from '../data/types';
import { phrasesOf, type Situation } from './chat';
import { newNotes, setNoteStatus } from './notes';
import { addCustomItems, type Progress } from './progress';

export interface PhrasePair {
  en: string;
  pt: string;
}

/** Compara frases sem pontuação periférica, mantendo os acentos que distinguem palavras. */
export function phraseKey(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
}

export function phraseSources(packs: readonly Pack[], chats: readonly Situation[], stories: readonly Story[]): PhrasePair[] {
  const packed = packs.flatMap((pack) => pack.items.flatMap((item) => [
    { en: item.en, pt: item.pt },
    ...(item.ex && item.exPt ? [{ en: item.ex, pt: item.exPt }] : []),
  ]));
  const conversations = chats.flatMap((chat) => [
    ...phrasesOf(chat, true).map(({ text, pt }) => ({ en: text, pt })),
    ...chat.steps.flatMap((step) => step.kind === 'them' ? [{ en: step.text, pt: step.pt }] : []),
  ]);
  return [...packed, ...conversations, ...stories.flatMap((story) => story.sentences)];
}

const STOP_WORDS = new Set('a as o os um uma uns umas de da do das dos no na nos nas em e que se eu me meu minha voce ele ela por para com como ao aos isso so'.split(' '));
const RELATED: Record<string, string> = {
  gostaria: 'querer', quero: 'querer', queria: 'querer',
  reservar: 'reserva', reservado: 'reserva',
  remarcar: 'reagendar', remarcacao: 'reagendar', reagendamento: 'reagendar',
  desmarcar: 'cancelar', cancelamento: 'cancelar',
  auxilio: 'ajuda', ajudar: 'ajuda',
  devagar: 'lentamente', repita: 'repetir', repetir: 'repetir',
};

function searchWords(text: string): Set<string> {
  const words = phraseKey(text).normalize('NFD').replace(/\p{M}+/gu, '').split(' ');
  const important = words.filter((word) => word && !STOP_WORDS.has(word));
  return new Set(important.map((word) => RELATED[word] ?? word));
}

export function similarPhrases(query: string, pairs: readonly PhrasePair[], limit = 4): PhrasePair[] {
  const wanted = searchWords(query);
  const candidates = pairs.map((pair) => ({ pair, words: searchWords(pair.pt) }));
  const weights = new Map([...wanted].map((word) => [
    word, 1 + Math.log((candidates.length + 1) / (candidates.filter(({ words }) => words.has(word)).length + 1)),
  ]));
  const ranked = candidates.map(({ pair, words }) => {
    const shared = [...words].reduce((total, word) => total + (weights.get(word) ?? 0), 0);
    const exact = phraseKey(pair.pt) === phraseKey(query);
    return { pair, score: exact ? Infinity : shared / Math.sqrt(Math.max(1, words.size)) };
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score);
  const unique = new Map<string, PhrasePair>();
  for (const { pair } of ranked) {
    const key = phraseKey(pair.en);
    if (!unique.has(key)) unique.set(key, pair);
    if (unique.size >= limit) break;
  }
  return [...unique.values()];
}

export function resolvePhraseNeed(progress: Progress, noteId: string, text: string, now: number): Progress {
  const note = newNotes(progress.notes, 'phrase').find((entry) => entry.id === noteId);
  if (!note || !text.trim()) return progress;
  const en = text.trim();
  const found = progress.custom.find((item) => phraseKey(item.en) === phraseKey(en) && phraseKey(item.pt) === phraseKey(note.text));
  if (found) return setNoteStatus(progress, note.id, 'processada');
  const next = addCustomItems(progress, [{ en, pt: note.text }], now);
  if (next === progress) return progress;
  return setNoteStatus({
    ...next,
    custom: next.custom.map((item, index) => index < progress.custom.length
      ? item
      : { ...item, noteOrigin: { id: note.id, at: note.at } }),
  }, note.id, 'processada');
}
