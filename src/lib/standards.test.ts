import { describe, expect, it } from 'vitest';
import { planetFor } from '../data/galaxy';
import { modules } from '../data/modules';
import { EXPERIMENTS, experimentEnabled } from './beta';
import { flavorOf } from './flavor';
import { voiceKeyFor } from './voiceKeys';

/**
 * Padrões da Alexandria, cobrados pelo CI. Se um teste daqui falhar, o módulo novo (ou a mudança)
 * saiu do padrão combinado com o João: veja "Checklist de padrões" no AGENTS.md.
 */
/** Ícones que existem em public/modules (lista feita pelo Vite, sem ler o disco à mão). */
const ICONS = new Set(Object.keys(import.meta.glob('/public/modules/*.svg')).map((path) => path.split('/').pop()));

describe('padrões de todo módulo', () => {
  for (const m of modules) {
    describe(`${m.area} (${m.id})`, () => {
      it('tem ícone desenhado em public/modules/<id>.svg', () => {
        expect(ICONS.has(`${m.id}.svg`), `falta public/modules/${m.id}.svg`).toBe(true);
      });

      it('tem voz (idioma estudado ou português)', () => {
        expect(voiceKeyFor(m.speechLang), 'speechLang precisa ser um idioma com voz (ex.: pt-BR)').not.toBeNull();
      });

      it('idiomas usam o tema de Miller; os outros têm tema próprio com curiosidades', () => {
        const f = flavorOf(m.flavor);
        if (m.target) expect(m.flavor).toBe('miller');
        else {
          expect(m.flavor, 'disciplina sem idioma precisa de tema próprio').not.toBe('miller');
          expect(f.facts.length, 'tema precisa de pelo menos 6 curiosidades verificáveis').toBeGreaterThanOrEqual(6);
        }
      });

      it('tem o núcleo do motor compartilhado', () => {
        for (const f of ['galaxy', 'hangar', 'cards', 'mistakes', 'progress'] as const) expect(m.features, `falta o recurso "${f}"`).toContain(f);
      });

      it('recurso específico é marcado em features', () => {
        expect(m.features.includes('cases'), 'casos precisam do recurso "cases" no registro').toBe(!!m.caseArchive);
      });

      it('todo pacote tem planeta com nome próprio na galáxia', () => {
        for (const pack of m.packs) expect(planetFor(pack).emoji, `pacote ${pack.id} sem planeta em src/data/galaxy.ts`).not.toBe('🪐');
      });
    });
  }

  it('temas próprios não falam de Miller', () => {
    for (const m of modules.filter((x) => !x.target)) {
      const f = flavorOf(m.flavor);
      const all = [f.title, f.total(3_600_000), ...f.today(3_600_000).map((l) => l.parts.join('')), f.landing(600_000).parts.join(''), f.medals.hour.title, f.medals.tenhours.title, ...f.facts].join(' ');
      expect(all, m.id).not.toMatch(/Miller|Gargantua/);
    }
  });

  it('recursos beta nascem ligados (o João desliga em Ajustes)', () => {
    for (const e of EXPERIMENTS) if (e.available) expect(experimentEnabled(e.id), `${e.id} deveria nascer ligado`).toBe(true);
  });
});

describe('conteúdo narrativo por módulo', () => {
  it('exige conteúdo no registro para os módulos que oferecem situações, histórias ou cenas', () => {
    for (const module of modules) {
      for (const feature of ['situations', 'stories', 'scenes'] as const) {
        if (module.features.includes(feature)) expect(module[feature]?.length, `${module.id}/${feature}`).toBeGreaterThan(0);
      }
    }
  });
});
