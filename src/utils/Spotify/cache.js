/**
 * Tiny persistent key/value store backed by IndexedDB (which can hold far more
 * than localStorage's ~5MB, enough for thousands of songs). Every call resolves
 * (never rejects): if IndexedDB is unavailable or fails, reads return
 * undefined and writes are skipped, so callers fall back to the network.
 */
const DB_NAME = 'trender-cache';
const DB_VERSION = 1;
const STORE = 'playlistSongs';

let dbPromise = null;

function openDb() {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (!dbPromise) {
    dbPromise = new Promise(resolve => {
      let request;
      try {
        request = indexedDB.open(DB_NAME, DB_VERSION);
      } catch (e) {
        resolve(null);
        return;
      }
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    });
  }
  return dbPromise;
}

function run(mode, operation) {
  return openDb().then(db => {
    if (!db) {
      return undefined;
    }
    return new Promise(resolve => {
      try {
        const tx = db.transaction(STORE, mode);
        const request = operation(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(request ? request.result : undefined);
        tx.onerror = () => resolve(undefined);
        tx.onabort = () => resolve(undefined);
      } catch (e) {
        resolve(undefined);
      }
    });
  });
}

const persistentCache = {
  get: key => run('readonly', store => store.get(key)),
  set: (key, value) => run('readwrite', store => store.put(value, key)),
  delete: key => run('readwrite', store => store.delete(key)),
  clear: () => run('readwrite', store => store.clear()),
};

export default persistentCache;
