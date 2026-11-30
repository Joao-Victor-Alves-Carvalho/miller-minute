import { subject } from './subject';
import { VOICE_KEYS, voiceHash, voiceKeyFor, type VoiceKey } from './voiceKeys';

/** Pronúncia no idioma da disciplina com a voz do próprio aparelho (funciona offline na maioria dos celulares). */
const cachedVoice = new Map<string, SpeechSynthesisVoice>();

/** Idioma da voz agora (disciplinas de conceitos não têm voz). */
function lang(): string | null {
  return subject().speechLang;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const l = lang();
  if (!l) return null;
  const hit = cachedVoice.get(l);
  if (hit) return hit;
  const base = l.split('-')[0] ?? l;
  const voices = window.speechSynthesis.getVoices();
  const voice =
    voices.find((v) => v.lang === l && v.localService) ??
    voices.find((v) => v.lang === l) ??
    voices.find((v) => v.lang.startsWith(base)) ??
    null;
  if (voice) cachedVoice.set(l, voice);
  return voice;
}

// ---------- Vozes gravadas (ElevenLabs), guardadas no aparelho ----------

/** Quais áudios existem, por voz (vem de voices/index.json, gerado na publicação). */
let voiceIndex: Partial<Record<VoiceKey, Set<string>>> | null = null;

/** Carrega a lista de áudios gravados. Sem lista (ou offline sem cache), tudo usa a voz do celular. */
export async function loadVoiceIndex(): Promise<void> {
  try {
    const res = await fetch('./voices/index.json');
    if (!res.ok) return;
    const data = (await res.json()) as { files?: Partial<Record<string, string[]>> };
    const next: Partial<Record<VoiceKey, Set<string>>> = {};
    for (const key of VOICE_KEYS) next[key] = new Set(data.files?.[key] ?? []);
    voiceIndex = next;
  } catch {
    // sem áudios gravados: segue com a voz do celular
  }
}

/** Endereço do áudio gravado deste texto na voz da disciplina ativa (ou null). */
export function clipFor(text: string): string | null {
  const key = voiceKeyFor(lang());
  if (!key || !voiceIndex) return null;
  const hash = voiceHash(text);
  return voiceIndex[key]?.has(hash) ? `./voices/${key}/${hash}.mp3` : null;
}

let player: HTMLAudioElement | null = null;
const blobs = new Map<string, string>();
/** Cada nova fala cancela a anterior (inclusive um áudio que ainda estava carregando). */
let token = 0;

function audioEl(): HTMLAudioElement {
  if (!player) {
    player = new Audio();
    player.preload = 'auto';
  }
  return player;
}

/** WAV vazio: tocado no primeiro toque para o iPhone liberar o áudio depois. */
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

/** No primeiro toque na tela, "destrava" o player (o iPhone só toca áudio liberado por um toque). */
export function installVoiceUnlock(): void {
  if (typeof window === 'undefined') return;
  const unlock = () => {
    window.removeEventListener('pointerdown', unlock, true);
    const a = audioEl();
    a.src = SILENT;
    void a.play().then(() => a.pause()).catch(() => undefined);
  };
  window.addEventListener('pointerdown', unlock, true);
}

/** Baixa o áudio pelo service worker (funciona offline) e devolve um endereço local. */
async function blobUrl(url: string): Promise<string> {
  const hit = blobs.get(url);
  if (hit) return hit;
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  const local = URL.createObjectURL(await res.blob());
  blobs.set(url, local);
  return local;
}

/** Toca um áudio gravado. `rate` segue a escala da voz do celular (0,9 = normal). */
async function playClip(url: string, rate: number, my: number, onEnd?: () => void): Promise<boolean> {
  try {
    const src = await blobUrl(url);
    if (my !== token) return true;
    const a = audioEl();
    a.pause();
    a.src = src;
    a.playbackRate = Math.min(1.5, Math.max(0.5, rate / 0.9));
    a.onended = onEnd ?? null;
    await a.play();
    return true;
  } catch {
    return false;
  }
}

function stopClip(): void {
  token++;
  try {
    player?.pause();
  } catch {
    // ignora
  }
}

function hasSynth(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function canSpeak(): boolean {
  if (typeof window === 'undefined' || lang() === null) return false;
  const key = voiceKeyFor(lang());
  return hasSynth() || (key !== null && (voiceIndex?.[key]?.size ?? 0) > 0);
}

export function speak(text: string, rate = 0.9): void {
  if (!canSpeak()) return;
  stopClip();
  if (hasSynth()) window.speechSynthesis.cancel();
  const clip = clipFor(text);
  if (clip) {
    const my = token;
    void playClip(clip, rate, my).then((ok) => {
      if (!ok && my === token) synthSpeak(text, rate);
    });
    return;
  }
  synthSpeak(text, rate);
}

/** Voz do próprio celular (reserva para o que não tem áudio gravado). */
function synthSpeak(text: string, rate: number): void {
  if (!hasSynth()) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang() ?? 'en-US';
    utterance.rate = rate;
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
  } catch {
    // Sem voz disponível: segue sem áudio.
  }
}

export function vibrate(pattern: number | number[]): void {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    // Alguns navegadores (iPhone) não vibram.
  }
}

/** Lê várias frases em sequência, avisando qual está sendo lida (-1 no fim). */
export function speakSequence(texts: readonly string[], onIndex: (i: number) => void, rate = 0.9): void {
  if (!canSpeak()) return;
  stopClip();
  if (hasSynth()) window.speechSynthesis.cancel();
  // Tudo gravado: toca os áudios em fila. Faltando algum, a história inteira usa a voz do celular.
  const clips = texts.map((t) => clipFor(t));
  if (clips.length > 0 && clips.every((c) => c !== null)) {
    const my = token;
    const next = (i: number) => {
      if (my !== token) return;
      if (i >= clips.length) {
        onIndex(-1);
        return;
      }
      onIndex(i);
      void playClip(clips[i] as string, rate, my, () => next(i + 1)).then((ok) => {
        if (!ok && my === token) onIndex(-1);
      });
    };
    next(0);
    return;
  }
  if (!hasSynth()) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const voice = pickVoice();
    texts.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang() ?? 'en-US';
      u.rate = rate;
      if (voice) u.voice = voice;
      u.onstart = () => onIndex(i);
      if (i === texts.length - 1) u.onend = () => onIndex(-1);
      synth.speak(u);
    });
  } catch {
    onIndex(-1);
  }
}

export function stopSpeaking(): void {
  stopClip();
  try {
    if (hasSynth()) window.speechSynthesis.cancel();
  } catch {
    // ignora
  }
}
