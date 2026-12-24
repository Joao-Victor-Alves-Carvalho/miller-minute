import { motion } from 'motion/react';
import { useState } from 'react';
import type { LearningModule } from '../data/modules';
import {
  ROUTE_GOAL_MAX, ROUTE_MAX_SECONDARY, ROUTE_SUGGESTION, closeRoute, routeAdvance, routeModules, routePhase, routeWeek, startRoute,
  type Route, type RouteSnapshot,
} from '../lib/route';

interface Props {
  route: Route | null;
  /** Módulos que podem entrar na rota (recurso `route`). */
  modules: readonly LearningModule[];
  snapshots: Readonly<Record<string, RouteSnapshot>>;
  /** Próxima atividade sugerida de cada módulo da rota. */
  nextOf: (id: string) => string;
  onChange: (route: Route | null) => void;
  onOpen: (id: string) => void;
}

const dateText = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

/** Rota de 4 semanas (beta), no topo da central: montar, acompanhar e fechar o ciclo. */
export function RouteCard({ route, modules, snapshots, nextOf, onChange, onOpen }: Props) {
  const now = Date.now();
  const phase = route ? routePhase(route, now) : null;
  const [editing, setEditing] = useState(false);
  const [main, setMain] = useState(route && phase !== 'ended' ? route.main : ROUTE_SUGGESTION.main);
  const [secondary, setSecondary] = useState<string[]>(route && phase !== 'ended' ? route.secondary : ROUTE_SUGGESTION.secondary);
  const [goal, setGoal] = useState(route && phase !== 'ended' ? route.goal : ROUTE_SUGGESTION.goal);
  const [reflection, setReflection] = useState('');
  const name = (id: string) => modules.find((m) => m.id === id);

  const save = () => {
    const previous = route;
    onChange(startRoute({ main, secondary, goal }, snapshots, Date.now(), previous));
    setEditing(false);
  };

  const editor = (
    <motion.div className="settings-card glass" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <p style={{ margin: 0, fontWeight: 700 }}>🧭 Montar a rota de 4 semanas</p>
      <p className="muted small" style={{ margin: 0 }}>
        Escolha um módulo principal, até {ROUTE_MAX_SECONDARY} secundários e um objetivo. Os outros continuam abertos, e as revisões de todos seguem na Viagem mista.
      </p>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
        <legend className="muted small">Principal</legend>
        <div className="bank" style={{ justifyContent: 'flex-start' }}>
          {modules.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={main === m.id} className={`chip${main === m.id ? ' on' : ''}`}
              onClick={() => { setMain(m.id); setSecondary((list) => list.filter((id) => id !== m.id)); }}>
              {m.emoji} {m.area}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
        <legend className="muted small">Secundários (até {ROUTE_MAX_SECONDARY}, opcional)</legend>
        <div className="bank" style={{ justifyContent: 'flex-start' }}>
          {modules.filter((m) => m.id !== main).map((m) => {
            const on = secondary.includes(m.id);
            return (
              <button key={m.id} type="button" aria-pressed={on} className={`chip${on ? ' on' : ''}`}
                disabled={!on && secondary.length >= ROUTE_MAX_SECONDARY}
                onClick={() => setSecondary((list) => (on ? list.filter((id) => id !== m.id) : [...list, m.id]))}>
                {m.emoji} {m.area}
              </button>
            );
          })}
        </div>
      </fieldset>
      <label className="muted small" style={{ display: 'grid', gap: 6 }}>
        Objetivo, em uma frase
        <input className="type-input" value={goal} maxLength={ROUTE_GOAL_MAX} onChange={(event) => setGoal(event.target.value)} />
      </label>
      <div className="row" style={{ gap: 8 }}>
        {(editing || route) && <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancelar</button>}
        <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={!goal.trim()} onClick={save}>Começar a rota</button>
      </div>
    </motion.div>
  );

  if (editing) return editor;

  if (!route || phase === 'ended') {
    return (
      <motion.button type="button" className="glass save-reminder" onClick={() => setEditing(true)}>
        <span aria-hidden="true" style={{ fontSize: 26 }}>🧭</span>
        <span>
          <strong>Rota de 4 semanas</strong> <span className="beta-tag">beta</span>
          <span className="muted small" style={{ display: 'block' }}>
            {route ? `A última rota terminou em ${dateText(route.endedAt ?? now)}. Montar outra?` : `Sugestão: ${name(ROUTE_SUGGESTION.main)?.area ?? 'Inglês'} como principal, para ${ROUTE_SUGGESTION.goal.toLowerCase()}`}
          </span>
        </span>
      </motion.button>
    );
  }

  const ids = routeModules(route);

  if (phase === 'review') {
    const advance = routeAdvance(route, snapshots);
    const finish = (choice: 'renew' | 'adjust' | 'end') => {
      const closed = closeRoute(route, reflection, choice, snapshots, Date.now());
      onChange(closed);
      setReflection('');
      if (choice === 'adjust') {
        setMain(route.main);
        setSecondary(route.secondary);
        setGoal(route.goal);
        setEditing(true);
      }
    };
    return (
      <motion.div className="settings-card glass" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <p style={{ margin: 0, fontWeight: 700 }}>🧭 Fim das 4 semanas</p>
        <p className="muted small" style={{ margin: 0 }}>Objetivo: {route.goal}</p>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {ids.map((id) => (
            <li key={id}>
              <strong>{name(id)?.area}</strong>: {advance[id]?.seen ?? 0} itens novos vistos, {advance[id]?.mastered ?? 0} a mais dominados
            </li>
          ))}
        </ul>
        <label className="muted small" style={{ display: 'grid', gap: 6 }}>
          Uma reflexão curta: o que funcionou, o que mudaria?
          <textarea className="type-input import-box" rows={3} value={reflection} onChange={(event) => setReflection(event.target.value)} />
        </label>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => finish('renew')}>Renovar</button>
          <button type="button" className="btn btn-ghost" onClick={() => finish('adjust')}>Ajustar</button>
          <button type="button" className="btn btn-ghost" onClick={() => finish('end')}>Encerrar</button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div className="settings-card glass route-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div className="row" style={{ alignItems: 'center' }}>
        <p style={{ margin: 0, fontWeight: 700, flex: 1 }}>🧭 Sua rota · semana {routeWeek(route, now)} de 4 <span className="beta-tag">beta</span></p>
        <button type="button" className="link-btn" onClick={() => { setMain(route.main); setSecondary(route.secondary); setGoal(route.goal); setEditing(true); }}>Mudar</button>
      </div>
      <p className="muted small" style={{ margin: 0 }}>{route.goal}</p>
      {ids.map((id, i) => {
        const m = name(id);
        if (!m) return null;
        return (
          <button key={id} type="button" className="situation glass" onClick={() => onOpen(id)}>
            <span className="texts">
              <strong>{m.emoji} {m.area} <span className="muted small">· {i === 0 ? 'principal' : 'secundário'}</span></strong>
              <span>Próximo: {nextOf(id)}</span>
            </span>
          </button>
        );
      })}
    </motion.div>
  );
}
