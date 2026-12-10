import { startingScripts } from '../data/conversationScripts';
import { crewChapters } from '../data/crew';
import { modules } from '../data/modules';
import { translationScripts } from '../data/translationScripts';
import { pairWords } from './pronunciation';
import { cleanText, voiceKeyFor, type VoiceKey } from './voiceKeys';

/**
 * Tudo o que o app fala em voz alta, por voz: palavras e exemplos de todos os módulos e, no
 * inglês, as falas das situações, cenas, histórias e do diário da tripulação.
 * Não entram textos criados na hora (cartões seus e respostas da IA): esses usam a voz do celular.
 */
export function voiceTexts(): { key: VoiceKey; text: string }[] {
  const out = new Map<string, { key: VoiceKey; text: string }>();
  const add = (key: VoiceKey, text: string | undefined) => {
    if (!text) return;
    const t = cleanText(text);
    if (t) out.set(`${key}|${t}`, { key, text: t });
  };
  for (const m of modules) {
    const key = voiceKeyFor(m.speechLang);
    if (!key) continue;
    for (const pack of m.packs) {
      for (const item of pack.items) {
        add(key, item.en);
        add(key, item.ex);
      }
    }
    if (m.features.includes('pronunciation')) {
      for (const word of pairWords()) add(key, word);
    }
    if (m.features.includes('conversation-script')) {
      for (const line of Object.values(startingScripts[key] ?? {})) add(key, line.en);
    }
    if (m.features.includes('translation-script')) {
      for (const script of translationScripts) {
        for (const line of script.lines) {
          add(key, line.text[key]);
          add('pt', line.text.pt);
        }
      }
    }
    for (const script of [...(m.situations ?? []), ...(m.scenes ?? [])]) {
      for (const step of script.steps) {
        if (step.kind === 'choose') for (const option of step.options) add(key, option.text);
        else add(key, step.text);
      }
    }
    const readings = [...(m.stories ?? []), ...(m.features.includes('crew') ? crewChapters : [])];
    for (const story of readings) for (const line of story.sentences) add(key, line.en);
  }
  return [...out.values()];
}
