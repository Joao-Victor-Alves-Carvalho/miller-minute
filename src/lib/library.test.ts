import { describe, expect, it } from 'vitest';
import { moduleById, modules } from '../data/modules';
import { contentScreen } from './contentScreen';
import { buildLibrary, findEntry, moduleEntries, relationsOf, searchLibrary, type ModuleData } from './library';
import { CONTENT_KINDS, linkOf, linksIn, parseLink, pointsTo, type ContentRef } from './links';
import { emptyProgress, normalizeProgress, type Progress } from './progress';
import { isSaved, normalizeSaved, savedRefs, setSaved } from './saved';
import { mergeProgress } from './syncMerge';

const ingles = moduleById('ingles')!;
const trabalho = moduleById('trabalho')!;
const NOTE = '00000000-0000-4000-8000-000000000001';
const OTHER = '00000000-0000-4000-8000-000000000002';
const word = ingles.packs[0]!.items[0]!;
const wordRef: ContentRef = { kind: 'cartao', module: 'ingles', id: word.id };

/** Progresso fictício com anotações, cartão próprio, música e texto. */
function sample(): Progress {
  return {
    ...emptyProgress(),
    cards: { [word.id]: { box: 1, due: 0, correct: 1, wrong: 0, lastSeen: 1 } },
    notes: [
      { id: NOTE, text: 'Farol fictício\nA maré acende a lâmpada.', at: 5, status: 'processada' },
      { id: OTHER, text: `Ver também https://exemplo.test/app/${linkOf(wordRef)}.`, at: 6, status: 'arquivada' },
    ],
    custom: [
      { id: 'mine:segredo-do-farol', en: 'lighthouse keeper', pt: 'faroleiro', pos: 'frase' },
      { id: `mine:note:${NOTE}`, en: 'tide lamp', pt: 'lâmpada de maré', pos: 'frase', noteOrigin: { id: NOTE, at: 5 } },
    ],
    lyrics: [{ id: 'song-1', title: 'Canção inventada', lines: [{ text: `The lighthouse keeper says ${word.en}`, translation: 'O faroleiro fala' }], createdAt: 7 }],
    writing: { '2027-01-01': { topic: 'Um dia no cais', text: 'Hoje o cais estava vazio.' } as NonNullable<Progress['writing']>[string] },
  };
}
const data: ModuleData[] = modules.map((module) => ({ module, progress: module.id === 'ingles' ? sample() : emptyProgress() }));
const library = buildLibrary(data);
const titles = (query: string, filter = {}) => searchLibrary(library, query, filter).flatMap((g) => g.kinds.flatMap((k) => k.hits.map((h) => h.entry.title)));

describe('endereços internos', () => {
  it('todo conteúdo tem endereço único que volta para ele', () => {
    const all = library.entries.map((e) => linkOf(e.ref));
    expect(new Set(all).size).toBe(all.length);
    for (const entry of library.entries) {
      const link = parseLink(linkOf(entry.ref));
      expect(link && pointsTo(link, entry.ref), linkOf(entry.ref)).toBe(true);
    }
    expect(new Set(library.entries.map((e) => e.ref.kind))).toEqual(new Set(CONTENT_KINDS));
  });

  it('segue as formas publicadas e não leva texto seu', () => {
    expect(linkOf({ kind: 'nota', module: 'ingles', id: NOTE })).toBe(`#nota=${NOTE}`);
    expect(linkOf(wordRef)).toBe(`#cartao=${encodeURIComponent(`ingles/${word.id}`)}`);
    const own = linkOf({ kind: 'cartao', module: 'ingles', id: 'mine:segredo-do-farol' });
    expect(own).not.toMatch(/segredo|farol/);
    expect(findEntry(library, parseLink(own)!)?.title).toBe('lighthouse keeper');
  });

  it('ignora o que não é endereço de conteúdo', () => {
    for (const bad of ['', '#', '#anotar=oi', '#receber=x', '#cartao=sem-modulo', '#cartao=/x', '#cartao=ingles/', '#nota=%E0%A4%A', `#nota=${'x'.repeat(500)}`, '#constructor=a/b']) expect(parseLink(bad), bad).toBeNull();
  });

  it('encontra endereços no meio de um texto, sem a pontuação', () => {
    expect(linksIn(`veja (https://x.test/#nota=${NOTE}). e ${linkOf(wordRef)}!`)).toEqual([{ kind: 'nota', id: NOTE }, { kind: 'cartao', module: 'ingles', id: word.id }]);
  });
});

describe('busca', () => {
  it('ignora acentos e maiúsculas e acha anotações já tratadas', () => {
    expect(titles('FAROL FICTICIO')).toContain('Farol fictício');
    expect(titles('mare lampada', { kind: 'nota' })).toEqual(['Farol fictício']);
  });

  it('agrupa por módulo e por tipo, com o título igual primeiro', () => {
    const groups = searchLibrary(library, word.en);
    expect(new Set(groups.map((g) => g.module)).size).toBe(groups.length);
    for (const g of groups) expect(new Set(g.kinds.map((k) => k.kind)).size).toBe(g.kinds.length);
    expect(groups[0]?.kinds.find((k) => k.kind === 'cartao')?.hits[0]?.entry.ref).toEqual(wordRef);
  });

  it('filtra por módulo, tipo e o que é meu; menos de 2 letras não busca', () => {
    expect(titles('lighthouse', { kind: 'musica' })).toEqual(['Canção inventada']);
    expect(titles('lighthouse', { module: 'frances' })).toEqual([]);
    expect(searchLibrary(library, 'a')).toEqual([]);
    expect(searchLibrary(library, 'the', { own: true }).every((g) => g.kinds.every((k) => k.hits.every((h) => h.entry.own)))).toBe(true);
  });

  it('de módulo desligado, só mostra o que é seu (ou se você pedir o módulo)', () => {
    const title = trabalho.packs[0]?.items[0]?.en ?? moduleById('estrategia')!.packs[0]!.items[0]!.en;
    const owner = library.entries.find((e) => e.title === title && e.ref.kind === 'cartao')!.ref.module;
    const hidden = new Set([owner]);
    expect(searchLibrary(library, title, { hidden }).some((g) => g.module === owner)).toBe(false);
    expect(searchLibrary(library, title, { hidden, module: owner })).not.toEqual([]);
    expect(titles('farol ficticio', { hidden: new Set(['ingles']) })).toContain('Farol fictício');
  });

  it('colar um endereço leva ao conteúdo', () => {
    expect(titles(`https://exemplo.test/${linkOf({ kind: 'nota', module: 'ingles', id: NOTE })}`)).toEqual(['Farol fictício']);
  });

  it('conteúdo fechado não mostra o texto', () => {
    const locked = library.entries.filter((e) => e.locked);
    expect(locked.length).toBeGreaterThan(0);
    for (const e of locked) expect(e.lines).toEqual([]);
  });

  it('caso não conta o final', () => {
    const entry = library.entries.find((e) => e.ref.kind === 'caso')!;
    expect(entry.lines).toHaveLength(1);
  });
});

describe('referências', () => {
  const related = (ref: ContentRef) => relationsOf(library, library.entries.find((e) => pointsTo(ref, e.ref))!, data);
  const has = (ref: ContentRef, label: string, title: string) => expect(related(ref).find((r) => r.label === label)?.entries.map((e) => e.title), label).toContain(title);

  it('liga anotação e cartão nos dois sentidos', () => {
    has({ kind: 'nota', module: 'ingles', id: NOTE }, 'Cartões criados desta anotação', 'tide lamp');
    has({ kind: 'cartao', module: 'ingles', id: `mine:note:${NOTE}` }, 'Nasceu desta anotação', 'Farol fictício');
    has({ kind: 'nota', module: 'ingles', id: OTHER }, 'Citados nesta anotação', word.en);
    expect(related(wordRef)[0]?.label).toBe('Anotações que citam isto');
  });

  it('mostra onde a palavra aparece e os seus cartões num texto', () => {
    has({ kind: 'cartao', module: 'ingles', id: 'mine:segredo-do-farol' }, 'Aparece em', 'Canção inventada');
    has({ kind: 'musica', module: 'ingles', id: 'song-1' }, 'Cartões seus neste texto', 'lighthouse keeper');
  });
});

describe('abrir no módulo', () => {
  it('todo conteúdo aberto tem tela; anotação tratada não', () => {
    for (const { module, progress } of data) {
      for (const e of moduleEntries({ module, progress })) {
        const screen = contentScreen(e.ref, e.title, module, progress, 1);
        if (e.ref.kind === 'nota') expect(screen).toBeNull();
        else expect(screen, linkOf(e.ref)).not.toBeNull();
      }
    }
    const p = { ...emptyProgress(), notes: [{ id: NOTE, text: 'x', at: 1, status: 'nova' as const }] };
    expect(contentScreen({ kind: 'nota', module: 'ingles', id: NOTE }, 'x', ingles, p, 1)).toEqual({ name: 'note-process', first: NOTE });
  });
});

describe('guardados', () => {
  it('guarda e tira sem mexer no resto do progresso', () => {
    const p = sample();
    const on = setSaved(p, wordRef, true, 10);
    expect(isSaved(on, wordRef)).toBe(true);
    expect({ ...on, saved: undefined }).toEqual({ ...p, saved: undefined });
    expect(setSaved(on, wordRef, true, 99)).toBe(on);
    expect(savedRefs('ingles', on)).toEqual([{ ...wordRef, at: 10 }]);
    expect(isSaved(setSaved(on, wordRef, false, 11), wordRef)).toBe(false);
  });

  it('progresso antigo continua sem o campo, e dados estragados não entram', () => {
    expect(normalizeProgress(JSON.parse(JSON.stringify(emptyProgress()))).saved).toBeUndefined();
    expect(normalizeSaved({ 'nota:a': { at: 1, extra: 'x' }, 'nota:b': null, 'nota:c': { at: 'x' }, semtipo: { at: 1 } })).toEqual({ 'nota:a': { at: 1, extra: 'x' } });
    expect(normalizeSaved([1])).toBeUndefined();
  });

  it('duas abas guardam ao mesmo tempo sem perder; tirar numa vale na outra', () => {
    const base = setSaved(emptyProgress(), wordRef, true, 1);
    const nota: ContentRef = { kind: 'nota', module: 'ingles', id: NOTE };
    const a = setSaved(base, wordRef, false, 2);
    const b = setSaved(base, nota, true, 3);
    expect(Object.keys(mergeProgress(base, a, b).saved ?? {})).toEqual([`nota:${NOTE}`]);
  });
});
