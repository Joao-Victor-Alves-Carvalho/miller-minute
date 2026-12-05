import { useState } from 'react';
import { modules } from '../data/modules';

export function NoteCapture({ initial, onSave, onClose }: {
  initial: string;
  onSave: (moduleId: string, text: string) => boolean;
  onClose: () => void;
}) {
  const [moduleId, setModuleId] = useState('trabalho');
  const [text, setText] = useState(initial);
  const [error, setError] = useState(false);

  return (
    <form className="glass note-form" aria-label="Anotar" onSubmit={(event) => {
      event.preventDefault();
      if (text.trim()) setError(!onSave(moduleId, text));
    }}>
      <label htmlFor="capture-text">O que você quer anotar?</label>
      <textarea id="capture-text" value={text} onChange={(event) => setText(event.target.value)} rows={4} required />
      <p className="muted small" style={{ margin: 0 }}>Fica só no seu celular. Evite senhas e dados de clientes.</p>
      <label htmlFor="capture-module">Módulo</label>
      <select id="capture-module" value={moduleId} onChange={(event) => setModuleId(event.target.value)}>
        {modules.map((module) => <option key={module.id} value={module.id}>{module.area}</option>)}
      </select>
      {error && <p role="alert">Não foi possível salvar. O texto continua aqui para você tentar de novo.</p>}
      <div className="row">
        <button type="submit" className="btn btn-primary" disabled={!text.trim()}>Salvar anotação</button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancelar</button>
      </div>
    </form>
  );
}
