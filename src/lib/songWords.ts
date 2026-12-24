import type { Item } from '../data/types';
import type { Song } from './lyrics';

/**
 * Palavras das letras de música: liga cada palavra de uma letra colada aos cartões do módulo.
 * Tudo aqui é feito por regras simples (sem IA): separar palavras, tirar artigos e plurais e
 * procurar o mesmo texto nos pacotes. As letras continuam só no progresso do aparelho.
 */

type Lang = 'en' | 'fr' | 'it' | string;

export const STOP: Record<string, ReadonlySet<string>> = {
  en: new Set(("a an the and or but so if of to in on at by for from with as is am are was were be been "
    + "i you he she it we they me him her us them my your his its our their this that these those "
    + "do does did not no yes oh ooh yeah la na hey uh ah don't i'm it's you're i'll i've can't won't").split(' ')),
  fr: new Set(("le la les l un une des de du d et ou mais si à au aux en dans sur par pour avec "
    + "je tu il elle on nous vous ils elles me te se moi toi lui leur mon ton son ma ta sa mes tes ses "
    + "ce cet cette ces que qui ne pas est es suis sont oh la").split(' ')),
  it: new Set(("il lo la i gli le l un uno una di del della dei delle a al alla ai da dal in nel nella "
    + "su con per tra fra e o ma se che chi non è sono io tu lui lei noi voi loro mi ti si ci vi "
    + "mio tuo suo mia tua sua oh").split(' ')),
};

const ARTICLE: Record<string, RegExp> = {
  en: /^(?:the|an?|to)\s+/u,
  fr: /^(?:(?:le|la|les|une?|des|du)\s+|(?:l|d)')/u,
  it: /^(?:(?:il|lo|la|i|gli|le|uno?|una)\s+|(?:l|un|dell|nell|all|dall|sull)')/u,
};

const ELISION: Record<string, RegExp> = {
  fr: /^(?:l|d|j|m|t|s|n|c|qu)'/u,
  it: /^(?:l|un|dell|nell|all|dall|sull|c|d)'/u,
};

const WORD = /\p{L}+(?:'\p{L}+)*/gu;
const SINGLE = /^\p{L}+(?:'\p{L}+)*$/u;

export function langOf(speechLang: string): Lang {
  return speechLang.slice(0, 2).toLowerCase();
}

function clean(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[’`´]/g, "'");
}

/** Palavras de um verso, em minúsculas, sem elisões do francês e do italiano ("l'amour" → "amour"). */
export function lineWords(text: string, lang: Lang): string[] {
  const elision = ELISION[lang];
  return (clean(text).match(WORD) ?? []).map((word) => elision ? word.replace(elision, '') : word).filter(Boolean);
}

/** Palavras diferentes da música, na ordem em que aparecem. */
export function songWords(song: Song, lang: Lang): string[] {
  return [...new Set(song.lines.flatMap((line) => lineWords(line.text, lang)))];
}

/** Chave de busca de um cartão de palavra única ("the window" → "window"); frases ficam de fora. */
export function itemKey(item: Pick<Item, 'en'>, lang: Lang): string | null {
  const article = ARTICLE[lang];
  let text = clean(item.en).trim().replace(/[.!?]+$/u, '');
  if (article) text = text.replace(article, '');
  return SINGLE.test(text) ? text : null;
}

/** Formas possíveis da palavra base (plural, passado, gerúndio), da mais exata para a mais solta. */
export function baseForms(word: string, lang: Lang): string[] {
  const forms = [word];
  const add = (form: string) => { if (form.length >= 2 && !forms.includes(form)) forms.push(form); };
  if (lang === 'en') {
    if (word.endsWith("'s")) add(word.slice(0, -2));
    if (word.length > 4 && word.endsWith('ies')) add(`${word.slice(0, -3)}y`);
    if (word.length > 4 && word.endsWith('es')) add(word.slice(0, -2));
    if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) add(word.slice(0, -1));
    // Consoante dobrada antes do sufixo: "running" → "run", "stopped" → "stop".
    const undouble = (stem: string) => { add(stem); if (/([^aeiou])\1$/u.test(stem)) add(stem.slice(0, -1)); };
    if (word.length > 4 && word.endsWith('ed')) { add(word.slice(0, -1)); undouble(word.slice(0, -2)); }
    if (word.length > 5 && word.endsWith('ing')) { undouble(word.slice(0, -3)); add(`${word.slice(0, -3)}e`); }
  } else if (lang === 'fr' && word.length > 3 && /[sx]$/u.test(word)) {
    add(word.slice(0, -1));
  }
  return forms;
}

export interface SongWordMatch {
  /** Cartões do módulo que aparecem na música (pacotes e "Minhas frases"). */
  matched: Item[];
  /** Palavras da música que o app não tem (sem as muito comuns). */
  missing: string[];
}

export function matchSongWords(song: Song, items: readonly Item[], lang: Lang): SongWordMatch {
  const index = new Map<string, Item>();
  for (const item of items) {
    const key = itemKey(item, lang);
    if (key && !index.has(key)) index.set(key, item);
  }
  const stop = STOP[lang] ?? new Set<string>();
  const matched = new Map<string, Item>();
  const missing: string[] = [];
  for (const word of songWords(song, lang)) {
    const item = baseForms(word, lang).map((form) => index.get(form)).find(Boolean);
    if (item) matched.set(item.id, item);
    else if (word.length > 1 && !stop.has(word)) missing.push(word);
  }
  // Versos que já viraram cartão também contam como cartões da música.
  const verses = new Set(song.lines.map((line) => clean(line.text).trim()));
  for (const item of items) if (verses.has(clean(item.en).trim())) matched.set(item.id, item);
  return { matched: [...matched.values()], missing };
}

/** Ids dos cartões que aparecem nas músicas com as palavras ligadas à fila. */
export function songItemIds(songs: readonly Song[], items: readonly Item[], lang: Lang): Set<string> {
  const ids = new Set<string>();
  for (const song of songs) {
    if (song.wordsOff) continue;
    for (const item of matchSongWords(song, items, lang).matched) ids.add(item.id);
  }
  return ids;
}

/** Coloca na frente da fila de novas as palavras que aparecem nas músicas (ordem estável). */
export function prioritizeSongItems<T extends { id: string }>(items: readonly T[], ids: ReadonlySet<string>): T[] {
  if (ids.size === 0) return [...items];
  return [...items.filter((item) => ids.has(item.id)), ...items.filter((item) => !ids.has(item.id))];
}

/** Cartão para uma palavra que o app não tem; o verso entra como exemplo se já estiver traduzido. */
export function songWordCard(song: Song, word: string, pt: string, lang: Lang) {
  const line = song.lines.find((entry) => lineWords(entry.text, lang).includes(word) && entry.translation?.trim());
  return {
    en: word,
    pt: pt.trim(),
    origin: `Letra: ${song.title}`,
    deviceVoice: true as const,
    ...(line && { ex: line.text, exPt: line.translation?.trim() }),
  };
}
