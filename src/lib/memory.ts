import type { Item, Pack } from '../data/types';
import type { CardState } from './srs';
import { shuffle, type Rng } from './session';

/**
 * Técnicas de memória (beta): palácio da memória, ganchos e salas de gênero.
 * Ajudam a CRIAR a primeira lembrança (sequências e palavras teimosas); quem segura no longo prazo
 * continua sendo a revisão espaçada. Tudo aqui é opcional e some com o interruptor de `beta.ts`.
 */

/** Gancho: som parecido + cena, escrito pelo João para uma palavra teimosa. */
export interface Anchor {
  text: string;
  at: number;
}

/** Palácio da memória de um módulo: um caminho conhecido, cada lugar guarda um item em ordem. */
export interface Palace {
  route: 'metro' | 'casa' | 'livre';
  places: string[];
  /** Pacote cujos itens vão, em ordem, para os lugares. */
  packId: string;
  /** Paradas de anotações adicionadas ao fim do caminho. */
  noteStops?: { place: string; itemId: string }[];
  /** Imagem que o João imaginou para cada item (id → texto). */
  images: Record<string, string>;
  /** Melhor caminhada (acertos) e quantas já fez. */
  best: number;
  walks: number;
}

export const HOUSE_PLACES = [
  'Porta de entrada',
  'Tapete',
  'Sofá',
  'TV',
  'Janela da sala',
  'Mesa de jantar',
  'Geladeira',
  'Fogão',
  'Pia',
  'Corredor',
  'Banheiro',
  'Chuveiro',
  'Espelho',
  'Cama',
  'Guarda-roupa',
  'Escrivaninha',
  'Varanda',
  'Portão',
];

/** Lista de lugares digitada (uma por linha ou separada por vírgula), sem repetir, até 60. */
export function parsePlaces(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/[\n,;]+/)) {
    const place = raw.replace(/\s+/g, ' ').trim();
    if (place && !out.some((p) => p.toLowerCase() === place.toLowerCase())) out.push(place);
  }
  return out.slice(0, 60);
}

export interface PalaceStop {
  index: number;
  place: string;
  item: Item;
}

/** Lugar ↔ item, em ordem (tantos quantos houver dos dois). */
export function palaceStops(places: readonly string[], items: readonly Item[]): PalaceStop[] {
  const n = Math.min(places.length, items.length);
  return Array.from({ length: n }, (_, index) => ({ index, place: places[index] as string, item: items[index] as Item }));
}

/** Mantém o caminho já montado e acrescenta os cartões na ordem da anotação. */
export function addPalaceNoteSteps(palace: Palace | null, items: readonly Item[], places: readonly string[] = []): Palace {
  const base: Palace = palace ?? { route: 'livre', places: [], packId: 'mine', images: {}, best: 0, walks: 0 };
  const existing = base.noteStops ?? [];
  const known = new Set(existing.map((stop) => stop.itemId));
  const added = items.flatMap((item, index) => known.has(item.id) ? [] : [{
    place: places[index]?.trim() || `Parada extra ${existing.length + index + 1}`,
    itemId: item.id,
  }]);
  return { ...base, noteStops: [...existing, ...added] };
}

export function configuredPalaceStops(palace: Palace, pack: Pack, custom: readonly Item[]): PalaceStop[] {
  const byId = new Map(custom.map((item) => [item.id, item]));
  const extras = (palace.noteStops ?? []).flatMap(({ place, itemId }) => {
    const item = byId.get(itemId);
    return item ? [{ place, item }] : [];
  });
  const extraIds = new Set(extras.map(({ item }) => item.id));
  const base = palaceStops(palace.places, pack.items.filter((item) => !extraIds.has(item.id)));
  return [...base, ...extras.map((stop, index) => ({ ...stop, index: base.length + index }))];
}

/** Caminhada: em cada lugar, 4 opções (o item certo e 3 de outros lugares). */
export function walkOptions(
  stops: readonly PalaceStop[], index: number, rng: Rng, answerOf: (item: Item) => string = (item) => item.id,
): Item[] {
  const right = stops[index];
  if (!right) return [];
  const options = new Map([[answerOf(right.item), right.item]]);
  for (const stop of shuffle(stops, rng)) {
    const label = answerOf(stop.item);
    if (!options.has(label)) options.set(label, stop.item);
    if (options.size === 4) break;
  }
  return shuffle([...options.values()], rng);
}

/** Palavras teimosas: erradas 3 vezes ou mais e ainda sem gancho, as mais erradas primeiro. */
export function stubbornItems(
  items: readonly Item[],
  cards: Readonly<Record<string, CardState>>,
  anchors: Readonly<Record<string, Anchor>>,
  minWrong = 3,
): Item[] {
  return items
    .filter((i) => (cards[i.id]?.wrong ?? 0) >= minWrong && !anchors[i.id])
    .sort((a, b) => (cards[b.id]?.wrong ?? 0) - (cards[a.id]?.wrong ?? 0));
}

/** Uma palavra pede gancho? (já errou 3 vezes ou mais e não tem gancho). */
export function needsAnchor(card: CardState | undefined, anchor: Anchor | undefined): boolean {
  return !anchor && (card?.wrong ?? 0) >= 3;
}

// ---------- Salas de gênero (francês e italiano) ----------

export type Gender = 'm' | 'f';

/** Substantivos sem artigo no conteúdo: gênero conferido à mão. */
const GENDERS: Record<string, Record<string, Gender>> = {
  fr: { eau: 'f', pain: 'm', café: 'm', maison: 'f', ami: 'm', famille: 'f', travail: 'm', ville: 'f', rue: 'f', gare: 'f', jour: 'm', nuit: 'f', temps: 'm' },
  it: {
    acqua: 'f',
    pane: 'm',
    caffè: 'm',
    casa: 'f',
    amico: 'm',
    famiglia: 'f',
    lavoro: 'm',
    città: 'f',
    strada: 'f',
    stazione: 'f',
    giorno: 'm',
    notte: 'f',
    tempo: 'm',
    'l’appuntamento': 'm',
  },
};

/** Gênero de um substantivo em francês ou italiano (pelo artigo, ou pela lista conferida). */
export function genderOf(item: Item, lang: 'fr' | 'it' | null): Gender | null {
  if (!lang || item.pos !== 'substantivo') return null;
  const word = item.en.trim().toLowerCase();
  const known = GENDERS[lang]?.[word];
  if (known) return known;
  if (/^(le|un|il|lo|uno) /.test(word)) return 'm';
  if (/^(la|une|una) /.test(word)) return 'f';
  return null;
}

export const GENDER_ROOM: Record<Gender, { emoji: string; room: string; label: string }> = {
  m: { emoji: '🔥', room: 'Sala de máquinas em chamas', label: 'masculino' },
  f: { emoji: '❄️', room: 'Estufa gelada', label: 'feminino' },
};

/** Idioma das salas de gênero pelo idioma da voz do módulo. */
export function genderLang(speechLang: string | null): 'fr' | 'it' | null {
  const base = speechLang?.split('-')[0];
  return base === 'fr' || base === 'it' ? base : null;
}
