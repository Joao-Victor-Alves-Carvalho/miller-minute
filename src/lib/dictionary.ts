import { baseForms, lineWords } from './songWords';

/**
 * Dicionário offline dos idiomas (arquivos em public/dict/, gerados por scripts/dictionary.mjs).
 * Duas fontes com licenças diferentes ficam em arquivos separados e só se juntam aqui, no aparelho:
 * - <lang>.wikt.txt: Wiktionary em português (traduções curtas, traduções inversas, "forma de", definição);
 * - <lang>.muse.txt: MUSE (pares de tradução palavra a palavra).
 */

export const DICTIONARY_LANGS = ['en', 'fr', 'it'] as const;
export type DictionaryLang = (typeof DICTIONARY_LANGS)[number];

/** Suba quando regenerar os arquivos: muda o endereço e força o celular a baixar de novo. */
export const DICTIONARY_VERSION = '1';

export interface DictEntry {
  short: string[];
  rev: string[];
  lemma: string[];
  def: string;
  muse: string[];
}

export type Dictionary = ReadonlyMap<string, DictEntry>;

export interface DictResult {
  /** Palavra como foi achada no dicionário (pode ser a forma base: "cities" → "city"). */
  word: string;
  /** Traduções em ordem de confiança (no máximo 4). */
  pt: string[];
  /** Forma de outra palavra ("went" → "go"), quando a tradução veio dela. */
  lemma?: string;
  /** Definição em português, quando houver (Wiktionary). */
  def?: string;
}

export function isDictionaryLang(lang: string): lang is DictionaryLang {
  return (DICTIONARY_LANGS as readonly string[]).includes(lang);
}

const list = (field: string | undefined) => (field ? field.split('|').filter(Boolean) : []);

function rows(text: string): string[][] {
  return text.split('\n').filter((line) => line && !line.startsWith('#')).map((line) => line.split('\t'));
}

const emptyEntry = (): DictEntry => ({ short: [], rev: [], lemma: [], def: '', muse: [] });

export function parseDictionary(wikt: string, muse: string): Map<string, DictEntry> {
  const dict = new Map<string, DictEntry>();
  for (const [word, short, rev, lemma, def] of rows(wikt)) {
    if (!word) continue;
    dict.set(word, { short: list(short), rev: list(rev), lemma: list(lemma), def: def ?? '', muse: [] });
  }
  for (const [word, pt] of rows(muse)) {
    if (!word) continue;
    const entry = dict.get(word) ?? emptyEntry();
    entry.muse = list(pt);
    dict.set(word, entry);
  }
  return dict;
}

/** Junta as fontes: o que aparece em mais de uma vem primeiro; depois Wiktionary, MUSE e inversas. */
export function translationsOf(entry: DictEntry, limit = 4): string[] {
  const score = new Map<string, { text: string; points: number; order: number }>();
  let order = 0;
  const add = (items: readonly string[], points: number) => {
    items.forEach((text, i) => {
      // "céu", "ceu" e "céu (abóbada celeste)" contam como a mesma tradução.
      const key = text.replace(/\s*\([^)]*\)\s*$/u, '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
      const found = score.get(key) ?? { text, points: 0, order: order++ };
      found.points += points + (i === 0 ? 1 : 0);
      score.set(key, found);
    });
  };
  add(entry.short, 3);
  add(entry.muse, 2);
  add(entry.rev, 2);
  return [...score.values()].sort((a, b) => b.points - a.points || a.order - b.order).slice(0, limit).map((s) => s.text);
}

/** Procura uma palavra como ela aparece num texto: minúsculas, elisões, plurais e "forma de". */
export function lookupWord(dict: Dictionary, raw: string, lang: string): DictResult | null {
  const [word] = lineWords(raw, lang);
  if (!word) return null;
  for (const form of baseForms(word, lang)) {
    const entry = dict.get(form);
    if (!entry) continue;
    const pt = translationsOf(entry);
    if (pt.length > 0) {
      return { word: form, pt, ...(form !== word && { lemma: form }), ...(entry.def && { def: entry.def }) };
    }
    for (const lemma of entry.lemma) {
      const base = dict.get(lemma);
      const basePt = base ? translationsOf(base) : [];
      if (basePt.length > 0) return { word: form, pt: basePt, lemma, ...(entry.def && { def: entry.def }) };
    }
    if (entry.def) return { word: form, pt: [], def: entry.def };
  }
  return null;
}

/** Sugestão curta para o campo de tradução de um cartão. */
export function suggestion(result: DictResult | null): string {
  if (!result || result.pt.length === 0) return '';
  const pt = result.pt.slice(0, 2).join(', ');
  return result.lemma ? `${pt} (forma de "${result.lemma}")` : pt;
}

/** Busca na tela do dicionário: a palavra exata (com plurais e formas) e depois as que começam igual. */
export function searchDictionary(dict: Dictionary, keys: readonly string[], query: string, lang: string, limit = 20): DictResult[] {
  const [word] = lineWords(query, lang);
  if (!word) return [];
  const out: DictResult[] = [];
  const seen = new Set<string>();
  const exact = lookupWord(dict, word, lang);
  if (exact) { out.push(exact); seen.add(exact.word); }
  let lo = 0;
  let hi = keys.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if ((keys[mid] ?? '') < word) lo = mid + 1; else hi = mid;
  }
  for (let i = lo; i < keys.length && out.length < limit; i++) {
    const key = keys[i] ?? '';
    if (!key.startsWith(word)) break;
    if (seen.has(key)) continue;
    const result = lookupWord(dict, key, lang);
    if (result && result.word === key && (result.pt.length || result.def)) { out.push(result); seen.add(key); }
  }
  return out;
}

/** Do português para o idioma (1 ou 2 palavras): entradas que têm essa tradução, as mais confiáveis antes. */
export function reverseLookup(dict: Dictionary, query: string, limit = 3): { en: string; pt: string }[] {
  const key = (text: string) => text.replace(/\s*\([^)]*\)\s*$/u, '').normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '').trim();
  const wanted = key(query);
  if (!wanted || wanted.split(/\s+/).length > 2) return [];
  const out: { en: string; pt: string; rank: number }[] = [];
  for (const [word, entry] of dict) {
    const at = (items: readonly string[]) => items.findIndex((text) => key(text) === wanted);
    const places = [at(entry.short), at(entry.muse), at(entry.rev)];
    const hits = places.filter((i) => i >= 0);
    // Tradução principal em alguma fonte, ou presente em duas: evita sugerir sentidos raros.
    if (hits.length > 1 || hits[0] === 0) out.push({ en: word, pt: query.trim(), rank: Math.min(...hits) - 2 * hits.length });
  }
  return out.sort((a, b) => a.rank - b.rank || a.en.length - b.en.length).slice(0, limit).map(({ en, pt }) => ({ en, pt }));
}

/** Chaves em ordem (mesma ordem de código de caractere do gerador) para a busca por começo. */
export function sortedKeys(dict: Dictionary): string[] {
  return [...dict.keys()].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}
