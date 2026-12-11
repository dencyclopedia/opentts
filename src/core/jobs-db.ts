// A tiny IndexedDB key-value store for long jobs (audiobook chapters), so a reload or a closed tab
// does not lose finished work. Everything stays on this device.
const DB = "tts-jobs";
const STORE = "chapters";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function tx<T>(
  mode: IDBTransactionMode,
  run: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export const jobGet = <T>(key: string) =>
  tx<T | undefined>("readonly", (s) => s.get(key));
export const jobPut = (key: string, value: unknown) =>
  tx("readwrite", (s) => s.put(value, key));
export const jobDelete = (key: string) => tx("readwrite", (s) => s.delete(key));
/** Delete every key that starts with `prefix`. */
export async function jobDeletePrefix(prefix: string): Promise<void> {
  const keys = await tx<IDBValidKey[]>("readonly", (s) => s.getAllKeys());
  for (const k of keys)
    if (typeof k === "string" && k.startsWith(prefix)) await jobDelete(k);
}
