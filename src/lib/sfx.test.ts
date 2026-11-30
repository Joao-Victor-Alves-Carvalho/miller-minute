import { describe, expect, it } from 'vitest';
import { encodeWav, tonesDuration } from './sfx';

describe('efeitos sonoros em arquivo', () => {
  it('gera um WAV mono de 16 bits válido', () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1, -1, 2]);
    const wav = new DataView(encodeWav(samples, 44100));
    const text = (o: number, n: number) => String.fromCharCode(...Array.from({ length: n }, (_, i) => wav.getUint8(o + i)));
    expect(text(0, 4)).toBe('RIFF');
    expect(text(8, 4)).toBe('WAVE');
    expect(wav.getUint16(22, true)).toBe(1);
    expect(wav.getUint32(24, true)).toBe(44100);
    expect(wav.getUint32(40, true)).toBe(samples.length * 2);
    expect(wav.byteLength).toBe(44 + samples.length * 2);
    expect(wav.getInt16(44 + 3 * 2, true)).toBe(0x7fff);
    expect(wav.getInt16(44 + 5 * 2, true)).toBe(0x7fff); // valor acima de 1 é limitado
    expect(wav.getInt16(44 + 4 * 2, true)).toBe(-0x8000);
  });

  it('duração cobre a última nota', () => {
    expect(tonesDuration([{ freq: 440, at: 0.3, dur: 0.4 }])).toBeCloseTo(0.82);
  });
});
