import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { getSimulatedTime } from './time';
import { normalizePhoneDigits } from './phoneNumbers';
import { pushSystemNotification } from './notifications';

export const WA_PLUS_PRICE_NGN = 25000;
export const WA_PLUS_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours
export const WA_PLUS_WARN_BEFORE_MS = 4 * 60 * 60 * 1000; // 4 hours before expiry
export const WA_PLUS_GRACE_MS = 2 * 60 * 60 * 1000; // 2 hours grace extension

export const WA_ICON_STORAGE_KEY = 'wa_plus_selected_icon_v1';
export const WA_BUBBLE_STORAGE_KEY = 'wa_chat_bubble_theme_v1';
export const WA_PLUS_ACTIVE_KEY = 'wa_plus_active_local_v1';
export const WA_PLUS_META_KEY = 'wa_plus_meta_v2';
export const WA_ICONS_UPDATED_EVENT = 'wa_plus_icons_updated';

export interface WaPlusSubscriptionMeta {
  active: boolean;
  cycleId: string;
  activatedAt: number;
  expiresAt: number;
  graceEndsAt: number;
  warn4hSent: boolean;
  graceSent: boolean;
  expiredSent: boolean;
}

export interface WaBubbleTheme {
  id: string;
  name: string;
  sentBg: string;
  sentText: string;
  receivedBg: string;
  receivedText: string;
  previewSwatch: string;
}

export const WA_BUBBLE_THEMES: WaBubbleTheme[] = [
  { id: 'classic', name: 'Classic Green', sentBg: '#005c4b', sentText: '#e9edef', receivedBg: '#202c33', receivedText: '#e9edef', previewSwatch: '#005c4b' },
  { id: 'ocean', name: 'Ocean Blue', sentBg: '#0b4f78', sentText: '#eef7ff', receivedBg: '#18242e', receivedText: '#e5edf4', previewSwatch: '#0284c7' },
  { id: 'violet', name: 'Royal Violet', sentBg: '#4c2685', sentText: '#f5f0ff', receivedBg: '#1f1c2e', receivedText: '#e8e4f3', previewSwatch: '#7c3aed' },
  { id: 'rose', name: 'Rose Berry', sentBg: '#7a1f45', sentText: '#fff0f6', receivedBg: '#261c22', receivedText: '#f2e6ec', previewSwatch: '#e11d48' },
  { id: 'amber', name: 'Warm Amber', sentBg: '#78460b', sentText: '#fff8ec', receivedBg: '#242019', receivedText: '#efe9df', previewSwatch: '#d97706' },
  { id: 'slate', name: 'Minimal Slate', sentBg: '#334155', sentText: '#f8fafc', receivedBg: '#1b222c', receivedText: '#e2e8f0', previewSwatch: '#475569' },
  { id: 'teal', name: 'Arctic Teal', sentBg: '#0f5c63', sentText: '#ecfeff', receivedBg: '#172529', receivedText: '#e2f1f3', previewSwatch: '#0d9488' },
  { id: 'obsidian', name: 'Gold Obsidian', sentBg: '#2f2918', sentText: '#fde68a', receivedBg: '#1a1a1f', receivedText: '#e4e4e7', previewSwatch: '#eab308' },
];

export interface WaCustomIconSpec {
  id: string;
  name: string;
  bg: string;
  glyphColor: string;
  border?: string;
  ringColor?: string;
  accentDot?: string;
  glow?: string;
}

export const WA_CUSTOM_ICONS: WaCustomIconSpec[] = [
  { id: 'classic', name: 'Classic', bg: 'linear-gradient(180deg, #5FF876 0%, #1EB844 100%)', glyphColor: '#FFFFFF' },
  { id: 'obsidian', name: 'Obsidian', bg: 'linear-gradient(145deg, #27272a 0%, #09090b 100%)', glyphColor: '#25D366', border: '1px solid rgba(37,211,102,0.45)' },
  { id: 'gold', name: '24K Gold', bg: 'linear-gradient(145deg, #fef08a 0%, #eab308 42%, #854d0e 100%)', glyphColor: '#18181b', border: '1px solid rgba(254,240,138,0.65)' },
  { id: 'emerald_glass', name: 'Emerald Pro', bg: 'linear-gradient(145deg, #064e3b 0%, #047857 50%, #10b981 100%)', glyphColor: '#ecfdf5', border: '1px solid rgba(110,231,183,0.4)', glow: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.28), transparent 55%)' },
  { id: 'midnight_blue', name: 'Midnight', bg: 'linear-gradient(145deg, #0f172a 0%, #1e3a8a 60%, #0ea5e9 100%)', glyphColor: '#e0f2fe', border: '1px solid rgba(56,189,248,0.4)' },
  { id: 'royal_violet', name: 'Amethyst', bg: 'linear-gradient(145deg, #2e1065 0%, #6d28d9 58%, #c084fc 100%)', glyphColor: '#faf5ff', border: '1px solid rgba(216,180,254,0.45)' },
  { id: 'sunset', name: 'Sunset', bg: 'linear-gradient(145deg, #f97316 0%, #e11d48 55%, #4c1d95 100%)', glyphColor: '#ffffff', glow: 'radial-gradient(circle at 80% 18%, rgba(254,240,138,0.35), transparent 55%)' },
  { id: 'pearl', name: 'Pearl White', bg: 'linear-gradient(180deg, #ffffff 0%, #e2e8f0 100%)', glyphColor: '#16a34a', border: '1px solid rgba(148,163,184,0.45)' },
  { id: 'carbon', name: 'Carbon', bg: 'repeating-linear-gradient(135deg, #18181b 0px, #18181b 4px, #27272a 4px, #27272a 8px)', glyphColor: '#f4f4f5', border: '1px solid rgba(255,255,255,0.2)', accentDot: '#25D366' },
  { id: 'sakura', name: 'Sakura', bg: 'linear-gradient(145deg, #fdf2f8 0%, #f472b6 55%, #db2777 100%)', glyphColor: '#ffffff', border: '1px solid rgba(255,255,255,0.45)' },
  { id: 'cyber', name: 'Neon Cyber', bg: 'linear-gradient(145deg, #09090b 0%, #111827 100%)', glyphColor: '#22d3ee', border: '1.5px solid #22d3ee', glow: 'radial-gradient(circle at 50% 50%, rgba(34,211,238,0.22), transparent 68%)' },
  { id: 'crimson', name: 'Crimson', bg: 'linear-gradient(145deg, #450a0a 0%, #991b1b 55%, #ef4444 100%)', glyphColor: '#fef2f2', border: '1px solid rgba(252,165,165,0.35)' },
  { id: 'mint_frost', name: 'Mint Frost', bg: 'linear-gradient(145deg, #ccfbf1 0%, #5eead4 48%, #0f766e 100%)', glyphColor: '#042f2e', border: '1px solid rgba(255,255,255,0.6)' },
  { id: 'aurora', name: 'Aurora', bg: 'linear-gradient(135deg, #06b6d4 0%, #10b981 50%, #6366f1 100%)', glyphColor: '#ffffff', glow: 'radial-gradient(circle at 25% 75%, rgba(167,243,208,0.32), transparent 58%)' },
  { id: 'copper', name: 'Rose Gold', bg: 'linear-gradient(145deg, #fde2e4 0%, #e07a5f 52%, #7f3f36 100%)', glyphColor: '#fff8f6', border: '1px solid rgba(253,226,228,0.55)' },
  { id: 'indigo_dark', name: 'Noir Indigo', bg: 'linear-gradient(145deg, #1e1b4b 0%, #312e81 60%, #4f46e5 100%)', glyphColor: '#a5b4fc', border: '1px solid rgba(165,180,252,0.4)' },
  { id: 'lime_pulse', name: 'Volt Lime', bg: 'linear-gradient(145deg, #1a2e05 0%, #3f6212 52%, #84cc16 100%)', glyphColor: '#ecfccb', border: '1px solid rgba(190,242,100,0.45)' },
  { id: 'sky_cloud', name: 'Skyline', bg: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 55%, #075985 100%)', glyphColor: '#ffffff', ringColor: 'rgba(255,255,255,0.4)' },
  { id: 'titanium', name: 'Titanium', bg: 'linear-gradient(145deg, #94a3b8 0%, #475569 52%, #1e293b 100%)', glyphColor: '#f8fafc', border: '1px solid rgba(226,232,240,0.45)' },
  { id: 'holo', name: 'Diamond', bg: 'linear-gradient(135deg, #f5d0fe 0%, #bae6fd 35%, #bbf7d0 68%, #fef08a 100%)', glyphColor: '#0f172a', border: '1px solid rgba(255,255,255,0.85)' },
];

export function getSelectedWaIconId(): string {
  try {
    const id = localStorage.getItem(WA_ICON_STORAGE_KEY);
    if (id && WA_CUSTOM_ICONS.some((i) => i.id === id)) return id;
  } catch {
    // ignore
  }
  return 'classic';
}

export function setSelectedWaIconId(iconId: string): void {
  const safeId = WA_CUSTOM_ICONS.some((i) => i.id === iconId) ? iconId : 'classic';
  try {
    localStorage.setItem(WA_ICON_STORAGE_KEY, safeId);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(WA_ICONS_UPDATED_EVENT));
}

export async function saveWaCustomIconToCloud(phoneDigits: string | null | undefined, iconId: string): Promise<void> {
  const safeId = WA_CUSTOM_ICONS.some((i) => i.id === iconId) ? iconId : 'classic';
  setSelectedWaIconId(safeId);
  if (!phoneDigits) return;
  const digits = normalizePhoneDigits(phoneDigits);
  if (!digits) return;
  try {
    await setDoc(
      doc(db, 'whatsapp_users', digits),
      { plusIconId: safeId, updatedAt: getSimulatedTime() },
      { merge: true }
    );
  } catch {
    // ignore offline
  }
}

export function resetWaIconToClassic(): void {
  setSelectedWaIconId('classic');
}

export function getSelectedWaBubbleId(): string {
  try {
    const id = localStorage.getItem(WA_BUBBLE_STORAGE_KEY);
    if (id && WA_BUBBLE_THEMES.some((t) => t.id === id)) return id;
  } catch {
    // ignore
  }
  return 'classic';
}

export function setSelectedWaBubbleId(themeId: string): void {
  try {
    localStorage.setItem(WA_BUBBLE_STORAGE_KEY, themeId);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(WA_ICONS_UPDATED_EVENT));
}

export function getWaBubbleTheme(themeId?: string): WaBubbleTheme {
  const id = themeId || getSelectedWaBubbleId();
  return WA_BUBBLE_THEMES.find((t) => t.id === id) || WA_BUBBLE_THEMES[0];
}

export function getWaCustomIcon(iconId?: string): WaCustomIconSpec {
  const id = iconId || getSelectedWaIconId();
  return WA_CUSTOM_ICONS.find((i) => i.id === id) || WA_CUSTOM_ICONS[0];
}

function readMetaMap(): Record<string, WaPlusSubscriptionMeta> {
  try {
    const raw = localStorage.getItem(WA_PLUS_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMetaMap(map: Record<string, WaPlusSubscriptionMeta>): void {
  try {
    localStorage.setItem(WA_PLUS_META_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function getWaPlusMeta(phoneDigits?: string | null): WaPlusSubscriptionMeta | null {
  if (!phoneDigits) return null;
  const d = normalizePhoneDigits(phoneDigits);
  const map = readMetaMap();
  return map[d] || null;
}

export function setWaPlusMeta(phoneDigits: string, meta: WaPlusSubscriptionMeta | null): void {
  const d = normalizePhoneDigits(phoneDigits);
  const map = readMetaMap();
  if (!meta) delete map[d];
  else map[d] = meta;
  writeMetaMap(map);
  window.dispatchEvent(new Event(WA_ICONS_UPDATED_EVENT));
}

export function isWaPlusActiveLocally(phoneDigits?: string | null): boolean {
  if (!phoneDigits) return false;
  const meta = getWaPlusMeta(phoneDigits);
  if (meta) {
    const now = getSimulatedTime();
    return meta.active && now < meta.graceEndsAt;
  }
  try {
    const raw = localStorage.getItem(WA_PLUS_ACTIVE_KEY);
    if (!raw) return false;
    const map = JSON.parse(raw);
    if (map && typeof map === 'object') {
      return Boolean(map[normalizePhoneDigits(phoneDigits)]);
    }
    return false;
  } catch {
    return false;
  }
}

export function setWaPlusActiveLocally(phoneDigits: string, active: boolean): void {
  try {
    const d = normalizePhoneDigits(phoneDigits);
    const raw = localStorage.getItem(WA_PLUS_ACTIVE_KEY);
    const map = raw && raw.startsWith('{') ? JSON.parse(raw) : {};
    map[d] = active;
    localStorage.setItem(WA_PLUS_ACTIVE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(WA_ICONS_UPDATED_EVENT));
}

export function getWaPlusStatus(phoneDigits?: string | null, nowMs?: number): 'none' | 'active' | 'grace' | 'expired' {
  if (!phoneDigits) return 'none';
  const meta = getWaPlusMeta(phoneDigits);
  if (!meta) return isWaPlusActiveLocally(phoneDigits) ? 'active' : 'none';
  const now = nowMs ?? getSimulatedTime();
  if (meta.active && now < meta.expiresAt) return 'active';
  if (meta.active && now >= meta.expiresAt && now < meta.graceEndsAt) return 'grace';
  return 'expired';
}

function sendWaPlusMail(subject: string, preview: string, body: string) {
  const timeStr = new Date(getSimulatedTime()).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'WhatsApp Plus',
        senderEmail: 'billing@whatsapp.com',
        subject,
        preview,
        time: timeStr,
        body,
      },
    })
  );
  pushSystemNotification({
    title: 'WhatsApp Plus',
    messagePreview: preview,
    timestamp: timeStr,
  });
}

/**
 * Checks daily WhatsApp Plus subscription lifecycle:
 * - 4h before expiry: sends warning email
 * - At expiry (0h to +2h grace): sends 2-hour extension grace email (Renew button enabled)
 * - Past grace (+2h): sends expired email, removes blue badge & reverts icon to normal classic green!
 */
export async function checkWaPlusLifecycle(
  phoneDigits: string | null | undefined,
  displayName?: string
): Promise<'none' | 'active' | 'grace' | 'expired'> {
  if (!phoneDigits) return 'none';
  const digits = normalizePhoneDigits(phoneDigits);
  const meta = getWaPlusMeta(digits);
  if (!meta || !meta.active) return getWaPlusStatus(digits);

  const now = getSimulatedTime();
  const timeUntilExpiry = meta.expiresAt - now;
  let dirty = false;
  const next: WaPlusSubscriptionMeta = { ...meta };
  const name = displayName || 'there';

  // 1) 4-hour warning email before expiry
  if (timeUntilExpiry <= WA_PLUS_WARN_BEFORE_MS && timeUntilExpiry > 0 && !next.warn4hSent) {
    next.warn4hSent = true;
    dirty = true;
    sendWaPlusMail(
      'Your WhatsApp Plus expires in 4 hours',
      'Renew soon to keep your blue badge and custom icons.',
      `Hi ${name},\n\nYour daily WhatsApp Plus subscription will expire in less than 4 hours.\n\nIf it expires, you will lose your benefits including:\n• Blue verification badge\n• 20 custom WhatsApp app icons\n\nOpen WhatsApp → Settings → Subscription to renew for ₦${WA_PLUS_PRICE_NGN.toLocaleString()}/day.`
    );
  }

  // 2) Reached expiration → 2-hour grace extension email
  if (now >= meta.expiresAt && now < meta.graceEndsAt && !next.graceSent) {
    next.graceSent = true;
    next.warn4hSent = true;
    dirty = true;
    const graceTimeStr = new Date(meta.graceEndsAt).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    });
    sendWaPlusMail(
      'WhatsApp Plus extended by 2 hours',
      'Your subscription reached expiry — renew within 2 hours.',
      `Hi ${name},\n\nYour daily WhatsApp Plus subscription has reached expiration.\n\nWe've extended your access by 2 extra hours (until ${graceTimeStr}) so you don't lose your benefits right away.\n\nOpen WhatsApp → Settings → Subscription and tap Renew (₦${WA_PLUS_PRICE_NGN.toLocaleString()}) to continue enjoying your blue verification badge and custom icons.`
    );
  }

  // 3) Grace window finished → expire completely, remove blue tick & revert icon!
  if (now >= meta.graceEndsAt) {
    next.active = false;
    next.expiredSent = true;
    next.graceSent = true;
    next.warn4hSent = true;
    setWaPlusMeta(digits, next);
    setWaPlusActiveLocally(digits, false);
    setSelectedWaIconId('classic');

    try {
      await setDoc(
        doc(db, 'whatsapp_users', digits),
        {
          plusActive: false,
          isVerified: false,
          plusIconId: 'classic',
          plusExpiresAt: next.expiresAt,
          plusGraceEndsAt: next.graceEndsAt,
          updatedAt: now,
        },
        { merge: true }
      );
    } catch {
      // ignore offline
    }

    if (!meta.expiredSent) {
      sendWaPlusMail(
        'Your WhatsApp Plus subscription has expired',
        'Blue verification removed and app icon reset to default.',
        `Hi ${name},\n\nYour WhatsApp Plus subscription (₦${WA_PLUS_PRICE_NGN.toLocaleString()}/day) and its 2-hour extension have expired.\n\n• Blue verification badge has been removed\n• Your WhatsApp app icon has returned to the classic green icon\n\nYou can resubscribe anytime in WhatsApp → Settings → Subscription.`
      );
    }
    return 'expired';
  }

  if (dirty) {
    setWaPlusMeta(digits, next);
  }
  return now >= meta.expiresAt ? 'grace' : 'active';
}

export async function purchaseWaPlusSubscription(
  phoneDigits: string,
  displayName?: string,
  isRenewal = false
): Promise<{ ok: boolean; error?: string }> {
  const digits = normalizePhoneDigits(phoneDigits);
  if (!digits) return { ok: false, error: 'Account not ready.' };

  let currentBal = 0;
  try {
    const saved = localStorage.getItem('monipay_balance');
    currentBal = saved ? parseFloat(saved) : 0;
    if (!Number.isFinite(currentBal)) currentBal = 0;
  } catch {
    currentBal = 0;
  }

  if (currentBal < WA_PLUS_PRICE_NGN) {
    return {
      ok: false,
      error: `Insufficient MoniPay balance. You need ₦${WA_PLUS_PRICE_NGN.toLocaleString()} (available: ₦${currentBal.toLocaleString()}).`,
    };
  }

  const nextBal = currentBal - WA_PLUS_PRICE_NGN;
  const now = getSimulatedTime();
  const expiresAt = now + WA_PLUS_DURATION_MS;
  const graceEndsAt = expiresAt + WA_PLUS_GRACE_MS;
  const txId = `WAP-${String(now).slice(-6)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  try {
    localStorage.setItem('monipay_balance', String(nextBal));
    const txRaw = localStorage.getItem('monipay_transactions');
    const prevTxs = txRaw ? JSON.parse(txRaw) : [];
    const newTx = {
      id: txId,
      type: 'transfer',
      title: isRenewal ? 'WhatsApp Plus Renewal' : 'WhatsApp Plus Subscription',
      subtitle: 'Daily Plan • Blue Verification & 20 Custom Icons',
      amount: -WA_PLUS_PRICE_NGN,
      date: new Date(now).toLocaleString(),
      status: 'Completed',
      recipientName: 'WhatsApp Plus',
      bankName: 'WhatsApp Billing',
      accountNumber: '0000000001',
    };
    localStorage.setItem(
      'monipay_transactions',
      JSON.stringify([newTx, ...(Array.isArray(prevTxs) ? prevTxs : [])])
    );
    window.dispatchEvent(new Event('monipay_external_update'));
  } catch {
    return { ok: false, error: 'Could not process MoniPay payment.' };
  }

  const meta: WaPlusSubscriptionMeta = {
    active: true,
    cycleId: txId,
    activatedAt: now,
    expiresAt,
    graceEndsAt,
    warn4hSent: false,
    graceSent: false,
    expiredSent: false,
  };

  setWaPlusMeta(digits, meta);
  setWaPlusActiveLocally(digits, true);

  try {
    await setDoc(
      doc(db, 'whatsapp_users', digits),
      {
        plusActive: true,
        isVerified: true,
        plusActivatedAt: now,
        plusExpiresAt: expiresAt,
        plusGraceEndsAt: graceEndsAt,
        updatedAt: now,
      },
      { merge: true }
    );
  } catch {
    // Keep active locally if temporarily offline
  }

  const expStr = new Date(expiresAt).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  sendWaPlusMail(
    isRenewal ? 'WhatsApp Plus renewed!' : 'Welcome to WhatsApp Plus!',
    `Your ₦${WA_PLUS_PRICE_NGN.toLocaleString()}/day subscription is active until ${expStr}.`,
    `Hi ${displayName || 'there'},\n\nYour WhatsApp Plus daily subscription is now active!\n\n• Plan: WhatsApp Plus (₦${WA_PLUS_PRICE_NGN.toLocaleString()} / day)\n• Payment Method: MoniPay\n• Reference: ${txId}\n• Next Renewal Due: ${expStr}\n• Benefits Unlocked:\n  - Blue verification badge next to your name\n  - 20 custom WhatsApp app icons in Settings\n\nWe will remind you 4 hours before expiration.`
  );

  return { ok: true };
}
