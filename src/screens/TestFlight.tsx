import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { IconArrowLeft, IconMic } from '../components/Icons';
import { SpeakButton } from '../components/SpeakButton';
import { StoredAudio } from '../components/StoredAudio';
import type { AiCaller } from '../lib/ai';
import { formatDuration } from '../lib/capsule';
import { flightAudio } from '../lib/capsuleStore';
import { reverseLookup } from '../lib/dictionary';
import { loadDictionary } from '../lib/dictionaryStore';
import { similarPhrases } from '../lib/phraseNeeds';
import { phraseKey, type PhrasePair } from '../lib/phraseText';
import type { AiMistake } from '../lib/progress';
import { canRecord, startRecording, type Recording } from '../lib/recorder';
import { stopSpeaking } from '../lib/speech';
import { DAY } from '../lib/srs';
import { inTarget } from '../lib/subject';
import {
  CAUSE_LABEL, FLIGHT_MAX_MS, KEEP_TOPICS, MAX_SNAGS, QUICK_SECONDS, RETEST_DAYS,
  addSnag, audiosToDrop, commonCause, confusionQuiz, dropFlight, exampleFor, forgetAudios, nextSnag, nextTopic, openFlight, patchSnag,
  quickRound, removeSnag, retestDue, startFlight, topicById, updateFlight,
  type Flight, type Snag, type SnagCause, type Take, type TestFlights,
} from '../lib/testFlight';

type Change = (fn: (state: TestFlights | undefined) => TestFlights | undefined) => void;

interface Props {
  state: TestFlights | undefined;
  /** Frases que o app já tem (pacotes, conversas, histórias e cartões do João). */
  sources: readonly PhrasePair[];
  /** Idioma do dicionário offline, ou null se estiver desligado. */
  dictionaryLang: string | null;
  cardTitle: string;
  micPaused: boolean;
  audioOn: boolean;
  /** Servidor da IA, quando configurado: só é usado quando o João pede. */
  caller: AiCaller | null;
  onChange: Change;
  /** Cria o cartão; false se a frase já existe. */
  onCard: (en: string, pt: string) => boolean;
  /** Manda para a fila "Como se diz?". */
  onQueue?: (pt: string) => void;
  onBack: () => void;
}

const CAUSES: SnagCause[] = ['unknown', 'confused', 'blank'];
const CAUSE_TIP: Record<SnagCause, string> = {
  unknown: 'Faltou vocabulário: os cartões novos e as histórias ajudam mais.',
  confused: 'Duas formas estão se misturando: compare os exemplos lado a lado.',
  blank: 'Você sabe, mas demora a sair: a fala rápida é o melhor treino.',
};
const STEPS = ['Decolar', 'Caixa-preta', 'Reparo', 'Novo voo'];
const STAGE_INDEX: Record<Flight['stage'], number> = { takeoff: 0, blackbox: 1, repair: 2, reflight: 3, done: 4 };
const dateText = (ms: number) => new Date(ms).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
const plain = { margin: 0 } as const;

/** Voo de teste (beta): falar sem preparo, achar as travas, reparar e falar de novo. */
export function TestFlight(props: Props) {
  const { state, onChange, onBack } = props;
  const heading = useRef<HTMLHeadingElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [topic, setTopic] = useState(() => nextTopic(state?.flights ?? []));
  const flight = state?.flights.find((f) => f.id === openId);
  const pending = openFlight(state);
  const retest = retestDue(state, Date.now());
  const cause = commonCause(state);
  const past = (state?.flights ?? []).filter((f) => f.stage === 'done').reverse();

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [openId, flight?.stage]);
  useEffect(() => stopSpeaking, []);

  const launch = (topicId: string, retestOf?: string) => {
    const now = Date.now();
    onChange((s) => startFlight(s, topicId, now, retestOf));
    setOpenId(`voo-${now}`);
  };
  const discard = (f: Flight) => {
    if (!window.confirm('Descartar este voo? A gravação e as travas dele serão apagadas. Os cartões que você criou continuam.')) return;
    onChange((s) => dropFlight(s, f.id));
    for (const id of [f.first?.audioId, f.second?.audioId]) if (id) void flightAudio.remove(id).catch(() => undefined);
    setOpenId(null);
  };

  return (
    <section className="screen" aria-label="Voo de teste">
      <div className="topbar">
        <button type="button" className="icon-btn" aria-label="Voltar" onClick={flight ? () => setOpenId(null) : onBack}><IconArrowLeft /></button>
        <h1 className="page-title" tabIndex={-1} ref={heading}>Voo de teste</h1>
        <span className="beta-tag">beta</span>
      </div>

      {flight ? (
        <>
          {flight.stage !== 'done' && (
            <p className="mission-tag" style={plain}>
              {STAGE_INDEX[flight.stage] + 1} de {STEPS.length} · {STEPS[STAGE_INDEX[flight.stage]]}
            </p>
          )}
          <div>
            <p className="prompt-word small" style={plain}>{topicById(flight.topicId).pt}</p>
            <p className="muted" style={plain}>{topicById(flight.topicId).en}</p>
          </div>
          <FlightView key={`${flight.id}-${flight.stage}`} {...props} flight={flight} onClose={() => setOpenId(null)} />
          {flight.stage !== 'done' && (
            <button type="button" className="link-btn" onClick={() => discard(flight)}>Descartar este voo</button>
          )}
        </>
      ) : (
        <>
          <p className="muted" style={plain}>
            Fale sem preparo, descubra onde travou, repare e fale de novo. Pode parar no meio e continuar depois.
          </p>
          {pending ? (
            <div className="settings-card glass">
              <p style={{ ...plain, fontWeight: 700 }}>Voo em andamento: {topicById(pending.topicId).pt}</p>
              <p className="muted small" style={plain}>Você parou em: {STEPS[STAGE_INDEX[pending.stage]]}.</p>
              <button type="button" className="btn btn-primary btn-block" onClick={() => setOpenId(pending.id)}>Continuar</button>
            </div>
          ) : (
            <>
              {retest && (
                <div className="settings-card glass">
                  <p style={{ ...plain, fontWeight: 700 }}>🔁 Que tal repetir: {topicById(retest.topicId).pt}?</p>
                  <p className="muted small" style={plain}>Fale de novo sem ver as soluções, para conferir o que ficou. Só se quiser.</p>
                  <button type="button" className="btn btn-ghost btn-block" onClick={() => launch(retest.topicId, retest.id)}>Fazer o reteste</button>
                </div>
              )}
              <div className="settings-card glass">
                <p className="eyebrow">Tema</p>
                <p style={{ ...plain, fontWeight: 700 }}>{topic.pt}</p>
                <p className="muted small" style={plain}>{topic.en}</p>
                <button type="button" className="btn btn-primary btn-block" onClick={() => launch(topic.id)}>🛫 Decolar</button>
                <button type="button" className="link-btn" onClick={() => {
                  let next = topic;
                  // Outro tema qualquer, diferente do que está na tela.
                  for (let i = 0; next.id === topic.id && i < 20; i++) next = nextTopic(i < 10 ? state?.flights ?? [] : []);
                  setTopic(next);
                }}>Outro tema</button>
              </div>
            </>
          )}
          {cause && (
            <p className="glass note-form" style={plain}>
              <span>A trava que mais se repete: <strong>{CAUSE_LABEL[cause].toLowerCase()}</strong>. {CAUSE_TIP[cause]}</span>
            </p>
          )}
          {past.length > 0 && (
            <>
              <p className="eyebrow">Voos anteriores</p>
              <ul className="situation-list">
                {past.slice(0, 20).map((f) => (
                  <li key={f.id}>
                    <button type="button" className="situation glass" onClick={() => setOpenId(f.id)}>
                      <span className="texts"><strong>{topicById(f.topicId).pt}</strong><span>{f.retestOf ? 'Reteste · ' : ''}{dateText(f.startedAt)}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="muted small" style={plain}>
            🔒 Os áudios ficam só neste aparelho (não vão para a nuvem nem para as cópias). O app guarda os dos {KEEP_TOPICS} últimos temas e avisa antes de apagar os antigos.
          </p>
        </>
      )}
    </section>
  );
}

function FlightView(props: Props & { flight: Flight; onClose: () => void }) {
  const { flight, state, onChange, onClose } = props;
  const patch = (fn: (f: Flight) => Flight) => onChange((s) => updateFlight(s, flight.id, fn));
  const origin = flight.retestOf ? state?.flights.find((f) => f.id === flight.retestOf) : undefined;

  if (flight.stage === 'takeoff') {
    return <TakeStep {...props} slot="first" onTaken={(take) => patch((f) => ({ ...f, first: take, stage: 'blackbox' }))} />;
  }
  if (flight.stage === 'blackbox') return <BlackBox {...props} origin={origin} patch={patch} />;
  if (flight.stage === 'repair') {
    const snag = nextSnag(flight);
    if (snag) return <Repair key={snag.id} {...props} snag={snag} patch={patch} />;
    return (
      <div className="settings-card glass">
        <p style={{ ...plain, fontWeight: 700 }}>Reparos prontos 🔧</p>
        <p className="muted small" style={plain}>Agora fale sobre o mesmo tema de novo, tentando usar o que reparou.</p>
        <button type="button" className="btn btn-primary btn-block" autoFocus onClick={() => patch((f) => ({ ...f, stage: 'reflight' }))}>Ir para o novo voo</button>
      </div>
    );
  }
  if (flight.stage === 'reflight') {
    return <TakeStep {...props} slot="second" onTaken={(take) => patch((f) => ({ ...f, second: take, stage: 'done', doneAt: take.at }))} />;
  }
  return (
    <>
      <div className="settings-card glass">
        <p style={{ ...plain, fontWeight: 700 }}>Antes e depois</p>
        <TakeView take={flight.first} label="Antes" />
        <TakeView take={flight.second} label="Depois" />
      </div>
      {origin && (
        <div className="settings-card glass">
          <p style={{ ...plain, fontWeight: 700 }}>No primeiro voo deste tema ({dateText(origin.startedAt)})</p>
          <TakeView take={origin.second ?? origin.first} label="Naquele dia" />
        </div>
      )}
      <SnagList snags={flight.snags} title="O que você reparou" />
      {!flight.retestOf && flight.doneAt !== undefined && (
        <p className="muted small" style={plain}>A partir de {dateText(flight.doneAt + RETEST_DAYS * DAY)}, o app sugere repetir este tema. Sem prazo.</p>
      )}
      <button type="button" className="btn btn-primary btn-block" onClick={onClose}>Concluir</button>
    </>
  );
}

function SnagList({ snags, title }: { snags: readonly Snag[]; title: string }) {
  const solved = snags.filter((s) => s.solution);
  if (solved.length === 0) return null;
  return (
    <div className="settings-card glass">
      <p style={{ ...plain, fontWeight: 700 }}>{title}</p>
      {solved.map((s) => <p key={s.id} style={plain}><strong>{s.solution}</strong> <span className="muted">· {s.pt}</span></p>)}
    </div>
  );
}

function TakeView({ take, label }: { take: Take | undefined; label: string }) {
  if (!take) return null;
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <p className="muted small" style={plain}>{label}{take.durationMs ? ` · ${formatDuration(take.durationMs)}` : ''}</p>
      {take.audioId && <StoredAudio id={take.audioId} load={flightAudio.load} label={`${label}: ouvir a gravação`} />}
      {take.text && <p style={{ ...plain, whiteSpace: 'pre-wrap' }}>{take.text}</p>}
      {!take.audioId && !take.text && <p className="muted small" style={plain}>O áudio deste tema já foi apagado do aparelho.</p>}
    </div>
  );
}

/** Gravação (ou texto) do voo. Avisa antes de apagar os áudios de temas antigos. */
function TakeStep({ flight, slot, state, micPaused, onChange, onTaken }: Props & { flight: Flight; slot: 'first' | 'second'; onTaken: (take: Take) => void }) {
  const supported = canRecord() && !micPaused;
  const [writing, setWriting] = useState(!supported);
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [draft, setDraft] = useState<{ blob: Blob; durationMs: number; url: string } | null>(null);
  const [error, setError] = useState('');
  const rec = useRef<Recording | null>(null);
  const url = useRef<string | null>(null);
  const alive = useRef(true);
  const drop = audiosToDrop(state, flight.topicId);

  const clearDraft = () => {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
    setDraft(null);
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      rec.current?.cancel();
      rec.current = null;
      if (url.current) URL.revokeObjectURL(url.current);
    };
  }, []);

  const stop = async () => {
    const current = rec.current;
    if (!current) return;
    rec.current = null;
    setRecording(false);
    const out = await current.stop();
    if (!alive.current) return;
    url.current = URL.createObjectURL(out.blob);
    setDraft({ blob: out.blob, durationMs: out.durationMs, url: url.current });
  };
  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = setInterval(() => {
      const ms = Date.now() - started;
      setElapsed(ms);
      if (ms >= FLIGHT_MAX_MS) void stop();
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);

  const start = async () => {
    setError('');
    clearDraft();
    stopSpeaking();
    setBusy(true);
    try {
      const next = await startRecording('audio');
      if (!alive.current) return next.cancel();
      rec.current = next;
      setElapsed(0);
      setRecording(true);
    } catch {
      setError('Não consegui acessar o microfone. Libere a permissão e tente de novo, ou escreva.');
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const keep = async () => {
    if (!draft || busy) return;
    const names = drop.topics.map((id) => `"${topicById(id).pt}"`).join(', ');
    if (drop.audioIds.length > 0 && !window.confirm(`Para guardar esta gravação, os áudios do tema ${names} serão apagados deste aparelho. As travas e os cartões continuam. Pode apagar?`)) return;
    const at = Date.now();
    const audioId = `${flight.id}-${slot}-${at}`;
    setBusy(true);
    try {
      await flightAudio.save(audioId, draft.blob);
    } catch {
      setBusy(false);
      setError('Não consegui guardar a gravação. Verifique se há espaço no aparelho.');
      return;
    }
    onChange((s) => forgetAudios(s, drop.audioIds));
    onTaken({ at, audioId, durationMs: draft.durationMs });
    for (const id of drop.audioIds) void flightAudio.remove(id).catch(() => undefined);
  };

  return (
    <>
      <p className="muted" style={plain}>
        {slot === 'first' ? 'Fale o que vier, sem preparar e sem consultar. Travar faz parte.' : 'O mesmo tema, de novo. Tente usar o que você reparou.'}
      </p>
      {error && <p className="chat-feedback" role="alert">{error}</p>}
      {writing ? (
        <form className="options" onSubmit={(event) => { event.preventDefault(); if (text.trim()) onTaken({ at: Date.now(), text: text.trim() }); }}>
          {!supported && <p className="muted small" style={plain}>{micPaused ? 'O microfone está pausado. Escreva por agora.' : 'Este navegador não consegue gravar. Escreva por agora.'}</p>}
          <textarea className="type-input import-box journal-box" rows={7} value={text} onChange={(event) => setText(event.target.value)}
            aria-label={`Seu texto${inTarget()}`} placeholder={`Escreva${inTarget()}, sem consultar…`} />
          <button type="submit" className="btn btn-primary btn-block" disabled={!text.trim()}>Guardar texto</button>
          {supported && <button type="button" className="link-btn" onClick={() => setWriting(false)}>Prefiro gravar</button>}
        </form>
      ) : recording ? (
        <div className="rec-box">
          <p className="rec-time"><span className="rec-dot" aria-hidden="true" /> Gravando {formatDuration(elapsed)} / {formatDuration(FLIGHT_MAX_MS)}</p>
          <button type="button" className="btn btn-bad btn-block" onClick={() => void stop()}>Parar</button>
        </div>
      ) : draft ? (
        <div className="rec-box">
          <audio controls src={draft.url} className="capsule-audio" aria-label="Ouvir a gravação" />
          <div className="row">
            <button type="button" className="btn btn-ghost" style={{ flex: 1 }} disabled={busy} onClick={clearDraft}>Regravar</button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={busy} onClick={() => void keep()}>Usar esta</button>
          </div>
        </div>
      ) : (
        <div className="rec-box">
          <button type="button" className="mic-btn" disabled={busy} onClick={() => void start()} aria-label="Gravar"><IconMic /></button>
          <p className="muted small" style={plain}>Até 2 minutos. O áudio fica só neste aparelho.</p>
          <button type="button" className="link-btn" onClick={() => setWriting(true)}>Não posso gravar: vou escrever</button>
        </div>
      )}
    </>
  );
}

/** Ouvir e marcar até 3 travas. */
function BlackBox({ flight, origin, caller, patch }: Props & { flight: Flight; origin?: Flight; patch: (fn: (f: Flight) => Flight) => void }) {
  const [pt, setPt] = useState('');
  const [cause, setCause] = useState<SnagCause | null>(null);
  const full = flight.snags.length >= MAX_SNAGS;
  return (
    <>
      <div className="settings-card glass">
        <p style={{ ...plain, fontWeight: 700 }}>{flight.first?.audioId ? 'Ouça e repare onde travou' : 'Releia e repare onde travou'}</p>
        <TakeView take={flight.first} label="Seu voo" />
        {flight.first && <Correction take={flight.first} caller={caller} onText={(text) => patch((f) => (f.first ? { ...f, first: { ...f.first, text } } : f))} />}
      </div>
      {origin && <SnagList snags={origin.snags} title="Da outra vez você reparou isto. Saiu agora?" />}
      {flight.snags.length > 0 && (
        <ul className="situation-list">
          {flight.snags.map((s) => (
            <li key={s.id} className="glass note-form">
              <span><strong>{s.pt}</strong> <span className="muted">· {CAUSE_LABEL[s.cause].toLowerCase()}</span></span>
              <button type="button" className="link-btn" onClick={() => patch((f) => removeSnag(f, s.id))} aria-label={`Tirar a trava ${s.pt}`}>Tirar</button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <form className="settings-card glass" onSubmit={(event) => {
          event.preventDefault();
          if (!pt.trim() || !cause) return;
          const now = Date.now();
          patch((f) => addSnag(f, pt, cause, now));
          setPt('');
          setCause(null);
        }}>
          <label className="muted small" style={{ display: 'grid', gap: 6 }}>
            Trava {flight.snags.length + 1} de até {MAX_SNAGS}: o que você queria dizer, em português?
            <input className="type-input" lang="pt-BR" value={pt} onChange={(event) => setPt(event.target.value)} placeholder="Ex.: peguei o metrô" />
          </label>
          <div className="bank" role="group" aria-label="Por que travou?" style={{ justifyContent: 'flex-start' }}>
            {CAUSES.map((c) => (
              <button key={c} type="button" aria-pressed={cause === c} className={`chip${cause === c ? ' on' : ''}`} onClick={() => setCause(c)}>{CAUSE_LABEL[c]}</button>
            ))}
          </div>
          <button type="submit" className="btn btn-ghost btn-block" disabled={!pt.trim() || !cause}>Marcar trava</button>
        </form>
      )}
      <button type="button" className="btn btn-primary btn-block" onClick={() => patch((f) => ({ ...f, stage: f.snags.length ? 'repair' : 'reflight' }))}>
        {flight.snags.length ? 'Ir para o reparo' : 'Não travei: ir para o novo voo'}
      </button>
    </>
  );
}

interface CorrectionResult { corrected: string; natural: string; mistakes: AiMistake[]; tip: string }

/** Correção pela IA, só quando o João toca no botão. Do áudio, corrige o texto que ele transcrever. */
function Correction({ take, caller, onText }: { take: Take; caller: AiCaller | null; onText: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(take.text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<CorrectionResult | null>(null);
  if (!caller) return null;
  const ask = async () => {
    setBusy(true);
    setError('');
    if (take.audioId && text.trim() !== take.text) onText(text.trim());
    try {
      const r = await caller('/correct', { kind: 'diary', text: text.trim() });
      setResult({
        corrected: String(r.corrected ?? ''), natural: String(r.natural ?? ''), tip: String(r.tip_pt ?? ''),
        mistakes: Array.isArray(r.mistakes) ? (r.mistakes as AiMistake[]) : [],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não consegui corrigir agora.');
    } finally {
      setBusy(false);
    }
  };
  if (!open) return <button type="button" className="link-btn" onClick={() => setOpen(true)}>Pedir correção da IA (opcional)</button>;
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {take.audioId && (
        <label className="muted small" style={{ display: 'grid', gap: 6 }}>
          Escreva o que você disse (o áudio não é enviado, só este texto)
          <textarea className="type-input import-box" rows={4} value={text} onChange={(event) => setText(event.target.value)} />
        </label>
      )}
      <button type="button" className="btn btn-ghost btn-block" disabled={busy || !text.trim()} onClick={() => void ask()}>{busy ? 'Corrigindo…' : 'Corrigir com a IA'}</button>
      {error && <p className="chat-feedback" role="alert">{error}</p>}
      {result && (
        <div className="job-result" role="status">
          <ul className="mistake-list">
            {result.mistakes.map((m, i) => <li key={i}><span className="said">{m.said}</span><span className="better">→ {m.better}</span><span className="muted small">{m.why_pt}</span></li>)}
          </ul>
          <p className="small" style={plain}><strong>Corrigido:</strong> {result.corrected}</p>
          <p className="small" style={plain}><strong>Mais natural:</strong> {result.natural}</p>
          {result.tip && <p className="tip">💡 {result.tip}</p>}
        </div>
      )}
    </div>
  );
}

/** Uma trava: tentativa → solução confirmada → treino conforme a causa. */
function Repair(props: Props & { flight: Flight; snag: Snag; patch: (fn: (f: Flight) => Flight) => void }) {
  const { snag, flight, patch, sources, dictionaryLang, onQueue, audioOn } = props;
  const [attempt, setAttempt] = useState('');
  const [solution, setSolution] = useState(snag.attempt ?? '');
  const [other, setOther] = useState(snag.other ?? '');
  const [fromDict, setFromDict] = useState<PhrasePair[]>([]);
  const set = (change: Partial<Omit<Snag, 'id'>>) => patch((f) => patchSnag(f, snag.id, change));
  const hints = useMemo(() => similarPhrases(snag.pt, sources), [snag.pt]);
  const tried = snag.attempt !== undefined;

  useEffect(() => {
    if (!tried || !dictionaryLang) return;
    let alive = true;
    void loadDictionary(dictionaryLang).then((dict) => { if (alive && dict) setFromDict(reverseLookup(dict, snag.pt)); });
    return () => { alive = false; };
  }, [tried, dictionaryLang, snag.pt]);

  const header: ReactNode = (
    <div>
      <p className="muted small" style={plain}>Trava {flight.snags.indexOf(snag) + 1} de {flight.snags.length} · {CAUSE_LABEL[snag.cause].toLowerCase()}</p>
      <p style={{ ...plain, fontWeight: 700, fontSize: 20 }}>"{snag.pt}"</p>
    </div>
  );

  if (!tried) {
    return (
      <form className="settings-card glass" onSubmit={(event) => { event.preventDefault(); if (attempt.trim()) { setSolution(attempt.trim()); set({ attempt: attempt.trim() }); } }}>
        {header}
        <label className="muted small" style={{ display: 'grid', gap: 6 }}>
          Tente primeiro: como você diria{inTarget()}?
          <input className="type-input" value={attempt} onChange={(event) => setAttempt(event.target.value)} autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} />
        </label>
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={() => set({ attempt: '' })}>Pular</button>
          <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={!attempt.trim()}>Ver soluções</button>
        </div>
      </form>
    );
  }

  if (!snag.solution) {
    // Frases do app (conferidas) antes; o dicionário vem depois, marcado para conferir.
    const seen = new Set(hints.map((p) => phraseKey(p.en)));
    const all = [...hints, ...fromDict.filter((p) => !seen.has(phraseKey(p.en))).map((p) => ({ ...p, pt: `${p.pt} (dicionário: confira)` }))];
    const needOther = snag.cause === 'confused';
    const same = needOther && phraseKey(other) === phraseKey(solution);
    return (
      <form className="settings-card glass" onSubmit={(event) => {
        event.preventDefault();
        if (!solution.trim() || (needOther && (!other.trim() || same))) return;
        set({ solution: solution.trim(), ...(needOther && { other: other.trim() }) });
      }}>
        {header}
        {snag.attempt && <p style={plain}><span className="muted">Sua tentativa:</span> {snag.attempt}</p>}
        <p className="muted small" style={plain}>{all.length ? 'Parecidas no app (toque para usar e ajuste):' : 'Não achei nada parecido no app.'}</p>
        {all.map((p) => (
          <button key={p.en} type="button" className="option" onClick={() => setSolution(p.en)}><span>{p.en} <span className="muted small">· {p.pt}</span></span></button>
        ))}
        <label className="muted small" style={{ display: 'grid', gap: 6 }}>
          A frase certa (confirme ou corrija)
          <input className="type-input" value={solution} onChange={(event) => setSolution(event.target.value)} autoComplete="off" spellCheck={false} />
        </label>
        {needOther && (
          <label className="muted small" style={{ display: 'grid', gap: 6 }}>
            Com o que você confundiu?
            <input className="type-input" value={other} onChange={(event) => setOther(event.target.value)} autoComplete="off" spellCheck={false} />
            {same && other.trim() && <span>As duas formas estão iguais.</span>}
          </label>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={!solution.trim() || (needOther && (!other.trim() || same))}>Confirmar e treinar</button>
        <button type="button" className="link-btn" onClick={() => { onQueue?.(snag.pt); set({ trained: true }); }}>
          {onQueue ? 'Não achei: guardar em "Como se diz?" e seguir' : 'Pular esta trava'}
        </button>
      </form>
    );
  }

  const done = () => set({ trained: true });
  return (
    <div className="settings-card glass">
      {header}
      {snag.cause === 'unknown' && (
        <div className="row" style={{ alignItems: 'center' }}>
          <p style={{ ...plain, flex: 1, fontWeight: 700 }}>{snag.solution}</p>
          {audioOn && <SpeakButton text={snag.solution} size="small" deviceVoice />}
        </div>
      )}
      {snag.cause === 'unknown' && <NewCard {...props} onDone={done} />}
      {snag.cause === 'confused' && <Compare {...props} onDone={done} />}
      {snag.cause === 'blank' && <QuickSpeech {...props} onDone={done} />}
    </div>
  );
}

type Train = Props & { snag: Snag; onDone: () => void };

function NewCard({ snag, cardTitle, onCard, onDone }: Train) {
  const [created, setCreated] = useState<boolean | null>(null);
  if (created !== null) {
    return (
      <>
        <p role="status" style={plain}>{created ? `Cartão em ${cardTitle}: vai aparecer nas suas viagens.` : 'Essa frase já está nos seus cartões: não dupliquei.'}</p>
        <button type="button" className="btn btn-primary btn-block" autoFocus onClick={onDone}>Seguir</button>
      </>
    );
  }
  return (
    <>
      <p className="muted small" style={plain}>Vira um cartão em {cardTitle} e entra nas suas revisões.</p>
      <button type="button" className="btn btn-primary btn-block" onClick={() => setCreated(onCard(snag.solution ?? '', snag.pt))}>Criar cartão</button>
      <button type="button" className="link-btn" onClick={onDone}>Seguir sem cartão</button>
    </>
  );
}

function Compare({ snag, sources, onDone }: Train) {
  const right = snag.solution ?? '';
  const wrong = snag.other ?? '';
  const [own, setOwn] = useState({ right: '', other: '' });
  const found = useMemo(() => ({ right: exampleFor(right, sources), other: exampleFor(wrong, sources) }), [right, wrong]);
  const ex = {
    right: found.right ?? (own.right.trim() ? { en: own.right.trim(), pt: '' } : null),
    other: found.other ?? (own.other.trim() ? { en: own.other.trim(), pt: '' } : null),
  };
  const [quiz, setQuiz] = useState<ReturnType<typeof confusionQuiz> | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const q = quiz?.[i];

  if (q) {
    return (
      <>
        <p style={{ ...plain, fontWeight: 700 }}>{q.prompt}</p>
        {q.hint && <p className="muted small" style={plain}>{q.hint}</p>}
        {q.options.map((option) => (
          <button key={option} type="button" disabled={picked !== null} onClick={() => setPicked(option)}
            className={`option${picked === null ? '' : option === q.answer ? ' is-correct' : option === picked ? ' is-wrong' : ' is-dim'}`}><span>{option}</span></button>
        ))}
        {picked !== null && (
          <button type="button" className="btn btn-primary btn-block" autoFocus onClick={() => { if (i + 1 >= (quiz?.length ?? 0)) onDone(); else { setI(i + 1); setPicked(null); } }}>
            {picked === q.answer ? 'Isso! Seguir' : `Aqui é "${q.answer}". Seguir`}
          </button>
        )}
      </>
    );
  }
  const side = (key: 'right' | 'other', form: string, label: string) => (
    <div style={{ display: 'grid', gap: 4, alignContent: 'start', minWidth: 0 }}>
      <span className="muted small">{label}</span>
      <strong style={{ overflowWrap: 'anywhere' }}>{form}</strong>
      {found[key] ? <span className="small">{found[key].en}<br /><span className="muted">{found[key].pt}</span></span> : (
        <textarea className="type-input import-box" rows={3} style={{ fontSize: 16 }} aria-label={`Escreva um exemplo com ${form}`} placeholder="Escreva um exemplo"
          value={own[key]} onChange={(event) => setOwn((o) => ({ ...o, [key]: event.target.value }))} />
      )}
    </div>
  );
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {side('right', right, 'O que você queria')}
        {side('other', wrong, 'Com o que confundiu')}
      </div>
      {(!found.right || !found.other) && <p className="muted small" style={plain}>Sem exemplo no app para uma das formas: escreva um seu, se quiser.</p>}
      <button type="button" className="btn btn-primary btn-block" onClick={() => setQuiz(confusionQuiz(snag, ex.right, ex.other))}>Escolher em contexto</button>
    </>
  );
}

function QuickSpeech({ snag, state, cardTitle, audioOn, onCard, onDone }: Train) {
  const [round] = useState(() => quickRound(state, snag));
  const [i, setI] = useState(-1);
  const [left, setLeft] = useState(QUICK_SECONDS);
  const [shown, setShown] = useState(false);
  const [carded, setCarded] = useState(false);
  const item = round[i];

  useEffect(() => {
    if (!item || shown) return;
    const end = Date.now() + QUICK_SECONDS * 1000;
    const timer = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setShown(true);
    }, 100);
    return () => clearInterval(timer);
  }, [i, shown]);

  const next = () => { stopSpeaking(); setLeft(QUICK_SECONDS); setShown(false); setI(i + 1); };

  if (i < 0) {
    return (
      <>
        <p className="muted small" style={plain}>Fala rápida: você vê o português e tem {QUICK_SECONDS} segundos para falar em voz alta. Se não sair, a frase aparece e segue. Nada conta como erro.</p>
        <button type="button" className="btn btn-primary btn-block" onClick={next}>Começar</button>
      </>
    );
  }
  if (!item) {
    return (
      <>
        <p style={plain}>Rodada completa. A frase: <strong>{snag.solution}</strong></p>
        <button type="button" className="btn btn-primary btn-block" autoFocus onClick={onDone}>Seguir</button>
        <button type="button" className="link-btn" disabled={carded} onClick={() => { onCard(snag.solution ?? '', snag.pt); setCarded(true); }}>
          {carded ? 'Está nas suas revisões' : `Guardar em ${cardTitle} para revisar`}
        </button>
      </>
    );
  }
  return (
    <>
      <p className="mission-tag" style={plain}>{i + 1} de {round.length}{shown ? '' : ` · ${left} s`}</p>
      <p className="prompt-word small" style={plain}>{item.pt}</p>
      {shown ? (
        <>
          <div className="row" style={{ alignItems: 'center' }} role="status">
            <p style={{ ...plain, flex: 1, fontWeight: 700 }}>{item.en}</p>
            {audioOn && <SpeakButton text={item.en} size="small" deviceVoice />}
          </div>
          <button type="button" className="btn btn-primary btn-block" autoFocus onClick={next}>Próxima</button>
        </>
      ) : (
        <button type="button" className="btn btn-ghost btn-block" onClick={() => setShown(true)}>Já falei: ver a frase</button>
      )}
    </>
  );
}
