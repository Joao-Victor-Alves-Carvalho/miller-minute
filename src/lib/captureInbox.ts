/**
 * Caixa de recebidos (PREPARAÇÃO, desligada): onde uma captura de outro aplicativo ficaria até virar
 * anotação. Nada no aplicativo importa este arquivo (há um teste cobrando isso) e não há transporte:
 * falta a aprovação dos contratos do Renaissance. Ver docs/RENAISSANCE.md.
 *
 * O isolamento que ela garante:
 * - banco próprio, sem tocar no progresso nem nos salvamentos;
 * - a entrega só é dada como guardada depois que a transação termina (`oncomplete`);
 * - a mesma entrega duas vezes dá o mesmo resultado, e uma diferente com o mesmo id não apaga a primeira;
 * - só acrescenta: não há função de alterar nem de apagar.
 */
export const INBOX_DB = 'alexandria-recebidos';
const STORE = 'entregas';

export interface Received {
  /** Id da entrega: é a chave, e quem envia repete o mesmo ao tentar de novo. */
  id: string;
  text: string;
  /** Aplicativo de origem. */
  from: string;
  sentAt: number;
  receivedAt: number;
}

export type Outcome = 'created' | 'existing' | 'conflict' | 'invalid';

const TEXT_MAX = 20_000;

export function validReceived(value: unknown): value is Received {
  if (typeof value !== 'object' || value === null) return false;
  const { id, text, from, sentAt, receivedAt } = value as Partial<Received>;
  return typeof id === 'string' && id.length > 0 && id.length <= 100
    && typeof text === 'string' && text.trim().length > 0 && text.length <= TEXT_MAX
    && typeof from === 'string' && from.length > 0 && from.length <= 60
    && Number.isFinite(sentAt) && Number.isFinite(receivedAt);
}

/** O que fazer com uma entrega, dado o que já está guardado com o mesmo id. */
export function decide(stored: Received | undefined, incoming: Received): Exclude<Outcome, 'invalid'> {
  if (!stored) return 'created';
  const same = stored.text === incoming.text && stored.from === incoming.from && stored.sentAt === incoming.sentAt;
  return same ? 'existing' : 'conflict';
}

function openInbox(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(INBOX_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => {
      // Uma versão mais nova em outra aba precisa conseguir abrir o banco.
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Guarda uma entrega. A promessa só resolve com a transação completa no disco; em qualquer falha ela
 * rejeita, nada fica pela metade, e quem enviou pode repetir com o mesmo id.
 */
export async function receive(value: unknown): Promise<Outcome> {
  if (!validReceived(value)) return 'invalid';
  const { id, text, from, sentAt, receivedAt } = value;
  const incoming: Received = { id, text, from, sentAt, receivedAt };
  const db = await openInbox();
  try {
    return await new Promise<Outcome>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite', { durability: 'strict' });
      const store = tx.objectStore(STORE);
      let outcome: Outcome | undefined;
      const read = store.get(id);
      read.onsuccess = () => {
        outcome = decide(read.result as Received | undefined, incoming);
        if (outcome === 'created') store.add(incoming);
      };
      tx.oncomplete = () => (outcome ? resolve(outcome) : reject(new Error('Transação sem resultado.')));
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Transação cancelada.'));
    });
  } finally {
    db.close();
  }
}

/** Entregas guardadas, da mais antiga para a mais nova. */
export async function listReceived(): Promise<Received[]> {
  const db = await openInbox();
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
      req.onsuccess = () => resolve((req.result as Received[]).sort((a, b) => a.receivedAt - b.receivedAt));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}
