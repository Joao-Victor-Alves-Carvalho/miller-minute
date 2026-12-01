import { describe, expect, it } from 'vitest';
import { frances1, frances2 } from '../data/modules/frances';
import { italiano1, italiano2 } from '../data/modules/italiano';
import { leisDoPoder } from '../data/modules/livros';
import type { Item } from '../data/types';
import { MEMORY_BETA_AVAILABLE } from './beta';
import { genderLang, genderOf, needsAnchor, palaceStops, parsePlaces, stubbornItems, walkOptions } from './memory';
import { emptyProgress, normalizeProgress, recordWalk, setAnchor } from './progress';
import { newCard } from './srs';

const NOW = Date.UTC(2026, 11, 2, 12);
const item = (id: string, en: string, pos: Item['pos'] = 'substantivo'): Item => ({ id, en, pt: en, pos });

function seeded(seed = 5): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('técnicas de memória (beta)', () => {
  it('o beta pode ser desligado num lugar só', () => {
    expect(typeof MEMORY_BETA_AVAILABLE).toBe('boolean');
  });

  it('lugares: um por linha ou por vírgula, sem repetir', () => {
    expect(parsePlaces('Sé\nLiberdade, São Joaquim;  sé \n\n Vergueiro')).toEqual(['Sé', 'Liberdade', 'São Joaquim', 'Vergueiro']);
  });

  it('palácio liga cada lugar a um item, em ordem; caminhada com 4 opções e a certa', () => {
    const stops = palaceStops(['Sé', 'Liberdade', 'São Joaquim', 'Vergueiro', 'Paraíso'], leisDoPoder.items);
    expect(stops).toHaveLength(5);
    expect(stops[2]?.item.en.startsWith('Lei 3')).toBe(true);
    const opts = walkOptions(stops, 2, seeded());
    expect(opts).toHaveLength(4);
    expect(opts.map((o) => o.id)).toContain(stops[2]?.item.id);
    expect(new Set(opts.map((o) => o.id)).size).toBe(4);
  });

  it('palavras teimosas: 3 erros ou mais e sem gancho', () => {
    const a = item('p1:a', 'cheap');
    const b = item('p1:b', 'borrow');
    const c = item('p1:c', 'lend');
    const cards = { [a.id]: { ...newCard(NOW), wrong: 4 }, [b.id]: { ...newCard(NOW), wrong: 3 }, [c.id]: { ...newCard(NOW), wrong: 1 } };
    expect(stubbornItems([a, b, c], cards, {}).map((i) => i.id)).toEqual(['p1:a', 'p1:b']);
    expect(stubbornItems([a, b, c], cards, { [a.id]: { text: 'chip barato', at: NOW } }).map((i) => i.id)).toEqual(['p1:b']);
    expect(needsAnchor(cards[b.id], undefined)).toBe(true);
    expect(needsAnchor(cards[c.id], undefined)).toBe(false);
  });

  it('gancho: grava, edita e apaga com texto vazio', () => {
    let p = setAnchor(emptyProgress(), 'p1:a', '  comprei um chip baratíssimo  ', NOW);
    expect(p.anchors['p1:a']?.text).toBe('comprei um chip baratíssimo');
    p = setAnchor(p, 'p1:a', '', NOW);
    expect(p.anchors['p1:a']).toBeUndefined();
  });

  it('gênero: pelo artigo ou pela lista conferida; só fr e it', () => {
    expect(genderLang('fr-FR')).toBe('fr');
    expect(genderLang('en-US')).toBeNull();
    const fr = [...frances1.items, ...frances2.items];
    const it = [...italiano1.items, ...italiano2.items];
    expect(genderOf(fr.find((i) => i.en === 'maison')!, 'fr')).toBe('f');
    expect(genderOf(fr.find((i) => i.en === 'le billet')!, 'fr')).toBe('m');
    expect(genderOf(it.find((i) => i.en === 'stazione')!, 'it')).toBe('f');
    expect(genderOf(it.find((i) => i.en === 'il biglietto')!, 'it')).toBe('m');
    expect(genderOf(fr.find((i) => i.pos === 'verbo')!, 'fr')).toBeNull();
    // todo substantivo do conteúdo tem gênero conhecido (senão a sala ficaria incompleta)
    for (const n of fr.filter((i) => i.pos === 'substantivo')) expect(genderOf(n, 'fr'), n.en).not.toBeNull();
    for (const n of it.filter((i) => i.pos === 'substantivo')) expect(genderOf(n, 'it'), n.en).not.toBeNull();
  });

  it('progresso antigo ganha os campos vazios; caminhada guarda o melhor', () => {
    const old = normalizeProgress({ streak: 1 } as never);
    expect(old.anchors).toEqual({});
    expect(old.palace).toBeNull();
    const p = { ...old, palace: { route: 'metro' as const, places: ['Sé', 'Liberdade'], packId: 'lv48', images: {}, best: 1, walks: 2 } };
    expect(recordWalk(p, 2).palace).toMatchObject({ best: 2, walks: 3 });
    expect(recordWalk(p, 0).palace).toMatchObject({ best: 1, walks: 3 });
  });
});
