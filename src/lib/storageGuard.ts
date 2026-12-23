import { setHeavyItem } from './db';

const GUARD_INSTALLED_FLAG = '__ios_sim_localstorage_guard_installed__';

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number; message?: string };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014 ||
    (typeof e.message === 'string' && e.message.toLowerCase().includes('quota'))
  );
}

const RAW_SET_ITEM: typeof Storage.prototype.setItem | null =
  typeof Storage !== 'undefined' ? Storage.prototype.setItem : null;

/**
 * Removes redundant duplicate keys and oversized regenerable caches
 * without touching user accounts, balances, or core records.
 */
export function reclaimLocalStorageSpace(
  targetKey?: string,
  rawSetItem: typeof Storage.prototype.setItem | null = RAW_SET_ITEM
): void {
  const writeRaw = (k: string, v: string) => {
    if (rawSetItem) {
      rawSetItem.call(localStorage, k, v);
    }
  };

  try {
    // 1. Remove duplicate wallpaper key if systemWallpaper already exists
    const sysWp = localStorage.getItem('systemWallpaper');
    const legacyWp = localStorage.getItem('ios_wallpaper');
    if (sysWp && legacyWp && legacyWp.length > 5_000) {
      localStorage.removeItem('ios_wallpaper');
    } else if (!sysWp && legacyWp && legacyWp.length > 50_000) {
      // Consolidate into systemWallpaper only
      void setHeavyItem('systemWallpaper', legacyWp);
    }

    // 2. Remove redundant WhatsApp 3rd mirror if wa_messages exists
    const waMsgs = localStorage.getItem('wa_messages');
    const waMirror = localStorage.getItem('whatsappChats');
    if (waMsgs && waMirror && waMirror.length > 20_000 && targetKey !== 'whatsappChats') {
      localStorage.removeItem('whatsappChats');
    }

    // 3. Remove oversized transient ShopIt pending receipt data URL
    const pendingReceipt = localStorage.getItem('shopit_pending_receipt_url');
    if (pendingReceipt && pendingReceipt.length > 50_000 && targetKey !== 'shopit_pending_receipt_url') {
      localStorage.removeItem('shopit_pending_receipt_url');
    }

    // 4. Offload heavy base64 uploaded photo gallery from localStorage -> IndexedDB (preserving ALL photos)
    const uploadedRaw = localStorage.getItem('ios_uploaded_photos');
    if (uploadedRaw && uploadedRaw.length > 150_000 && targetKey !== 'ios_uploaded_photos') {
      try {
        const parsed = JSON.parse(uploadedRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          void import('./db').then(async ({ getHeavyItem }) => {
            try {
              const existing = (await getHeavyItem<any[]>('ios_uploaded_photos')) || [];
              const merged = [...parsed];
              const seen = new Set(parsed.map((p: any) => p?.id || p?.dataUrl));
              for (const item of existing) {
                const k = item?.id || item?.dataUrl;
                if (k && !seen.has(k)) {
                  merged.push(item);
                  seen.add(k);
                }
              }
              await setHeavyItem('ios_uploaded_photos', merged);
            } catch {
              await setHeavyItem('ios_uploaded_photos', parsed);
            }
          });
          localStorage.removeItem('ios_uploaded_photos');
        }
      } catch {
        localStorage.removeItem('ios_uploaded_photos');
      }
    }

    // 5. Trim duplicate gmailInbox mirror if bloated
    const gmailRaw = localStorage.getItem('gmailInbox');
    if (gmailRaw && gmailRaw.length > 150_000 && targetKey !== 'gmailInbox') {
      try {
        const parsed = JSON.parse(gmailRaw);
        if (Array.isArray(parsed)) {
          const trimmed = parsed.slice(0, 20);
          localStorage.removeItem('gmailInbox');
          try {
            writeRaw('gmailInbox', JSON.stringify(trimmed));
          } catch {
            // leave cleared
          }
        }
      } catch {
        localStorage.removeItem('gmailInbox');
      }
    }

    // 6. Trim system notifications to most recent 40
    const notifRaw = localStorage.getItem('ios_system_notifications');
    if (notifRaw && notifRaw.length > 80_000 && targetKey !== 'ios_system_notifications') {
      try {
        const parsed = JSON.parse(notifRaw);
        if (Array.isArray(parsed) && parsed.length > 40) {
          localStorage.removeItem('ios_system_notifications');
          try {
            writeRaw('ios_system_notifications', JSON.stringify(parsed.slice(0, 40)));
          } catch {
            // ignore
          }
        }
      } catch {
        // ignore
      }
    }
  } catch {
    // never throw from cleanup
  }
}

/**
 * Strips huge inline base64 blobs from older emails so ios_mails stays compact
 * inside localStorage while the full payload is backed up in IndexedDB.
 */
export function compactMailsForStorage<T extends Record<string, any>>(mails: T[]): T[] {
  return mails.slice(0, 60).map((m, idx) => {
    const next: Record<string, any> = { ...m };
    if (typeof next.senderPhoto === 'string' && next.senderPhoto.startsWith('data:') && next.senderPhoto.length > 20_000) {
      next.senderPhoto = undefined;
    }
    if (idx >= 15 && typeof next.htmlBody === 'string' && next.htmlBody.length > 15_000) {
      next.htmlBody = undefined;
    }
    if (next.attachment && typeof next.attachment === 'object') {
      const att = { ...next.attachment };
      if (typeof att.dataUrl === 'string' && att.dataUrl.length > 30_000) {
        att.dataUrl = undefined;
      }
      if (typeof att.url === 'string' && att.url.startsWith('data:') && att.url.length > 30_000) {
        att.url = undefined;
      }
      next.attachment = att;
    }
    return next as T;
  });
}

/**
 * Installs a global Storage.prototype.setItem safeguard before React mounts.
 * - Proactively deduplicates redundant wallpaper / chat mirrors on startup.
 * - On QuotaExceededError, reclaims space and retries transparently instead of crashing the app.
 */
export function installLocalStorageQuotaGuard(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const win = window as unknown as Record<string, unknown>;
  if (win[GUARD_INSTALLED_FLAG]) return;
  win[GUARD_INSTALLED_FLAG] = true;

  const originalSetItem = Storage.prototype.setItem;

  // Proactive startup deduplication so bloated legacy keys don't block initial mount
  try {
    const sysWp = localStorage.getItem('systemWallpaper');
    const legacyWp = localStorage.getItem('ios_wallpaper');
    if (sysWp && legacyWp && legacyWp.length > 5_000) {
      localStorage.removeItem('ios_wallpaper');
    }
    const waMsgs = localStorage.getItem('wa_messages');
    const waMirror = localStorage.getItem('whatsappChats');
    if (waMsgs && waMirror && waMirror.length > 40_000) {
      localStorage.removeItem('whatsappChats');
    }
  } catch {
    // ignore startup errors
  }

  Storage.prototype.setItem = function safePatchedSetItem(key: string, value: string): void {
    try {
      originalSetItem.call(this, key, value);
      return;
    } catch (err) {
      if (this !== window.localStorage || !isQuotaError(err)) {
        throw err;
      }
    }

    // Attempt 1: Reclaim redundant/bloated caches and retry
    reclaimLocalStorageSpace(key, originalSetItem);
    try {
      originalSetItem.call(this, key, value);
      return;
    } catch (err2) {
      if (!isQuotaError(err2)) throw err2;
    }

    // Attempt 2: If still full, evict large base64 wallpaper/photo caches to IndexedDB & retry
    try {
      if (key !== 'ios_uploaded_photos') {
        const up = localStorage.getItem('ios_uploaded_photos');
        if (up) {
          try {
            void setHeavyItem('ios_uploaded_photos', JSON.parse(up));
          } catch {
            // ignore
          }
          localStorage.removeItem('ios_uploaded_photos');
        }
      }
      if (key !== 'systemWallpaper' && key !== 'ios_wallpaper') {
        const wp = localStorage.getItem('systemWallpaper');
        if (wp && wp.startsWith('data:') && wp.length > 100_000) {
          void setHeavyItem('systemWallpaper', wp);
          localStorage.removeItem('systemWallpaper');
        }
        const legWp = localStorage.getItem('ios_wallpaper');
        if (legWp && legWp.startsWith('data:') && legWp.length > 100_000) {
          localStorage.removeItem('ios_wallpaper');
        }
      }
      originalSetItem.call(this, key, value);
      return;
    } catch (err3) {
      if (!isQuotaError(err3)) throw err3;
    }

    // Attempt 3: Special compaction for ios_mails if it itself is oversized
    if (key === 'ios_mails') {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          void setHeavyItem('ios_mails', parsed);
          const compacted = compactMailsForStorage(parsed);
          originalSetItem.call(this, key, JSON.stringify(compacted));
          return;
        }
      } catch {
        // fall through to soft warn
      }
    }

    // Attempt 4: Back up oversized key to IndexedDB and avoid crashing the UI
    try {
      void setHeavyItem(key, value);
    } catch {
      // ignore
    }
    console.warn(`[StorageGuard] Quota exceeded while saving "${key}" (${value.length} chars). Offloaded/skipped without crashing.`);
  };
}
