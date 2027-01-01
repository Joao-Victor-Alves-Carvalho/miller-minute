export const LYRIC_LINE_LIMIT = 200;

export interface SongLine {
  text: string;
  translation?: string;
  marked?: boolean;
}

export interface Song {
  id: string;
  title: string;
  artist?: string;
  lines: SongLine[];
  createdAt: number;
  /** Desliga a ida das palavras desta música para a frente da fila de novas. */
  wordsOff?: true;
}

interface SongDetails {
  title: string;
  artist: string;
  verses: readonly string[];
}

const SECTION = /^(?:\[(?:verse|chorus|refrain|bridge|intro|outro|pre[-\s]?chorus|post[-\s]?chorus|hook|interlude|verso|estrofe|refrão|pré[-\s]?refrão|pós[-\s]?refrão|ponte|couplet|pont|strofa|ritornello)(?:\s+\d+)?(?:\s*[:–-][^\]]*)?\s*\]\s*)+/iu;
const REPEAT = /(?:\s*\(\s*(?:[x×]\s*\d+|\d+\s*[x×])\s*\)\s*)+$/iu;

export function splitLyrics(raw: string, mergeConsecutive = false): string[] {
  const verses: string[] = [];
  for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
    const text = line.trim().replace(SECTION, '').replace(REPEAT, '').trim();
    if (!text || (mergeConsecutive && verses.at(-1) === text)) continue;
    verses.push(text);
    if (verses.length === LYRIC_LINE_LIMIT) break;
  }
  return verses;
}

/** Cópia com os campos novos preservados e sem os opcionais de tipo errado. */
function clean<T extends object>(value: T, optional: Partial<Record<keyof T, 'string' | 'true'>>): T {
  const out = { ...value };
  for (const [key, type] of Object.entries(optional) as [keyof T, string][]) {
    if (type === 'true' ? out[key] !== true : typeof out[key] !== 'string') delete out[key];
  }
  return out;
}

export function normalizeLyrics(value: unknown): Song[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((song: Partial<Song> | null): Song[] => {
    if (typeof song?.id !== 'string' || typeof song.title !== 'string'
      || typeof song.createdAt !== 'number' || !Number.isFinite(song.createdAt) || !Array.isArray(song.lines)) return [];
    const lines = song.lines.flatMap((line): SongLine[] => typeof line?.text === 'string' && line.text.trim() ? [{
      ...clean(line, { translation: 'string', marked: 'true' }),
    }] : []);
    return [{
      ...clean(song, { wordsOff: 'true' }), id: song.id, title: song.title, artist: typeof song.artist === 'string' ? song.artist : undefined, lines, createdAt: song.createdAt,
    }];
  });
}

export function editSong(song: Song, { title, artist, verses }: SongDetails): Song {
  const remaining = new Map<string, SongLine[]>();
  for (const line of song.lines) {
    const previous = remaining.get(line.text) ?? [];
    previous.push(line);
    remaining.set(line.text, previous);
  }
  return {
    ...song,
    title: title.trim(),
    artist: artist.trim() || undefined,
    lines: verses.map((text) => remaining.get(text)?.shift() ?? { text }),
  };
}

export function createSong(id: string, details: SongDetails, now: number): Song {
  return editSong({ id, title: '', lines: [], createdAt: now }, details);
}

export function toggleSongWords(song: Song): Song {
  const { wordsOff, ...rest } = song;
  return wordsOff ? rest : { ...rest, wordsOff: true };
}

export function deleteSong(songs: readonly Song[], id: string): Song[] {
  return songs.filter((song) => song.id !== id);
}

function editLine(song: Song, index: number, edit: (line: SongLine) => SongLine): Song {
  return { ...song, lines: song.lines.map((line, i) => i === index ? edit(line) : line) };
}

export function saveLyricTranslation(song: Song, index: number, translation: string): Song {
  return editLine(song, index, (line) => ({ ...line, translation }));
}

export function toggleLyricMark(song: Song, index: number): Song {
  return editLine(song, index, (line) => ({ ...line, marked: !line.marked }));
}

export function lyricsToCards(song: Song): { en: string; pt: string; origin: string; deviceVoice: true }[] {
  const cards = new Map<string, { en: string; pt: string; origin: string; deviceVoice: true }>();
  for (const line of song.lines) {
    const pt = line.translation?.trim();
    if (!line.marked || !pt || cards.has(line.text)) continue;
    cards.set(line.text, { en: line.text, pt, origin: `Letra: ${song.title}`, deviceVoice: true });
  }
  return [...cards.values()];
}
