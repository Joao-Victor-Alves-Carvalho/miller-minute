import { describe, expect, it } from 'vitest';
import { CHORDS, INTERVALS, musicEarRound, musicEarTones } from './musicEar';

describe('treino de ouvido musical', () => {
  it('mistura dez questões com as distâncias corretas', () => {
    const intervals = musicEarRound('intervalos', () => 0.4);
    const chords = musicEarRound('acordes', () => 0.7);
    const sizes = [3, 4, 7, 12];
    expect(intervals).toHaveLength(10);
    expect(chords).toHaveLength(10);
    expect(new Set(intervals.map((question) => question.answer)).size).toBe(4);
    expect(new Set(chords.map((question) => question.answer)).size).toBe(2);
    for (const { answer, notes } of intervals) {
      expect(notes[1]! - notes[0]!).toBe(sizes[INTERVALS.findIndex((name) => name === answer)]);
    }
    for (const { answer, notes } of chords) {
      expect(notes.map((note) => note - notes[0]!)).toEqual([0, answer === CHORDS[0] ? 3 : 4, 7]);
    }
  });

  it('toca intervalos em sequência e as notas do acorde juntas', () => {
    expect(musicEarTones([69, 81], 'intervalos').map(({ at, freq }) => [at, freq])).toEqual([[0, 440], [0.53, 880]]);
    expect(musicEarTones([60, 64, 67], 'acordes').map(({ at }) => at)).toEqual([0, 0, 0]);
  });
});
