import { useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { memoryEnabled } from '../lib/beta';
import { nextNote, newNotes, noteCards, type Note, type NoteDraft } from '../lib/notes';

const models = [
  { id: 'qa', label: 'Pergunta e resposta', front: 'Pergunta', back: 'Resposta' },
  { id: 'definition', label: 'Definição', front: 'Termo', back: 'Definição com as suas palavras' },
  { id: 'steps', label: 'Passo a passo', front: 'Nome do procedimento', back: 'Passos na ordem, um por linha' },
  { id: 'why', label: 'Por quê', front: 'Sua pergunta de por quê', back: 'Explique a razão' },
] as const;

export function NotesInbox({ notes, first, mineTitle, onProcess, onArchive, onBack }: {
  notes: readonly Note[] | undefined;
  /** Anotação que abre primeiro (veio da biblioteca). */
  first?: string;
  mineTitle: string;
  onProcess: (id: string, draft: NoteDraft) => void;
  onArchive: (id: string) => void;
  onBack: () => void;
}) {
  const [later, setLater] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const note = nextNote(notes, later, 'note', first);
  const pending = newNotes(notes).length;

  return (
    <>
      <div className="topbar">
        <button className="icon-btn" type="button" aria-label="Voltar" onClick={onBack}><IconArrowLeft /></button>
        <h1 className="page-title">📥 Caixa de entrada</h1>
        <span className="beta-tag">beta</span>
      </div>
      <p className="muted">Uma ideia por cartão, com as suas palavras.</p>
      <div role="status">{message}</div>
      {note ? (
        <NoteEditor key={note.id} note={note} mineTitle={mineTitle}
          onSave={(draft) => {
            const count = noteCards(note, draft).length;
            onProcess(note.id, draft);
            setMessage(count === 1 ? 'Cartão criado.' : `${count} cartões criados.`);
          }}
          onArchive={() => { onArchive(note.id); setMessage('Anotação arquivada.'); }}
          onLater={() => { setLater([...later, note.id]); setMessage('Deixada para depois.'); }}
        />
      ) : pending > 0 ? (
        <button type="button" className="btn btn-ghost" onClick={() => { setLater([]); setMessage(''); }}>Ver anotações deixadas para depois</button>
      ) : <p className="muted">Caixa de entrada vazia.</p>}
    </>
  );
}

function NoteEditor({ note, mineTitle, onSave, onArchive, onLater }: {
  note: Note;
  mineTitle: string;
  onSave: (draft: NoteDraft) => void;
  onArchive: () => void;
  onLater: () => void;
}) {
  const [model, setModel] = useState<(typeof models)[number]>(models[0]);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [toPalace, setToPalace] = useState(false);
  const [places, setPlaces] = useState('');
  const draft: NoteDraft = model.id === 'steps'
    ? { model: 'steps', front, steps: back, toPalace: memoryEnabled() && toPalace, places }
    : { model: model.id, front, back };
  const count = noteCards(note, draft).length;
  return (
    <form className="note-form glass" onSubmit={(event) => {
      event.preventDefault();
      if (count > 0) onSave(draft);
    }}>
      <blockquote className="note-source">{note.text}</blockquote>
      <label htmlFor="note-model">Modelo</label>
      <select id="note-model" value={model.id} onChange={(event) => {
        const selected = models.find(({ id }) => id === event.target.value);
        if (selected) setModel(selected);
      }}>
        {models.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
      <label htmlFor="note-front">{model.front}</label>
      <input id="note-front" required value={front} onChange={(event) => setFront(event.target.value)} />
      <label htmlFor="note-back">{model.back}</label>
      <textarea id="note-back" required rows={4} value={back} onChange={(event) => setBack(event.target.value)} />
      {model.id === 'steps' && memoryEnabled() && (
        <>
          <label><input type="checkbox" checked={toPalace} onChange={(event) => setToPalace(event.target.checked)} /> Adicionar ao palácio da memória</label>
          {toPalace && <>
            <label htmlFor="note-places">Lugares na ordem, um por linha (opcional)</label>
            <textarea id="note-places" rows={3} value={places} onChange={(event) => setPlaces(event.target.value)} />
          </>}
        </>
      )}
      <button type="submit" className="btn btn-primary" disabled={count === 0}>Criar em {mineTitle}</button>
      <div className="row">
        <button type="button" className="btn btn-ghost" onClick={onArchive}>Arquivar</button>
        <button type="button" className="btn btn-ghost" onClick={onLater}>Depois</button>
      </div>
    </form>
  );
}
