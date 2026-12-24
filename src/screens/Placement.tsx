import { motion } from 'motion/react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { SpeakButton } from '../components/SpeakButton';
import type { Item, Pack } from '../data/types';
import { buildChoices } from '../lib/choices';
import {
  placementCounts, placementQueue, placementResult, type PlacementState,
} from '../lib/placement';
import { playCorrect, playWrong } from '../lib/sfx';
import type { CardState } from '../lib/srs';
import { inTarget } from '../lib/subject';

interface Props {
  /** Pacotes liberados (sem "Minhas frases"). */
  packs: readonly Pack[];
  /** Itens para montar alternativas. */
  pool: readonly Item[];
  cards: Readonly<Record<string, CardState>>;
  placement: PlacementState | undefined;
  mode: 'pt-en-type' | 'pt-en-choice' | 'en-pt-choice';
  sounds: boolean;
  audioOn: boolean;
  onKnown: (item: Item) => void;
  onTried: (item: Item) => void;
  onReset: (pack: Pack) => void;
  onBack: () => void;
}

type Answer = { result: 'known' | 'typo' | 'unknown'; given: string | null };

/** Nivelamento ("Já sei isso?", beta): pula o que o João já sabe, sem punição por errar. */
export function Placement({ packs, pool, cards, placement, mode, sounds, audioOn, onKnown, onTried, onReset, onBack }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [pack, setPack] = useState<Pack | null>(null);
  const [queue, setQueue] = useState<Item[]>([]);
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState('');
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [tally, setTally] = useState({ known: 0, later: 0 });
  const [done, setDone] = useState(false);
  const tried = placement?.tried ?? [];

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [pack, done]);

  const item = pack && !done ? queue[i] : undefined;
  const field = mode === 'en-pt-choice' ? 'pt' : 'en';
  const options = useMemo(
    () => (item && mode !== 'pt-en-type' ? buildChoices(item, pool, Math.random, field) : []),
    [item, mode, pool, field],
  );

  const start = (p: Pack) => {
    setPack(p);
    setQueue(placementQueue(p, cards, tried));
    setI(0);
    setTyped('');
    setAnswer(null);
    setTally({ known: 0, later: 0 });
    setDone(false);
  };

  const respond = (given: string | null) => {
    if (!item || answer) return;
    const result = placementResult(mode, item, given);
    setAnswer({ result, given });
    if (result === 'known') {
      onKnown(item);
      setTally((t) => ({ ...t, known: t.known + 1 }));
    } else {
      onTried(item);
      setTally((t) => ({ ...t, later: t.later + 1 }));
    }
    if (sounds && given !== null) (result === 'known' ? playCorrect : playWrong)();
  };

  const next = () => {
    if (i + 1 >= queue.length) setDone(true);
    else {
      setI(i + 1);
      setTyped('');
      setAnswer(null);
    }
  };

  const title = pack ? pack.title : 'Já sei isso?';

  return (
    <section className="screen" aria-label="Já sei isso?">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={pack ? () => setPack(null) : onBack}><IconArrowLeft /></button>
        <h1 className="page-title" tabIndex={-1} ref={heading}>{title}</h1>
        <span className="beta-tag">beta</span>
      </div>

      {!pack && (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Teste o que você talvez já saiba. O que acertar de primeira vai direto para a revisão; o resto continua
            como novo. Não conta no limite de palavras novas do dia, e você pode parar quando quiser.
          </p>
          <ul className="situation-list">
            {packs.map((p) => {
              const { untested, tried: later } = placementCounts(p, cards, tried);
              if (untested + later === 0) return null;
              return (
                <li key={p.id} className="placement-pack">
                  <button type="button" className="situation glass" disabled={untested === 0} onClick={() => start(p)}>
                    <span className="texts">
                      <strong>{p.title}</strong>
                      <span>{untested > 0 ? `${untested} para testar` : 'Tudo testado'}{later > 0 ? ` · ${later} para aprender` : ''}</span>
                    </span>
                  </button>
                  {later > 0 && untested === 0 && (
                    <button type="button" className="link-btn" onClick={() => onReset(p)}>Testar de novo os {later} que ficaram</button>
                  )}
                </li>
              );
            })}
          </ul>
          {packs.every((p) => { const c = placementCounts(p, cards, tried); return c.untested + c.tried === 0; }) && (
            <p className="glass note-form" style={{ margin: 0 }}>Você já tem cartão de todos os itens liberados. Nada para testar agora.</p>
          )}
        </>
      )}

      {pack && done && (
        <div className="settings-card glass">
          <p style={{ margin: 0, fontWeight: 700 }}>
            {tally.known} você já sabia, {tally.later} {tally.later === 1 ? 'fica' : 'ficam'} para aprender.
          </p>
          <p className="muted small" style={{ margin: 0 }}>
            Os que você já sabia aparecem numa revisão nos próximos dias, para confirmar. Os outros entram como palavras novas.
          </p>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {placementQueue(pack, cards, tried).length > 0 && (
              <button type="button" className="btn btn-primary" onClick={() => start(pack)}>Mais um bloco</button>
            )}
            <button type="button" className="btn btn-ghost" onClick={() => setPack(null)}>Voltar aos pacotes</button>
          </div>
        </div>
      )}

      {pack && !done && !item && (
        <p className="glass note-form" style={{ margin: 0 }}>Nada para testar neste pacote.</p>
      )}

      {item && (
        <>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <p className="mission-tag" style={{ margin: 0 }}>🎯 {i + 1} de {queue.length}</p>
            <button type="button" className="link-btn" onClick={() => setDone(true)}>Parar</button>
          </div>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <p className={(mode === 'en-pt-choice' ? item.en : item.pt).length > 14 ? 'prompt-word small' : 'prompt-word'} style={{ flex: 1, margin: 0 }}>
              {mode === 'en-pt-choice' ? item.en : item.pt}
            </p>
          </div>
          <p className="muted small" style={{ margin: 0 }}>
            {mode === 'pt-en-type' ? `Escreva${inTarget()}, sem consultar.` : 'Escolha a resposta certa.'}
          </p>

          {mode === 'pt-en-type' ? (
            <form className="options" onSubmit={(event) => { event.preventDefault(); if (typed.trim()) respond(typed); }}>
              <motion.input
                className={`type-input${answer ? (answer.result === 'known' ? ' is-correct' : ' is-wrong') : ''}`}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder="Digite aqui…"
                aria-label={`Sua resposta${inTarget()}`}
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                readOnly={answer !== null}
              />
              {!answer && (
                <div className="row">
                  <button type="button" className="btn btn-ghost" onClick={() => respond(null)}>Não sei</button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={!typed.trim()}>Verificar</button>
                </div>
              )}
            </form>
          ) : (
            <div className="options">
              {options.map((option) => {
                const right = option === item[field];
                let cls = 'option';
                if (answer) cls += right ? ' is-correct' : option === answer.given ? ' is-wrong' : ' is-dim';
                return (
                  <button key={option} type="button" className={cls} disabled={answer !== null} onClick={() => respond(option)}>
                    <span>{option}</span>
                  </button>
                );
              })}
              {!answer && <button type="button" className="btn btn-ghost" onClick={() => respond(null)}>Não sei</button>}
            </div>
          )}

          {answer && (
            <motion.div className="settings-card glass" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} role="status">
              <div className="row" style={{ alignItems: 'center' }}>
                <p style={{ margin: 0, fontWeight: 700, flex: 1 }}>
                  {answer.result === 'known' ? 'Você já sabia! Vai para a revisão.'
                    : answer.result === 'typo' ? 'Quase! Por um detalhe, fica para aprender.'
                      : 'Tudo bem, fica para aprender.'}
                </p>
                {audioOn && <SpeakButton text={item.en} size="small" deviceVoice={item.deviceVoice} />}
              </div>
              <p style={{ margin: 0 }}><strong>{item.en}</strong> · {item.pt}</p>
              <button type="button" className="btn btn-primary btn-block" autoFocus onClick={next}>
                {i + 1 >= queue.length ? 'Ver resultado' : 'Próxima'}
              </button>
            </motion.div>
          )}
        </>
      )}
    </section>
  );
}
