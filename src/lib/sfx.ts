/**
 * Efeitos sonoros sintetizados (sem arquivos para baixar).
 *
 * Desde as vozes gravadas (v2.2), as vozes tocam por um player de áudio (<audio>). No celular,
 * misturar esse player com o motor da Web Audio fazia o motor ficar pausado e os efeitos sumiam.
 * Por isso os efeitos agora são RENDERIZADOS uma vez (OfflineAudioContext, sem precisar de toque)
 * em pequenos WAV e tocados pelo mesmo tipo de player das vozes. O motor ao vivo abaixo fica só
 * como reserva, para navegadores sem renderização.
 *
 * Celulares pausam o motor de áudio com frequência: depois da voz (speechSynthesis),
 * do microfone, de uma ligação ou quando o app vai para segundo plano. No iPhone o estado
 * fica "interrupted"; no Android, "suspended". Por isso:
 * - todo toque confere o estado e religa o motor antes de tocar;
 * - qualquer toque na tela (gesto do usuário) religa e "destrava" o áudio;
 * - se o motor foi fechado, cria outro.
 */
let ctx: AudioContext | null = null;

function create(): AudioContext | null {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    return Ctor ? new Ctor() : null;
  } catch {
    return null;
  }
}

function context(): AudioContext | null {
  if (!ctx || ctx.state === 'closed') ctx = create();
  return ctx;
}

/** Garante o motor ligado; resolve com ele pronto (ou null se não houver áudio). */
async function ready(): Promise<AudioContext | null> {
  const ac = context();
  if (!ac) return null;
  if (ac.state === 'running') return ac;
  try {
    await ac.resume();
  } catch {
    // ignora: tenta recriar abaixo
  }
  if ((ac.state as string) === 'running') return ac;
  // Motor travado (acontece no iPhone depois de interrupções): recria.
  try {
    await ac.close();
  } catch {
    // ignora
  }
  ctx = create();
  if (!ctx) return null;
  try {
    await ctx.resume();
  } catch {
    // ignora
  }
  return ctx;
}

/** Toca um som mudo de 1 amostra: no iPhone isso "destrava" o áudio dentro de um gesto. */
function unlock(): void {
  const ac = context();
  if (!ac) return;
  try {
    if (ac.state !== 'running') void ac.resume();
    const buffer = ac.createBuffer(1, 1, 22050);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.connect(ac.destination);
    source.start(0);
  } catch {
    // ignora
  }
}

let installed = false;

/** Religa o áudio a cada toque na tela e quando o app volta para a frente. Chamar uma vez. */
export function installAudioUnlock(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  prepareSounds();
  const firstTouch = () => {
    window.removeEventListener('pointerdown', firstTouch, true);
    unlockPool();
  };
  window.addEventListener('pointerdown', firstTouch, true);
  const onGesture = () => {
    if (!ctx || ctx.state !== 'running') unlock();
  };
  for (const type of ['pointerdown', 'touchend', 'keydown'] as const) {
    window.addEventListener(type, onGesture, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') void ctx.resume().catch(() => undefined);
  });
}

interface Tone {
  freq: number;
  to?: number;
  at: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
}

function schedule(ac: BaseAudioContext, tones: readonly Tone[], start = ac.currentTime + 0.02): void {
  const t0 = start;
  for (const t of tones) {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = t.type ?? 'sine';
    osc.frequency.setValueAtTime(t.freq, t0 + t.at);
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, t0 + t.at + t.dur);
    const peak = t.gain ?? 0.18;
    amp.gain.setValueAtTime(0.0001, t0 + t.at);
    amp.gain.exponentialRampToValueAtTime(peak, t0 + t.at + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + t.at + t.dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0 + t.at);
    osc.stop(t0 + t.at + t.dur + 0.02);
  }
}

/** Reserva: toca ao vivo pela Web Audio (navegadores sem renderização). */
function playLive(tones: readonly Tone[]): void {
  const ac = context();
  if (ac && ac.state === 'running') {
    schedule(ac, tones);
    return;
  }
  // Motor pausado: religa primeiro e só então agenda (senão as notas "somem").
  void ready().then((live) => {
    if (live && live.state === 'running') schedule(live, tones);
  });
}

/** Acerto: duas notas subindo, com um brilho. */
const CORRECT_TONES: Tone[] = [
  { freq: 784, at: 0, dur: 0.12, type: 'triangle', gain: 0.22 },
  { freq: 1175, at: 0.09, dur: 0.22, type: 'triangle', gain: 0.22 },
  { freq: 2350, at: 0.09, dur: 0.18, type: 'sine', gain: 0.05 },
];

/** Erro: nota grave descendo, curta e suave. */
const WRONG_TONES: Tone[] = [
  { freq: 300, to: 180, at: 0, dur: 0.22, type: 'square', gain: 0.08 },
  { freq: 220, to: 140, at: 0.16, dur: 0.28, type: 'square', gain: 0.07 },
];

/** Fim de sessão: arpejo. */
const COMPLETE_TONES: Tone[] = [
  { freq: 523, at: 0, dur: 0.16, type: 'triangle' },
  { freq: 659, at: 0.1, dur: 0.16, type: 'triangle' },
  { freq: 784, at: 0.2, dur: 0.16, type: 'triangle' },
  { freq: 1047, at: 0.3, dur: 0.4, type: 'triangle', gain: 0.2 },
];

/** Decolagem: ronco subindo. */
const LAUNCH_TONES: Tone[] = [
  { freq: 90, to: 260, at: 0, dur: 0.7, type: 'sawtooth', gain: 0.05 },
  { freq: 180, to: 520, at: 0.05, dur: 0.6, type: 'triangle', gain: 0.08 },
  { freq: 1040, at: 0.55, dur: 0.25, type: 'sine', gain: 0.06 },
];

/** Tarefa concluída: dois bipes de painel. */
const TASK_TONES: Tone[] = [
  { freq: 988, at: 0, dur: 0.08, type: 'square', gain: 0.05 },
  { freq: 1319, at: 0.09, dur: 0.14, type: 'square', gain: 0.05 },
];

/** Pouso: descida suave e acorde aberto. */
const LANDING_TONES: Tone[] = [
  { freq: 420, to: 160, at: 0, dur: 0.5, type: 'triangle', gain: 0.08 },
  { freq: 392, at: 0.5, dur: 0.6, type: 'triangle', gain: 0.14 },
  { freq: 494, at: 0.6, dur: 0.6, type: 'triangle', gain: 0.14 },
  { freq: 587, at: 0.7, dur: 0.6, type: 'triangle', gain: 0.14 },
  { freq: 784, at: 0.8, dur: 0.9, type: 'sine', gain: 0.12 },
];

/** Achado no hangar: brilho de caixa misteriosa. */
const FIND_TONES: Tone[] = [
  { freq: 1568, at: 0, dur: 0.1, type: 'sine', gain: 0.1 },
  { freq: 2093, at: 0.07, dur: 0.1, type: 'sine', gain: 0.1 },
  { freq: 2637, at: 0.14, dur: 0.1, type: 'sine', gain: 0.1 },
  { freq: 3136, at: 0.21, dur: 0.35, type: 'sine', gain: 0.08 },
];

// ---------- Efeitos renderizados em WAV e tocados por <audio> ----------

const SOUNDS = {
  correct: CORRECT_TONES,
  wrong: WRONG_TONES,
  complete: COMPLETE_TONES,
  launch: LAUNCH_TONES,
  task: TASK_TONES,
  landing: LANDING_TONES,
  find: FIND_TONES,
} as const;
export type SoundName = keyof typeof SOUNDS;

const SAMPLE_RATE = 44100;
const rendered = new Map<SoundName, string>();
let renderingStarted = false;

/** Converte amostras (-1 a 1) num arquivo WAV mono de 16 bits. */
export function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return buffer;
}

/** Duração total de um efeito (com folga para o fim do som). */
export function tonesDuration(tones: readonly Tone[]): number {
  return Math.max(...tones.map((t) => t.at + t.dur)) + 0.12;
}

async function renderToneFile(tones: readonly Tone[]): Promise<Blob | null> {
  const Offline =
    window.OfflineAudioContext ?? (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!Offline) return null;

  const ac = new Offline(1, Math.ceil(SAMPLE_RATE * tonesDuration(tones)), SAMPLE_RATE);
  schedule(ac, tones, 0.01);
  const buffer = await ac.startRendering();
  const wav = encodeWav(buffer.getChannelData(0), SAMPLE_RATE);
  return new Blob([wav], { type: 'audio/wav' });
}

/** Renderiza todos os efeitos uma vez (não precisa de toque na tela nem de internet). */
export function prepareSounds(): void {
  if (renderingStarted || typeof window === 'undefined') return;
  renderingStarted = true;
  for (const [name, tones] of Object.entries(SOUNDS) as [SoundName, readonly Tone[]][]) {
    void renderToneFile(tones).then((wav) => {
      if (wav) rendered.set(name, URL.createObjectURL(wav));
    }).catch(() => undefined);
  }
}

/** Players dos efeitos (vários, para um efeito não cortar o outro). Liberados no 1º toque (iPhone). */
const pool: HTMLAudioElement[] = [];
let next = 0;
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

function poolEl(): HTMLAudioElement {
  if (pool.length < 3) {
    const a = new Audio();
    a.preload = 'auto';
    pool.push(a);
    return a;
  }
  const a = pool[next % pool.length] as HTMLAudioElement;
  next++;
  return a;
}

function unlockPool(): void {
  for (let i = 0; i < 3; i++) {
    const a = poolEl();
    a.src = SILENT_WAV;
    void a.play().then(() => a.pause()).catch(() => undefined);
  }
}

/** Último resultado de um efeito (Ajustes → Vozes → Testar efeito). */
let lastSfx: { ok: boolean; how: 'arquivo' | 'motor'; detail?: string } | null = null;
export function lastSound(): typeof lastSfx {
  return lastSfx;
}

/** Toca um efeito: pelo arquivo renderizado; se não der, pelo motor ao vivo. */
export function playSound(name: SoundName): Promise<void> {
  const url = rendered.get(name);
  if (!url) {
    lastSfx = { ok: true, how: 'motor', detail: 'efeitos ainda não renderizados' };
    playLive(SOUNDS[name]);
    return Promise.resolve();
  }
  const a = poolEl();
  try {
    a.pause();
    a.src = url;
    a.currentTime = 0;
  } catch {
    // ignora
  }
  return a.play().then(
    () => {
      lastSfx = { ok: true, how: 'arquivo' };
    },
    (err: unknown) => {
      lastSfx = { ok: false, how: 'motor', detail: err instanceof Error ? `${err.name}: ${err.message}` : String(err) };
      playLive(SOUNDS[name]);
    },
  );
}

export function playCorrect(): void {
  void playSound('correct');
}
export function playWrong(): void {
  void playSound('wrong');
}
export function playComplete(): void {
  void playSound('complete');
}
export function playLaunch(): void {
  void playSound('launch');
}
export function playTask(): void {
  void playSound('task');
}
export function playLanding(): void {
  void playSound('landing');
}
export function playFind(): void {
  void playSound('find');
}

/** Toca notas do exercício renderizadas no aparelho. O mesmo player destravado dos efeitos
 * permite repetir sem criar um motor ao vivo nem depender de download. */
export async function playPracticeTones(tones: readonly Tone[], signal: AbortSignal): Promise<boolean> {
  const wav = await renderToneFile(tones).catch(() => null);
  if (!wav || signal.aborted) return false;

  const url = URL.createObjectURL(wav);
  const audio = poolEl();
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    clearTimeout(timer);
    signal.removeEventListener('abort', release);
    audio.removeEventListener('ended', release);
    audio.removeEventListener('error', release);
    if (audio.src === url) audio.pause();
    URL.revokeObjectURL(url);
  };
  const timer = setTimeout(release, 5000);
  signal.addEventListener('abort', release, { once: true });
  audio.addEventListener('ended', release, { once: true });
  audio.addEventListener('error', release, { once: true });
  try {
    audio.pause();
    audio.src = url;
    audio.playbackRate = 1;
    await audio.play();
    return !released;
  } catch {
    release();
    return false;
  }
}
