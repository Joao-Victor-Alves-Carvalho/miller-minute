import type { CardState } from './srs';
import { isDue, isMastered } from './srs';

/**
 * Rota de 4 semanas (beta): foco sem cobrança. O João escolhe 1 módulo principal, até 2
 * secundários e um objetivo em uma frase. A central destaca esses módulos e sugere a próxima
 * atividade; os outros continuam abertos, e a Viagem mista continua com as revisões de todos.
 * Fica fora do progresso dos módulos (chave própria) e vai junto nos salvamentos e na nuvem.
 */
export const ROUTE_KEY = 'alexandria:route';
export const ROUTE_DAYS = 28;
export const ROUTE_MAX_SECONDARY = 2;
export const ROUTE_GOAL_MAX = 160;
const DAY = 86_400_000;

/** Sugestão inicial (o João confirma ou muda). */
export const ROUTE_SUGGESTION = { main: 'ingles', secondary: [] as string[], goal: 'Conversar com estrangeiros em qualquer lugar.' };

export interface RouteSnapshot {
  seen: number;
  mastered: number;
}

export interface RouteReflection {
  at: number;
  text: string;
  choice: 'renew' | 'adjust' | 'end';
  /** O que avançou em cada módulo da rota (itens vistos e dominados a mais). */
  advanced: Record<string, RouteSnapshot>;
}

export interface Route {
  main: string;
  secondary: string[];
  goal: string;
  startedAt: number;
  /** Itens vistos e dominados de cada módulo no começo da rota (para mostrar o avanço). */
  baseline: Record<string, RouteSnapshot>;
  /** Rota encerrada (fica guardada para o histórico). */
  endedAt?: number;
  history?: RouteReflection[];
}

const snap = (value: unknown): RouteSnapshot | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<RouteSnapshot>;
  return typeof v.seen === 'number' && typeof v.mastered === 'number' ? { seen: v.seen, mastered: v.mastered } : null;
};

const snaps = (value: unknown): Record<string, RouteSnapshot> => {
  const out: Record<string, RouteSnapshot> = {};
  if (!value || typeof value !== 'object') return out;
  for (const [id, s] of Object.entries(value as Record<string, unknown>)) {
    const clean = snap(s);
    if (clean) out[id] = clean;
  }
  return out;
};

/** Lê a rota guardada; null se não houver ou estiver ilegível. Com `knownIds` (telas), módulos
 * desconhecidos saem; sem ele (cópias e sincronização), tudo é preservado. */
export function normalizeRoute(value: unknown, knownIds?: readonly string[]): Route | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Partial<Route>;
  const known = (id: string) => !knownIds || knownIds.includes(id);
  if (typeof v.main !== 'string' || !known(v.main) || typeof v.startedAt !== 'number') return null;
  const secondary = (Array.isArray(v.secondary) ? v.secondary : [])
    .filter((id): id is string => typeof id === 'string' && known(id) && id !== v.main)
    .slice(0, ROUTE_MAX_SECONDARY);
  const route: Route = {
    ...(v as Route),
    endedAt: undefined,
    history: undefined,
    main: v.main,
    secondary: [...new Set(secondary)],
    goal: typeof v.goal === 'string' ? v.goal.slice(0, ROUTE_GOAL_MAX) : '',
    startedAt: v.startedAt,
    baseline: snaps(v.baseline),
  };
  if (typeof v.endedAt === 'number') route.endedAt = v.endedAt;
  if (Array.isArray(v.history)) {
    const history = v.history
      .filter((r): r is RouteReflection => !!r && typeof r.at === 'number' && typeof r.text === 'string' && ['renew', 'adjust', 'end'].includes(r.choice))
      .map((r) => ({ at: r.at, text: r.text, choice: r.choice, advanced: snaps(r.advanced) }));
    if (history.length) route.history = history.slice(-12);
  }
  return route;
}

export function routeModules(route: Pick<Route, 'main' | 'secondary'>): string[] {
  return [route.main, ...route.secondary];
}

export function snapshotOf(cards: Readonly<Record<string, CardState>>): RouteSnapshot {
  const list = Object.values(cards);
  return { seen: list.length, mastered: list.filter((c) => isMastered(c)).length };
}

/** Começa (ou recomeça) uma rota a partir de agora, guardando o ponto de partida. */
export function startRoute(
  choice: { main: string; secondary: readonly string[]; goal: string },
  snapshots: Readonly<Record<string, RouteSnapshot>>,
  now: number,
  previous?: Route | null,
): Route {
  const secondary = [...new Set(choice.secondary.filter((id) => id !== choice.main))].slice(0, ROUTE_MAX_SECONDARY);
  const baseline: Record<string, RouteSnapshot> = {};
  for (const id of [choice.main, ...secondary]) baseline[id] = snapshots[id] ?? { seen: 0, mastered: 0 };
  const route: Route = { main: choice.main, secondary, goal: choice.goal.trim().slice(0, ROUTE_GOAL_MAX), startedAt: now, baseline };
  if (previous?.history?.length) route.history = previous.history;
  return route;
}

export type RoutePhase = 'active' | 'review' | 'ended';

export function routePhase(route: Route, now: number): RoutePhase {
  if (route.endedAt) return 'ended';
  return now - route.startedAt >= ROUTE_DAYS * DAY ? 'review' : 'active';
}

/** Semana atual (1 a 4). */
export function routeWeek(route: Route, now: number): number {
  return Math.min(4, Math.max(1, Math.floor((now - route.startedAt) / (7 * DAY)) + 1));
}

/** O que avançou desde o começo: itens vistos e dominados a mais em cada módulo da rota. */
export function routeAdvance(route: Route, snapshots: Readonly<Record<string, RouteSnapshot>>): Record<string, RouteSnapshot> {
  const out: Record<string, RouteSnapshot> = {};
  for (const id of routeModules(route)) {
    const start = route.baseline[id] ?? { seen: 0, mastered: 0 };
    const nowSnap = snapshots[id] ?? start;
    out[id] = { seen: Math.max(0, nowSnap.seen - start.seen), mastered: Math.max(0, nowSnap.mastered - start.mastered) };
  }
  return out;
}

/** Fecha o ciclo com a reflexão e a escolha. Renovar recomeça igual; ajustar e encerrar finalizam esta rota. */
export function closeRoute(
  route: Route, text: string, choice: RouteReflection['choice'], snapshots: Readonly<Record<string, RouteSnapshot>>, now: number,
): Route {
  const reflection: RouteReflection = { at: now, text: text.trim(), choice, advanced: routeAdvance(route, snapshots) };
  const history = [...(route.history ?? []), reflection].slice(-12);
  if (choice === 'renew') return { ...startRoute(route, snapshots, now), history };
  return { ...route, endedAt: now, history };
}

export interface ModuleState {
  cards: Readonly<Record<string, CardState>>;
  /** Itens ainda sem cartão nos pacotes liberados (ou no total, se for mais simples). */
  unseen: number;
  /** Missões finais prontas e não feitas. */
  missions: number;
}

/** Próxima atividade sugerida para um módulo da rota. Revisões vencidas sempre vêm primeiro. */
export function nextActivity(state: ModuleState, now: number): string {
  const due = Object.values(state.cards).filter((c) => isDue(c, now)).length;
  if (due > 0) return `Revisar ${due} ${due === 1 ? 'item' : 'itens'} que ${due === 1 ? 'está pedindo' : 'estão pedindo'} revisão`;
  if (state.missions > 0) return 'Fazer a missão final de um planeta';
  if (state.unseen > 0) return 'Descobrir itens novos numa viagem';
  return 'Praticar o que já sabe';
}

/** Lê a rota do aparelho. */
export function loadRoute(knownIds: readonly string[]): Route | null {
  try {
    const raw = localStorage.getItem(ROUTE_KEY);
    return raw ? normalizeRoute(JSON.parse(raw), knownIds) : null;
  } catch {
    return null;
  }
}

export function storeRoute(route: Route | null): void {
  try {
    if (route) localStorage.setItem(ROUTE_KEY, JSON.stringify(route));
    else localStorage.removeItem(ROUTE_KEY);
  } catch {
    // ignora (modo privado ou sem espaço)
  }
}
