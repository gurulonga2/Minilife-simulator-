import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { auth, db, ensureFirebaseAuth } from './firebase';

export const CARDCOSMIC_ACCOUNT_NAME = 'Card Cosmic LTD';
export const CARDCOSMIC_BANK_NAME = 'Paystack';
export const CARDCOSMIC_CHECKOUT_KEY = 'cardcosmic_pending_checkout_v1';
const CARDCOSMIC_CONSUMED_TX_KEY = 'cardcosmic_consumed_monipay_tx_v1';
const CARDCOSMIC_COLLECTION = 'cardcosmic_ecodes';

export interface GiftCardRateEntry {
  brand: string;
  buyRate: number;
  sellRate: number;
  prefix: string;
}

export const GIFT_CARD_RATES: GiftCardRateEntry[] = [
  { brand: 'Amazon US', buyRate: 1350, sellRate: 1200, prefix: 'AMZ' },
  { brand: 'Apple US', buyRate: 1400, sellRate: 1250, prefix: 'APL' },
  { brand: 'Steam US', buyRate: 1380, sellRate: 1230, prefix: 'STM' },
  { brand: 'Google Play US', buyRate: 1300, sellRate: 1150, prefix: 'GPL' },
  { brand: 'Razer Gold US', buyRate: 1350, sellRate: 1200, prefix: 'RZR' },
  { brand: 'eBay US', buyRate: 1250, sellRate: 1100, prefix: 'EBY' },
  { brand: 'Sephora US', buyRate: 1200, sellRate: 1050, prefix: 'SPH' },
  { brand: 'Walmart US', buyRate: 1200, sellRate: 1050, prefix: 'WMT' },
  { brand: 'Visa US', buyRate: 1300, sellRate: 1150, prefix: 'VSA' },
  { brand: 'Mastercard US', buyRate: 1300, sellRate: 1150, prefix: 'MCD' },
  { brand: 'American Express US', buyRate: 1250, sellRate: 1100, prefix: 'AMX' },
  { brand: 'Xbox US', buyRate: 1300, sellRate: 1150, prefix: 'XBX' },
  { brand: 'PlayStation US', buyRate: 1350, sellRate: 1200, prefix: 'PSN' },
  { brand: 'Nike US', buyRate: 1200, sellRate: 1050, prefix: 'NKE' },
  { brand: 'Best Buy US', buyRate: 1250, sellRate: 1100, prefix: 'BBY' },
  { brand: 'GameStop US', buyRate: 1250, sellRate: 1100, prefix: 'GST' },
  { brand: 'Roblox US', buyRate: 1200, sellRate: 1050, prefix: 'RBX' },
  { brand: "Macy's US", buyRate: 1150, sellRate: 1000, prefix: 'MCY' },
  { brand: 'Foot Locker US', buyRate: 1150, sellRate: 1000, prefix: 'FTL' },
  { brand: 'Nordstrom US', buyRate: 1200, sellRate: 1050, prefix: 'NRD' },
  { brand: 'Home Depot US', buyRate: 1200, sellRate: 1050, prefix: 'HDP' },
];

export interface CloudGiftCardECode {
  codeKey: string;
  code: string;
  pin: string;
  brand: string;
  amount: number;
  buyRate: number;
  totalPaidNgn: number;
  ownerUid: string;
  ownerEmail: string;
  deliveredAt: string;
  createdAt: number;
}

export interface CardCosmicCheckoutSession {
  id: string;
  brand: string;
  prefix: string;
  usdAmount: number;
  buyRate: number;
  totalNgn: number;
  accountNumber: string;
  accountName: string;
  bankName: string;
  status: 'awaiting_payment' | 'paid';
  createdAt: number;
  monipayTxId?: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function normalizeECodeKey(code: string): string {
  return String(code || '').replace(/[\s-]/g, '').toUpperCase();
}

export function normalizeBrandForMatch(brand: string): string {
  return String(brand || '')
    .toLowerCase()
    .replace(/\bus\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function getCardCosmicDeviceOwnerId(): string {
  let uid = '';
  try {
    uid = auth.currentUser?.uid || '';
  } catch {}
  if (uid) return uid;
  try {
    const savedProfile = localStorage.getItem('life_active_email') || '';
    if (savedProfile.trim()) return `email_${savedProfile.trim().toLowerCase()}`;
  } catch {}
  try {
    let deviceUid = localStorage.getItem('cardcosmic_owner_uid');
    if (!deviceUid) {
      deviceUid = 'cc_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
      localStorage.setItem('cardcosmic_owner_uid', deviceUid);
    }
    return deviceUid;
  } catch {
    return 'cc_local_device';
  }
}

export function getCurrentOwnerEmail(): string {
  try {
    const email =
      localStorage.getItem('life_active_email') ||
      localStorage.getItem('icloud_active_email') ||
      auth.currentUser?.email ||
      '';
    return email.trim().toLowerCase();
  } catch {
    return '';
  }
}

export async function resolveCardCosmicOwnerUid(): Promise<string> {
  try {
    const user = await ensureFirebaseAuth();
    if (user?.uid) {
      try {
        localStorage.setItem('cardcosmic_owner_uid', user.uid);
      } catch {}
      return user.uid;
    }
  } catch {}
  return getCardCosmicDeviceOwnerId();
}

function generateRandomDigits(len: number): string {
  let out = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < len; i++) {
      out += String(bytes[i] % 10);
    }
    return out;
  }
  for (let i = 0; i < len; i++) {
    out += String(Math.floor(Math.random() * 10));
  }
  return out;
}

function generateRandomSegment(len: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(len);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < len; i++) {
      out += chars.charAt(bytes[i] % chars.length);
    }
    return out;
  }
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function generatePaystackAccountNumber(): string {
  // Unique 10-digit account number starting with 99 / 98 / 97 / 96 / 95 / 94
  const prefixes = ['99', '98', '97', '96', '95', '94', '89', '88'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  return prefix + generateRandomDigits(8);
}

export function generateUniqueGiftCardCode(prefix: string): string {
  return `${prefix}-${generateRandomSegment(4)}-${generateRandomSegment(4)}-${generateRandomSegment(4)}`;
}

export function generateGiftCardPin(): string {
  return String(1000 + (parseInt(generateRandomDigits(4), 10) % 9000));
}

export function getActiveMoniPayAccountNumber(): string {
  try {
    return String(localStorage.getItem('monipay_account_number') || '2049583192').replace(/\D/g, '').trim();
  } catch {
    return '2049583192';
  }
}

// =============== CHECKOUT SESSION HELPERS ===============
export function readCardCosmicCheckoutSession(): CardCosmicCheckoutSession | null {
  try {
    const raw = localStorage.getItem(CARDCOSMIC_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.accountNumber) return null;
    return parsed as CardCosmicCheckoutSession;
  } catch {
    return null;
  }
}

export function writeCardCosmicCheckoutSession(session: CardCosmicCheckoutSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(CARDCOSMIC_CHECKOUT_KEY);
    } else {
      localStorage.setItem(CARDCOSMIC_CHECKOUT_KEY, JSON.stringify(session));
    }
    window.dispatchEvent(new Event('cardcosmic_checkout_updated'));
  } catch {}
}

export function isCardCosmicActiveAccountNumber(acct: string): CardCosmicCheckoutSession | null {
  const cleaned = String(acct || '').replace(/\D/g, '').trim();
  if (cleaned.length !== 10) return null;
  const session = readCardCosmicCheckoutSession();
  if (!session || session.status !== 'awaiting_payment') return null;
  const target = String(session.accountNumber || '').replace(/\D/g, '').trim();
  return target && target === cleaned ? session : null;
}

function readConsumedTxIds(): Set<string> {
  try {
    const raw = localStorage.getItem(CARDCOSMIC_CONSUMED_TX_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

export function markCardCosmicTxConsumed(txId: string): void {
  if (!txId) return;
  try {
    const set = readConsumedTxIds();
    set.add(String(txId));
    localStorage.setItem(CARDCOSMIC_CONSUMED_TX_KEY, JSON.stringify(Array.from(set).slice(-120)));
  } catch {}
}

export function markCardCosmicCheckoutPaid(accountNumber: string, amount: number, txId: string): boolean {
  const session = readCardCosmicCheckoutSession();
  if (!session || session.status !== 'awaiting_payment') return false;
  const cleanedAcct = String(accountNumber || '').replace(/\D/g, '').trim();
  const targetAcct = String(session.accountNumber || '').replace(/\D/g, '').trim();
  if (!targetAcct || cleanedAcct !== targetAcct) return false;
  const targetAmt = Math.round(session.totalNgn);
  const sentAmt = Math.round(Math.abs(amount));
  if (sentAmt < targetAmt - 1 || sentAmt > targetAmt + 50) return false;
  writeCardCosmicCheckoutSession({
    ...session,
    status: 'paid',
    monipayTxId: txId,
  });
  return true;
}

export function findMatchingCardCosmicMoniPayTx(session: CardCosmicCheckoutSession): string | null {
  try {
    if (session.status === 'paid' && session.monipayTxId) {
      const consumed = readConsumedTxIds();
      if (!consumed.has(session.monipayTxId)) {
        return session.monipayTxId;
      }
    }
    const raw = localStorage.getItem('monipay_transactions');
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return null;
    const consumed = readConsumedTxIds();
    const targetAcct = String(session.accountNumber || '').replace(/\D/g, '').trim();
    const targetAmt = Math.round(session.totalNgn);

    for (const tx of list) {
      if (!tx || !tx.id) continue;
      if (consumed.has(String(tx.id))) continue;
      if (tx.refId && consumed.has(String(tx.refId))) continue;
      const amt = Number(tx.amount);
      if (!Number.isFinite(amt) || amt === 0) continue;
      const isOutbound =
        tx.type === 'outbound' ||
        tx.txType === 'Send' ||
        tx.txType === 'Withdrawal' ||
        amt < 0;
      if (!isOutbound) continue;
      const absAmt = Math.round(Math.abs(amt));
      if (absAmt < targetAmt - 1 || absAmt > targetAmt + 50) continue;

      const txAcctDigits = String(
        tx.accountNo || tx.accountNumber || tx.recipientAccount || ''
      ).replace(/\D/g, '');
      const hay = `${tx.accountNo || ''} ${tx.accountNumber || ''} ${tx.recipientAccount || ''} ${tx.receiverName || ''} ${tx.recipientName || ''} ${tx.title || ''} ${tx.subtitle || ''} ${tx.bankName || ''}`.toLowerCase();
      const acctMatch = Boolean(targetAcct && (txAcctDigits === targetAcct || hay.includes(targetAcct)));
      if (acctMatch) {
        return String(tx.id);
      }
    }
    return null;
  } catch {
    return null;
  }
}

// =============== CLOUD FIRESTORE E-CODES ===============
export async function createCloudGiftCardECode(params: {
  brand: string;
  prefix: string;
  amount: number;
  buyRate: number;
  totalPaidNgn: number;
  deliveredAt: string;
  ownerUid: string;
  ownerEmail: string;
}): Promise<CloudGiftCardECode> {
  // Collision-safe atomic transaction loop so simultaneous users never generate the same code
  const maxAttempts = 6;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const code = generateUniqueGiftCardCode(params.prefix);
    const codeKey = normalizeECodeKey(code);
    const pin = generateGiftCardPin();
    const docRef = doc(db, CARDCOSMIC_COLLECTION, codeKey);
    const payload: CloudGiftCardECode = {
      codeKey,
      code,
      pin,
      brand: params.brand,
      amount: params.amount,
      buyRate: params.buyRate,
      totalPaidNgn: params.totalPaidNgn,
      ownerUid: params.ownerUid,
      ownerEmail: params.ownerEmail || '',
      deliveredAt: params.deliveredAt,
      createdAt: Date.now(),
    };

    try {
      const created = await runTransaction(db, async (tx) => {
        const snap = await tx.get(docRef);
        if (snap.exists()) {
          return false;
        }
        tx.set(docRef, payload);
        return true;
      });
      if (created) {
        return payload;
      }
    } catch (error) {
      if (attempt === maxAttempts - 1) {
        handleFirestoreError(error, OperationType.CREATE, `${CARDCOSMIC_COLLECTION}/${codeKey}`);
      }
    }
  }
  throw new Error('Could not generate a unique e-code. Please try again.');
}

export function subscribeToUserCloudECodes(
  ownerUid: string,
  onChange: (items: CloudGiftCardECode[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!ownerUid) {
    onChange([]);
    return () => {};
  }
  const path = CARDCOSMIC_COLLECTION;
  const q = query(
    collection(db, path),
    where('ownerUid', '==', ownerUid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudGiftCardECode[] = snap.docs.map((d) => {
        const data = d.data() as CloudGiftCardECode;
        return {
          codeKey: data.codeKey || d.id,
          code: data.code,
          pin: data.pin || '',
          brand: data.brand,
          amount: Number(data.amount) || 0,
          buyRate: Number(data.buyRate) || 0,
          totalPaidNgn: Number(data.totalPaidNgn) || 0,
          ownerUid: data.ownerUid,
          ownerEmail: data.ownerEmail || '',
          deliveredAt: data.deliveredAt || '',
          createdAt: Number(data.createdAt) || 0,
        };
      });
      list.sort((a, b) => b.createdAt - a.createdAt);
      onChange(list);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {}
    }
  );
}

export async function fetchUserCloudECodes(ownerUid: string): Promise<CloudGiftCardECode[]> {
  if (!ownerUid) return [];
  const path = CARDCOSMIC_COLLECTION;
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', ownerUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CloudGiftCardECode)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface RedeemResult {
  ok: boolean;
  reason?: string;
  redeemedCard?: CloudGiftCardECode;
}

/**
 * Atomically verifies and DELETES the gift card e-code document from Firestore
 * so no user (buyer or recipient) can redeem it more than once.
 */
export async function redeemAndDeleteCloudECode(params: {
  code: string;
  brand: string;
  usdAmount: number;
  pin?: string;
}): Promise<RedeemResult> {
  const codeKey = normalizeECodeKey(params.code);
  if (!codeKey) {
    return { ok: false, reason: 'Invalid E-Code: Please enter a valid gift card code.' };
  }
  const path = `${CARDCOSMIC_COLLECTION}/${codeKey}`;
  const docRef = doc(db, CARDCOSMIC_COLLECTION, codeKey);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        return {
          ok: false,
          reason: 'Invalid or Already Redeemed: This e-code does not exist or has already been redeemed and deleted.',
        };
      }
      const data = snap.data() as CloudGiftCardECode;
      const recordBrandNorm = normalizeBrandForMatch(data.brand);
      const sellBrandNorm = normalizeBrandForMatch(params.brand);
      const brandMatches =
        recordBrandNorm === sellBrandNorm ||
        recordBrandNorm.includes(sellBrandNorm) ||
        sellBrandNorm.includes(recordBrandNorm);

      if (!brandMatches) {
        return {
          ok: false,
          reason: `Brand Mismatch: This e-code belongs to ${data.brand}, not ${params.brand}.`,
        };
      }

      const recordAmt = Number(data.amount) || 0;
      if (Math.abs(recordAmt - params.usdAmount) >= 0.01) {
        return {
          ok: false,
          reason: `Amount Mismatch: This e-code face value is $${recordAmt} USD, not $${params.usdAmount} USD.`,
        };
      }

      const enteredPin = String(params.pin || '').trim();
      if (enteredPin && data.pin && enteredPin !== String(data.pin).trim()) {
        return {
          ok: false,
          reason: 'Invalid PIN: The security PIN does not match this e-code.',
        };
      }

      // Immediately delete from cloud so nobody else can redeem it again
      tx.delete(docRef);
      return { ok: true, redeemedCard: data };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
