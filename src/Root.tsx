import { useEffect, useLayoutEffect, useState } from 'react';
import { App } from './App';
import { experimentEnabled } from './lib/beta';
import { appendNote, sharedNote } from './lib/notes';
import { takeSnapshot } from './lib/saves';
import { NoteCapture } from './components/NoteCapture';
import { Aurora } from './components/Aurora';
import { moduleById } from './data/modules';
import type { Appearance } from './lib/progress';
import { loadProgress, STORAGE_KEY } from './lib/progress';
import { applyAppearance, getAppearance, storeAppearance, watchSystemAppearance } from './lib/theme';
import { Hub } from './screens/Hub';
import { Saves } from './screens/Saves';

/**
 * Central de aprendizado: abre na galeria de módulos; cada módulo roda o mesmo motor (App)
 * com o conteúdo e o progresso da sua disciplina.
 */
export function Root() {
  const [moduleId, setModuleId] = useState<string | null>(null);
  const [saves, setSaves] = useState(false);
  const [appearance, setAppearance] = useState<Appearance>(() => getAppearance(STORAGE_KEY));
  const [capture, setCapture] = useState<string | null>(() =>
    experimentEnabled('notes') ? sharedNote(window.location.hash) : null,
  );
  const [captured, setCaptured] = useState(false);
  const active = moduleId ? moduleById(moduleId) : undefined;

  useLayoutEffect(() => {
    if (!active) window.scrollTo(0, 0);
  }, [active, saves]);

  useLayoutEffect(() => {
    if (sharedNote(window.location.hash) !== null) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const saveNote = (id: string, text: string) => {
    const module = moduleById(id);
    if (!module) return false;
    const progress = loadProgress(module.storageKey);
    try {
      const notes = appendNote(progress.notes, crypto.randomUUID(), text, Date.now());
      localStorage.setItem(module.storageKey, JSON.stringify({ ...progress, notes }));
    } catch {
      return false;
    }
    void takeSnapshot('ao salvar uma anotação');
    setCapture(null);
    setCaptured(true);
    return true;
  };

  // Claro/escuro vale para a central inteira. No "Automático", acompanha o celular.
  useEffect(() => {
    applyAppearance(appearance);
    if (appearance !== 'system') return;
    return watchSystemAppearance(() => applyAppearance('system'));
  }, [appearance]);

  const changeAppearance = (a: Appearance) => {
    storeAppearance(a);
    setAppearance(a);
  };

  if (active) {
    return <App key={active.id} module={active} onHub={() => setModuleId(null)} appearance={appearance} onAppearance={changeAppearance} />;
  }
  return (
    <>
      <Aurora mood="idle" />
      <main className="app">
        {saves ? <Saves onBack={() => setSaves(false)} /> : <Hub
          onOpen={(id) => { setCapture(null); setCaptured(false); setModuleId(id); }}
          onSaves={() => setSaves(true)}
          onCapture={experimentEnabled('notes') ? () => { setCaptured(false); setCapture(''); } : undefined}
          capture={capture !== null && <NoteCapture initial={capture} onSave={saveNote} onClose={() => setCapture(null)} />}
          captured={captured}
        />}
      </main>
    </>
  );
}
