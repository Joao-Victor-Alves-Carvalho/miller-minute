/**
 * Cofre das cópias do progresso (Durable Object com SQLite, do plano gratuito da Cloudflare).
 * Guarda as 10 cópias mais recentes, em pedaços. Só o app com o código de acesso chega aqui.
 */
import { backupsToDrop, BadRequest, checkBackupPayload, checkSyncPut, chunkText, SYNC_IDS } from './logic';

/** Tipos mínimos do Durable Object (sem depender do pacote de tipos da Cloudflare). */
interface DOStorage {
  get<T>(key: string): Promise<T | undefined>;
  get<T>(keys: string[]): Promise<Map<string, T>>;
  put(entries: Record<string, unknown>): Promise<void>;
  delete(keys: string[]): Promise<number>;
  list<T>(options: { prefix: string }): Promise<Map<string, T>>;
}
interface DOState {
  storage: DOStorage;
}
interface DOStub {
  fetch(request: Request): Promise<Response>;
}
export interface DONamespace {
  idFromName(name: string): unknown;
  get(id: unknown): DOStub;
}

interface Meta {
  at: number;
  parts: number;
  size: number;
}

/** Estado sincronizado entre os aparelhos: um só, com número de revisão. */
interface SyncMeta {
  rev: number;
  parts: number;
  /** Últimos envios aceitos (o aparelho reconhece o seu, mesmo se a resposta se perdeu). */
  ids: string[];
}

const SYNC_META = 's:meta';
const syncKey = (rev: number, i: number) => `s:p:${rev}:${i}`;
const metaKey = (at: number) => `m:${String(at).padStart(16, '0')}`;
const partKey = (at: number, i: number) => `p:${String(at).padStart(16, '0')}:${i}`;
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

export class BackupStore {
  constructor(private readonly state: DOState) {}

  private async metas(): Promise<Meta[]> {
    return [...(await this.state.storage.list<Meta>({ prefix: 'm:' })).values()].sort((a, b) => b.at - a.at);
  }

  async fetch(request: Request): Promise<Response> {
    const { op, ...body } = (await request.json()) as Record<string, unknown>;
    try {
      if (op === 'save') {
        const { at, data } = checkBackupPayload(body);
        const parts = chunkText(data);
        const entries: Record<string, unknown> = { [metaKey(at)]: { at, parts: parts.length, size: data.length } satisfies Meta };
        parts.forEach((p, i) => (entries[partKey(at, i)] = p));
        await this.state.storage.put(entries);
        const metas = await this.metas();
        for (const old of backupsToDrop(metas.map((m) => m.at))) {
          const meta = metas.find((m) => m.at === old);
          await this.state.storage.delete([metaKey(old), ...Array.from({ length: meta?.parts ?? 0 }, (_, i) => partKey(old, i))]);
        }
        return reply({ ok: true, at, size: data.length });
      }
      if (op === 'list') return reply({ backups: (await this.metas()).map(({ at, size }) => ({ at, size })) });
      if (op === 'get') {
        const metas = await this.metas();
        const meta = typeof body.at === 'number' ? metas.find((m) => m.at === body.at) : metas[0];
        if (!meta) return reply({ error: 'nenhuma cópia na nuvem' }, 404);
        const keys = Array.from({ length: meta.parts }, (_, i) => partKey(meta.at, i));
        const parts = await this.state.storage.get<string>(keys);
        return reply({ at: meta.at, data: keys.map((k) => parts.get(k) ?? '').join('') });
      }
      if (op === 'sync-get') {
        const meta = await this.state.storage.get<SyncMeta>(SYNC_META);
        if (!meta) return reply({ rev: 0, ids: [] });
        if (body.rev === meta.rev) return reply({ rev: meta.rev, ids: meta.ids });
        const keys = Array.from({ length: meta.parts }, (_, i) => syncKey(meta.rev, i));
        const parts = await this.state.storage.get<string>(keys);
        return reply({ rev: meta.rev, ids: meta.ids, data: keys.map((k) => parts.get(k) ?? '').join('') });
      }
      if (op === 'sync-put') {
        const { rev, id, data } = checkSyncPut(body);
        const meta = await this.state.storage.get<SyncMeta>(SYNC_META);
        // Só grava em cima da revisão que o aparelho leu: ninguém apaga o que o outro acabou de enviar.
        if ((meta?.rev ?? 0) !== rev) return reply({ conflict: true, rev: meta?.rev ?? 0 });
        const parts = chunkText(data);
        const next = rev + 1;
        const entries: Record<string, unknown> = { [SYNC_META]: { rev: next, parts: parts.length, ids: [...(meta?.ids ?? []), id].slice(-SYNC_IDS) } satisfies SyncMeta };
        parts.forEach((p, i) => (entries[syncKey(next, i)] = p));
        await this.state.storage.put(entries);
        if (meta) await this.state.storage.delete(Array.from({ length: meta.parts }, (_, i) => syncKey(meta.rev, i)));
        return reply({ ok: true, rev: next });
      }
      return reply({ error: 'operação desconhecida' }, 400);
    } catch (error) {
      if (error instanceof BadRequest) return reply({ error: error.message }, 400);
      return reply({ error: 'erro ao guardar a cópia' }, 500);
    }
  }
}
