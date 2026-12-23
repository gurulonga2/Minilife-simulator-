// Permanent IndexedDB + Triple-Layer Vault storage engine for X (Twitter) media:
// Profile photos, cover banners, and uploaded post media are immediately serialized
// into immutable Data URLs and mirrored across IndexedDB + Cache API + OPFS so they
// never expire or disappear unless explicitly deleted by the user.

import {
  deleteVaultMedia,
  getCachedVaultMedia,
  getVaultMedia,
  requestDevicePersistentStorage,
  saveVaultMedia,
  serializeBlobToPermanentDataUrl,
  serializeImageToPermanentDataUrl,
} from './permanentPhotoVault';

const X_DB_NAME = 'XSimulatorMediaDB';
const X_DB_VERSION = 1;
const X_STORE_NAME = 'media_blobs';

let dbPromise: Promise<IDBDatabase> | null = null;
const mediaUrlCache = new Map<string, string>();
const MAX_LOCAL_CACHE = 220;

function vaultKey(mediaId: string): string {
  return `x:${mediaId}`;
}

function setMediaCache(mediaId: string, url: string): void {
  if (!mediaId || !url) return;
  if (mediaUrlCache.size >= MAX_LOCAL_CACHE && !mediaUrlCache.has(mediaId)) {
    const oldest = mediaUrlCache.keys().next().value;
    if (oldest) mediaUrlCache.delete(oldest);
  }
  mediaUrlCache.set(mediaId, url);
}

function openXMediaDB(): Promise<IDBDatabase> {
  requestDevicePersistentStorage();
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(X_DB_NAME, X_DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(X_STORE_NAME)) {
        db.createObjectStore(X_STORE_NAME);
      }
    };

    request.onsuccess = (event) => {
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

    request.onerror = (event) => {
      dbPromise = null;
      reject((event.target as IDBOpenDBRequest).error);
    };
  });

  return dbPromise;
}

async function putXMediaRecord(mediaId: string, dataUrl: string): Promise<void> {
  const db = await openXMediaDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(X_STORE_NAME, 'readwrite');
    tx.objectStore(X_STORE_NAME).put(dataUrl, mediaId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('X IDB transaction aborted'));
  });
}

export async function saveXMedia(
  mediaId: string,
  payload: Blob | string
): Promise<string> {
  requestDevicePersistentStorage();

  const isAvatar = mediaId.includes('avatar') || mediaId.includes('profile');
  const permanentDataUrl = await serializeImageToPermanentDataUrl(
    payload,
    isAvatar ? 512 : 1280,
    0.86
  );

  setMediaCache(mediaId, permanentDataUrl);

  const [idbRes] = await Promise.allSettled([
    putXMediaRecord(mediaId, permanentDataUrl),
    saveVaultMedia(vaultKey(mediaId), permanentDataUrl),
  ]);

  if (idbRes.status === 'rejected') {
    dbPromise = null;
  }

  return mediaId;
}

export async function getXMedia(mediaId: string): Promise<Blob | string | null> {
  if (!mediaId) return null;
  try {
    const db = await openXMediaDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(X_STORE_NAME, 'readonly');
      const store = tx.objectStore(X_STORE_NAME);
      const req = store.get(mediaId);

      req.onsuccess = () => {
        resolve(req.result !== undefined ? req.result : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    dbPromise = null;
    console.error('[X IndexedDB] Failed to fetch media:', mediaId, err);
    return null;
  }
}

export async function getXMediaUrl(mediaId?: string | null): Promise<string | null> {
  if (!mediaId) return null;

  const memCached = mediaUrlCache.get(mediaId) || getCachedVaultMedia(vaultKey(mediaId));
  if (memCached) {
    setMediaCache(mediaId, memCached);
    return memCached;
  }

  const data = await getXMedia(mediaId);
  if (typeof data === 'string' && data.length > 0 && !data.startsWith('blob:')) {
    setMediaCache(mediaId, data);
    void saveVaultMedia(vaultKey(mediaId), data).catch(() => {});
    return data;
  }

  // Safely migrate legacy Blob/File records to immutable Data URLs
  if (data instanceof Blob) {
    const migrated = await serializeBlobToPermanentDataUrl(data);
    if (migrated) {
      setMediaCache(mediaId, migrated);
      void putXMediaRecord(mediaId, migrated).catch(() => {});
      void saveVaultMedia(vaultKey(mediaId), migrated).catch(() => {});
      return migrated;
    }
  }

  // Self-heal from Unified Permanent Vault
  const recovered = await getVaultMedia(vaultKey(mediaId));
  if (recovered) {
    setMediaCache(mediaId, recovered);
    void putXMediaRecord(mediaId, recovered).catch(() => {});
    return recovered;
  }

  return null;
}

export async function deleteXMedia(mediaId: string): Promise<void> {
  if (!mediaId) return;
  const cached = mediaUrlCache.get(mediaId);
  if (cached && cached.startsWith('blob:')) {
    URL.revokeObjectURL(cached);
  }
  mediaUrlCache.delete(mediaId);

  await Promise.allSettled([
    (async () => {
      try {
        const db = await openXMediaDB();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(X_STORE_NAME, 'readwrite');
          tx.objectStore(X_STORE_NAME).delete(mediaId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch (err) {
        dbPromise = null;
        console.error('[X IndexedDB] Failed to delete media:', mediaId, err);
      }
    })(),
    deleteVaultMedia(vaultKey(mediaId)),
  ]);
}
