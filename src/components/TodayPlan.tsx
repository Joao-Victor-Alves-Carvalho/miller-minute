import type { PlanStep } from '../lib/today';
import { IconCheck } from './Icons';

/** Etapas do plano "Hoje". Dá para tocar em qualquer uma, em qualquer ordem. */
export function TodayPlan({ steps, onStep }: { steps: readonly PlanStep[]; onStep: (step: PlanStep) => void }) {
  const next = steps.find((s) => !s.done);
  return (
    <ol className="today-plan" aria-label="Plano de hoje">
      {steps.map((s) => (
        <li key={s.slot}>
          <button type="button" className={`today-step${s.done ? ' done' : ''}${s === next ? ' next' : ''}`} onClick={() => onStep(s)}>
            <span className="metro-num" aria-hidden="true">{s.done ? <IconCheck /> : s.emoji}</span>
            <span className="texts">
              <strong>{s.title}</strong>
              <span className="muted small">{s.desc}{s.done ? '' : ` · ~${s.minutes} min`}</span>
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
