import { useState } from 'react';
import { shownModules } from '../lib/shownModules';

import type { NoteKind } from '../lib/notes';

export function NoteCapture({ initial, allowNotes, phraseModules, onSave, onClose }: {
  initial: string;
  allowNotes: boolean;
  phraseModules: readonly string[];
  onSave: (moduleId: string, text: string, kind: NoteKind) => boolean;
  onClose: () => void;
}) {
  const [moduleId, setModuleId] = useState('ingles');
  const [kind, setKind] = useState<NoteKind>(allowNotes ? 'note' : 'phrase');
  const modules = shownModules();
  const available = kind === 'note' ? modules : modules.filter((module) => phraseModules.includes(module.id));
  const destination = available.find((module) => module.id === moduleId)?.id ?? available[0]?.id;
  const [text, setText] = useState(initial);
  const [error, setError] = useState(false);

  return (
    <form className="glass note-form" aria-label="Anotar" onSubmit={(event) => {
      event.preventDefault();
      if (destination && text.trim()) setError(!onSave(destination, text, kind));
    }}>
      {allowNotes && phraseModules.length > 0 && (
        <>
          <label htmlFor="capture-kind">Tipo de anotação</label>
          <select id="capture-kind" value={kind} onChange={(event) => setKind(event.target.value === 'phrase' ? 'phrase' : 'note')}>
            <option value="note">Anotação</option>
            <option value="phrase">Como se diz?</option>
          </select>
        </>
      )}
      <label htmlFor="capture-text">{kind === 'note' ? 'O que você quer anotar?' : 'O que você quis dizer em português?'}</label>
      <textarea id="capture-text" value={text} onChange={(event) => setText(event.target.value)} rows={4} required />
      <p className="muted small" style={{ margin: 0 }}>Fica nos seus aparelhos e, se você ativou, no seu servidor. Evite senhas e dados de clientes.</p>
      <label htmlFor="capture-module">Módulo</label>
      <select id="capture-module" value={destination} onChange={(event) => setModuleId(event.target.value)}>
        {available.map((module) => <option key={module.id} value={module.id}>{module.area}</option>)}
      </select>
      {error && <p role="alert">Não foi possível salvar. O texto continua aqui para você tentar de novo.</p>}
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={!text.trim() || !destination}>{kind === 'note' ? 'Salvar anotação' : 'Guardar na fila'}</button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
      </div>
    </form>
  );
}
