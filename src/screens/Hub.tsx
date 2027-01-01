import type { ReactNode } from 'react';
import { newNotes } from '../lib/notes';
import { motion } from 'motion/react';
import type { LearningModule } from '../data/modules';
import { loadProgress } from '../lib/progress';
import { isMastered } from '../lib/srs';
import { IconSearch } from '../components/Icons';
import { ModuleIcon } from '../components/ModuleIcon';
import { shownModules } from '../lib/shownModules';
import { SyncLine } from '../components/SyncCard';
import { VoiceBanner } from '../components/VoicePanel';
import { collectSave, daysSinceExport, hasProgress } from '../lib/saves';
import { experimentEnabled } from '../lib/beta';
import { dueCount, mixedQueue, mixedReviews } from '../lib/mixed';
import { readLastExport } from './Saves';
import { useEffect, useState } from 'react';
import { RouteCard } from './RouteCard';
import { loadRoute, nextActivity, routeModules, routePhase, snapshotOf, storeRoute, type Route } from '../lib/route';
import { missionPacks, pendingMissions } from '../lib/mission';
import { minePack } from '../data/packs';

const enter = (i: number) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: 0.05 * i, type: 'spring' as const, stiffness: 220, damping: 24 },
});

/** Ideias e métodos que valem para todos os módulos (o motor é um só). */
const SHARED = [
  '🧠 Revisão espaçada (FSRS)',
  '✍️ Recuperação ativa',
  '🔀 Formatos variados',
  '🚀 Viagens com tarefas',
  '🌌 Galáxia de estrelas',
  '🛠️ Hangar de achados',
  '🗒️ Cartões criados por você',
];

function stats(m: LearningModule): { seen: number; mastered: number; total: number; notes: number; phrases: number } {
  const p = loadProgress(m.storageKey);
  const cards = Object.values(p.cards);
  return {
    seen: cards.length,
    notes: newNotes(p.notes).length,
    phrases: newNotes(p.notes, 'phrase').length,
    mastered: cards.filter((c) => isMastered(c)).length,
    total: m.packs.reduce((n, pack) => n + pack.items.length, 0) + p.custom.length,
  };
}

/** Central de aprendizado: a galeria de módulos. O Miller Minute (inglês) é um deles. */
export function Hub({ synced, onOpen, onSaves, onLibrary, onModules, onMixed, onCapture, capture, captured, showNotes, showPhrases }: {
  /** Muda quando chega progresso de outro aparelho. */
  synced: number;
  onOpen: (id: string) => void;
  onSaves: () => void;
  /** Busca e guardados. */
  onLibrary: (tab: 'busca' | 'guardados') => void;
  /** Escolher quais módulos aparecem aqui. */
  onModules: () => void;
  /** Viagem mista (beta): fila de módulos com revisões. */
  onMixed: (queue: string[]) => void;
  onCapture?: () => void;
  capture?: ReactNode;
  captured?: string | null;
  showNotes: boolean;
  showPhrases: boolean;
}) {
  const modules = shownModules();
  const now = Date.now();
  const days = daysSinceExport(readLastExport(), now);
  const needsCopy = hasProgress(collectSave(localStorage, now)) && (days === null || days >= 7);
  // Viagem mista: módulos com revisões vencidas, os mais atrasados primeiro.
  const mixedEntries = experimentEnabled('mixed')
    ? modules.filter((m) => m.features.includes('mixed')).map((m) => ({ id: m.id, due: dueCount(loadProgress(m.storageKey).cards, now) }))
    : [];
  const queue = mixedQueue(mixedEntries);
  // Rota de 4 semanas (beta): fica fora do progresso dos módulos.
  const routeOn = experimentEnabled('route');
  const routeChoices = modules.filter((m) => m.features.includes('route'));
  const [route, setRoute] = useState<Route | null>(() => loadRoute(modules.map((m) => m.id)));
  useEffect(() => setRoute(loadRoute(modules.map((m) => m.id))), [synced]);
  const changeRoute = (next: Route | null) => {
    storeRoute(next);
    setRoute(next);
  };
  const snapshots = routeOn ? Object.fromEntries(modules.map((m) => [m.id, snapshotOf(loadProgress(m.storageKey).cards)])) : {};
  const onRoute = new Set(routeOn && route && routePhase(route, now) === 'active' ? routeModules(route) : []);
  const routeIds = [...onRoute];
  const routeRank = (id: string) => (onRoute.has(id) ? routeIds.indexOf(id) : routeIds.length);
  const nextOf = (id: string) => {
    const m = modules.find((x) => x.id === id);
    if (!m) return '';
    const p = loadProgress(m.storageKey);
    const packs = [...m.packs, minePack(p.custom, m.mineTitle)];
    const missions = experimentEnabled('mission') && m.features.includes('mission') ? pendingMissions(missionPacks(packs, m.mission), p.cards, p.missions) : 0;
    const total = packs.reduce((n, pack) => n + pack.items.length, 0);
    return nextActivity({ cards: p.cards, unseen: Math.max(0, total - Object.keys(p.cards).length), missions }, now);
  };
  return (
    <section className="screen wide" aria-label="Central de aprendizado">
      <motion.header className="row" {...enter(0)}>
        <span className="logo-mark" aria-hidden="true" />
        <h1 className="logo">Alexandria</h1>
        <span className="spacer" />
        <button type="button" className="icon-btn" onClick={onSaves} aria-label="Salvamentos">
          <span aria-hidden="true" style={{ fontSize: 20 }}>
            💾
          </span>
        </button>
      </motion.header>
      <motion.p className="muted" style={{ margin: 0 }} {...enter(1)}>
        A biblioteca acesa: tudo o que você estuda e anota, num só lugar, mesmo sem internet.
      </motion.p>

      <div className="hub-actions">
        <button className="btn btn-ghost" type="button" onClick={() => onLibrary('busca')}><IconSearch /> Buscar</button>
        <button className="btn btn-ghost" type="button" onClick={() => onLibrary('guardados')}>Guardados</button>
        {onCapture && !capture && <button className="btn btn-ghost" type="button" onClick={onCapture}>＋ Anotar</button>}
      </div>
      {capture}
      {captured && <p role="status" className="small">{captured}</p>}

      {needsCopy && (
        <motion.button type="button" className="glass save-reminder" onClick={onSaves} {...enter(1)}>
          <span aria-hidden="true" style={{ fontSize: 26 }}>
            💾
          </span>
          <span>
            <strong>Guarde uma cópia do seu progresso</strong>
            <span className="muted small" style={{ display: 'block' }}>
              {days === null ? 'Você ainda não tem cópia fora do celular.' : `A última cópia foi há ${days} dias.`} Leva 10 segundos.
            </span>
          </span>
        </motion.button>
      )}

      {queue.length >= 2 && (
        <motion.button type="button" className="glass save-reminder mixed-card" onClick={() => onMixed(queue)} {...enter(1)}>
          <span aria-hidden="true" style={{ fontSize: 26 }}>
            🔀
          </span>
          <span>
            <strong>Viagem mista</strong> <span className="beta-tag">beta</span>
            <span className="muted small" style={{ display: 'block' }}>
              {mixedReviews(mixedEntries, queue)} revisões em {queue.length} módulos: {queue.map((id) => modules.find((m) => m.id === id)?.area).join(', ')}.
            </span>
          </span>
        </motion.button>
      )}

      {routeOn && routeChoices.length > 0 && (
        <RouteCard route={route} modules={routeChoices} snapshots={snapshots} nextOf={nextOf} onChange={changeRoute} onOpen={onOpen} />
      )}

      <VoiceBanner />

      <div className="hub-grid">
        {[...modules].sort((a, b) => routeRank(a.id) - routeRank(b.id)).map((m, i) => {
          const s = stats(m);
          return (
            <motion.button key={m.id} type="button" className={`hub-card glass${onRoute.has(m.id) ? ' on-route' : ''}`} onClick={() => onOpen(m.id)} whileTap={{ scale: 0.97 }} {...enter(2 + i)}>
              <span className="hub-top">
                <ModuleIcon module={m} size={52} />
                {onRoute.has(m.id) && <span className="hub-status ativo">🧭 Rota</span>}
                <span className={`hub-status ${m.status}`}>{m.status === 'ativo' ? 'Ativo' : '🚧 Em construção'}</span>
              </span>
              <span className="hub-area">
                {m.emoji} {m.area}
              </span>
              <strong>{m.name}</strong>
              <span className="muted">{m.tagline}</span>
              <span className="hub-meta">
                {m.caseArchive ? `${m.caseArchive.scenarios.length} casos · ${s.total} cartões de revisão` : s.total === 0 ? 'Comece criando seus cartões' : `${s.seen} de ${s.total} vistos · ${s.mastered} dominados`}
              </span>
              {showNotes && s.notes > 0 && <span className="hub-meta">📥 {s.notes} {s.notes === 1 ? 'anotação nova' : 'anotações novas'}</span>}
              {showPhrases && m.features.includes('phrase-needs') && s.phrases > 0 && <span className="hub-meta">💬 {s.phrases} {s.phrases === 1 ? 'frase na fila' : 'frases na fila'}</span>}
            </motion.button>
          );
        })}
      </div>

      <button type="button" className="link-btn" style={{ alignSelf: 'center' }} onClick={onModules}>Escolher módulos</button>

      <motion.div className="glass hub-shared" {...enter(3 + modules.length)}>
        <p className="eyebrow">Compartilhado entre todos os módulos</p>
        <div className="chips-row">
          {SHARED.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          Ideias específicas de uma disciplina (como conversas em inglês com a IA) ficam só nela.
        </p>
      </motion.div>

      <SyncLine />
      <p className="version">Alexandria v{__APP_VERSION__}</p>
    </section>
  );
}
