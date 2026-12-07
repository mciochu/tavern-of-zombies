import type { Snapshot } from '../simulation/snapshot.ts';
const legacyKey = 'tavern-of-zombies:save';
interface SaveRecord {
  time: number;
  snapshot: unknown;
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('tavern-of-zombies', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('saves');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function stored(
  mode: 'readonly' | 'readwrite',
  save?: SaveRecord,
): Promise<SaveRecord | undefined> {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('saves', mode);
      const store = tx.objectStore('saves');
      const request = save ? store.put(save, 'current') : store.get('current');
      tx.oncomplete = () => resolve(save ? undefined : request.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function saveGame(snapshot: Snapshot) {
  const record = { time: Date.now(), snapshot };
  try {
    await stored('readwrite', record);
  } catch {
    localStorage.setItem(legacyKey, JSON.stringify(record));
  }
}
export async function loadGame(): Promise<unknown> {
  const modern = await stored('readonly').catch(() => undefined);
  try {
    const raw = localStorage.getItem(legacyKey);
    if (!raw) return modern?.snapshot;
    const old: unknown = JSON.parse(raw);
    if (
      old &&
      typeof old === 'object' &&
      'time' in old &&
      'snapshot' in old &&
      typeof old.time === 'number'
    )
      return !modern || old.time > modern.time ? old.snapshot : modern.snapshot;
    return modern?.snapshot ?? old;
  } catch (error) {
    if (modern) return modern.snapshot;
    throw error;
  }
}
