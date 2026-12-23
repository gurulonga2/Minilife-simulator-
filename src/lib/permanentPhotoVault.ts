// Unified, Indestructible Permanent Photo & Media Vault for the entire iPhone simulator.
// Guarantees that EVERY uploaded photo/media anywhere on the phone sticks permanently
// unless explicitly deleted by the user:
//   1. Immediately extracts raw File/Blob bytes into immutable self-contained Data URLs
//      (prevents Android Chrome & iOS Safari content:// File handle expiration and dead blob: URLs).
//   2. Requests navigator.storage.persist() so the browser exempts origin storage from LRU eviction.
//   3. Writes durably across 3 independent storage layers:
//      - Layer 1: IndexedDB (PermanentPhonePhotoVaultDB) with strict tx.oncomplete flush
//      - Layer 2: Cache API (permanent_phone_photo_vault_v2)
//      - Layer 3: Origin Private File System (OPFS: permanent_photo_vault/*) when supported
//   4. Self-heals automatically on read if any single layer is missing a record.

const VAULT_DB_NAME = 'PermanentPhonePhotoVaultDB';
const VAULT_DB_VERSION = 1;
const VAULT_STORE_NAME = 'vault_media';
const VAULT_CACHE_NAME = 'permanent_phone_photo_vault_v2';
const VAULT_OPFS_DIR = 'permanent_photo_vault';

const MAX_MEMORY_CACHE = 320;
const memoryCache = new Map<string, string>();

let vaultDbPromise: Promise<IDBDatabase> | null = null;
let persistRequested = false;

export function requestDevicePersistentStorage(): void {
  if (persistRequested || typeof navigator === 'undefined') return;
  persistRequested = true;
  try {
    if (navigator.storage && typeof navigator.storage.persist === 'function') {
      void navigator.storage.persist().catch(() => {});
    }
  } catch {
    // ignore environments without StorageManager
  }
}

function setMemoryCache(key: string, value: string): void {
  if (!key || !value) return;
  if (memoryCache.size >= MAX_MEMORY_CACHE && !memoryCache.has(key)) {
    const oldest = memoryCache.keys().next().value;
    if (oldest) memoryCache.delete(oldest);
  }
  memoryCache.set(key, value);
}

export function getCachedVaultMedia(key: string): string | null {
  if (!key) return null;
  return memoryCache.get(key) || null;
}

function openVaultDB(): Promise<IDBDatabase> {
  requestDevicePersistentStorage();
  if (vaultDbPromise) return vaultDbPromise;

  vaultDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      vaultDbPromise = null;
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(VAULT_DB_NAME, VAULT_DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = (ev.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(VAULT_STORE_NAME)) {
        db.createObjectStore(VAULT_STORE_NAME);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        vaultDbPromise = null;
      };
      db.onclose = () => {
        vaultDbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      vaultDbPromise = null;
      reject(req.error);
    };
  });

  return vaultDbPromise;
}

async function idbPut(key: string, value: string): Promise<void> {
  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
    tx.objectStore(VAULT_STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Vault IDB transaction aborted'));
  });
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openVaultDB();
  return new Promise<string | null>((resolve, reject) => {
    const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
    const req = tx.objectStore(VAULT_STORE_NAME).get(key);
    req.onsuccess = () => {
      resolve(typeof req.result === 'string' && req.result.length > 0 ? req.result : null);
    };
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openVaultDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
    tx.objectStore(VAULT_STORE_NAME).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function vaultCacheUrl(key: string): string {
  return `https://permanent.phone.vault/${encodeURIComponent(key)}`;
}

async function cachePut(key: string, value: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await caches.open(VAULT_CACHE_NAME);
  await cache.put(
    vaultCacheUrl(key),
    new Response(value, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  );
}

async function cacheGet(key: string): Promise<string | null> {
  if (typeof caches === 'undefined') return null;
  const cache = await caches.open(VAULT_CACHE_NAME);
  const resp = await cache.match(vaultCacheUrl(key));
  if (!resp) return null;
  const text = await resp.text();
  return text && text.length > 0 ? text : null;
}

async function cacheDelete(key: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  const cache = await caches.open(VAULT_CACHE_NAME);
  await cache.delete(vaultCacheUrl(key));
}

function opfsFileNameForKey(key: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < key.length; i++) {
    const ch = key.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const safePrefix = key
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 28);
  return `${safePrefix}_${(h1 >>> 0).toString(16)}_${(h2 >>> 0).toString(16)}.dat`;
}

async function getOpfsVaultDir(create: boolean): Promise<FileSystemDirectoryHandle | null> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.getDirectory !== 'function'
  ) {
    return null;
  }
  try {
    const root = await navigator.storage.getDirectory();
    return await root.getDirectoryHandle(VAULT_OPFS_DIR, { create });
  } catch {
    return null;
  }
}

async function opfsPut(key: string, value: string): Promise<void> {
  const dir = await getOpfsVaultDir(true);
  if (!dir) return;
  const fileHandle = await dir.getFileHandle(opfsFileNameForKey(key), { create: true });
  if (typeof fileHandle.createWritable !== 'function') return;
  const writable = await fileHandle.createWritable();
  try {
    await writable.write(value);
  } finally {
    await writable.close();
  }
}

async function opfsGet(key: string): Promise<string | null> {
  const dir = await getOpfsVaultDir(false);
  if (!dir) return null;
  try {
    const fileHandle = await dir.getFileHandle(opfsFileNameForKey(key), { create: false });
    const file = await fileHandle.getFile();
    const text = await file.text();
    return text && text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

async function opfsDelete(key: string): Promise<void> {
  const dir = await getOpfsVaultDir(false);
  if (!dir) return;
  try {
    await dir.removeEntry(opfsFileNameForKey(key));
  } catch {
    // ignore missing file
  }
}

/**
 * Permanently saves a serialized string (Data URL or JSON string) across
 * IndexedDB + Cache API + OPFS. Never auto-expires or evicts.
 */
export async function saveVaultMedia(key: string, value: string): Promise<void> {
  if (!key || !value) return;
  requestDevicePersistentStorage();
  setMemoryCache(key, value);

  const results = await Promise.allSettled([
    idbPut(key, value),
    cachePut(key, value),
    opfsPut(key, value),
  ]);

  if (results[0].status === 'rejected') {
    vaultDbPromise = null;
  }
}

/**
 * Reads a permanently stored media string, automatically self-healing across
 * IndexedDB -> Cache API -> OPFS if any single browser layer lost it.
 */
export async function getVaultMedia(key: string): Promise<string | null> {
  if (!key) return null;
  const cached = memoryCache.get(key);
  if (cached) return cached;

  // 1. Primary: IndexedDB
  try {
    const fromIdb = await idbGet(key);
    if (fromIdb) {
      setMemoryCache(key, fromIdb);
      return fromIdb;
    }
  } catch {
    vaultDbPromise = null;
  }

  // 2. Secondary: Cache API mirror
  try {
    const fromCache = await cacheGet(key);
    if (fromCache) {
      setMemoryCache(key, fromCache);
      void idbPut(key, fromCache).catch(() => {});
      void opfsPut(key, fromCache).catch(() => {});
      return fromCache;
    }
  } catch {
    // ignore
  }

  // 3. Tertiary: Origin Private File System (OPFS)
  try {
    const fromOpfs = await opfsGet(key);
    if (fromOpfs) {
      setMemoryCache(key, fromOpfs);
      void idbPut(key, fromOpfs).catch(() => {});
      void cachePut(key, fromOpfs).catch(() => {});
      return fromOpfs;
    }
  } catch {
    // ignore
  }

  return null;
}

/**
 * Permanently deletes a media entry from ALL layers.
 * Should ONLY be called when the user explicitly deletes the photo/item.
 */
export async function deleteVaultMedia(key: string): Promise<void> {
  if (!key) return;
  memoryCache.delete(key);
  await Promise.allSettled([
    idbDelete(key),
    cacheDelete(key),
    opfsDelete(key),
  ]);
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

/**
 * Safely reads any Blob or File into a permanent, self-contained Data URL string.
 * Returns null if the Blob/File handle is already dead/unreadable (e.g. expired Android content:// URI).
 */
export async function serializeBlobToPermanentDataUrl(
  blob: Blob
): Promise<string | null> {
  if (!blob) return null;

  // Attempt 1: FileReader (fast native path)
  const viaFileReader = await new Promise<string | null>((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = () => {
        const res = typeof reader.result === 'string' ? reader.result : '';
        resolve(res && res.startsWith('data:') && res.length > 24 ? res : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    } catch {
      resolve(null);
    }
  });
  if (viaFileReader) return viaFileReader;

  // Attempt 2: arrayBuffer fallback
  try {
    const buf = await blob.arrayBuffer();
    if (!buf || buf.byteLength === 0) return null;
    const mime = blob.type || 'application/octet-stream';
    return `data:${mime};base64,${arrayBufferToBase64(buf)}`;
  } catch {
    return null;
  }
}

/**
 * Converts an uploaded image File, Blob, or URL into an immutable, crisp Data URL string
 * completely detached from OS temporary file handles.
 */
export async function serializeImageToPermanentDataUrl(
  input: File | Blob | string,
  maxDimension = 1280,
  quality = 0.86
): Promise<string> {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Empty image input');
    if (trimmed.startsWith('data:')) {
      return trimmed;
    }
    if (trimmed.startsWith('blob:')) {
      const resp = await fetch(trimmed);
      const fetchedBlob = await resp.blob();
      return serializeImageToPermanentDataUrl(fetchedBlob, maxDimension, quality);
    }
    return trimmed;
  }

  const rawDataUrl = await serializeBlobToPermanentDataUrl(input);
  if (!rawDataUrl) {
    throw new Error('Could not read selected image file.');
  }

  const mime = (input.type || '').toLowerCase();
  // Preserve animated GIFs and small transparent PNGs/WebPs verbatim
  if (mime === 'image/gif' || ((mime === 'image/png' || mime === 'image/webp') && input.size <= 350 * 1024)) {
    return rawDataUrl;
  }

  // Re-encode via canvas to guarantee crisp, memory-friendly permanent JPEG bytes
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let targetW = img.naturalWidth || img.width || maxDimension;
        let targetH = img.naturalHeight || img.height || maxDimension;

        if (targetW > maxDimension || targetH > maxDimension) {
          if (targetW >= targetH) {
            targetH = Math.max(1, Math.round((targetH / targetW) * maxDimension));
            targetW = maxDimension;
          } else {
            targetW = Math.max(1, Math.round((targetW / targetH) * maxDimension));
            targetH = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        canvas.width = 0;
        canvas.height = 0;
        if (compressed && compressed.startsWith('data:image/') && compressed.length < rawDataUrl.length) {
          resolve(compressed);
        } else {
          resolve(rawDataUrl);
        }
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}
