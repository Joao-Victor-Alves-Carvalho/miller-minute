import { crewChapters } from '../data/crew';
import type { LearningModule } from '../data/modules';
import { EXPLAIN_CONCEPTS } from '../data/selfExplain';
import { translationScripts } from '../data/translationScripts';
import type { Item } from '../data/types';
import { normalize } from './answer';
import type { ChatStep, Situation } from './chat';
import { CONTENT_KINDS, linkOf, linksIn, parseLink, pointsTo, sameRef, type ContentKind, type ContentRef, type LinkTarget } from './links';
import { noteExcerpt } from './notes';
import type { Progress } from './progress';
import { voiceKeyFor } from './voiceKeys';

/**
 * Acervo: tudo o que dá para achar na Alexandria (conteúdo dos módulos e o que o João escreveu), num
 * formato só. Funções puras, no aparelho e sem internet: nada do que é pesquisado sai daqui.
 */
export interface Entry {
  ref: ContentRef;
  title: string;
  /** Segunda linha: tradução, resposta ou descrição curta. */
  sub: string;
  /** Texto completo, linha a linha (vazio se ainda estiver fechado). */
  lines: string[];
  /** Escrito ou criado por você. */
  own: boolean;
  /** O que falta para abrir (histórias e conversas ainda fechadas). */
  locked?: string;
  at?: number;
}

export interface ModuleData {
  module: LearningModule;
  progress: Progress;
}

export const KIND_LABELS: Record<ContentKind, { one: string; many: string; emoji: string }> = {
  nota: { one: 'Anotação', many: 'Anotações', emoji: '📝' },
  cartao: { one: 'Cartão', many: 'Cartões', emoji: '🗂️' },
  musica: { one: 'Música', many: 'Músicas', emoji: '🎵' },
  escrita: { one: 'Texto seu', many: 'Textos seus', emoji: '✍️' },
  conceito: { one: 'Conceito', many: 'Conceitos', emoji: '💡' },
  historia: { one: 'História', many: 'Histórias', emoji: '📖' },
  conversa: { one: 'Conversa', many: 'Conversas', emoji: '💬' },
  roteiro: { one: 'Roteiro', many: 'Roteiros', emoji: '🎭' },
  caso: { one: 'Caso', many: 'Casos', emoji: '🧭' },
};

const pair = (a: string, b?: string) => (b ? `${a} · ${b}` : a);
const day = (at: number) => new Date(at).toLocaleDateString('pt-BR');

function stepLines(step: ChatStep): string[] {
  if (step.kind !== 'choose') return [pair(step.text, step.pt)];
  return step.options.filter((o) => o.ok).map((o) => pair(o.text, o.pt));
}

export function moduleEntries({ module, progress }: ModuleData): Entry[] {
  const out: Entry[] = [];
  const seen = Object.keys(progress.cards).length;
  const has = (feature: string) => (module.features as readonly string[]).includes(feature);
  const add = (kind: ContentKind, id: string, entry: Omit<Entry, 'ref'>) =>
    out.push({ ...entry, lines: entry.locked ? [] : entry.lines.filter(Boolean), ref: { kind, module: module.id, id } });

  for (const note of progress.notes ?? []) {
    const [first = '', ...rest] = note.text.trim().split('\n');
    add('nota', note.id, { title: noteExcerpt(first, 80), sub: rest.length > 0 || first.length > 80 ? noteExcerpt(note.text, 140) : '', lines: note.text.split('\n'), own: true, at: note.at });
  }

  const concepts = new Map(EXPLAIN_CONCEPTS.map((c) => [c.itemId, c]));
  const card = (item: Item, own: boolean) => {
    const anchor = progress.anchors[item.id]?.text;
    add('cartao', item.id, { title: item.en, sub: item.pt, lines: [item.ex ? pair(item.ex, item.exPt) : '', anchor ? `Seu gancho: ${anchor}` : '', item.origin ?? ''], own });
  };
  for (const item of progress.custom) card(item, true);
  for (const item of module.packs.flatMap((pack) => pack.items)) {
    card(item, false);
    const concept = has('explain') ? concepts.get(item.id) : undefined;
    const mine = progress.explanations?.[item.id] ?? [];
    if (concept) {
      add('conceito', item.id, {
        title: item.en, sub: item.pt, own: mine.length > 0,
        lines: [concept.reference, ...concept.points.map((p) => `${p.cue}: ${p.text}`), ...mine.map((e) => `Sua explicação de ${day(e.at)}: ${e.text}`)],
      });
    }
  }

  for (const song of progress.lyrics ?? []) {
    add('musica', song.id, { title: song.title, sub: song.artist ?? '', lines: song.lines.map((l) => pair(l.text, l.translation)), own: true, at: song.createdAt });
  }
  for (const [date, entry] of Object.entries(progress.writing ?? {})) {
    if (entry.text?.trim()) add('escrita', date, { title: entry.topic, sub: `Desafio de ${date.split('-').reverse().join('/')}`, lines: entry.text.split('\n'), own: true });
  }
  for (const job of progress.aiQueue) {
    const result = job.result;
    add('escrita', job.id, {
      title: noteExcerpt(job.text, 80), sub: `${job.kind === 'diary' ? 'Diário' : 'Frase'} de ${day(job.at)}`, own: true, at: job.at,
      lines: [...job.text.split('\n'), ...(result ? ('corrected' in result ? [`Corrigido: ${result.corrected}`] : [pair(result.en, result.pt)]) : [])],
    });
  }

  for (const story of module.stories ?? []) {
    add('historia', story.id, { title: story.title, sub: story.subtitle, lines: story.sentences.map((s) => pair(s.en, s.pt)), own: false, ...(seen < story.unlockAt && { locked: `Abre com ${story.unlockAt} palavras vistas` }) });
  }
  if (has('crew')) {
    for (const chapter of crewChapters) {
      add('historia', chapter.id, { title: chapter.title, sub: chapter.subtitle, lines: chapter.sentences.map((s) => pair(s.en, s.pt)), own: false, ...(progress.voyage.trips < chapter.unlockAt && { locked: `Abre com ${chapter.unlockAt} viagens` }) });
    }
  }
  const chat = (s: Situation) => add('conversa', s.id, { title: s.title, sub: s.subtitle, lines: s.steps.flatMap(stepLines), own: false, ...(seen < s.unlockAt && { locked: `Abre com ${s.unlockAt} palavras vistas` }) });
  (module.situations ?? []).forEach(chat);
  (module.scenes ?? []).forEach(chat);

  const lang = voiceKeyFor(module.speechLang);
  if (has('translation-script') && lang) {
    for (const script of translationScripts) {
      const drafts = Object.values(progress.translationDrafts?.[script.id] ?? {}).flatMap((lines) => Object.values(lines ?? {})).filter((text) => text.trim());
      add('roteiro', script.id, { title: script.title, sub: script.context, lines: [...script.lines.map((l) => pair(l.text[lang], l.text.pt)), ...drafts.map((text) => `Sua tradução: ${text}`)], own: drafts.length > 0 });
    }
  }
  for (const scenario of module.caseArchive?.scenarios ?? []) {
    // Só o começo e a sua resposta: os finais contariam o caso antes da hora.
    const start = scenario.nodes[scenario.start];
    const response = progress.cases[scenario.id]?.response;
    add('caso', scenario.id, { title: scenario.title, sub: scenario.subtitle, lines: [start?.text ?? '', response ? `Sua resposta: ${response}` : ''], own: !!response });
  }
  return out;
}

export interface Library {
  entries: readonly Entry[];
  /** Textos já normalizados, na mesma ordem. */
  index: readonly { title: string; rest: string }[];
}

export function buildLibrary(data: readonly ModuleData[]): Library {
  const entries = data.flatMap(moduleEntries);
  return { entries, index: entries.map((e) => ({ title: normalize(e.title), rest: normalize([e.sub, ...e.lines].join(' ')) })) };
}

export function findEntry(library: Library, link: LinkTarget): Entry | undefined {
  return library.entries.find((e) => pointsTo(link, e.ref));
}

export interface SearchFilter {
  module?: string;
  kind?: ContentKind;
  /** Só o que você escreveu ou criou. */
  own?: boolean;
  /** Módulos desligados na central: deles só aparece o que é seu. */
  hidden?: ReadonlySet<string>;
}

export interface Hit {
  entry: Entry;
  /** Trecho em que o texto apareceu (quando não foi no título nem na segunda linha). */
  snippet?: string;
}

export interface ResultGroup {
  module: string;
  kinds: { kind: ContentKind; hits: Hit[] }[];
}

/** Menor é melhor; null = não achou. Todas as palavras precisam aparecer. */
function score({ title, rest }: { title: string; rest: string }, query: string, words: readonly string[]): number | null {
  if (title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (` ${title}`.includes(` ${query}`)) return 2;
  if (words.every((w) => title.includes(w))) return 3;
  if (` ${rest}`.includes(` ${query}`)) return 4;
  const all = `${title} ${rest}`;
  return words.every((w) => all.includes(w)) ? 5 : null;
}

/** Resultados por módulo (o do melhor resultado primeiro) e, dentro dele, por tipo de conteúdo. */
export function searchLibrary(library: Library, query: string, filter: SearchFilter = {}): ResultGroup[] {
  const pasted = linksIn(query).concat(parseLink(query) ?? []).flatMap((link) => findEntry(library, link) ?? []);
  const q = normalize(query);
  const words = q.split(' ');
  const found: { hit: Hit; rank: number }[] = [];
  if (pasted.length > 0) {
    for (const entry of new Set(pasted)) found.push({ hit: { entry }, rank: 0 });
  } else if (q.length >= 2) {
    library.entries.forEach((entry, i) => {
      if ((filter.module && entry.ref.module !== filter.module) || (filter.kind && entry.ref.kind !== filter.kind) || (filter.own && !entry.own)) return;
      if (!entry.own && !filter.module && filter.hidden?.has(entry.ref.module)) return;
      const rank = score(library.index[i] as Library['index'][number], q, words);
      if (rank === null) return;
      const line = rank >= 4 ? entry.lines.find((l) => words.some((w) => normalize(l).includes(w))) : undefined;
      found.push({ hit: { entry, ...(line && { snippet: noteExcerpt(line, 140) }) }, rank });
    });
  }
  // A ordenação é estável: empates ficam na ordem do acervo.
  found.sort((a, b) => a.rank - b.rank);
  const groups: ResultGroup[] = [];
  for (const { hit } of found) {
    const { module, kind } = hit.entry.ref;
    let group = groups.find((g) => g.module === module);
    if (!group) groups.push((group = { module, kinds: [] }));
    let list = group.kinds.find((k) => k.kind === kind);
    if (!list) group.kinds.push((list = { kind, hits: [] }));
    list.hits.push(hit);
  }
  for (const group of groups) group.kinds.sort((a, b) => CONTENT_KINDS.indexOf(a.kind) - CONTENT_KINDS.indexOf(b.kind));
  return groups;
}

export interface Relation {
  label: string;
  entries: Entry[];
}

const LONG: ReadonlySet<ContentKind> = new Set(['musica', 'escrita', 'historia', 'conversa', 'roteiro', 'nota']);
const LIMIT = 6;

/** Ligações de um conteúdo: as que você fez (endereço colado numa anotação) e as que o texto mostra. */
export function relationsOf(library: Library, entry: Entry, data: readonly ModuleData[]): Relation[] {
  const out: Relation[] = [];
  const used: ContentRef[] = [entry.ref];
  const add = (label: string, list: readonly (Entry | undefined)[]) => {
    const entries = list.filter((e): e is Entry => !!e && !e.locked && !used.some((r) => sameRef(r, e.ref))).filter((e, i, all) => all.indexOf(e) === i).slice(0, LIMIT);
    used.push(...entries.map((e) => e.ref));
    if (entries.length > 0) out.push({ label, entries });
  };
  const { kind, module, id } = entry.ref;
  const text = (e: Entry) => [e.title, ...e.lines].join('\n');

  if (kind === 'nota') add('Citados nesta anotação', linksIn(text(entry)).map((link) => findEntry(library, link)));
  add('Anotações que citam isto', library.entries.filter((e) => e.ref.kind === 'nota' && linksIn(text(e)).some((link) => pointsTo(link, entry.ref))));

  const custom = data.find((d) => d.module.id === module)?.progress.custom ?? [];
  const inModule = library.entries.flatMap((e, i) => (e.ref.module === module ? [{ e, index: library.index[i] as Library['index'][number] }] : []));
  const byId = (k: ContentKind, x: string | undefined) => (x === undefined ? undefined : inModule.find(({ e }) => e.ref.kind === k && e.ref.id === x)?.e);
  if (kind === 'nota') add('Cartões criados desta anotação', custom.filter((item) => item.noteOrigin?.id === id).map((item) => byId('cartao', item.id)));
  if (kind === 'cartao') {
    add('Nasceu desta anotação', [byId('nota', custom.find((item) => item.id === id)?.noteOrigin?.id)]);
    add('Explique com suas palavras', [byId('conceito', id)]);
  }
  if (kind === 'conceito') add('Cartão deste conceito', [byId('cartao', id)]);

  // Onde a palavra aparece, e quais cartões aparecem num texto. Palavras de até 2 letras dariam ruído.
  const inside = (haystack: { title: string; rest: string }, needle: string) => ` ${haystack.title} ${haystack.rest} `.includes(` ${needle} `);
  const self = inModule.find(({ e }) => e === entry)?.index;
  if (kind === 'cartao' && self && self.title.length > 2) {
    add('Aparece em', inModule.filter(({ e, index }) => LONG.has(e.ref.kind) && inside(index, self.title)).map(({ e }) => e));
  }
  if (LONG.has(kind) && self && !entry.locked) {
    const cards = data.find((d) => d.module.id === module)?.progress.cards ?? {};
    const hits = inModule.filter(({ e, index }) => e.ref.kind === 'cartao' && index.title.length > 3 && (e.own || cards[e.ref.id]) && inside(self, index.title));
    add('Cartões seus neste texto', hits.sort((a, b) => b.index.title.length - a.index.title.length).map(({ e }) => e));
  }
  return out;
}

/** Endereço completo para copiar. */
export const urlOf = (ref: ContentRef, page: Pick<Location, 'origin' | 'pathname'>): string => `${page.origin}${page.pathname}${linkOf(ref)}`;
