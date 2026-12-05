import { loadAiConfig, makeCaller, type AiCaller } from './ai';
import { collectSave, hasProgress, parseSave, type ParseResult } from './saves';

/**
 * Cópia do progresso na nuvem: o servidor da IA (Cloudflare) guarda as 10 cópias mais recentes,
 * de todos os módulos. Envia sozinho, no máximo a cada 6 horas, quando há internet e o servidor
 * está configurado em Ajustes. Restaura pela tela de Salvamentos.
 */
export const CLOUD_EVERY_MS = 6 * 60 * 60 * 1000;
const LAST_KEY = 'alexandria:cloud-last';

export function lastCloudBackup(): number | null {
  try {
    const v = Number(localStorage.getItem(LAST_KEY));
    return v > 0 ? v : null;
  } catch {
    return null;
  }
}

/** Hora de mandar uma cópia automática? */
export function shouldCloudBackup(last: number | null, now: number, online: boolean, configured: boolean): boolean {
  return configured && online && (last === null || now - last >= CLOUD_EVERY_MS);
}

function caller(): AiCaller | null {
  const cfg = loadAiConfig();
  return cfg ? makeCaller(cfg) : null;
}

export function cloudConfigured(): boolean {
  return loadAiConfig() !== null;
}

/** Envia uma cópia agora. */
export async function cloudBackup(): Promise<{ ok: true; at: number } | { ok: false; error: string }> {
  const call = caller();
  if (!call) return { ok: false, error: 'Configure o servidor da IA em Ajustes.' };
  const now = Date.now();
  const data = collectSave(localStorage, now);
  if (!hasProgress(data)) return { ok: false, error: 'Ainda não há progresso para guardar.' };
  try {
    await call('/backup/save', { at: now, data: JSON.stringify(data) });
    try {
      localStorage.setItem(LAST_KEY, String(now));
    } catch {
      // ignora
    }
    return { ok: true, at: now };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Não consegui enviar a cópia.' };
  }
}

/** Cópia automática (silenciosa): só quando passou o intervalo. */
export async function maybeCloudBackup(): Promise<void> {
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (!shouldCloudBackup(lastCloudBackup(), Date.now(), online, cloudConfigured())) return;
  await cloudBackup();
}

export async function cloudList(): Promise<{ at: number; size: number }[]> {
  const call = caller();
  if (!call) return [];
  const res = await call('/backup/list', {});
  return Array.isArray(res.backups) ? (res.backups as { at: number; size: number }[]) : [];
}

/** Baixa uma cópia (a mais recente, sem `at`) e confere o formato. */
export async function cloudGet(at?: number): Promise<ParseResult> {
  const call = caller();
  if (!call) return { ok: false, error: 'Configure o servidor da IA em Ajustes.' };
  try {
    const res = await call('/backup/get', at ? { at } : {});
    return typeof res.data === 'string' ? parseSave(res.data, Date.now()) : { ok: false, error: 'Cópia vazia.' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Não consegui baixar a cópia.' };
  }
}
