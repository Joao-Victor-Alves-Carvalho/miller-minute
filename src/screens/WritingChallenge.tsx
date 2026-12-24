import { useEffect, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import type { Item } from '../data/types';
import { nextWritingDay, saveWriting, usedWritingWords, writingForDay, type WritingDay } from '../lib/dailyWriting';
import type { Progress } from '../lib/progress';
import { dayKey } from '../lib/srs';
import { inTarget } from '../lib/subject';

export function WritingChallenge({ progress, items, updateProgress, embedded, onBack }: {
  progress: Progress;
  items: readonly Item[];
  updateProgress: (update: (progress: Progress) => Progress) => void;
  /** Dentro da tela Escrever: sem o cabeçalho próprio. */
  embedded?: boolean;
  onBack: () => void;
}) {
  const [now, setNow] = useState(Date.now);
  const day = dayKey(now);
  const entry = writingForDay(progress, items, now);

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setTimeout(refresh, Math.max(1, nextWritingDay(now) - Date.now() + 50));
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [now]);

  useEffect(() => {
    if (!progress.writing?.[day]) updateProgress((p) => saveWriting(p, day, entry));
  }, [day, entry, progress.writing, updateProgress]);

  return (
    <>
      {!embedded && <div className="topbar">
        <button className="icon-btn" type="button" aria-label="Voltar" onClick={onBack}><IconArrowLeft /></button>
        <h1 className="page-title">✍️ Desafio do dia</h1>
        <span className="beta-tag">beta</span>
      </div>}
      <WritingPage key={day} entry={entry}
        onChange={(changes) => updateProgress((p) => saveWriting(p, day, entry, changes))}
      />
    </>
  );
}

function WritingPage({ entry, onChange }: {
  entry: WritingDay;
  onChange: (changes: Partial<Pick<WritingDay, 'text' | 'notebook'>>) => void;
}) {
  const [editing, setEditing] = useState(false);
  const used = usedWritingWords(entry.text ?? '', entry.words);
  return (
    <section className="glass note-form">
      <h2 style={{ margin: 0 }}>{entry.topic}</h2>
      {entry.words.length > 0 && (
        <>
          <h3 className="eyebrow" style={{ margin: 0 }}>Tente usar</h3>
          <ul className="notebook-list writing-suggestions">
            {entry.words.map(({ en, pt }) => (
              <li key={en}><strong>{en}</strong><span className="small muted">{pt}</span></li>
            ))}
          </ul>
        </>
      )}
      <button type="button" className="btn btn-ghost" aria-pressed={!!entry.notebook} onClick={() => onChange({ notebook: !entry.notebook })}>Escrevi no caderno</button>
      {entry.notebook && <p role="status" className="small" style={{ margin: 0 }}>✅ Escrita no caderno registrada.</p>}
      {editing ? (
        <>
          <label htmlFor="writing-text">Seu texto{inTarget()}</label>
          <textarea id="writing-text" rows={7} value={entry.text ?? ''} onChange={(event) => onChange({ text: event.target.value })} />
          <p className="small muted" role="status" style={{ margin: 0 }}>
            {used.length ? `Você usou: ${used.map(({ en }) => en).join(' · ')}` : 'Seu texto é guardado conforme você escreve.'}
          </p>
          <button type="button" className="btn btn-primary" onClick={() => setEditing(false)}>Concluir por hoje</button>
        </>
      ) : (
        <>
          <button type="button" className="btn btn-primary" onClick={() => setEditing(true)}>{entry.text?.trim() ? 'Continuar meu texto' : 'Escrever aqui'}</button>
          {entry.text?.trim() && <p role="status" className="small" style={{ margin: 0 }}>✅ Texto guardado.</p>}
        </>
      )}
    </section>
  );
}
