import { beforeEach, describe, expect, it, vi } from 'vitest';
import { modules } from '../data/modules';
import { collectSave } from './saves';
import { setModuleShown, shownModules } from './shownModules';

const ids = () => shownModules().map((m) => m.id);
let data: Map<string, string>;

beforeEach(() => {
  data = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) });
});

describe('módulos na central', () => {
  it('por padrão, só idiomas, música e livros', () => {
    expect(ids()).toEqual(['ingles', 'frances', 'italiano', 'musica', 'livros']);
  });

  it('dá para esconder e mostrar qualquer um, na ordem de sempre', () => {
    setModuleShown('livros', false);
    setModuleShown('trabalho', true);
    expect(ids()).toEqual(['ingles', 'frances', 'italiano', 'musica', 'trabalho']);
    setModuleShown('livros', true);
    expect(ids()).toContain('livros');
  });

  it('o último visível não some', () => {
    for (const m of modules) setModuleShown(m.id, false);
    expect(ids()).toHaveLength(1);
  });

  it('escolha ilegível volta ao padrão', () => {
    data.set('alexandria:modulos-visiveis', '{quebrado');
    expect(ids()).toHaveLength(5);
  });

  it('módulo escondido continua nos salvamentos', () => {
    const hidden = modules.find((m) => m.hidden)!;
    data.set(hidden.storageKey, '{"cards":{}}');
    expect(Object.keys(collectSave(localStorage, 1).modules)).toEqual([hidden.storageKey]);
  });
});
