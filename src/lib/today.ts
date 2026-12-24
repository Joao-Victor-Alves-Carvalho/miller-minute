/**
 * Plano "Hoje": o caminho do dia em até 3 etapas curtas, todas sem internet.
 * 1) revisar; 2) ouvir ou ler; 3) falar (nos idiomas) ou aplicar (nas outras disciplinas).
 * É uma sugestão, não uma meta: nada é cobrado, e o plano recomeça limpo no dia seguinte.
 * As atividades se alternam por dia (prática variada) e saem dos recursos do módulo.
 */
import type { Situation, SituationRecord } from './chat';
import { doneToday, type Activity, type Progress } from './progress';
import { DAY, startOfDay } from './srs';

export type PlanSlot = 'review' | 'input' | 'speak' | 'apply';

export interface PlanStep {
  slot: PlanSlot;
  activity: Activity;
  emoji: string;
  title: string;
  desc: string;
  minutes: number;
  /** Id da história ou da conversa sugerida (quando houver). */
  targetId?: string;
  done: boolean;
}

/** Atividades que cumprem cada etapa: qualquer uma delas vale, não só a sugerida. */
const COUNTS: Record<PlanSlot, readonly Activity[]> = {
  review: ['session'],
  input: ['story', 'ear'],
  speak: ['chat', 'call', 'flight'],
  apply: ['case', 'explain'],
};

const DONE_TITLE: Record<PlanSlot, string> = { review: 'Revisar', input: 'Ouvir e ler', speak: 'Falar', apply: 'Aplicar' };

interface Unlockable {
  id: string;
  unlockAt: number;
}

/** Próximo item liberado: o primeiro ainda não feito; se todos foram feitos, o feito menos vezes. */
export function pickNext<T extends Unlockable>(list: readonly T[], records: Readonly<Record<string, SituationRecord>>, seenWords: number): T | undefined {
  const open = list.filter((x) => seenWords >= x.unlockAt);
  return open.find((x) => !records[x.id]) ?? [...open].sort((a, b) => (records[a.id]?.done ?? 0) - (records[b.id]?.done ?? 0))[0];
}

export interface PlanContent {
  stories: readonly (Unlockable & { title: string })[];
  chats: readonly Situation[];
  /** Recursos do módulo que podem entrar no plano (já filtrados pelos interruptores). */
  has: { ear: boolean; flight: boolean; cases: boolean; explain: boolean };
  /** Voo de teste em andamento ou reteste sugerido: passa na frente da conversa. */
  flightWaiting: boolean;
  /** Há revisões vencendo ou itens novos liberados hoje. */
  hasWork: boolean;
}

export function buildTodayPlan(progress: Progress, now: number, content: PlanContent): PlanStep[] {
  const done = doneToday(progress, now);
  const seen = Object.keys(progress.cards).length;
  const day = Math.round(startOfDay(now) / DAY);
  const rotate = <T,>(list: readonly T[], turn = day): T | undefined => list[turn % list.length];
  type Option = Omit<PlanStep, 'slot' | 'done'>;

  const story = pickNext(content.stories, progress.stories, seen);
  const chat = pickNext(content.chats, progress.situations, seen);

  const input: Option[] = [];
  if (story) input.push({ activity: 'story', emoji: '📖', title: story.title, desc: 'Ouça, leia e responda 3 perguntas', minutes: 10, targetId: story.id });
  if (content.has.ear) input.push({ activity: 'ear', emoji: '🎧', title: 'Ditado', desc: 'Ouça 6 frases e escreva', minutes: 10 });

  const speak: Option[] = [];
  if (chat) speak.push({ activity: 'chat', emoji: chat.emoji, title: chat.title, desc: 'Uma conversa do começo ao fim', minutes: 10, targetId: chat.id });
  const flight: Option = { activity: 'flight', emoji: '🛫', title: 'Voo de teste', desc: 'Fale, repare e fale de novo', minutes: 10 };
  if (content.has.flight) speak.push(flight);

  const apply: Option[] = [];
  if (content.has.cases) apply.push({ activity: 'case', emoji: '🧩', title: 'Resolver um caso', desc: 'Decida e veja a consequência', minutes: 10 });
  if (content.has.explain) apply.push({ activity: 'explain', emoji: '🗣️', title: 'Explicar um conceito', desc: 'Com as suas palavras, sem consultar', minutes: 8 });

  const step = (slot: PlanSlot, option: Option | undefined, nothingToDo = false): PlanStep[] => {
    if (!option) return [];
    const isDone = nothingToDo || COUNTS[slot].some((a) => done.includes(a));
    return [{ slot, ...option, done: isDone, ...(isDone && { title: DONE_TITLE[slot], desc: nothingToDo ? 'Em dia' : 'Feito hoje' }) }];
  };

  return [
    ...step('review', { activity: 'session', emoji: '🚀', title: 'Viagem de revisão', desc: 'O que está pedindo revisão e palavras novas', minutes: 15 }, !content.hasWork && !done.includes('session')),
    ...step('input', rotate(input)),
    // Troca a cada 2 dias, para não andar em par fixo com a etapa de ouvir e ler.
    ...step('speak', content.has.flight && content.flightWaiting ? flight : rotate(speak, Math.floor(day / 2))),
    ...step('apply', rotate(apply)),
  ];
}
