/** Small IndexedDB layer. All visitor data in the app goes through this file. */
const DB_NAME = 'brandon-moore-style-studio';
const DB_VERSION = 1;
export const STORES = ['favorites', 'appointments', 'drafts', 'reservations', 'settings'] as const;
export type StoreName = (typeof STORES)[number];

let connection: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (connection) return connection;
  connection = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      for (const name of STORES) {
        if (!request.result.objectStoreNames.contains(name)) {
          request.result.createObjectStore(name, { keyPath: 'id' });
        }
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        connection = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    connection = null;
    throw error;
  });
  return connection;
}

async function run<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const request = work(tx);
    tx.oncomplete = () => resolve(request ? request.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error('Storage was interrupted.'));
  });
}

type Listener = (store: StoreName) => void;
const listeners = new Set<Listener>();
const channel =
  typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(DB_NAME);
if (channel) {
  channel.onmessage = (event: MessageEvent<StoreName>) =>
    listeners.forEach((listener) => listener(event.data));
}
function announce(store: StoreName) {
  listeners.forEach((listener) => listener(store));
  channel?.postMessage(store);
}

/** Fires for changes in this tab and in any other open tab. */
export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  return ((await run<T[]>([store], 'readonly', (tx) => tx.objectStore(store).getAll())) ?? []);
}
export async function getOne<T>(store: StoreName, id: string): Promise<T | null> {
  return (await run<T | undefined>([store], 'readonly', (tx) => tx.objectStore(store).get(id))) ?? null;
}
export async function put<T extends { id: string }>(store: StoreName, value: T): Promise<void> {
  await run([store], 'readwrite', (tx) => {
    tx.objectStore(store).put(value);
  });
  announce(store);
}
export async function remove(store: StoreName, id: string): Promise<void> {
  await run([store], 'readwrite', (tx) => {
    tx.objectStore(store).delete(id);
  });
  announce(store);
}
export async function clearEverything(): Promise<void> {
  await run([...STORES], 'readwrite', (tx) => {
    STORES.forEach((name) => tx.objectStore(name).clear());
  });
  STORES.forEach(announce);
}
