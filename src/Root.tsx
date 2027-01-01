import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { App } from './App';
import { experimentEnabled } from './lib/beta';
import { deviceStorage, updateStoredProgress } from './lib/progressStore';
import { appendNote, sharedNote, type NoteKind } from './lib/notes';
import { takeSnapshot } from './lib/saves';
import { NoteCapture } from './components/NoteCapture';
import { moduleById } from './data/modules';
import { shownModules } from './lib/shownModules';
import type { Appearance } from './lib/progress';
import { STORAGE_KEY } from './lib/progress';
import { applyAppearance, getAppearance, storeAppearance, watchSystemAppearance } from './lib/theme';
import { Hub } from './screens/Hub';
import { ModulePicker } from './screens/ModulePicker';
import { Saves } from './screens/Saves';
import { MIXED_BLOCK } from './lib/mixed';
import type { ContentScreen } from './lib/contentScreen';
import { parseLink, type LinkTarget } from './lib/links';
import { emptyView, Library, type LibraryView } from './screens/Library';
import { onSync, setModuleOpen } from './lib/sync';

/**
 * Central de aprendizado: abre na galeria de módulos; cada módulo roda o mesmo motor (App)
 * com o conteúdo e o progresso da sua disciplina.
 */
export function Root() {
  const [moduleId, setModule] = useState<string | null>(null);
  const setModuleId = (id: string | null) => {
    // Antes de o App ler o progresso: com um módulo aberto, a sincronização só envia.
    if (id !== null) setModuleOpen(true);
    setModule(id);
  };
  // Chegou progresso do outro aparelho: a central lê tudo de novo.
  const [synced, setSynced] = useState(0);
  useEffect(() => onSync((applied) => { if (applied) setSynced((n) => n + 1); }), []);
  useEffect(() => {
    // Depois que o App saiu (e gravou o que faltava).
    if (moduleId === null) setModuleOpen(false);
  }, [moduleId]);
  const [saves, setSaves] = useState(false);
  // Biblioteca (busca, guardados e fichas). Fica guardada enquanto um conteúdo está aberto no módulo.
  const [library, setLibrary] = useState<LibraryView | null>(null);
  const [opening, setOpening] = useState<ContentScreen | undefined>();
  const [link, setLink] = useState<LinkTarget | null>(null);
  const [choosing, setChoosing] = useState(false);
  // Outra aba gravou: a central mostra os números novos (sem fechar a tela de salvamentos).
  const resting = moduleId === null && !saves;
  useEffect(() => {
    if (!resting) return;
    const onStorage = () => setSynced((n) => n + 1);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [resting]);
  // Viagem mista: fila de módulos e em qual estamos.
  const [chain, setChain] = useState<{ queue: string[]; i: number } | null>(null);
  const [appearance, setAppearance] = useState<Appearance>(() => getAppearance(STORAGE_KEY));
  const [capture, setCapture] = useState<string | null>(() =>
    experimentEnabled('notes') ? sharedNote(window.location.hash) : null,
  );
  const [captured, setCaptured] = useState<string | null>(null);
  const allowNotes = experimentEnabled('notes');
  const phraseModules = experimentEnabled('phrase-needs')
    ? shownModules().filter((module) => module.features.includes('phrase-needs')).map((module) => module.id)
    : [];
  const active = moduleId ? moduleById(moduleId) : undefined;

  useLayoutEffect(() => {
    if (!active) window.scrollTo(0, 0);
  }, [active, saves, choosing, library === null]);

  const showLink = (target: LinkTarget) => {
    setLink(null);
    setChain(null);
    setOpening(undefined);
    setModuleId(null);
    setSaves(false);
    setChoosing(false);
    setLibrary(emptyView('busca', [target]));
  };

  // Endereço interno (#nota=…, #cartao=…): ao abrir o aplicativo e com ele já aberto.
  const busy = useRef(false);
  busy.current = active !== undefined || capture !== null;
  useLayoutEffect(() => {
    const read = () => {
      const { hash, pathname, search } = window.location;
      const target = parseLink(hash);
      if (target === null && sharedNote(hash) === null) return;
      // Lido uma vez: recarregar não abre de novo, e o endereço não fica no histórico.
      window.history.replaceState(null, '', pathname + search);
      if (target === null) return;
      // No meio de um estudo ou de uma anotação, pergunta antes de trocar de tela.
      if (busy.current) setLink(target);
      else showLink(target);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);

  const openContent = (id: string, screen: ContentScreen) => {
    setOpening(screen);
    setModuleId(id);
  };
  const linkBanner = link && (
    <div className="link-banner glass" role="group" aria-label="Link recebido">
      <p role="alert" style={{ margin: 0 }}><strong>Abrir o link recebido?</strong> O que você ainda não salvou nesta tela se perde.</p>
      <div className="library-actions">
        <button type="button" className="btn btn-primary" onClick={() => { setCapture(null); showLink(link); }}>Abrir</button>
        <button type="button" className="btn btn-ghost" onClick={() => setLink(null)}>Agora não</button>
      </div>
    </div>
  );

  const saveNote = (id: string, text: string, kind: NoteKind) => {
    const module = moduleById(id);
    if (!module || (kind === 'phrase' && !phraseModules.includes(id))) return false;
    const noteId = crypto.randomUUID();
    const at = Date.now();
    if (!updateStoredProgress(module.storageKey, deviceStorage, (p) => ({ ...p, notes: appendNote(p.notes, noteId, text, at, kind) }))) return false;
    void takeSnapshot('ao salvar uma anotação');
    setCapture(null);
    setCaptured(kind === 'note' ? 'Anotação salva.' : 'Frase enviada para a fila.');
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
    const nextId = chain ? chain.queue[chain.i + 1] : undefined;
    const mixed = chain
      ? {
          block: MIXED_BLOCK,
          nextLabel: nextId ? `Próximo planeta: ${moduleById(nextId)?.area ?? ''}` : 'Fim da viagem mista',
          onNext: () => {
            if (nextId) {
              setChain({ queue: chain.queue, i: chain.i + 1 });
              setModuleId(nextId);
            } else {
              setChain(null);
              setModuleId(null);
            }
          },
          onExit: () => setChain(null),
        }
      : undefined;
    return (
      <>
      {linkBanner}
      <App
        key={`${active.id}-${chain?.i ?? 'solo'}`}
        module={active}
        initial={opening}
        onHub={() => {
          setChain(null);
          setOpening(undefined);
          setModuleId(null);
        }}
        appearance={appearance}
        onAppearance={changeAppearance}
        mixed={mixed}
      />
      </>
    );
  }
  return (
    <>
      {linkBanner}
      <main className="app">
        {library ? <Library key={synced} view={library} onView={setLibrary} onOpen={openContent} onBack={() => setLibrary(null)} /> : choosing ? <ModulePicker onBack={() => setChoosing(false)} onOpen={setModuleId} /> : saves ? <Saves key={synced} onBack={() => setSaves(false)} /> : <Hub
          synced={synced}
          onOpen={(id) => { setCapture(null); setCaptured(null); setModuleId(id); }}
          onSaves={() => setSaves(true)}
          onLibrary={(tab) => { setCaptured(null); setLibrary(emptyView(tab)); }}
          onModules={() => setChoosing(true)}
          onMixed={(queue) => {
            setChain({ queue, i: 0 });
            setModuleId(queue[0] ?? null);
          }}
          onCapture={allowNotes || phraseModules.length > 0 ? () => { setCaptured(null); setCapture(''); } : undefined}
          showNotes={allowNotes}
          showPhrases={phraseModules.length > 0}
          capture={capture !== null && <NoteCapture initial={capture} allowNotes={allowNotes} phraseModules={phraseModules} onSave={saveNote} onClose={() => setCapture(null)} />}
          captured={captured}
        />}
      </main>
    </>
  );
}
