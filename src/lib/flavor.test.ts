import { afterEach, describe, expect, it } from 'vitest';
import { moduleById, modules } from '../data/modules';
import { count, factOfDay, flavor, flavorOf, num } from './flavor';
import { medals } from './medals';
import { ENGLISH, setSubject } from './subject';

afterEach(() => setSubject(ENGLISH));

const DAY = 86_400_000;
const NOON = Date.UTC(2026, 10, 30, 15);
const text = (parts: string[]) => parts.join('');

describe('tema de cada módulo', () => {
  it('idiomas mantêm o tema de Miller; as outras disciplinas têm o seu', () => {
    for (const id of ['ingles', 'frances', 'italiano']) expect(moduleById(id)!.flavor).toBe('miller');
    expect(moduleById('musica')!.flavor).toBe('musica');
    expect(moduleById('livros')!.flavor).toBe('livros');
    expect(moduleById('trabalho')!.flavor).toBe('trabalho');
  });

  it('o inglês continua com os textos de Miller e sem curiosidade do dia', () => {
    const f = flavorOf('miller');
    expect(f.title).toBe('Tempo de Miller');
    expect(text(f.today(60 * 60_000)[0]!.parts)).toContain('planeta de Miller');
    expect(factOfDay(f, NOON)).toBeNull();
  });

  it('música, livros e trabalho falam do próprio assunto e nunca de Miller', () => {
    for (const id of ['musica', 'livros', 'trabalho'] as const) {
      const f = flavorOf(id);
      const all = [f.title, f.total(3_600_000), ...f.today(3_600_000).map((l) => text(l.parts)), text(f.landing(600_000).parts), text(f.progress(3_600_000).parts), f.medals.hour.title, f.medals.tenhours.title, ...f.facts].join(' ');
      expect(all).not.toMatch(/Miller|Gargantua|Terra/);
      expect(f.facts.length).toBeGreaterThanOrEqual(6);
    }
    expect(text(flavorOf('livros').today(10 * 60_000)[0]!.parts)).toContain('5 páginas');
    expect(text(flavorOf('trabalho').landing(50 * 60_000).parts)).toContain('2 pomodoros');
    expect(text(flavorOf('musica').today(60_000)[1]!.parts)).toContain('60 semínimas');
  });

  it('curiosidade do dia: a mesma no dia, outra no dia seguinte', () => {
    const f = flavorOf('musica');
    expect(factOfDay(f, NOON)).toBe(factOfDay(f, NOON + 60_000));
    expect(factOfDay(f, NOON + DAY)).not.toBe(factOfDay(f, NOON));
  });

  it('medalhas de tempo seguem o módulo aberto', () => {
    const hour = medals.find((m) => m.id === 'hour')!;
    expect(hour.title).toBe('Uma hora em Miller');
    setSubject(moduleById('musica')!);
    expect(flavor().title).toBe('Tempo de ensaio');
    expect(hour.title).toBe('Uma hora de ensaio');
    expect(medals.find((m) => m.id === 'tenhours')!.emoji).toBe('🎻');
  });

  it('números e plurais em português', () => {
    expect(num(0.4)).toBe('0,4');
    expect(num(1250)).toBe('1.250');
    expect(count(1, 'pomodoro', 'pomodoros')).toBe('1 pomodoro');
    expect(count(1.4, 'pomodoro', 'pomodoros')).toBe('1,4 pomodoro');
    expect(count(2, 'pomodoro', 'pomodoros')).toBe('2 pomodoros');
    expect(count(0, 'partida', 'partidas')).toBe('0 partidas');
    expect(count(1500, 'semínima', 'semínimas')).toBe('1.500 semínimas');
    expect(text(flavorOf('trabalho').today(25 * 60_000)[0]!.parts)).toContain('1 pomodoro de 25');
  });

  it('todo módulo tem um tema válido', () => {
    for (const m of modules) expect(flavorOf(m.flavor).title).toBeTruthy();
  });
});
