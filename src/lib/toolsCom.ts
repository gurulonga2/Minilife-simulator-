import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';
import { deleteVaultMedia } from './permanentPhotoVault';

export const TOOLS_CART_KEY = 'tools_com_cart_v1';
export const TOOLS_USAGE_KEY = 'tools_com_usage_v1';
export const TOOLS_CHECKOUT_KEY = 'tools_com_checkout_v1';
export const TOOLS_PENDING_DISPATCH_KEY = 'tools_com_pending_dispatch_v1';
export const TOOLS_CONSUMED_TX_KEY = 'tools_com_consumed_tx_v1';
export const TOOLS_STATE_EVENT = 'tools_com_state_updated';

export const TOOLS_BANK_NAME = 'ToolsPro Microfinance Bank';
export const TOOLS_ACCOUNT_NAME = 'Tools.com Services';

export type ToolsWebsiteTier = 'common' | 'expert';
export type ToolsWebsiteDeliveryOption = '1_week' | '3_days' | '24_hours';
export type ToolsAudioPlatform = 'WhatsApp' | 'Messenger';
export type ToolsVideoEditPlatform = 'WhatsApp' | 'Inbox';

export const WEBSITE_PRICING_NGN: Record<ToolsWebsiteTier, Record<ToolsWebsiteDeliveryOption, number>> = {
  common: {
    '1_week': 60_000,
    '3_days': 300_000,
    '24_hours': 500_000,
  },
  expert: {
    '1_week': 180_000,
    '3_days': 500_000,
    '24_hours': 800_000,
  },
};

export const WEBSITE_DELIVERY_META: Record<
  ToolsWebsiteDeliveryOption,
  { label: string; shortLabel: string; offsetMs: number }
> = {
  '1_week': {
    label: '1 week from date',
    shortLabel: '1 Week',
    offsetMs: 7 * 86_400_000,
  },
  '3_days': {
    label: '3 days from date',
    shortLabel: '3 Days',
    offsetMs: 3 * 86_400_000,
  },
  '24_hours': {
    label: '24 hours from date',
    shortLabel: '24 Hours',
    offsetMs: 24 * 3_600_000,
  },
};

export const AUDIO_UNIT_PRICE_NGN: Record<ToolsAudioPlatform, number> = {
  WhatsApp: 7_000,
  Messenger: 3_000,
};

export const VIDEO_CALL_UNIT_PRICE_NGN = 10_000;
export const VIDEO_EDIT_UNIT_PRICE_NGN = 12_000;

export type ToolsCartItem =
  | {
      id: string;
      kind: 'website';
      displayName: string;
      tier: ToolsWebsiteTier;
      websiteName: string;
      websiteBio: string;
      websiteDescription: string;
      domainExt: string;
      domainFull: string;
      fullUrl: string;
      deliveryOption: ToolsWebsiteDeliveryOption;
      deliveryLabel: string;
      priceNGN: number;
      photoVaultKey?: string;
      logoVaultKey?: string;
      photoFallbackUrl?: string;
      logoFallbackUrl?: string;
      addedAt: number;
    }
  | {
      id: string;
      kind: 'audio';
      displayName: string;
      platform: ToolsAudioPlatform;
      durationSec: number;
      quantity: number;
      unitPriceNGN: number;
      priceNGN: number;
      addedAt: number;
    }
  | {
      id: string;
      kind: 'video_call';
      displayName: string;
      customLabel: string;
      platform: 'WhatsApp';
      durationSec: number;
      quantity: number;
      unitPriceNGN: number;
      priceNGN: number;
      addedAt: number;
    }
  | {
      id: string;
      kind: 'video_edit';
      displayName: string;
      customLabel: string;
      durationSec: number;
      pictureVaultKey: string;
      quantity: number;
      unitPriceNGN: number;
      priceNGN: number;
      addedAt: number;
    };

export type ToolsUsageItem =
  | {
      id: string;
      kind: 'website';
      tier: ToolsWebsiteTier;
      websiteName: string;
      websiteBio: string;
      websiteDescription: string;
      domainExt: string;
      domainFull: string;
      fullUrl: string;
      deliveryOption: ToolsWebsiteDeliveryOption;
      deliveryLabel: string;
      photoVaultKey?: string;
      logoVaultKey?: string;
      photoFallbackUrl?: string;
      logoFallbackUrl?: string;
      purchasedAt: number;
      deliveryAt: number;
      status: 'processing' | 'delivered';
      deliveryEmailSent: boolean;
      priceNGN: number;
    }
  | {
      id: string;
      kind: 'audio';
      platform: ToolsAudioPlatform;
      durationSec: number;
      totalCount: number;
      remainingCount: number;
      purchasedAt: number;
      priceNGN: number;
    }
  | {
      id: string;
      kind: 'video_call';
      customLabel: string;
      platform: 'WhatsApp';
      durationSec: number;
      totalCount: number;
      remainingCount: number;
      purchasedAt: number;
      priceNGN: number;
    }
  | {
      id: string;
      kind: 'video_edit';
      customLabel: string;
      durationSec: number;
      pictureVaultKey: string;
      totalCount: number;
      remainingCount: number;
      purchasedAt: number;
      priceNGN: number;
    };

export interface ToolsCheckoutSession {
  id: string;
  accountNumber: string;
  accountName: string;
  bankName: string;
  totalNGN: number;
  items: ToolsCartItem[];
  source: 'direct' | 'cart';
  createdAt: number;
}

export type ToolsPendingDispatch =
  | {
      dispatchId: string;
      usageId: string;
      kind: 'audio';
      platform: ToolsAudioPlatform;
      durationSec: number;
      customVoice: string;
      whatToSay: string;
      maxContacts?: number;
      createdAt: number;
    }
  | {
      dispatchId: string;
      usageId: string;
      kind: 'video_call';
      platform: 'WhatsApp' | 'Messenger' | 'Inbox';
      durationSec: number;
      meName: string;
      receiverName: string;
      topic: string;
      description: string;
      maxContacts?: number;
      createdAt: number;
    }
  | {
      dispatchId: string;
      usageId: string;
      kind: 'video_edit';
      platform: ToolsVideoEditPlatform;
      durationSec: number;
      pictureVaultKey: string;
      description: string;
      maxContacts?: number;
      createdAt: number;
    };

export type ToolsChatAttachment =
  | {
      kind: 'audio';
      platform: ToolsAudioPlatform;
      durationSec: number;
      customVoice: string;
      whatToSay: string;
    }
  | {
      kind: 'video_call';
      platform: 'WhatsApp' | 'Messenger' | 'Inbox';
      durationSec: number;
      meName: string;
      receiverName: string;
      topic: string;
      description: string;
    }
  | {
      kind: 'video_edit';
      durationSec: number;
      pictureVaultKey: string;
      description: string;
    };

function notifyToolsUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(TOOLS_STATE_EVENT));
  }
}

export function formatNairaTools(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function formatDurationClock(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatVideoCallDuration(totalSec: number): string {
  const safe = Math.max(1, Math.round(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h} hr`);
  if (m > 0) parts.push(`${m} min`);
  if (s > 0 || parts.length === 0) parts.push(`${s} sec`);
  return parts.join(' ');
}

export function normalizeDomainExtension(rawExt: string): string {
  const cleaned = rawExt
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^a-z0-9.]/g, '');
  if (!cleaned) return '.com';
  const stripped = cleaned.replace(/^\.+/, '');
  return stripped ? `.${stripped}` : '.com';
}

export function normalizeWebsiteSlug(rawName: string): string {
  return rawName
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\s+/g, '')
    .replace(/[^a-z0-9-]/g, '');
}

export function buildWebsiteUrlParts(websiteName: string, domainExt: string): {
  slug: string;
  ext: string;
  domainFull: string;
  fullUrl: string;
} {
  const slug = normalizeWebsiteSlug(websiteName) || 'website';
  const ext = normalizeDomainExtension(domainExt);
  const domainFull = `${slug}${ext}`;
  const fullUrl = `https://www.${domainFull}`;
  return { slug, ext, domainFull, fullUrl };
}

export function getWebsiteScriptText(tier: ToolsWebsiteTier): string {
  if (tier === 'expert') {
    return 'it worked perfectly for the client, and goes smoothly and he/she used it perfectly.';
  }
  return 'works perfectly for the client, client might suspect, 50/50 chance';
}

// =========================================================================
// CART, USAGE, CHECKOUT & PENDING DISPATCH STORAGE
// =========================================================================

export function readToolsCart(): ToolsCartItem[] {
  try {
    const raw = localStorage.getItem(TOOLS_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ToolsCartItem[]) : [];
  } catch {
    return [];
  }
}

export function writeToolsCart(items: ToolsCartItem[]): void {
  try {
    localStorage.setItem(TOOLS_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  notifyToolsUpdate();
}

export function addItemToToolsCart(item: ToolsCartItem): ToolsCartItem[] {
  const next = [item, ...readToolsCart()];
  writeToolsCart(next);
  return next;
}

export function removeItemFromToolsCart(itemId: string): ToolsCartItem[] {
  const current = readToolsCart();
  const target = current.find((i) => i.id === itemId);
  const next = current.filter((i) => i.id !== itemId);
  if (target) {
    const usage = readToolsUsage();
    const isReferenced = (key: string) =>
      next.some(
        (i) =>
          (i.kind === 'website' && (i.photoVaultKey === key || i.logoVaultKey === key)) ||
          (i.kind === 'video_edit' && i.pictureVaultKey === key)
      ) ||
      usage.some(
        (u) =>
          (u.kind === 'website' && (u.photoVaultKey === key || u.logoVaultKey === key)) ||
          (u.kind === 'video_edit' && u.pictureVaultKey === key)
      );
    if (target.kind === 'website') {
      if (target.photoVaultKey && !isReferenced(target.photoVaultKey)) {
        void deleteVaultMedia(target.photoVaultKey);
      }
      if (target.logoVaultKey && !isReferenced(target.logoVaultKey)) {
        void deleteVaultMedia(target.logoVaultKey);
      }
    } else if (target.kind === 'video_edit' && target.pictureVaultKey && !isReferenced(target.pictureVaultKey)) {
      void deleteVaultMedia(target.pictureVaultKey);
    }
  }
  writeToolsCart(next);
  return next;
}

export function readToolsUsage(): ToolsUsageItem[] {
  try {
    const raw = localStorage.getItem(TOOLS_USAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ToolsUsageItem[]) : [];
  } catch {
    return [];
  }
}

export function writeToolsUsage(items: ToolsUsageItem[]): void {
  try {
    localStorage.setItem(TOOLS_USAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
  notifyToolsUpdate();
}

export function readToolsCheckoutSession(): ToolsCheckoutSession | null {
  try {
    const raw = localStorage.getItem(TOOLS_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.accountNumber) return null;
    return parsed as ToolsCheckoutSession;
  } catch {
    return null;
  }
}

export function createToolsCheckoutSession(
  items: ToolsCartItem[],
  source: 'direct' | 'cart'
): ToolsCheckoutSession {
  const totalNGN = items.reduce((sum, item) => sum + Number(item.priceNGN || 0), 0);
  const acct =
    String(Math.floor(5 + Math.random() * 4)) +
    Math.floor(100000000 + Math.random() * 899999999).toString();
  const session: ToolsCheckoutSession = {
    id: `tpay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    accountNumber: acct,
    accountName: TOOLS_ACCOUNT_NAME,
    bankName: TOOLS_BANK_NAME,
    totalNGN,
    items,
    source,
    createdAt: getSimulatedTime(),
  };
  try {
    localStorage.setItem(TOOLS_CHECKOUT_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
  notifyToolsUpdate();
  return session;
}

export function clearToolsCheckoutSession(): void {
  try {
    localStorage.removeItem(TOOLS_CHECKOUT_KEY);
  } catch {
    // ignore
  }
  notifyToolsUpdate();
}

export function readPendingToolDispatch(): ToolsPendingDispatch | null {
  try {
    const raw = localStorage.getItem(TOOLS_PENDING_DISPATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.dispatchId) return null;
    return parsed as ToolsPendingDispatch;
  } catch {
    return null;
  }
}

export function setPendingToolDispatch(dispatch: ToolsPendingDispatch): void {
  try {
    localStorage.setItem(TOOLS_PENDING_DISPATCH_KEY, JSON.stringify(dispatch));
  } catch {
    // ignore
  }
  notifyToolsUpdate();
}

export function clearPendingToolDispatch(): void {
  try {
    localStorage.removeItem(TOOLS_PENDING_DISPATCH_KEY);
  } catch {
    // ignore
  }
  notifyToolsUpdate();
}

// =========================================================================
// GMAIL DISPATCH HELPERS (WITH COPYABLE FIELDS)
// =========================================================================

function dispatchVirtualMail(payload: {
  sender: string;
  subject: string;
  preview: string;
  body: string;
}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: payload,
    })
  );
}

function sendWebsiteOrderEmail(item: Extract<ToolsUsageItem, { kind: 'website' }>): void {
  const deliveryStr = new Date(item.deliveryAt).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  dispatchVirtualMail({
    sender: 'tools.com Orders',
    subject: `Website Order Confirmed: ${item.domainFull} (${item.tier === 'expert' ? 'Expert' : 'Common'})`,
    preview: `Order paid for ${item.fullUrl} · Scheduled delivery ${deliveryStr}`,
    body: [
      `Thank you for your purchase on tools.com.`,
      ``,
      `Website Tier: ${item.tier === 'expert' ? 'Expert Website' : 'Common Website'}`,
      `Website Name: ${item.websiteName}`,
      `Domain: ${item.domainFull}`,
      `Website Link: ${item.fullUrl}`,
      `Website Bio: ${item.websiteBio}`,
      `Website Description: ${item.websiteDescription}`,
      `Amount Paid: ${formatNairaTools(item.priceNGN)}`,
      `Delivery Window: ${item.deliveryLabel}`,
      `Scheduled Delivery Date: ${deliveryStr}`,
      ``,
      `Once the delivery date is reached, your website will go live in Usage and you will receive the final delivery email.`,
    ].join('\n'),
  });
}

function sendWebsiteDeliveredEmail(item: Extract<ToolsUsageItem, { kind: 'website' }>): void {
  const script = getWebsiteScriptText(item.tier);
  dispatchVirtualMail({
    sender: 'tools.com Delivery',
    subject: `Website Delivered & Ready: ${item.domainFull}`,
    preview: `Your ${item.tier} website ${item.fullUrl} is live and ready in Usage.`,
    body: [
      `Your ${item.tier === 'expert' ? 'Expert' : 'Common'} website build from tools.com is now delivered and active in Usage.`,
      ``,
      `Website Name: ${item.websiteName}`,
      `Domain: ${item.domainFull}`,
      `Website Link: ${item.fullUrl}`,
      `Website Bio: ${item.websiteBio}`,
      `Website Description: ${item.websiteDescription}`,
      `Script: ${script}`,
      ``,
      `Paste the link in WhatsApp, Facebook Messenger, or Meta Business Suite Inbox to render the rich link preview.`,
    ].join('\n'),
  });
}

export function sendAudioScriptEmail(params: {
  customVoice: string;
  whatToSay: string;
  platform: ToolsAudioPlatform;
  durationSec: number;
}): void {
  const cleanVoice = params.customVoice.trim() || 'Voice';
  const cleanText = params.whatToSay.trim();
  const scriptLine = `${cleanVoice} said "${cleanText}"`;
  dispatchVirtualMail({
    sender: 'tools.com Audio Studio',
    subject: `${params.platform} Audio Script Dispatched (${cleanVoice})`,
    preview: scriptLine,
    body: [
      `Your ${params.platform} audio tool (${formatDurationClock(params.durationSec)}) has been sent.`,
      ``,
      `Script: ${scriptLine}`,
      ``,
      `Use the Copy button above to copy the exact audio script.`,
    ].join('\n'),
  });
}

export function sendVideoCallScriptEmail(params: {
  meName: string;
  receiverName: string;
  topic: string;
  description: string;
  durationSec: number;
}): void {
  const me = params.meName.trim() || 'Caller';
  const receiver = params.receiverName.trim() || 'Receiver';
  const topic = params.topic.trim() || 'the discussion';
  const desc = params.description.trim();
  const scriptLine = `${me} called ${receiver} on a live video call. They discussed about ${topic} and ${me} tells ${receiver} "${desc}"`;

  dispatchVirtualMail({
    sender: 'tools.com Video Call Studio',
    subject: `WhatsApp Video Call Script (${me} & ${receiver})`,
    preview: scriptLine,
    body: [
      `Your WhatsApp video call (${formatVideoCallDuration(params.durationSec)}) has been logged and sent.`,
      ``,
      `Script: ${scriptLine}`,
      ``,
      `Tap Copy next to Script to copy this script.`,
    ].join('\n'),
  });
}

export function sendVideoEditScriptEmail(params: {
  description: string;
  platform: ToolsVideoEditPlatform;
  durationSec: number;
}): void {
  const desc = params.description.trim();
  dispatchVirtualMail({
    sender: 'tools.com Video Edit Studio',
    subject: `Video Edit Dispatched to ${params.platform}`,
    preview: desc || 'Video Edit script ready',
    body: [
      `Your Video Edit (${formatDurationClock(params.durationSec)}) has been sent via ${params.platform}.`,
      ``,
      `Script: ${desc}`,
      ``,
      `Tap Copy next to Script to copy the video description.`,
    ].join('\n'),
  });
}

// =========================================================================
// MONIPAY VERIFICATION & COMPLETION
// =========================================================================

function readConsumedTxIds(): Set<string> {
  try {
    const raw = localStorage.getItem(TOOLS_CONSUMED_TX_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}

function markTxIdConsumed(txId: string): void {
  const set = readConsumedTxIds();
  set.add(txId);
  try {
    localStorage.setItem(TOOLS_CONSUMED_TX_KEY, JSON.stringify(Array.from(set).slice(-200)));
  } catch {
    // ignore
  }
}

function findMatchingMoniPayTxId(accountNumber: string, expectedNGN: number): string | null {
  const consumed = readConsumedTxIds();
  const targetAcct = accountNumber.trim();
  try {
    const raw = localStorage.getItem('monipay_transactions');
    const txs = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(txs)) return null;
    for (const tx of txs) {
      if (!tx || typeof tx !== 'object') continue;
      const txId = String(tx.id || '');
      if (!txId || consumed.has(txId)) continue;
      const isOutbound = tx.type === 'outbound' || tx.txType === 'Send';
      if (!isOutbound) continue;
      if (tx.processingStatus && tx.processingStatus !== 'Successful') continue;
      const acctMatch = String(tx.accountNo || '').trim() === targetAcct;
      const amtMatch = Math.abs(Number(tx.amount) - Number(expectedNGN)) < 0.5;
      if (acctMatch && amtMatch) {
        return txId;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function convertCartItemToUsage(cartItem: ToolsCartItem, nowSim: number): ToolsUsageItem {
  const baseId = `tuse_${nowSim}_${Math.random().toString(36).slice(2, 7)}`;
  if (cartItem.kind === 'website') {
    const offset = WEBSITE_DELIVERY_META[cartItem.deliveryOption]?.offsetMs ?? 24 * 3_600_000;
    const deliveryAt = nowSim + offset;
    return {
      id: baseId,
      kind: 'website',
      tier: cartItem.tier,
      websiteName: cartItem.websiteName,
      websiteBio: cartItem.websiteBio,
      websiteDescription: cartItem.websiteDescription,
      domainExt: cartItem.domainExt,
      domainFull: cartItem.domainFull,
      fullUrl: cartItem.fullUrl,
      deliveryOption: cartItem.deliveryOption,
      deliveryLabel: cartItem.deliveryLabel,
      photoVaultKey: cartItem.photoVaultKey,
      logoVaultKey: cartItem.logoVaultKey,
      photoFallbackUrl: cartItem.photoFallbackUrl,
      logoFallbackUrl: cartItem.logoFallbackUrl,
      purchasedAt: nowSim,
      deliveryAt,
      status: deliveryAt <= nowSim ? 'delivered' : 'processing',
      deliveryEmailSent: false,
      priceNGN: cartItem.priceNGN,
    };
  }
  if (cartItem.kind === 'audio') {
    return {
      id: baseId,
      kind: 'audio',
      platform: cartItem.platform,
      durationSec: cartItem.durationSec,
      totalCount: cartItem.quantity,
      remainingCount: cartItem.quantity,
      purchasedAt: nowSim,
      priceNGN: cartItem.priceNGN,
    };
  }
  if (cartItem.kind === 'video_call') {
    return {
      id: baseId,
      kind: 'video_call',
      customLabel: cartItem.customLabel,
      platform: 'WhatsApp',
      durationSec: cartItem.durationSec,
      totalCount: cartItem.quantity,
      remainingCount: cartItem.quantity,
      purchasedAt: nowSim,
      priceNGN: cartItem.priceNGN,
    };
  }
  return {
    id: baseId,
    kind: 'video_edit',
    customLabel: cartItem.customLabel,
    durationSec: cartItem.durationSec,
    pictureVaultKey: cartItem.pictureVaultKey,
    totalCount: cartItem.quantity,
    remainingCount: cartItem.quantity,
    purchasedAt: nowSim,
    priceNGN: cartItem.priceNGN,
  };
}

export function checkAndCompletePendingToolsCheckout(): ToolsUsageItem[] | null {
  const session = readToolsCheckoutSession();
  if (!session) return null;

  const txId = findMatchingMoniPayTxId(session.accountNumber, session.totalNGN);
  if (!txId) return null;

  markTxIdConsumed(txId);
  const nowSim = getSimulatedTime();
  const createdUsages = session.items.map((item) => convertCartItemToUsage(item, nowSim));

  const existing = readToolsUsage();
  writeToolsUsage([...createdUsages, ...existing]);

  // If paid from Cart, remove purchased items from Cart
  if (session.source === 'cart') {
    const purchasedIds = new Set(session.items.map((i) => i.id));
    const remainingCart = readToolsCart().filter((c) => !purchasedIds.has(c.id));
    writeToolsCart(remainingCart);
  }

  // Clear active checkout modal
  clearToolsCheckoutSession();

  // Send immediate website confirmation emails
  createdUsages.forEach((u) => {
    if (u.kind === 'website') {
      sendWebsiteOrderEmail(u);
    }
  });

  const summaryTitle =
    createdUsages.length === 1
      ? createdUsages[0].kind === 'website'
        ? `Website Ordered: ${createdUsages[0].domainFull}`
        : `tools.com Tool Ready`
      : `tools.com · ${createdUsages.length} Tools Ready`;
  const summaryBody =
    createdUsages.length === 1 && createdUsages[0].kind === 'website'
      ? `Order details & link sent to Mail. Delivery: ${createdUsages[0].deliveryLabel}.`
      : `Your payment of ${formatNairaTools(session.totalNGN)} was verified. Open Usage in tools.com!`;

  pushSystemNotification({
    appName: 'Safari',
    title: summaryTitle,
    messagePreview: summaryBody,
    createdAt: nowSim,
  });

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('app_trigger_custom_notification', {
        detail: { title: summaryTitle, body: summaryBody, alreadyPersisted: true },
      })
    );
  }

  return createdUsages;
}

// =========================================================================
// SCHEDULED WEBSITE DELIVERY CHECKER (TRIGGERED BY SCHEDULER & TIME SKIP)
// =========================================================================

export function checkToolsScheduledDeliveries(nowSim = getSimulatedTime()): Extract<ToolsUsageItem, { kind: 'website' }>[] {
  const usage = readToolsUsage();
  let changed = false;
  const newlyDelivered: Extract<ToolsUsageItem, { kind: 'website' }>[] = [];

  const updated = usage.map((item) => {
    if (item.kind !== 'website') return item;
    if (item.status === 'processing' && nowSim >= item.deliveryAt) {
      changed = true;
      const deliveredItem: Extract<ToolsUsageItem, { kind: 'website' }> = {
        ...item,
        status: 'delivered',
        deliveryEmailSent: true,
      };
      newlyDelivered.push(deliveredItem);
      return deliveredItem;
    }
    return item;
  });

  if (changed) {
    writeToolsUsage(updated);
    for (const w of newlyDelivered) {
      sendWebsiteDeliveredEmail(w);
      const body = `${w.fullUrl} is now live in tools.com Usage and sent to Gmail.`;
      pushSystemNotification({
        appName: 'Safari',
        title: `Website Delivered: ${w.domainFull}`,
        messagePreview: body,
        createdAt: nowSim,
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('app_trigger_custom_notification', {
            detail: {
              title: `Website Delivered: ${w.domainFull}`,
              body,
              alreadyPersisted: true,
            },
          })
        );
      }
    }
  }

  return newlyDelivered;
}

// =========================================================================
// USAGE CONSUMPTION & AUTO-DELETE WHEN REMAINING HITS 0
// =========================================================================

export function consumeToolUsageAfterDispatch(
  dispatch: ToolsPendingDispatch,
  usedCount = 1
): void {
  const current = readToolsUsage();
  const next: ToolsUsageItem[] = [];
  const decrement = Math.max(1, Math.round(usedCount));

  for (const item of current) {
    if (item.id !== dispatch.usageId) {
      next.push(item);
      continue;
    }
    if (item.kind === 'website') {
      next.push(item);
      continue;
    }
    const remaining = item.remainingCount - decrement;
    if (remaining > 0) {
      next.push({ ...item, remainingCount: remaining });
    } else if (item.kind === 'video_edit' && item.pictureVaultKey) {
      // Note: Do NOT delete pictureVaultKey immediately if messages still reference it!
      // Permanent Photo Vault keeps chat media sticky unless user deletes the message.
    }
  }

  writeToolsUsage(next);
  clearPendingToolDispatch();

  // Send the Gmail script email!
  if (dispatch.kind === 'audio') {
    sendAudioScriptEmail({
      customVoice: dispatch.customVoice,
      whatToSay: dispatch.whatToSay,
      platform: dispatch.platform,
      durationSec: dispatch.durationSec,
    });
  } else if (dispatch.kind === 'video_call') {
    sendVideoCallScriptEmail({
      meName: dispatch.meName,
      receiverName: dispatch.receiverName,
      topic: dispatch.topic,
      description: dispatch.description,
      durationSec: dispatch.durationSec,
    });
  } else if (dispatch.kind === 'video_edit') {
    sendVideoEditScriptEmail({
      description: dispatch.description,
      platform: dispatch.platform,
      durationSec: dispatch.durationSec,
    });
  }
}

// =========================================================================
// WEBSITE LINK PREVIEW MATCHER FOR WHATSAPP / MESSENGER / INBOX
// =========================================================================

export interface MatchedToolsWebsiteResult {
  website: Extract<ToolsUsageItem, { kind: 'website' }>;
  matchedUrlToken: string;
  normalizedDisplayUrl: string;
  remainingText: string;
}

export function matchToolsWebsiteInText(
  text?: string | null
): MatchedToolsWebsiteResult | null {
  if (!text || typeof text !== 'string') return null;
  const usage = readToolsUsage();
  const websites = usage.filter(
    (u): u is Extract<ToolsUsageItem, { kind: 'website' }> => u.kind === 'website'
  );
  if (websites.length === 0) return null;

  for (const site of websites) {
    const escapedDomain = site.domainFull.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const urlRegex = new RegExp(
      `(?:https?:\\/\\/)?(?:www\\.)?${escapedDomain}(?:\\/[^\\s]*)?`,
      'i'
    );
    const match = text.match(urlRegex);
    if (match && match[0]) {
      const matchedUrlToken = match[0];
      const remainingText = text
        .replace(matchedUrlToken, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      const normalizedDisplayUrl = matchedUrlToken.startsWith('http')
        ? matchedUrlToken.endsWith('/')
          ? matchedUrlToken
          : `${matchedUrlToken}/`
        : `${site.fullUrl}/`;
      return {
        website: site,
        matchedUrlToken,
        normalizedDisplayUrl,
        remainingText,
      };
    }
  }

  return null;
}
