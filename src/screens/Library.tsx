import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { moduleById, modules } from '../data/modules';
import { contentScreen, type ContentScreen } from '../lib/contentScreen';
import { buildLibrary, findEntry, KIND_LABELS, relationsOf, searchLibrary, urlOf, type Entry, type Hit, type SearchFilter } from '../lib/library';
import { CONTENT_KINDS, linksIn, sameRef, type ContentKind, type ContentRef, type LinkTarget } from '../lib/links';
import { loadProgress } from '../lib/progress';
import { deviceStorage, updateStoredProgress } from '../lib/progressStore';
import { isSaved, savedRefs, setSaved } from '../lib/saved';
import { shownModules } from '../lib/shownModules';

export interface LibraryView {
  tab: 'busca' | 'guardados';
  query: string;
  filter: SearchFilter;
  /** Fichas abertas, a de cima por último. */
  trail: LinkTarget[];
}

export const emptyView = (tab: LibraryView['tab'], trail: LinkTarget[] = []): LibraryView => ({ tab, query: '', filter: {}, trail });

const PAGE = 5;
const readAll = () => modules.map((module) => ({ module, progress: loadProgress(module.storageKey) }));
const keyOf = (ref: LinkTarget) => `${ref.kind}/${ref.module ?? ''}/${ref.id}`;
const areaOf = (id: string) => moduleById(id)?.area ?? id;

/** Biblioteca: pesquisa, guardados e a ficha de cada conteúdo. Tudo no aparelho, sem internet. */
export function Library({ view, onView, onOpen, onBack }: {
  view: LibraryView;
  onView: (view: LibraryView) => void;
  onOpen: (module: string, screen: ContentScreen) => void;
  onBack: () => void;
}) {
  const [data, setData] = useState(readAll);
  const [message, setMessage] = useState('');
  const library = useMemo(() => buildLibrary(data), [data]);
  const heading = useRef<HTMLHeadingElement>(null);
  const top = view.trail.at(-1);
  const entry = top && findEntry(library, top);
  const place = top ? keyOf(top) : view.tab;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    setMessage('');
    if (top) heading.current?.focus({ preventScroll: true });
  }, [place]);

  const open = (ref: LinkTarget) => onView({ ...view, trail: [...view.trail, ref] });
  const back = top ? () => onView({ ...view, trail: view.trail.slice(0, -1) }) : onBack;
  const progressOf = (id: string) => data.find((d) => d.module.id === id)?.progress;
  const mark = (ref: ContentRef, on: boolean) => {
    const module = moduleById(ref.module);
    const ok = !!module && updateStoredProgress(module.storageKey, deviceStorage, (p) => setSaved(p, ref, on, Date.now()));
    setMessage(ok ? (on ? 'Guardado para rever.' : 'Tirado dos guardados.') : 'Não foi possível salvar agora. Nada foi alterado.');
    setData(readAll());
  };
  const saved = data.flatMap(({ module, progress }) => savedRefs(module.id, progress)).sort((a, b) => a.at - b.at);

  return (
    <section className="screen" aria-label="Biblioteca">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={back}><IconArrowLeft /></button>
        <h1 className="page-title library-title" tabIndex={-1} ref={heading}>{top ? entry?.title ?? 'Conteúdo não encontrado' : view.tab === 'busca' ? 'Buscar' : 'Guardados'}</h1>
      </div>

      {!top && (
        <div className="library-tabs" role="group" aria-label="Biblioteca">
          {(['busca', 'guardados'] as const).map((tab) => (
            <button key={tab} type="button" className={`chip${view.tab === tab ? ' on' : ''}`} aria-pressed={view.tab === tab} onClick={() => onView({ ...view, tab })}>
              {tab === 'busca' ? 'Buscar' : `Guardados${saved.length ? ` (${saved.length})` : ''}`}
            </button>
          ))}
        </div>
      )}

      {top && !entry && (
        <p className="muted" style={{ margin: 0 }}>
          Este conteúdo não está neste aparelho. Ele pode ter sido apagado, ou estar só no aparelho em que foi criado.
        </p>
      )}
      {entry && (
        <Details
          key={place}
          entry={entry}
          saved={!!progressOf(entry.ref.module) && isSaved(progressOf(entry.ref.module) as NonNullable<ReturnType<typeof progressOf>>, entry.ref)}
          screen={screenOf(entry, data)}
          relations={relationsOf(library, entry, data)}
          onSave={(on) => mark(entry.ref, on)}
          onRef={open}
          onOpen={(screen) => onOpen(entry.ref.module, screen)}
        />
      )}
      {!top && view.tab === 'busca' && <Search library={library} view={view} onView={onView} onRef={open} />}
      {!top && view.tab === 'guardados' && (
        saved.length === 0
          ? <p className="muted">Nada guardado ainda. Busque um conteúdo, abra a ficha e toque em “Guardar para rever”.</p>
          : (
            <>
              <p className="muted" style={{ margin: 0 }}>Tente lembrar antes de abrir a resposta. Guardar não muda a revisão espaçada.</p>
              <ul className="library-list">
                {saved.map((ref) => {
                  const found = library.entries.find((e) => sameRef(e.ref, ref));
                  return <SavedRow key={keyOf(ref)} module={ref.module} kind={ref.kind} entry={found} onRef={() => open(ref)} onDone={() => mark(ref, false)} />;
                })}
              </ul>
            </>
          )
      )}
      <p className="small" role="status" style={{ margin: 0 }}>{message}</p>
    </section>
  );
}

function screenOf(entry: Entry, data: ReturnType<typeof readAll>): ContentScreen | null {
  const owner = data.find((d) => d.module.id === entry.ref.module);
  return owner && !entry.locked ? contentScreen(entry.ref, entry.title, owner.module, owner.progress, Date.now()) : null;
}

function Search({ library, view, onView, onRef }: {
  library: ReturnType<typeof buildLibrary>;
  view: LibraryView;
  onView: (view: LibraryView) => void;
  onRef: (ref: LinkTarget) => void;
}) {
  const [all, setAll] = useState<readonly string[]>([]);
  const { query, filter } = view;
  const typed = useDeferredValue(query);
  const shown = shownModules();
  const hidden = useMemo(() => new Set(modules.filter((m) => !shown.includes(m)).map((m) => m.id)), [shown.length]);
  const groups = useMemo(() => searchLibrary(library, typed, { ...filter, hidden }), [library, typed, filter, hidden]);
  const total = groups.reduce((n, g) => n + g.kinds.reduce((m, k) => m + k.hits.length, 0), 0);
  const change = (next: SearchFilter) => onView({ ...view, filter: next });
  const enough = typed.trim().length >= 2;
  return (
    <>
      <input className="type-input search" type="search" autoFocus={!query} enterKeyHint="search" placeholder="Palavra, anotação, história…" aria-label="Buscar na biblioteca" value={query} onChange={(e) => onView({ ...view, query: e.target.value })} />
      <div className="library-filters">
        <label>Módulo
          <select value={filter.module ?? ''} onChange={(e) => change({ ...filter, module: e.target.value || undefined })}>
            <option value="">Todos</option>
            {modules.map((m) => <option key={m.id} value={m.id}>{m.area}</option>)}
          </select>
        </label>
        <label>Tipo
          <select value={filter.kind ?? ''} onChange={(e) => change({ ...filter, kind: (e.target.value || undefined) as ContentKind | undefined })}>
            <option value="">Todos</option>
            {CONTENT_KINDS.map((k) => <option key={k} value={k}>{KIND_LABELS[k].many}</option>)}
          </select>
        </label>
        <button type="button" className={`chip${filter.own ? ' on' : ''}`} aria-pressed={!!filter.own} onClick={() => change({ ...filter, own: !filter.own || undefined })}>Só o que é meu</button>
      </div>
      <p className="muted small" role="status" style={{ margin: 0 }}>
        {!enough ? 'Digite pelo menos 2 letras. Acentos não importam.' : total === 0 ? 'Nada encontrado. Tente outra palavra ou tire os filtros.' : `${total} ${total === 1 ? 'resultado' : 'resultados'}`}
      </p>
      {groups.map((group) => (
        <section key={group.module} className="library-group" aria-label={areaOf(group.module)}>
          <h2>{areaOf(group.module)}</h2>
          {group.kinds.map(({ kind, hits }) => {
            const id = `${group.module}/${kind}`;
            const open = all.includes(id);
            return (
              <div key={kind}>
                <h3 className="eyebrow">{KIND_LABELS[kind].many} ({hits.length})</h3>
                <ul className="library-list">
                  {(open ? hits : hits.slice(0, PAGE)).map((hit) => <li key={keyOf(hit.entry.ref)}><Row hit={hit} onRef={onRef} /></li>)}
                </ul>
                {!open && hits.length > PAGE && <button type="button" className="link-btn" onClick={() => setAll([...all, id])}>Mostrar mais {hits.length - PAGE}</button>}
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}

function Row({ hit: { entry, snippet }, where, onRef }: { hit: Hit; where?: boolean; onRef: (ref: LinkTarget) => void }) {
  return (
    <button type="button" className="library-row glass" onClick={() => onRef(entry.ref)}>
      <span aria-hidden="true">{KIND_LABELS[entry.ref.kind].emoji}</span>
      <span className="texts">
        <strong>{entry.title}</strong>
        {where && <span className="muted small">{KIND_LABELS[entry.ref.kind].one} · {areaOf(entry.ref.module)}</span>}
        {entry.sub && <span className="muted small">{entry.sub}</span>}
        {snippet && snippet !== entry.sub && <span className="small library-snippet">{snippet}</span>}
        {entry.locked && <span className="muted small">🔒 {entry.locked}</span>}
      </span>
    </button>
  );
}

function SavedRow({ module, kind, entry, onRef, onDone }: { module: string; kind: ContentKind; entry?: Entry; onRef: () => void; onDone: () => void }) {
  const [shown, setShown] = useState(false);
  const title = entry?.title ?? 'Conteúdo que não está neste aparelho';
  return (
    <li className="glass library-saved">
      <p className="eyebrow">{KIND_LABELS[kind]?.one ?? 'Conteúdo'} · {areaOf(module)}</p>
      <strong>{title}</strong>
      {shown && entry?.sub && <p style={{ margin: 0 }}>{entry.sub}</p>}
      <div className="library-actions">
        {entry?.sub && !shown && <button type="button" className="chip" onClick={() => setShown(true)}>Mostrar resposta</button>}
        {entry && <button type="button" className="chip" aria-label={`Abrir ${title}`} onClick={onRef}>Abrir</button>}
        <button type="button" className="chip" aria-label={`Já revi ${title}`} onClick={onDone}>{entry ? 'Já revi' : 'Tirar da lista'}</button>
      </div>
    </li>
  );
}

function Details({ entry, saved, screen, relations, onSave, onRef, onOpen }: {
  entry: Entry;
  saved: boolean;
  screen: ContentScreen | null;
  relations: ReturnType<typeof relationsOf>;
  onSave: (on: boolean) => void;
  onRef: (ref: LinkTarget) => void;
  onOpen: (screen: ContentScreen) => void;
}) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const url = urlOf(entry.ref, window.location);
  const copy = () => {
    void Promise.resolve().then(() => navigator.clipboard.writeText(url)).then(() => setCopied(true), () => setCopied(false));
  };
  const label = KIND_LABELS[entry.ref.kind];
  return (
    <>
      <p className="eyebrow">{label.one} · {areaOf(entry.ref.module)}{entry.at ? ` · ${new Date(entry.at).toLocaleDateString('pt-BR')}` : ''}</p>
      {entry.locked ? (
        <p className="glass library-text">🔒 {entry.locked}. Até lá, o texto fica guardado para não estragar a surpresa.</p>
      ) : (
        <div className="glass library-text">
          {entry.sub && entry.ref.kind !== 'nota' && <p><strong>{entry.sub}</strong></p>}
          {entry.lines.map((line, i) => <p key={i}>{entry.ref.kind === 'nota' && linksIn(line).length > 0 ? line.replace(/\S*#[a-z]+=\S+/g, '🔗') : line}</p>)}
        </div>
      )}
      <div className="library-actions">
        {screen && <button type="button" className="btn btn-primary" onClick={() => onOpen(screen)}>Abrir no módulo</button>}
        <button type="button" className="btn btn-ghost" aria-pressed={saved} onClick={() => onSave(!saved)}>{saved ? 'Guardado ✓' : 'Guardar para rever'}</button>
        <button type="button" className="btn btn-ghost" onClick={copy}>{copied ? 'Link copiado ✓' : 'Copiar link'}</button>
      </div>
      {copied && <p className="muted small" role="status" style={{ margin: 0 }}>Cole numa anotação para ligar os dois. O link abre só nos aparelhos que têm este conteúdo.</p>}
      {copied === false && (
        <label className="small">Não deu para copiar sozinho. Selecione o endereço:
          <input className="type-input search" readOnly value={url} onFocus={(e) => e.target.select()} />
        </label>
      )}
      {relations.map(({ label: title, entries }) => (
        <section key={title} className="library-group" aria-label={title}>
          <h2>{title}</h2>
          <ul className="library-list">
            {entries.map((e) => <li key={keyOf(e.ref)}><Row hit={{ entry: e }} where onRef={onRef} /></li>)}
          </ul>
        </section>
      ))}
    </>
  );
}
