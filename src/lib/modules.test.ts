import { afterEach, describe, expect, it } from 'vitest';
import { itemsById } from '../data/packs';
import { moduleById, modules } from '../data/modules';
import { frances1 } from '../data/modules/frances';
import { leisDoPoder } from '../data/modules/livros';
import { musica1 } from '../data/modules/musica';
import { buildPuzzle, checkTranslation } from './exercises';
import { modeFor, resolveMode } from './modes';
import { allowedMode, ENGLISH, greetingFor, labelFor, setSubject } from './subject';
import { buildSession } from './session';
import { unlockedPacks } from './progress';
import { voiceTexts } from './voiceTexts';

function seeded(seed = 11): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

afterEach(() => setSubject(ENGLISH));

describe('central de módulos', () => {
  it('o inglês continua sendo o Miller Minute, com a chave antiga de progresso', () => {
    const en = moduleById('ingles')!;
    expect(en.name).toBe('Miller Minute');
    expect(en.storageKey).toBe('loop-english:v1');
    expect(en.status).toBe('ativo');
  });

  it('ids e chaves únicos; todo item de conteúdo é achado pelo id', () => {
    expect(new Set(modules.map((m) => m.id)).size).toBe(modules.length);
    expect(new Set(modules.map((m) => m.storageKey)).size).toBe(modules.length);
    for (const m of modules) {
      for (const pack of m.packs) {
        const ids = pack.items.map((i) => i.id);
        expect(new Set(ids).size, pack.id).toBe(ids.length);
        for (const id of ids) {
          expect(id.endsWith(':'), id).toBe(false);
          expect(itemsById.get(id)).toBeDefined();
        }
      }
    }
  });

  it('primeiros conteúdos das novas disciplinas', () => {
    expect(moduleById('frances')!.packs[0]!.items.length).toBeGreaterThanOrEqual(50);
    expect(moduleById('italiano')!.packs[0]!.items.length).toBeGreaterThanOrEqual(50);
    expect(musica1.items.length).toBeGreaterThanOrEqual(30);
    expect(leisDoPoder.items).toHaveLength(48);
    expect(leisDoPoder.items.map((item) => Number(/^Lei (\d+)/.exec(item.en)?.[1])))
      .toEqual(Array.from({ length: 48 }, (_, i) => i + 1));
    expect(moduleById('trabalho')!.features).toContain('cards');
  });

  it('novos pacotes estão disponíveis desde o início e têm vozes no idioma do módulo', () => {
    const voices = voiceTexts();
    for (const [moduleId, packId, voice, count] of [
      ['frances', 'fr2', 'fr', 24],
      ['italiano', 'it2', 'it', 24],
      ['livros', 'lvfbi', 'pt', 12],
    ] as const) {
      const module = moduleById(moduleId)!;
      const pack = unlockedPacks(module.packs, {}).find((entry) => entry.id === packId);
      expect(pack?.items).toHaveLength(count);
      for (const item of pack!.items) {
        expect(voices).toContainEqual({ key: voice, text: item.en });
      }
    }
  });

  it('todo módulo tem cartões próprios, galáxia e hangar (ideias compartilhadas)', () => {
    for (const m of modules) for (const f of ['galaxy', 'hangar', 'cards', 'mistakes'] as const) expect(m.features).toContain(f);
  });
});

describe('motor compartilhado com a disciplina ativa', () => {
  it('rótulos e saudação seguem o idioma', () => {
    setSubject(moduleById('frances')!);
    expect(labelFor('pt-en-choice')).toBe('Como se diz em francês?');
    expect(greetingFor(20)).toBe('Bonsoir');
    setSubject(moduleById('musica')!);
    expect(labelFor('pt-en-choice')).toBe('Qual é o termo?');
  });

  it('disciplina de conceitos não pede áudio, microfone nem frase', () => {
    const music = moduleById('musica')!;
    setSubject(music);
    const item = musica1.items[0]!;
    for (let slot = 0; slot < 6; slot++) {
      for (const box of [0, 2, 5]) expect(music.modes).toContain(modeFor(box, slot, item));
    }
    expect(resolveMode('speak', item, { audio: true, mic: true })).toBe('pt-en-choice');
  });

  it('livros: só escolher, nos dois sentidos (leis são frases longas)', () => {
    setSubject(moduleById('livros')!);
    expect(allowedMode('pt-en-type', 5)).toBe('pt-en-choice');
    const steps = buildSession([], leisDoPoder.items.slice(0, 4), {}, seeded());
    for (const s of steps) expect(['en-pt-choice', 'pt-en-choice']).toContain(s.mode);
  });

  it('frases com acento funcionam nos formatos de frase', () => {
    setSubject(moduleById('frances')!);
    const ete = { id: 'x:ete', en: 'été', pt: 'verão', pos: 'substantivo' as const, ex: "L'été est très chaud ici.", exPt: 'O verão é muito quente aqui.' };
    const puzzle = buildPuzzle(ete, frances1.items, seeded())!;
    expect(puzzle.answer).toEqual(["L'été", 'est', 'très', 'chaud', 'ici']);
    expect(checkTranslation(ete, "l'ete est tres chaud ici")?.ok).toBe(true);
  });
});
