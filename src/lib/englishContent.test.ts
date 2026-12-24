import { describe, expect, it } from 'vitest';
import { conversaExtra } from '../data/conversaExtra';
import { packs } from '../data/packs';
import { phraseKey } from './phraseText';

describe('conteúdo de inglês', () => {
  it('ids únicos e nenhuma frase repetida entre os pacotes', () => {
    const items = packs.flatMap((p) => p.items);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    const extra = conversaExtra.flatMap((p) => p.items);
    const old = new Set(packs.filter((p) => !conversaExtra.includes(p)).flatMap((p) => p.items).map((i) => phraseKey(i.en)));
    expect(extra.filter((i) => old.has(phraseKey(i.en))).map((i) => i.en)).toEqual([]);
    expect(new Set(extra.map((i) => phraseKey(i.en))).size).toBe(extra.length);
  });

  it('frases curtas o bastante para falar e digitar, com a forma ensinada no exemplo', () => {
    for (const item of conversaExtra.flatMap((p) => p.items)) {
      expect(item.en.split(/\s+/).length, item.en).toBeLessThanOrEqual(8);
      if (item.ex) {
        expect(item.exPt, item.en).toBeTruthy();
        expect(phraseKey(item.ex), item.en).toContain(phraseKey(item.en));
      }
    }
  });
});
