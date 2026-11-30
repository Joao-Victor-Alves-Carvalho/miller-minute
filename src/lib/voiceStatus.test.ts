import { describe, expect, it } from 'vitest';
import { clipPath, countByVoice, missingClips, pathOfUrl } from './voiceStatus';

describe('status das vozes no aparelho', () => {
  const index = { en: ['a1', 'b2', 'c3'], fr: ['d4'], it: [], pt: ['e5'] };
  const cached = new Set([clipPath('en', 'a1'), clipPath('pt', 'e5')]);

  it('lista só o que falta baixar', () => {
    expect(missingClips(index, cached)).toEqual(['voices/en/b2.mp3', 'voices/en/c3.mp3', 'voices/fr/d4.mp3']);
    expect(missingClips(index, new Set(['voices/en/a1.mp3', 'voices/en/b2.mp3', 'voices/en/c3.mp3', 'voices/fr/d4.mp3', 'voices/pt/e5.mp3']))).toEqual([]);
  });

  it('conta por idioma, sem mostrar idioma vazio', () => {
    expect(countByVoice(index, cached)).toEqual([
      { key: 'en', total: 3, saved: 1 },
      { key: 'fr', total: 1, saved: 0 },
      { key: 'pt', total: 1, saved: 1 },
    ]);
  });

  it('reconhece o áudio pelo endereço completo do site', () => {
    expect(pathOfUrl('https://exemplo.github.io/miller-minute/voices/fr/abc123.mp3')).toBe('voices/fr/abc123.mp3');
    expect(pathOfUrl('https://exemplo.github.io/miller-minute/voices/index.json')).toBeNull();
    expect(pathOfUrl('https://exemplo.github.io/miller-minute/icon.svg')).toBeNull();
  });
});
