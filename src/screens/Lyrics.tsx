import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Item } from '../data/types';
import { IconArrowLeft, IconSpeaker } from '../components/Icons';
import {
  createSong, deleteSong, editSong, LYRIC_LINE_LIMIT, lyricsToCards, saveLyricTranslation, splitLyrics,
  toggleLyricMark, toggleSongWords, type Song, type SongLine,
} from '../lib/lyrics';
import { lookupWord, suggestion, type Dictionary } from '../lib/dictionary';
import { loadDictionary } from '../lib/dictionaryStore';
import { langOf, matchSongWords } from '../lib/songWords';
import type { CardState } from '../lib/srs';
import { speakOnDevice, stopSpeaking } from '../lib/speech';
import { inTarget } from '../lib/subject';

interface Props {
  /** Conteúdo que já abre na tela (veio da biblioteca). */
  initial?: string;
  songs: readonly Song[];
  speechLang: string;
  cardTitle: string;
  onUpdate: (update: (songs: readonly Song[]) => Song[]) => void;
  onCards: (id: string) => number;
  /** Todos os cartões do módulo (pacotes e "Minhas frases"), para achar as palavras das músicas. */
  items: readonly Item[];
  cards: Readonly<Record<string, CardState>>;
  /** Cria o cartão de uma palavra que o app não tem; devolve se criou. */
  /** Cria os cartões das palavras que o app não tem; devolve quantos criou. */
  onWordCards: (id: string, words: { word: string; pt: string }[]) => number;
  /** Sugere traduções com o dicionário offline (recurso `dictionary`). */
  dictionaryOn: boolean;
  /** Abre uma sessão só com as palavras da música; devolve false se não houver o que treinar. */
  onTrain: (id: string) => boolean;
  onBack: () => void;
}

type Page = { name: 'list' } | { name: 'add' } | { name: 'study' | 'edit'; id: string };

export function Lyrics({ songs, initial, speechLang, cardTitle, onUpdate, onCards, items, cards, onWordCards, dictionaryOn, onTrain, onBack }: Props) {
  const [page, setPage] = useState<Page>(() => (initial && songs.some((s) => s.id === initial) ? { name: 'study', id: initial } : { name: 'list' }));
  const heading = useRef<HTMLHeadingElement>(null);
  const song = 'id' in page ? songs.find(({ id }) => id === page.id) : undefined;
  const list = () => setPage({ name: 'list' });
  const study = (id: string) => setPage({ name: 'study', id });
  const back = page.name === 'list' ? onBack : page.name === 'edit' && song ? () => study(song.id) : list;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [page]);

  useEffect(() => () => stopSpeaking(), [page]);

  const updateSong = (id: string, edit: (song: Song) => Song) => {
    onUpdate((items) => items.map((item) => item.id === id ? edit(item) : item));
  };

  return (
    <section className="screen" aria-label="Letras de música">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={back}><IconArrowLeft /></button>
        <h1 className="page-title lyrics-heading" tabIndex={-1} ref={heading}>
          {page.name === 'add' ? 'Adicionar música' : page.name === 'edit' ? 'Editar música' : song?.title ?? 'Letras de música'}
        </h1>
        <span className="beta-tag">beta</span>
      </div>
      {page.name === 'list' && (
        <>
          <p className="muted" style={{ margin: 0 }}>Cole a letra de uma música que você ouve{inTarget()} e traduza no seu ritmo.</p>
          <button type="button" className="btn btn-ghost" onClick={() => setPage({ name: 'add' })}>＋ Adicionar música</button>
          {songs.length > 0 && <ul className="situation-list">
            {[...songs].reverse().map((item) => (
              <li key={item.id}>
                <button type="button" className="situation glass" onClick={() => study(item.id)}>
                  <span className="texts">
                    <strong>{item.title}</strong>
                    <span>{item.artist ? `${item.artist} · ` : ''}{item.lines.length} {item.lines.length === 1 ? 'verso' : 'versos'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>}
        </>
      )}
      {page.name === 'add' && (
        <SongEditor speechLang={speechLang} onSave={(details) => {
          const item = createSong(crypto.randomUUID(), details, Date.now());
          onUpdate((items) => [...items, item]);
          study(item.id);
        }} />
      )}
      {page.name === 'edit' && song && (
        <SongEditor song={song} speechLang={speechLang} onSave={(details) => {
          updateSong(song.id, (item) => editSong(item, details));
          study(song.id);
        }} />
      )}
      {page.name === 'study' && song && (
        <SongStudy key={song.id} song={song} speechLang={speechLang} cardTitle={cardTitle}
          onEdit={() => setPage({ name: 'edit', id: song.id })}
          onDelete={() => { onUpdate((items) => deleteSong(items, song.id)); list(); }}
          onTranslation={(index, text) => updateSong(song.id, (item) => saveLyricTranslation(item, index, text))}
          onMark={(index) => updateSong(song.id, (item) => toggleLyricMark(item, index))}
          onCards={() => onCards(song.id)}
          words={<SongWords song={song} speechLang={speechLang} items={items} cards={cards}
            onToggle={() => updateSong(song.id, toggleSongWords)}
            onWordCards={(words) => onWordCards(song.id, words)}
            dictionaryOn={dictionaryOn}
            onTrain={() => onTrain(song.id)}
          />}
        />
      )}
    </section>
  );
}

function SongEditor({ song, speechLang, onSave }: {
  song?: Song;
  speechLang: string;
  onSave: (details: { title: string; artist: string; verses: string[] }) => void;
}) {
  const [title, setTitle] = useState(song?.title ?? '');
  const [artist, setArtist] = useState(song?.artist ?? '');
  const [raw, setRaw] = useState(song?.lines.map(({ text }) => text).join('\n') ?? '');
  const [merge, setMerge] = useState(false);
  const verses = splitLyrics(raw, merge);
  return (
    <form className="glass note-form" onSubmit={(event) => {
      event.preventDefault();
      if (title.trim() && verses.length > 0) onSave({ title, artist, verses });
    }}>
      <label htmlFor="song-title">Título</label>
      <input id="song-title" required value={title} onChange={(event) => setTitle(event.target.value)} />
      <label htmlFor="song-artist">Artista (opcional)</label>
      <input id="song-artist" value={artist} onChange={(event) => setArtist(event.target.value)} />
      <label htmlFor="song-lyrics">Cole a letra</label>
      <textarea id="song-lyrics" lang={speechLang} rows={9} required value={raw}
        onChange={(event) => setRaw(event.target.value)} aria-describedby="song-preview-help" spellCheck={false} />
      <p id="song-preview-help" className="muted small" style={{ margin: 0 }}>Cada linha vira um verso. Você pode guardar até {LYRIC_LINE_LIMIT} versos por música.</p>
      <label><input type="checkbox" checked={merge} onChange={(event) => setMerge(event.target.checked)} /> Juntar versos idênticos seguidos</label>
      {verses.length > 0 && (
        <>
          <h2 className="eyebrow" style={{ margin: 0 }}>Prévia · {verses.length} {verses.length === 1 ? 'verso' : 'versos'}</h2>
          <ol className="lyrics-preview" aria-label="Prévia dos versos" tabIndex={0} lang={speechLang}>
            {verses.map((text, index) => <li key={index}>{text}</li>)}
          </ol>
        </>
      )}
      <button type="submit" className="btn btn-primary" disabled={!title.trim() || !verses.length}>
        {song ? 'Salvar alterações' : 'Salvar música'}
      </button>
    </form>
  );
}

function SongStudy({ song, speechLang, cardTitle, onTranslation, onMark, onCards, onEdit, onDelete, words }: {
  song: Song;
  speechLang: string;
  cardTitle: string;
  onTranslation: (index: number, text: string) => void;
  onMark: (index: number) => void;
  onCards: () => number;
  onEdit: () => void;
  onDelete: () => void;
  words: ReactNode;
}) {
  const [message, setMessage] = useState('');
  const [confirming, setConfirming] = useState(false);
  const ready = lyricsToCards(song).length;

  return (
    <>
      {song.artist && <p className="muted" style={{ margin: 0 }}>{song.artist}</p>}
      <div className="row lyrics-actions">
        <button type="button" className="btn btn-ghost" onClick={onEdit}>Editar música</button>
        <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)}>Apagar música</button>
      </div>
      {confirming && (
        <div className="glass note-form" role="group" aria-label="Confirmar exclusão">
          <p style={{ margin: 0 }}>Apagar “{song.title}” e as traduções desta música?</p>
          <div className="row lyrics-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>Cancelar</button>
            <button type="button" className="btn btn-bad" onClick={onDelete}>Confirmar exclusão</button>
          </div>
        </div>
      )}
      {words}
      <div className="glass note-form">
        <p className="small muted" style={{ margin: 0 }}>Traduza e marque os versos que quer rever em {cardTitle}.</p>
        <button type="button" className="btn btn-primary" disabled={ready === 0} onClick={() => {
          const count = onCards();
          setMessage(count === 0 ? `Os versos marcados já estão em ${cardTitle}.` : count === 1 ? '1 cartão criado.' : `${count} cartões criados.`);
        }}>Criar cartões dos versos marcados</button>
        {message && <p className="small" role="status" style={{ margin: 0 }}>{message}</p>}
      </div>
      <ol className="translation-lines" aria-label="Versos">
        {song.lines.map((line, index) => (
          <LyricVerse key={index} line={line} number={index + 1} speechLang={speechLang}
            onTranslation={(text) => { setMessage(''); onTranslation(index, text); }}
            onMark={() => { setMessage(''); onMark(index); }}
          />
        ))}
      </ol>
    </>
  );
}

function LyricVerse({ line, number, speechLang, onTranslation, onMark }: {
  line: SongLine;
  number: number;
  speechLang: string;
  onTranslation: (text: string) => void;
  onMark: () => void;
}) {
  const [voiceMessage, setVoiceMessage] = useState('');
  const input = `lyric-translation-${number}`;
  return (
    <li className="glass note-form">
      <div className="translation-line">
        <p lang={speechLang}>{line.text}</p>
        <button type="button" className="icon-btn" aria-label={`Ouvir verso ${number}`} onClick={() => {
          setVoiceMessage(speakOnDevice(line.text, 0.9, speechLang) ? '' : 'A voz offline deste idioma não está disponível no aparelho.');
        }}><IconSpeaker /></button>
      </div>
      {voiceMessage && <p className="small muted" role="status" style={{ margin: 0 }}>{voiceMessage}</p>}
      <label htmlFor={input}>Sua tradução<span className="sr-only"> do verso {number}</span></label>
      <textarea id={input} lang="pt-BR" rows={2} value={line.translation ?? ''}
        onChange={(event) => onTranslation(event.target.value)} />
      <div>
        <button type="button" className={`choice${line.marked ? ' on' : ''}`} aria-pressed={line.marked === true} onClick={onMark}>
          <span aria-hidden="true">{line.marked ? '✓ ' : ''}</span>Marcar para revisar<span className="sr-only"> o verso {number}</span>
        </button>
      </div>
    </li>
  );
}

function SongWords({ song, speechLang, items, cards, onToggle, onWordCards, dictionaryOn, onTrain }: {
  song: Song;
  speechLang: string;
  items: readonly Item[];
  cards: Readonly<Record<string, CardState>>;
  onToggle: () => void;
  onWordCards: (words: { word: string; pt: string }[]) => number;
  dictionaryOn: boolean;
  onTrain: () => boolean;
}) {
  const lang = langOf(speechLang);
  const { matched, missing } = useMemo(() => matchSongWords(song, items, lang), [song, items, lang]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [dict, setDict] = useState<Dictionary | null>(null);
  useEffect(() => {
    if (!dictionaryOn) return;
    let alive = true;
    void loadDictionary(lang).then((d) => { if (alive) setDict(d); });
    return () => { alive = false; };
  }, [dictionaryOn, lang]);
  // Sugestão do dicionário offline para cada palavra que falta (o João pode corrigir antes de criar).
  const suggested = useMemo(() => {
    const out: Record<string, string> = {};
    if (dict) for (const word of missing) out[word] = suggestion(lookupWord(dict, word, lang));
    return out;
  }, [dict, missing, lang]);
  const valueOf = (word: string) => drafts[word] ?? suggested[word] ?? '';
  const ready = missing.filter((word) => valueOf(word).trim());
  const create = (words: string[]) => {
    const count = onWordCards(words.map((word) => ({ word, pt: valueOf(word) })));
    if (words.length === 1) setMessage(count ? `Cartão de “${words[0]}” criado.` : `“${words[0]}” já tem cartão.`);
    else setMessage(count === 0 ? 'Essas palavras já têm cartão.' : count === 1 ? '1 cartão criado.' : `${count} cartões criados.`);
  };
  const studied = matched.filter((item) => cards[item.id]).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return (
    <div className="glass note-form" role="group" aria-labelledby={`song-words-${song.id}`}>
      <h2 className="eyebrow" id={`song-words-${song.id}`} style={{ margin: 0 }}>Palavras da música</h2>
      <p className="small" style={{ margin: 0 }}>
        {matched.length === 0 ? 'Nenhum cartão do app aparece nesta música ainda.'
          : `${plural(matched.length, 'cartão do app aparece', 'cartões do app aparecem')} nesta música · ${plural(studied, 'já estudado', 'já estudados')}.`}
      </p>
      <label>
        <input type="checkbox" checked={!song.wordsOff} onChange={() => { setMessage(''); onToggle(); }} />{' '}
        Colocar as palavras desta música na frente da fila de palavras novas
      </label>
      <button type="button" className="btn btn-primary" disabled={matched.length === 0} onClick={() => {
        if (!onTrain()) setMessage('Ainda não há palavras desta música para treinar.');
      }}>Treinar esta música</button>
      {message && <p className="small" role="status" style={{ margin: 0 }}>{message}</p>}
      {missing.length > 0 && (
        <details>
          <summary>{plural(missing.length, 'palavra que o app não tem', 'palavras que o app não tem')}</summary>
          <p className="small muted" style={{ margin: '8px 0' }}>
            {dict ? 'O dicionário sugere a tradução; confira, corrija se precisar e crie o cartão.' : 'Escreva a tradução e crie o cartão.'}
            {' '}Se você já traduziu o verso, ele vira o exemplo.
          </p>
          {ready.length > 1 && (
            <button type="button" className="btn btn-ghost" style={{ marginBottom: 8 }} onClick={() => create(ready)}>
              Criar todas ({ready.length})
            </button>
          )}
          <ul className="song-words" aria-label="Palavras sem cartão">
            {missing.map((word) => {
              const id = `song-word-${song.id}-${word}`;
              const pt = valueOf(word);
              return (
                <li key={word}>
                  <label htmlFor={id} lang={speechLang}>{word}</label>
                  <input id={id} lang="pt-BR" placeholder="tradução" value={pt}
                    onChange={(event) => setDrafts((all) => ({ ...all, [word]: event.target.value }))} />
                  <button type="button" className="btn btn-ghost" disabled={!pt.trim()} onClick={() => {
                    create([word]);
                  }}>Criar<span className="sr-only"> cartão de {word}</span></button>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </div>
  );
}
