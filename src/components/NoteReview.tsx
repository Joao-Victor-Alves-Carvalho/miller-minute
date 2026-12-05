import { useState } from 'react';
import type { Item } from '../data/types';
import { noteExcerpt } from '../lib/notes';
import { inTarget } from '../lib/subject';

export function NoteReview({ origin, text, used, onUse }: {
  origin: NonNullable<Item['noteOrigin']>;
  text: string | undefined;
  used: boolean;
  onUse: (example: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [example, setExample] = useState('');
  return (
    <div className="note-review">
      <div className="row">
        <strong>De onde veio</strong>
        <span className="beta-tag">beta</span>
      </div>
      {text && <blockquote className="note-source">{noteExcerpt(text)}</blockquote>}
      <small className="muted">Anotado em {new Date(origin.at).toLocaleDateString('pt-BR')}</small>
      {used ? <p role="status" className="small">Uso anotado hoje.</p> : editing ? (
        <form className="note-form" onSubmit={(event) => {
          event.preventDefault();
          onUse(example);
          setEditing(false);
        }}>
          <label htmlFor="note-use-example">Exemplo real{inTarget()} (opcional)</label>
          <textarea id="note-use-example" value={example} rows={2} onChange={(event) => setExample(event.target.value)} />
          <div className="row">
            <button type="submit" className="btn btn-primary">Registrar uso</button>
            <button className="btn btn-ghost" type="button" onClick={() => setEditing(false)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>✅ Usei hoje</button>
      )}
    </div>
  );
}
