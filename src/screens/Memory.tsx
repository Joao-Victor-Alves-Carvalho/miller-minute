import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import type { LearningModule } from '../data/modules';
import type { Item, Pack } from '../data/types';
import {
  GENDER_ROOM,
  genderLang,
  genderOf,
  HOUSE_PLACES,
  configuredPalaceStops,
  parsePlaces,
  stubbornItems,
  walkOptions,
  type Gender,
  type Palace,
} from '../lib/memory';
import { recordWalk, setAnchor, type Progress } from '../lib/progress';
import { shuffle } from '../lib/session';
import { playCorrect, playWrong } from '../lib/sfx';

interface Props {
  module: LearningModule;
  progress: Progress;
  /** Pacotes do módulo (inclusive os seus cartões). */
  packs: Pack[];
  setProgress: (fn: (p: Progress) => Progress) => void;
  onBack: () => void;
}

type Tab = 'palacio' | 'ganchos' | 'genero';

/** Nas opções da caminhada, tira "Lei 12 · " do começo (o número entregaria a ordem). */
const withoutNumber = (text: string) => text.replace(/^[\p{L}]+ \d+\s*·\s*/u, '');
/** Substantivo sem o artigo (para não entregar o gênero). */
const withoutArticle = (text: string) => text.replace(/^(le|la|les|il|lo|un|une|uno|una)\s+|^l[’']/i, '');

/**
 * Estação da Memória (beta): palácio da memória, ganchos para palavras teimosas e salas de gênero.
 */
export function Memory({ module, progress, packs, setProgress, onBack }: Props) {
  const lang = genderLang(module.speechLang);
  const tabs: { id: Tab; label: string }[] = [
    { id: 'palacio', label: '🏛️ Palácio' },
    { id: 'ganchos', label: '🪝 Ganchos' },
    ...(lang ? [{ id: 'genero' as Tab, label: '🔥❄️ Gênero' }] : []),
  ];
  const [tab, setTab] = useState<Tab>('palacio');
  const sounds = progress.settings.sounds;

  return (
    <section className="screen" aria-label="Estação da Memória">
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Voltar">
          <IconArrowLeft />
        </button>
        <h1 className="page-title">Estação da Memória</h1>
        <span className="beta-tag">beta</span>
      </div>
      <p className="muted" style={{ margin: 0 }}>
        Técnicas para criar a primeira lembrança do que é difícil de guardar. Quem segura a lembrança no longo prazo continua sendo a revisão nas viagens.
      </p>
      <div className="hangar-tabs" role="tablist" aria-label="Técnica">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`chip${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'palacio' && <PalaceTab progress={progress} packs={packs} setProgress={setProgress} sounds={sounds} />}
      {tab === 'ganchos' && <AnchorsTab progress={progress} packs={packs} setProgress={setProgress} />}
      {tab === 'genero' && lang && <GenderTab lang={lang} packs={packs} sounds={sounds} />}
    </section>
  );
}

// ---------- Palácio ----------

function PalaceTab({ progress, packs, setProgress, sounds }: { progress: Progress; packs: Pack[]; setProgress: Props['setProgress']; sounds: boolean }) {
  const palace = progress.palace;
  const [editing, setEditing] = useState(!palace);
  const [walking, setWalking] = useState(false);
  const pack = packs.find((p) => p.id === palace?.packId) ?? packs[0];

  if (!pack) return <p className="muted">Este módulo ainda não tem itens. Crie cartões em "Meus cartões" para montar um palácio.</p>;
  if (editing || !palace) return <PalaceSetup palace={palace} packs={packs} onSave={(next) => { setProgress((p) => ({ ...p, palace: next })); setEditing(false); }} onCancel={palace ? () => setEditing(false) : undefined} />;

  const stops = configuredPalaceStops(palace, pack, progress.custom);
  if (walking) {
    return (
      <PalaceWalk
        stops={stops}
        noteStepIds={palace.noteStops?.map((stop) => stop.itemId) ?? []}
        images={palace.images}
        sounds={sounds}
        onDone={(score) => {
          setProgress((p) => recordWalk(p, score));
          setWalking(false);
        }}
      />
    );
  }

  return (
    <div className="memory-panel">
      <div className="settings-card glass">
        <p className="eyebrow">
          {palace.route === 'metro' ? '🚇 Sua linha de metrô' : palace.route === 'casa' ? '🏠 Sua casa' : '🗺️ Seu caminho'} · {pack.title}
        </p>
        <p className="muted small" style={{ margin: 0 }}>
          Imagine cada item acontecendo no lugar, de um jeito exagerado e engraçado. Escreva a cena se quiser (ajuda mais). Depois percorra o caminho lembrando o que tem em cada parada.
        </p>
        <p className="small" style={{ margin: 0 }}>
          {stops.length} paradas · {palace.walks} {palace.walks === 1 ? 'caminhada' : 'caminhadas'} · melhor: {palace.best}/{stops.length}
        </p>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => setWalking(true)} disabled={stops.length < 2}>
            🚶 Percorrer o palácio
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>
            Editar caminho
          </button>
        </div>
      </div>
      <ol className="palace-list">
        {stops.map((s) => (
          <li key={s.item.id} className="glass">
            <span className="palace-num">{s.index + 1}</span>
            <div>
              <strong>{s.place}</strong>
              <span>
                {s.item.en} <em>· {s.item.pt}</em>
              </span>
              <input
                className="type-input small-input"
                defaultValue={palace.images[s.item.id] ?? ''}
                placeholder="Sua cena neste lugar (opcional)"
                aria-label={`Sua cena para ${s.place}`}
                onBlur={(e) => {
                  const text = e.target.value.trim();
                  setProgress((p) => {
                    if (!p.palace) return p;
                    const images = { ...p.palace.images };
                    if (text) images[s.item.id] = text.slice(0, 200);
                    else delete images[s.item.id];
                    return { ...p, palace: { ...p.palace, images } };
                  });
                }}
              />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PalaceSetup({ palace, packs, onSave, onCancel }: { palace: Palace | null; packs: Pack[]; onSave: (p: Palace) => void; onCancel: (() => void) | undefined }) {
  const [route, setRoute] = useState<Palace['route']>(palace?.route ?? 'metro');
  const [packId, setPackId] = useState(palace?.packId ?? packs[0]?.id ?? '');
  const [text, setText] = useState((palace?.places ?? []).join('\n'));
  const places = parsePlaces(text);
  const pack = packs.find((p) => p.id === packId);

  const pickRoute = (r: Palace['route']) => {
    setRoute(r);
    if (r === 'casa' && !text.trim()) setText(HOUSE_PLACES.join('\n'));
  };

  return (
    <div className="settings-card glass memory-panel">
      <p className="eyebrow">Monte seu palácio</p>
      <p className="muted small" style={{ margin: 0 }}>
        Use um caminho que você conhece de cor: as estações da linha de metrô que você pega (na ordem) ou os cômodos e objetos da sua casa. Cada lugar vai guardar um item, em ordem.
      </p>
      <div className="choice-row" role="radiogroup" aria-label="Caminho">
        {(
          [
            ['metro', '🚇 Metrô'],
            ['casa', '🏠 Casa'],
            ['livre', '🗺️ Outro'],
          ] as const
        ).map(([value, label]) => (
          <button key={value} type="button" role="radio" aria-checked={route === value} className={`choice${route === value ? ' on' : ''}`} onClick={() => pickRoute(value)}>
            {label}
          </button>
        ))}
      </div>
      <label className="eyebrow" htmlFor="palace-pack">
        O que guardar
      </label>
      <select id="palace-pack" className="type-input" value={packId} onChange={(e) => setPackId(e.target.value)}>
        {packs.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} ({p.items.length})
          </option>
        ))}
      </select>
      <label className="eyebrow" htmlFor="palace-places">
        Lugares, um por linha, na ordem
      </label>
      <textarea
        id="palace-places"
        className="type-input import-box"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={route === 'metro' ? 'Ex.:\nEstação 1\nEstação 2\nEstação 3' : 'Ex.:\nPorta de entrada\nSofá\nGeladeira'}
        rows={8}
      />
      <p className="muted small" style={{ margin: 0 }}>
        {places.length} {places.length === 1 ? 'lugar' : 'lugares'}
        {pack ? ` para ${pack.items.length} itens: ${Math.min(places.length, pack.items.length)} entram no palácio.` : ''}
      </p>
      <div className="row" style={{ gap: 8 }}>
        {onCancel && (
          <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary"
          style={{ flex: 1 }}
          disabled={places.length + (palace?.noteStops?.length ?? 0) < 2 || !pack}
          onClick={() => {
            const samePack = palace?.packId === packId;
            const stopIds = new Set(palace?.noteStops?.map((stop) => stop.itemId));
            const images = samePack ? palace.images : Object.fromEntries(
              Object.entries(palace?.images ?? {}).filter(([id]) => stopIds.has(id)),
            );
            onSave({ route, places, packId, noteStops: palace?.noteStops, images, best: samePack ? palace.best : 0, walks: palace?.walks ?? 0 });
          }}
        >
          Montar palácio
        </button>
      </div>
    </div>
  );
}

function PalaceWalk({ stops, noteStepIds, images, sounds, onDone }: {
  stops: ReturnType<typeof configuredPalaceStops>;
  noteStepIds: readonly string[];
  images: Record<string, string>;
  sounds: boolean;
  onDone: (score: number) => void;
}) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const answerOf = (item: Item) => noteStepIds.includes(item.id) ? item.pt : withoutNumber(item.en);
  const options = useMemo(() => walkOptions(stops, i, Math.random, answerOf), [i, stops]);
  const stop = stops[i];
  if (!stop) return null;
  const finished = picked !== null && i + 1 >= stops.length;

  const choose = (item: Item) => {
    if (picked) return;
    setPicked(item.id);
    const ok = item.id === stop.item.id;
    if (ok) setScore((s) => s + 1);
    if (sounds) (ok ? playCorrect : playWrong)();
  };

  return (
    <div className="memory-panel">
      <p className="mission-tag">
        🚶 Parada {i + 1} de {stops.length}
      </p>
      <h2 className="sentence-prompt" style={{ margin: 0 }}>
        {stop.place}
      </h2>
      <p className="muted small" style={{ margin: 0 }}>
        O que está guardado aqui?
      </p>
      <div className="options" role="group" aria-label="Alternativas">
        {options.map((o) => {
          let cls = 'option';
          if (picked) cls += o.id === stop.item.id ? ' is-correct' : o.id === picked ? ' is-wrong' : ' is-dim';
          return (
            <button key={o.id} type="button" className={cls} disabled={picked !== null} onClick={() => choose(o)}>
              <span>{answerOf(o)}</span>
            </button>
          );
        })}
      </div>
      {picked && (
        <motion.div className="settings-card glass" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <p style={{ margin: 0, fontWeight: 700 }}>
            {stop.item.en} <span className="muted">· {stop.item.pt}</span>
          </p>
          {images[stop.item.id] && <p className="muted small" style={{ margin: 0 }}>Sua cena: {images[stop.item.id]}</p>}
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              if (finished) onDone(score);
              else {
                setI(i + 1);
                setPicked(null);
              }
            }}
            autoFocus
          >
            {finished ? `Fim da caminhada: ${score} de ${stops.length}` : 'Próxima parada'}
          </button>
        </motion.div>
      )}
    </div>
  );
}

// ---------- Ganchos ----------

function AnchorsTab({ progress, packs, setProgress }: { progress: Progress; packs: Pack[]; setProgress: Props['setProgress'] }) {
  const items = useMemo(() => packs.flatMap((p) => p.items), [packs]);
  const stubborn = stubbornItems(items, progress.cards, progress.anchors).slice(0, 12);
  const withAnchor = items.filter((i) => progress.anchors[i.id]);

  return (
    <div className="memory-panel">
      <div className="settings-card glass">
        <p className="eyebrow">Como fazer um gancho</p>
        <p className="muted small" style={{ margin: 0 }}>
          Ache algo em português com som parecido e crie uma cena maluca que junte o som e o significado. Ex.: <strong>cheap</strong> (barato) soa como "chip" → "comprei um chip baratíssimo". O gancho que você inventa lembra mais que um pronto. Ele aparece quando você errar a palavra.
        </p>
      </div>
      <p className="eyebrow">Palavras teimosas ({stubborn.length})</p>
      {stubborn.length === 0 && <p className="muted small">Nenhuma por enquanto: aparecem aqui as que você errou 3 vezes ou mais.</p>}
      {stubborn.map((item) => (
        <AnchorEditor key={item.id} item={item} value="" onSave={(text) => setProgress((p) => setAnchor(p, item.id, text, Date.now()))} />
      ))}
      {withAnchor.length > 0 && <p className="eyebrow">Seus ganchos ({withAnchor.length})</p>}
      {withAnchor.map((item) => (
        <AnchorEditor key={item.id} item={item} value={progress.anchors[item.id]?.text ?? ''} onSave={(text) => setProgress((p) => setAnchor(p, item.id, text, Date.now()))} />
      ))}
    </div>
  );
}

/** Campo para criar ou editar o gancho de uma palavra (texto vazio apaga). */
export function AnchorEditor({ item, value, onSave }: { item: Item; value: string; onSave: (text: string) => void }) {
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="anchor-editor glass"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(text);
        setSaved(true);
      }}
    >
      <p style={{ margin: 0 }}>
        <strong>{item.en}</strong> <span className="muted">· {item.pt}</span>
      </p>
      <div className="row" style={{ gap: 8 }}>
        <input
          className="type-input small-input"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setSaved(false);
          }}
          placeholder="Som parecido + cena maluca"
          aria-label={`Gancho para ${item.en}`}
          maxLength={200}
        />
        <button type="submit" className="btn btn-ghost" disabled={text.trim() === value.trim()}>
          {saved ? '✓' : 'Salvar'}
        </button>
      </div>
    </form>
  );
}

// ---------- Salas de gênero ----------

function GenderTab({ lang, packs, sounds }: { lang: 'fr' | 'it'; packs: Pack[]; sounds: boolean }) {
  const nouns = useMemo(
    () => packs.flatMap((p) => p.items).flatMap((item) => {
      const g = genderOf(item, lang);
      return g ? [{ item, g }] : [];
    }),
    [packs, lang],
  );
  const [round, setRound] = useState(0);
  const deck = useMemo(() => shuffle(nouns, Math.random).slice(0, 10), [nouns, round]);
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState<Gender | null>(null);
  const [score, setScore] = useState(0);
  const card = deck[i];

  if (nouns.length === 0) return <p className="muted">Ainda não há substantivos com gênero conferido neste módulo.</p>;

  const choose = (g: Gender) => {
    if (answer || !card) return;
    setAnswer(g);
    const ok = g === card.g;
    if (ok) setScore((s) => s + 1);
    if (sounds) (ok ? playCorrect : playWrong)();
  };

  const restart = () => {
    setRound((r) => r + 1);
    setI(0);
    setAnswer(null);
    setScore(0);
  };

  return (
    <div className="memory-panel">
      <div className="settings-card glass">
        <p className="eyebrow">Como funciona</p>
        <p className="muted small" style={{ margin: 0 }}>
          Cada gênero mora numa sala. Ao ver um substantivo, imagine-o na sala certa: {GENDER_ROOM.m.emoji} <strong>{GENDER_ROOM.m.room}</strong> para o masculino ({lang === 'fr' ? 'le, un' : 'il, lo, un'}), {GENDER_ROOM.f.emoji} <strong>{GENDER_ROOM.f.room}</strong> para o feminino ({lang === 'fr' ? 'la, une' : 'la, una'}).
        </p>
      </div>
      {card ? (
        <>
          <p className="mission-tag">
            Palavra {i + 1} de {deck.length}
          </p>
          <h2 className="sentence-prompt" style={{ margin: 0 }}>
            {withoutArticle(card.item.en)} <span className="muted small">· {card.item.pt}</span>
          </h2>
          <div className="row" style={{ gap: 8 }}>
            {(['m', 'f'] as const).map((g) => {
              let cls = 'option gender-btn';
              if (answer) cls += g === card.g ? ' is-correct' : g === answer ? ' is-wrong' : ' is-dim';
              return (
                <button key={g} type="button" className={cls} disabled={answer !== null} onClick={() => choose(g)}>
                  <span>
                    {GENDER_ROOM[g].emoji} {GENDER_ROOM[g].room}
                  </span>
                </button>
              );
            })}
          </div>
          {answer && (
            <button
              type="button"
              className="btn btn-primary btn-block"
              autoFocus
              onClick={() => {
                setI(i + 1);
                setAnswer(null);
              }}
            >
              {card.item.en} é {GENDER_ROOM[card.g].label}. {i + 1 >= deck.length ? 'Ver resultado' : 'Próxima'}
            </button>
          )}
        </>
      ) : (
        <div className="settings-card glass">
          <p style={{ margin: 0, fontWeight: 700 }}>
            {score} de {deck.length} nas salas certas.
          </p>
          <button type="button" className="btn btn-primary" onClick={restart}>
            Outra rodada
          </button>
        </div>
      )}
    </div>
  );
}
