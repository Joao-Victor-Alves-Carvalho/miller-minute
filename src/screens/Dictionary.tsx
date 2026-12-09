import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Item } from '../data/types';
import { IconArrowLeft, IconSpeaker } from '../components/Icons';
import { searchDictionary, sortedKeys, suggestion, type Dictionary as Dict, type DictResult } from '../lib/dictionary';
import { loadDictionary } from '../lib/dictionaryStore';
import { itemKey, langOf } from '../lib/songWords';
import { speakOnDevice, stopSpeaking } from '../lib/speech';

interface Props {
  speechLang: string;
  /** Cartões do módulo, para mostrar quando a palavra já está no app. */
  items: readonly Item[];
  cardTitle: string;
  /** Cria um cartão em "Minhas frases"; devolve se criou. */
  onAdd: (en: string, pt: string) => boolean;
  onBack: () => void;
}

export function Dictionary({ speechLang, items, cardTitle, onAdd, onBack }: Props) {
  const lang = langOf(speechLang);
  const heading = useRef<HTMLHeadingElement>(null);
  const [dict, setDict] = useState<Dict | null | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [added, setAdded] = useState<Record<string, string>>({});

  useLayoutEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    let alive = true;
    void loadDictionary(lang).then((d) => { if (alive) setDict(d); });
    return () => { alive = false; };
  }, [lang]);

  const keys = useMemo(() => (dict ? sortedKeys(dict) : []), [dict]);
  const inApp = useMemo(() => {
    const index = new Map<string, Item>();
    for (const item of items) {
      const key = itemKey(item, lang);
      if (key && !index.has(key)) index.set(key, item);
    }
    return index;
  }, [items, lang]);
  const results = useMemo(() => (dict ? searchDictionary(dict, keys, query, lang) : []), [dict, keys, query, lang]);

  return (
    <section className="screen" aria-label="Dicionário">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={onBack}><IconArrowLeft /></button>
        <h1 className="page-title" tabIndex={-1} ref={heading}>Dicionário</h1>
        <span className="beta-tag">beta</span>
      </div>
      {dict === undefined && <p className="muted" role="status">Abrindo o dicionário… Na primeira vez ele é baixado e depois funciona sem internet.</p>}
      {dict === null && (
        <p className="glass note-form" role="status">
          O dicionário ainda não foi baixado neste aparelho. Abra esta tela uma vez com internet e ele fica guardado.
        </p>
      )}
      {dict && (
        <>
          <form className="glass note-form" role="search" onSubmit={(event) => event.preventDefault()}>
            <label htmlFor="dict-search">Procurar palavra</label>
            <input id="dict-search" type="search" lang={speechLang} autoComplete="off" autoCapitalize="none" spellCheck={false}
              value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Digite uma palavra" />
            <p className="small muted" style={{ margin: 0 }}>{dict.size.toLocaleString('pt-BR')} palavras, funciona offline.</p>
          </form>
          {query.trim() && results.length === 0 && <p className="muted" role="status">Nenhuma palavra encontrada.</p>}
          {results.length > 0 && (
            <ul className="dict-results" aria-label="Resultados">
              {results.map((result) => (
                <DictRow key={result.word} result={result} speechLang={speechLang} cardTitle={cardTitle}
                  inApp={inApp.get(result.word)} added={added[result.word]}
                  onAdd={() => {
                    const pt = suggestion(result) || result.def || '';
                    if (!pt) return;
                    setAdded((all) => ({ ...all, [result.word]: onAdd(result.word, pt) ? 'Cartão criado.' : `Já está em ${cardTitle}.` }));
                  }}
                />
              ))}
            </ul>
          )}
        </>
      )}
      <p className="small muted dict-credits">
        Fontes: Wiktionary em português (CC BY-SA 4.0) e MUSE, da Facebook Research (CC BY-NC 4.0).
      </p>
    </section>
  );
}

function DictRow({ result, speechLang, cardTitle, inApp, added, onAdd }: {
  result: DictResult;
  speechLang: string;
  cardTitle: string;
  inApp?: Item;
  added?: string;
  onAdd: () => void;
}) {
  const [voice, setVoice] = useState('');
  return (
    <li className="glass note-form">
      <div className="translation-line">
        <p lang={speechLang} className="dict-word"><strong>{result.word}</strong></p>
        <button type="button" className="icon-btn" aria-label={`Ouvir ${result.word}`} onClick={() => {
          setVoice(speakOnDevice(result.word, 0.9, speechLang) ? '' : 'A voz offline deste idioma não está disponível no aparelho.');
        }}><IconSpeaker /></button>
      </div>
      {voice && <p className="small muted" role="status" style={{ margin: 0 }}>{voice}</p>}
      {result.pt.length > 0 && <p style={{ margin: 0 }}>{result.pt.join(' · ')}</p>}
      {result.lemma && <p className="small muted" style={{ margin: 0 }}>Forma de <span lang={speechLang}>{result.lemma}</span></p>}
      {result.def && <p className="small muted" style={{ margin: 0 }}>{result.def}</p>}
      {inApp ? (
        <p className="small" style={{ margin: 0 }}>Já está no app: {inApp.pt}</p>
      ) : added ? (
        <p className="small" role="status" style={{ margin: 0 }}>{added}</p>
      ) : (
        <button type="button" className="btn btn-ghost" onClick={onAdd}>
          Adicionar a {cardTitle}<span className="sr-only">: {result.word}</span>
        </button>
      )}
    </li>
  );
}
