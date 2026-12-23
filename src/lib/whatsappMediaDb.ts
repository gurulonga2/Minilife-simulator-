// Permanent IndexedDB + Triple-Layer Vault storage engine for WhatsApp media
// (chat photos, multi-image albums, contact/group/profile avatars, voice notes).
// Immediately serializes every uploaded File/Blob into immutable Data URL bytes so
// Android Chrome & iOS Safari content:// File handles can NEVER expire or turn into
// broken blob: URLs. Persists across IndexedDB + Cache API + OPFS until explicitly deleted.

import {
  deleteVaultMedia,
  getCachedVaultMedia,
  getVaultMedia,
  requestDevicePersistentStorage,
  saveVaultMedia,
  serializeBlobToPermanentDataUrl,
  serializeImageToPermanentDataUrl,
} from './permanentPhotoVault';

const WA_DB_NAME = 'WhatsAppSpoofMediaDB';
const WA_DB_VERSION = 1;
const WA_STORE_NAME = 'media_blobs';

let dbPromise: Promise<IDBDatabase> | null = null;
const mediaUrlCache = new Map<string, string>();
const MAX_LOCAL_CACHE = 260;

function vaultKey(mediaId: string): string {
  return `wa:${mediaId}`;
}

function setMediaCache(mediaId: string, url: string): void {
  if (!mediaId || !url) return;
  if (mediaUrlCache.size >= MAX_LOCAL_CACHE && !mediaUrlCache.has(mediaId)) {
    const oldest = mediaUrlCache.keys().next().value;
    if (oldest) mediaUrlCache.delete(oldest);
  }
  mediaUrlCache.set(mediaId, url);
}

function openWAMediaDB(): Promise<IDBDatabase> {
  requestDevicePersistentStorage();
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      dbPromise = null;
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(WA_DB_NAME, WA_DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(WA_STORE_NAME)) {
        db.createObjectStore(WA_STORE_NAME);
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

async function putWAMediaRecord(mediaId: string, dataUrl: string): Promise<void> {
  const db = await openWAMediaDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(WA_STORE_NAME, 'readwrite');
    tx.objectStore(WA_STORE_NAME).put(dataUrl, mediaId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('WhatsApp IDB transaction aborted'));
  });
}

function isLikelyImagePayload(mediaId: string, payload: Blob | string): boolean {
  if (typeof payload === 'string') {
    return payload.startsWith('data:image/');
  }
  const mime = (payload.type || '').toLowerCase();
  if (mime.startsWith('image/')) return true;
  if (mime.startsWith('audio/') || mime.startsWith('video/')) return false;
  return !mediaId.startsWith('wa_aud_');
}

export async function saveWAMedia(
  mediaId: string,
  payload: Blob | string
): Promise<string> {
  requestDevicePersistentStorage();

  // Immediately convert any File/Blob into self-contained immutable Data URL bytes
  let permanentDataUrl: string;
  if (typeof payload === 'string') {
    permanentDataUrl = payload.startsWith('blob:')
      ? await serializeImageToPermanentDataUrl(payload, 1280, 0.86)
      : payload;
  } else if (isLikelyImagePayload(mediaId, payload)) {
    const isAvatar = mediaId.startsWith('wa_av_') || mediaId.startsWith('wa_me_');
    permanentDataUrl = await serializeImageToPermanentDataUrl(
      payload,
      isAvatar ? 512 : 1280,
      isAvatar ? 0.86 : 0.85
    );
  } else {
    const audioUrl = await serializeBlobToPermanentDataUrl(payload);
    if (!audioUrl) {
      throw new Error('Could not read audio media bytes.');
    }
    permanentDataUrl = audioUrl;
  }

  setMediaCache(mediaId, permanentDataUrl);

  // Persist durably across WhatsApp IDB + Unified Permanent Vault (Vault IDB + Cache API + OPFS)
  const [idbRes] = await Promise.allSettled([
    putWAMediaRecord(mediaId, permanentDataUrl),
    saveVaultMedia(vaultKey(mediaId), permanentDataUrl),
  ]);

  if (idbRes.status === 'rejected') {
    dbPromise = null;
  }

  return mediaId;
}

export async function getWAMedia(mediaId: string): Promise<Blob | string | null> {
  if (!mediaId) return null;
  try {
    const db = await openWAMediaDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(WA_STORE_NAME, 'readonly');
      const store = tx.objectStore(WA_STORE_NAME);
      const req = store.get(mediaId);

      req.onsuccess = () => {
        resolve(req.result !== undefined ? req.result : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    dbPromise = null;
    console.error('[WhatsApp IndexedDB] Failed to fetch media:', mediaId, err);
    return null;
  }
}

export async function getWAMediaUrl(mediaId?: string | null): Promise<string | null> {
  if (!mediaId) return null;

  const memCached = mediaUrlCache.get(mediaId) || getCachedVaultMedia(vaultKey(mediaId));
  if (memCached) {
    setMediaCache(mediaId, memCached);
    return memCached;
  }

  // 1. Try WhatsApp IndexedDB
  const data = await getWAMedia(mediaId);
  if (typeof data === 'string' && data.length > 0 && !data.startsWith('blob:')) {
    setMediaCache(mediaId, data);
    // Ensure Vault mirror also has it for triple-layer protection
    void saveVaultMedia(vaultKey(mediaId), data).catch(() => {});
    return data;
  }

  // 2. Legacy Blob/File auto-migration: read bytes safely into an immutable Data URL
  //    Never return URL.createObjectURL(deadFileHandle) which causes broken <img> icons!
  if (data instanceof Blob) {
    const migratedDataUrl = await serializeBlobToPermanentDataUrl(data);
    if (migratedDataUrl) {
      setMediaCache(mediaId, migratedDataUrl);
      // Permanently upgrade legacy record to immutable Data URL in both IDB + Vault
      void putWAMediaRecord(mediaId, migratedDataUrl).catch(() => {});
      void saveVaultMedia(vaultKey(mediaId), migratedDataUrl).catch(() => {});
      return migratedDataUrl;
    }
  }

  // 3. Self-healing recovery from Unified Permanent Vault (Vault IDB -> Cache API -> OPFS)
  const recovered = await getVaultMedia(vaultKey(mediaId));
  if (recovered) {
    setMediaCache(mediaId, recovered);
    void putWAMediaRecord(mediaId, recovered).catch(() => {});
    return recovered;
  }

  return null;
}

export async function deleteWAMedia(mediaId: string): Promise<void> {
  if (!mediaId) return;
  const cached = mediaUrlCache.get(mediaId);
  if (cached && cached.startsWith('blob:')) {
    URL.revokeObjectURL(cached);
  }
  mediaUrlCache.delete(mediaId);

  await Promise.allSettled([
    (async () => {
      try {
        const db = await openWAMediaDB();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(WA_STORE_NAME, 'readwrite');
          tx.objectStore(WA_STORE_NAME).delete(mediaId);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch (err) {
        dbPromise = null;
        console.error('[WhatsApp IndexedDB] Failed to delete media:', mediaId, err);
      }
    })(),
    deleteVaultMedia(vaultKey(mediaId)),
  ]);
}
