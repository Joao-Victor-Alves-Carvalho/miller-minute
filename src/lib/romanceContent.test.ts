import { describe, expect, it } from 'vitest';
import { modules } from '../data/modules';
import { scenes } from '../data/scenes';
import { situations } from '../data/situations';
import { stories } from '../data/stories';
import { voiceTexts } from './voiceTexts';
import { cleanText, voiceKeyFor } from './voiceKeys';

describe('situações, histórias e pacotes de francês e italiano', () => {
  it('mantém o conteúdo inglês no registro e as coleções separadas por idioma', () => {
    const english = modules.find(({ speechLang }) => speechLang === 'en-US')!;
    expect(english.situations).toBe(situations);
    expect(english.scenes).toBe(scenes);
    expect(english.stories).toBe(stories);
  });

  it('oferece exemplos bilíngues, escolhas explicadas e áudio do idioma ativo', () => {
    const voices = new Set(voiceTexts().map(({ key, text }) => `${key}|${text}`));
    for (const language of ['fr-FR', 'it-IT']) {
      const module = modules.find(({ speechLang }) => speechLang === language)!;
      const key = voiceKeyFor(language)!;
      const all = module.packs.flatMap((pack) => pack.items);
      expect(all.length).toBeGreaterThanOrEqual(395);
      expect(all.length).toBeLessThanOrEqual(420);
      expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
      const audio = (text: string) => expect(voices.has(`${key}|${cleanText(text)}`)).toBe(true);
      for (const item of module.packs.slice(3).flatMap(({ items }) => items)) {
        expect(item.ex?.trim()).toBeTruthy();
        expect(item.exPt?.trim()).toBeTruthy();
        audio(item.en);
        audio(item.ex!);
      }
      expect(module.situations).toHaveLength(4);
      for (const script of module.situations!) {
        for (const step of script.steps) {
          if (step.kind !== 'choose') {
            audio(step.text);
            continue;
          }
          expect(step.options.filter(({ ok }) => ok)).toHaveLength(1);
          for (const option of step.options) {
            if (!option.ok) expect(option.why?.trim()).toBeTruthy();
            audio(option.text);
          }
        }
      }
      expect(module.stories).toHaveLength(3);
      for (const story of module.stories!) {
        expect(story.questions).toHaveLength(3);
        for (const question of story.questions) {
          expect(question.options.filter(({ ok }) => ok)).toHaveLength(1);
          expect(question.why.trim()).toBeTruthy();
        }
        for (const sentence of story.sentences) {
          expect(sentence.pt.trim()).toBeTruthy();
          audio(sentence.en);
        }
      }
    }
  });
});
