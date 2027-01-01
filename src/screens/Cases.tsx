import { useEffect, useRef, useState } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { resumeCase, type CaseArchive, type CaseProgress, type LearningCase } from '../lib/cases';

interface Props {
  /** Conteúdo que já abre na tela (veio da biblioteca). */
  initial?: string;
  archive: CaseArchive;
  progress: Readonly<Record<string, CaseProgress>>;
  onSave: (id: string, record: CaseProgress) => void;
  onBack: () => void;
}

export function Cases({ archive, initial, progress, onSave, onBack }: Props) {
  const [active, setActive] = useState<LearningCase | null>(() => archive.scenarios.find((s) => s.id === initial) ?? null);
  const heading = useRef<HTMLHeadingElement>(null);
  const nodeId = active ? resumeCase(active, progress[active.id]).nodeId : null;

  useEffect(() => {
    heading.current?.focus();
  }, [active, nodeId]);

  function open(scenario: LearningCase) {
    onSave(scenario.id, resumeCase(scenario, progress[scenario.id]));
    setActive(scenario);
  }

  return (
    <section className="screen" aria-label={active?.title ?? archive.title}>
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={active ? () => setActive(null) : onBack} aria-label={active ? 'Voltar aos casos' : 'Voltar ao módulo'}>
          <IconArrowLeft />
        </button>
        <h1 className="page-title">{active?.title ?? archive.title}</h1>
      </div>

      {active ? (
        <CaseStep
          key={nodeId}
          heading={heading}
          scenario={active}
          record={resumeCase(active, progress[active.id])}
          onSave={(record) => onSave(active.id, record)}
          onFinish={() => setActive(null)}
        />
      ) : (
        <div className="options">
          <p className="case-briefing">{archive.intro}</p>
          <h2 ref={heading} tabIndex={-1} className="case-heading">Escolha um caso</h2>
          {archive.scenarios.map((scenario) => {
            const saved = progress[scenario.id];
            const status = saved?.completed ? 'Revisitar' : saved ? 'Continuar' : 'Abrir';
            return (
              <button type="button" className="option case-option glass" onClick={() => open(scenario)} key={scenario.id}>
                <strong>{scenario.title}</strong>
                <span className="muted">{scenario.subtitle}</span>
                <span className="eyebrow">{status}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function CaseStep({ scenario, record, heading, onSave, onFinish }: {
  scenario: LearningCase;
  record: CaseProgress;
  heading: React.Ref<HTMLHeadingElement>;
  onSave: (record: CaseProgress) => void;
  onFinish: () => void;
}) {
  const node = scenario.nodes[record.nodeId];
  if (!node) return null;

  return (
    <div className="settings-card glass case-step">
      <h2 className="case-heading" ref={heading} tabIndex={-1}>
        {'choices' in node ? (record.nodeId === scenario.start ? 'Situação' : 'Nova informação') : 'Desfecho'}
      </h2>
      <p>{node.text}</p>
      {'choices' in node ? (
        <div className="options">
          <h3 className="case-heading">{node.question}</h3>
          {node.choices.map((choice) => (
            <button type="button" className="option" key={choice.next} onClick={() => onSave({ ...record, nodeId: choice.next })}>
              {choice.label}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p><strong>{node.takeaway}</strong></p>
          <label htmlFor="case-response">{scenario.reflection.prompt}</label>
          <textarea
            id="case-response"
            className="type-input"
            rows={3}
            maxLength={1000}
            placeholder="Sua resposta (opcional)"
            value={record.response ?? ''}
            onChange={(event) => onSave({ ...record, response: event.target.value })}
          />
          <details>
            <summary>Ver uma resposta possível</summary>
            <p>{scenario.reflection.example}</p>
          </details>
          {record.completed ? (
            <button type="button" className="btn btn-primary btn-block" onClick={() =>
              onSave({ nodeId: scenario.start, response: record.response })
            }>
              Jogar de novo
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-block" onClick={() => {
              onSave({ ...record, completed: true });
              onFinish();
            }}>
              Concluir caso
            </button>
          )}
        </>
      )}
    </div>
  );
}
