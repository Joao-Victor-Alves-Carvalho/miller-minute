import type { PhrasePair } from './phraseText';
import { phraseKey } from './phraseText';
import { DAY } from './srs';

/**
 * Voo de teste (beta, inglês): falar sem preparo sobre um tema simples, achar onde travou, reparar
 * cada trava conforme a causa e voar de novo. Produção com correção + recuperação; o reteste depois
 * de 2 dias traz a repetição espaçada. Sem nota e sem placar; pode ser interrompido e retomado.
 */

export type SnagCause = 'unknown' | 'confused' | 'blank';

export const CAUSE_LABEL: Record<SnagCause, string> = {
  unknown: 'Não sabia',
  confused: 'Confundi',
  blank: 'Não lembrei na hora',
};

/** Até 3 travas por voo. */
export const MAX_SNAGS = 3;
/** Gravação de até 2 minutos. */
export const FLIGHT_MAX_MS = 2 * 60_000;
/** Reteste sugerido 2 dias depois do novo voo. */
export const RETEST_DAYS = 2;
/** Áudios guardados: os dos 5 últimos temas. */
export const KEEP_TOPICS = 5;
/** Segundos para falar na rodada rápida. */
export const QUICK_SECONDS = 5;

export interface FlightTopic {
  id: string;
  pt: string;
  en: string;
}

/** Temas simples, do dia a dia, para falar sem preparo. */
export const FLIGHT_TOPICS: readonly FlightTopic[] = [
  { id: 'dia', pt: 'Como foi o seu dia ontem', en: 'How was your day yesterday?' },
  { id: 'casa', pt: 'A casa ou o bairro onde você mora', en: 'Describe your home or neighborhood.' },
  { id: 'trabalho', pt: 'O que você faz no trabalho', en: 'What do you do at work?' },
  { id: 'comida', pt: 'Sua comida favorita e como se faz', en: 'Your favorite food and how to make it.' },
  { id: 'viagem', pt: 'Uma viagem que você lembra', en: 'A trip you remember.' },
  { id: 'fimdesemana', pt: 'Seus planos para o fim de semana', en: 'Your plans for the weekend.' },
  { id: 'filme', pt: 'Um filme ou série que você recomenda', en: 'A movie or series you recommend.' },
  { id: 'amigo', pt: 'Um amigo ou pessoa da família', en: 'A friend or family member.' },
  { id: 'rotina', pt: 'Sua rotina de manhã', en: 'Your morning routine.' },
  { id: 'cidade', pt: 'O que um turista deve fazer na sua cidade', en: 'What should a tourist do in your city?' },
  { id: 'hobby', pt: 'Algo que você gosta de fazer no tempo livre', en: 'Something you like to do in your free time.' },
  { id: 'problema', pt: 'Um problema que você resolveu recentemente', en: 'A problem you solved recently.' },
];

export interface Take {
  at: number;
  /** Id do áudio no aparelho (IndexedDB próprio do voo de teste). */
  audioId?: string;
  durationMs?: number;
  /** Texto escrito (sem microfone) ou transcrito por você. */
  text?: string;
}

export interface Snag {
  id: string;
  /** O que você queria dizer, em português. */
  pt: string;
  cause: SnagCause;
  /** Sua tentativa antes de ver a solução (vazia se pulou). */
  attempt?: string;
  /** A frase certa, confirmada ou corrigida por você. */
  solution?: string;
  /** "Confundi": a forma que saiu no lugar. */
  other?: string;
  /** Treino desta trava feito. */
  trained?: boolean;
}

export type FlightStage = 'takeoff' | 'blackbox' | 'repair' | 'reflight' | 'done';

export interface Flight {
  id: string;
  topicId: string;
  startedAt: number;
  stage: FlightStage;
  first?: Take;
  snags: Snag[];
  second?: Take;
  doneAt?: number;
  /** Reteste: id do voo original (o mesmo tema, 2 dias depois). */
  retestOf?: string;
}

export interface TestFlights {
  flights: Flight[];
}

const CAUSES: readonly SnagCause[] = ['unknown', 'confused', 'blank'];
const STAGES: readonly FlightStage[] = ['takeoff', 'blackbox', 'repair', 'reflight', 'done'];
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);

function take(value: unknown): Take | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const v = value as Record<string, unknown>;
  const at = num(v.at);
  if (at === undefined) return undefined;
  const out: Take = { ...v, audioId: undefined, durationMs: undefined, text: undefined, at };
  if (v.audioId && str(v.audioId)) out.audioId = v.audioId as string;
  if (num(v.durationMs) !== undefined) out.durationMs = v.durationMs as number;
  if (str(v.text)) out.text = v.text as string;
  return out;
}

function snag(value: unknown): Snag | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  if (!str(v.id) || !str(v.pt) || !CAUSES.includes(v.cause as SnagCause)) return null;
  const out: Snag = { ...v, attempt: undefined, solution: undefined, other: undefined, trained: undefined, id: v.id as string, pt: v.pt as string, cause: v.cause as SnagCause };
  for (const key of ['attempt', 'solution', 'other'] as const) if (str(v[key]) !== undefined) out[key] = v[key] as string;
  if (v.trained === true) out.trained = true;
  return out;
}

/** Guarda os 60 voos mais novos e nunca perde a referência de um áudio que ainda está no aparelho. */
function trim(flights: Flight[]): Flight[] {
  return flights.filter((f, i) => i >= flights.length - 60 || !!f.first?.audioId || !!f.second?.audioId);
}

export function normalizeTestFlights(value: unknown): TestFlights | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const list = (value as { flights?: unknown }).flights;
  if (!Array.isArray(list)) return undefined;
  const flights: Flight[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const v = raw as Record<string, unknown>;
    const startedAt = num(v.startedAt);
    if (!str(v.id) || !str(v.topicId) || startedAt === undefined) continue;
    const f: Flight = {
      ...v,
      first: undefined,
      second: undefined,
      doneAt: undefined,
      retestOf: undefined,
      id: v.id as string,
      topicId: v.topicId as string,
      startedAt,
      stage: STAGES.includes(v.stage as FlightStage) ? (v.stage as FlightStage) : 'takeoff',
      snags: (Array.isArray(v.snags) ? v.snags : []).map(snag).filter((s): s is Snag => s !== null).slice(0, MAX_SNAGS),
    };
    const first = take(v.first);
    const second = take(v.second);
    if (first) f.first = first;
    if (second) f.second = second;
    if (num(v.doneAt) !== undefined) f.doneAt = v.doneAt as number;
    if (str(v.retestOf)) f.retestOf = v.retestOf as string;
    flights.push(f);
  }
  return { ...value, flights: trim(flights) };
}

export function topicById(id: string): FlightTopic {
  return FLIGHT_TOPICS.find((t) => t.id === id) ?? { id, pt: id, en: id };
}

/** Próximo tema: o que foi voado há mais tempo (ou nunca). */
export function nextTopic(flights: readonly Flight[], rng: () => number = Math.random): FlightTopic {
  const last = new Map<string, number>();
  for (const f of flights) last.set(f.topicId, Math.max(last.get(f.topicId) ?? 0, f.startedAt));
  const never = FLIGHT_TOPICS.filter((t) => !last.has(t.id));
  if (never.length) return never[Math.floor(rng() * never.length)] ?? never[0]!;
  return [...FLIGHT_TOPICS].sort((a, b) => (last.get(a.id) ?? 0) - (last.get(b.id) ?? 0))[0]!;
}

/** Voo começado e não terminado (para retomar). */
export function openFlight(state: TestFlights | undefined): Flight | undefined {
  return state?.flights.filter((f) => f.stage !== 'done').at(-1);
}

export function startFlight(state: TestFlights | undefined, topicId: string, now: number, retestOf?: string): TestFlights {
  const flight: Flight = { id: `voo-${now}`, topicId, startedAt: now, stage: 'takeoff', snags: [] };
  if (retestOf) flight.retestOf = retestOf;
  return { flights: trim([...(state?.flights ?? []), flight]) };
}

export function updateFlight(state: TestFlights | undefined, id: string, fn: (f: Flight) => Flight): TestFlights | undefined {
  if (!state) return state;
  return { flights: state.flights.map((f) => (f.id === id ? fn(f) : f)) };
}

export function addSnag(flight: Flight, pt: string, cause: SnagCause, now: number): Flight {
  const text = pt.trim();
  if (!text || flight.snags.length >= MAX_SNAGS) return flight;
  return { ...flight, snags: [...flight.snags, { id: `trava-${now}-${flight.snags.length}`, pt: text, cause }] };
}

export function removeSnag(flight: Flight, snagId: string): Flight {
  return { ...flight, snags: flight.snags.filter((s) => s.id !== snagId) };
}

export function patchSnag(flight: Flight, snagId: string, patch: Partial<Omit<Snag, 'id'>>): Flight {
  return { ...flight, snags: flight.snags.map((s) => (s.id === snagId ? { ...s, ...patch } : s)) };
}

/** Trava ainda em reparo (a primeira sem treino feito). */
export function nextSnag(flight: Flight): Snag | undefined {
  return flight.snags.find((s) => !s.trained);
}

/** Exemplo de uso de uma forma: a primeira frase das fontes que contém a forma como palavras inteiras. */
export function exampleFor(form: string, pairs: readonly PhrasePair[]): PhrasePair | null {
  const key = phraseKey(form);
  if (!key) return null;
  const exact = pairs.find((p) => phraseKey(p.en) !== key && ` ${phraseKey(p.en)} `.includes(` ${key} `));
  return exact ?? null;
}

export interface ChoiceQuestion {
  /** Frase com lacuna ("___") ou pergunta em português. */
  prompt: string;
  /** Tradução da frase (quando houver). */
  hint?: string;
  options: [string, string];
  answer: string;
}

function blank(sentence: string, form: string): string | null {
  const re = new RegExp(`(^|[^\\p{L}'])(${form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?=$|[^\\p{L}'])`, 'iu');
  const m = re.exec(sentence);
  if (!m || m[2] === undefined) return null;
  const start = m.index + (m[1]?.length ?? 0);
  return `${sentence.slice(0, start)}___${sentence.slice(start + m[2].length)}`;
}

/**
 * "Confundi": escolher a forma certa em contexto. Usa o exemplo de cada forma com lacuna e,
 * sempre, a pergunta "Como se diz…?" com o que você queria dizer.
 */
export function confusionQuiz(
  snag: Pick<Snag, 'pt' | 'solution' | 'other'>, exRight: PhrasePair | null, exOther: PhrasePair | null, rng: () => number = Math.random,
): ChoiceQuestion[] {
  const right = snag.solution?.trim();
  const other = snag.other?.trim();
  if (!right || !other || phraseKey(right) === phraseKey(other)) return [];
  const pair = (): [string, string] => (rng() < 0.5 ? [right, other] : [other, right]);
  const out: ChoiceQuestion[] = [{ prompt: `Como se diz "${snag.pt}"?`, options: pair(), answer: right }];
  const a = exRight ? blank(exRight.en, right) : null;
  if (a && exRight) out.push({ prompt: a, hint: exRight.pt, options: pair(), answer: right });
  const b = exOther ? blank(exOther.en, other) : null;
  if (b && exOther) out.push({ prompt: b, hint: exOther.pt, options: pair(), answer: other });
  return out;
}

/**
 * Rodada de fala rápida: a frase da trava 3 vezes, intercalada com até 2 frases de outras travas
 * "não lembrei na hora" (deste voo ou dos anteriores), para não virar repetição de eco.
 */
export function quickRound(state: TestFlights | undefined, current: Snag, reps = 3): { pt: string; en: string }[] {
  const phrase = (s: Snag) => ({ pt: s.pt, en: (s.solution ?? '').trim() });
  const own = phrase(current);
  if (!own.en) return [];
  const seen = new Set([phraseKey(own.en)]);
  const others: { pt: string; en: string }[] = [];
  for (const s of [...(state?.flights ?? [])].reverse().flatMap((f) => f.snags)) {
    const p = phrase(s);
    if (s.cause !== 'blank' || !p.en || seen.has(phraseKey(p.en))) continue;
    seen.add(phraseKey(p.en));
    others.push(p);
    if (others.length === 2) break;
  }
  return Array.from({ length: reps }, (_, r) => [own, ...(others[r] ? [others[r]] : [])]).flat();
}

/** Reteste: voos terminados há 2 dias ou mais, sem reteste feito nem começado. */
export function retestDue(state: TestFlights | undefined, now: number): Flight | undefined {
  const flights = state?.flights ?? [];
  const retested = new Set(flights.map((f) => f.retestOf).filter(Boolean));
  return flights.find((f) => f.stage === 'done' && !f.retestOf && f.doneAt !== undefined
    && now - f.doneAt >= RETEST_DAYS * DAY && !retested.has(f.id));
}

/** Causa de trava que mais se repete (null se ainda não há travas). */
export function commonCause(state: TestFlights | undefined): SnagCause | null {
  const count: Record<SnagCause, number> = { unknown: 0, confused: 0, blank: 0 };
  for (const f of state?.flights ?? []) for (const s of f.snags) count[s.cause]++;
  const best = CAUSES.reduce((a, b) => (count[b] > count[a] ? b : a));
  return count[best] > 0 ? best : null;
}

/** Temas com áudio, do mais recente para o mais antigo. */
function topicsByRecency(flights: readonly Flight[]): string[] {
  const last = new Map<string, number>();
  for (const f of flights) {
    if (!f.first?.audioId && !f.second?.audioId) continue;
    last.set(f.topicId, Math.max(last.get(f.topicId) ?? 0, f.startedAt));
  }
  return [...last.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/**
 * Áudios que sairiam do aparelho ao guardar uma gravação do tema `topicId`: os de temas fora dos 5
 * mais recentes. A tela avisa antes de apagar.
 */
export function audiosToDrop(state: TestFlights | undefined, topicId: string): { topics: string[]; audioIds: string[] } {
  const flights = state?.flights ?? [];
  const order = [topicId, ...topicsByRecency(flights).filter((id) => id !== topicId)];
  const keep = new Set(order.slice(0, KEEP_TOPICS));
  const topics = order.slice(KEEP_TOPICS);
  const audioIds = flights
    .filter((f) => !keep.has(f.topicId))
    .flatMap((f) => [f.first?.audioId, f.second?.audioId])
    .filter((id): id is string => !!id);
  return { topics, audioIds };
}

/** Descarta um voo não terminado (a tela apaga os áudios dele). */
export function dropFlight(state: TestFlights | undefined, id: string): TestFlights | undefined {
  return state && { flights: state.flights.filter((f) => f.id !== id) };
}

/** Tira dos voos as referências aos áudios apagados (o texto e as travas ficam). */
export function forgetAudios(state: TestFlights | undefined, audioIds: readonly string[]): TestFlights | undefined {
  if (!state || audioIds.length === 0) return state;
  const drop = new Set(audioIds);
  const clean = (t: Take | undefined): Take | undefined => {
    if (!t?.audioId || !drop.has(t.audioId)) return t;
    const rest = { ...t };
    delete rest.audioId;
    return rest;
  };
  return {
    flights: state.flights.map((f) => {
      const next: Flight = { ...f };
      const first = clean(f.first);
      const second = clean(f.second);
      if (first) next.first = first; else delete next.first;
      if (second) next.second = second; else delete next.second;
      return next;
    }),
  };
}
