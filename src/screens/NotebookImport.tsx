import { useMemo, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import type { Pack } from '../data/types';
import { previewNotebook } from '../lib/notebookImport';
import type { Progress } from '../lib/progress';
import { inTarget } from '../lib/subject';

export function NotebookImport({ packs, progress, mineTitle, onImport, onBack }: {
  packs: readonly Pack[];
  progress: Progress;
  mineTitle: string;
  onImport: (text: string) => void;
  onBack: () => void;
}) {
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const preview = useMemo(() => previewNotebook(text, packs, progress), [text, packs, progress]);
  const ready = preview.filter((line) => line.status === 'ready').length;
  const duplicates = preview.filter((line) => line.status === 'duplicate').length;
  const invalid = preview.length - ready - duplicates;

  return (
    <>
      <div className="topbar">
        <button className="icon-btn" type="button" aria-label="Voltar" onClick={onBack}><IconArrowLeft /></button>
        <h1 className="page-title">Colar do caderno</h1>
        <span className="beta-tag">beta</span>
      </div>
      <form className="note-form glass" onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        onImport(text);
        setText('');
        setMessage(ready === 1 ? '1 cartão criado.' : `${ready} cartões criados.`);
      }}>
        <label htmlFor="notebook-paste">Frases do caderno</label>
        <p className="muted small" id="notebook-paste-format">
          Uma frase por linha. Escreva <strong>frase{inTarget()} = tradução</strong>. Também vale hífen com espaço dos dois lados ou tabulação.
        </p>
        <textarea id="notebook-paste" aria-describedby="notebook-paste-format" rows={7} value={text} onChange={(event) => {
          setText(event.target.value);
          setMessage('');
        }} />
        <div role="status">{message}</div>
        {preview.length > 0 && (
          <>
            <h2 className="eyebrow">Prévia</h2>
            <p className="muted small" style={{ margin: 0 }}>{ready} para criar · {duplicates} {duplicates === 1 ? 'repetida' : 'repetidas'} · {invalid} {invalid === 1 ? 'incompleta' : 'incompletas'}</p>
            <ol className="notebook-list">
              {preview.map((line) => (
                <li key={line.number}>
                  <strong>Linha {line.number} · {line.status === 'invalid' ? 'Sem separador ou com um lado vazio' : line.status === 'duplicate' ? 'Frase repetida' : 'Vai virar cartão'}</strong>
                  {line.status === 'invalid' ? <span>{line.raw}</span> : <>
                    <span>{line.en}</span>
                    <span className="muted small">{line.pt}</span>
                  </>}
                </li>
              ))}
            </ol>
            <button className="btn btn-primary" type="submit" disabled={!ready}>Criar {ready === 1 ? '1 cartão' : `${ready} cartões`} em {mineTitle}</button>
          </>
        )}
      </form>
    </>
  );
}
