import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { getHeavyItem, setHeavyItem } from './db';
import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';
import {
  FOODORA_CART_KEY,
  FOODORA_CHECKOUT_SESSION_KEY,
  FOODORA_FRIDGE_KEY,
  FOODORA_MEDS_KEY,
  FOODORA_ORDERS_KEY,
  FoodoraFridgeItem,
  FoodoraMedicineItem,
  emitFoodoraStateChange,
  readFoodoraFridge,
  readFoodoraMedicines,
  writeFoodoraFridge,
  writeFoodoraMedicines,
} from './foodora';
import {
  PHONE_NUMBERS_UPDATED_EVENT,
  generateNigerianPhoneNumber,
} from './phoneNumbers';

export const LIFE_PROFILES_COLLECTION = 'life_profiles';
export const LIFE_ACTIVE_EMAIL_KEY = 'life_active_email';
export const LIFE_ACTIVE_PROFILE_KEY = 'life_active_profile_v1';
export const LIFE_LOCAL_ACCOUNTS_KEY = 'life_local_accounts_index_v1';
export const LIFE_PROFILE_UPDATED_EVENT = 'life_profile_updated';
export const LIFE_AUTH_GATE_OPEN_EVENT = 'life_auth_gate_open';
export const LIFE_PROFILE_SYNC_EVENT = 'life_profile_request_sync';

export type LifeHealthStatus = 'healthy' | 'sick' | 'malaria';

export interface ActiveTreatment {
  drugId: string;
  drugName: string;
  brand: string;
  targetCondition: 'sick' | 'malaria';
  startedAtMs: number;
  endsAtMs: number;
}

export interface SharedResidenceEntry {
  id: string;
  type: 'hotel' | 'apartment' | 'house';
  text: string;
  ownerProfileNumber: string;
  ownerName: string;
}

export interface LifeProfileData {
  email: string;
  platform: 'android' | 'ios';
  firstName: string;
  lastName: string;
  fullName: string;
  dob: string; // YYYY-MM-DD
  age: number;
  passwordHash: string;
  passwordSalt: string;
  hunger: number; // 0..100
  hungrySinceMs: number | null;
  hungryNotifiedForZero: boolean;
  lastHealthTickMs: number;
  lastMalariaRollMs: number;
  healthStatus: LifeHealthStatus;
  sickReason: string | null;
  activeTreatment: ActiveTreatment | null;
  createdAt: number;
  updatedAt: number;
  // Assigned device phone numbers (max 2 per device: primary Nigerian is permanent across all devices, secondary is registered per device)
  primaryPhoneNumber?: string;
  secondaryPhoneNumber?: string | null;
  secondaryCountryName?: string | null;
  secondaryPhonesByDevice?: Record<string, { number: string; countryName: string | null }>;
  // Active Havenstone hotel lodging & shared residences (added by another user)
  currentHotelLodging?: string | null;
  sharedResidences?: SharedResidenceEntry[];
  homelessSinceMs?: number | null;
  // Compact synced state stored inside the Firebase doc under this Gmail/iCloud
  fridgeItems: FoodoraFridgeItem[];
  medicineItems: FoodoraMedicineItem[];
  walletSnapshot?: {
    monipayBalance: number;
    monipayAccountNumber: string;
    monipayTransactions: any[];
    monipayLoans?: any[];
    monipaySavings?: number;
    polynationalWallets: { usd: number; eur: number; gbp: number; ngn: number };
    polynationalTransactions?: any[];
    btcgoBtcBalance: number;
    btcgoTransactions?: any[];
    gobetBalance: number;
    gobetTransactions?: any[];
    cardcosmicNairaBalance: number;
    everythingfbWalletNgn?: number;
    metaSuiteAdBalance?: number;
  };
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  GET = 'get',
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
  console.warn('LifeProfile Firestore Error:', JSON.stringify(errInfo));
}

export function normalizeEmailKey(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._-]/g, '')
    .replace(/\//g, '_');
}

export function computeAgeFromDob(dob: string, referenceTimeMs?: number): number {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 0;
  const [y, m, d] = dob.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return 0;
  const now = new Date(referenceTimeMs ?? Date.now());
  let age = now.getFullYear() - y;
  const monthDiff = now.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) {
    age -= 1;
  }
  return Math.max(0, age);
}

export function getMaxDobForAge17(): string {
  const now = new Date();
  const y = now.getFullYear() - 17;
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidEmailForPlatform(email: string, platform: 'android' | 'ios'): boolean {
  const lower = email.trim().toLowerCase();
  if (!lower.includes('@') || lower.length < 5) return false;
  if (lower.endsWith('@gmail.com') && lower.indexOf('@') > 0) return true;
  if (platform === 'ios' && lower.endsWith('@icloud.com') && lower.indexOf('@') > 0) return true;
  return false;
}

function generateSalt(): string {
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}::${password}`);
  if (crypto?.subtle?.digest) {
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash if SubtleCrypto unavailable
  let h = 2166136261;
  const s = `${salt}::${password}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function getAvatarStorageKey(email: string): string {
  return `life_profile_avatar_${normalizeEmailKey(email)}`;
}

export async function saveProfileAvatar(email: string, dataUrl: string): Promise<void> {
  const key = getAvatarStorageKey(email);
  await setHeavyItem(key, dataUrl).catch(() => {});
  try {
    if (dataUrl.length < 180_000) {
      localStorage.setItem(key, dataUrl);
    }
  } catch {
    // IndexedDB holds the photo safely
  }
  window.dispatchEvent(new Event(LIFE_PROFILE_UPDATED_EVENT));
}

export async function loadProfileAvatar(email: string): Promise<string | null> {
  if (!email) return null;
  const key = getAvatarStorageKey(email);
  try {
    const fromIdb = await getHeavyItem(key);
    if (typeof fromIdb === 'string' && fromIdb.startsWith('data:')) return fromIdb;
  } catch {
    // ignore
  }
  try {
    const fromLs = localStorage.getItem(key);
    if (fromLs && fromLs.startsWith('data:')) return fromLs;
  } catch {
    // ignore
  }
  return null;
}

export function getActiveLifeEmail(): string | null {
  try {
    const v = localStorage.getItem(LIFE_ACTIVE_EMAIL_KEY);
    return v && v.includes('@') ? v.trim().toLowerCase() : null;
  } catch {
    return null;
  }
}

export function readActiveLifeProfile(): LifeProfileData | null {
  try {
    const raw = localStorage.getItem(LIFE_ACTIVE_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LifeProfileData;
    if (!parsed || !parsed.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function readLocalAccountsCache(): Record<string, LifeProfileData> {
  try {
    const raw = localStorage.getItem(LIFE_LOCAL_ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalAccountsCache(map: Record<string, LifeProfileData>): void {
  try {
    localStorage.setItem(LIFE_LOCAL_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function listSavedLocalAccounts(): { email: string; fullName: string; platform: 'android' | 'ios'; age: number }[] {
  const map = readLocalAccountsCache();
  return Object.values(map).map((p) => ({
    email: p.email,
    fullName: p.fullName,
    platform: p.platform,
    age: computeAgeFromDob(p.dob),
  }));
}

export function collectCurrentWalletSnapshot(): NonNullable<LifeProfileData['walletSnapshot']> {
  let monipayBalance = 0;
  let monipayAccountNumber = localStorage.getItem('monipay_account_number') || '';
  let monipayTransactions: any[] = [];
  let monipayLoans: any[] = [];
  let monipaySavings = 0;
  let polynationalWallets = { usd: 0, eur: 0, gbp: 0, ngn: 0 };
  let polynationalTransactions: any[] = [];
  let btcgoBtcBalance = 0;
  let btcgoTransactions: any[] = [];
  let gobetBalance = 0;
  let gobetTransactions: any[] = [];
  let cardcosmicNairaBalance = 0;
  let everythingfbWalletNgn = 0;
  let metaSuiteAdBalance = 0;

  try {
    const raw = localStorage.getItem('monipay_balance');
    monipayBalance = raw !== null ? Number(raw) || 0 : 0;
  } catch {}
  try {
    const rawTx = localStorage.getItem('monipay_transactions');
    const parsed = rawTx ? JSON.parse(rawTx) : [];
    monipayTransactions = Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {}
  try {
    const rawLoans = localStorage.getItem('monipay_loans_v1');
    const parsed = rawLoans ? JSON.parse(rawLoans) : [];
    monipayLoans = Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {}
  try {
    monipaySavings = Number(localStorage.getItem('monipay_savings_balance')) || 0;
  } catch {}
  try {
    const rawPoly = localStorage.getItem('polynational_wallets');
    if (rawPoly) {
      const p = JSON.parse(rawPoly);
      polynationalWallets = {
        usd: Number(p.usd) || 0,
        eur: Number(p.eur) || 0,
        gbp: Number(p.gbp) || 0,
        ngn: Number(p.ngn) || 0,
      };
    }
  } catch {}
  try {
    const rawPTx = localStorage.getItem('polynational_transactions');
    const parsed = rawPTx ? JSON.parse(rawPTx) : [];
    polynationalTransactions = Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {}
  try {
    btcgoBtcBalance = Number(localStorage.getItem('btcgo_btc_balance')) || 0;
  } catch {}
  try {
    const rawBTx = localStorage.getItem('btcgo_transactions');
    const parsed = rawBTx ? JSON.parse(rawBTx) : [];
    btcgoTransactions = Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {}
  try {
    gobetBalance = Number(localStorage.getItem('gobet_balance')) || 0;
  } catch {}
  try {
    const rawGTx = localStorage.getItem('gobet_transactions');
    const parsed = rawGTx ? JSON.parse(rawGTx) : [];
    gobetTransactions = Array.isArray(parsed) ? parsed.slice(0, 40) : [];
  } catch {}
  try {
    cardcosmicNairaBalance = Number(localStorage.getItem('cardcosmic_naira_balance')) || 0;
  } catch {}
  try {
    everythingfbWalletNgn = Number(localStorage.getItem('everythingfb_wallet_ngn_v1')) || 0;
  } catch {}
  try {
    metaSuiteAdBalance = Number(localStorage.getItem('meta_suite_ad_balance_v1')) || 0;
  } catch {}

  return {
    monipayBalance,
    monipayAccountNumber,
    monipayTransactions,
    monipayLoans,
    monipaySavings,
    polynationalWallets,
    polynationalTransactions,
    btcgoBtcBalance,
    btcgoTransactions,
    gobetBalance,
    gobetTransactions,
    cardcosmicNairaBalance,
    everythingfbWalletNgn,
    metaSuiteAdBalance,
  };
}

function generateRandom10DigitAccount(): string {
  return `20${Math.floor(10000000 + Math.random() * 89999999)}`;
}

/**
 * Resets EVERY financial balance to strictly 0 for a brand-new user account.
 */
export function zeroAllBalancesForNewAccount(): void {
  const newAcct = generateRandom10DigitAccount();
  try {
    localStorage.setItem('monipay_balance', '0');
    localStorage.setItem('monipay_account_number', newAcct);
    localStorage.setItem('monipay_transactions', JSON.stringify([]));
    localStorage.setItem('monipay_loans_v1', JSON.stringify([]));
    localStorage.setItem('monipay_savings_balance', '0');
    localStorage.setItem('polynational_wallets', JSON.stringify({ usd: 0, eur: 0, gbp: 0, ngn: 0 }));
    localStorage.setItem('polynationalBalance', '0');
    localStorage.setItem('polynational_transactions', JSON.stringify([]));
    localStorage.setItem('btcgo_btc_balance', '0');
    localStorage.setItem('btcgo_transactions', JSON.stringify([]));
    localStorage.setItem('gobet_balance', '0');
    localStorage.setItem('gobet_transactions', JSON.stringify([]));
    localStorage.setItem('cardcosmic_naira_balance', '0');
    localStorage.setItem('everythingfb_wallet_ngn_v1', '0');
    localStorage.setItem('meta_suite_ad_balance_v1', '0');
    localStorage.removeItem(FOODORA_CART_KEY);
    localStorage.removeItem(FOODORA_CHECKOUT_SESSION_KEY);
    localStorage.removeItem(FOODORA_ORDERS_KEY);
    writeFoodoraFridge([]);
    writeFoodoraMedicines([]);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event('monipay_external_update'));
  window.dispatchEvent(new Event('polynational_external_update'));
  window.dispatchEvent(new Event('btcgo_external_update'));
}

export function getActiveDeviceSlotKey(): string {
  try {
    const raw = localStorage.getItem('storage_inventory');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cur = parsed.find((d: any) => d && typeof d === 'object' && d.isCurrentDevice && d.id);
        if (cur?.id) return String(cur.id);
      }
    }
  } catch {}
  return 'default_device';
}

function applyProfileWalletSnapshot(profile: LifeProfileData): void {
  const snap = profile.walletSnapshot;
  if (!snap) {
    zeroAllBalancesForNewAccount();
    return;
  }
  try {
    localStorage.setItem('monipay_balance', String(Number(snap.monipayBalance) || 0));
    if (snap.monipayAccountNumber) {
      localStorage.setItem('monipay_account_number', snap.monipayAccountNumber);
    }
    localStorage.setItem('monipay_transactions', JSON.stringify(Array.isArray(snap.monipayTransactions) ? snap.monipayTransactions : []));
    if (Array.isArray(snap.monipayLoans)) {
      localStorage.setItem('monipay_loans_v1', JSON.stringify(snap.monipayLoans));
    }
    if (typeof snap.monipaySavings === 'number') {
      localStorage.setItem('monipay_savings_balance', String(snap.monipaySavings));
    }
    const poly = snap.polynationalWallets || { usd: 0, eur: 0, gbp: 0, ngn: 0 };
    localStorage.setItem('polynational_wallets', JSON.stringify(poly));
    localStorage.setItem('polynationalBalance', String(Number(poly.usd) || 0));
    if (Array.isArray(snap.polynationalTransactions)) {
      localStorage.setItem('polynational_transactions', JSON.stringify(snap.polynationalTransactions));
    }
    localStorage.setItem('btcgo_btc_balance', String(Number(snap.btcgoBtcBalance) || 0));
    if (Array.isArray(snap.btcgoTransactions)) {
      localStorage.setItem('btcgo_transactions', JSON.stringify(snap.btcgoTransactions));
    }
    localStorage.setItem('gobet_balance', String(Number(snap.gobetBalance) || 0));
    if (Array.isArray(snap.gobetTransactions)) {
      localStorage.setItem('gobet_transactions', JSON.stringify(snap.gobetTransactions));
    }
    localStorage.setItem('cardcosmic_naira_balance', String(Number(snap.cardcosmicNairaBalance) || 0));
    if (typeof snap.everythingfbWalletNgn === 'number') {
      localStorage.setItem('everythingfb_wallet_ngn_v1', String(snap.everythingfbWalletNgn));
    }
    if (typeof snap.metaSuiteAdBalance === 'number') {
      localStorage.setItem('meta_suite_ad_balance_v1', String(snap.metaSuiteAdBalance));
    }
    writeFoodoraFridge(Array.isArray(profile.fridgeItems) ? profile.fridgeItems : []);
    writeFoodoraMedicines(Array.isArray(profile.medicineItems) ? profile.medicineItems : []);
    localStorage.removeItem(FOODORA_CART_KEY);
    localStorage.removeItem(FOODORA_CHECKOUT_SESSION_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event('monipay_external_update'));
  window.dispatchEvent(new Event('polynational_external_update'));
  window.dispatchEvent(new Event('btcgo_external_update'));
}

function applyProfileIdentityToOs(profile: LifeProfileData): void {
  const devKey = getActiveDeviceSlotKey();
  try {
    localStorage.setItem(LIFE_ACTIVE_EMAIL_KEY, profile.email);
    localStorage.setItem(LIFE_ACTIVE_PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem('ios_firstName', profile.firstName);
    localStorage.setItem('ios_lastName', profile.lastName);
    localStorage.setItem('mail_user_email', profile.email);
    localStorage.setItem('mail_user_name', profile.fullName);
    if (profile.primaryPhoneNumber) {
      localStorage.setItem('device_primary_phone_v1', profile.primaryPhoneNumber);
    }
    const devSecondary = profile.secondaryPhonesByDevice?.[devKey]?.number || null;
    if (devSecondary) {
      localStorage.setItem(`device_secondary_phone_v2_${devKey}`, devSecondary);
    } else {
      localStorage.removeItem(`device_secondary_phone_v2_${devKey}`);
    }
    const cache = readLocalAccountsCache();
    cache[normalizeEmailKey(profile.email)] = profile;
    writeLocalAccountsCache(cache);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(LIFE_PROFILE_UPDATED_EVENT));
  window.dispatchEvent(new Event(PHONE_NUMBERS_UPDATED_EVENT));
}

export function saveActiveProfileLocally(profile: LifeProfileData): void {
  try {
    localStorage.setItem(LIFE_ACTIVE_PROFILE_KEY, JSON.stringify(profile));
    const cache = readLocalAccountsCache();
    cache[normalizeEmailKey(profile.email)] = profile;
    writeLocalAccountsCache(cache);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(LIFE_PROFILE_UPDATED_EVENT));
}

let syncTimeout: ReturnType<typeof setTimeout> | null = null;

/**
 * Debounced push of the active profile (plus wallet snapshot, fridge & medicines) to Firebase Firestore.
 * Keyed strictly by normalized email ID so each Gmail/iCloud carries all its own data.
 */
export function scheduleSyncProfileToFirebase(delayMs = 1500): void {
  if (syncTimeout) clearTimeout(syncTimeout);
  syncTimeout = setTimeout(() => {
    void syncActiveProfileToFirebaseNow();
  }, delayMs);
}

export async function syncActiveProfileToFirebaseNow(): Promise<boolean> {
  const active = readActiveLifeProfile();
  if (!active || !active.email) return false;
  const enriched: LifeProfileData = {
    ...active,
    age: computeAgeFromDob(active.dob),
    fridgeItems: readFoodoraFridge(),
    medicineItems: readFoodoraMedicines(),
    walletSnapshot: collectCurrentWalletSnapshot(),
    updatedAt: getSimulatedTime(),
  };
  saveActiveProfileLocally(enriched);
  const docId = normalizeEmailKey(active.email);
  const path = `${LIFE_PROFILES_COLLECTION}/${docId}`;
  try {
    await setDoc(doc(db, LIFE_PROFILES_COLLECTION, docId), enriched, { merge: true });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
    return false;
  }
}

export async function registerLifeAccount(params: {
  firstName: string;
  lastName: string;
  dob: string;
  email: string;
  password: string;
  confirmPassword: string;
  platform: 'android' | 'ios';
}): Promise<{ ok: boolean; error?: string; profile?: LifeProfileData }> {
  const firstName = params.firstName.trim();
  const lastName = params.lastName.trim();
  const email = params.email.trim().toLowerCase();
  const dob = params.dob.trim();

  if (!firstName || !lastName) {
    return { ok: false, error: 'Please enter both your first name and surname.' };
  }
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return { ok: false, error: 'Please select a valid date of birth.' };
  }
  const age = computeAgeFromDob(dob);
  if (age < 17) {
    return { ok: false, error: `Minimum age is 17 years old (calculated age: ${age}).` };
  }
  if (!isValidEmailForPlatform(email, params.platform)) {
    return { ok: false, error: 'Please enter a valid @gmail.com email address.' };
  }
  if (!params.password || params.password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters long.' };
  }
  if (params.password !== params.confirmPassword) {
    return { ok: false, error: 'Passwords do not match.' };
  }

  // Save outgoing account snapshot first if someone was logged in
  const prev = readActiveLifeProfile();
  if (prev && normalizeEmailKey(prev.email) !== normalizeEmailKey(email)) {
    await syncActiveProfileToFirebaseNow();
  }

  const docId = normalizeEmailKey(email);
  const path = `${LIFE_PROFILES_COLLECTION}/${docId}`;

  // Check if account already exists in Firestore or local cache
  try {
    const existingSnap = await getDoc(doc(db, LIFE_PROFILES_COLLECTION, docId));
    if (existingSnap.exists()) {
      return { ok: false, error: 'An account with this email already exists. Please sign in instead.' };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
    const localCache = readLocalAccountsCache();
    if (localCache[docId]) {
      return { ok: false, error: 'An account with this email already exists. Please sign in instead.' };
    }
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(params.password, salt);
  const nowSim = getSimulatedTime();

  // Zero EVERY balance for the brand-new user
  zeroAllBalancesForNewAccount();
  const walletSnapshot = collectCurrentWalletSnapshot();

  const profile: LifeProfileData = {
    email,
    platform: params.platform,
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`.trim(),
    dob,
    age,
    passwordHash,
    passwordSalt: salt,
    primaryPhoneNumber: generateNigerianPhoneNumber(),
    secondaryPhoneNumber: null,
    secondaryCountryName: null,
    hunger: 100,
    hungrySinceMs: null,
    hungryNotifiedForZero: false,
    lastHealthTickMs: nowSim,
    lastMalariaRollMs: nowSim,
    healthStatus: 'healthy',
    sickReason: null,
    activeTreatment: null,
    createdAt: nowSim,
    updatedAt: nowSim,
    fridgeItems: [],
    medicineItems: [],
    walletSnapshot,
  };

  try {
    await setDoc(doc(db, LIFE_PROFILES_COLLECTION, docId), profile);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  applyProfileIdentityToOs(profile);
  emitFoodoraStateChange();

  // Welcome email for the new account
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: email.endsWith('@icloud.com') ? 'iCloud Mail' : 'Google Account',
        senderEmail: email.endsWith('@icloud.com') ? 'noreply@icloud.com' : 'no-reply@accounts.google.com',
        toName: profile.fullName,
        toEmail: profile.email,
        subject: `Welcome to your new account, ${firstName}!`,
        preview: `Your profile (${profile.email}) has been created and synced.`,
        body: `Hi ${profile.fullName},\n\nWelcome! Your profile is active and safely backed up under ${profile.email}.\n\n• Age: ${age} years old\n• Starting Balances: ₦0.00 across MoniPay, Polynational, BTCgo & all wallets\n• Tip: Visit Foodora Health to order meals and store them in your Refrigerator so your hunger bar stays healthy!\n\nBest regards,\nAccount Services`,
      },
    })
  );

  return { ok: true, profile };
}

export async function loginLifeAccount(params: {
  email: string;
  password: string;
  platform: 'android' | 'ios';
}): Promise<{ ok: boolean; error?: string; profile?: LifeProfileData }> {
  const email = params.email.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (!params.password) {
    return { ok: false, error: 'Please enter your password.' };
  }

  // Persist current account before switching
  const prev = readActiveLifeProfile();
  if (prev && normalizeEmailKey(prev.email) !== normalizeEmailKey(email)) {
    await syncActiveProfileToFirebaseNow();
  }

  const docId = normalizeEmailKey(email);
  const path = `${LIFE_PROFILES_COLLECTION}/${docId}`;

  let found: LifeProfileData | null = null;
  try {
    const snap = await getDoc(doc(db, LIFE_PROFILES_COLLECTION, docId));
    if (snap.exists()) {
      found = snap.data() as LifeProfileData;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (!found) {
    const localCache = readLocalAccountsCache();
    if (localCache[docId]) found = localCache[docId];
  }

  if (!found) {
    return { ok: false, error: 'No account found with this email. Please create an account first.' };
  }

  const computedHash = await hashPassword(params.password, found.passwordSalt || '');
  if (computedHash !== found.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  // Recompute age cleanly from DOB on login
  const refreshed: LifeProfileData = {
    ...found,
    age: computeAgeFromDob(found.dob),
    lastHealthTickMs: found.lastHealthTickMs || getSimulatedTime(),
  };

  applyProfileWalletSnapshot(refreshed);
  applyProfileIdentityToOs(refreshed);
  emitFoodoraStateChange();

  return { ok: true, profile: refreshed };
}

export async function signOutLifeAccount(): Promise<void> {
  await syncActiveProfileToFirebaseNow();
  try {
    localStorage.removeItem(LIFE_ACTIVE_EMAIL_KEY);
    localStorage.removeItem(LIFE_ACTIVE_PROFILE_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(LIFE_AUTH_GATE_OPEN_EVENT));
}

function dispatchOsNotification(title: string, body: string, nowSim: number): void {
  const nowFormatted = new Date(nowSim).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  pushSystemNotification({
    title,
    messagePreview: body,
    timestamp: nowFormatted,
  });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: { title, body, alreadyPersisted: true },
    })
  );
}

/**
 * Hunger & Health lifecycle tick invoked by the OS background scheduler.
 * - Hunger decreases smoothly over simulated time (~4 points / simulated hour -> 0 in ~25 hrs).
 * - When hunger hits 0: sends a notification that you are getting hungry and tracks hungrySinceMs.
 * - Staying at 0 hunger for up to 4 simulated hours can make the user sick (needs Antibiotics).
 * - Occasionally once in a while user can come down with malaria (needs Malaria drugs).
 * - Active medication treatment cures automatically when endsAtMs is reached.
 */
export function tickUserHealthLifecycle(nowSim: number): LifeProfileData | null {
  const profile = readActiveLifeProfile();
  if (!profile) return null;

  const lastTick = Number(profile.lastHealthTickMs) || nowSim;
  const elapsedMs = nowSim - lastTick;
  if (elapsedMs < 30_000) return profile;

  let changed = false;
  let shouldSyncCloud = false;
  const next: LifeProfileData = { ...profile };

  // 1. Progress active treatment first
  if (next.activeTreatment && nowSim >= next.activeTreatment.endsAtMs) {
    const curedCondition = next.activeTreatment.targetCondition;
    const drugName = next.activeTreatment.drugName;
    next.healthStatus = 'healthy';
    next.sickReason = null;
    next.activeTreatment = null;
    changed = true;
    shouldSyncCloud = true;
    dispatchOsNotification(
      'Health Recovered',
      `Your ${drugName} finished working — you're cured from ${curedCondition === 'malaria' ? 'Malaria' : 'sickness'}!`,
      nowSim
    );
  }

  // 2. Hunger bar decay (~4.16 points per simulated hour -> 100 -> 0 in ~24 simulated hours)
  const elapsedHours = elapsedMs / 3_600_000;
  const decayRatePerHour = next.healthStatus !== 'healthy' ? 5.2 : 4.16;
  const prevHunger = typeof next.hunger === 'number' ? next.hunger : 100;
  const updatedHunger = Math.max(0, Number((prevHunger - elapsedHours * decayRatePerHour).toFixed(2)));

  if (Math.abs(updatedHunger - prevHunger) >= 0.1 || (updatedHunger === 0 && prevHunger > 0)) {
    next.hunger = updatedHunger;
    changed = true;
  }

  // 3. Zero-hunger warning & 4-hour starvation sickness check
  if (next.hunger <= 0) {
    if (!next.hungrySinceMs) {
      next.hungrySinceMs = nowSim;
      changed = true;
    }
    if (!next.hungryNotifiedForZero) {
      next.hungryNotifiedForZero = true;
      changed = true;
      shouldSyncCloud = true;
      dispatchOsNotification(
        "You're Getting Hungry!",
        'Your hunger bar hit 0%. Eat from your Refrigerator or order food on Foodora Health to avoid getting sick.',
        nowSim
      );
    }
    const hungryDurationMs = nowSim - (next.hungrySinceMs || nowSim);
    if (hungryDurationMs >= 4 * 3_600_000 && next.healthStatus === 'healthy') {
      next.healthStatus = 'sick';
      next.sickReason = 'Poor feeding (stayed hungry for over 4 hours)';
      changed = true;
      shouldSyncCloud = true;
      dispatchOsNotification(
        'Health Alert: You Fell Sick',
        'You stayed hungry for 4 hours and fell sick. Buy Antibiotics in Foodora Health to recover.',
        nowSim
      );
    }
  } else {
    if (next.hungrySinceMs !== null || next.hungryNotifiedForZero) {
      next.hungrySinceMs = null;
      next.hungryNotifiedForZero = false;
      changed = true;
    }
  }

  // 4. Occasional random Malaria check (once every 6 simulated hours when healthy)
  const lastMalariaRoll = Number(next.lastMalariaRollMs) || nowSim;
  if (nowSim - lastMalariaRoll >= 6 * 3_600_000) {
    next.lastMalariaRollMs = nowSim;
    changed = true;
    if (next.healthStatus === 'healthy' && Math.random() < 0.08) {
      next.healthStatus = 'malaria';
      next.sickReason = 'Mosquito-borne Malaria infection';
      shouldSyncCloud = true;
      dispatchOsNotification(
        'Health Alert: Malaria',
        "You're down with Malaria! Buy Malaria drugs (₦1,500 – ₦6,500) on Foodora Health — pricier cures faster.",
        nowSim
      );
    }
  }

  // 4b. Shelter check: if user doesn't stay in a house, hotel, or apartment for at least 2 days, fall sick
  const hasShelter = Boolean(
    (next.currentHotelLodging && next.currentHotelLodging.trim().length > 0) ||
    (Array.isArray(next.sharedResidences) && next.sharedResidences.length > 0) ||
    (() => {
      try {
        return localStorage.getItem('havenstone_has_active_home_v1') === '1';
      } catch {
        return false;
      }
    })()
  );
  if (hasShelter) {
    if (next.homelessSinceMs) {
      next.homelessSinceMs = null;
      changed = true;
    }
  } else {
    if (!next.homelessSinceMs) {
      next.homelessSinceMs = nowSim;
      changed = true;
    } else if (nowSim - next.homelessSinceMs >= 2 * 24 * 3_600_000 && next.healthStatus === 'healthy') {
      next.healthStatus = 'sick';
      next.sickReason = 'No shelter (stayed without a house, hotel, or apartment for 2 days)';
      changed = true;
      shouldSyncCloud = true;
      dispatchOsNotification(
        'Health Alert: You Fell Sick',
        'You stayed without a house, hotel, or apartment for 2 days and fell sick. Book shelter on Havenstone and buy Antibiotics on Foodora Health.',
        nowSim
      );
    }
  }

  next.lastHealthTickMs = nowSim;
  if (changed) {
    saveActiveProfileLocally(next);
    if (shouldSyncCloud) {
      scheduleSyncProfileToFirebase(1200);
    }
  }
  return next;
}

export function eatFoodFromRefrigerator(foodId: string): { ok: boolean; error?: string; restored?: number; hunger?: number } {
  const profile = readActiveLifeProfile();
  if (!profile) return { ok: false, error: 'No active profile.' };

  const fridge = readFoodoraFridge();
  const idx = fridge.findIndex((i) => i.id === foodId);
  if (idx === -1 || fridge[idx].quantity <= 0) {
    return { ok: false, error: 'Food item is out of stock.' };
  }

  const food = fridge[idx];
  const nextFridge = [...fridge];
  if (food.quantity <= 1) {
    nextFridge.splice(idx, 1);
  } else {
    nextFridge[idx] = { ...food, quantity: food.quantity - 1 };
  }
  writeFoodoraFridge(nextFridge);

  const prevHunger = typeof profile.hunger === 'number' ? profile.hunger : 0;
  const newHunger = Math.min(100, Math.round((prevHunger + food.energy) * 10) / 10);
  const nowSim = getSimulatedTime();

  const updated: LifeProfileData = {
    ...profile,
    hunger: newHunger,
    hungrySinceMs: newHunger > 0 ? null : profile.hungrySinceMs,
    hungryNotifiedForZero: newHunger > 0 ? false : profile.hungryNotifiedForZero,
    lastHealthTickMs: nowSim,
    fridgeItems: nextFridge,
    updatedAt: nowSim,
  };
  saveActiveProfileLocally(updated);
  scheduleSyncProfileToFirebase(1000);

  return { ok: true, restored: food.energy, hunger: newHunger };
}

export function takeMedicineFromCabinet(drugId: string): { ok: boolean; error?: string; treatment?: ActiveTreatment } {
  const profile = readActiveLifeProfile();
  if (!profile) return { ok: false, error: 'No active profile.' };

  const meds = readFoodoraMedicines();
  const idx = meds.findIndex((m) => m.id === drugId);
  if (idx === -1 || meds[idx].quantity <= 0) {
    return { ok: false, error: 'Medicine not in stock.' };
  }
  const med = meds[idx];

  if (med.kind === 'malaria' && profile.healthStatus !== 'malaria') {
    return { ok: false, error: 'You do not currently have Malaria.' };
  }
  if (med.kind === 'antibiotic' && profile.healthStatus !== 'sick') {
    return { ok: false, error: 'Antibiotics are for sickness caused by poor feeding.' };
  }

  const nextMeds = [...meds];
  if (med.quantity <= 1) {
    nextMeds.splice(idx, 1);
  } else {
    nextMeds[idx] = { ...med, quantity: med.quantity - 1 };
  }
  writeFoodoraMedicines(nextMeds);

  const nowSim = getSimulatedTime();
  const treatment: ActiveTreatment = {
    drugId: med.id,
    drugName: med.name,
    brand: med.brand,
    targetCondition: med.kind === 'malaria' ? 'malaria' : 'sick',
    startedAtMs: nowSim,
    endsAtMs: nowSim + med.cureDurationMs,
  };

  const updated: LifeProfileData = {
    ...profile,
    activeTreatment: treatment,
    medicineItems: nextMeds,
    updatedAt: nowSim,
  };
  saveActiveProfileLocally(updated);
  scheduleSyncProfileToFirebase(1000);

  dispatchOsNotification(
    'Treatment Started',
    `Taking ${med.brand}. Expected full recovery in ${med.cureLabel.replace('Cures in ', '')}.`,
    nowSim
  );

  return { ok: true, treatment };
}

export function formatRemainingDuration(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalMins = Math.ceil(clamped / 60_000);
  if (totalMins < 60) return `${totalMins}m`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function getDevicePhoneNumbers(): {
  primary: string;
  secondary: string | null;
  secondaryCountry: string | null;
  all: string[];
} {
  let active = readActiveLifeProfile();
  let primary = active?.primaryPhoneNumber || localStorage.getItem('device_primary_phone_v1') || '';
  if (!primary) {
    primary = generateNigerianPhoneNumber();
    try {
      localStorage.setItem('device_primary_phone_v1', primary);
    } catch {
      // ignore
    }
    if (active) {
      active = { ...active, primaryPhoneNumber: primary, updatedAt: getSimulatedTime() };
      saveActiveProfileLocally(active);
      scheduleSyncProfileToFirebase(1200);
    }
  }
  const devKey = getActiveDeviceSlotKey();
  const byDev = active?.secondaryPhonesByDevice?.[devKey];
  const secondary =
    byDev?.number ||
    localStorage.getItem(`device_secondary_phone_v2_${devKey}`) ||
    null;
  const secondaryCountry = byDev?.countryName || null;
  const all = secondary ? [primary, secondary] : [primary];
  return { primary, secondary, secondaryCountry, all };
}

export function setSecondaryDevicePhone(number: string, countryName: string): void {
  const devKey = getActiveDeviceSlotKey();
  try {
    localStorage.setItem(`device_secondary_phone_v2_${devKey}`, number);
  } catch {
    // ignore
  }
  const active = readActiveLifeProfile();
  if (active) {
    const prevMap = active.secondaryPhonesByDevice ? { ...active.secondaryPhonesByDevice } : {};
    prevMap[devKey] = { number, countryName };
    const updated: LifeProfileData = {
      ...active,
      primaryPhoneNumber: active.primaryPhoneNumber || localStorage.getItem('device_primary_phone_v1') || generateNigerianPhoneNumber(),
      secondaryPhonesByDevice: prevMap,
      updatedAt: getSimulatedTime(),
    };
    saveActiveProfileLocally(updated);
    scheduleSyncProfileToFirebase(600);
  }
  window.dispatchEvent(new Event(PHONE_NUMBERS_UPDATED_EVENT));
}

export function deleteSecondaryDevicePhone(): void {
  const devKey = getActiveDeviceSlotKey();
  try {
    localStorage.removeItem(`device_secondary_phone_v2_${devKey}`);
  } catch {
    // ignore
  }
  const active = readActiveLifeProfile();
  if (active) {
    const prevMap = active.secondaryPhonesByDevice ? { ...active.secondaryPhonesByDevice } : {};
    delete prevMap[devKey];
    const updated: LifeProfileData = {
      ...active,
      secondaryPhonesByDevice: prevMap,
      updatedAt: getSimulatedTime(),
    };
    saveActiveProfileLocally(updated);
    scheduleSyncProfileToFirebase(600);
  }
  window.dispatchEvent(new Event(PHONE_NUMBERS_UPDATED_EVENT));
}

export function normalizePhoneNumber(input: string, defaultCountryCode = '1'): string {
  // Strip everything except digits (spaces, dashes, parentheses, +, etc.)
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 10 && defaultCountryCode) {
    const cleanCc = String(defaultCountryCode).replace(/\D/g, '');
    digits = cleanCc + digits;
  }
  return digits;
}

export interface MatchedOwnedDevice {
  id: string;
  whatsappNumber: string;
  displayPhone: string;
  countryName: string | null;
}

const SECONDARY_COUNTRY_DIAL_MAP: Record<string, string> = {
  'united states': '1',
  usa: '1',
  us: '1',
  canada: '1',
  'united kingdom': '44',
  uk: '44',
  nigeria: '234',
  germany: '49',
  france: '33',
  australia: '61',
  india: '91',
  brazil: '55',
  mexico: '52',
  'south africa': '27',
  ghana: '233',
  kenya: '254',
  italy: '39',
  spain: '34',
  netherlands: '31',
  japan: '81',
  china: '86',
  uae: '971',
  'united arab emirates': '971',
  ireland: '353',
  sweden: '46',
  norway: '47',
  switzerland: '41',
  singapore: '65',
  philippines: '63',
};

function getDialDigitsForCountry(countryName?: string | null, fallback = '1'): string {
  if (!countryName) return fallback;
  return SECONDARY_COUNTRY_DIAL_MAP[countryName.trim().toLowerCase()] || fallback;
}

export function findDeviceByWhatsApp(
  rawNumber: string,
  defaultCountryCode = '1'
): MatchedOwnedDevice | null {
  const cc = String(defaultCountryCode || '1').replace(/\D/g, '') || '1';
  const target = normalizePhoneNumber(rawNumber, cc);
  if (target.length < 7) return null;

  const active = readActiveLifeProfile();
  const activeDevKey = getActiveDeviceSlotKey();

  // 1. Check permanent primary phone (Nigerian number shared across owned devices)
  let primary = '';
  try {
    primary = active?.primaryPhoneNumber || localStorage.getItem('device_primary_phone_v1') || '';
  } catch {
    primary = active?.primaryPhoneNumber || '';
  }
  if (primary) {
    const primaryNorm = normalizePhoneNumber(primary, '234');
    const primaryNormDefault = normalizePhoneNumber(primary, cc);
    if (primaryNorm === target || primaryNormDefault === target) {
      return {
        id: activeDevKey,
        whatsappNumber: primaryNorm,
        displayPhone: primary,
        countryName: 'Nigeria',
      };
    }
  }

  // 2. Check all per-device secondary numbers registered on the active profile
  const byDevMap = active?.secondaryPhonesByDevice || {};
  for (const [devId, entry] of Object.entries(byDevMap)) {
    if (!entry?.number) continue;
    const entryCc = getDialDigitsForCountry(entry.countryName, cc);
    const entryNorm = normalizePhoneNumber(entry.number, entryCc);
    const entryRawDigits = entry.number.replace(/\D/g, '');
    if (entryNorm === target || (entryRawDigits.length >= 7 && entryRawDigits === target)) {
      return {
        id: devId,
        whatsappNumber: entryNorm,
        displayPhone: entry.number,
        countryName: entry.countryName || null,
      };
    }
  }

  // 3. Fallback scan of all localStorage secondary slots across devices
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('device_secondary_phone_v2_')) continue;
      const devId = k.slice('device_secondary_phone_v2_'.length);
      const val = localStorage.getItem(k);
      if (!val) continue;
      const entryCc = getDialDigitsForCountry(byDevMap[devId]?.countryName, cc);
      const valNorm = normalizePhoneNumber(val, entryCc);
      const valDigits = val.replace(/\D/g, '');
      const valNormDefault = normalizePhoneNumber(val, cc);
      if (
        valNorm === target ||
        valNormDefault === target ||
        (valDigits.length >= 7 && valDigits === target)
      ) {
        return {
          id: devId,
          whatsappNumber: valNorm,
          displayPhone: val,
          countryName: byDevMap[devId]?.countryName || null,
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export function setProfileHotelLodging(hotelName: string | null): void {
  const active = readActiveLifeProfile();
  if (!active) return;
  const updated: LifeProfileData = {
    ...active,
    currentHotelLodging: hotelName ? hotelName.trim() : null,
    updatedAt: getSimulatedTime(),
  };
  saveActiveProfileLocally(updated);
  scheduleSyncProfileToFirebase(800);
}

export function setProfileSharedResidences(entries: SharedResidenceEntry[]): void {
  const active = readActiveLifeProfile();
  if (!active) return;
  const safe = Array.isArray(entries) ? entries : [];
  const updated: LifeProfileData = {
    ...active,
    sharedResidences: safe,
    updatedAt: getSimulatedTime(),
  };
  saveActiveProfileLocally(updated);
  scheduleSyncProfileToFirebase(800);
}

/**
 * Watches MoniPay, Polynational, BTCgo, GoBet & wallet keys so ANY progress
 * made by the user is automatically saved to Firestore under their email.
 */
let autoSyncStarted = false;
let lastWalletDigest = '';
export function startWalletCloudAutoSync(): () => void {
  if (autoSyncStarted) return () => {};
  autoSyncStarted = true;

  const checkAndSync = () => {
    const active = readActiveLifeProfile();
    if (!active || !active.email) return;
    const snap = collectCurrentWalletSnapshot();
    const digest = JSON.stringify({
      m: snap.monipayBalance,
      mt: snap.monipayTransactions?.length || 0,
      ml: snap.monipayLoans?.length || 0,
      ms: snap.monipaySavings || 0,
      p: snap.polynationalWallets,
      pt: snap.polynationalTransactions?.length || 0,
      b: snap.btcgoBtcBalance,
      bt: snap.btcgoTransactions?.length || 0,
      g: snap.gobetBalance,
      gt: snap.gobetTransactions?.length || 0,
      c: snap.cardcosmicNairaBalance,
      e: snap.everythingfbWalletNgn || 0,
      ad: snap.metaSuiteAdBalance || 0,
    });
    if (digest !== lastWalletDigest) {
      const hadPrev = lastWalletDigest !== '';
      lastWalletDigest = digest;
      if (hadPrev) {
        scheduleSyncProfileToFirebase(1200);
      }
    }
  };

  checkAndSync();
  const interval = window.setInterval(checkAndSync, 8000);
  const trigger = () => scheduleSyncProfileToFirebase(900);
  window.addEventListener('monipay_external_update', trigger);
  window.addEventListener('polynational_external_update', trigger);
  window.addEventListener('btcgo_external_update', trigger);
  window.addEventListener(LIFE_PROFILE_SYNC_EVENT, trigger);
  window.addEventListener('pagehide', () => {
    void syncActiveProfileToFirebaseNow();
  });

  return () => {
    autoSyncStarted = false;
    window.clearInterval(interval);
    window.removeEventListener('monipay_external_update', trigger);
    window.removeEventListener('polynational_external_update', trigger);
    window.removeEventListener('btcgo_external_update', trigger);
    window.removeEventListener(LIFE_PROFILE_SYNC_EVENT, trigger);
  };
}


