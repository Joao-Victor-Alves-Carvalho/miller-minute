import { Lyrics } from './screens/Lyrics';
import { Dictionary } from './screens/Dictionary';
import { Placement } from './screens/Placement';
import { TestFlight } from './screens/TestFlight';
import { phraseKey } from './lib/phraseText';
import { SelfExplain } from './screens/SelfExplain';
import { EXPLAIN_CONCEPTS } from './data/selfExplain';
import { saveExplanation } from './lib/selfExplain';
import { Mission } from './screens/Mission';
import { missionPacks, saveMission } from './lib/mission';
import { markKnown, markTried, placementMode, resetTried } from './lib/placement';
import { lyricsToCards } from './lib/lyrics';
import { langOf, matchSongWords, prioritizeSongItems, songItemIds, songWordCard } from './lib/songWords';
import { TranslationScripts } from './screens/TranslationScripts';
import { saveTranslation } from './lib/translationScripts';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { startingScripts } from './data/conversationScripts';
import { buildConversationScript } from './lib/conversationScript';
import { ConversationScript } from './screens/ConversationScript';
import { voiceKeyFor } from './lib/voiceKeys';
import { speechSupport } from './lib/listen';
import { minePack, setCustomItems } from './data/packs';
import type { LearningModule } from './data/modules';
import { setSubject } from './lib/subject';
import { takeSnapshot } from './lib/saves';
import { Cards } from './screens/Cards';
import { Memory } from './screens/Memory';
import { Aurora, type Mood } from './components/Aurora';
import { MedalToast, type ToastItem } from './components/MedalToast';
import { crewChapters } from './data/crew';
import { planetFor } from './data/galaxy';
import { awardFinds, cosmetic } from './lib/hangar';
import { destinationOf } from './lib/voyage';
import { Crew } from './screens/Crew';
import { Galaxy } from './screens/Galaxy';
import { Hangar } from './screens/Hangar';
import { awardMedals } from './lib/medals';
import { tick } from './lib/miller';
import { modeFor } from './lib/modes';
import {
  addStudyTime,
  completeEar,
  completeSituation,
  completeStory,
  capabilities,
  newAllowedToday,
  orderByFocus,
  pausedMinutes,
  registerStudyDay,
  addCustomItems,
  markActivity,
  type Activity,
  addBonusNew,
  finishVoyage,
  BONUS_STEP,
  resume,
  unlockedPacks,
  type Appearance,
  type Progress,
} from './lib/progress';
import { createProgressStore, deviceStorage } from './lib/progressStore';
import { mergeProgress } from './lib/syncMerge';
import { buildSession, DEFAULT_SESSION, dueItems, mistakeItems, shuffle, unseenItems, type Step } from './lib/session';
import { MusicEar } from './screens/MusicEar';
import { Pronunciation } from './screens/Pronunciation';
import { Radio } from './screens/Radio';
import { experimentEnabled } from './lib/beta';
import { recordRadioMiss } from './lib/radio';
import { Chat } from './screens/Chat';
import { appendNote, archiveNote, newNotes, processNote } from './lib/notes';
import { phraseSources, resolvePhraseNeed } from './lib/phraseNeeds';
import { importNotebook } from './lib/notebookImport';
import { WritingChallenge } from './screens/WritingChallenge';
import { NotebookImport } from './screens/NotebookImport';
import { PhraseNeeds } from './screens/PhraseNeeds';
import { NotesInbox } from './screens/NotesInbox';
import { Ear } from './screens/Ear';
import { Home } from './screens/Home';
import { ProgressScreen } from './screens/ProgressScreen';
import { Result } from './screens/Result';
import { Session, type SessionKind, type Summary } from './screens/Session';
import { Settings } from './screens/Settings';
import { Situations } from './screens/Situations';
import { Stories } from './screens/Stories';
import { StoryReader } from './screens/StoryReader';
import { Cases } from './screens/Cases';
import { Words } from './screens/Words';
import { Endurance } from './screens/Endurance';
import { Journal } from './screens/Journal';
import { enqueue, loadAiConfig, makeCaller, pendingJobs, processQueue, saveAiConfig, type AiConfig } from './lib/ai';
import { Capsule } from './screens/Capsule';
import { Metro } from './screens/Metro';
import { buildTodayPlan, type PlanStep } from './lib/today';
import type { HomeGroupId } from './lib/homeGroups';
import { openFlight, retestDue, type TestFlights } from './lib/testFlight';
import { canSpeak } from './lib/speech';
import type { ContentScreen } from './lib/contentScreen';

type ChatScreen = { name: 'chat'; id: string; key: number; from: 'situations' | 'scenes' };
type ScriptReturn = ChatScreen | { name: 'home' } | { name: 'endurance' } | { name: 'situations' };

type Screen =
  | { name: 'home' }
  | { name: 'session'; steps: Step[]; key: number; kind: SessionKind; planetId: string }
  | { name: 'result'; summary: Summary; ms: number; planetId: string; firstLanding: boolean }
  | { name: 'words'; query?: string }
  | { name: 'situations' }
  | { name: 'scenes' }
  | ChatScreen
  | { name: 'conversation-script'; returnTo?: ScriptReturn }
  | { name: 'stories' }
  | { name: 'story'; id: string; key: number; from: 'stories' | 'crew' }
  | { name: 'galaxy' }
  | { name: 'hangar' }
  | { name: 'crew' }
  | { name: 'cards' }
  | { name: 'note-process'; first?: string }
  | { name: 'notebook-import' }
  | { name: 'daily-writing' }
  | { name: 'translation-script'; open?: string }
  | { name: 'lyrics'; open?: string }
  | { name: 'dictionary' }
  | { name: 'placement' }
  | { name: 'test-flight' }
  | { name: 'explain'; open?: string }
  | { name: 'mission'; packId?: string }
  | { name: 'phrase-needs'; capture?: boolean; first?: string }
  | { name: 'memory' }
  | { name: 'radio' }
  | { name: 'pronunciation' }
  | { name: 'music-ear' }
  | { name: 'cases'; open?: string }
  | { name: 'ear' }
  | { name: 'progress' }
  | { name: 'settings' }
  | { name: 'metro' }
  | { name: 'capsule' }
  | { name: 'endurance' }
  | { name: 'journal' };

export type NavTarget = 'test-flight' | 'mission' | 'explain' | 'placement' | 'lyrics' | 'dictionary' | 'translation-script' | 'pronunciation' | 'conversation-script' | 'daily-writing' | 'notebook-import' | 'phrase-needs' | 'note-process' | 'music-ear' | 'radio' | 'memory' | 'cases' | 'galaxy' | 'hangar' | 'crew' | 'cards' | 'words' | 'situations' | 'scenes' | 'stories' | 'ear' | 'progress' | 'settings' | 'metro' | 'capsule' | 'endurance' | 'journal';

/** Telas em que o relógio de estudo (Tempo de Miller) conta. */
const STUDY_SCREENS = new Set<Screen['name']>(['test-flight', 'mission', 'explain', 'placement', 'lyrics', 'translation-script', 'conversation-script', 'daily-writing', 'music-ear', 'radio', 'cases', 'session', 'chat', 'story', 'ear', 'endurance', 'journal']);

interface AppProps {
  /** Disciplina aberta na central (o motor é o mesmo para todas). */
  module: LearningModule;
  /** Volta para a central de aprendizado. */
  onHub: () => void;
  /** Conteúdo aberto pela biblioteca da central ou por um endereço interno. */
  initial?: ContentScreen;
  appearance: Appearance;
  onAppearance: (a: Appearance) => void;
  /** Viagem mista: começa direto um bloco de revisões e, no fim, segue para o próximo módulo. */
  mixed?: { block: number; nextLabel: string; onNext: () => void; onExit: () => void };
}

export function App({ module, onHub, initial, appearance, onAppearance, mixed }: AppProps) {
  // Voz, rótulos e formatos da disciplina (antes de qualquer tela usar).
  setSubject(module);
  const [store] = useState(() => createProgressStore(module.storageKey, deviceStorage));
  const [progress, setProgress] = useState<Progress>(() => store.load());
  const [screen, setScreen] = useState<Screen>(initial ?? { name: 'home' });
  const [mood, setMood] = useState<Mood>('idle');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const lastTouch = useRef<number | null>(null);
  const sessionStartMs = useRef(0);

  // Grava a cada mudança, juntando com o que outra aba tiver gravado (lib/progressStore.ts).
  const [unsaved, setUnsaved] = useState(false);
  const persist = useCallback((p: Progress) => {
    const { progress: next, saved } = store.save(p);
    setUnsaved(!saved);
    if (next !== p) setProgress((latest) => (latest === p ? next : mergeProgress(p, latest, next)));
  }, [store]);
  useEffect(() => persist(progress), [progress, persist]);

  // "Minhas frases": registra os itens para as sessões encontrarem pelo id.
  setCustomItems(progress.custom);

  // ---------- IA (servidor na Cloudflare) e fila offline ----------
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(loadAiConfig);
  const caller = useMemo(() => (aiConfig ? makeCaller(aiConfig) : null), [aiConfig]);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') persist(progressRef.current);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === module.storageKey) persist(progressRef.current);
    };
    window.addEventListener('storage', onStorage);
    // Uma aba congelada pelo sistema não recebe o aviso: confere ao voltar.
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [persist]);
  const syncingRef = useRef(false);

  const sync = useCallback(async () => {
    if (!caller || syncingRef.current || !navigator.onLine) return;
    if (pendingJobs(progressRef.current).length === 0) return;
    syncingRef.current = true;
    setSyncing(true);
    try {
      await processQueue(() => progressRef.current, setProgress, caller);
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [caller]);

  // Sincroniza ao abrir, ao configurar o servidor e quando a internet volta (saída do metrô).
  useEffect(() => {
    void sync();
    const onNet = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) void sync();
    };
    window.addEventListener('online', onNet);
    window.addEventListener('offline', onNet);
    return () => {
      window.removeEventListener('online', onNet);
      window.removeEventListener('offline', onNet);
    };
  }, [sync]);

  const pendingCount = pendingJobs(progress).length;
  useEffect(() => {
    if (pendingCount > 0) void sync();
  }, [pendingCount, sync]);

  // Medalhas: confere a cada mudança no progresso e avisa as novas.
  useEffect(() => {
    const now = Date.now();
    const { progress: withMedals, awarded } = awardMedals(progress, now, module);
    const { found } = awardFinds(withMedals, now, module.scenes);
    if (awarded.length > 0 || found.length > 0) {
      // Sobre o progresso mais recente: a gravação acima pode ter acabado de juntar o de outra aba.
      setProgress((p) => awardFinds(awardMedals(p, now, module).progress, now, module.scenes).progress);
      setToasts((t) => [
        ...t,
        ...awarded,
        ...found.map((c) => ({ id: c.id, emoji: c.emoji, title: c.name, desc: 'Já está no seu hangar. Toque no capacete para usar.', label: 'Você encontrou!', find: true })),
      ]);
    }
  }, [progress]);

  // Relógio de estudo: soma o tempo entre toques nas telas de estudo (pausas longas não contam).
  useEffect(() => {
    lastTouch.current = null;
    if (!STUDY_SCREENS.has(screen.name)) return;
    const onTouch = () => {
      const { add, last } = tick(lastTouch.current, Date.now());
      lastTouch.current = last;
      if (add > 0) setProgress((p) => addStudyTime(p, Date.now(), add));
    };
    window.addEventListener('pointerdown', onTouch, { capture: true, passive: true });
    window.addEventListener('keydown', onTouch, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', onTouch, { capture: true });
      window.removeEventListener('keydown', onTouch, { capture: true });
    };
  }, [screen.name]);

  const updateProgress = useCallback((fn: (p: Progress) => Progress) => setProgress(fn), []);

  const lyricsOn = !!module.speechLang && module.features.includes('lyrics') && experimentEnabled('lyrics');

  // Recalcula a cada volta para a tela inicial (o "agora" muda).
  const plan = useMemo(() => {
    const now = Date.now();
    const packs = [...module.packs, minePack(progress.custom, module.mineTitle)];
    const unlocked = unlockedPacks(packs, progress.cards);
    // Palavras das letras de música: entram na fila agora, mesmo se o pacote delas ainda estiver fechado.
    const songIds = lyricsOn && progress.lyrics?.length
      ? songItemIds(progress.lyrics, packs.flatMap((p) => p.items), langOf(module.speechLang ?? ''))
      : new Set<string>();
    const unlockedItems = unlocked.flatMap((p) => p.items);
    const inPool = new Set(unlockedItems.map((i) => i.id));
    const pool = [...unlockedItems, ...packs.flatMap((p) => p.items).filter((i) => songIds.has(i.id) && !inPool.has(i.id))];
    const due = dueItems(pool, progress.cards, now);
    const unseen = prioritizeSongItems(orderByFocus(unseenItems(pool, progress.cards), progress.settings.focusPack), songIds);
    const newCount = Math.min(newAllowedToday(progress, now), unseen.length);
    const mistakes = mistakeItems(pool, progress.cards, now);
    return { unlocked, pool, due, unseen, newCount, mistakes };
  }, [progress, screen.name]);

  const seenWords = Object.keys(progress.cards).length;

  const allPacks = useMemo(() => [...module.packs, minePack(progress.custom, module.mineTitle)], [progress.custom]);
  const planetOf = (id: string) => planetFor(allPacks.find((p) => p.id === id) ?? { id, title: id });
  const ship = cosmetic(progress.hangar.ship, 'ship');

  const openSession = (steps: Step[], kind: SessionKind) => {
    if (steps.length === 0) return;
    sessionStartMs.current = progress.totalMs;
    const planetId = destinationOf(steps.filter((s) => s.kind !== 'match').map((s) => s.itemId));
    setScreen({ name: 'session', steps, key: Date.now(), kind, planetId });
  };

  /** Viagem a um planeta da galáxia: reacende as estrelas apagando e descobre palavras de lá. */
  const explorePlanet = (packId: string) => {
    const due = plan.due.filter((i) => i.id.startsWith(`${packId}:`));
    const independentPack = allPacks.some((pack) => pack.id === packId && pack.kind === 'standalone');
    const limit = independentPack ? DEFAULT_SESSION.maxNew : Math.min(plan.newCount, DEFAULT_SESSION.maxNew);
    const fresh = plan.unseen.filter((i) => i.id.startsWith(`${packId}:`)).slice(0, limit);
    if (due.length + fresh.length === 0) {
      // Sem novas liberadas hoje: treina as palavras que já conhece de lá.
      const known = plan.pool.filter((i) => i.id.startsWith(`${packId}:`) && progress.cards[i.id]);
      openSession(quizSteps(shuffle(known, Math.random).slice(0, 12)), 'extra');
      return;
    }
    openSession(buildSession(due, fresh, progress.cards, Math.random), 'normal');
  };

  const nextPlanet = planetOf(
    destinationOf([...plan.due.slice(0, DEFAULT_SESSION.maxReviews), ...plan.unseen.slice(0, Math.min(plan.newCount, DEFAULT_SESSION.maxNew))].map((i) => i.id)),
  );

  // Viagem mista: abre direto um bloco curto de revisões deste módulo (ou pula, se não houver).
  useEffect(() => {
    if (!mixed) return;
    const due = plan.due.slice(0, mixed.block);
    if (due.length === 0) {
      mixed.onNext();
      return;
    }
    openSession(buildSession(due, [], progress.cards, Math.random, { ...DEFAULT_SESSION, maxReviews: mixed.block, maxNew: 0 }), 'normal');
  }, []);

  const start = () => {
    const fresh = plan.unseen.slice(0, Math.min(plan.newCount, DEFAULT_SESSION.maxNew));
    openSession(buildSession(plan.due, fresh, progress.cards, Math.random), 'normal');
  };

  const quizSteps = (items: typeof plan.pool) =>
    shuffle(items, Math.random).map<Step>((item, slot) => ({
      itemId: item.id,
      kind: 'quiz',
      graded: false,
      mode: modeFor(progress.cards[item.id]?.box ?? 0, slot, item),
    }));

  const startExtra = () => {
    const seen = plan.pool.filter((item) => progress.cards[item.id]);
    const weakest = seen.sort((a, b) => (progress.cards[a.id]?.box ?? 0) - (progress.cards[b.id]?.box ?? 0)).slice(0, 12);
    openSession(quizSteps(weakest), 'extra');
  };

  /** "Quero mais palavras": libera +6 novas hoje e já começa a sessão com elas. */
  const moreWords = () => {
    setProgress((p) => addBonusNew(p, Date.now()));
    openSession(buildSession(plan.due, plan.unseen.slice(0, BONUS_STEP), progress.cards, Math.random), 'normal');
  };

  const startMistakes = () => openSession(quizSteps(plan.mistakes.slice(0, 15)), 'mistakes');

  const finish = (summary: Summary) => {
    const planetId = screen.name === 'session' ? screen.planetId : 'p1';
    const firstLanding = !progress.voyage.landed[planetId];
    setProgress((p) => {
      const now = Date.now();
      const done = markActivity(registerStudyDay(p, now), now, 'session');
      return { ...finishVoyage(done, planetId, summary.tasks, now), bestCombo: Math.max(p.bestCombo, summary.bestCombo) };
    });
    setScreen({ name: 'result', summary, ms: Math.max(0, progress.totalMs - sessionStartMs.current), planetId, firstLanding });
    // Salvamento automático depois de gravar o fim da viagem.
    setTimeout(() => void takeSnapshot('fim de viagem'), 500);
  };

  // Dentro da Missão do metrô, "voltar" das atividades retorna para a missão.
  const [inMetro, setInMetro] = useState(false);

  // Ferramenta aberta de dentro de outra tela (ex.: "Como se diz?" em Minhas frases): volta para ela.
  const [host, setHost] = useState<NavTarget | null>(null);
  // Grupo aberto na tela inicial (continua aberto ao voltar de uma ferramenta).
  const [homeGroup, setHomeGroup] = useState<HomeGroupId | null>(null);

  const goHome = () => {
    setMood('idle');
    setHost(null);
    setScreen(host ? ({ name: host } as Screen) : inMetro ? { name: 'metro' } : { name: 'home' });
  };

  const leaveMetro = () => {
    setInMetro(false);
    setScreen({ name: 'home' });
  };

  const { situations = [], scenes = [], stories = [] } = module;
  const flightOn = module.features.includes('test-flight') && experimentEnabled('test-flight');
  const todaySteps = buildTodayPlan(progress, Date.now(), {
    stories,
    chats: [...situations, ...scenes],
    has: {
      ear: module.features.includes('ear') && canSpeak() && seenWords > 0,
      flight: flightOn,
      cases: Boolean(module.caseArchive),
      explain: module.features.includes('explain') && experimentEnabled('explain'),
    },
    flightWaiting: Boolean(openFlight(progress.testFlights) ?? retestDue(progress.testFlights, Date.now())),
    hasWork: plan.due.length + plan.newCount > 0,
  });

  const runPlanStep = (step: PlanStep) => {
    if (step.activity === 'session') {
      if (plan.due.length + plan.newCount > 0) start();
      else if (plan.unseen.length > 0) moreWords();
      else startExtra();
    } else if (step.activity === 'story' && step.targetId) {
      setScreen({ name: 'story', id: step.targetId, key: Date.now(), from: 'stories' });
    } else if (step.activity === 'chat' && step.targetId) {
      const from = scenes.some((x) => x.id === step.targetId) ? 'scenes' : 'situations';
      setScreen({ name: 'chat', id: step.targetId, key: Date.now(), from });
    } else if (step.activity === 'flight') {
      setScreen({ name: 'test-flight' });
    } else if (step.activity === 'case') {
      setScreen({ name: 'cases' });
    } else if (step.activity === 'explain') {
      setScreen({ name: 'explain' });
    } else {
      setScreen({ name: 'ear' });
    }
  };

  /** Registra a atividade no plano de hoje (e o dia de estudo). */
  const markToday = (p: Progress, activity: Activity): Progress => markActivity(registerStudyDay(p, Date.now()), Date.now(), activity);
  const takesOf = (state: TestFlights | undefined) => (state?.flights ?? []).reduce((n, f) => n + (f.first ? 1 : 0) + (f.second ? 1 : 0), 0);

  const navigate = (target: NavTarget, from: NavTarget | null = null) => {
    setHost(from);
    if (target === 'metro') setInMetro(true);
    setScreen({ name: target } as Screen);
  };
  const voiceKey = voiceKeyFor(module.speechLang);
  const scriptDefaults = voiceKey ? startingScripts[voiceKey] : undefined;
  const scriptEnabled = Boolean(scriptDefaults && module.features.includes('conversation-script') && experimentEnabled('conversation-script'));
  const openScript = (returnTo: ScriptReturn) => setScreen({ name: 'conversation-script', returnTo });
  const onScriptMissing = scriptEnabled && module.features.includes('phrase-needs') && experimentEnabled('phrase-needs')
    ? () => setScreen({ name: 'phrase-needs', capture: true })
    : undefined;
  const scriptCapabilities = screen.name === 'conversation-script'
    ? capabilities(progress, Date.now(), speechSupport(canSpeak()))
    : undefined;
  const toolOn = (id: 'phrase-needs' | 'note-process' | 'notebook-import' | 'translation-script' | 'daily-writing') =>
    module.features.includes(id) && experimentEnabled(id);
  const inboxCount = newNotes(progress.notes).length;
  const cardTools = [
    ...(toolOn('phrase-needs') ? [{ emoji: '💬', title: 'Como se diz?', count: newNotes(progress.notes, 'phrase').length, onClick: () => navigate('phrase-needs', 'cards') }] : []),
    ...(toolOn('notebook-import') ? [{ emoji: '📋', title: 'Colar do caderno', onClick: () => navigate('notebook-import', 'cards') }] : []),
    ...(toolOn('note-process') && inboxCount > 0 ? [{ emoji: '📥', title: 'Caixa de entrada', count: inboxCount, onClick: () => navigate('note-process', 'cards') }] : []),
  ];
  const rehearsalTools = [
    ...(scriptEnabled ? [{ emoji: '🎙️', title: 'Preparar 5 frases', onClick: () => openScript({ name: 'situations' }) }] : []),
    ...(toolOn('translation-script') ? [{ emoji: '📝', title: 'Traduzir diálogos', onClick: () => navigate('translation-script', 'situations') }] : []),
  ];
  const soundOn = progress.settings.sounds && pausedMinutes(progress, 'audio', Date.now()) === 0;
  const chatSituation = screen.name === 'chat' ? (screen.from === 'situations' ? situations : scenes).find((s) => s.id === screen.id) : undefined;
  const story = screen.name === 'story' ? (screen.from === 'crew' ? crewChapters : stories).find((s) => s.id === screen.id) : undefined;
  const theme = cosmetic(progress.hangar.theme, 'theme');
  const screenKey = 'key' in screen ? `${screen.name}-${screen.key}` : screen.name;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [screenKey]);

  return (
    <>
      <Aurora mood={mood} colors={theme.colors} />
      <main className="app">
        {(unsaved || store.damaged) && (
          <p role="alert" className="settings-card glass small" style={{ margin: '0 0 14px' }}>
            {unsaved
              ? '⚠️ Não consegui salvar neste aparelho (pode ser falta de espaço). Libere espaço antes de fechar o app.'
              : '⚠️ O progresso deste módulo não pôde ser lido. Guardei o original; para recuperar, volte à central e abra Salvamentos.'}
          </p>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={screenKey}
            className="screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {screen.name === 'home' && (
              <Home
                progress={progress}
                dueCount={plan.due.length}
                newCount={plan.newCount}
                mistakesCount={plan.mistakes.length}
                seenWords={seenWords}
                onStart={start}
                onExtra={startExtra}
                unseenLeft={plan.unseen.length}
                onMoreWords={moreWords}
                aiReady={caller !== null}
                pendingAi={pendingCount}
                onMistakes={startMistakes}
                onNavigate={navigate}
                onResume={(kind) => setProgress((p) => resume(p, kind))}
                nextPlanet={nextPlanet}
                module={module}
                onHub={onHub}
                ship={ship}
                suit={cosmetic(progress.hangar.suit, 'suit')}
                dimStars={plan.due.length}
                steps={todaySteps}
                onStep={runPlanStep}
                group={homeGroup}
                onGroup={setHomeGroup}
              />
            )}
            {screen.name === 'session' && (
              <Session
                noteContext={module.features.includes('note-context') && experimentEnabled('note-context')}
                steps={screen.steps}
                kind={screen.kind}
                pool={plan.pool}
                progress={progress}
                updateProgress={updateProgress}
                setMood={setMood}
                onFinish={finish}
                onExit={() => {
                  mixed?.onExit();
                  goHome();
                }}
                planet={planetOf(screen.planetId)}
                ship={ship}
              />
            )}
            {screen.name === 'result' && (
              <Result
                summary={screen.summary}
                ms={screen.ms}
                planet={planetOf(screen.planetId)}
                ship={ship}
                firstLanding={screen.firstLanding}
                sound={soundOn}
                onDone={mixed ? mixed.onNext : goHome}
                doneLabel={mixed?.nextLabel}
              />
            )}
            {screen.name === 'conversation-script' && scriptEnabled && scriptDefaults && scriptCapabilities && (
              <ConversationScript
                lines={buildConversationScript(progress, module.packs, situations, scriptDefaults, Date.now(), module.mineTitle)}
                audio={scriptCapabilities.audio}
                microphone={scriptCapabilities.mic}
                onMissing={onScriptMissing}
                onBack={() => setScreen(screen.returnTo ?? { name: 'home' })}
              />
            )}
            {screen.name === 'lyrics' && module.speechLang && module.features.includes('lyrics') && experimentEnabled('lyrics') && (
              <Lyrics
                initial={screen.open}
                songs={progress.lyrics ?? []}
                speechLang={module.speechLang}
                cardTitle={module.mineTitle}
                onUpdate={(update) => updateProgress((p) => ({ ...p, lyrics: update(p.lyrics ?? []) }))}
                onCards={(id) => {
                  const at = Date.now();
                  const create = (p: Progress) => {
                    const song = p.lyrics?.find((entry) => entry.id === id);
                    return song ? addCustomItems(p, lyricsToCards(song), at) : p;
                  };
                  const count = create(progress).custom.length - progress.custom.length;
                  if (count > 0) updateProgress(create);
                  return count;
                }}
                items={allPacks.flatMap((p) => p.items)}
                cards={progress.cards}
                dictionaryOn={module.features.includes('dictionary') && experimentEnabled('dictionary')}
                onWordCards={(id, words) => {
                  const lang = langOf(module.speechLang ?? '');
                  const create = (p: Progress) => {
                    const song = p.lyrics?.find((entry) => entry.id === id);
                    return song ? addCustomItems(p, words.map(({ word, pt }) => songWordCard(song, word, pt, lang)), Date.now()) : p;
                  };
                  const count = create(progress).custom.length - progress.custom.length;
                  if (count > 0) updateProgress(create);
                  return count;
                }}
                onTrain={(id) => {
                  const song = progress.lyrics?.find((entry) => entry.id === id);
                  if (!song) return false;
                  const items = matchSongWords(song, allPacks.flatMap((p) => p.items), langOf(module.speechLang ?? '')).matched;
                  const now = Date.now();
                  const due = dueItems(items, progress.cards, now);
                  const fresh = unseenItems(items, progress.cards).slice(0, DEFAULT_SESSION.maxNew);
                  if (due.length + fresh.length > 0) {
                    openSession(buildSession(due, fresh, progress.cards, Math.random), 'normal');
                    return true;
                  }
                  const known = items.filter((item) => progress.cards[item.id]);
                  if (known.length === 0) return false;
                  openSession(quizSteps(shuffle(known, Math.random).slice(0, 12)), 'extra');
                  return true;
                }}
                onBack={goHome}
              />
            )}
            {screen.name === 'test-flight' && module.features.includes('test-flight') && experimentEnabled('test-flight') && (
              <TestFlight
                state={progress.testFlights}
                sources={phraseSources(allPacks, situations, stories)}
                dictionaryLang={module.features.includes('dictionary') && experimentEnabled('dictionary') ? langOf(module.speechLang ?? '') : null}
                cardTitle={module.mineTitle}
                micPaused={pausedMinutes(progress, 'mic', Date.now()) > 0}
                audioOn={pausedMinutes(progress, 'audio', Date.now()) === 0}
                caller={caller}
                onChange={(fn) => updateProgress((p) => {
                  const next = { ...p, testFlights: fn(p.testFlights) };
                  return takesOf(next.testFlights) > takesOf(p.testFlights) ? markToday(next, 'flight') : next;
                })}
                onCard={(en, pt) => {
                  if (plan.pool.some((item) => phraseKey(item.en) === phraseKey(en))) return false;
                  updateProgress((p) => addCustomItems(p, [{ en, pt, origin: 'Voo de teste', deviceVoice: true }], Date.now()));
                  return true;
                }}
                onQueue={module.features.includes('phrase-needs') && experimentEnabled('phrase-needs')
                  ? (text) => {
                      const at = Date.now();
                      const id = crypto.randomUUID();
                      updateProgress((p) => ({ ...p, notes: appendNote(p.notes, id, text, at, 'phrase') }));
                    }
                  : undefined}
                onBack={goHome}
              />
            )}
            {screen.name === 'mission' && module.mission && module.features.includes('mission') && experimentEnabled('mission') && (
              <Mission
                packs={missionPacks(allPacks, module.mission)}
                cards={progress.cards}
                missions={progress.missions}
                kind={module.mission}
                speechLang={module.speechLang}
                target={module.target}
                planetName={(pack) => planetFor(pack).name}
                initialPack={screen.packId}
                onCall={caller && module.features.includes('endurance') ? () => setScreen({ name: 'endurance' }) : undefined}
                onSave={(packId, record) => updateProgress((p) => saveMission(p, packId, record))}
                onBack={screen.packId ? () => setScreen({ name: 'galaxy' }) : goHome}
              />
            )}
            {screen.name === 'explain' && module.features.includes('explain') && experimentEnabled('explain') && (
              <SelfExplain
                initial={screen.open}
                concepts={EXPLAIN_CONCEPTS}
                items={allPacks.flatMap((p) => p.items)}
                cards={progress.cards}
                explanations={progress.explanations}
                custom={progress.custom}
                cardTitle={module.mineTitle}
                onSave={(itemId, text, cited) => updateProgress((p) => markToday(saveExplanation(p, itemId, text, cited, Date.now()), 'explain'))}
                onCard={(card) => updateProgress((p) => addCustomItems(p, [card], Date.now()))}
                onBack={goHome}
              />
            )}
            {screen.name === 'placement' && module.features.includes('placement') && experimentEnabled('placement') && (
              <Placement
                packs={plan.unlocked.filter((p) => p.kind !== 'mine')}
                pool={plan.pool}
                cards={progress.cards}
                placement={progress.placement}
                mode={placementMode(module.modes)}
                sounds={progress.settings.sounds}
                audioOn={!!module.speechLang && pausedMinutes(progress, 'audio', Date.now()) === 0}
                onKnown={(item) => updateProgress((p) => markKnown(p, item.id, Date.now()))}
                onTried={(item) => updateProgress((p) => markTried(p, item.id))}
                onReset={(pack) => updateProgress((p) => resetTried(p, pack))}
                onBack={goHome}
              />
            )}
            {screen.name === 'dictionary' && module.speechLang && module.features.includes('dictionary') && experimentEnabled('dictionary') && (
              <Dictionary
                speechLang={module.speechLang}
                items={allPacks.flatMap((p) => p.items)}
                cardTitle={module.mineTitle}
                onAdd={(en, pt) => {
                  const create = (p: Progress) => addCustomItems(p, [{ en, pt, origin: 'Dicionário', deviceVoice: true }], Date.now());
                  const added = create(progress).custom.length > progress.custom.length;
                  if (added) updateProgress(create);
                  return added;
                }}
                onBack={goHome}
              />
            )}
            {screen.name === 'translation-script' && voiceKey && voiceKey !== 'pt' && module.speechLang
              && module.features.includes('translation-script') && experimentEnabled('translation-script') && (
              <TranslationScripts
                initial={screen.open}
                language={voiceKey}
                speechLang={module.speechLang}
                drafts={progress.translationDrafts}
                audio={pausedMinutes(progress, 'audio', Date.now()) === 0}
                onAnswer={(script, direction, line, text) => updateProgress((p) => ({
                  ...p,
                  translationDrafts: saveTranslation(p.translationDrafts, script, direction, line, text),
                }))}
                onBack={goHome}
              />
            )}
            {screen.name === 'daily-writing' && module.features.includes('daily-writing') && experimentEnabled('daily-writing') && (
              <WritingChallenge progress={progress} items={plan.pool} updateProgress={updateProgress} onBack={goHome} />
            )}
            {screen.name === 'notebook-import' && module.features.includes('notebook-import') && experimentEnabled('notebook-import') && (
              <NotebookImport
                packs={module.packs}
                progress={progress}
                mineTitle={module.mineTitle}
                onImport={(text) => {
                  const at = Date.now();
                  updateProgress((p) => importNotebook(p, text, module.packs, at));
                }}
                onBack={goHome}
              />
            )}
            {screen.name === 'phrase-needs' && module.features.includes('phrase-needs') && experimentEnabled('phrase-needs') && (
              <PhraseNeeds
                first={screen.first}
                notes={progress.notes}
                mineTitle={module.mineTitle}
                startCapture={screen.capture}
                sources={phraseSources(module.packs, situations, stories)}
                onCapture={(text) => {
                  const at = Date.now();
                  const id = crypto.randomUUID();
                  updateProgress((p) => ({ ...p, notes: appendNote(p.notes, id, text, at, 'phrase') }));
                }}
                onResolve={(id, text) => {
                  const at = Date.now();
                  if (resolvePhraseNeed(progress, id, text, at) === progress) return false;
                  updateProgress((p) => resolvePhraseNeed(p, id, text, at));
                  return true;
                }}
                onDiscard={(id) => updateProgress((p) => archiveNote(p, id))}
                onBack={goHome}
              />
            )}
            {screen.name === 'note-process' && module.features.includes('note-process') && experimentEnabled('note-process') && (
              <NotesInbox
                first={screen.first}
                notes={progress.notes}
                mineTitle={module.mineTitle}
                onProcess={(id, draft) => updateProgress((p) => processNote(p, id, draft))}
                onArchive={(id) => updateProgress((p) => archiveNote(p, id))}
                onBack={goHome}
              />
            )}
            {screen.name === 'words' && <Words items={screen.query ? allPacks.flatMap((p) => p.items) : plan.pool} initial={screen.query} progress={progress} onBack={() => setScreen({ name: 'progress' })} />}
            {screen.name === 'situations' && (
              <Situations
                list={situations}
                title="Situações reais"
                intro="Conversas do dia a dia, como no WhatsApp. Escolha ou monte suas respostas, ou fale no microfone. Novas situações liberam conforme você aprende palavras."
                progress={progress}
                seenWords={seenWords}
                onOpen={(id) => setScreen({ name: 'chat', id, key: Date.now(), from: 'situations' })}
                tools={rehearsalTools}
                onBack={goHome}
              />
            )}
            {screen.name === 'scenes' && (
              <Situations
                list={scenes}
                title="Cenas de filme"
                intro="Diálogos originais no clima de filmes: ficção científica, policial, comédia romântica e terror. Cheios de expressões que você ouve no cinema e nas séries. Toque nas narrações 🎬 e nas falas para ver a tradução."
                progress={progress}
                seenWords={seenWords}
                onOpen={(id) => setScreen({ name: 'chat', id, key: Date.now(), from: 'scenes' })}
                onBack={goHome}
              />
            )}
            {screen.name === 'chat' && chatSituation && (
              <Chat
                situation={chatSituation}
                onPrepare={scriptEnabled && screen.from === 'situations' ? () => openScript(screen) : undefined}
                onMissing={screen.from === 'situations' ? onScriptMissing : undefined}
                repeatLines={screen.from === 'situations' && module.features.includes('repeat-lines') && experimentEnabled('repeat-lines')}
                progress={progress}
                updateProgress={updateProgress}
                onComplete={(stars) => setProgress((p) => completeSituation(p, chatSituation.id, stars, Date.now()))}
                onBack={() => setScreen(inMetro ? { name: 'metro' } : screen.from === 'scenes' ? { name: 'scenes' } : { name: 'situations' })}
              />
            )}
            {screen.name === 'stories' && (
              <Stories
                stories={stories}
                progress={progress}
                seenWords={seenWords}
                onOpen={(id) => setScreen({ name: 'story', id, key: Date.now(), from: 'stories' })}
                onBack={goHome}
              />
            )}
            {screen.name === 'story' && story && (
              <StoryReader
                story={story}
                progress={progress}
                onComplete={(score) => setProgress((p) => completeStory(p, story.id, score, Date.now()))}
                onBack={() => setScreen(inMetro ? { name: 'metro' } : screen.from === 'crew' ? { name: 'crew' } : { name: 'stories' })}
              />
            )}
            {screen.name === 'cases' && module.caseArchive && (
              <Cases
                initial={screen.open}
                archive={module.caseArchive}
                progress={progress.cases}
                onSave={(id, record) => setProgress((p) => {
                  const next = { ...p, cases: { ...p.cases, [id]: record } };
                  return record.completed && !p.cases?.[id]?.completed ? markToday(next, 'case') : next;
                })}
                onBack={goHome}
              />
            )}
            {screen.name === 'ear' && (
              <Ear
                pool={plan.pool}
                progress={progress}
                updateProgress={updateProgress}
                onRoundDone={(kind) => setProgress((p) => completeEar(p, kind, Date.now()))}
                onBack={goHome}
              />
            )}
            {screen.name === 'pronunciation' && module.features.includes('pronunciation') && experimentEnabled('pronunciation') && (
              <Pronunciation
                progress={progress}
                setProgress={setProgress}
                sounds={progress.settings.sounds}
                audioPaused={pausedMinutes(progress, 'audio', Date.now()) > 0}
                onBack={goHome}
              />
            )}
            {screen.name === 'music-ear' && module.features.includes('music-ear') && experimentEnabled('music-ear') && (
              <MusicEar audioPaused={pausedMinutes(progress, 'audio', Date.now()) > 0} onBack={goHome} />
            )}
            {screen.name === 'radio'  && module.features.includes('radio') && experimentEnabled('radio') && (
              <Radio
                due={plan.due}
                audioPaused={pausedMinutes(progress, 'audio', Date.now()) > 0}
                onMiss={(id) => setProgress((previous) => recordRadioMiss(previous, id, Date.now()))}
                onBack={goHome}
              />
            )}
            {screen.name === 'progress'  && <ProgressScreen module={module} progress={progress} onBack={goHome} onWords={() => setScreen({ name: 'words' })} />}
            {screen.name === 'settings' && (
              <Settings
                progress={progress}
                setProgress={setProgress}
                aiConfig={aiConfig}
                appearance={appearance}
                onAppearance={onAppearance}
                features={module.features}
                voiceSample={module.speechLang ? (module.packs[0]?.items[0]?.en ?? null) : null}
                onAiConfig={(cfg) => {
                  saveAiConfig(cfg);
                  setAiConfig(cfg);
                }}
                onBack={goHome}
              />
            )}
            {screen.name === 'endurance' && (
              <Endurance
                progress={progress}
                call={caller}
                onPrepare={scriptEnabled ? () => openScript({ name: 'endurance' }) : undefined}
                onMissing={onScriptMissing}
                onFinish={(report) =>
                  setProgress((p) => {
                    const now = Date.now();
                    let next = addCustomItems(
                      p,
                      report.mistakes.filter((m) => m.better).map((m) => ({ en: m.better, pt: m.why_pt.slice(0, 80), ex: m.better, exPt: `Você disse: "${m.said}"` })),
                      now,
                      true,
                    );
                    next = { ...next, calls: { done: next.calls.done + 1, lastAt: now } };
                    return markActivity(registerStudyDay(next, now), now, 'call');
                  })
                }
                onAddWords={(words) => setProgress((p) => addCustomItems(p, words.map((w) => ({ en: w.en, pt: w.pt, ex: w.example })), Date.now()))}
                onSettings={() => setScreen({ name: 'settings' })}
                onBack={goHome}
              />
            )}
            {screen.name === 'journal' && (
              <Journal
                jobs={progress.aiQueue}
                configured={caller !== null}
                online={online}
                syncing={syncing}
                onAdd={(job) => setProgress((p) => enqueue(p, job, Date.now()))}
                onSync={() => void sync()}
                onSettings={() => setScreen({ name: 'settings' })}
                challenge={toolOn('daily-writing') ? <WritingChallenge embedded progress={progress} items={plan.pool} updateProgress={updateProgress} onBack={goHome} /> : undefined}
                onBack={goHome}
              />
            )}
            {screen.name === 'metro' && <Metro steps={todaySteps} onStep={runPlanStep} onBack={leaveMetro} />}
            {screen.name === 'galaxy' && (
              <Galaxy
                packs={allPacks.filter((p) => p.items.length > 0)}
                progress={progress}
                unlockedIds={new Set(plan.unlocked.map((p) => p.id))}
                seenWords={seenWords}
                concepts={module.target === null}
                onExplore={explorePlanet}
                missionIds={new Set(missionPacks(allPacks, module.mission).map((p) => p.id))}
                onMission={module.mission && module.features.includes('mission') && experimentEnabled('mission') ? (packId) => setScreen({ name: 'mission', packId }) : undefined}
                onFocus={(id) => setProgress((p) => ({ ...p, settings: { ...p.settings, focusPack: id } }))}
                onBack={goHome}
              />
            )}
            {screen.name === 'memory' && (
              <Memory
                module={module}
                progress={progress}
                packs={allPacks.filter((p) => p.items.length > 0)}
                setProgress={setProgress}
                onBack={goHome}
              />
            )}
            {screen.name === 'cards' && (
              <Cards
                items={progress.custom}
                title={module.mineTitle}
                language={module.target}
                tools={cardTools}
                onAdd={(card) => setProgress((p) => addCustomItems(p, [card], Date.now()))}
                onRemove={(id) => setProgress((p) => ({ ...p, custom: p.custom.filter((i) => i.id !== id) }))}
                onBack={goHome}
              />
            )}
            {screen.name === 'hangar' && <Hangar progress={progress} setProgress={setProgress} onBack={goHome} />}
            {screen.name === 'crew' && <Crew progress={progress} onOpen={(id) => setScreen({ name: 'story', id, key: Date.now(), from: 'crew' })} onBack={goHome} />}
            {screen.name === 'capsule' && <Capsule progress={progress} setProgress={setProgress} onBack={goHome} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <MedalToast queue={toasts} onDone={() => setToasts((t) => t.slice(1))} sound={soundOn} />
    </>
  );
}
