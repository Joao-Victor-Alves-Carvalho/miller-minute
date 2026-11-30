import { describe, expect, it } from 'vitest';
import { moduleById } from '../data/modules';
import { leisDoPoder } from '../data/modules/livros';
import { musica1 } from '../data/modules/musica';
import { situations } from '../data/situations';
import { ttsText, voiceHash, voiceKeyFor, voicePath } from './voiceKeys';
import { voiceTexts } from './voiceTexts';

describe('vozes gravadas', () => {
  it('nome do arquivo estável e igual para o mesmo texto', () => {
    expect(voiceHash('Hello')).toBe(voiceHash('  Hello '));
    expect(voiceHash('Hello')).not.toBe(voiceHash('hello'));
    expect(voicePath('en', 'Hello')).toMatch(/^voices\/en\/[0-9a-z]+\.mp3$/);
  });

  it('idioma da voz por módulo, com português nas disciplinas de conceitos', () => {
    expect(voiceKeyFor('en-US')).toBe('en');
    expect(voiceKeyFor('fr-FR')).toBe('fr');
    expect(voiceKeyFor('it-IT')).toBe('it');
    for (const id of ['musica', 'livros', 'trabalho']) expect(voiceKeyFor(moduleById(id)!.speechLang)).toBe('pt');
    expect(voiceKeyFor(null)).toBeNull();
  });

  it('lista inclui palavras, exemplos e falas de todas as vozes, sem repetir', () => {
    const list = voiceTexts();
    const has = (key: string, text: string) => list.some((t) => t.key === key && t.text === text);
    expect(has('en', 'remember')).toBe(true);
    expect(has('en', 'I remember you.')).toBe(true);
    const firstLine = situations[0]!.steps.find((s) => s.kind === 'them');
    expect(firstLine && 'text' in firstLine && has('en', firstLine.text)).toBe(true);
    expect(has('fr', 'Bonjour')).toBe(true);
    expect(has('it', 'Ciao')).toBe(true);
    expect(has('pt', musica1.items[0]!.en)).toBe(true);
    expect(has('pt', leisDoPoder.items[0]!.en)).toBe(true);
    expect(new Set(list.map((t) => `${t.key}|${t.text}`)).size).toBe(list.length);
  });

  it('texto para a voz em português fica natural', () => {
    expect(ttsText('pt', 'Sustenido (♯)')).toBe('Sustenido');
    expect(ttsText('pt', 'Piano (p)')).toBe('Piano');
    expect(ttsText('pt', 'Lei 1 · Não ofusque quem está acima')).toBe('Lei 1: Não ofusque quem está acima');
    expect(ttsText('pt', 'Compasso 3/4')).toBe('Compasso três por quatro');
    expect(ttsText('en', 'Hello…')).toBe('Hello...');
  });
});
