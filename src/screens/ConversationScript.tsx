import { useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { SpeakButton } from '../components/SpeakButton';
import type { ScriptRole } from '../data/conversationScripts';
import type { ScriptLine } from '../lib/conversationScript';
import { inTarget } from '../lib/subject';
import { RepeatLine } from './RepeatLine';

export function ConversationScript({ lines, audio, microphone, onMissing, onBack }: {
  lines: readonly ScriptLine[];
  audio: boolean;
  microphone: boolean;
  onMissing?: () => void;
  onBack: () => void;
}) {
  const [practice, setPractice] = useState<ScriptRole | null>(null);
  const chosen = lines.find((line) => line.id === practice);

  return (
    <>
      <div className="topbar">
        <button className="icon-btn" type="button" aria-label="Voltar" onClick={chosen ? () => setPractice(null) : onBack}><IconArrowLeft /></button>
        <h1 className="page-title">Preparar roteiro</h1>
        <span className="beta-tag">beta</span>
      </div>
      {chosen ? (
        <RepeatLine key={chosen.id} text={chosen.en} audio={audio} microphone={microphone}
          onBack={() => setPractice(null)} backLabel="Voltar ao roteiro"
        />
      ) : (
        <>
          <p className="muted" style={{ margin: 0 }}>Ensaie cinco frases{inTarget()} e adapte os detalhes ao seu jeito de falar.</p>
          <ol className="notebook-list script-lines">
            {lines.map((line) => (
              <li key={line.id} className="glass note-form">
                <div className="row script-line-title">
                  <h2>{line.title}</h2>
                  {audio && <SpeakButton text={line.en} size="small" />}
                </div>
                <strong>{line.en}</strong>
                <span className="muted small">{line.pt}</span>
                <span className="muted small">{line.source}</span>
                <button type="button" className="btn btn-ghost" onClick={() => setPractice(line.id)}>Repetir em voz alta</button>
              </li>
            ))}
          </ol>
          {onMissing && <button type="button" className="btn btn-ghost" onClick={onMissing}>O que faltou dizer?</button>}
        </>
      )}
    </>
  );
}
