import type { Item, Pack } from '../data/types';
import { normalize } from './answer';
import { STOP, baseForms, langOf } from './songWords';
import type { CardState } from './srs';

/**
 * Missão final do planeta (beta): produção e uso real com o que o pacote ensinou.
 * Aparece quando 80% do pacote foi visto. É opcional, não trava o próximo planeta e pode ser refeita.
 * O tipo de missão vem do registro do módulo (`mission`).
 */
export type MissionKind = 'language' | 'concept' | 'music' | 'work';

/** Parte do pacote que precisa ter sido vista para a missão aparecer. */
export const MISSION_RATIO = 0.8;
/** Expressões do pacote que a missão dos idiomas pede. */
export const MISSION_MIN_EXPRESSIONS = 5;

export interface MissionRecord {
  at: number;
  kind: MissionKind;
  /** Texto principal (o relato, a situação ou o procedimento). */
  text: string;
  /** Conceito ou item escolhido (id). */
  itemId?: string;
  /** Campos extras (decisão, resultado esperado, "toquei"/"identifiquei"). */
  fields?: Record<string, string>;
  /** Ids dos itens do pacote reconhecidos no texto. */
  used?: string[];
}

/** Missões concluídas por pacote (id do pacote), da mais antiga para a mais nova. */
export type Missions = Record<string, MissionRecord[]>;

const KINDS: readonly MissionKind[] = ['language', 'concept', 'music', 'work'];
const KEEP = 10;

export function normalizeMissions(value: unknown): Missions | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const out: Missions = {};
  for (const [packId, list] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const clean: MissionRecord[] = [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Partial<MissionRecord>;
      if (typeof r.at !== 'number' || typeof r.text !== 'string' || !KINDS.includes(r.kind as MissionKind)) continue;
      const rec: MissionRecord = { ...r, itemId: undefined, fields: undefined, used: undefined, at: r.at, kind: r.kind as MissionKind, text: r.text };
      if (typeof r.itemId === 'string') rec.itemId = r.itemId;
      if (r.fields && typeof r.fields === 'object') {
        rec.fields = Object.fromEntries(Object.entries(r.fields).filter(([, v]) => typeof v === 'string')) as Record<string, string>;
      }
      if (Array.isArray(r.used)) rec.used = r.used.filter((id): id is string => typeof id === 'string');
      clean.push(rec);
    }
    if (clean.length) out[packId] = clean.slice(-KEEP);
  }
  return out;
}

export function seenShare(pack: Pick<Pack, 'items'>, cards: Readonly<Record<string, CardState>>): number {
  if (pack.items.length === 0) return 0;
  return pack.items.filter((item) => cards[item.id]).length / pack.items.length;
}

/** A missão do planeta está disponível (80% visto). */
export function missionReady(pack: Pick<Pack, 'items'>, cards: Readonly<Record<string, CardState>>): boolean {
  return seenShare(pack, cards) >= MISSION_RATIO;
}

export function missionDone(missions: Missions | undefined, packId: string): boolean {
  return (missions?.[packId]?.length ?? 0) > 0;
}

/** Quantos planetas têm a missão pronta e ainda não feita (para o selo da tela inicial). */
export function pendingMissions(packs: readonly Pack[], cards: Readonly<Record<string, CardState>>, missions: Missions | undefined): number {
  return packs.filter((pack) => missionReady(pack, cards) && !missionDone(missions, pack.id)).length;
}

/** Total de missões concluídas (planetas diferentes), para os achados do hangar. */
export function missionPlanets(missions: Missions | undefined): number {
  return Object.values(missions ?? {}).filter((list) => list.length > 0).length;
}

const tokens = (text: string, lang: string): string[] => normalize(text).split(' ').filter(Boolean)
  .flatMap((word) => baseForms(word, lang));

/**
 * Itens do pacote que aparecem no texto. Expressões de várias palavras: a frase inteira, sem
 * acento nem pontuação. Palavras soltas: também nas formas básicas (plural, -ing, -ed…).
 */
export function foundExpressions(text: string, items: readonly Item[], speechLang: string | null): Item[] {
  const lang = langOf(speechLang ?? 'pt');
  const plain = ` ${normalize(text)} `;
  const words = new Set(tokens(text, lang));
  const stop = STOP[lang] ?? new Set<string>();
  const out: Item[] = [];
  for (const item of items) {
    // "a / an" e alternativas: qualquer uma das formas conta. Palavras muito comuns (I, it, you) não contam.
    const variants = item.en.split('/').map((v) => normalize(v)).filter((v) => v && (v.includes(' ') || !stop.has(v)));
    const hit = variants.some((v) => (v.includes(' ') ? plain.includes(` ${v} `) : words.has(v) || baseForms(v, lang).some((f) => words.has(f))));
    if (hit) out.push(item);
  }
  return out;
}

/** O que falta para concluir (lista vazia = pode concluir). Nunca bloqueia por erro, só pede o relato. */
export function missionGaps(kind: MissionKind, text: string, fields: Record<string, string>, used: number): string[] {
  const gaps: string[] = [];
  if (!text.trim()) gaps.push('texto');
  if (kind === 'language' && used < MISSION_MIN_EXPRESSIONS) gaps.push('expressoes');
  if (kind === 'concept') {
    if (!fields.decisao?.trim()) gaps.push('decisao');
    if (!fields.resultado?.trim()) gaps.push('resultado');
  }
  if (kind === 'music' && !fields.modo) gaps.push('modo');
  return gaps;
}

export function saveMission<P extends { missions?: Missions }>(p: P, packId: string, record: MissionRecord): P {
  const list = [...(p.missions?.[packId] ?? []), record].slice(-KEEP);
  return { ...p, missions: { ...p.missions, [packId]: list } };
}

/**
 * Planetas com missão: os pacotes com itens. "Minhas frases" só entra no trabalho, onde os
 * cartões são todos criados pelo João (é o único planeta de lá).
 */
export function missionPacks(packs: readonly Pack[], kind: MissionKind | undefined): Pack[] {
  return packs.filter((pack) => pack.items.length > 0 && (pack.kind !== 'mine' || kind === 'work'));
}
