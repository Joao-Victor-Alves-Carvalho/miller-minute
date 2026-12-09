import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { DICTIONARY_LANGS, lookupWord, parseDictionary, searchDictionary, sortedKeys, suggestion, translationsOf } from './dictionary';
import { langOf } from './songWords';

const WIKT = [
  '#cabeçalho',
  'go\tir|partir\tir|andar\t\t',
  'went\t\t\tgo\tpassado simples do verbo go',
  'heart\tcoração\tcoração\t\t',
  'gonna\t\t\t\tcontração de going to',
  'étoile\testrela\t\t\t',
].join('\n');
const MUSE = ['#cabeçalho', 'heart\tcoração|cerne', 'cities\tcidades', 'city\tcidade', 'go\tir|vai', 'hear\touvir', 'heard\touviu'].join('\n');
const dict = parseDictionary(WIKT, MUSE);

describe('dicionário offline', () => {
  it('junta as fontes e põe primeiro o que aparece em mais de uma', () => {
    expect(translationsOf(dict.get('heart')!)).toEqual(['coração', 'cerne']);
    expect(translationsOf(dict.get('go')!)).toEqual(['ir', 'partir', 'vai', 'andar']);
  });

  it('acha a palavra pela forma do texto: maiúsculas, plurais e "forma de"', () => {
    expect(lookupWord(dict, 'Cities,', 'en')).toEqual({ word: 'cities', pt: ['cidades'] });
    expect(lookupWord(dict, 'hearts', 'en')).toMatchObject({ word: 'heart', lemma: 'heart', pt: ['coração', 'cerne'] });
    expect(lookupWord(dict, 'went', 'en')).toEqual({ word: 'went', pt: ['ir', 'partir', 'vai', 'andar'], lemma: 'go', def: 'passado simples do verbo go' });
    expect(lookupWord(dict, 'gonna', 'en')).toEqual({ word: 'gonna', pt: [], def: 'contração de going to' });
    expect(lookupWord(dict, "l'étoile", 'fr')?.pt).toEqual(['estrela']);
    expect(lookupWord(dict, 'zorblat', 'en')).toBeNull();
  });

  it('sugere uma tradução curta para o cartão', () => {
    expect(suggestion(lookupWord(dict, 'heart', 'en'))).toBe('coração, cerne');
    expect(suggestion(lookupWord(dict, 'went', 'en'))).toBe('ir, partir (forma de "go")');
    expect(suggestion(lookupWord(dict, 'gonna', 'en'))).toBe('');
    expect(suggestion(null)).toBe('');
  });

  it('busca a palavra exata e depois as que começam igual', () => {
    const keys = sortedKeys(dict);
    expect(searchDictionary(dict, keys, 'hea', 'en').map((r) => r.word)).toEqual(['hear', 'heard', 'heart']);
    expect(searchDictionary(dict, keys, 'Heart', 'en').map((r) => r.word)).toEqual(['heart']);
    expect(searchDictionary(dict, keys, '  ', 'en')).toEqual([]);
  });

  it('os arquivos publicados existem e trazem palavras básicas de cada idioma', () => {
    const files = import.meta.glob('/public/dict/*.txt', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const load = (lang: string) => parseDictionary(files[`/public/dict/${lang}.wikt.txt`] ?? '', files[`/public/dict/${lang}.muse.txt`] ?? '');
    const en = load('en');
    expect(en.size).toBeGreaterThan(20000);
    expect(lookupWord(en, 'heart', 'en')?.pt).toContain('coração');
    expect(lookupWord(en, 'went', 'en')?.lemma).toBe('go');
    expect(lookupWord(load('fr'), 'étoile', 'fr')?.pt).toContain('estrela');
    expect(lookupWord(load('it'), 'amore', 'it')?.pt).toContain('amor');
    // Todo módulo com o recurso "dictionary" tem o dicionário do seu idioma publicado.
    for (const m of modules.filter((mod) => mod.features.includes('dictionary'))) {
      const lang = langOf(m.speechLang ?? '');
      expect(DICTIONARY_LANGS as readonly string[], `${m.id} sem dicionário`).toContain(lang);
      expect(files[`/public/dict/${lang}.wikt.txt`] && files[`/public/dict/${lang}.muse.txt`], `${m.id}: arquivos de ${lang}`).toBeTruthy();
    }
  });
});
