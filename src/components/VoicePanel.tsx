import { motion } from 'motion/react';
import { useState, useSyncExternalStore } from 'react';
import { lastSound, playSound } from '../lib/sfx';
import { lastSpeech, testVoice, type SpeechInfo } from '../lib/speech';
import { VOICE_LABEL } from '../lib/voiceStatus';
import { subscribeVoices, syncVoices, voiceState, type VoiceState } from '../lib/voiceStore';

export function useVoiceState(): VoiceState {
  return useSyncExternalStore(subscribeVoices, voiceState);
}

/** Frase curta sobre o estado do download. */
export function voicePhaseText(v: VoiceState): string {
  switch (v.phase) {
    case 'idle':
    case 'checking':
      return 'Conferindo as vozes guardadas…';
    case 'downloading':
      return `Baixando vozes: ${v.saved} de ${v.total}. Pode usar o app enquanto isso.`;
    case 'done':
      return `Todas as ${v.total} vozes estão no aparelho e funcionam offline.`;
    case 'offline':
      return v.total > 0 ? `Sem internet: ${v.saved} de ${v.total} vozes guardadas. O resto baixa quando a internet voltar.` : 'Sem internet para conferir as vozes. Tenta de novo quando conectar.';
    case 'error':
      return `O download parou em ${v.saved} de ${v.total}${v.error ? ` (${v.error})` : ''}. Toque em "Baixar vozes agora" para continuar.`;
    case 'none':
      return 'Esta versão ainda não tem vozes gravadas publicadas.';
    case 'unsupported':
      return 'Este navegador não deixa guardar as vozes no aparelho; elas tocam só com internet.';
  }
}

/** Ajustes → Vozes: o que já está no aparelho, botão para baixar e teste de voz. */
export function VoicePanel({ sample }: { sample: string | null }) {
  const v = useVoiceState();
  const [info, setInfo] = useState<SpeechInfo | null>(() => lastSpeech());
  const [testing, setTesting] = useState(false);
  const [sfx, setSfx] = useState<string | null>(null);

  const testSound = async () => {
    await playSound('correct');
    const r = lastSound();
    setSfx(!r ? null : r.how === 'arquivo' ? '✅ efeito tocado pelo player de áudio.' : r.ok ? '✅ efeito tocado pelo motor do navegador.' : `⚠️ o player não tocou (${r.detail}); tentei pelo motor do navegador.`);
  };
  const pct = v.total > 0 ? Math.round((v.saved / v.total) * 100) : 0;

  const test = async () => {
    if (!sample) return;
    setTesting(true);
    setInfo(await testVoice(sample));
    setTesting(false);
  };

  return (
    <div className="settings-card glass">
      <p className="eyebrow">Vozes gravadas (ElevenLabs)</p>
      <p className="muted small" style={{ margin: 0 }} role="status" aria-live="polite">
        {voicePhaseText(v)}
      </p>
      {v.total > 0 && (
        <div className="task-bar" role="progressbar" aria-valuenow={v.saved} aria-valuemin={0} aria-valuemax={v.total} aria-label="Vozes guardadas no aparelho">
          <motion.div initial={false} animate={{ width: `${pct}%` }} />
        </div>
      )}
      {v.counts.length > 0 && (
        <ul className="voice-list">
          {v.counts.map((c) => (
            <li key={c.key}>
              <span>{VOICE_LABEL[c.key]}</span>
              <strong>{c.saved >= c.total ? '✅' : `${c.saved}/${c.total}`}</strong>
            </li>
          ))}
        </ul>
      )}
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <button type="button" className="btn btn-ghost" onClick={() => void syncVoices()} disabled={v.phase === 'downloading' || v.phase === 'checking'}>
          ⬇️ Baixar vozes agora
        </button>
        {sample && (
          <button type="button" className="btn btn-primary" onClick={() => void test()} disabled={testing}>
            🔊 Testar voz
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={() => void testSound()}>
          🔔 Testar efeito
        </button>
      </div>
      {sfx && (
        <p className="muted small" style={{ margin: 0 }}>
          Efeito de acerto: {sfx}
        </p>
      )}
      {info && (
        <p className="muted small" style={{ margin: 0 }}>
          Última fala ("{info.text.slice(0, 40)}"): {info.source === 'gravada' ? '✅ voz gravada da ElevenLabs.' : `⚠️ voz do celular, porque ${info.reason ?? 'não havia áudio gravado'}.`}
        </p>
      )}
    </div>
  );
}

/** Aviso na central enquanto as vozes baixam (some quando terminam). */
export function VoiceBanner() {
  const v = useVoiceState();
  if (v.phase !== 'downloading' && v.phase !== 'error' && !(v.phase === 'offline' && v.saved < v.total)) return null;
  const pct = v.total > 0 ? Math.round((v.saved / v.total) * 100) : 0;
  return (
    <motion.div className="glass voice-banner" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} role="status" aria-live="polite">
      <p style={{ margin: 0 }}>
        <strong>🔊 Vozes</strong> <span className="muted">{voicePhaseText(v)}</span>
      </p>
      <div className="task-bar" aria-hidden="true">
        <motion.div initial={false} animate={{ width: `${pct}%` }} />
      </div>
      {v.phase === 'error' && (
        <button type="button" className="link-btn" onClick={() => void syncVoices()}>
          Tentar de novo
        </button>
      )}
    </motion.div>
  );
}
