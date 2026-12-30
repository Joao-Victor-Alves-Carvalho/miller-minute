import { useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { ModuleIcon } from '../components/ModuleIcon';
import { modules } from '../data/modules';
import { setModuleShown, shownModules } from '../lib/shownModules';

/** Central → Escolher módulos: o que aparece na tela inicial. Esconder não apaga nada. */
export function ModulePicker({ onBack, onOpen }: { onBack: () => void; onOpen: (id: string) => void }) {
  const [shown, setShown] = useState(() => new Set(shownModules().map((m) => m.id)));
  const [msg, setMsg] = useState('');

  const toggle = (id: string) => {
    const ok = setModuleShown(id, !shown.has(id));
    setMsg(ok ? '' : 'Deixe pelo menos um módulo na tela inicial.');
    setShown(new Set(shownModules().map((m) => m.id)));
  };

  return (
    <section className="screen" aria-label="Escolher módulos">
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Voltar">
          <IconArrowLeft />
        </button>
        <h1 className="page-title">Escolher módulos</h1>
      </div>
      <p className="muted" style={{ margin: 0 }}>
        Ligue os que você quer na tela inicial deste aparelho. Os desligados guardam o conteúdo e o seu progresso, e você ainda pode abri-los por aqui.
      </p>
      <p className="small" role="status" style={{ margin: 0 }}>{msg}</p>
      <ul className="module-picker">
        {modules.map((m) => (
          <li key={m.id} className="glass">
            <ModuleIcon module={m} size={40} />
            <span className="texts">
              <strong>{m.area}</strong>
              {shown.has(m.id)
                ? <span className="muted small">{m.name}</span>
                : <button type="button" className="link-btn" onClick={() => onOpen(m.id)} aria-label={`Abrir ${m.area}`}>Abrir</button>}
            </span>
            <button type="button" className="switch" role="switch" aria-checked={shown.has(m.id)} aria-label={`${m.area} na tela inicial`} onClick={() => toggle(m.id)}>
              <span className="track" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
