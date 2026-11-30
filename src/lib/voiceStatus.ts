import { VOICE_KEYS, type VoiceKey } from './voiceKeys';

/** Lista de áudios gravados (voices/index.json): hash por voz. */
export type VoiceIndexData = Partial<Record<VoiceKey, readonly string[]>>;

export const VOICE_LABEL: Record<VoiceKey, string> = { en: 'Inglês', fr: 'Francês', it: 'Italiano', pt: 'Português' };

/** Caminho relativo de um áudio (sem o endereço do site). */
export function clipPath(key: VoiceKey, hash: string): string {
  return `voices/${key}/${hash}.mp3`;
}

/** Áudios que ainda não estão guardados no aparelho. */
export function missingClips(index: VoiceIndexData, cached: ReadonlySet<string>): string[] {
  const out: string[] = [];
  for (const key of VOICE_KEYS) for (const hash of index[key] ?? []) if (!cached.has(clipPath(key, hash))) out.push(clipPath(key, hash));
  return out;
}

export interface VoiceCount {
  key: VoiceKey;
  total: number;
  saved: number;
}

/** Quantos áudios existem e quantos já estão no aparelho, por voz. */
export function countByVoice(index: VoiceIndexData, cached: ReadonlySet<string>): VoiceCount[] {
  return VOICE_KEYS.filter((key) => (index[key]?.length ?? 0) > 0).map((key) => {
    const list = index[key] ?? [];
    return { key, total: list.length, saved: list.filter((h) => cached.has(clipPath(key, h))).length };
  });
}

/** Caminho relativo a partir de um endereço completo (só os áudios de voz). */
export function pathOfUrl(url: string): string | null {
  const m = /\/(voices\/(?:en|fr|it|pt)\/[0-9a-z]+\.mp3)$/.exec(url);
  return m ? (m[1] ?? null) : null;
}
