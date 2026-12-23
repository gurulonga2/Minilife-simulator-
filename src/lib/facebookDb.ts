// Dedicated permanent IndexedDB persistence for Facebook & Meta Business Suite
// profile pictures, cover photos, Page photos, and user-uploaded post media.
// Uses singleton connection pooling, navigator.storage.persist(), transaction.oncomplete
// durability, and a redundant Cache API mirror so photos never disappear unless explicitly deleted.

import { requestPersistentStorage } from './db';
import {
  deleteVaultMedia,
  getVaultMedia,
  saveVaultMedia,
} from './permanentPhotoVault';

const FB_DB_NAME = 'FacebookMediaDB';
const FB_DB_VERSION = 1;
const FB_STORE_NAME = 'fb_media';
const FB_PHOTO_CACHE_NAME = 'permanent_fb_photo_vault_v1';

let fbDbPromise: Promise<IDBDatabase> | null = null;

function openFacebookDB(): Promise<IDBDatabase> {
  requestPersistentStorage();
  if (fbDbPromise) return fbDbPromise;

  fbDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      fbDbPromise = null;
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }

    const req = window.indexedDB.open(FB_DB_NAME, FB_DB_VERSION);

    req.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(FB_STORE_NAME)) {
        db.createObjectStore(FB_STORE_NAME);
      }
    };

    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        db.close();
        fbDbPromise = null;
      };
      db.onclose = () => {
        fbDbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => {
      fbDbPromise = null;
      reject(req.error);
    };
  });

  return fbDbPromise;
}

function fbCacheUrl(key: string): string {
  return `https://local.fb.photo.vault/${encodeURIComponent(key)}`;
}

async function putMediaRecord(key: string, dataUrl: string): Promise<void> {
  requestPersistentStorage();
  try {
    const db = await openFacebookDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FB_STORE_NAME, 'readwrite');
      const store = tx.objectStore(FB_STORE_NAME);
      store.put(dataUrl, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Facebook IndexedDB transaction aborted'));
    });
  } catch (err) {
    fbDbPromise = null;
    // Still attempt redundant vault/cache persistence even if local FB IDB fails
    await Promise.allSettled([
      saveVaultMedia(`fb:${key}`, dataUrl),
      typeof caches !== 'undefined'
        ? caches
            .open(FB_PHOTO_CACHE_NAME)
            .then((cache) =>
              cache.put(
                fbCacheUrl(key),
                new Response(dataUrl, { headers: { 'Content-Type': 'text/plain' } })
              )
            )
        : Promise.resolve(),
    ]);
    throw err;
  }

  await Promise.allSettled([
    saveVaultMedia(`fb:${key}`, dataUrl),
    typeof caches !== 'undefined'
      ? caches
          .open(FB_PHOTO_CACHE_NAME)
          .then((cache) =>
            cache.put(
              fbCacheUrl(key),
              new Response(dataUrl, { headers: { 'Content-Type': 'text/plain' } })
            )
          )
      : Promise.resolve(),
  ]);
}

async function getMediaRecord(key: string): Promise<string | null> {
  try {
    const db = await openFacebookDB();
    const val = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(FB_STORE_NAME, 'readonly');
      const store = tx.objectStore(FB_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(typeof req.result === 'string' && req.result.length > 0 ? req.result : null);
      };
      req.onerror = () => reject(req.error);
    });
    if (val) {
      void saveVaultMedia(`fb:${key}`, val).catch(() => {});
      return val;
    }
  } catch {
    fbDbPromise = null;
  }

  // Self-healing recovery from Unified Permanent Vault (Vault IDB -> Cache API -> OPFS)
  const fromVault = await getVaultMedia(`fb:${key}`);
  if (fromVault) {
    void putMediaRecord(key, fromVault).catch(() => {});
    return fromVault;
  }

  // Legacy Facebook Cache API mirror fallback
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(FB_PHOTO_CACHE_NAME);
      const resp = await cache.match(fbCacheUrl(key));
      if (resp) {
        const text = await resp.text();
        if (text && text.length > 0) {
          void putMediaRecord(key, text).catch(() => {});
          return text;
        }
      }
    } catch {
      // ignore
    }
  }
  return null;
}

async function deleteMediaRecord(key: string): Promise<void> {
  await Promise.allSettled([
    (async () => {
      try {
        const db = await openFacebookDB();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(FB_STORE_NAME, 'readwrite');
          const store = tx.objectStore(FB_STORE_NAME);
          store.delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch {
        fbDbPromise = null;
      }
    })(),
    deleteVaultMedia(`fb:${key}`),
    typeof caches !== 'undefined'
      ? caches
          .open(FB_PHOTO_CACHE_NAME)
          .then((cache) => cache.delete(fbCacheUrl(key)))
      : Promise.resolve(),
  ]);
}

/**
 * Compresses an uploaded image File into a crisp JPEG Data URL sized cleanly for mobile avatars, covers, or posts.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 640,
  quality = 0.84
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }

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
          resolve(compressed);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// Account Profile Picture
export async function saveFacebookProfilePicture(
  accountId: string,
  fileOrDataUrl: File | string
): Promise<string> {
  const dataUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await compressImageFileToDataUrl(fileOrDataUrl, 512, 0.86);
  await putMediaRecord(`avatar_${accountId}`, dataUrl);
  return dataUrl;
}

export async function getFacebookProfilePicture(accountId: string): Promise<string | null> {
  if (!accountId) return null;
  return getMediaRecord(`avatar_${accountId}`);
}

export async function deleteFacebookProfilePicture(accountId: string): Promise<void> {
  if (!accountId) return;
  await deleteMediaRecord(`avatar_${accountId}`);
}

// Account Cover Photo
export async function saveFacebookCoverPhoto(
  accountId: string,
  fileOrDataUrl: File | string
): Promise<string> {
  const dataUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await compressImageFileToDataUrl(fileOrDataUrl, 960, 0.84);
  await putMediaRecord(`cover_${accountId}`, dataUrl);
  return dataUrl;
}

export async function getFacebookCoverPhoto(accountId: string): Promise<string | null> {
  if (!accountId) return null;
  return getMediaRecord(`cover_${accountId}`);
}

// Page Avatar & Cover Photo
export async function saveFacebookPageAvatar(
  pageId: string,
  fileOrDataUrl: File | string
): Promise<string> {
  const dataUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await compressImageFileToDataUrl(fileOrDataUrl, 512, 0.86);
  await putMediaRecord(`page_avatar_${pageId}`, dataUrl);
  return dataUrl;
}

export async function getFacebookPageAvatar(pageId: string): Promise<string | null> {
  if (!pageId) return null;
  return getMediaRecord(`page_avatar_${pageId}`);
}

export async function saveFacebookPageCover(
  pageId: string,
  fileOrDataUrl: File | string
): Promise<string> {
  const dataUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await compressImageFileToDataUrl(fileOrDataUrl, 960, 0.84);
  await putMediaRecord(`page_cover_${pageId}`, dataUrl);
  return dataUrl;
}

export async function getFacebookPageCover(pageId: string): Promise<string | null> {
  if (!pageId) return null;
  return getMediaRecord(`page_cover_${pageId}`);
}

const fbMediaMemoryCache = new Map<string, string>();
const MAX_FB_MEDIA_MEMORY_CACHE = 180;

function cacheFbMedia(fullKey: string, dataUrl: string): void {
  if (fbMediaMemoryCache.size >= MAX_FB_MEDIA_MEMORY_CACHE && !fbMediaMemoryCache.has(fullKey)) {
    const firstKey = fbMediaMemoryCache.keys().next().value;
    if (firstKey) fbMediaMemoryCache.delete(firstKey);
  }
  fbMediaMemoryCache.set(fullKey, dataUrl);
}

export function getCachedFacebookMedia(
  source: 'post' | 'chat',
  mediaKey: string
): string | null {
  if (!mediaKey) return null;
  return fbMediaMemoryCache.get(`${source}_${mediaKey}`) || null;
}

// User Post Photo Media
export async function saveFacebookPostMedia(
  mediaKey: string,
  fileOrDataUrl: File | string
): Promise<string> {
  const dataUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await compressImageFileToDataUrl(fileOrDataUrl, 960, 0.84);
  const fullKey = `post_${mediaKey}`;
  cacheFbMedia(fullKey, dataUrl);
  await putMediaRecord(fullKey, dataUrl);
  return dataUrl;
}

export async function getFacebookPostMedia(mediaKey: string): Promise<string | null> {
  if (!mediaKey) return null;
  const fullKey = `post_${mediaKey}`;
  const cached = fbMediaMemoryCache.get(fullKey);
  if (cached) return cached;
  const val = await getMediaRecord(fullKey);
  if (val) cacheFbMedia(fullKey, val);
  return val;
}

// Messenger & Meta Business Suite Inbox Chat Photo Media
export async function saveFacebookChatMedia(
  mediaKey: string,
  fileOrDataUrl: File | string
): Promise<string> {
  const dataUrl =
    typeof fileOrDataUrl === 'string'
      ? fileOrDataUrl
      : await compressImageFileToDataUrl(fileOrDataUrl, 960, 0.84);
  const fullKey = `chat_${mediaKey}`;
  cacheFbMedia(fullKey, dataUrl);
  await putMediaRecord(fullKey, dataUrl);
  return dataUrl;
}

export async function getFacebookChatMedia(mediaKey: string): Promise<string | null> {
  if (!mediaKey) return null;
  const fullKey = `chat_${mediaKey}`;
  const cached = fbMediaMemoryCache.get(fullKey);
  if (cached) return cached;
  const val = await getMediaRecord(fullKey);
  if (val) cacheFbMedia(fullKey, val);
  return val;
}

export async function deleteFacebookChatMedia(mediaKeys: string[]): Promise<void> {
  for (const mk of mediaKeys) {
    const fullKey = `chat_${mk}`;
    fbMediaMemoryCache.delete(fullKey);
    await deleteMediaRecord(fullKey);
  }
}

export async function deleteFacebookAccountMedia(
  accountId: string,
  pageIds: string[] = [],
  postMediaKeys: string[] = [],
  chatMediaKeys: string[] = []
): Promise<void> {
  await deleteMediaRecord(`avatar_${accountId}`);
  await deleteMediaRecord(`cover_${accountId}`);
  for (const pid of pageIds) {
    await deleteMediaRecord(`page_avatar_${pid}`);
    await deleteMediaRecord(`page_cover_${pid}`);
  }
  for (const mk of postMediaKeys) {
    fbMediaMemoryCache.delete(`post_${mk}`);
    await deleteMediaRecord(`post_${mk}`);
  }
  for (const cmk of chatMediaKeys) {
    fbMediaMemoryCache.delete(`chat_${cmk}`);
    await deleteMediaRecord(`chat_${cmk}`);
  }
}
