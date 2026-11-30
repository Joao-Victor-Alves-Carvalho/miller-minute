/**
 * Vozes gravadas (ElevenLabs): cada texto falado vira um arquivo em `voices/<idioma>/<hash>.mp3`,
 * gerado antes (na publicação) e guardado no celular para funcionar offline. Este arquivo é usado
 * pelo app e pelo gerador (scripts/voices.mjs): os dois precisam chegar ao mesmo nome de arquivo.
 */
export type VoiceKey = 'en' | 'fr' | 'it' | 'pt';

export const VOICE_KEYS: readonly VoiceKey[] = ['en', 'fr', 'it', 'pt'];

/** Idioma da voz (BCP 47) → pasta dos áudios. */
export function voiceKeyFor(lang: string | null): VoiceKey | null {
  if (!lang) return null;
  const base = lang.toLowerCase().split('-')[0];
  return base === 'en' || base === 'fr' || base === 'it' || base === 'pt' ? base : null;
}

/** Texto como o app fala (espaços normalizados). */
export function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Hash estável (cyrb53) do texto: forma o nome do arquivo. */
export function voiceHash(text: string): string {
  const str = cleanText(text);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export function voicePath(key: VoiceKey, text: string): string {
  return `voices/${key}/${voiceHash(text)}.mp3`;
}

const NUMS_PT: Record<string, string> = { '2': 'dois', '3': 'três', '4': 'quatro', '6': 'seis', '8': 'oito' };

/**
 * Texto enviado para a voz (o nome do arquivo continua vindo do texto original): tira símbolos que
 * a voz leria de um jeito estranho, como "(♯)" e "Lei 1 · …", e lê compassos em português.
 */
export function ttsText(key: VoiceKey, text: string): string {
  let t = cleanText(text);
  if (key === 'pt') {
    t = t
      .replace(/\s*\((?:[♯♭♮]|[pf])\)/gu, '')
      .replace(/\s·\s/g, ': ')
      .replace(/\b(\d)\/(\d)\b/g, (_, a: string, b: string) => `${NUMS_PT[a] ?? a} por ${NUMS_PT[b] ?? b}`);
  }
  return t.replace(/…/g, '...');
}
