import { useEffect, useLayoutEffect, useState } from 'react';
import { App } from './App';
import { Aurora } from './components/Aurora';
import { moduleById } from './data/modules';
import type { Appearance } from './lib/progress';
import { STORAGE_KEY } from './lib/progress';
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
  const active = moduleId ? moduleById(moduleId) : undefined;

  useLayoutEffect(() => {
    if (!active) window.scrollTo(0, 0);
  }, [active, saves]);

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
        {saves ? <Saves onBack={() => setSaves(false)} /> : <Hub onOpen={setModuleId} onSaves={() => setSaves(true)} />}
      </main>
    </>
  );
}
