export interface PhrasePair {
  en: string;
  pt: string;
}

/** Compara frases sem pontuação periférica, mantendo os acentos que distinguem palavras. */
export function phraseKey(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
}
