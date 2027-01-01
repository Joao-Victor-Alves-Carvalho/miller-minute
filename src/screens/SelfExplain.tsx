import { motion } from 'motion/react';
import { useLayoutEffect, useRef, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import type { ExplainConcept } from '../data/selfExplain';
import type { Item } from '../data/types';
import { explainEntries, missingPoints, pointCard, pointCarded, type Explanations } from '../lib/selfExplain';
import type { CardState } from '../lib/srs';

interface Props {
  /** Conteúdo que já abre na tela (veio da biblioteca). */
  initial?: string;
  concepts: readonly ExplainConcept[];
  items: readonly Item[];
  cards: Readonly<Record<string, CardState>>;
  explanations: Explanations | undefined;
  custom: readonly Item[];
  cardTitle: string;
  onSave: (itemId: string, text: string, cited: number[]) => void;
  onCard: (card: NonNullable<ReturnType<typeof pointCard>>) => void;
  onBack: () => void;
}

type Step = 'write' | 'compare' | 'done';

const dateText = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

/** Explique com suas palavras (beta): escrever sem consultar, comparar e criar cartões do que faltou. */
export function SelfExplain({ initial, concepts, items, cards, explanations, custom, cardTitle, onSave, onCard, onBack }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [current, setCurrent] = useState<string | null>(initial ?? null);
  const [step, setStep] = useState<Step>('write');
  const [text, setText] = useState('');
  const [cited, setCited] = useState<number[]>([]);
  const entries = explainEntries(concepts, items, cards, explanations);
  const entry = entries.find((e) => e.concept.itemId === current);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [current, step]);

  const open = (itemId: string) => {
    setCurrent(itemId);
    setStep('write');
    setText('');
    setCited([]);
  };

  const history = entry ? explanations?.[entry.concept.itemId] ?? [] : [];
  // Na comparação, a explicação anterior é a última salva antes desta.
  const previous = step === 'done' ? history.at(-2) : history.at(-1);

  return (
    <section className="screen" aria-label="Explique com suas palavras">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={entry ? () => setCurrent(null) : onBack}><IconArrowLeft /></button>
        <h1 className="page-title" tabIndex={-1} ref={heading}>{entry ? 'Explique' : 'Explique com suas palavras'}</h1>
        <span className="beta-tag">beta</span>
      </div>

      {!entry && (
        <>
          <p className="muted" style={{ margin: 0 }}>
            Escolha um conceito que você já revisou e explique sem consultar. Depois compare com os pontos essenciais.
          </p>
          {entries.length === 0 && <p className="glass note-form" style={{ margin: 0 }}>Este módulo ainda não tem conceitos para explicar.</p>}
          <ul className="situation-list">
            {entries.map((e) => (
              <li key={e.concept.itemId}>
                <button type="button" className="situation glass" disabled={!e.open} onClick={() => open(e.concept.itemId)}>
                  <span className="texts">
                    <strong>{e.open ? e.item.en : '🔒 Ainda não revisado'}</strong>
                    <span>{!e.open ? 'Aparece depois da primeira revisão do cartão' : e.last ? `Explicado em ${dateText(e.last.at)}` : 'Ainda não explicado'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {entry && (
        <>
          <p className="prompt-word small" style={{ margin: 0 }}>{entry.item.en}</p>

          {step === 'write' && (
            <form
              className="options"
              onSubmit={(event) => {
                event.preventDefault();
                if (text.trim()) setStep('compare');
              }}
            >
              <label className="muted small" htmlFor="explain-text">Explique com suas palavras, sem consultar. O que é, e por que importa?</label>
              <textarea id="explain-text" className="type-input import-box journal-box" rows={6} value={text} onChange={(event) => setText(event.target.value)} autoFocus />
              <button type="submit" className="btn btn-primary btn-block" disabled={!text.trim()}>Comparar com a referência</button>
            </form>
          )}

          {step !== 'write' && (
            <motion.div className="settings-card glass" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <p className="muted small" style={{ margin: 0 }}>Sua explicação</p>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{text}</p>
              <p className="muted small" style={{ margin: '8px 0 0' }}>Referência</p>
              <p style={{ margin: 0 }}>{entry.concept.reference}</p>
            </motion.div>
          )}

          {step === 'compare' && (
            <div className="settings-card glass">
              <p style={{ margin: 0, fontWeight: 700 }}>Quais destes pontos você citou?</p>
              {entry.concept.points.map((point, i) => (
                <label key={point.cue} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                  <input
                    type="checkbox"
                    checked={cited.includes(i)}
                    onChange={() => setCited((list) => (list.includes(i) ? list.filter((n) => n !== i) : [...list, i]))}
                  />
                  <span><strong>{point.cue}.</strong> {point.text}</span>
                </label>
              ))}
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => {
                  onSave(entry.concept.itemId, text, cited);
                  setStep('done');
                }}
              >
                Guardar explicação
              </button>
            </div>
          )}

          {step === 'done' && (
            <div className="settings-card glass" role="status">
              <p style={{ margin: 0, fontWeight: 700 }}>
                Você citou {cited.length} de {entry.concept.points.length} pontos.
              </p>
              {missingPoints(entry.concept, cited).length > 0 && (
                <>
                  <p className="muted small" style={{ margin: 0 }}>Quer revisar o que faltou? Cada ponto vira um cartão em {cardTitle}.</p>
                  {missingPoints(entry.concept, cited).map((i) => {
                    const point = entry.concept.points[i]!;
                    const done = pointCarded(entry.concept, entry.item, i, custom);
                    return (
                      <div key={point.cue} className="row" style={{ alignItems: 'center', gap: 8 }}>
                        <span style={{ flex: 1 }}><strong>{point.cue}.</strong> {point.text}</span>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={done}
                          onClick={() => {
                            const card = pointCard(entry.concept, entry.item, i);
                            if (card) onCard(card);
                          }}
                        >
                          {done ? 'Cartão criado' : 'Virar cartão'}
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
              <button type="button" className="btn btn-primary btn-block" onClick={() => setCurrent(null)}>Outro conceito</button>
            </div>
          )}

          {step !== 'write' && previous && (
            <details className="settings-card glass">
              <summary>Sua explicação de {dateText(previous.at)} ({previous.cited.length} de {entry.concept.points.length} pontos)</summary>
              <p style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{previous.text}</p>
            </details>
          )}
        </>
      )}
    </section>
  );
}
