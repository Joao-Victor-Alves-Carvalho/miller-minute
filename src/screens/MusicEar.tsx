import { useEffect, useRef, useState } from 'react';
import { IconArrowLeft, IconSpeaker } from '../components/Icons';
import { earOptions, musicEarExplanation, musicEarRound, musicEarTones, type EarStage } from '../lib/musicEar';
import { playPracticeTones } from '../lib/sfx';

export function MusicEar({ audioPaused, onBack }: { audioPaused: boolean; onBack: () => void }) {
  const [stage, setStage] = useState<EarStage>('intervalos');
  const [round, setRound] = useState(() => musicEarRound('intervalos', Math.random));
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const playing = useRef<AbortController | null>(null);
  const question = round[index];

  useEffect(() => () => playing.current?.abort(), []);

  function play() {
    if (!question) return;
    playing.current?.abort();
    const run = new AbortController();
    playing.current = run;
    setMessage('');
    void playPracticeTones(musicEarTones(question.notes, stage), run.signal).then((started) => {
      if (run.signal.aborted) return;
      if (started) setHeard(true);
      else setMessage('O som não tocou. Confira o volume e tente ouvir de novo.');
    });
  }

  function next() {
    playing.current?.abort();
    setPicked(null);
    setHeard(false);
    setMessage('');
    setIndex((current) => current + 1);
  }

  function restart(nextStage: EarStage) {
    setStage(nextStage);
    setRound(musicEarRound(nextStage, Math.random));
    setIndex(0);
  }

  return (
    <section className="screen" aria-label="Treino de ouvido">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={() => { playing.current?.abort(); onBack(); }}>
          <IconArrowLeft />
        </button>
        <h1 className="page-title">Treino de ouvido</h1>
      </div>
      {audioPaused ? (
        <p className="muted">O áudio está pausado. Reative na tela inicial para fazer o treino.</p>
      ) : question ? (
        <>
          <div className="settings-card glass">
            <p className="eyebrow">{stage === 'intervalos' ? 'Intervalos' : 'Acordes'} · {index + 1} de {round.length}</p>
            <p style={{ margin: 0 }}>{stage === 'intervalos' ? 'Ouça duas notas e escolha o intervalo.' : 'Ouça as notas juntas e identifique o acorde.'}</p>
            <button type="button" className="btn btn-primary btn-block" onClick={play}>
              <IconSpeaker /> {heard ? 'Ouvir de novo' : 'Ouvir'}
            </button>
            {message && <p role="status" className="muted">{message}</p>}
          </div>
          <div className="options">
            {earOptions(stage).map((option) => (
              <button type="button" className="option" key={option} disabled={!heard || picked !== null} onClick={() => setPicked(option)}>
                {option}
              </button>
            ))}
          </div>
          {picked !== null && (
            <div className="settings-card glass">
              <p role="status" style={{ margin: 0 }}>
                <strong>{picked === question.answer ? 'Você reconheceu: ' : 'Você ouviu: '}{question.answer.toLowerCase()}.</strong> {musicEarExplanation(question, stage)}
              </p>
              <button type="button" className="btn btn-primary btn-block" onClick={next}>
                {index === round.length - 1 ? 'Concluir rodada' : 'Próximo som'}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="settings-card glass">
          <p role="status">Rodada concluída.</p>
          <button type="button" className="btn btn-primary btn-block" onClick={() => restart(stage === 'intervalos' ? 'acordes' : 'intervalos')}>
            {stage === 'intervalos' ? 'Treinar acordes' : 'Voltar aos intervalos'}
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => restart(stage)}>Repetir rodada</button>
        </div>
      )}
    </section>
  );
}
