import { useEffect, useState } from 'react';
import { App } from './App';
import { Aurora } from './components/Aurora';
import { moduleById } from './data/modules';
import type { Appearance } from './lib/progress';
import { STORAGE_KEY } from './lib/progress';
import { applyAppearance, getAppearance, storeAppearance, watchSystemAppearance } from './lib/theme';
import { Hub } from './screens/Hub';

/**
 * Central de aprendizado: abre na galeria de módulos; cada módulo roda o mesmo motor (App)
 * com o conteúdo e o progresso da sua disciplina.
 */
export function Root() {
  const [moduleId, setModuleId] = useState<string | null>(null);
  const [appearance, setAppearance] = useState<Appearance>(() => getAppearance(STORAGE_KEY));
  const active = moduleId ? moduleById(moduleId) : undefined;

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
        <Hub onOpen={setModuleId} />
      </main>
    </>
  );
}
