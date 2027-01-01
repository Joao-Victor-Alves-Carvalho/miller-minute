import { motion } from 'motion/react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { IconArrowLeft } from '../components/Icons';
import { SyncCard } from '../components/SyncCard';
import { saveFile } from '../lib/files';
import { mergeSaves } from '../lib/syncMerge';
import { cloudBackup, cloudConfigured, cloudGet, lastCloudBackup } from '../lib/cloud';
import {
  applySave,
  collectSave,
  daysSinceExport,
  describeSave,
  LAST_EXPORT_KEY,
  listSnapshots,
  parseSave,
  takeSnapshot,
  type SaveData,
  type Snapshot,
} from '../lib/saves';

const when = (at: number) =>
  new Date(at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function readLastExport(): number | null {
  try {
    const v = Number(localStorage.getItem(LAST_EXPORT_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

/** Central → Salvamentos: cópia fora do celular e salvamentos automáticos para voltar no tempo. */
export function Saves({ onBack }: { onBack: () => void }) {
  const [snapshots, setSnapshots] = useState<Snapshot[] | null>(null);
  const [lastExport, setLastExport] = useState<number | null>(readLastExport);
  const [pending, setPending] = useState<{ data: SaveData; from: string; join?: true } | null>(null);
  const [cloudLast, setCloudLast] = useState<number | null>(lastCloudBackup);
  const [cloudBusy, setCloudBusy] = useState(false);

  const sendCloud = async () => {
    setCloudBusy(true);
    const r = await cloudBackup();
    setCloudBusy(false);
    if (r.ok) {
      setCloudLast(r.at);
      setMsg('✅ Cópia enviada para a nuvem.');
    } else setMsg(`⚠️ ${r.error}`);
  };

  const restoreCloud = async () => {
    setCloudBusy(true);
    const r = await cloudGet();
    setCloudBusy(false);
    if (!r.ok) setMsg(`⚠️ ${r.error}`);
    else setPending({ data: r.data, from: `a cópia da nuvem de ${when(r.data.at)}`, join: true });
  };
  const [msg, setMsg] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const current = collectSave(localStorage, Date.now());
  const days = daysSinceExport(lastExport, Date.now());

  useEffect(() => {
    void listSnapshots().then(setSnapshots);
    void navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  const exportNow = async () => {
    const now = Date.now();
    const data = collectSave(localStorage, now);
    await saveFile(`alexandria-salvamento-${new Date(now).toISOString().slice(0, 10)}.json`, 'application/json', JSON.stringify(data));
    try {
      localStorage.setItem(LAST_EXPORT_KEY, String(now));
    } catch {
      // ignora
    }
    setLastExport(now);
    setMsg('✅ Cópia criada. Guarde o arquivo no Google Drive, em Arquivos ou mande para você no WhatsApp.');
  };

  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const r = parseSave(await file.text(), Date.now());
    if (!r.ok) setMsg(`⚠️ ${r.error}`);
    else setPending({ data: r.data, from: `arquivo de ${when(r.data.at)}`, join: true });
  };

  const apply = (data: SaveData) => {
    try {
      applySave(data, localStorage);
      location.reload();
    } catch {
      setMsg('⚠️ Não coube neste aparelho. Nada foi alterado: o progresso de antes continua aqui.');
    }
  };

  const restore = async () => {
    if (!pending) return;
    // Antes de trocar, guarda o estado atual: dá para desfazer pela lista abaixo.
    await takeSnapshot('antes de restaurar');
    apply(pending.data);
  };

  /** Soma com o que já está aqui: nada é apagado dos dois lados. */
  const joinHere = async () => {
    if (!pending) return;
    await takeSnapshot('antes de juntar');
    apply(mergeSaves(null, collectSave(localStorage, Date.now()), pending.data));
  };

  const askPersist = async () => {
    const ok = await navigator.storage?.persist?.().catch(() => false);
    setPersisted(ok ?? false);
  };

  return (
    <section className="screen" aria-label="Salvamentos">
      <div className="topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Voltar">
          <IconArrowLeft />
        </button>
        <h1 className="page-title">Salvamentos</h1>
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Agora no celular</p>
        <p style={{ margin: 0, fontWeight: 700 }}>{describeSave(current)}</p>
      </div>

      <SyncCard />

      <div className="settings-card glass">
        <p className="eyebrow">Cópia fora do celular (a mais segura)</p>
        <p className="muted small" style={{ margin: 0 }}>
          Se o app for removido da tela inicial ou os dados do navegador forem apagados, só esta cópia traz o progresso de volta. Ela leva todos os módulos de uma vez. Guarde no Google Drive, em Arquivos ou no WhatsApp.
        </p>
        <p className="small" style={{ margin: 0 }}>{days === null ? '⚠️ Você ainda não fez nenhuma cópia.' : days === 0 ? '✅ Última cópia: hoje.' : `${days >= 7 ? '⚠️' : '✅'} Última cópia: há ${days} ${days === 1 ? 'dia' : 'dias'}.`}</p>
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => void exportNow()}>
            💾 Salvar cópia agora
          </button>
          <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => fileInput.current?.click()}>
            📂 Abrir um arquivo
          </button>
          <input ref={fileInput} type="file" accept="application/json,.json,text/plain" hidden onChange={(e) => void pickFile(e)} />
        </div>
      </div>

      {pending && (
        <motion.div className="settings-card glass restore-confirm" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} role="alertdialog" aria-label={pending.join ? 'Juntar ou substituir' : 'Confirmar restauração'}>
          <p className="eyebrow">{pending.join ? 'Usar' : 'Restaurar'} {pending.from}?</p>
          <p style={{ margin: 0, fontWeight: 700 }}>{describeSave(pending.data)}</p>
          <p className="muted small" style={{ margin: 0 }}>
            {pending.join && <><strong>Juntar</strong> soma com o que já está neste aparelho, sem apagar nada. </>}
            <strong>{pending.join ? 'Substituir' : 'Restaurar'}</strong> troca o progresso desses módulos pelo da cópia. O progresso de agora fica guardado na lista de salvamentos automáticos, então dá para desfazer.
          </p>
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {pending.join && (
              <button type="button" className="btn btn-primary btn-block" onClick={() => void joinHere()}>
                Juntar com o que está aqui
              </button>
            )}
            <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setPending(null)}>
              Cancelar
            </button>
            <button type="button" className={`btn ${pending.join ? 'btn-ghost' : 'btn-primary'}`} style={{ flex: 1 }} onClick={() => void restore()}>
              {pending.join ? 'Substituir' : 'Restaurar'}
            </button>
          </div>
        </motion.div>
      )}

      {msg && (
        <p className="muted small" role="status" style={{ margin: 0 }}>
          {msg}
        </p>
      )}

      <div className="settings-card glass">
        <p className="eyebrow">Salvamentos automáticos (neste celular)</p>
        <p className="muted small" style={{ margin: 0 }}>
          O app guarda uma foto do progresso ao abrir, antes de cada versão nova e ao sair. Ficam os 10 mais recentes e um por dia dos últimos 30 dias. Servem para voltar no tempo, mas somem se os dados do app forem apagados.
        </p>
        {snapshots === null ? (
          <p className="muted small">Carregando…</p>
        ) : snapshots.length === 0 ? (
          <p className="muted small" style={{ margin: 0 }}>
            Nenhum ainda. O primeiro é feito assim que houver progresso.
          </p>
        ) : (
          <ul className="save-list">
            {snapshots.map((s) => (
              <li key={s.id}>
                <span>
                  <strong>{when(s.at)}</strong>
                  <small>
                    {s.reason} · {describeSave(s.data)}
                  </small>
                </span>
                <button type="button" className="btn btn-ghost" onClick={() => setPending({ data: s.data, from: `o salvamento de ${when(s.at)}` })}>
                  Restaurar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Cópia na nuvem (automática)</p>
        {cloudConfigured() ? (
          <>
            <p className="muted small" style={{ margin: 0 }}>
              O app manda sozinho uma cópia de todos os módulos para o seu servidor da IA (Cloudflare), no máximo a cada 6 horas, quando há internet. Ficam as 10 mais recentes.
            </p>
            <p className="small" style={{ margin: 0 }}>{cloudLast ? `✅ Última cópia na nuvem: ${when(cloudLast)}.` : '⚠️ Nenhuma cópia na nuvem ainda.'}</p>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-ghost" style={{ flex: 1 }} disabled={cloudBusy} onClick={() => void sendCloud()}>
                ☁️ Enviar agora
              </button>
              <button type="button" className="btn btn-ghost" style={{ flex: 1 }} disabled={cloudBusy} onClick={() => void restoreCloud()}>
                ⬇️ Restaurar da nuvem
              </button>
            </div>
          </>
        ) : (
          <p className="muted small" style={{ margin: 0 }}>
            Quando o seu servidor estiver ativo (Ajustes → Servidor), o app passa a guardar sozinho uma cópia na nuvem. Até lá, use a cópia fora do celular acima.
          </p>
        )}
      </div>

      <div className="settings-card glass">
        <p className="eyebrow">Proteção do navegador</p>
        <p className="muted small" style={{ margin: 0 }}>
          {persisted
            ? '✅ O navegador marcou os dados do app como protegidos (não apaga sozinho para liberar espaço).'
            : 'O navegador pode apagar dados de sites pouco usados para liberar espaço. Peça proteção (no iPhone, usar o app pela tela inicial também ajuda).'}
        </p>
        {!persisted && (
          <button type="button" className="btn btn-ghost" onClick={() => void askPersist()}>
            🛡️ Pedir proteção
          </button>
        )}
      </div>
    </section>
  );
}
