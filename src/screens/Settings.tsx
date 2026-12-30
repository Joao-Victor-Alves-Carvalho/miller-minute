import { useEffect, useRef, useState, type ChangeEvent, type Dispatch, type SetStateAction } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { saveFile } from '../lib/files';
import { AiError, makeCaller, normalizeUrl, type AiConfig } from '../lib/ai';
import { backupJson, decodeBackup, describe, encodeBackup } from '../lib/backup';
import { buildReminderIcs, parseTime } from '../lib/ics';
import type { Appearance, Progress, Settings as SettingsT } from '../lib/progress';
import { disablePush, enablePush, pushStatus, testNotification, type PushStatus } from '../lib/push';
import { syncNow } from '../lib/sync';
import { inTarget } from '../lib/subject';
import { VoicePanel } from '../components/VoicePanel';
import { EXPERIMENTS, MEMORY_BETA_AVAILABLE, experimentEnabled, memoryEnabled, setExperimentEnabled, setMemoryEnabled } from '../lib/beta';
import type { Feature } from '../data/modules';
import { playCorrect } from '../lib/sfx';

const APP_URL = 'https://joao-victor-alves-carvalho.github.io/miller-minute/';

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <button type="button" className="btn btn-ghost switch setting-toggle" role="switch" aria-checked={on} onClick={onChange}>
      {label} <span className="track" aria-hidden="true" />
    </button>
  );
}

function Choice<T extends number>({ value, options, onChange, suffix }: { value: T; options: T[]; onChange: (v: T) => void; suffix: string }) {
  return (
    <div className="choice-row" role="radiogroup">
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={o === value} className={`choice${o === value ? ' on' : ''}`} onClick={() => onChange(o)}>
          {o} {suffix}
        </button>
      ))}
    </div>
  );
}

const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: 'dark', label: '🌙 Escuro' },
  { value: 'light', label: '☀️ Claro' },
  { value: 'system', label: '📱 Automático' },
];

interface SettingsProps {
  progress: Progress;
  setProgress: Dispatch<SetStateAction<Progress>>;
  aiConfig: AiConfig | null;
  appearance: Appearance;
  onAppearance: (a: Appearance) => void;
  /** Texto de exemplo para o botão "Testar voz" (null = módulo sem voz). */
  voiceSample: string | null;
  features: readonly Feature[];
  onAiConfig: (cfg: AiConfig | null) => void;
  onBack: () => void;
}

export function Settings({ progress, setProgress, aiConfig, onAiConfig, onBack, appearance, onAppearance, voiceSample, features }: SettingsProps) {
  const [memoryOn, setMemoryOn] = useState(memoryEnabled);
  const [experimentState, setExperimentState] = useState(() =>
    Object.fromEntries(EXPERIMENTS.map(({ id }) => [id, experimentEnabled(id)])),
  );
  const experiments = EXPERIMENTS.filter(({ id, available }) => available && (id === 'sync' || features.includes(id)));
  const [msg, setMsg] = useState<string | null>(null);
  const [aiUrl, setAiUrl] = useState(aiConfig?.url ?? '');
  const [aiCode, setAiCode] = useState(aiConfig?.code ?? '');
  const [aiState, setAiState] = useState<{ kind: 'idle' | 'testing' | 'ok' | 'error'; text?: string }>({ kind: aiConfig ? 'ok' : 'idle' });
  const [importText, setImportText] = useState('');
  const [pending, setPending] = useState<Progress | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const s = progress.settings;

  const set = (patch: Partial<SettingsT>) => setProgress((p) => ({ ...p, settings: { ...p.settings, ...patch } }));

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 3500);
  };

  const copyCode = async () => {
    const code = encodeBackup(progress);
    try {
      await navigator.clipboard.writeText(code);
      flash('Código copiado! Guarde num lugar seguro (notas, e-mail para você mesmo).');
    } catch {
      setImportText(code);
      flash('Não consegui copiar sozinho: o código está na caixa abaixo, copie manualmente.');
    }
  };

  const tryImport = (text: string) => {
    const result = decodeBackup(text);
    if (!result.ok) {
      setImportError(result.error);
      setPending(null);
      return;
    }
    setImportError(null);
    setPending(result.progress);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) tryImport(await file.text());
    e.target.value = '';
  };

  const time = parseTime(s.reminder) ? s.reminder : '20:00';

  const [push, setPush] = useState<PushStatus | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  useEffect(() => {
    void pushStatus().then(setPush);
  }, []);

  const copyPushCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      flash('Código de inscrição copiado! Agora cole no segredo PUSH_SUBSCRIPTION do GitHub.');
    } catch {
      flash('Não consegui copiar sozinho: selecione o código na caixa e copie manualmente.');
    }
  };

  return (
    <section className="screen" aria-label="Ajustes">
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Voltar">
          <IconArrowLeft />
        </button>
        <h1 className="page-title">Ajustes</h1>
      </div>

      {msg && (
        <p className="flash" role="status">
          {msg}
        </p>
      )}

      <div className="settings-card glass">
        <p className="eyebrow">Áudio</p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <Toggle label={`Voz${inTarget()} automática`} on={s.autoAudio} onChange={() => set({ autoAudio: !s.autoAudio })} />
          <Toggle
            label="Sons de acerto e erro"
            on={s.sounds}
            onChange={() => {
              if (!s.sounds) playCorrect();
              set({ sounds: !s.sounds });
            }}
          />
        </div>
      </div>

      <VoicePanel sample={voiceSample} />

      {(MEMORY_BETA_AVAILABLE || experiments.length > 0) && (
        <div className="settings-card glass">
          <p className="eyebrow">Recursos em teste (beta)</p>
          {MEMORY_BETA_AVAILABLE && <>
          <Toggle
            label="Técnicas de memória"
            on={memoryOn}
            onChange={() => {
              setMemoryEnabled(!memoryOn);
              setMemoryOn(!memoryOn);
            }}
          />
          <p className="muted small" style={{ margin: 0 }}>
            Estação da Memória (palácio, ganchos, salas de gênero) e as dicas de gancho e gênero nas viagens, em todos os módulos. Desligar só esconde: o que você criou fica guardado.
          </p>
          </>}
          {experiments.map((experiment) => (
            <div key={experiment.id}>
              <Toggle
                label={experiment.label}
                on={experimentState[experiment.id] ?? false}
                onChange={() => {
                  const on = !experimentState[experiment.id];
                  setExperimentEnabled(experiment.id, on);
                  setExperimentState((previous) => ({ ...previous, [experiment.id]: on }));
                }}
              />
              <p className="muted small" style={{ margin: 0 }}>{experiment.description}</p>
            </div>
          ))}
        </div>
      )}

      <div className="settings-card glass">
        <p className="eyebrow">Aparência</p>
        <div className="choice-row" role="radiogroup" aria-label="Aparência">
          {APPEARANCES.map((o) => (
            <button key={o.value} type="button" role="radio" aria-checked={appearance === o.value} className={`choice${appearance === o.value ? ' on' : ''}`} onClick={() => onAppearance(o.value)}>
              {o.label}
            </button>
          ))}
        </div>
        <p className="muted small" style={{ margin: 0 }}>
          Vale para a central e todos os módulos. Automático segue o modo claro/escuro do celular.
        </p>
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Palavras novas por dia</p>
        <Choice value={s.newPerDay} options={[10, 15, 20, 30]} suffix="" onChange={(v) => set({ newPerDay: v })} />
        <p className="muted small" style={{ margin: 0 }}>
          De 10 a 15 costuma render mais: sobra tempo para ouvir e falar.
        </p>
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Servidor (sincronização, cópia na nuvem e IA)</p>
        <p className="muted small">
          Endereço do seu servidor na Cloudflare e o código de acesso que você definiu lá. Ficam só neste aparelho e não entram no backup. Para sincronizar, use o mesmo endereço e o mesmo código em cada aparelho.
        </p>
        <input className="type-input" value={aiUrl} onChange={(e) => setAiUrl(e.target.value)} placeholder="miller-minute-ai.SEU-NOME.workers.dev" aria-label="Endereço do servidor da IA" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        <input className="type-input" value={aiCode} onChange={(e) => setAiCode(e.target.value)} placeholder="Código de acesso" aria-label="Código de acesso do servidor" type="password" autoCapitalize="off" autoCorrect="off" />
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={!aiUrl.trim() || !aiCode.trim() || aiState.kind === 'testing'}
            onClick={async () => {
              const cfg = { url: normalizeUrl(aiUrl), code: aiCode.trim() };
              setAiUrl(cfg.url);
              setAiState({ kind: 'testing' });
              try {
                const pong = await makeCaller(cfg)('/ping', {});
                onAiConfig(cfg);
                void syncNow();
                setAiState({ kind: 'ok', text: pong.ai === false ? 'Conectado! A sincronização e a cópia na nuvem já funcionam. A IA ainda precisa da chave da Anthropic no servidor.' : 'Conectado! O servidor respondeu e o código foi aceito.' });
              } catch (err) {
                setAiState({ kind: 'error', text: err instanceof AiError ? err.message : 'Não consegui conectar.' });
              }
            }}
          >
            {aiState.kind === 'testing' ? 'Testando…' : 'Salvar e testar'}
          </button>
          {aiConfig && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                onAiConfig(null);
                setAiUrl('');
                setAiCode('');
                setAiState({ kind: 'idle' });
              }}
            >
              Remover
            </button>
          )}
        </div>
        {aiState.kind === 'ok' && <p className="flash" style={{ margin: 0 }}>✅ {aiState.text ?? 'Servidor configurado.'}</p>}
        {aiState.kind === 'error' && <p className="chat-feedback" style={{ margin: 0 }}>{aiState.text}</p>}
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Notificações (12h e 21h)</p>
        {push === null && <p className="muted small">Verificando…</p>}
        {push?.kind === 'needs-install' && (
          <p className="muted small">
            No iPhone, as notificações só funcionam com o app instalado: no Safari, toque em Compartilhar → <strong>Adicionar à Tela de Início</strong>, abra o Alexandria pelo ícone e volte aqui.
          </p>
        )}
        {push?.kind === 'unsupported' && <p className="muted small">{push.reason}</p>}
        {push?.kind === 'denied' && (
          <p className="muted small">
            As notificações estão bloqueadas para o app. Libere nas configurações do celular (Notificações → Alexandria, ou nas permissões do site no Chrome) e volte aqui.
          </p>
        )}
        {push?.kind === 'off' && (
          <>
            <p className="muted small">
              Receba um lembrete por volta do meio-dia e outro às 21h, com mensagens temáticas de Interestelar. As notificações são enviadas por uma tarefa agendada no GitHub; a configuração é feita uma vez só.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-block"
              disabled={pushBusy}
              onClick={async () => {
                setPushBusy(true);
                try {
                  setPush(await enablePush());
                } catch {
                  flash('Não consegui ativar agora. Confira a internet e tente de novo.');
                } finally {
                  setPushBusy(false);
                }
              }}
            >
              🔔 Ativar notificações
            </button>
          </>
        )}
        {push?.kind === 'on' && (
          <>
            <p className="muted small">✅ Este aparelho está inscrito. Para as notificações chegarem, o código abaixo precisa estar salvo no GitHub (uma vez só):</p>
            <ol className="steps">
              <li>Toque em <strong>Copiar código de inscrição</strong>.</li>
              <li>
                No GitHub (pelo navegador), abra o repositório <strong>miller-minute</strong> → <strong>Settings</strong> → <strong>Secrets and variables</strong> → <strong>Actions</strong>.
              </li>
              <li>
                Toque em <strong>New repository secret</strong>, nome <code>PUSH_SUBSCRIPTION</code>, cole o código e salve.
              </li>
              <li>
                Crie também o segredo <code>VAPID_PRIVATE_KEY</code> com a chave que o Claude te passou (só na primeira vez).
              </li>
            </ol>
            <textarea className="type-input import-box" readOnly value={push.code} aria-label="Código de inscrição" onFocus={(e) => e.currentTarget.select()} />
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => copyPushCode(push.code)}>
                📋 Copiar código de inscrição
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={async () => flash((await testNotification()) ? 'Notificação de teste enviada para este aparelho.' : 'Não consegui mostrar o teste.')}
              >
                Testar agora
              </button>
            </div>
            <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={async () => setPush(await disablePush())}>
              Desativar notificações neste aparelho
            </button>
          </>
        )}
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Lembrete na agenda</p>
        <p className="muted small">
          Cria um evento que se repete todo dia na agenda do celular, com alarme e o link do app. Para mudar o horário depois, edite ou apague o evento na própria agenda.
        </p>
        <div className="row">
          <label className="sr-only" htmlFor="reminder-time">
            Horário do lembrete
          </label>
          <input id="reminder-time" className="type-input time-input" type="time" value={time} onChange={(e) => set({ reminder: e.target.value })} />
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={async () => {
              await saveFile('lembrete-miller-minute.ics', 'text/calendar', buildReminderIcs(time, APP_URL, new Date()));
              flash('Abra o arquivo para adicionar o lembrete à sua agenda.');
            }}
          >
            📅 Adicionar à agenda
          </button>
        </div>
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Backup do progresso</p>
        <p className="muted small">
          Backup só deste módulo. Para guardar todos de uma vez (e ver os salvamentos automáticos), use a central → 💾 Salvamentos. Hoje: {describe(progress)}.
        </p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={copyCode}>
            📋 Copiar código
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={() => saveFile(`miller-minute-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json', backupJson(progress))}
          >
            💾 Salvar arquivo
          </button>
        </div>
        <p className="eyebrow" style={{ marginTop: 10 }}>
          Restaurar
        </p>
        <textarea
          className="type-input import-box"
          placeholder='Cole aqui o código que começa com "MM1."'
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          aria-label="Código do backup"
        />
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" style={{ flex: 1 }} disabled={!importText.trim()} onClick={() => tryImport(importText)}>
            Usar código
          </button>
          <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => fileRef.current?.click()}>
            Abrir arquivo
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json,text/plain" hidden onChange={onFile} />
        </div>
        {importError && (
          <p className="chat-feedback" role="alert">
            {importError}
          </p>
        )}
        {pending && (
          <div className="confirm" role="alertdialog" aria-label="Confirmar restauração">
            <p style={{ margin: 0 }}>
              <strong>Backup encontrado:</strong> {describe(pending)}.
            </p>
            <p className="muted small" style={{ margin: 0 }}>
              Isso substitui o progresso atual deste aparelho ({describe(progress)}).
            </p>
            <div className="row">
              <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setPending(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  setProgress(pending);
                  setPending(null);
                  setImportText('');
                  flash('Progresso restaurado!');
                }}
              >
                Restaurar
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="version">Alexandria v{__APP_VERSION__}</p>
    </section>
  );
}
