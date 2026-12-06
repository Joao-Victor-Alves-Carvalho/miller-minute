import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { translationScripts } from '../data/translationScripts';
import { normalizeProgress } from './progress';
import { collectSave, describeSave, parseSave } from './saves';
import { matchesReference, saveTranslation, translationSides } from './translationScripts';
import { cleanText, VOICE_KEYS, voiceKeyFor } from './voiceKeys';
import { voiceTexts } from './voiceTexts';

describe('Completar roteiros', () => {
  it('traz dez roteiros ordenados do básico ao avançado e registra as falas nos quatro idiomas', () => {
    expect(translationScripts).toHaveLength(10);
    const levels = ['Básico', 'Intermediário', 'Avançado'];
    const order = translationScripts.map(({ level }) => levels.indexOf(level));
    expect(order).toEqual([...order].sort());
    expect(new Set(order).size).toBe(3);

    const catalog = new Set(voiceTexts().map(({ key, text }) => `${key}|${text}`));
    const ids = new Set<string>();
    for (const script of translationScripts) {
      expect(script.lines.length).toBeGreaterThanOrEqual(4);
      for (const line of script.lines) {
        expect(ids.has(line.id)).toBe(false);
        ids.add(line.id);
        for (const key of VOICE_KEYS) {
          const text = cleanText(line.text[key]);
          expect(text).not.toBe('');
          expect(catalog.has(`${key}|${text}`)).toBe(true);
        }
      }
    }
    expect(modules.filter(({ features }) => features.includes('translation-script')).map((module) => voiceKeyFor(module.speechLang)))
      .toEqual(['en', 'fr', 'it']);
  });

  it('inverte o idioma da fala e o da resposta sem misturar os rascunhos', () => {
    expect(translationSides('fr', 'from-portuguese')).toEqual({ source: 'pt', target: 'fr' });
    expect(translationSides('fr', 'to-portuguese')).toEqual({ source: 'fr', target: 'pt' });
    const first = saveTranslation(undefined, 'cafe', 'from-portuguese', 'cafe-1', 'Bonjour');
    const both = saveTranslation(first, 'cafe', 'to-portuguese', 'cafe-1', 'Bom dia');
    const updated = saveTranslation(both, 'cafe', 'from-portuguese', 'cafe-2', 'Merci');
    expect(first.cafe?.['to-portuguese']).toBeUndefined();
    expect(updated.cafe).toEqual({
      'from-portuguese': { 'cafe-1': 'Bonjour', 'cafe-2': 'Merci' },
      'to-portuguese': { 'cafe-1': 'Bom dia' },
    });
  });

  it('inclui rascunhos nos salvamentos e mantém compatibilidade com dados antigos', () => {
    const key = 'miller-hub:frances:v1';
    expect(normalizeProgress({}).translationDrafts).toBeUndefined();
    const drafts = saveTranslation(undefined, 'cafe', 'from-portuguese', 'cafe-1', 'Bonjour');
    const raw = JSON.stringify(normalizeProgress({ translationDrafts: drafts }));
    const saved = collectSave({ getItem: (itemKey) => itemKey === key ? raw : null }, 1);
    expect(describeSave(saved)).toContain('1 roteiro praticado');
    const result = parseSave(JSON.stringify(saved), 2);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.modules[key]).toMatchObject({ translationDrafts: drafts });
  });

  it('compara a versão de referência tolerando caixa e pontuação sem ignorar acentos', () => {
    expect(matchesReference(" J’ai réservé, merci. ", "j'ai réservé merci")).toBe(true);
    expect(matchesReference('está là', 'está lá')).toBe(false);
    expect(matchesReference(' ', 'Bonjour.')).toBe(false);
  });
});
