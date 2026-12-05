import { motion } from 'motion/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { IconArrowLeft, IconSpeaker } from '../components/Icons';
import { PAIR_GROUPS } from '../data/pairs';
import { answerPair, pickRound, type PairQuestion } from '../lib/pronunciation';
import type { Progress } from '../lib/progress';
import { playCorrect, playWrong } from '../lib/sfx';
import { speak } from '../lib/speech';

interface Props {
  progress: Progress;
  setProgress: (fn: (p: Progress) => Progress) => void;
  sounds: boolean;
  audioPaused: boolean;
  onBack: () => void;
}

/**
 * Pares de pronúncia (beta): o app fala uma palavra e o João escolhe qual ouviu entre duas
 * parecidas (ship × sheep). Treina o ouvido para os sons que brasileiros mais confundem.
 */
export function Pronunciation({ progress, setProgress, sounds, audioPaused, onBack }: Props) {
  const [round, setRound] = useState(0);
  const questions = useMemo<PairQuestion[]>(() => pickRound(progress.pairs, Date.now(), Math.random), [round]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<'a' | 'b' | null>(null);
  const [score, setScore] = useState(0);
  const q = questions[i];
  const said = q ? q.pair[q.said] : '';

  // Fala a palavra ao mostrar a pergunta.
  useEffect(() => {
    if (q && !picked && !audioPaused) speak(said);
  }, [i, round]);

  if (audioPaused) {
    return (
      <Shell onBack={onBack}>
        <p className="muted">O áudio está pausado. Reative na tela inicial para treinar a pronúncia.</p>
      </Shell>
    );
  }

  if (!q) {
    return (
      <Shell onBack={onBack}>
        <div className="settings-card glass">
          <p style={{ margin: 0, fontWeight: 700 }}>
            Você acertou {score} de {questions.length}.
          </p>
          <p className="muted small" style={{ margin: 0 }}>
            Os pares que você errou voltam antes nas próximas rodadas.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            autoFocus
            onClick={() => {
              setRound((r) => r + 1);
              setI(0);
              setPicked(null);
              setScore(0);
            }}
          >
            Outra rodada
          </button>
        </div>
      </Shell>
    );
  }

  const group = PAIR_GROUPS.find((g) => g.id === q.pair.group);
  const choose = (side: 'a' | 'b') => {
    if (picked) return;
    setPicked(side);
    const ok = side === q.said;
    if (ok) setScore((s) => s + 1);
    if (sounds) (ok ? playCorrect : playWrong)();
    setProgress((p) => ({ ...p, pairs: answerPair(p.pairs, q.pair.id, ok, Date.now()) }));
  };

  return (
    <Shell onBack={onBack}>
      <p className="mission-tag">
        👂 {group?.title} · {i + 1} de {questions.length}
      </p>
      <div className="listen-box">
        <motion.button type="button" className="listen-btn" onClick={() => speak(said, 0.9)} whileTap={{ scale: 0.92 }} aria-label="Ouvir de novo">
          <span className="ripple" aria-hidden="true" />
          <IconSpeaker />
        </motion.button>
        <button type="button" className="link-btn" onClick={() => speak(said, 0.6)}>
          Ouvir devagar
        </button>
      </div>
      <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
        Qual palavra você ouviu?
      </p>
      <div className="row" style={{ gap: 10 }}>
        {(['a', 'b'] as const).map((side) => {
          let cls = 'option pair-option';
          if (picked) cls += side === q.said ? ' is-correct' : side === picked ? ' is-wrong' : ' is-dim';
          return (
            <button key={side} type="button" className={cls} disabled={picked !== null} onClick={() => choose(side)}>
              <span>{q.pair[side]}</span>
            </button>
          );
        })}
      </div>
      {picked && (
        <motion.div className="settings-card glass" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>
            {picked === q.said ? 'Isso!' : 'Quase!'} Foi "{said}".
          </p>
          <p className="muted small" style={{ margin: 0 }}>
            Ouça a diferença:
          </p>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {(['a', 'b'] as const).map((side) => (
              <button key={side} type="button" className="btn btn-ghost" onClick={() => speak(q.pair[side])}>
                🔊 {q.pair[side]} <span className="muted small">({side === 'a' ? q.pair.aPt : q.pair.bPt})</span>
              </button>
            ))}
          </div>
          {group && <p className="tip" style={{ margin: 0 }}>💡 {group.tip}</p>}
          <button
            type="button"
            className="btn btn-primary btn-block"
            autoFocus
            onClick={() => {
              setI(i + 1);
              setPicked(null);
            }}
          >
            {i + 1 >= questions.length ? 'Ver resultado' : 'Próxima'}
          </button>
        </motion.div>
      )}
    </Shell>
  );
}

function Shell({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  return (
    <section className="screen" aria-label="Pares de pronúncia">
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Voltar">
          <IconArrowLeft />
        </button>
        <h1 className="page-title">Pares de pronúncia</h1>
        <span className="beta-tag">beta</span>
      </div>
      {children}
    </section>
  );
}
