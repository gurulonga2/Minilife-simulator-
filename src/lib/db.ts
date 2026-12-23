// Hardened Promise-based IndexedDB wrapper with singleton connection pooling,
// navigator.storage.persist() protection, transaction.oncomplete durability,
// and Cache API redundant mirror so uploaded photos (Garage, Polanco Motors, Shopit, etc.)
// remain permanently stored unless explicitly deleted by the user.

import {
  deleteVaultMedia,
  getVaultMedia,
  requestDevicePersistentStorage,
  saveVaultMedia,
} from './permanentPhotoVault';

const DB_NAME = 'PolynationalLifestyleDB';
const DB_VERSION = 1;
const STORE_NAME = 'heavy_store';
const PHOTO_CACHE_NAME = 'permanent_photo_vault_v1';

let dbPromise: Promise<IDBDatabase> | null = null;

export function requestPersistentStorage(): void {
  requestDevicePersistentStorage();
}

function shouldMirrorInCache(key: string): boolean {
  const k = key.toLowerCase();
  return (
    k.startsWith('polanco_') ||
    k.startsWith('garage_') ||
    k.startsWith('shopit_') ||
    k.startsWith('ios_uploaded_photos') ||
    k.startsWith('ios_photos') ||
    k.startsWith('ios_contacts') ||
    k.startsWith('systemwallpaper') ||
    k.startsWith('icloud_avatar_') ||
    k.startsWith('global_shared_') ||
    k.startsWith('meta_') ||
    k.startsWith('lifestyle_') ||
    k.startsWith('wa_') ||
    k.includes('image') ||
    k.includes('photo') ||
    k.includes('avatar')
  );
}

function containsRawBlob(value: unknown, depth = 0): boolean {
  if (depth > 3 || !value) return false;
  if (typeof Blob !== 'undefined' && value instanceof Blob) return true;
  if (Array.isArray(value)) {
    return value.some((item) => containsRawBlob(item, depth + 1));
  }
  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some((v) =>
      containsRawBlob(v, depth + 1)
    );
  }
  return false;
}

function cacheUrlForKey(key: string): string {
  return `https://local.photo.vault/${encodeURIComponent(key)}`;
}

async function mirrorWriteToCache(key: string, value: unknown): Promise<void> {
  if (!shouldMirrorInCache(key)) return;
  // Never JSON-stringify raw Blob instances (JSON.stringify turns Blob into {})
  if (containsRawBlob(value)) return;
  try {
    const payload = JSON.stringify({ v: value, savedAt: Date.now() });
    await Promise.allSettled([
      saveVaultMedia(`heavy:${key}`, payload),
      typeof caches !== 'undefined'
        ? caches
            .open(PHOTO_CACHE_NAME)
            .then((cache) =>
              cache.put(
                cacheUrlForKey(key),
                new Response(payload, { headers: { 'Content-Type': 'application/json' } })
              )
            )
        : Promise.resolve(),
    ]);
  } catch {
    // Cache/Vault unavailable or quota limited; IndexedDB remains primary
  }
}

async function mirrorReadFromCache<T = any>(key: string): Promise<T | null> {
  if (!shouldMirrorInCache(key)) return null;

  // 1. Try Unified Permanent Vault (Vault IDB -> Cache API -> OPFS)
  try {
    const rawVault = await getVaultMedia(`heavy:${key}`);
    if (rawVault) {
      const parsed = JSON.parse(rawVault);
      if (parsed && parsed.v !== undefined) return parsed.v as T;
    }
  } catch {
    // fall through to legacy cache
  }

  // 2. Fallback to legacy local Cache API mirror
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(PHOTO_CACHE_NAME);
    const resp = await cache.match(cacheUrlForKey(key));
    if (!resp) return null;
    const parsed = await resp.json();
    return parsed && parsed.v !== undefined ? (parsed.v as T) : null;
  } catch {
    return null;
  }
}

async function mirrorDeleteFromCache(key: string): Promise<void> {
  await Promise.allSettled([
    deleteVaultMedia(`heavy:${key}`),
    typeof caches !== 'undefined'
      ? caches
          .open(PHOTO_CACHE_NAME)
          .then((cache) => cache.delete(cacheUrlForKey(key)))
      : Promise.resolve(),
  ]);
}

function openDB(): Promise<IDBDatabase> {
  requestPersistentStorage();
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = (event: Event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = (event: Event) => {
      dbPromise = null;
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbPromise;
}

export async function getHeavyItem<T = any>(key: string): Promise<T | null> {
  try {
    const db = await openDB();
    const idbValue = await new Promise<T | null>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);

      request.onsuccess = () => {
        resolve(request.result !== undefined ? (request.result as T) : null);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });

    if (idbValue !== null && idbValue !== undefined) {
      return idbValue;
    }
  } catch (error) {
    dbPromise = null;
    console.error(`[IndexedDB] Error getting item '${key}':`, error);
  }

  // Automatic self-healing recovery from permanent Vault / Cache API mirror if IndexedDB was cleared
  const cachedValue = await mirrorReadFromCache<T>(key);
  if (cachedValue !== null && cachedValue !== undefined) {
    void setHeavyItem(key, cachedValue).catch(() => {});
    return cachedValue;
  }

  return null;
}

export async function setHeavyItem<T = any>(key: string, value: T): Promise<void> {
  requestPersistentStorage();
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      store.put(value, key);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
    });
  } catch (err) {
    dbPromise = null;
    await mirrorWriteToCache(key, value);
    throw err;
  }
  await mirrorWriteToCache(key, value);
}

export async function removeHeavyItem(key: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      store.delete(key);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch (error) {
    dbPromise = null;
    console.error(`[IndexedDB] Error deleting item '${key}':`, error);
  } finally {
    await mirrorDeleteFromCache(key);
  }
}

/**
 * Migration helper: Moves specified keys from localStorage to IndexedDB
 * and removes them from localStorage to free up the 5MB localStorage quota.
 */
export async function migrateFromLocalStorageToIndexedDB(keys: string[]): Promise<void> {
  for (const key of keys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const existingInDB = await getHeavyItem(key);
          if (existingInDB === null || existingInDB === undefined) {
            await setHeavyItem(key, parsed);
          }
        } catch {
          const existingInDB = await getHeavyItem(key);
          if (existingInDB === null || existingInDB === undefined) {
            await setHeavyItem(key, raw);
          }
        }
        localStorage.removeItem(key);
      }
    } catch (err) {
      console.error(`[Migration] Failed to migrate key '${key}':`, err);
    }
  }
}

/**
 * Strict timestamp type-safety parser.
 * Converts numeric epoch ms, stringified numbers, ISO date strings, or Date objects
 * into a valid millisecond number, or returns null if invalid/missing.
 */
export function parseTimestamp(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') {
    return isNaN(val) ? null : val;
  }
  if (typeof val === 'string') {
    const num = Number(val);
    if (!isNaN(num) && num > 1000000000) return num;
    const parsed = new Date(val).getTime();
    return isNaN(parsed) ? null : parsed;
  }
  if (val instanceof Date) {
    const time = val.getTime();
    return isNaN(time) ? null : time;
  }
  return null;
}
