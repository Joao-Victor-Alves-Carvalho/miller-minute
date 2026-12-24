/** Guarda áudios no próprio aparelho (IndexedDB), sem servidor. Cada recurso tem o seu banco. */
export interface AudioStore {
  save: (id: string, blob: Blob) => Promise<IDBValidKey>;
  load: (id: string) => Promise<Blob | undefined>;
  remove: (id: string) => Promise<undefined>;
}

function audioStore(dbName: string, storeName: string): AudioStore {
  const open = () => new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(storeName)) req.result.createObjectStore(storeName);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('indexeddb'));
  });
  const run = async <T,>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const db = await open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const req = fn(tx.objectStore(storeName));
      let value: T;
      req.onsuccess = () => { value = req.result; };
      // Só confirma quando a transação termina (falta de espaço aparece no fim, não no pedido).
      tx.oncomplete = () => { db.close(); resolve(value); };
      tx.onabort = () => { db.close(); reject(tx.error ?? req.error ?? new Error('indexeddb')); };
    });
  };
  return {
    save: (id, blob) => run('readwrite', (s) => s.put(blob, id)),
    load: (id) => run<Blob | undefined>('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>),
    remove: (id) => run('readwrite', (s) => s.delete(id)),
  };
}

/** Cápsula do tempo (o banco e o nome nunca mudam: já há áudios guardados). */
const capsules = audioStore('miller-minute', 'capsules');
export const saveRecording = capsules.save;
export const loadRecording = capsules.load;
export const deleteRecording = capsules.remove;

/** Voo de teste: banco próprio, para não misturar com a Cápsula. */
export const flightAudio = audioStore('alexandria-voo-de-teste', 'takes');
