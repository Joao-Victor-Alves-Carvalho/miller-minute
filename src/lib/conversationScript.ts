import { scriptRoles, type ScriptRole, type StartingScript } from '../data/conversationScripts';
import type { Item, Pack } from '../data/types';
import { phrasesOf, type Situation } from './chat';
import { phraseKey, type PhrasePair } from './phraseText';
import type { Progress } from './progress';
import { DAY, type CardState } from './srs';

interface Candidate extends PhrasePair {
  source: string;
  priority: number;
}

export interface ScriptLine extends PhrasePair {
  id: ScriptRole;
  title: string;
  source: string;
}

function roleOf({ en, pt }: PhrasePair): ScriptRole | undefined {
  const text = phraseKey(pt).normalize('NFD').replace(/\p{M}+/gu, '');
  if (/\b(repetir|repita|dizer de novo|falar .*devagar|mais lentamente)\b/.test(text)) return 'repeat';
  if (/\b(foi (um )?prazer (falar|conversar)|ate (logo|mais|amanha|a proxima)|tenho que ir|obrigad[oa] pel[oa] (seu )?tempo)\b/.test(text)) return 'close';
  if (/\b(meu nome e|me chamo|sou do brasil|sou da cidade|prazer em (conhecer|te conhecer))\b/.test(text)) return 'intro';
  if (/^(eu )?(trabalho (com|em|na|no|numa|num|para|de)|atuo (como|na|no|com|em)|cuido de|faco parte da equipe)\b/.test(text)) return 'work';
  if (pt.includes('?') || en.includes('?')) return 'question';
  return undefined;
}

function reviewPriority(card: CardState | undefined, now: number): number {
  if (!card) return 0;
  if (card.due <= now + 3 * DAY) return 30;
  return card.lastSeen >= now - 14 * DAY ? 10 : 0;
}

function itemCandidates(items: readonly Item[], source: string, priority: number, progress: Progress, now: number): Candidate[] {
  return items.flatMap((item) => {
    const weight = priority + reviewPriority(progress.cards[item.id], now);
    return [
      { en: item.en, pt: item.pt, source, priority: weight },
      ...(item.ex && item.exPt ? [{ en: item.ex, pt: item.exPt, source, priority: weight - 1 }] : []),
    ];
  });
}

/** Pacotes com frases prontas para ensaiar uma conversa. */
const CONVERSATION_PACKS = new Set(['conversa', 'papo', 'planos']);

export function buildConversationScript(
  progress: Progress, packs: readonly Pack[], situations: readonly Situation[], defaults: StartingScript, now: number,
  mineTitle: string,
): ScriptLine[] {
  const candidates = [
    ...itemCandidates(progress.custom.filter((item) => !item.deviceVoice), mineTitle, 8, progress, now),
    ...packs.filter((pack) => CONVERSATION_PACKS.has(pack.id)).flatMap((pack) => itemCandidates(pack.items, pack.title, 5, progress, now)),
    ...situations.filter((situation) => (progress.situations[situation.id]?.done ?? 0) > 0).flatMap(
      (situation) => phrasesOf(situation, true).map(({ text, pt }) => ({ en: text, pt, source: situation.title, priority: 6 })),
    ),
  ].sort((a, b) => b.priority - a.priority);
  const selected = new Set<string>();

  return scriptRoles.map(({ id, title }) => {
    const match = candidates.find((candidate) => roleOf(candidate) === id && !selected.has(phraseKey(candidate.en)));
    const phrase = match ?? { ...defaults[id], source: 'Roteiro de partida' };
    selected.add(phraseKey(phrase.en));
    return { id, title, en: phrase.en, pt: phrase.pt, source: phrase.source };
  });
}
