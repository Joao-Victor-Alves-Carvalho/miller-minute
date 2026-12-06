import type { Item } from '../data/types';
import { subject } from './subject';
import { VOICE_KEYS, voiceHash, voiceKeyFor, type VoiceKey } from './voiceKeys';
import { subscribeVoices, VOICE_CACHE, voiceState } from './voiceStore';

/** Pronúncia no idioma da disciplina com a voz do próprio aparelho (funciona offline na maioria dos celulares). */
const cachedVoice = new Map<string, SpeechSynthesisVoice>();

/** Idioma da voz agora (disciplinas de conceitos não têm voz). */
function lang(): string | null {
  return subject().speechLang;
}

function pickVoice(l = lang(), localOnly = false): SpeechSynthesisVoice | null {
  if (!l) return null;
  const cacheKey = localOnly ? `local:${l}` : l;
  const hit = cachedVoice.get(cacheKey);
  if (hit) return hit;
  const base = l.split('-')[0] ?? l;
  const available = window.speechSynthesis.getVoices();
  const voices = localOnly ? available.filter((voice) => voice.localService) : available;
  const voice =
    voices.find((v) => v.lang === l && v.localService) ??
    voices.find((v) => v.lang === l) ??
    voices.find((v) => v.lang.startsWith(base)) ??
    null;
  if (voice) cachedVoice.set(cacheKey, voice);
  return voice;
}

// ---------- Vozes gravadas (ElevenLabs), guardadas no aparelho ----------

/** Quais áudios existem, por voz (vem de voices/index.json, gerado na publicação). */
let voiceIndex: Partial<Record<VoiceKey, Set<string>>> | null = null;

/** Acompanha a lista de áudios do gerenciador de download (voiceStore). */
function syncIndex(): void {
  const data = voiceState().index;
  if (!data) return;
  const next: Partial<Record<VoiceKey, Set<string>>> = {};
  for (const key of VOICE_KEYS) next[key] = new Set(data[key] ?? []);
  voiceIndex = next;
}
subscribeVoices(syncIndex);

/** Última fala: de onde veio a voz e, se foi a do celular, por quê (aparece em Ajustes → Vozes). */
export interface SpeechInfo {
  at: number;
  text: string;
  source: 'gravada' | 'celular';
  reason?: string;
}
let last: SpeechInfo | null = null;
export function lastSpeech(): SpeechInfo | null {
  return last;
}
function note(text: string, source: SpeechInfo['source'], reason?: string): void {
  last = reason ? { at: Date.now(), text, source, reason } : { at: Date.now(), text, source };
}

/** Endereço do áudio gravado deste texto na voz pedida (ou null). */
export function clipFor(text: string, language = lang()): string | null {
  const key = voiceKeyFor(language);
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

/** Pega o áudio guardado no aparelho (ou baixa e guarda) e devolve um endereço local. */
async function blobUrl(url: string): Promise<string> {
  const hit = blobs.get(url);
  if (hit) return hit;
  const full = new URL(url, document.baseURI).href;
  let res: Response | undefined;
  try {
    res = typeof caches !== 'undefined' ? await (await caches.open(VOICE_CACHE)).match(full) : undefined;
  } catch {
    res = undefined;
  }
  if (!res) {
    res = await fetch(full);
    if (!res.ok) throw new Error(`não baixou (erro ${res.status})`);
    try {
      if (typeof caches !== 'undefined') await (await caches.open(VOICE_CACHE)).put(full, res.clone());
    } catch {
      // sem espaço: toca mesmo assim
    }
  }
  const local = URL.createObjectURL(await res.blob());
  blobs.set(url, local);
  return local;
}

/** Toca um áudio gravado. `rate` segue a escala da voz do celular (0,9 = normal). */
async function playClip(url: string, rate: number, my: number, onEnd?: () => void, onError?: () => void): Promise<true | string> {
  try {
    const src = await blobUrl(url);
    if (my !== token) return true;
    const a = audioEl();
    a.pause();
    a.src = src;
    a.playbackRate = Math.min(1.5, Math.max(0.5, rate / 0.9));
    a.onended = onEnd ?? null;
    a.onerror = onError ?? null;
    await a.play();
    return true;
  } catch (err) {
    return err instanceof Error ? `${err.name}: ${err.message}` : String(err);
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

export function canSpeak(language = lang()): boolean {
  if (typeof window === 'undefined' || language === null) return false;
  const key = voiceKeyFor(language);
  return hasSynth() || (key !== null && (voiceIndex?.[key]?.size ?? 0) > 0);
}

export function speak(text: string, rate = 0.9, language = lang()): void {
  if (!canSpeak(language)) return;
  stopClip();
  if (hasSynth()) window.speechSynthesis.cancel();
  const clip = clipFor(text, language);
  if (clip) {
    const my = token;
    void playClip(clip, rate, my).then((ok) => {
      if (ok === true) note(text, 'gravada');
      else if (my === token) {
        note(text, 'celular', `o áudio gravado não tocou (${ok})`);
        synthSpeak(text, rate, language);
      }
    });
    return;
  }
  note(text, 'celular', !voiceIndex ? 'a lista de vozes gravadas ainda não carregou' : 'este texto não tem áudio gravado');
  synthSpeak(text, rate, language);
}

/** Disponibilidade de uma voz instalada no idioma ativo, sem consulta a serviços remotos. */
export function canSpeakOnDevice(language = lang()): boolean {
  return hasSynth() && pickVoice(language, true) !== null;
}

export function speakOnDevice(text: string, rate = 0.9, language = lang()): boolean {
  stopSpeaking();
  const spoken = synthSpeak(text, rate, language, true);
  if (spoken) note(text, 'celular', 'voz offline do aparelho');
  return spoken;
}

export function speakItem(item: Pick<Item, 'en' | 'deviceVoice'>, text = item.en, rate = 0.9): void {
  if (item.deviceVoice) speakOnDevice(text, rate);
  else speak(text, rate);
}

/** Toca um texto e diz o que aconteceu (botão "Testar voz" em Ajustes → Vozes). */
export async function testVoice(text: string): Promise<SpeechInfo> {
  stopClip();
  if (hasSynth()) window.speechSynthesis.cancel();
  const clip = clipFor(text);
  if (!clip) {
    note(text, 'celular', !voiceIndex ? 'a lista de vozes gravadas ainda não carregou' : 'este texto não tem áudio gravado');
    synthSpeak(text, 0.9);
  } else {
    const ok = await playClip(clip, 0.9, token);
    if (ok === true) note(text, 'gravada');
    else {
      note(text, 'celular', `o áudio gravado não tocou (${ok})`);
      synthSpeak(text, 0.9);
    }
  }
  return last as SpeechInfo;
}

/** Voz do próprio celular (reserva para o que não tem áudio gravado). */
function synthSpeak(text: string, rate: number, language = lang(), localOnly = false): boolean {
  if (!hasSynth()) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const voice = pickVoice(language, localOnly);
    if (localOnly && !voice) return false;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language ?? 'en-US';
    utterance.rate = rate;
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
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
        if (ok === true) note(texts[i] ?? '', 'gravada');
        else if (my === token) {
          note(texts[i] ?? '', 'celular', `o áudio gravado não tocou (${ok})`);
          onIndex(-1);
        }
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

/** Fala uma etapa da rádio, com término real e cancelamento. Português da pergunta usa voz local. */
export function speakForRadio(text: string, devicePortuguese: boolean, signal: AbortSignal, deviceOnly = false): Promise<boolean> {
  const language = devicePortuguese ? 'pt-BR' : lang();
  if (!language || signal.aborted) return Promise.resolve(false);

  stopSpeaking();
  const my = token;
  const localLanguage = language;
  // Só a pergunta em português (tradução) usa a voz do celular; termos com áudio gravado usam a gravação.
  const clip = devicePortuguese || deviceOnly ? null : clipFor(text, language);
  return new Promise((resolve) => {
    let finished = false;
    let triedLocal = false;

    function finish(ok: boolean) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      if (!ok && token === my) stopSpeaking();
      resolve(ok);
    }

    function fallback() {
      if (finished || triedLocal) return;
      triedLocal = true;
      if (!hasSynth() || token !== my) {
        finish(false);
        return;
      }
      try {
        const synth = window.speechSynthesis;
        const base = localLanguage.toLowerCase().split('-')[0];
        const voices = synth.getVoices().filter((v) => v.localService);
        const voice = voices.find((v) => v.lang.toLowerCase() === localLanguage.toLowerCase())
          ?? voices.find((v) => v.lang.toLowerCase().split('-')[0] === base);
        if (!voice) {
          finish(false);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = localLanguage;
        utterance.voice = voice;
        utterance.rate = 0.9;
        utterance.onend = () => finish(token === my);
        utterance.onerror = () => finish(false);
        note(text, 'celular', 'voz offline da rádio');
        synth.speak(utterance);
      } catch {
        finish(false);
      }
    }

    const abort = () => finish(false);
    const timer = setTimeout(abort, 30_000);
    signal.addEventListener('abort', abort, { once: true });
    if (clip) {
      void playClip(clip, 0.9, my, () => finish(token === my), fallback).then((ok) => {
        if (ok === true && token === my && !triedLocal) note(text, 'gravada');
        if (ok !== true) fallback();
      });
    } else {
      fallback();
    }
  });
}
