import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { SpeakButton } from '../components/SpeakButton';
import { translationScripts } from '../data/translationScripts';
import { stopSpeaking } from '../lib/speech';
import { translationTarget } from '../lib/subject';
import {
  hasTranslation,
  matchesReference,
  translationSides,
  type ScriptLanguage,
  type TranslationDirection,
  type TranslationDrafts,
  type TranslationLine,
} from '../lib/translationScripts';

interface Props {
  /** Conteúdo que já abre na tela (veio da biblioteca). */
  initial?: string;
  language: ScriptLanguage;
  speechLang: string;
  drafts?: TranslationDrafts;
  audio: boolean;
  onAnswer: (script: string, direction: TranslationDirection, line: string, text: string) => void;
  onBack: () => void;
}

export function TranslationScripts({ initial, language, speechLang, drafts, audio, onAnswer, onBack }: Props) {
  const [current, setCurrent] = useState<number | null>(() => {
    const i = translationScripts.findIndex((s) => s.id === initial);
    return i < 0 ? null : i;
  });
  const [direction, setDirection] = useState<TranslationDirection>('from-portuguese');
  const title = useRef<HTMLHeadingElement>(null);
  const script = current === null ? undefined : translationScripts[current];
  const next = current === null ? undefined : translationScripts[current + 1];
  const answers = script ? drafts?.[script.id]?.[direction] : undefined;
  const complete = script?.lines.every(({ id }) => answers?.[id]?.trim());
  const { source, target } = translationSides(language, direction);
  const languageName = translationTarget();
  const locale = (key: typeof source) => key === 'pt' ? 'pt-BR' : speechLang;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [current]);

  useEffect(() => () => stopSpeaking(), [current, direction]);

  return (
    <section className="screen" aria-label="Completar roteiros">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={script ? () => setCurrent(null) : onBack}>
          <IconArrowLeft />
        </button>
        <h1 className="page-title" tabIndex={-1} ref={title}>{script?.title ?? 'Completar roteiros'}</h1>
        <span className="beta-tag">beta</span>
      </div>
      {script ? (
        <>
          <p className="muted" style={{ margin: 0 }}>{script.context}</p>
          <div className="translation-directions" role="group" aria-label="Sentido da tradução">
            <button type="button" className={`choice${direction === 'from-portuguese' ? ' on' : ''}`}
              aria-pressed={direction === 'from-portuguese'} onClick={() => setDirection('from-portuguese')}>
              Português → {languageName}
            </button>
            <button type="button" className={`choice${direction === 'to-portuguese' ? ' on' : ''}`}
              aria-pressed={direction === 'to-portuguese'} onClick={() => setDirection('to-portuguese')}>
              {languageName} → Português
            </button>
          </div>
          <ol className="translation-lines" aria-label="Falas do roteiro">
            {script.lines.map((line, index) => (
              <TranslationTurn
                key={`${direction}-${line.id}`}
                line={line} number={index + 1} speaker={script.speakers[line.speaker]}
                prompt={line.text[source]} reference={line.text[target]}
                promptLang={locale(source)} answerLang={locale(target)}
                answerLanguage={target === 'pt' ? 'português' : languageName.toLowerCase()}
                answer={answers?.[line.id] ?? ''} audio={audio}
                onAnswer={(text) => onAnswer(script.id, direction, line.id, text)}
              />
            ))}
          </ol>
          {complete && (
            <footer className="row translation-finish">
              <p role="status">Roteiro preenchido neste sentido.</p>
              {next && current !== null && (
                <button type="button" className="btn btn-primary" onClick={() => setCurrent(current + 1)}>Próximo roteiro</button>
              )}
            </footer>
          )}
        </>
      ) : (
        <>
          <p className="muted" style={{ margin: 0 }}>Comece pelos diálogos básicos e avance no seu ritmo. Em cada roteiro, escolha qual idioma você lê e em qual escreve.</p>
          <ol className="situation-list">
            {translationScripts.map(({ id, title: name, level, context }, index) => (
              <li key={id}>
                <button type="button" className="situation glass" onClick={() => setCurrent(index)}>
                  <span className="texts">
                    <strong>{name}</strong>
                    <span>{level} · {context}</span>
                    {drafts?.[id] && hasTranslation(drafts[id]) && <span>Rascunho guardado</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

function TranslationTurn({ line, number, speaker, prompt, reference, promptLang, answerLang, answerLanguage, answer, audio, onAnswer }: {
  line: TranslationLine;
  number: number;
  speaker: string;
  prompt: string;
  reference: string;
  promptLang: string;
  answerLang: string;
  answerLanguage: string;
  answer: string;
  audio: boolean;
  onAnswer: (text: string) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const inputId = `answer-${line.id}`;
  const referenceId = `reference-${line.id}`;
  return (
    <li className="glass note-form">
      <p className="eyebrow" style={{ margin: 0 }}>{speaker}</p>
      <div className="translation-line">
        <p lang={promptLang}>{prompt}</p>
        {audio && <SpeakButton text={prompt} size="small" language={promptLang} />}
      </div>
      <label htmlFor={inputId}>Sua tradução em {answerLanguage}<span className="sr-only">, fala {number}</span></label>
      <textarea id={inputId} lang={answerLang} spellCheck={false} autoCapitalize="sentences" rows={2}
        value={answer} onChange={(event) => onAnswer(event.target.value)} />
      <div>
        <button type="button" className="btn btn-ghost" aria-expanded={revealed} aria-controls={referenceId} onClick={() => setRevealed(!revealed)}>
          {revealed ? 'Ocultar referência' : answer.trim() ? 'Conferir tradução' : 'Ver referência'}
        </button>
      </div>
      {revealed && (
        <div id={referenceId} className="translation-reference">
          <p className="eyebrow">Tradução de referência</p>
          <div className="translation-line">
            <p lang={answerLang}>{reference}</p>
            {audio && <SpeakButton text={reference} size="small" language={answerLang} />}
          </div>
          {answer.trim() && (
            <p className="small muted" role="status">
              {matchesReference(answer, reference)
                ? 'Sua tradução coincide com a referência.'
                : 'Compare as duas versões. Outras traduções também podem estar corretas.'}
            </p>
          )}
        </div>
      )}
    </li>
  );
}
