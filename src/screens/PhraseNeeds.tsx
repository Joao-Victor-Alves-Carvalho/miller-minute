import { useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { newNotes, nextNote, type Note } from '../lib/notes';
import { similarPhrases } from '../lib/phraseNeeds';
import type { PhrasePair } from '../lib/phraseText';
import { inTarget } from '../lib/subject';

export function PhraseNeeds({ notes, first, sources, mineTitle, startCapture, onCapture, onResolve, onDiscard, onBack }: {
  notes: readonly Note[] | undefined;
  first?: string;
  sources: readonly PhrasePair[];
  mineTitle: string;
  startCapture?: boolean;
  onCapture: (text: string) => void;
  onResolve: (id: string, text: string) => boolean;
  onDiscard: (id: string) => void;
  onBack: () => void;
}) {
  const [later, setLater] = useState<string[]>([]);
  const [capturing, setCapturing] = useState(startCapture ?? newNotes(notes, 'phrase').length === 0);
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const pending = newNotes(notes, 'phrase');
  const next = nextNote(notes, later, 'phrase', first);
  return (
    <>
      <div className="topbar">
        <button className="icon-btn" type="button" aria-label="Voltar" onClick={onBack}><IconArrowLeft /></button>
        <h1 className="page-title">Procurar como se diz</h1>
        <span className="beta-tag">beta</span>
      </div>
      <div role="status">{message}</div>
      {capturing ? (
        <form className="note-form glass" onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          onCapture(text);
          setText('');
          setCapturing(false);
          setMessage('Frase enviada para a fila.');
        }}>
          <label htmlFor="need-capture">O que você quis dizer em português?</label>
          <textarea id="need-capture" rows={3} required value={text} onChange={(event) => setText(event.target.value)} />
          <p className="small muted" style={{ margin: 0 }}>Fica nos seus aparelhos e, se você ativou, no seu servidor. Evite senhas e dados de clientes.</p>
          <div className="row">
            <button className="btn btn-primary" type="submit" disabled={!text.trim()}>Guardar na fila</button>
            <button className="btn btn-ghost" type="button" onClick={() => setCapturing(false)}>Cancelar</button>
          </div>
        </form>
      ) : <button type="button" className="btn btn-ghost" onClick={() => setCapturing(true)}>＋ Como se diz?</button>}
      {next ? (
        <PhraseAnswer key={next.id} note={next} sources={sources} mineTitle={mineTitle}
          onSave={(answer) => {
            if (!onResolve(next.id, answer)) return false;
            setMessage(`Frase guardada em ${mineTitle}.`);
            return true;
          }}
          onLater={() => { setLater([...later, next.id]); setMessage('Deixada para depois.'); }}
          onDiscard={() => { onDiscard(next.id); setMessage('Frase retirada da fila.'); }}
        />
      ) : pending.length > 0 ? (
        <button type="button" className="btn btn-ghost" onClick={() => { setLater([]); setMessage(''); }}>Ver frases deixadas para depois</button>
      ) : <p className="muted">Nenhuma frase procurando tradução.</p>}
    </>
  );
}

function PhraseAnswer({ note, sources, mineTitle, onSave, onLater, onDiscard }: {
  note: Note;
  sources: readonly PhrasePair[];
  mineTitle: string;
  onSave: (text: string) => boolean;
  onLater: () => void;
  onDiscard: () => void;
}) {
  const [answer, setAnswer] = useState('');
  const [conflict, setConflict] = useState(false);
  const suggestions = similarPhrases(note.text, sources);
  return (
    <form className="note-form glass" onSubmit={(event) => {
      event.preventDefault();
      if (answer.trim()) setConflict(!onSave(answer));
    }}>
      <blockquote className="note-source">{note.text}</blockquote>
      {suggestions.length > 0 ? (
        <details open>
          <summary>Frases parecidas do módulo</summary>
          <ul className="notebook-list">
            {suggestions.map(({ en, pt }) => (
              <li key={en}>
                <strong>{en}</strong>
                <span className="muted small">{pt}</span>
                <button type="button" className="link-btn" onClick={() => setAnswer(en)}>Usar esta frase</button>
              </li>
            ))}
          </ul>
        </details>
      ) : <p className="muted small">Nenhuma frase parecida no conteúdo deste módulo.</p>}
      <label htmlFor="need-answer">Sua versão{inTarget()}</label>
      <textarea id="need-answer" rows={3} required value={answer} onChange={(event) => setAnswer(event.target.value)} />
      {conflict && <p role="alert">Já existe um cartão com essa frente. Ajuste a frase para guardar sua tradução.</p>}
      <button className="btn btn-primary" type="submit" disabled={!answer.trim()}>Salvar em {mineTitle}</button>
      <div className="row">
        <button className="btn btn-ghost" type="button" onClick={onLater}>Depois</button>
        <button className="btn btn-ghost" type="button" onClick={onDiscard}>Descartar</button>
      </div>
    </form>
  );
}
