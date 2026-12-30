import { useEffect, useState } from 'react';
import { onSync, syncAvailable, syncNow, syncStatus, type SyncStatus } from '../lib/sync';

function useSyncStatus(): SyncStatus {
  const [status, setStatus] = useState(syncStatus);
  useEffect(() => {
    setStatus(syncStatus());
    return onSync(() => setStatus(syncStatus()));
  }, []);
  return status;
}

const when = (at: number) => {
  const d = new Date(at);
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `hoje às ${time}` : `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} às ${time}`;
};

const label = (s: SyncStatus) =>
  s.running ? '🔄 Sincronizando…' : s.error ? '⚠️ Não sincronizou' : s.last ? `☁️ Sincronizado ${when(s.last)}` : '☁️ Ainda não sincronizou';

/** Linha discreta na central: dá para saber se já pode trocar de aparelho. */
export function SyncLine() {
  const status = useSyncStatus();
  if (!syncAvailable()) return null;
  return <p className="version" role="status">{label(status)}</p>;
}

/** Cartão da tela de Salvamentos. */
export function SyncCard() {
  const status = useSyncStatus();
  const on = syncAvailable();
  return (
    <div className="settings-card glass">
      <p className="eyebrow">Sincronização entre aparelhos <span className="beta-tag">beta</span></p>
      {on ? (
        <>
          <p className="muted small" style={{ margin: 0 }}>
            O progresso do celular e do tablet se junta sozinho: ao abrir, ao voltar para a central e ao sair do app. Nada é substituído. Sem internet, cada aparelho segue sozinho e junta depois. Gravações de voz ficam só no aparelho em que foram feitas.
          </p>
          <p className="small" role="status" style={{ margin: 0 }}>{label(status)}</p>
          {status.error && <p className="small" style={{ margin: 0 }}>{status.error}</p>}
          <button type="button" className="btn btn-primary" disabled={status.running} onClick={() => void syncNow()}>
            🔄 Sincronizar agora
          </button>
        </>
      ) : (
        <p className="muted small" style={{ margin: 0 }}>
          Precisa do seu servidor na Cloudflare. Abra um módulo, vá em Ajustes → Servidor e coloque o mesmo endereço e o mesmo código nos dois aparelhos. Sem servidor, salve uma cópia num aparelho, abra o arquivo no outro e toque em Juntar.
        </p>
      )}
    </div>
  );
}
