import { useEffect, useRef, useState } from 'react';
import { compareWords } from '../lib/compare';
import { listen, type Listening } from '../lib/listen';
import { speak, stopSpeaking } from '../lib/speech';

export function RepeatLine({ text, audio = true, microphone, onBack, backLabel = 'Voltar à conversa' }: {
  text: string;
  audio?: boolean;
  microphone: boolean;
  onBack: () => void;
  backLabel?: string;
}) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const [heard, setHeard] = useState<{ transcript: string; words: ReturnType<typeof compareWords>['words'] } | null>(null);
  const recognition = useRef<Listening | null>(null);
  const replay = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    replay.current?.focus({ preventScroll: true });
    if (audio) speak(text);
    return () => {
      const session = recognition.current;
      recognition.current = null;
      session?.stop();
      stopSpeaking();
    };
  }, [audio, text]);

  function record() {
    if (recognition.current) return;
    stopSpeaking();
    setHeard(null);
    setMessage('');
    setListening(true);
    const session = listen(9000);
    recognition.current = session;
    void session.result.then((alternatives) => {
      if (recognition.current !== session) return;
      const best = alternatives.map((transcript) => ({ transcript, ...compareWords(text, transcript) }))
        .sort((a, b) => b.score - a.score)[0];
      if (best) setHeard(best);
      else setMessage('Não ouvi uma frase. Tente de novo ou repita sem o microfone.');
    }).catch(() => {
      if (recognition.current === session) setMessage('O microfone está indisponível. Você pode ouvir e repetir em voz alta.');
    }).finally(() => {
      if (recognition.current !== session) return;
      recognition.current = null;
      setListening(false);
    });
  }

  return (
    <section className="repeat-line" aria-label="Ouvir e repetir">
      <p className="eyebrow">Ouvir e repetir · beta</p>
      <p>{text}</p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {audio && <button ref={replay} type="button" className="btn btn-ghost" disabled={listening} onClick={() => speak(text)}>Ouvir de novo</button>}
        {microphone && (
          <button type="button" className="btn btn-primary" disabled={listening} onClick={record}>
            {listening ? 'Ouvindo…' : 'Repetir no microfone'}
          </button>
        )}
      </div>
      {!microphone && <p className="muted">{audio ? 'Ouça a gravação e repita em voz alta no seu ritmo.' : 'Leia a frase e repita em voz alta no seu ritmo.'}</p>}
      {message && <p role="status" className="muted">{message}</p>}
      {heard && (
        <div role="status">
          <p className="word-check">
            {heard.words.map(({ word, ok }, i) => (
              <span key={i} className={ok ? 'ok' : 'miss'}>{word}<span className="sr-only"> {ok ? 'reconhecida' : 'tente de novo'}</span></span>
            ))}
          </p>
          <p className="muted small">O microfone entendeu: “{heard.transcript}”</p>
        </div>
      )}
      <button type="button" className="btn btn-ghost btn-block" onClick={onBack}>{backLabel}</button>
    </section>
  );
}
