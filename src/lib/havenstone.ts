import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';
import {
  SharedResidenceEntry,
  readActiveLifeProfile,
  setProfileHotelLodging,
  setProfileSharedResidences,
} from './lifeProfile';

export const HAVENSTONE_LISTINGS_COLLECTION = 'havenstone_listings';
export const HAVENSTONE_USERS_COLLECTION = 'havenstone_users';
export const HAVENSTONE_BOOKINGS_COLLECTION = 'havenstone_bookings';
export const HAVENSTONE_PORTFOLIO_COLLECTION = 'havenstone_portfolio';

export const HAVENSTONE_MAX_IMAGES = 10;
export const HAVENSTONE_CHECKOUT_KEY = 'havenstone_checkout_session_v1';
export const HAVENSTONE_CONSUMED_TX_KEY = 'havenstone_consumed_monipay_tx_v1';
export const HAVENSTONE_THEME_KEY = 'havenstone_theme_v1';
export const HAVENSTONE_PROFILE_NUM_KEY = 'havenstone_profile_number_v1';
export const HAVENSTONE_OPEN_RENEW_EVENT = 'havenstone_open_renew_hotel';
export const HAVENSTONE_BANK_NAME = 'GTB Bank';
export const HAVENSTONE_ACCOUNT_NAME = 'Havenstone PLC';
export const HAVENSTONE_EVICT_WARN_BEFORE_MS = 2 * 60 * 60 * 1000; // 2 hours before eviction

export const HAVENSTONE_AMENITIES = [
  'Swimming Pool',
  'Private Gym',
  'Home Theater',
  'Rooftop Terrace',
  'Private Balcony',
  'Walk-in Closet',
  'Jacuzzi / Hot Tub',
  'Smart Home Automation',
  'Home Office',
  'Private Garden',
  'Outdoor Kitchen',
  'Wine Cellar',
  'Fireplace',
  'Sauna',
  'Steam Room',
  'Game Room',
  'Indoor Cinema',
  'Private Elevator',
  'Solar Power System',
  'EV Charging Station',
  'Central Air Conditioning',
  'Underfloor Heating',
  'Backup Generator',
] as const;

export type HavenstoneAmenityName = (typeof HAVENSTONE_AMENITIES)[number];
export type HavenstoneCategory = 'hotel' | 'apartment' | 'house';
export type HavenstoneHotelType = 'standard' | 'suite';
export type HavenstoneThemeId = 'emerald' | 'light' | 'obsidian' | 'slate';

export interface HavenstoneAmenityEntry {
  name: string;
  count: number;
}

export interface HavenstoneListing {
  id: string;
  name: string; // Hotel name when category === 'hotel'
  category: HavenstoneCategory;
  priceNgn: number; // per day (hotel), per month (apartment), sale price (house)
  // Hotel fields
  hotelType?: HavenstoneHotelType;
  suiteRooms?: number; // number of rooms if suite
  roomsAvailable?: number; // rooms available for booking
  roomServiceEnabled?: boolean; // complimentary Foodora room service when true
  // Apartment & House fields
  bedrooms?: number;
  bathrooms?: number;
  amenities?: HavenstoneAmenityEntry[];
  // Shared
  description: string;
  images: string[]; // up to 10 compressed data URLs
  createdAt: number;
  updatedAt: number;
}

export interface HavenstoneUser {
  profileNumber: string; // Permanent 9-digit number across all devices
  email: string;
  fullName: string;
  theme?: HavenstoneThemeId;
  currentHotelLodging?: string | null;
  sharedResidences?: SharedResidenceEntry[];
  createdAt: number;
  updatedAt: number;
}

export interface HavenstoneGuest {
  profileNumber: string;
  fullName: string;
}

export interface HavenstoneBooking {
  id: string;
  listingId: string;
  listingName: string;
  category: 'hotel' | 'apartment';
  ownerProfileNumber: string;
  ownerEmail: string;
  ownerName: string;
  guests: HavenstoneGuest[]; // includes owner + extras
  days?: number; // hotel only
  totalPaidNgn: number;
  monthlyPriceNgn?: number; // apartment only
  gtbAccountNumber: string;
  monipayTxId: string;
  status: 'active' | 'evicted' | 'terminated';
  checkInAt: number;
  expiresAt?: number; // hotel only
  warn2hSent?: boolean;
  evictedMailSent?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface HavenstonePortfolioItem {
  id: string;
  listingId: string;
  listingName: string;
  pricePaidNgn: number;
  bedrooms?: number;
  bathrooms?: number;
  amenities?: HavenstoneAmenityEntry[];
  image?: string;
  ownerProfileNumber: string;
  ownerEmail: string;
  ownerName: string;
  occupants: HavenstoneGuest[]; // added directly AFTER purchase
  gtbAccountNumber: string;
  monipayTxId: string;
  purchasedAt: number;
  updatedAt: number;
}

export interface HavenstoneCheckoutSession {
  listingId: string;
  listingName: string;
  category: HavenstoneCategory;
  unitPriceNgn: number;
  step: 'days' | 'people' | 'pay';
  days: number;
  peopleCount: number;
  extraProfileInputs: string[];
  extraGuests: HavenstoneGuest[];
  totalAmountNgn: number;
  gtbAccountNumber: string;
  createdAt: number;
  isRenewal?: boolean;
  previousBookingId?: string;
}

export interface HavenstoneThemeSpec {
  id: HavenstoneThemeId;
  name: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  isDark: boolean;
}

export const HAVENSTONE_THEMES: HavenstoneThemeSpec[] = [
  {
    id: 'emerald',
    name: 'Havenstone Emerald',
    bg: '#0c231c',
    surface: '#13352b',
    surfaceAlt: '#194337',
    border: 'rgba(213, 195, 146, 0.2)',
    text: '#f8f6f0',
    muted: '#b9c9c2',
    accent: '#d5c392',
    accentText: '#112c24',
    isDark: true,
  },
  {
    id: 'light',
    name: 'Architectural White',
    bg: '#f5f6f4',
    surface: '#ffffff',
    surfaceAlt: '#ecf0ec',
    border: 'rgba(17, 50, 41, 0.12)',
    text: '#10261f',
    muted: '#556862',
    accent: '#113229',
    accentText: '#f5eed8',
    isDark: false,
  },
  {
    id: 'obsidian',
    name: 'Obsidian Gold',
    bg: '#0b0c0e',
    surface: '#14161a',
    surfaceAlt: '#1e2127',
    border: 'rgba(213, 195, 146, 0.22)',
    text: '#f5f5f4',
    muted: '#9ca3af',
    accent: '#d4af37',
    accentText: '#111214',
    isDark: true,
  },
  {
    id: 'slate',
    name: 'Slate Mist',
    bg: '#0f172a',
    surface: '#17233a',
    surfaceAlt: '#20304d',
    border: 'rgba(148, 163, 184, 0.2)',
    text: '#f8fafc',
    muted: '#a4b5cc',
    accent: '#c8d6a8',
    accentText: '#0f172a',
    isDark: true,
  },
];

export function getHavenstoneTheme(id?: HavenstoneThemeId | string | null): HavenstoneThemeSpec {
  const chosen = id || getSavedHavenstoneThemeId();
  return HAVENSTONE_THEMES.find((t) => t.id === chosen) || HAVENSTONE_THEMES[0];
}

export function getSavedHavenstoneThemeId(): HavenstoneThemeId {
  try {
    const raw = localStorage.getItem(HAVENSTONE_THEME_KEY);
    if (raw && HAVENSTONE_THEMES.some((t) => t.id === raw)) return raw as HavenstoneThemeId;
  } catch {}
  return 'emerald';
}

export function saveHavenstoneThemeId(id: HavenstoneThemeId): void {
  try {
    localStorage.setItem(HAVENSTONE_THEME_KEY, id);
  } catch {}
}

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₦${Math.round(safe).toLocaleString('en-NG')}`;
}

export function generateGtbAccountNumber(): string {
  return `01${Math.floor(10000000 + Math.random() * 89999999)}`;
}

export function generate9DigitProfileNumber(): string {
  return String(Math.floor(100000000 + Math.random() * 899999999));
}

function logHsWarn(op: string, path: string, err: unknown) {
  console.warn('Havenstone Firestore Warning:', {
    op,
    path,
    error: err instanceof Error ? err.message : String(err),
    uid: auth.currentUser?.uid,
  });
}

function sendHavenstoneMail(subject: string, preview: string, body: string, actionLabel?: string, renewListingId?: string) {
  const now = getSimulatedTime();
  const timeStr = new Date(now).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Havenstone & Hotels',
        senderEmail: 'concierge@havenstone.ng',
        subject,
        preview,
        time: timeStr,
        body: actionLabel && renewListingId
          ? `${body}\n\n[Renew Stay Link: havenstone://renew/${renewListingId}]`
          : body,
      },
    })
  );
  pushSystemNotification({
    title: 'Havenstone & Hotels',
    messagePreview: preview,
    timestamp: timeStr,
  });
}

/**
 * Compresses an uploaded image file so up to 10 photos fit safely under Firestore's 1MB doc limit.
 */
export async function readHavenstoneImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) return reject(new Error('Empty image data.'));
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxSide = 640;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w >= h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, w);
        canvas.height = Math.max(1, h);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable.'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.62));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================
// USER PROFILE NUMBER (Permanent 9-digit across all devices)
// ============================================================

export function getCachedHavenstoneProfileNumber(): string | null {
  try {
    const v = localStorage.getItem(HAVENSTONE_PROFILE_NUM_KEY);
    return v && /^\d{9}$/.test(v) ? v : null;
  } catch {
    return null;
  }
}

export async function ensureHavenstoneUserForActiveProfile(): Promise<HavenstoneUser | null> {
  const life = readActiveLifeProfile();
  if (!life || !life.email) return null;
  const emailLower = life.email.trim().toLowerCase();

  try {
    const q = query(
      collection(db, HAVENSTONE_USERS_COLLECTION),
      where('email', '==', emailLower),
      limit(1)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const existing = snap.docs[0].data() as HavenstoneUser;
      try {
        localStorage.setItem(HAVENSTONE_PROFILE_NUM_KEY, existing.profileNumber);
      } catch {}
      // Keep lifeProfile lodging & shared residences in sync
      if (existing.currentHotelLodging !== undefined && existing.currentHotelLodging !== life.currentHotelLodging) {
        setProfileHotelLodging(existing.currentHotelLodging || null);
      }
      if (Array.isArray(existing.sharedResidences)) {
        const prevJson = JSON.stringify(life.sharedResidences || []);
        const nextJson = JSON.stringify(existing.sharedResidences);
        if (prevJson !== nextJson) {
          setProfileSharedResidences(existing.sharedResidences);
        }
      }
      return existing;
    }
  } catch (err) {
    logHsWarn('query-user', HAVENSTONE_USERS_COLLECTION, err);
  }

  // Create permanent 9-digit profile number for this email
  const cachedNum = getCachedHavenstoneProfileNumber();
  let profileNumber = cachedNum || generate9DigitProfileNumber();
  try {
    const check = await getDoc(doc(db, HAVENSTONE_USERS_COLLECTION, profileNumber));
    if (check.exists() && (check.data() as HavenstoneUser).email !== emailLower) {
      profileNumber = generate9DigitProfileNumber();
    }
  } catch {}

  const now = getSimulatedTime();
  const user: HavenstoneUser = {
    profileNumber,
    email: emailLower,
    fullName: life.fullName || `${life.firstName} ${life.lastName}`.trim() || emailLower,
    theme: getSavedHavenstoneThemeId(),
    currentHotelLodging: life.currentHotelLodging || null,
    sharedResidences: Array.isArray(life.sharedResidences) ? life.sharedResidences : [],
    createdAt: now,
    updatedAt: now,
  };

  try {
    await setDoc(doc(db, HAVENSTONE_USERS_COLLECTION, profileNumber), user, { merge: true });
    localStorage.setItem(HAVENSTONE_PROFILE_NUM_KEY, profileNumber);
  } catch (err) {
    logHsWarn('create-user', `${HAVENSTONE_USERS_COLLECTION}/${profileNumber}`, err);
  }
  return user;
}

export async function lookupHavenstoneUserByProfileNumber(profileNumber: string): Promise<HavenstoneUser | null> {
  const digits = profileNumber.replace(/\D/g, '').trim();
  if (digits.length !== 9) return null;
  try {
    const snap = await getDoc(doc(db, HAVENSTONE_USERS_COLLECTION, digits));
    if (snap.exists()) return snap.data() as HavenstoneUser;
    return null;
  } catch (err) {
    logHsWarn('lookup-user', `${HAVENSTONE_USERS_COLLECTION}/${digits}`, err);
    return null;
  }
}

export function subscribeToHavenstoneUserByProfileNumber(
  profileNumber: string,
  cb: (user: HavenstoneUser | null) => void
): () => void {
  const digits = (profileNumber || '').replace(/\D/g, '').trim();
  if (digits.length !== 9) return () => {};
  return onSnapshot(
    doc(db, HAVENSTONE_USERS_COLLECTION, digits),
    (snap) => {
      if (snap.exists()) {
        cb(snap.data() as HavenstoneUser);
      } else {
        cb(null);
      }
    },
    (err) => logHsWarn('sub-user-profile', `${HAVENSTONE_USERS_COLLECTION}/${digits}`, err)
  );
}

/**
 * Checks whether a target Havenstone user can be added to a hotel, apartment, or house.
 * Returns { ok: true } if eligible, or { ok: false, error } with the exact disclaimer message.
 */
export async function checkHavenstoneUserAvailability(
  targetUser: HavenstoneUser
): Promise<{ ok: boolean; error?: string }> {
  // 1. Already added (lodged/staying/living) by/with another user
  if (Array.isArray(targetUser.sharedResidences) && targetUser.sharedResidences.length > 0) {
    return {
      ok: false,
      error: "User found and already lodged or staying or livin' by/with another user",
    };
  }

  // 2. Currently lodged themselves in a hotel
  if (targetUser.currentHotelLodging && targetUser.currentHotelLodging.trim().length > 0) {
    return {
      ok: false,
      error: "User already lodged, rented or livin' in user's property",
    };
  }

  // 3. Check active owned hotel/apartment bookings
  try {
    const bq = query(
      collection(db, HAVENSTONE_BOOKINGS_COLLECTION),
      where('ownerProfileNumber', '==', targetUser.profileNumber),
      where('status', '==', 'active'),
      limit(1)
    );
    const bSnap = await getDocs(bq);
    if (!bSnap.empty) {
      return {
        ok: false,
        error: "User already lodged, rented or livin' in user's property",
      };
    }
  } catch (err) {
    logHsWarn('check-avail-bookings', HAVENSTONE_BOOKINGS_COLLECTION, err);
  }

  // 4. Check owned houses in portfolio
  try {
    const pq = query(
      collection(db, HAVENSTONE_PORTFOLIO_COLLECTION),
      where('ownerProfileNumber', '==', targetUser.profileNumber),
      limit(1)
    );
    const pSnap = await getDocs(pq);
    if (!pSnap.empty) {
      return {
        ok: false,
        error: "User already lodged, rented or livin' in user's property",
      };
    }
  } catch (err) {
    logHsWarn('check-avail-portfolio', HAVENSTONE_PORTFOLIO_COLLECTION, err);
  }

  return { ok: true };
}

export async function updateHavenstoneUserTheme(profileNumber: string, theme: HavenstoneThemeId): Promise<void> {
  saveHavenstoneThemeId(theme);
  if (!/^\d{9}$/.test(profileNumber)) return;
  try {
    await setDoc(
      doc(db, HAVENSTONE_USERS_COLLECTION, profileNumber),
      { theme, updatedAt: getSimulatedTime() },
      { merge: true }
    );
  } catch (err) {
    logHsWarn('update-theme', `${HAVENSTONE_USERS_COLLECTION}/${profileNumber}`, err);
  }
}

export async function addSharedResidenceToUser(
  profileNumber: string,
  entry: SharedResidenceEntry
): Promise<void> {
  const digits = profileNumber.replace(/\D/g, '').trim();
  if (digits.length !== 9) return;
  try {
    const ref = doc(db, HAVENSTONE_USERS_COLLECTION, digits);
    const snap = await getDoc(ref);
    const existing = snap.exists() ? ((snap.data() as HavenstoneUser).sharedResidences || []) : [];
    const next = [...existing.filter((e) => e.id !== entry.id), entry];
    await setDoc(
      ref,
      { sharedResidences: next, updatedAt: getSimulatedTime() },
      { merge: true }
    );
  } catch (err) {
    logHsWarn('add-shared-residence', `${HAVENSTONE_USERS_COLLECTION}/${digits}`, err);
  }
}

export async function removeSharedResidenceFromUser(
  profileNumber: string,
  entryId: string
): Promise<void> {
  const digits = profileNumber.replace(/\D/g, '').trim();
  if (digits.length !== 9) return;
  try {
    const ref = doc(db, HAVENSTONE_USERS_COLLECTION, digits);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const existing = (snap.data() as HavenstoneUser).sharedResidences || [];
    const next = existing.filter((e) => e.id !== entryId);
    if (next.length === existing.length) return;
    await setDoc(
      ref,
      { sharedResidences: next, updatedAt: getSimulatedTime() },
      { merge: true }
    );
  } catch (err) {
    logHsWarn('remove-shared-residence', `${HAVENSTONE_USERS_COLLECTION}/${digits}`, err);
  }
}

export function subscribeToMyHavenstoneResidenceByEmail(
  email: string,
  cb: (data: { currentHotelLodging: string | null; sharedResidences: SharedResidenceEntry[] }) => void
): () => void {
  const emailLower = (email || '').trim().toLowerCase();
  if (!emailLower) return () => {};
  const q = query(
    collection(db, HAVENSTONE_USERS_COLLECTION),
    where('email', '==', emailLower),
    limit(1)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return;
      const u = snap.docs[0].data() as HavenstoneUser;
      const lodging = u.currentHotelLodging || null;
      const shared = Array.isArray(u.sharedResidences) ? u.sharedResidences : [];
      try {
        localStorage.setItem(HAVENSTONE_PROFILE_NUM_KEY, u.profileNumber);
      } catch {}
      cb({ currentHotelLodging: lodging, sharedResidences: shared });
    },
    (err) => logHsWarn('sub-residence', HAVENSTONE_USERS_COLLECTION, err)
  );
}

// ============================================================
// LISTINGS (Admin upload -> live for all players)
// ============================================================

export function subscribeToHavenstoneListings(cb: (items: HavenstoneListing[]) => void): () => void {
  const q = query(collection(db, HAVENSTONE_LISTINGS_COLLECTION), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<HavenstoneListing, 'id'>) }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      cb(list);
    },
    (err) => {
      logHsWarn('sub-listings', HAVENSTONE_LISTINGS_COLLECTION, err);
    }
  );
}

export async function createHavenstoneListing(
  input: Omit<HavenstoneListing, 'id' | 'createdAt' | 'updatedAt'>
): Promise<HavenstoneListing> {
  const now = getSimulatedTime();
  const id = `hs_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const docData: HavenstoneListing = {
    ...input,
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    priceNgn: Math.max(0, Number(input.priceNgn) || 0),
    images: (input.images || []).slice(0, HAVENSTONE_MAX_IMAGES),
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, HAVENSTONE_LISTINGS_COLLECTION, id), docData);
  return docData;
}

export async function deleteHavenstoneListing(id: string): Promise<void> {
  await deleteDoc(doc(db, HAVENSTONE_LISTINGS_COLLECTION, id));
}

// ============================================================
// BOOKINGS & PORTFOLIO SUBSCRIPTIONS
// ============================================================

export function subscribeToMyHavenstoneBookings(
  ownerProfileNumber: string,
  cb: (list: HavenstoneBooking[]) => void
): () => void {
  const q = query(
    collection(db, HAVENSTONE_BOOKINGS_COLLECTION),
    where('ownerProfileNumber', '==', ownerProfileNumber),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<HavenstoneBooking, 'id'>) }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      cb(list);
    },
    (err) => logHsWarn('sub-bookings', HAVENSTONE_BOOKINGS_COLLECTION, err)
  );
}

export function subscribeToMyHavenstonePortfolio(
  ownerProfileNumber: string,
  cb: (list: HavenstonePortfolioItem[]) => void
): () => void {
  const q = query(
    collection(db, HAVENSTONE_PORTFOLIO_COLLECTION),
    where('ownerProfileNumber', '==', ownerProfileNumber),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<HavenstonePortfolioItem, 'id'>) }))
        .sort((a, b) => (b.purchasedAt || 0) - (a.purchasedAt || 0));
      cb(list);
    },
    (err) => logHsWarn('sub-portfolio', HAVENSTONE_PORTFOLIO_COLLECTION, err)
  );
}

// ============================================================
// PERSISTENT CHECKOUT SESSION & MONIPAY GTB VERIFICATION
// ============================================================

export function readHavenstoneCheckoutSession(): HavenstoneCheckoutSession | null {
  try {
    const raw = localStorage.getItem(HAVENSTONE_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && parsed.listingId ? parsed : null;
  } catch {
    return null;
  }
}

export function saveHavenstoneCheckoutSession(session: HavenstoneCheckoutSession | null): void {
  try {
    if (!session) localStorage.removeItem(HAVENSTONE_CHECKOUT_KEY);
    else localStorage.setItem(HAVENSTONE_CHECKOUT_KEY, JSON.stringify(session));
  } catch {}
}

function readConsumedTxIds(): Set<string> {
  try {
    const raw = localStorage.getItem(HAVENSTONE_CONSUMED_TX_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}

function markTxConsumed(txId: string): void {
  const set = readConsumedTxIds();
  set.add(txId);
  try {
    localStorage.setItem(HAVENSTONE_CONSUMED_TX_KEY, JSON.stringify(Array.from(set).slice(-200)));
  } catch {}
}

/**
 * Returns the active Havenstone checkout session if `acct` matches its generated GT Bank account number.
 */
export function isHavenstoneActiveAccountNumber(acct: string): HavenstoneCheckoutSession | null {
  const cleaned = String(acct || '').replace(/\D/g, '').trim();
  if (cleaned.length !== 10) return null;
  const session = readHavenstoneCheckoutSession();
  if (!session) return null;
  const target = String(session.gtbAccountNumber || '').replace(/\D/g, '').trim();
  return target && target === cleaned ? session : null;
}

/**
 * Finds an unconsumed MoniPay outbound transfer matching Havenstone PLC / GTB Bank / account number & exact amount.
 * Note: MoniPay persists outbound transfers with `type: 'outbound'`, `txType: 'Send'`, positive `amount`, and `accountNo`.
 */
export function findMatchingHavenstoneMoniPayTx(session: HavenstoneCheckoutSession): string | null {
  try {
    const raw = localStorage.getItem('monipay_transactions');
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return null;
    const consumed = readConsumedTxIds();
    const targetAcct = session.gtbAccountNumber.replace(/\D/g, '');
    const targetAmt = Math.round(session.totalAmountNgn);

    for (const tx of list) {
      if (!tx || !tx.id || consumed.has(String(tx.id))) continue;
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
      if (absAmt < targetAmt - 1 || absAmt > targetAmt + 10) continue;

      const txAcctDigits = String(
        tx.accountNo || tx.accountNumber || tx.recipientAccount || ''
      ).replace(/\D/g, '');
      const hay = `${tx.accountNo || ''} ${tx.accountNumber || ''} ${tx.recipientAccount || ''} ${tx.receiverName || ''} ${tx.recipientName || ''} ${tx.title || ''} ${tx.subtitle || ''} ${tx.bankName || ''}`.toLowerCase();
      const acctMatch = targetAcct && (txAcctDigits === targetAcct || hay.includes(targetAcct));
      const nameMatch = hay.includes('havenstone');
      if (acctMatch || nameMatch) {
        return String(tx.id);
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function finalizeHavenstonePayment(
  session: HavenstoneCheckoutSession,
  user: HavenstoneUser,
  listing: HavenstoneListing | null,
  txId: string
): Promise<{ ok: boolean; error?: string }> {
  const now = getSimulatedTime();
  markTxConsumed(txId);
  const ownerGuest: HavenstoneGuest = {
    profileNumber: user.profileNumber,
    fullName: user.fullName,
  };
  const allGuests = [ownerGuest, ...(session.extraGuests || [])];

  try {
    if (session.category === 'hotel') {
      const days = Math.max(1, session.days || 1);
      const expiresAt = now + days * 24 * 60 * 60 * 1000;
      const bookingId = `hsb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const booking: HavenstoneBooking = {
        id: bookingId,
        listingId: session.listingId,
        listingName: session.listingName,
        category: 'hotel',
        ownerProfileNumber: user.profileNumber,
        ownerEmail: user.email,
        ownerName: user.fullName,
        guests: allGuests,
        days,
        totalPaidNgn: session.totalAmountNgn,
        gtbAccountNumber: session.gtbAccountNumber,
        monipayTxId: txId,
        status: 'active',
        checkInAt: now,
        expiresAt,
        warn2hSent: false,
        evictedMailSent: false,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, HAVENSTONE_BOOKINGS_COLLECTION, bookingId), booking);

      // Decrement room availability
      try {
        if (listing && (listing.roomsAvailable ?? 0) > 0) {
          await updateDoc(doc(db, HAVENSTONE_LISTINGS_COLLECTION, session.listingId), {
            roomsAvailable: increment(-1),
            updatedAt: now,
          });
        }
      } catch {}

      // Update owner lodging status in cloud & main Profile
      const lodgingText = `Currently lodged in a hotel (${session.listingName})`;
      await setDoc(
        doc(db, HAVENSTONE_USERS_COLLECTION, user.profileNumber),
        { currentHotelLodging: lodgingText, updatedAt: now },
        { merge: true }
      );
      setProfileHotelLodging(lodgingText);

      // Update each added guest's profile status -> "Lodging with (owner name)"
      for (const g of session.extraGuests || []) {
        if (g.profileNumber && g.profileNumber !== user.profileNumber) {
          await addSharedResidenceToUser(g.profileNumber, {
            id: bookingId,
            type: 'hotel',
            text: `Lodging with ${user.fullName}`,
            ownerProfileNumber: user.profileNumber,
            ownerName: user.fullName,
          });
        }
      }

      const expStr = new Date(expiresAt).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
      sendHavenstoneMail(
        `Hotel Booking Confirmed — ${session.listingName}`,
        `Checked in for ${days} day${days > 1 ? 's' : ''}. Paid ${formatNaira(session.totalAmountNgn)}.`,
        `Dear ${user.fullName},\n\nYour stay at ${session.listingName} is confirmed!\n\n• Duration: ${days} day${days > 1 ? 's' : ''}\n• Check-out Due: ${expStr}\n• Guests (${allGuests.length}): ${allGuests.map((g) => `${g.fullName} (${g.profileNumber})`).join(', ')}\n• Amount Paid: ${formatNaira(session.totalAmountNgn)}\n• Bank: ${HAVENSTONE_BANK_NAME} (${HAVENSTONE_ACCOUNT_NAME})\n• Account: ${session.gtbAccountNumber}\n• Reference: ${txId}\n\nWe will send you a reminder 2 hours before check-out.`
      );
    } else if (session.category === 'apartment') {
      const bookingId = `hsr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const booking: HavenstoneBooking = {
        id: bookingId,
        listingId: session.listingId,
        listingName: session.listingName,
        category: 'apartment',
        ownerProfileNumber: user.profileNumber,
        ownerEmail: user.email,
        ownerName: user.fullName,
        guests: allGuests,
        totalPaidNgn: session.totalAmountNgn,
        monthlyPriceNgn: session.unitPriceNgn,
        gtbAccountNumber: session.gtbAccountNumber,
        monipayTxId: txId,
        status: 'active',
        checkInAt: now,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, HAVENSTONE_BOOKINGS_COLLECTION, bookingId), booking);

      // Update each added occupant's profile status -> "Stayin' at (owner name)'s place"
      for (const g of session.extraGuests || []) {
        if (g.profileNumber && g.profileNumber !== user.profileNumber) {
          await addSharedResidenceToUser(g.profileNumber, {
            id: bookingId,
            type: 'apartment',
            text: `Stayin' at ${user.fullName}'s place`,
            ownerProfileNumber: user.profileNumber,
            ownerName: user.fullName,
          });
        }
      }

      sendHavenstoneMail(
        `Apartment Lease Confirmed — ${session.listingName}`,
        `Monthly rent paid: ${formatNaira(session.totalAmountNgn)}.`,
        `Dear ${user.fullName},\n\nYour apartment rental at ${session.listingName} is now active!\n\n• Monthly Rent: ${formatNaira(session.unitPriceNgn)}\n• Occupants (${allGuests.length}): ${allGuests.map((g) => `${g.fullName} (${g.profileNumber})`).join(', ')}\n• Amount Paid: ${formatNaira(session.totalAmountNgn)}\n• Bank: ${HAVENSTONE_BANK_NAME} (${HAVENSTONE_ACCOUNT_NAME})\n• Reference: ${txId}\n\nManage or terminate your lease anytime in Havenstone → Rent.`
      );
    } else {
      // House purchase -> My Portfolio (occupants added directly after purchase!)
      const itemId = `hsp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const portfolioItem: HavenstonePortfolioItem = {
        id: itemId,
        listingId: session.listingId,
        listingName: session.listingName,
        pricePaidNgn: session.totalAmountNgn,
        bedrooms: listing?.bedrooms,
        bathrooms: listing?.bathrooms,
        amenities: listing?.amenities || [],
        image: listing?.images?.[0] || '',
        ownerProfileNumber: user.profileNumber,
        ownerEmail: user.email,
        ownerName: user.fullName,
        occupants: [ownerGuest],
        gtbAccountNumber: session.gtbAccountNumber,
        monipayTxId: txId,
        purchasedAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, HAVENSTONE_PORTFOLIO_COLLECTION, itemId), portfolioItem);

      sendHavenstoneMail(
        `Congratulations! Property Acquired — ${session.listingName}`,
        `Added to your Havenstone portfolio (${formatNaira(session.totalAmountNgn)}).`,
        `Dear ${user.fullName},\n\nCongratulations on purchasing ${session.listingName}!\n\n• Purchase Price: ${formatNaira(session.totalAmountNgn)}\n• Bank: ${HAVENSTONE_BANK_NAME} (${HAVENSTONE_ACCOUNT_NAME})\n• Reference: ${txId}\n\nYour property is now listed under Havenstone → My Portfolio. You can add co-occupants anytime using their 9-digit Profile Number.`
      );
    }

    saveHavenstoneCheckoutSession(null);
    return { ok: true };
  } catch (err) {
    logHsWarn('finalize-payment', HAVENSTONE_BOOKINGS_COLLECTION, err);
    return { ok: false, error: 'Could not confirm booking in cloud. Please try again.' };
  }
}

export async function terminateHavenstoneBooking(booking: HavenstoneBooking): Promise<void> {
  const now = getSimulatedTime();
  await updateDoc(doc(db, HAVENSTONE_BOOKINGS_COLLECTION, booking.id), {
    status: 'terminated',
    updatedAt: now,
  });
  // Clear shared residence status on all added guests / occupants
  for (const g of booking.guests || []) {
    if (g.profileNumber && g.profileNumber !== booking.ownerProfileNumber) {
      await removeSharedResidenceFromUser(g.profileNumber, booking.id);
    }
  }
  if (booking.category === 'hotel') {
    try {
      await updateDoc(doc(db, HAVENSTONE_LISTINGS_COLLECTION, booking.listingId), {
        roomsAvailable: increment(1),
        updatedAt: now,
      });
    } catch {}
    await setDoc(
      doc(db, HAVENSTONE_USERS_COLLECTION, booking.ownerProfileNumber),
      { currentHotelLodging: null, updatedAt: now },
      { merge: true }
    );
    setProfileHotelLodging(null);
  }
}

export async function updatePortfolioOccupants(
  itemId: string,
  occupants: HavenstoneGuest[]
): Promise<void> {
  await updateDoc(doc(db, HAVENSTONE_PORTFOLIO_COLLECTION, itemId), {
    occupants,
    updatedAt: getSimulatedTime(),
  });
}

/**
 * Checks active hotel bookings for:
 * - 2-hour pre-eviction renewal reminder email
 * - Automatic eviction once stay expires
 */
export async function checkHavenstoneHotelLifecycle(): Promise<void> {
  const life = readActiveLifeProfile();
  const profileNum = getCachedHavenstoneProfileNumber();
  if (!life || !profileNum) return;

  const now = getSimulatedTime();
  try {
    const q = query(
      collection(db, HAVENSTONE_BOOKINGS_COLLECTION),
      where('ownerProfileNumber', '==', profileNum),
      where('status', '==', 'active'),
      limit(30)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const b = { id: d.id, ...(d.data() as Omit<HavenstoneBooking, 'id'>) };
      if (b.category !== 'hotel' || !b.expiresAt) continue;

      const remaining = b.expiresAt - now;
      if (remaining > 0 && remaining <= HAVENSTONE_EVICT_WARN_BEFORE_MS && !b.warn2hSent) {
        await updateDoc(doc(db, HAVENSTONE_BOOKINGS_COLLECTION, b.id), {
          warn2hSent: true,
          updatedAt: now,
        });
        sendHavenstoneMail(
          `2 Hours Left: Renew your stay at ${b.listingName}`,
          'Your hotel stay expires in under 2 hours. Tap to renew.',
          `Dear ${b.ownerName},\n\nYour stay at ${b.listingName} ends in less than 2 hours.\n\nIf you wish to continue staying, open Havenstone & Hotels → Booked and tap Renew Stay to book again before check-out time, or you will be checked out automatically.`,
          'Renew Stay',
          b.listingId
        );
      } else if (remaining <= 0) {
        await updateDoc(doc(db, HAVENSTONE_BOOKINGS_COLLECTION, b.id), {
          status: 'evicted',
          evictedMailSent: true,
          warn2hSent: true,
          updatedAt: now,
        });
        try {
          await updateDoc(doc(db, HAVENSTONE_LISTINGS_COLLECTION, b.listingId), {
            roomsAvailable: increment(1),
            updatedAt: now,
          });
        } catch {}
        await setDoc(
          doc(db, HAVENSTONE_USERS_COLLECTION, profileNum),
          { currentHotelLodging: null, updatedAt: now },
          { merge: true }
        );
        setProfileHotelLodging(null);
        // Clear shared lodging status on all added guests
        for (const g of b.guests || []) {
          if (g.profileNumber && g.profileNumber !== b.ownerProfileNumber) {
            await removeSharedResidenceFromUser(g.profileNumber, b.id);
          }
        }
        sendHavenstoneMail(
          `Check-Out Complete — ${b.listingName}`,
          'Your hotel stay time elapsed and you have been checked out.',
          `Dear ${b.ownerName},\n\nYour stay duration at ${b.listingName} has elapsed and your booking has ended.\n\nThank you for staying with Havenstone & Hotels. You can book again anytime from the app.`
        );
      }
    }
  } catch (err) {
    logHsWarn('hotel-lifecycle', HAVENSTONE_BOOKINGS_COLLECTION, err);
  }
}
