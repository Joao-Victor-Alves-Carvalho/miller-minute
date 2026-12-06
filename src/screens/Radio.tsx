import { useEffect, useRef, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import type { Item } from '../data/types';
import { radioAnswer, waitForRecall } from '../lib/radio';
import { speakForRadio } from '../lib/speech';

type Phase = 'pronto' | 'pergunta' | 'pausa' | 'resposta' | 'entre' | 'parado' | 'fim' | 'sem-voz';

const statusText: Record<Phase, string> = {
  pronto: 'Ouça a pergunta, responda de cabeça e escute a resposta. O próximo cartão começa sozinho.',
  pergunta: 'Escute a pergunta.',
  pausa: 'Pense na resposta.',
  resposta: 'Escute a resposta e o exemplo.',
  entre: 'Confira se você lembrou.',
  parado: 'Em pausa. Ao continuar, você ouve a pergunta outra vez.',
  fim: 'Transmissão concluída.',
  'sem-voz': 'Não consegui tocar a fala. Confira as vozes baixadas e se há uma voz offline do idioma no celular.',
};

export function Radio({ due, audioPaused, onMiss, onBack }: {
  due: readonly Item[];
  audioPaused: boolean;
  onMiss: (itemId: string) => void;
  onBack: () => void;
}) {
  const [queue] = useState(() => [...due]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('pronto');
  const [misses, setMisses] = useState<ReadonlySet<string>>(new Set());
  const currentRun = useRef<AbortController | null>(null);
  const item = queue[index];
  const playing = phase === 'pergunta' || phase === 'pausa' || phase === 'resposta' || phase === 'entre';

  useEffect(() => () => currentRun.current?.abort(), []);

  function stop() {
    currentRun.current?.abort();
    currentRun.current = null;
  }

  function play(from: number) {
    stop();
    const run = new AbortController();
    currentRun.current = run;
    const { signal } = run;

    async function transmit() {
      for (let i = from; i < queue.length; i++) {
        const card = queue[i]!;
        setIndex(i);
        setPhase('pergunta');
        if (!await speakForRadio(card.pt, true, signal)) break;
        setPhase('pausa');
        if (!await waitForRecall(4200, signal)) return;
        setPhase('resposta');
        for (const part of radioAnswer(card)) {
          if (!await speakForRadio(part.text, part.devicePortuguese, signal, card.deviceVoice)) {
            if (!signal.aborted) setPhase('sem-voz');
            return;
          }
        }
        if (signal.aborted) return;
        setPhase('entre');
        if (!await waitForRecall(1700, signal)) return;
        if (i === queue.length - 1) {
          setIndex(queue.length);
          setPhase('fim');
          return;
        }
      }
      if (!signal.aborted) setPhase(from >= queue.length ? 'fim' : 'sem-voz');
    }

    void transmit();
  }

  function skip() {
    const next = index + 1;
    if (playing && next < queue.length) {
      play(next);
      return;
    }
    stop();
    setIndex(next);
    setPhase(next < queue.length ? 'parado' : 'fim');
  }

  return (
    <section className="screen" aria-label="Rádio Miller">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={() => { stop(); onBack(); }}>
          <IconArrowLeft />
        </button>
        <h1 className="page-title">Rádio Miller</h1>
      </div>
      <div className="settings-card glass">
        <p role="status" style={{ margin: 0 }}>
          {queue.length === 0 ? 'Sem cartões para revisar agora.' : audioPaused ? 'O áudio do módulo está pausado. Reative na tela inicial para ouvir a rádio.' : statusText[phase]}
        </p>
        {item && !audioPaused && (
          <button type="button" className="btn btn-primary btn-block" onClick={() => {
            if (playing) {
              stop();
              setPhase('parado');
            } else {
              play(index);
            }
          }}>
            {playing ? 'Pausar' : phase === 'pronto' ? 'Iniciar rádio' : 'Continuar'}
          </button>
        )}
      </div>
      {item && !audioPaused && phase !== 'pronto' && (
        <>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => play(index)}>Repetir</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={skip}>Pular</button>
          <button type="button" className="btn btn-ghost btn-block" disabled={misses.has(item.id)} onClick={() => {
            onMiss(item.id);
            setMisses((marked) => new Set([...marked, item.id]));
          }}>
            {misses.has(item.id) ? 'No caderno de erros' : 'Não lembrei'}
          </button>
        </>
      )}
    </section>
  );
}
