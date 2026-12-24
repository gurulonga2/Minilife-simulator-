import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';
import type { KashThemeId } from './kashThemes';

export const KASH_USERS_COLLECTION = 'kash_users';
export const KASH_TX_COLLECTION = 'kash_transactions';

export const KASH_SESSION_USERNAME_KEY = 'kash_active_username_v1';
export const KASH_ACTIVE_PROFILE_KEY = 'kash_active_profile_v1';
export const KASH_SEND_DRAFT_KEY = 'kash_send_draft_v1';
export const KASH_THEME_KEY = 'kash_theme_v1';
export const KASH_PROFILE_EVENT = 'kash_profile_updated';
const KASH_DELIVERED_MAILS_KEY = 'kash_delivered_mail_ids_v1';

export type KashCurrency = 'ngn' | 'usd' | 'eur' | 'gbp' | 'btc';

export interface KashBalances {
  ngn: number;
  usd: number;
  eur: number;
  gbp: number;
  btc: number;
}

export interface KashBeneficiary {
  username: string;
  fullName: string;
  avatarDataUrl: string | null;
  lastSentAt: number;
}

export interface KashSavingsPot {
  id: string;
  currency: KashCurrency;
  amount: number;
  createdAtMs: number;
  releaseAtMs: number;
  label: string;
  status: 'active' | 'released' | 'withdrawn_early';
}

export interface KashUserProfile {
  username: string; // normalized lowercase doc ID
  displayUsername: string;
  firstName: string;
  surname: string;
  fullName: string;
  dob: string; // dd/mm/yyyy
  email: string; // lowercase normalized
  passwordHash: string;
  passwordSalt: string;
  accountNumber: string; // 10 digits for NGN
  btcAddress: string; // 62 chars starting with bc1p
  avatarDataUrl: string | null;
  theme: KashThemeId;
  balances: KashBalances;
  beneficiaries: KashBeneficiary[];
  savings: KashSavingsPot[];
  createdAt: number;
  updatedAt: number;
}

export interface KashTransaction {
  id: string;
  ownerUsername: string;
  direction: 'in' | 'out';
  kind: 'p2p_send' | 'p2p_receive' | 'deposit' | 'withdraw' | 'savings_lock' | 'savings_add' | 'savings_release' | 'savings_early';
  currency: KashCurrency;
  amount: number;
  fee?: number;
  usdEquivalent?: number;
  btcPriceAtTx?: number;
  counterpartyName: string;
  counterpartyUsername?: string;
  channel: string; // e.g. 'KASH', 'MoniPay', 'Polynational', 'BTCgo', 'Savings'
  note: string;
  refId: string;
  createdAt: number;
  recipientMailDelivered?: boolean;
  recipientMail?: {
    sender: string;
    senderEmail: string;
    toName: string;
    toEmail: string;
    subject: string;
    preview: string;
    body: string;
  };
}

export interface KashSendDraft {
  step: 1 | 2 | 3;
  recipientUsername: string;
  recipientProfile: {
    username: string;
    fullName: string;
    avatarDataUrl: string | null;
    email: string;
  } | null;
  currencyCategory: 'ngn' | 'intl' | 'btc';
  selectedCurrency: KashCurrency;
  amountInput: string;
  cryptoUnit: 'BTC' | 'USD';
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  GET = 'get',
  LIST = 'list',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path,
  };
  console.warn('KASH Firestore Error:', JSON.stringify(errInfo));
}

export function normalizeKashUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9._-]/g, '');
}

export function normalizeKashEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function getLiveBtcPrice(): number {
  try {
    const raw = localStorage.getItem('btcgo_market_price');
    const parsed = raw ? parseFloat(raw) : NaN;
    if (Number.isFinite(parsed) && parsed >= 1000) return parsed;
  } catch {
    // fallback
  }
  return 64476.34;
}

export function formatKashMoney(amount: number, currency: KashCurrency): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === 'btc') {
    return `${Math.max(0, safe).toFixed(8)} BTC`;
  }
  const symbolMap: Record<Exclude<KashCurrency, 'btc'>, string> = {
    ngn: '₦',
    usd: '$',
    eur: '€',
    gbp: '£',
  };
  return `${symbolMap[currency]}${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function roundForCurrency(amount: number, currency: KashCurrency): number {
  if (currency === 'btc') return Math.max(0, Number(amount.toFixed(8)));
  return Math.max(0, Number(amount.toFixed(2)));
}

export function generateKashRef(prefix = 'KSH'): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  const tag = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${num}-${tag}`;
}

/**
 * Generates a unique 10-digit Naira account number for KASH (prefix 80).
 */
export function generateKash10DigitAccount(): string {
  const tail = Math.floor(10000000 + Math.random() * 89999999).toString();
  return `80${tail}`; // Strictly 10 digits
}

/**
 * Generates a 62-character Taproot Bitcoin address starting strictly with `bc1p`.
 */
export function generateKashBtcAddress(): string {
  const charset = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
  let suffix = '';
  for (let i = 0; i < 58; i++) {
    suffix += charset[Math.floor(Math.random() * charset.length)];
  }
  return `bc1p${suffix}`; // Strictly 4 + 58 = 62 characters
}

export function isValidDobDDMMYYYY(dob: string): boolean {
  const m = dob.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return false;
  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const year = parseInt(m[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (year < 1920 || year > new Date().getFullYear() - 10) return false;
  const test = new Date(year, month - 1, day);
  return test.getFullYear() === year && test.getMonth() === month - 1 && test.getDate() === day;
}

function generateSalt(): string {
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashKashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`kash::${salt}::${password}`);
  if (crypto?.subtle?.digest) {
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  const s = `kash::${salt}::${password}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

// =========================================================================
// LOCAL PERSISTENT SESSION (NEVER WIPED ON DEVICE RESET / SWITCH!)
// =========================================================================

export function getStoredKashUsername(): string | null {
  try {
    const u = localStorage.getItem(KASH_SESSION_USERNAME_KEY);
    return u ? normalizeKashUsername(u) : null;
  } catch {
    return null;
  }
}

export function readStoredKashProfile(): KashUserProfile | null {
  try {
    const raw = localStorage.getItem(KASH_ACTIVE_PROFILE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as KashUserProfile;
    return p && p.username ? p : null;
  } catch {
    return null;
  }
}

export function saveStoredKashSession(profile: KashUserProfile): void {
  try {
    localStorage.setItem(KASH_SESSION_USERNAME_KEY, profile.username);
    localStorage.setItem(KASH_ACTIVE_PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem(KASH_THEME_KEY, profile.theme || 'white');
  } catch {
    // ignore quota errors
  }
  window.dispatchEvent(new Event(KASH_PROFILE_EVENT));
}

export function clearStoredKashSession(): void {
  try {
    localStorage.removeItem(KASH_SESSION_USERNAME_KEY);
    localStorage.removeItem(KASH_ACTIVE_PROFILE_KEY);
    localStorage.removeItem(KASH_SEND_DRAFT_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(KASH_PROFILE_EVENT));
}

// =========================================================================
// ACTIVE SEND MONEY DRAFT PERSISTENCE
// =========================================================================

export function readKashSendDraft(): KashSendDraft | null {
  try {
    const raw = localStorage.getItem(KASH_SEND_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as KashSendDraft;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveKashSendDraft(draft: KashSendDraft): void {
  try {
    localStorage.setItem(KASH_SEND_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function clearKashSendDraft(): void {
  try {
    localStorage.removeItem(KASH_SEND_DRAFT_KEY);
  } catch {
    // ignore
  }
}

// =========================================================================
// MAIL & NOTIFICATION HELPERS
// =========================================================================

function dispatchVirtualMail(detail: {
  sender: string;
  senderEmail?: string;
  toName?: string;
  toEmail?: string;
  subject: string;
  preview: string;
  body: string;
}) {
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        ...detail,
        time: new Date(getSimulatedTime()).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    })
  );
}

function dispatchOsNotification(title: string, body: string) {
  const ts = new Date(getSimulatedTime()).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  pushSystemNotification({ title, messagePreview: body, timestamp: ts });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: { title, body, alreadyPersisted: true },
    })
  );
}

function getReadableFirestoreError(err: unknown, fallback: string): string {
  const code = (err as any)?.code || '';
  const msg = err instanceof Error ? err.message : '';
  if (code === 'permission-denied' || msg.toLowerCase().includes('permission')) {
    return 'Cloud permission denied. Please try again in a moment.';
  }
  if (msg.toLowerCase().includes('offline') || code === 'unavailable') {
    return 'Unable to reach KASH Cloud. Check your connection and retry.';
  }
  return fallback;
}

// =========================================================================
// CLOUD LOOKUPS (USERNAME, EMAIL, ACCOUNT NUMBER, BTC ADDRESS)
// =========================================================================

export async function findKashUserByUsername(rawUsername: string): Promise<KashUserProfile | null> {
  const username = normalizeKashUsername(rawUsername);
  if (!username) return null;
  const path = `${KASH_USERS_COLLECTION}/${username}`;
  try {
    const snap = await getDoc(doc(db, KASH_USERS_COLLECTION, username));
    if (snap.exists()) {
      return snap.data() as KashUserProfile;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    return null;
  }
}

export async function findKashUserByEmail(rawEmail: string): Promise<KashUserProfile | null> {
  const email = normalizeKashEmail(rawEmail);
  if (!email || !email.includes('@')) return null;
  try {
    const q = query(
      collection(db, KASH_USERS_COLLECTION),
      where('email', '==', email),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as KashUserProfile;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, KASH_USERS_COLLECTION);
    return null;
  }
}

export async function findKashUserByAccountNumber(rawAcct: string): Promise<KashUserProfile | null> {
  const acct = rawAcct.trim().replace(/\s+/g, '');
  if (!/^\d{10}$/.test(acct)) return null;
  try {
    const q = query(
      collection(db, KASH_USERS_COLLECTION),
      where('accountNumber', '==', acct),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as KashUserProfile;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, KASH_USERS_COLLECTION);
    return null;
  }
}

export async function findKashUserByBtcAddress(rawAddr: string): Promise<KashUserProfile | null> {
  const addr = rawAddr.trim();
  if (!addr.startsWith('bc1p') || addr.length !== 62) return null;
  try {
    const q = query(
      collection(db, KASH_USERS_COLLECTION),
      where('btcAddress', '==', addr),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].data() as KashUserProfile;
    }
    return null;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, KASH_USERS_COLLECTION);
    return null;
  }
}

async function generateUniqueAccountNumber(): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = generateKash10DigitAccount();
    const existing = await findKashUserByAccountNumber(candidate);
    if (!existing) return candidate;
  }
  return `80${String(Date.now()).slice(-8)}`;
}

// =========================================================================
// AUTH: REGISTER, LOGIN, CHANGE PASSWORD, UPDATE PROFILE / THEME
// =========================================================================

export async function registerKashAccount(params: {
  firstName: string;
  surname: string;
  dob: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  persistSession?: boolean;
}): Promise<{ ok: boolean; error?: string; profile?: KashUserProfile }> {
  const firstName = params.firstName.trim();
  const surname = params.surname.trim();
  const dob = params.dob.trim();
  const username = normalizeKashUsername(params.username);
  const email = normalizeKashEmail(params.email);

  if (!firstName || !surname) {
    return { ok: false, error: 'Please enter both your first name and surname.' };
  }
  if (!isValidDobDDMMYYYY(dob)) {
    return { ok: false, error: 'Please enter a valid date of birth (dd/mm/yyyy).' };
  }
  if (!username || username.length < 3) {
    return { ok: false, error: 'Username must be at least 3 characters (letters, numbers, _, -).' };
  }
  if (!email || !email.includes('@') || !email.includes('.')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!params.password || params.password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  if (params.password !== params.confirmPassword) {
    return { ok: false, error: 'Passwords do not match.' };
  }

  try {
    const existingUser = await findKashUserByUsername(username);
    if (existingUser) {
      return { ok: false, error: `Username @${username} is already taken.` };
    }
    const existingEmail = await findKashUserByEmail(email);
    if (existingEmail) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const accountNumber = await generateUniqueAccountNumber();
    const btcAddress = generateKashBtcAddress();
    const salt = generateSalt();
    const passwordHash = await hashKashPassword(params.password, salt);
    const now = getSimulatedTime();

    const profile: KashUserProfile = {
      username,
      displayUsername: params.username.trim().replace(/^@+/, ''),
      firstName,
      surname,
      fullName: `${firstName} ${surname}`.trim(),
      dob,
      email,
      passwordHash,
      passwordSalt: salt,
      accountNumber,
      btcAddress,
      avatarDataUrl: null,
      theme: 'white',
      balances: { ngn: 0, usd: 0, eur: 0, gbp: 0, btc: 0 },
      beneficiaries: [],
      savings: [],
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(db, KASH_USERS_COLLECTION, username), profile);

    if (params.persistSession !== false) {
      saveStoredKashSession(profile);
    }

    dispatchVirtualMail({
      sender: 'KASH',
      senderEmail: 'no-reply@kash.com',
      toName: profile.fullName,
      toEmail: profile.email,
      subject: 'Welcome to KASH — Your Account Details',
      preview: `Welcome @${profile.username}! Your Naira, International & BTC accounts are ready.`,
      body: `Hi ${profile.fullName},\n\nWelcome to KASH! Your cloud-connected multi-currency account is active.\n\n• Username: @${profile.username}\n• Naira (NGN) Account Number: ${profile.accountNumber}\n• International (USD / EUR / GBP): ${profile.email}\n• Bitcoin (BTC) Address: ${profile.btcAddress}\n\nAll balances start at 0.00. You can receive money from MoniPay, Polynational, BTCgo, or other KASH users anytime.\n\nBest regards,\nKASH Team`,
    });

    return { ok: true, profile };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${KASH_USERS_COLLECTION}/${username}`);
    return { ok: false, error: getReadableFirestoreError(err, 'Could not create KASH account.') };
  }
}

export async function loginKashAccount(params: {
  identifier: string; // username OR email
  password: string;
  persistSession?: boolean;
}): Promise<{ ok: boolean; error?: string; profile?: KashUserProfile }> {
  const raw = params.identifier.trim();
  if (!raw) return { ok: false, error: 'Enter your username or email.' };
  if (!params.password) return { ok: false, error: 'Enter your password.' };

  try {
    const profile = raw.includes('@')
      ? await findKashUserByEmail(raw)
      : await findKashUserByUsername(raw);

    if (!profile) {
      return { ok: false, error: 'Account not found. Please check your username or email.' };
    }

    const hash = await hashKashPassword(params.password, profile.passwordSalt || '');
    if (hash !== profile.passwordHash) {
      return { ok: false, error: 'Incorrect password.' };
    }

    if (params.persistSession !== false) {
      saveStoredKashSession(profile);
    }

    return { ok: true, profile };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, KASH_USERS_COLLECTION);
    return { ok: false, error: getReadableFirestoreError(err, 'Sign in failed.') };
  }
}

export async function changeKashPassword(params: {
  username: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!params.currentPassword) return { ok: false, error: 'Enter your current password.' };
  if (!params.newPassword || params.newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  if (params.newPassword !== params.confirmPassword) {
    return { ok: false, error: 'New passwords do not match.' };
  }

  const username = normalizeKashUsername(params.username);
  const path = `${KASH_USERS_COLLECTION}/${username}`;
  try {
    const snap = await getDoc(doc(db, KASH_USERS_COLLECTION, username));
    if (!snap.exists()) return { ok: false, error: 'Account not found.' };
    const profile = snap.data() as KashUserProfile;

    const currentHash = await hashKashPassword(params.currentPassword, profile.passwordSalt || '');
    if (currentHash !== profile.passwordHash) {
      return { ok: false, error: 'Current password is incorrect.' };
    }

    const newSalt = generateSalt();
    const newHash = await hashKashPassword(params.newPassword, newSalt);
    await updateDoc(doc(db, KASH_USERS_COLLECTION, username), {
      passwordHash: newHash,
      passwordSalt: newSalt,
      updatedAt: getSimulatedTime(),
    });

    const active = readStoredKashProfile();
    if (active && active.username === username) {
      saveStoredKashSession({ ...active, passwordHash: newHash, passwordSalt: newSalt });
    }

    dispatchVirtualMail({
      sender: 'KASH Security',
      senderEmail: 'security@kash.com',
      toName: profile.fullName,
      toEmail: profile.email,
      subject: 'Your KASH Password Was Changed',
      preview: 'Security notice: your account password has been updated.',
      body: `Hi ${profile.fullName},\n\nYour KASH password for @${profile.username} was changed successfully. If you did not make this change, contact KASH Support immediately.\n\nStay safe,\nKASH Security`,
    });

    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
    return { ok: false, error: getReadableFirestoreError(err, 'Failed to change password.') };
  }
}

export async function updateKashTheme(username: string, theme: KashThemeId): Promise<void> {
  const norm = normalizeKashUsername(username);
  try {
    localStorage.setItem(KASH_THEME_KEY, theme);
    await updateDoc(doc(db, KASH_USERS_COLLECTION, norm), {
      theme,
      updatedAt: getSimulatedTime(),
    });
    const active = readStoredKashProfile();
    if (active && active.username === norm) {
      saveStoredKashSession({ ...active, theme });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${KASH_USERS_COLLECTION}/${norm}`);
  }
}

export async function updateKashAvatar(username: string, avatarDataUrl: string): Promise<{ ok: boolean; error?: string }> {
  const norm = normalizeKashUsername(username);
  if (avatarDataUrl.length > 180_000) {
    return { ok: false, error: 'Image is too large. Please choose a smaller photo.' };
  }
  try {
    await updateDoc(doc(db, KASH_USERS_COLLECTION, norm), {
      avatarDataUrl,
      updatedAt: getSimulatedTime(),
    });
    const active = readStoredKashProfile();
    if (active && active.username === norm) {
      saveStoredKashSession({ ...active, avatarDataUrl });
    }
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${KASH_USERS_COLLECTION}/${norm}`);
    return { ok: false, error: 'Failed to save profile photo.' };
  }
}

// =========================================================================
// LIVE SUBSCRIPTIONS
// =========================================================================

export function subscribeToKashProfile(
  username: string,
  onChange: (profile: KashUserProfile | null) => void
): () => void {
  const norm = normalizeKashUsername(username);
  const path = `${KASH_USERS_COLLECTION}/${norm}`;
  return onSnapshot(
    doc(db, KASH_USERS_COLLECTION, norm),
    (snap) => {
      if (snap.exists()) {
        onChange(snap.data() as KashUserProfile);
      } else {
        onChange(null);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export function subscribeToKashTransactions(
  username: string,
  onChange: (txs: KashTransaction[]) => void
): () => void {
  const norm = normalizeKashUsername(username);
  const q = query(
    collection(db, KASH_TX_COLLECTION),
    where('ownerUsername', '==', norm),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as KashTransaction);
      onChange(list);
    },
    (err) => {
      // Fallback unordered query if composite index is still building
      handleFirestoreError(err, OperationType.LIST, KASH_TX_COLLECTION);
      const fallbackQ = query(
        collection(db, KASH_TX_COLLECTION),
        where('ownerUsername', '==', norm),
        limit(40)
      );
      void getDocs(fallbackQ)
        .then((snap) => {
          const items = snap.docs
            .map((d) => d.data() as KashTransaction)
            .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          onChange(items);
        })
        .catch(() => {});
    }
  );
}

function readDeliveredMailIds(): Set<string> {
  try {
    const raw = localStorage.getItem(KASH_DELIVERED_MAILS_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((v) => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function markDeliveredMailIdLocal(id: string): void {
  try {
    const set = readDeliveredMailIds();
    set.add(id);
    const trimmed = Array.from(set).slice(-200);
    localStorage.setItem(KASH_DELIVERED_MAILS_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore quota errors
  }
}

/**
 * Listens for undelivered incoming KASH emails stored on the recipient's own
 * Firestore transactions and delivers them strictly to the recipient's Mail app.
 */
export function subscribeToIncomingKashEmails(username: string): () => void {
  const norm = normalizeKashUsername(username);
  if (!norm) return () => {};

  const q = query(
    collection(db, KASH_TX_COLLECTION),
    where('ownerUsername', '==', norm),
    where('recipientMailDelivered', '==', false),
    limit(20)
  );

  return onSnapshot(
    q,
    (snap) => {
      const deliveredLocal = readDeliveredMailIds();
      snap.docs.forEach((d) => {
        const tx = d.data() as KashTransaction;
        if (!tx?.id || !tx.recipientMail || tx.recipientMailDelivered) return;
        if (deliveredLocal.has(tx.id)) return;

        markDeliveredMailIdLocal(tx.id);
        deliveredLocal.add(tx.id);

        dispatchVirtualMail({
          sender: tx.recipientMail.sender,
          senderEmail: tx.recipientMail.senderEmail,
          toName: tx.recipientMail.toName,
          toEmail: tx.recipientMail.toEmail,
          subject: tx.recipientMail.subject,
          preview: tx.recipientMail.preview,
          body: tx.recipientMail.body,
        });

        void updateDoc(doc(db, KASH_TX_COLLECTION, tx.id), {
          recipientMailDelivered: true,
        }).catch(() => {});
      });
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, KASH_TX_COLLECTION);
    }
  );
}

async function writeKashTransaction(tx: KashTransaction): Promise<void> {
  try {
    await setDoc(doc(db, KASH_TX_COLLECTION, tx.id), tx);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${KASH_TX_COLLECTION}/${tx.id}`);
  }
}

// =========================================================================
// PLAYER-TO-PLAYER KASH TRANSFER
// =========================================================================

export async function sendKashToKashUser(params: {
  senderUsername: string;
  recipientUsername: string;
  currency: KashCurrency;
  amount: number;
  usdEquivalent?: number;
  btcPriceAtTx?: number;
}): Promise<{ ok: boolean; error?: string; refId?: string; recipient?: KashUserProfile; formattedAmount?: string }> {
  const sUser = normalizeKashUsername(params.senderUsername);
  const rUser = normalizeKashUsername(params.recipientUsername);
  const amount = roundForCurrency(params.amount, params.currency);

  if (!sUser || !rUser) return { ok: false, error: 'Invalid sender or recipient.' };
  if (sUser === rUser) return { ok: false, error: 'You cannot send money to yourself.' };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Enter a valid amount greater than 0.' };

  const senderRef = doc(db, KASH_USERS_COLLECTION, sUser);
  const recipientRef = doc(db, KASH_USERS_COLLECTION, rUser);
  const now = getSimulatedTime();
  const refId = generateKashRef('KSH');

  try {
    let senderData!: KashUserProfile;
    let recipientData!: KashUserProfile;

    await runTransaction(db, async (tx) => {
      const sSnap = await tx.get(senderRef);
      const rSnap = await tx.get(recipientRef);
      if (!sSnap.exists()) throw new Error('SENDER_MISSING');
      if (!rSnap.exists()) throw new Error('RECIPIENT_MISSING');

      senderData = sSnap.data() as KashUserProfile;
      recipientData = rSnap.data() as KashUserProfile;

      const sBal = Number(senderData.balances?.[params.currency] ?? 0);
      if (amount > sBal + (params.currency === 'btc' ? 1e-10 : 0.001)) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      const nextSenderBal = roundForCurrency(Math.max(0, sBal - amount), params.currency);
      const rBal = Number(recipientData.balances?.[params.currency] ?? 0);
      const nextRecipientBal = roundForCurrency(rBal + amount, params.currency);

      const existingBens = Array.isArray(senderData.beneficiaries) ? senderData.beneficiaries : [];
      const updatedBens: KashBeneficiary[] = [
        {
          username: recipientData.username,
          fullName: recipientData.fullName,
          avatarDataUrl: recipientData.avatarDataUrl || null,
          lastSentAt: now,
        },
        ...existingBens.filter((b) => b.username !== recipientData.username),
      ].slice(0, 30);

      tx.update(senderRef, {
        [`balances.${params.currency}`]: nextSenderBal,
        beneficiaries: updatedBens,
        updatedAt: now,
      });
      tx.update(recipientRef, {
        [`balances.${params.currency}`]: nextRecipientBal,
        updatedAt: now,
      });
    });

    const formatted = formatKashMoney(amount, params.currency);
    const usdNote =
      params.currency === 'btc' && params.usdEquivalent
        ? ` ($${params.usdEquivalent.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
        : '';

    const outTx: KashTransaction = {
      id: `ksh_out_${now}_${Math.random().toString(36).slice(2, 6)}`,
      ownerUsername: sUser,
      direction: 'out',
      kind: 'p2p_send',
      currency: params.currency,
      amount,
      usdEquivalent: params.usdEquivalent,
      btcPriceAtTx: params.btcPriceAtTx,
      counterpartyName: recipientData.fullName,
      counterpartyUsername: recipientData.username,
      channel: 'KASH Transfer',
      note: `Sent to @${recipientData.username}`,
      refId,
      createdAt: now,
    };

    const recipientMailPayload = {
      sender: 'KASH',
      senderEmail: 'alerts@kash.com',
      toName: recipientData.fullName,
      toEmail: recipientData.email,
      subject: `${senderData.fullName} sent you ${formatted}`,
      preview: `${senderData.fullName} (@${senderData.username}) just sent you ${formatted}${usdNote} on KASH.`,
      body: `Hi ${recipientData.fullName},\n\nGreat news! ${senderData.fullName} (@${senderData.username}) sent you ${formatted}${usdNote} on KASH.\n\n• From: ${senderData.fullName}\n• Amount Received: ${formatted}${usdNote}\n• Reference: ${refId}\n• Available Immediately in your ${params.currency.toUpperCase()} wallet.\n\nOpen KASH anytime to view your updated balance.\n\nBest regards,\nKASH Transfers`,
    };

    const inTx: KashTransaction = {
      id: `ksh_in_${now}_${Math.random().toString(36).slice(2, 6)}`,
      ownerUsername: rUser,
      direction: 'in',
      kind: 'p2p_receive',
      currency: params.currency,
      amount,
      usdEquivalent: params.usdEquivalent,
      btcPriceAtTx: params.btcPriceAtTx,
      counterpartyName: senderData.fullName,
      counterpartyUsername: senderData.username,
      channel: 'KASH Transfer',
      note: `Received from @${senderData.username}`,
      refId,
      createdAt: now,
      // Delivered ONLY to the recipient's device via Firestore subscription
      recipientMailDelivered: false,
      recipientMail: recipientMailPayload,
    };

    await Promise.all([writeKashTransaction(outTx), writeKashTransaction(inTx)]);

    clearKashSendDraft();

    // Only dispatch the sender's confirmation email on the sender's device
    dispatchVirtualMail({
      sender: 'KASH',
      senderEmail: 'alerts@kash.com',
      toName: senderData.fullName,
      toEmail: senderData.email,
      subject: `You sent ${formatted} to ${recipientData.fullName}`,
      preview: `Transfer of ${formatted}${usdNote} to ${recipientData.fullName} (@${recipientData.username}) completed.`,
      body: `Hi ${senderData.fullName},\n\nYou sent ${formatted}${usdNote} to ${recipientData.fullName} (@${recipientData.username}) on KASH.\n\n• Recipient: ${recipientData.fullName} (@${recipientData.username})\n• Amount Sent: ${formatted}${usdNote}\n• Reference: ${refId}\n• Status: Completed\n\nThank you for using KASH!`,
    });

    dispatchOsNotification('KASH Transfer Sent', `Sent ${formatted}${usdNote} to ${recipientData.fullName}.`);

    return { ok: true, refId, recipient: recipientData, formattedAmount: `${formatted}${usdNote}` };
  } catch (err) {
    const m = err instanceof Error ? err.message : '';
    if (m === 'INSUFFICIENT_BALANCE') {
      return { ok: false, error: `Insufficient ${params.currency.toUpperCase()} balance.` };
    }
    if (m === 'RECIPIENT_MISSING') {
      return { ok: false, error: 'Recipient username does not exist.' };
    }
    handleFirestoreError(err, OperationType.WRITE, `${KASH_USERS_COLLECTION}/${sUser}`);
    return { ok: false, error: getReadableFirestoreError(err, 'Transfer failed. Please retry.') };
  }
}

// =========================================================================
// WITHDRAWALS: KASH -> MONIPAY / POLYNATIONAL / BTCGO
// =========================================================================

async function deductKashBalanceAtomically(
  username: string,
  currency: KashCurrency,
  amount: number
): Promise<{ ok: boolean; profile?: KashUserProfile; error?: string }> {
  const norm = normalizeKashUsername(username);
  const userRef = doc(db, KASH_USERS_COLLECTION, norm);
  try {
    let profile!: KashUserProfile;
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('USER_MISSING');
      profile = snap.data() as KashUserProfile;
      const curBal = Number(profile.balances?.[currency] ?? 0);
      if (amount > curBal + (currency === 'btc' ? 1e-10 : 0.001)) {
        throw new Error('INSUFFICIENT_BALANCE');
      }
      const nextBal = roundForCurrency(Math.max(0, curBal - amount), currency);
      tx.update(userRef, {
        [`balances.${currency}`]: nextBal,
        updatedAt: getSimulatedTime(),
      });
      profile = { ...profile, balances: { ...profile.balances, [currency]: nextBal } };
    });
    return { ok: true, profile };
  } catch (err) {
    const m = err instanceof Error ? err.message : '';
    if (m === 'INSUFFICIENT_BALANCE') {
      return { ok: false, error: `Insufficient KASH ${currency.toUpperCase()} balance.` };
    }
    handleFirestoreError(err, OperationType.UPDATE, `${KASH_USERS_COLLECTION}/${norm}`);
    return { ok: false, error: getReadableFirestoreError(err, 'Withdrawal failed.') };
  }
}

export async function withdrawKashToMonipay(username: string, rawAmount: number): Promise<{ ok: boolean; error?: string; refId?: string }> {
  const amount = roundForCurrency(rawAmount, 'ngn');
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Enter a valid Naira amount.' };

  const ded = await deductKashBalanceAtomically(username, 'ngn', amount);
  if (!ded.ok || !ded.profile) return ded;

  const now = getSimulatedTime();
  const refId = generateKashRef('KSH-MP');
  const timeStr = new Date(now).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Credit MoniPay
  const curMp = parseFloat(localStorage.getItem('monipay_balance') || '0') || 0;
  const nextMp = roundForCurrency(curMp + amount, 'ngn');
  localStorage.setItem('monipay_balance', String(nextMp));

  let mpTxs: any[] = [];
  try {
    const raw = localStorage.getItem('monipay_transactions');
    if (raw) mpTxs = JSON.parse(raw);
    if (!Array.isArray(mpTxs)) mpTxs = [];
  } catch {
    mpTxs = [];
  }
  const mpTx = {
    id: `tx_in_kash_${now}`,
    type: 'inbound',
    title: `Transfer from KASH (${ded.profile.fullName})`,
    subtitle: `KASH • ${ded.profile.accountNumber}`,
    amount,
    timestampMs: now,
    timeStr,
    timestampStr: timeStr,
    txType: 'Receive',
    refId,
    fee: 0,
    senderName: `KASH · ${ded.profile.fullName}`,
    receiverName: localStorage.getItem('ios_firstName')
      ? `${localStorage.getItem('ios_firstName')} ${localStorage.getItem('ios_lastName') || ''}`.trim()
      : ded.profile.fullName,
    bankName: 'KASH',
    accountNo: ded.profile.accountNumber,
    processingStatus: 'Successful',
  };
  localStorage.setItem('monipay_transactions', JSON.stringify([mpTx, ...mpTxs]));
  window.dispatchEvent(new Event('monipay_external_update'));
  window.dispatchEvent(new Event('life_profile_request_sync'));

  await writeKashTransaction({
    id: `ksh_wd_mp_${now}`,
    ownerUsername: ded.profile.username,
    direction: 'out',
    kind: 'withdraw',
    currency: 'ngn',
    amount,
    counterpartyName: 'MoniPay Wallet',
    channel: 'MoniPay',
    note: 'Withdrawn to MoniPay',
    refId,
    createdAt: now,
  });

  const fmt = formatKashMoney(amount, 'ngn');
  dispatchVirtualMail({
    sender: 'KASH',
    senderEmail: 'alerts@kash.com',
    toName: ded.profile.fullName,
    toEmail: ded.profile.email,
    subject: `Withdrawal Successful: ${fmt} to MoniPay`,
    preview: `${fmt} was withdrawn from your KASH Naira wallet to MoniPay.`,
    body: `Hi ${ded.profile.fullName},\n\nYour withdrawal of ${fmt} to MoniPay was completed successfully.\n\n• Reference: ${refId}\n• Destination: MoniPay Naira Wallet\n• Amount: ${fmt}\n• Date: ${timeStr}\n\nThank you for using KASH!`,
  });
  dispatchVirtualMail({
    sender: 'MoniPay Alerts',
    senderEmail: 'alerts@monipay.com',
    toName: ded.profile.fullName,
    toEmail: ded.profile.email,
    subject: `Credit Alert: ${fmt} received from KASH`,
    preview: `Your MoniPay account has been credited with ${fmt} from KASH.`,
    body: `Hello ${ded.profile.fullName},\n\nYour MoniPay wallet has been credited with ${fmt} from your KASH account.\n\n• Ref ID: ${refId}\n• Sender: KASH (${ded.profile.accountNumber})\n• New Balance: ${formatKashMoney(nextMp, 'ngn')}\n• Time: ${timeStr}\n\nReceipt is available in your MoniPay Transactions.`,
  });

  return { ok: true, refId };
}

export async function withdrawKashToPolynational(
  username: string,
  currency: Exclude<KashCurrency, 'btc'>,
  rawAmount: number
): Promise<{ ok: boolean; error?: string; refId?: string }> {
  const amount = roundForCurrency(rawAmount, currency);
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: 'Enter a valid amount.' };

  const ded = await deductKashBalanceAtomically(username, currency, amount);
  if (!ded.ok || !ded.profile) return ded;

  const now = getSimulatedTime();
  const refId = generateKashRef('KSH-PN');
  const timeStr = new Date(now).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Credit Polynational wallet
  let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 0, eur: 0, gbp: 0, ngn: 0 };
  try {
    const raw = localStorage.getItem('polynational_wallets');
    if (raw) wallets = { ...wallets, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  wallets[currency] = roundForCurrency((Number(wallets[currency]) || 0) + amount, currency);
  localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
  localStorage.setItem('polynationalBalance', String(wallets.usd));

  let pnTxs: any[] = [];
  try {
    const raw = localStorage.getItem('polynational_transactions');
    if (raw) pnTxs = JSON.parse(raw);
    if (!Array.isArray(pnTxs)) pnTxs = [];
  } catch {
    pnTxs = [];
  }
  pnTxs.unshift({
    id: `pn_kash_${now}`,
    type: 'Credit',
    source: `KASH Withdrawal (${ded.profile.email})`,
    amount,
    currency: currency.toUpperCase(),
    timestamp: timeStr,
    createdAt: now,
    senderName: `KASH · ${ded.profile.fullName}`,
    senderBank: 'KASH',
    senderIdentifier: ded.profile.email,
    transactionType: 'Instant Account Transfer',
    refId,
  });
  localStorage.setItem('polynational_transactions', JSON.stringify(pnTxs));
  window.dispatchEvent(new Event('polynational_external_update'));
  window.dispatchEvent(new Event('life_profile_request_sync'));

  await writeKashTransaction({
    id: `ksh_wd_pn_${now}`,
    ownerUsername: ded.profile.username,
    direction: 'out',
    kind: 'withdraw',
    currency,
    amount,
    counterpartyName: `Polynational (${currency.toUpperCase()})`,
    channel: 'Polynational',
    note: `Withdrawn to Polynational ${currency.toUpperCase()}`,
    refId,
    createdAt: now,
  });

  const fmt = formatKashMoney(amount, currency);
  dispatchVirtualMail({
    sender: 'KASH',
    senderEmail: 'alerts@kash.com',
    toName: ded.profile.fullName,
    toEmail: ded.profile.email,
    subject: `Withdrawal Successful: ${fmt} to Polynational`,
    preview: `${fmt} was withdrawn to your Polynational ${currency.toUpperCase()} wallet.`,
    body: `Hi ${ded.profile.fullName},\n\nYour withdrawal of ${fmt} to Polynational (${currency.toUpperCase()}) was completed successfully.\n\n• Reference: ${refId}\n• Destination: Polynational ${currency.toUpperCase()} Wallet\n• Amount: ${fmt}\n• Date: ${timeStr}\n\nThank you for using KASH!`,
  });
  dispatchVirtualMail({
    sender: 'Polynational Swiss Bank',
    senderEmail: 'alerts@polynational.bank',
    toName: ded.profile.fullName,
    toEmail: ded.profile.email,
    subject: `Inbound Credit: ${fmt} from KASH`,
    preview: `Your ${currency.toUpperCase()} wallet has been credited with ${fmt} from KASH.`,
    body: `Dear ${ded.profile.fullName},\n\nYour Polynational ${currency.toUpperCase()} portfolio has been credited with ${fmt} via KASH.\n\n• Reference: ${refId}\n• Source: KASH (${ded.profile.email})\n• Updated ${currency.toUpperCase()} Balance: ${formatKashMoney(wallets[currency], currency)}\n• Timestamp: ${timeStr}\n\nPolynational Private Banking`,
  });

  return { ok: true, refId };
}

export async function withdrawKashToBtcgo(
  username: string,
  btcAmount: number,
  btcPrice: number
): Promise<{ ok: boolean; error?: string; refId?: string }> {
  const btc = roundForCurrency(btcAmount, 'btc');
  if (!Number.isFinite(btc) || btc <= 0) return { ok: false, error: 'Enter a valid BTC amount.' };

  const ded = await deductKashBalanceAtomically(username, 'btc', btc);
  if (!ded.ok || !ded.profile) return ded;

  const now = getSimulatedTime();
  const refId = generateKashRef('KSH-BTC');
  const usdEq = btc * btcPrice;
  const timeStr = new Date(now).toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const curBtc = parseFloat(localStorage.getItem('btcgo_btc_balance') || '0') || 0;
  const nextBtc = roundForCurrency(curBtc + btc, 'btc');
  localStorage.setItem('btcgo_btc_balance', String(nextBtc));

  let btcTxs: any[] = [];
  try {
    const raw = localStorage.getItem('btcgo_transactions');
    if (raw) btcTxs = JSON.parse(raw);
    if (!Array.isArray(btcTxs)) btcTxs = [];
  } catch {
    btcTxs = [];
  }
  btcTxs.unshift({
    id: `tx_kash_${now}`,
    refId,
    type: 'Received',
    direction: 'incoming',
    btcAmount: btc,
    usdAmount: usdEq,
    btcPriceAtTx: btcPrice,
    addressOrDest: ded.profile.btcAddress,
    timestamp: timeStr,
  });
  localStorage.setItem('btcgo_transactions', JSON.stringify(btcTxs));
  window.dispatchEvent(new Event('btcgo_external_update'));
  window.dispatchEvent(new Event('life_profile_request_sync'));

  await writeKashTransaction({
    id: `ksh_wd_btc_${now}`,
    ownerUsername: ded.profile.username,
    direction: 'out',
    kind: 'withdraw',
    currency: 'btc',
    amount: btc,
    usdEquivalent: usdEq,
    btcPriceAtTx: btcPrice,
    counterpartyName: 'BTCgo Wallet',
    channel: 'BTCgo',
    note: 'Withdrawn to BTCgo',
    refId,
    createdAt: now,
  });

  const fmtBtc = formatKashMoney(btc, 'btc');
  const fmtUsd = `$${usdEq.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  dispatchVirtualMail({
    sender: 'KASH',
    senderEmail: 'alerts@kash.com',
    toName: ded.profile.fullName,
    toEmail: ded.profile.email,
    subject: `Withdrawal Successful: ${fmtBtc} to BTCgo`,
    preview: `${fmtBtc} (${fmtUsd}) was withdrawn to your BTCgo wallet.`,
    body: `Hi ${ded.profile.fullName},\n\nYour withdrawal of ${fmtBtc} (${fmtUsd} @ $${btcPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/BTC) to BTCgo was completed.\n\n• Reference: ${refId}\n• Source Address: ${ded.profile.btcAddress}\n• Destination: BTCgo Wallet\n\nThank you for using KASH!`,
  });
  dispatchVirtualMail({
    sender: 'BTCgo Alerts',
    senderEmail: 'alerts@btcgo.app',
    toName: ded.profile.fullName,
    toEmail: ded.profile.email,
    subject: `🟢 BTC Received: ${fmtBtc}`,
    preview: `Your BTCgo wallet received ${fmtBtc} (${fmtUsd}) from KASH.`,
    body: `Hello ${ded.profile.fullName},\n\nYour BTCgo balance has been credited with ${fmtBtc} (${fmtUsd}) withdrawn from KASH.\n\n• Ref ID: ${refId}\n• New Balance: ${nextBtc.toFixed(8)} BTC\n• Rate: $${btcPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/BTC\n• Timestamp: ${timeStr}`,
  });

  return { ok: true, refId };
}

// =========================================================================
// DEPOSITS: MONIPAY / POLYNATIONAL / BTCGO -> REAL KASH ACCOUNT
// =========================================================================

export async function creditKashFromExternal(params: {
  recipientUsername: string;
  currency: KashCurrency;
  amount: number;
  channel: 'MoniPay' | 'Polynational' | 'BTCgo';
  senderDisplayName: string;
  refId: string;
  usdEquivalent?: number;
  btcPriceAtTx?: number;
}): Promise<{ ok: boolean; recipient?: KashUserProfile; error?: string }> {
  const norm = normalizeKashUsername(params.recipientUsername);
  const amount = roundForCurrency(params.amount, params.currency);
  if (!norm || amount <= 0) return { ok: false, error: 'Invalid deposit parameters.' };

  const userRef = doc(db, KASH_USERS_COLLECTION, norm);
  const now = getSimulatedTime();

  try {
    let recipient!: KashUserProfile;
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('RECIPIENT_MISSING');
      recipient = snap.data() as KashUserProfile;
      const cur = Number(recipient.balances?.[params.currency] ?? 0);
      const next = roundForCurrency(cur + amount, params.currency);
      tx.update(userRef, {
        [`balances.${params.currency}`]: next,
        updatedAt: now,
      });
      recipient = { ...recipient, balances: { ...recipient.balances, [params.currency]: next } };
    });

    const formatted = formatKashMoney(amount, params.currency);
    const extraUsd =
      params.currency === 'btc' && params.usdEquivalent
        ? ` ($${params.usdEquivalent.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
        : '';

    const activeLocalUsername = getStoredKashUsername();
    const isCurrentDeviceOwner = activeLocalUsername && activeLocalUsername === recipient.username;
    const creditMailPayload = {
      sender: 'KASH',
      senderEmail: 'alerts@kash.com',
      toName: recipient.fullName,
      toEmail: recipient.email,
      subject: `KASH Credit Alert: ${formatted} received from ${params.channel}`,
      preview: `Your KASH ${params.currency.toUpperCase()} wallet was credited with ${formatted}${extraUsd}.`,
      body: `Hi ${recipient.fullName},\n\nYour KASH account (@${recipient.username}) just received ${formatted}${extraUsd} from ${params.channel}.\n\n• Sender: ${params.senderDisplayName}\n• Reference: ${params.refId}\n• Updated ${params.currency.toUpperCase()} Balance: ${formatKashMoney(recipient.balances[params.currency], params.currency)}\n\nThank you for choosing KASH!`,
    };

    await writeKashTransaction({
      id: `ksh_dep_${now}_${Math.random().toString(36).slice(2, 6)}`,
      ownerUsername: recipient.username,
      direction: 'in',
      kind: 'deposit',
      currency: params.currency,
      amount,
      usdEquivalent: params.usdEquivalent,
      btcPriceAtTx: params.btcPriceAtTx,
      counterpartyName: params.senderDisplayName,
      channel: params.channel,
      note: `Funded via ${params.channel}`,
      refId: params.refId,
      createdAt: now,
      recipientMailDelivered: Boolean(isCurrentDeviceOwner),
      recipientMail: isCurrentDeviceOwner ? undefined : creditMailPayload,
    });

    if (isCurrentDeviceOwner) {
      dispatchVirtualMail(creditMailPayload);
      dispatchOsNotification('KASH Credited', `Received ${formatted}${extraUsd} via ${params.channel}.`);
    }
    return { ok: true, recipient };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${KASH_USERS_COLLECTION}/${norm}`);
    return { ok: false, error: getReadableFirestoreError(err, 'Failed to credit KASH account.') };
  }
}

// =========================================================================
// SAVINGS (LOCK >= +1 HOUR, ADD MORE, 15% EARLY CHARGE, AUTO MATURITY)
// =========================================================================

export async function createKashSavings(params: {
  username: string;
  currency: KashCurrency;
  amount: number;
  releaseAtMs: number;
  label?: string;
}): Promise<{ ok: boolean; error?: string; pot?: KashSavingsPot }> {
  const norm = normalizeKashUsername(params.username);
  const amount = roundForCurrency(params.amount, params.currency);
  const now = getSimulatedTime();

  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Enter a valid amount to save.' };
  }
  if (params.releaseAtMs < now + 55 * 60 * 1000) {
    return { ok: false, error: 'Release time must be at least 1 hour from now.' };
  }

  const userRef = doc(db, KASH_USERS_COLLECTION, norm);
  try {
    let profile!: KashUserProfile;
    const pot: KashSavingsPot = {
      id: `sav_${now}_${Math.random().toString(36).slice(2, 6)}`,
      currency: params.currency,
      amount,
      createdAtMs: now,
      releaseAtMs: params.releaseAtMs,
      label: params.label?.trim() || `${params.currency.toUpperCase()} Savings`,
      status: 'active',
    };

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('USER_MISSING');
      profile = snap.data() as KashUserProfile;
      const curBal = Number(profile.balances?.[params.currency] ?? 0);
      if (amount > curBal + (params.currency === 'btc' ? 1e-10 : 0.001)) {
        throw new Error('INSUFFICIENT_BALANCE');
      }
      const nextBal = roundForCurrency(Math.max(0, curBal - amount), params.currency);
      const nextSavings = [pot, ...(Array.isArray(profile.savings) ? profile.savings : [])];
      tx.update(userRef, {
        [`balances.${params.currency}`]: nextBal,
        savings: nextSavings,
        updatedAt: now,
      });
    });

    await writeKashTransaction({
      id: `ksh_sav_lock_${now}`,
      ownerUsername: norm,
      direction: 'out',
      kind: 'savings_lock',
      currency: params.currency,
      amount,
      counterpartyName: pot.label,
      channel: 'KASH Savings',
      note: `Locked until ${new Date(params.releaseAtMs).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`,
      refId: generateKashRef('SAV'),
      createdAt: now,
    });

    const fmt = formatKashMoney(amount, params.currency);
    dispatchVirtualMail({
      sender: 'KASH Savings',
      senderEmail: 'savings@kash.com',
      toName: profile.fullName,
      toEmail: profile.email,
      subject: `Funds Saved: ${fmt}`,
      preview: `${fmt} is now locked in ${pot.label}.`,
      body: `Hi ${profile.fullName},\n\nYou successfully saved ${fmt} in KASH Savings.\n\n• Plan: ${pot.label}\n• Release Date & Time: ${new Date(params.releaseAtMs).toLocaleString()}\n• Note: Withdrawing before release incurs a 15% early withdrawal fee.\n\nYour funds will automatically move back to your main balance once the release time arrives.`,
    });

    return { ok: true, pot };
  } catch (err) {
    const m = err instanceof Error ? err.message : '';
    if (m === 'INSUFFICIENT_BALANCE') {
      return { ok: false, error: `Insufficient ${params.currency.toUpperCase()} balance.` };
    }
    handleFirestoreError(err, OperationType.UPDATE, `${KASH_USERS_COLLECTION}/${norm}`);
    return { ok: false, error: getReadableFirestoreError(err, 'Could not create savings plan.') };
  }
}

export async function addMoreToKashSavings(params: {
  username: string;
  potId: string;
  amount: number;
}): Promise<{ ok: boolean; error?: string }> {
  const norm = normalizeKashUsername(params.username);
  const userRef = doc(db, KASH_USERS_COLLECTION, norm);
  const now = getSimulatedTime();

  try {
    let addedAmt = 0;
    let curType: KashCurrency = 'ngn';
    let potLabel = 'Savings';

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('USER_MISSING');
      const profile = snap.data() as KashUserProfile;
      const list = Array.isArray(profile.savings) ? [...profile.savings] : [];
      const idx = list.findIndex((s) => s.id === params.potId && s.status === 'active');
      if (idx === -1) throw new Error('POT_NOT_FOUND');

      curType = list[idx].currency;
      potLabel = list[idx].label;
      addedAmt = roundForCurrency(params.amount, curType);
      if (addedAmt <= 0) throw new Error('INVALID_AMOUNT');

      const curBal = Number(profile.balances?.[curType] ?? 0);
      if (addedAmt > curBal + (curType === 'btc' ? 1e-10 : 0.001)) {
        throw new Error('INSUFFICIENT_BALANCE');
      }

      list[idx] = { ...list[idx], amount: roundForCurrency(list[idx].amount + addedAmt, curType) };
      tx.update(userRef, {
        [`balances.${curType}`]: roundForCurrency(Math.max(0, curBal - addedAmt), curType),
        savings: list,
        updatedAt: now,
      });
    });

    await writeKashTransaction({
      id: `ksh_sav_add_${now}`,
      ownerUsername: norm,
      direction: 'out',
      kind: 'savings_add',
      currency: curType,
      amount: addedAmt,
      counterpartyName: potLabel,
      channel: 'KASH Savings',
      note: `Added to ${potLabel}`,
      refId: generateKashRef('SAV'),
      createdAt: now,
    });

    return { ok: true };
  } catch (err) {
    const m = err instanceof Error ? err.message : '';
    if (m === 'INSUFFICIENT_BALANCE') return { ok: false, error: 'Insufficient main balance.' };
    if (m === 'INVALID_AMOUNT') return { ok: false, error: 'Enter a valid amount.' };
    handleFirestoreError(err, OperationType.UPDATE, `${KASH_USERS_COLLECTION}/${norm}`);
    return { ok: false, error: 'Failed to add funds to savings.' };
  }
}

export async function withdrawKashSavings(params: {
  username: string;
  potId: string;
}): Promise<{ ok: boolean; error?: string; wasEarly?: boolean; penalty?: number; payout?: number; currency?: KashCurrency }> {
  const norm = normalizeKashUsername(params.username);
  const userRef = doc(db, KASH_USERS_COLLECTION, norm);
  const now = getSimulatedTime();

  try {
    let profile!: KashUserProfile;
    let pot!: KashSavingsPot;
    let wasEarly = false;
    let penalty = 0;
    let payout = 0;

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) throw new Error('USER_MISSING');
      profile = snap.data() as KashUserProfile;
      const list = Array.isArray(profile.savings) ? [...profile.savings] : [];
      const idx = list.findIndex((s) => s.id === params.potId && s.status === 'active');
      if (idx === -1) throw new Error('POT_NOT_FOUND');

      pot = list[idx];
      wasEarly = now < pot.releaseAtMs;
      penalty = wasEarly ? roundForCurrency(pot.amount * 0.15, pot.currency) : 0;
      payout = roundForCurrency(Math.max(0, pot.amount - penalty), pot.currency);

      list[idx] = { ...pot, status: wasEarly ? 'withdrawn_early' : 'released' };
      const curBal = Number(profile.balances?.[pot.currency] ?? 0);
      const nextBal = roundForCurrency(curBal + payout, pot.currency);

      tx.update(userRef, {
        [`balances.${pot.currency}`]: nextBal,
        savings: list,
        updatedAt: now,
      });
    });

    await writeKashTransaction({
      id: `ksh_sav_wd_${now}`,
      ownerUsername: norm,
      direction: 'in',
      kind: wasEarly ? 'savings_early' : 'savings_release',
      currency: pot.currency,
      amount: payout,
      fee: penalty,
      counterpartyName: pot.label,
      channel: 'KASH Savings',
      note: wasEarly ? 'Early withdrawal (15% fee applied)' : 'Savings matured & released',
      refId: generateKashRef('SAV'),
      createdAt: now,
    });

    const fmtPayout = formatKashMoney(payout, pot.currency);
    const fmtPenalty = formatKashMoney(penalty, pot.currency);
    const fmtTotal = formatKashMoney(pot.amount, pot.currency);

    dispatchVirtualMail({
      sender: 'KASH Savings',
      senderEmail: 'savings@kash.com',
      toName: profile.fullName,
      toEmail: profile.email,
      subject: wasEarly
        ? `Early Savings Withdrawal: ${fmtPayout} Credited`
        : `Savings Released: ${fmtPayout} Available`,
      preview: wasEarly
        ? `Early withdrawal processed with a 15% charge (${fmtPenalty}).`
        : `Your savings plan (${pot.label}) matured and moved to your main balance.`,
      body: wasEarly
        ? `Hi ${profile.fullName},\n\nYou withdrew your savings (${pot.label}) before its scheduled release date.\n\n• Original Saved: ${fmtTotal}\n• Early Withdrawal Charge (15%): -${fmtPenalty}\n• Amount Credited to Main Balance: ${fmtPayout}\n\nYour updated balance is available immediately.`
        : `Hi ${profile.fullName},\n\nYour savings plan (${pot.label}) reached its release time and ${fmtPayout} has been released to your main KASH balance with zero charges!\n\nThank you for saving with KASH.`,
    });

    return { ok: true, wasEarly, penalty, payout, currency: pot.currency };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${KASH_USERS_COLLECTION}/${norm}`);
    return { ok: false, error: getReadableFirestoreError(err, 'Failed to withdraw savings.') };
  }
}

let isCheckingSavingsMaturity = false;

/**
 * Automatically releases any active KASH savings pots whose releaseAtMs <= simulated time.
 * Called by the OS background scheduler and when KASH opens.
 */
export async function processMaturedKashSavings(nowSim?: number): Promise<number> {
  if (isCheckingSavingsMaturity) return 0;
  const active = readStoredKashProfile();
  if (!active?.username || !Array.isArray(active.savings) || active.savings.length === 0) {
    return 0;
  }
  const now = nowSim ?? getSimulatedTime();
  const maturedPots = active.savings.filter(
    (p) => p && p.status === 'active' && now >= p.releaseAtMs
  );
  if (maturedPots.length === 0) return 0;

  isCheckingSavingsMaturity = true;
  let releasedCount = 0;
  try {
    for (const pot of maturedPots) {
      const res = await withdrawKashSavings({ username: active.username, potId: pot.id });
      if (res.ok) {
        releasedCount += 1;
        dispatchOsNotification(
          'KASH Savings Released',
          `${formatKashMoney(pot.amount, pot.currency)} from ${pot.label} moved to your main balance.`
        );
      }
    }
  } finally {
    isCheckingSavingsMaturity = false;
  }
  return releasedCount;
}
