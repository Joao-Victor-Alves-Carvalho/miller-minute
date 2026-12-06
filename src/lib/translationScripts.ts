import { phraseKey } from './phraseText';
import type { VoiceKey } from './voiceKeys';

export type TranslationDirection = 'from-portuguese' | 'to-portuguese';
export type ScriptLanguage = Exclude<VoiceKey, 'pt'>;

export interface TranslationLine {
  id: string;
  speaker: 0 | 1;
  text: Record<VoiceKey, string>;
}

export interface TranslationScript {
  id: string;
  title: string;
  context: string;
  level: 'Básico' | 'Intermediário' | 'Avançado';
  speakers: readonly [string, string];
  lines: readonly TranslationLine[];
}

export type TranslationDrafts = Record<string, Partial<Record<TranslationDirection, Record<string, string>>>>;

export const translationDirections = ['from-portuguese', 'to-portuguese'] as const;

export function translationSides(language: ScriptLanguage, direction: TranslationDirection): {
  source: VoiceKey;
  target: VoiceKey;
} {
  return direction === 'from-portuguese'
    ? { source: 'pt', target: language }
    : { source: language, target: 'pt' };
}

export function normalizeTranslationDrafts(value: unknown): TranslationDrafts | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const scripts = value as Record<string, TranslationDrafts[string] | null>;
  return Object.fromEntries(Object.entries(scripts).flatMap(([id, turns]) => {
    if (!turns || typeof turns !== 'object' || Array.isArray(turns)) return [];
    const directions = translationDirections.flatMap((direction) => {
      const answers = turns[direction];
      if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return [];
      return [[direction, Object.fromEntries(Object.entries(answers).filter(([, text]) => typeof text === 'string'))]];
    });
    return directions.length ? [[id, Object.fromEntries(directions)]] : [];
  }));
}

export function saveTranslation(
  drafts: TranslationDrafts | undefined, script: string, direction: TranslationDirection, line: string, text: string,
): TranslationDrafts {
  const entry = drafts?.[script];
  return { ...drafts, [script]: { ...entry, [direction]: { ...entry?.[direction], [line]: text } } };
}

export function hasTranslation(entry: TranslationDrafts[string]): boolean {
  return translationDirections.some((direction) => Object.values(entry[direction] ?? {}).some((text) => text.trim()));
}

/** Compara com a versão de referência e mantém os acentos do idioma. */
export function matchesReference(answer: string, reference: string): boolean {
  return !!phraseKey(answer) && phraseKey(answer) === phraseKey(reference);
}
