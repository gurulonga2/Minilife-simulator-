import { getSimulatedTime } from './time';
import {
  EVERYTHING_FB_COUNTRIES,
  EverythingFbCountry,
  generateRandomPhoneNumberForCountry,
  getCountryNumberPriceNGN,
} from './everythingFbCountries';
import { registerPurchasedFacebookAccount, updatePendingFacebookSignupCode } from './facebook';

export const EFB_STATE_EVENT = 'everythingfb_state_changed';
export const EFB_BALANCE_KEY = 'everythingfb_balance_v1';
export const EFB_THEME_KEY = 'everythingfb_theme_v1';
export const EFB_PENDING_PAYMENT_KEY = 'everythingfb_pending_payment_v1';
export const EFB_CONSUMED_TX_KEY = 'everythingfb_consumed_txs_v1';
export const EFB_INBOX_KEY = 'everythingfb_inbox_v1';
export const EFB_QUOTA_KEY = 'everythingfb_daily_quota_v1';
export const EFB_ACTIVE_OTP_KEY = 'everythingfb_active_otp_v1';
export const EFB_OTP_RECORDS_KEY = 'everythingfb_otp_records_v1';

export const MAX_DAILY_NUMBERS = 5;
export const MAX_DAILY_EMAILS = 5;
export const RESEND_SHORT_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
export const RESEND_LONG_COOLDOWN_MS = 24 * 60 * 60 * 1000; // 24 hours after 3 attempts

// =========================================================================
// 12 ACTIVE THEME COLORS (INCLUDING BLACK AND WHITE)
// =========================================================================

export type EverythingFbThemeId =
  | 'black'
  | 'white'
  | 'royal-blue'
  | 'emerald'
  | 'crimson'
  | 'amber'
  | 'violet'
  | 'teal'
  | 'rose'
  | 'indigo'
  | 'forest'
  | 'sunset';

export interface EverythingFbThemeSpec {
  id: EverythingFbThemeId;
  name: string;
  swatch: string;
  isLight: boolean;
  pageBg: string;
  cardBg: string;
  subCardBg: string;
  textPrimary: string;
  textMuted: string;
  border: string;
  accentBg: string;
  accentText: string;
  accentSoft: string;
}

export const EVERYTHING_FB_THEMES: EverythingFbThemeSpec[] = [
  {
    id: 'black',
    name: 'Midnight Black',
    swatch: '#09090B',
    isLight: false,
    pageBg: '#09090B',
    cardBg: '#141418',
    subCardBg: '#1C1C22',
    textPrimary: '#FAFAFA',
    textMuted: '#A1A1AA',
    border: '#27272A',
    accentBg: '#1877F2',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(24,119,242,0.16)',
  },
  {
    id: 'white',
    name: 'Pure White',
    swatch: '#FFFFFF',
    isLight: true,
    pageBg: '#F8FAFC',
    cardBg: '#FFFFFF',
    subCardBg: '#F1F5F9',
    textPrimary: '#0F172A',
    textMuted: '#64748B',
    border: '#E2E8F0',
    accentBg: '#1877F2',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(24,119,242,0.12)',
  },
  {
    id: 'royal-blue',
    name: 'Royal Blue',
    swatch: '#1D4ED8',
    isLight: false,
    pageBg: '#0A1328',
    cardBg: '#112040',
    subCardBg: '#172A54',
    textPrimary: '#F8FAFC',
    textMuted: '#93C5FD',
    border: '#1E3A70',
    accentBg: '#2563EB',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(37,99,235,0.22)',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    swatch: '#059669',
    isLight: false,
    pageBg: '#051A14',
    cardBg: '#0B2920',
    subCardBg: '#10382C',
    textPrimary: '#ECFDF5',
    textMuted: '#6EE7B7',
    border: '#164E3D',
    accentBg: '#10B981',
    accentText: '#052E16',
    accentSoft: 'rgba(16,185,129,0.2)',
  },
  {
    id: 'crimson',
    name: 'Crimson',
    swatch: '#DC2626',
    isLight: false,
    pageBg: '#1B0A0D',
    cardBg: '#2A1116',
    subCardBg: '#391820',
    textPrimary: '#FFF1F2',
    textMuted: '#FDA4AF',
    border: '#4C1D27',
    accentBg: '#EF4444',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(239,68,68,0.2)',
  },
  {
    id: 'amber',
    name: 'Amber Gold',
    swatch: '#D97706',
    isLight: false,
    pageBg: '#1A1205',
    cardBg: '#291D0B',
    subCardBg: '#382810',
    textPrimary: '#FFFBEB',
    textMuted: '#FCD34D',
    border: '#523B18',
    accentBg: '#F59E0B',
    accentText: '#1C1917',
    accentSoft: 'rgba(245,158,11,0.2)',
  },
  {
    id: 'violet',
    name: 'Deep Violet',
    swatch: '#7C3AED',
    isLight: false,
    pageBg: '#120A22',
    cardBg: '#1D1236',
    subCardBg: '#281A4A',
    textPrimary: '#F5F3FF',
    textMuted: '#C4B5FD',
    border: '#3B266B',
    accentBg: '#8B5CF6',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(139,92,246,0.22)',
  },
  {
    id: 'teal',
    name: 'Ocean Teal',
    swatch: '#0D9488',
    isLight: false,
    pageBg: '#061B1D',
    cardBg: '#0C2B2E',
    subCardBg: '#123A3E',
    textPrimary: '#F0FDFA',
    textMuted: '#5EEAD4',
    border: '#194F54',
    accentBg: '#14B8A6',
    accentText: '#042F2E',
    accentSoft: 'rgba(20,184,166,0.2)',
  },
  {
    id: 'rose',
    name: 'Blush Rose',
    swatch: '#E11D48',
    isLight: true,
    pageBg: '#FFF1F2',
    cardBg: '#FFFFFF',
    subCardBg: '#FFE4E6',
    textPrimary: '#4C0519',
    textMuted: '#9F1239',
    border: '#FECDD3',
    accentBg: '#E11D48',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(225,29,72,0.12)',
  },
  {
    id: 'indigo',
    name: 'Slate Indigo',
    swatch: '#4F46E5',
    isLight: false,
    pageBg: '#0E1024',
    cardBg: '#171B3A',
    subCardBg: '#202652',
    textPrimary: '#EEF2FF',
    textMuted: '#A5B4FC',
    border: '#2E3670',
    accentBg: '#6366F1',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(99,102,241,0.22)',
  },
  {
    id: 'forest',
    name: 'Forest Sage',
    swatch: '#15803D',
    isLight: true,
    pageBg: '#F0FDF4',
    cardBg: '#FFFFFF',
    subCardBg: '#DCFCE7',
    textPrimary: '#14532D',
    textMuted: '#166534',
    border: '#BBF7D0',
    accentBg: '#15803D',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(21,128,61,0.12)',
  },
  {
    id: 'sunset',
    name: 'Sunset Orange',
    swatch: '#EA580C',
    isLight: false,
    pageBg: '#1C0E06',
    cardBg: '#2C170B',
    subCardBg: '#3D2111',
    textPrimary: '#FFF7ED',
    textMuted: '#FDBA74',
    border: '#573019',
    accentBg: '#F97316',
    accentText: '#FFFFFF',
    accentSoft: 'rgba(249,115,22,0.2)',
  },
];

export function readEverythingFbTheme(): EverythingFbThemeSpec {
  try {
    const saved = localStorage.getItem(EFB_THEME_KEY) as EverythingFbThemeId | null;
    const found = EVERYTHING_FB_THEMES.find((t) => t.id === saved);
    if (found) return found;
  } catch {
    // ignore
  }
  return EVERYTHING_FB_THEMES[0];
}

export function writeEverythingFbTheme(id: EverythingFbThemeId): EverythingFbThemeSpec {
  try {
    localStorage.setItem(EFB_THEME_KEY, id);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
  return EVERYTHING_FB_THEMES.find((t) => t.id === id) || EVERYTHING_FB_THEMES[0];
}

// =========================================================================
// BALANCE & MONIPAY BANK TRANSFER ESCROW
// =========================================================================

export function readEverythingFbBalance(): number {
  try {
    const raw = localStorage.getItem(EFB_BALANCE_KEY);
    const val = raw ? parseFloat(raw) : 0;
    return Number.isFinite(val) && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function writeEverythingFbBalance(nextAmount: number): number {
  const safe = Math.max(0, Math.round(nextAmount));
  try {
    localStorage.setItem(EFB_BALANCE_KEY, String(safe));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
  return safe;
}

export type EverythingFbPageTierId = 'standard' | 'overboard' | 'sonic' | 'elite' | 'custom';

export interface EverythingFbPageTierSpec {
  id: EverythingFbPageTierId;
  name: string;
  maxDays: number;
  maxDaysLabel: string;
  minPriceNGN: number;
  maxPriceNGN: number;
  minFollowers: number;
  maxFollowers: number;
  followersLabel: string;
  description: string;
}

export const EVERYTHING_FB_PAGE_TIERS: EverythingFbPageTierSpec[] = [
  {
    id: 'standard',
    name: 'Standard',
    maxDays: 2,
    maxDaysLabel: 'Max 2 days',
    minPriceNGN: 8000,
    maxPriceNGN: 15000,
    minFollowers: 100,
    maxFollowers: 500,
    followersLabel: '100 – 500 followers',
    description: 'Starter profile bundled with an active Creator Page.',
  },
  {
    id: 'overboard',
    name: 'Overboard',
    maxDays: 8,
    maxDaysLabel: 'Max 8 days',
    minPriceNGN: 35000,
    maxPriceNGN: 55000,
    minFollowers: 1000,
    maxFollowers: 3000,
    followersLabel: '1k – 3k followers',
    description: 'Warmed multi-year profile with growing Creator Page audience.',
  },
  {
    id: 'sonic',
    name: 'Sonic',
    maxDays: 22,
    maxDaysLabel: 'Max 22 days',
    minPriceNGN: 80000,
    maxPriceNGN: 120000,
    minFollowers: 10000,
    maxFollowers: 45000,
    followersLabel: '10k – 45k followers',
    description: 'High-trust aged account with established viral Creator Page.',
  },
  {
    id: 'elite',
    name: 'Elite',
    maxDays: 56,
    maxDaysLabel: 'Max 56 days',
    minPriceNGN: 200000,
    maxPriceNGN: 500000,
    minFollowers: 50000,
    maxFollowers: 220000,
    followersLabel: '50k – 220k+ followers',
    description: 'Flagship veteran profile with massive monetized Creator Page.',
  },
  {
    id: 'custom',
    name: 'Custom',
    maxDays: 30,
    maxDaysLabel: 'Up to 30+ days',
    minPriceNGN: 25000,
    maxPriceNGN: 450000,
    minFollowers: 500,
    maxFollowers: 150000,
    followersLabel: 'Custom followers & age',
    description: 'Configure your preferred age range, audience size, and page identity.',
  },
];

export const PAGE_CATEGORY_SUGGESTIONS = [
  'Personal blog',
  'Digital creator',
  'Public figure',
  'Entertainment',
  'Fashion model',
  'Comedy',
  'Artist',
  'Musician / Band',
  'Gamer',
  'Blogger',
  'Lifestyle & Travel',
  'News & Media',
];

export interface EverythingFbProfileListing {
  id: string;
  kind: 'normal' | 'with_page';
  tierId?: EverythingFbPageTierId;
  tierName?: string;
  maxDays?: number;
  country: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: 'Male' | 'Female';
  ageYears: number;
  createdYear: number;
  friendsCount: number;
  pageFollowersCount: number;
  priceNGN: number;
  bio: string;
  avatarBg: string;
  stabilityHint: string;
}

export interface EverythingFbInboxOrder {
  orderId: string;
  createdAt: number;
  accountTypeLabel: string;
  kind: 'normal' | 'with_page';
  tierName?: string;
  country: string;
  accountAgeYears: number;
  fullName: string;
  pageName?: string;
  pageCategory?: string;
  pageFollowersCount?: number;
  amountPaidNGN: number;
  loginEmail: string;
  password: string;
  recoveryCode: string;
}

export interface EverythingFbPendingPayment {
  sessionId: string;
  kind: 'add_balance' | 'fb_log_order';
  bankName: string;
  beneficiaryName: string;
  accountNumber: string;
  amountNGN: number;
  createdAt: number;
  // Optional payload for fb_log_order
  listing?: EverythingFbProfileListing;
  pageName?: string;
  pageCategory?: string;
}

function generateTenDigitAccount(): string {
  const prefixes = ['90', '81', '70', '80', '91', '50', '62'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  let tail = '';
  for (let i = 0; i < 8; i++) {
    tail += String(Math.floor(Math.random() * 10));
  }
  return `${prefix}${tail}`;
}

function readConsumedTxIds(): string[] {
  try {
    const raw = localStorage.getItem(EFB_CONSUMED_TX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function markTxConsumed(txId: string): void {
  try {
    const next = Array.from(new Set([...readConsumedTxIds(), txId])).slice(-150);
    localStorage.setItem(EFB_CONSUMED_TX_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function readPendingEverythingFbPayment(): EverythingFbPendingPayment | null {
  try {
    const raw = localStorage.getItem(EFB_PENDING_PAYMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EverythingFbPendingPayment>;
    if (
      parsed &&
      parsed.sessionId &&
      parsed.accountNumber &&
      typeof parsed.amountNGN === 'number'
    ) {
      return parsed as EverythingFbPendingPayment;
    }
  } catch {
    // ignore
  }
  return null;
}

export function clearPendingEverythingFbPayment(): void {
  try {
    localStorage.removeItem(EFB_PENDING_PAYMENT_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
}

export function createAddBalancePaymentSession(amountNGN: number): EverythingFbPendingPayment {
  const session: EverythingFbPendingPayment = {
    sessionId: `efb_dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'add_balance',
    bankName: 'MoniPay Merchant Bank',
    beneficiaryName: 'Everythingfb.com Escrow',
    accountNumber: generateTenDigitAccount(),
    amountNGN: Math.max(1000, Math.round(amountNGN)),
    createdAt: getSimulatedTime(),
  };
  localStorage.setItem(EFB_PENDING_PAYMENT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
  return session;
}

export function createFbLogPaymentSession(params: {
  listing: EverythingFbProfileListing;
  pageName?: string;
  pageCategory?: string;
}): EverythingFbPendingPayment {
  const session: EverythingFbPendingPayment = {
    sessionId: `efb_ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'fb_log_order',
    bankName: 'MoniPay Merchant Bank',
    beneficiaryName: 'Everythingfb.com Escrow',
    accountNumber: generateTenDigitAccount(),
    amountNGN: params.listing.priceNGN,
    createdAt: getSimulatedTime(),
    listing: params.listing,
    pageName: params.pageName?.trim() || undefined,
    pageCategory: params.pageCategory?.trim() || undefined,
  };
  localStorage.setItem(EFB_PENDING_PAYMENT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
  return session;
}

export function findMatchingEverythingFbMoniPayTransfer(
  session: EverythingFbPendingPayment
): string | null {
  const targetAcct = String(session.accountNumber).trim();
  const targetAmount = Number(session.amountNGN);
  const consumed = new Set(readConsumedTxIds());

  try {
    const raw = localStorage.getItem('monipay_transactions');
    const txs = raw ? JSON.parse(raw) : [];
    if (Array.isArray(txs)) {
      for (const tx of txs) {
        if (!tx || typeof tx !== 'object') continue;
        const txId = String(tx.id || '');
        if (!txId || consumed.has(txId)) continue;
        const isOutbound = tx.type === 'outbound' || tx.txType === 'Send';
        if (!isOutbound) continue;
        if (tx.processingStatus && tx.processingStatus !== 'Successful') continue;
        const acctMatch = String(tx.accountNo || '').trim() === targetAcct;
        const amtMatch = Math.abs(Number(tx.amount) - targetAmount) < 0.5;
        if (acctMatch && amtMatch) {
          return txId;
        }
      }
    }
  } catch {
    // ignore
  }
  return null;
}

// =========================================================================
// INBOX STORAGE & EXACT ORDER GMAIL DELIVERY
// =========================================================================

export function readEverythingFbInbox(): EverythingFbInboxOrder[] {
  try {
    const raw = localStorage.getItem(EFB_INBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EverythingFbInboxOrder[]) : [];
  } catch {
    return [];
  }
}

function saveInboxOrder(order: EverythingFbInboxOrder): void {
  const current = readEverythingFbInbox();
  try {
    localStorage.setItem(EFB_INBOX_KEY, JSON.stringify([order, ...current].slice(0, 80)));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
}

function getSimulatorUserEmail(): string {
  try {
    const saved = localStorage.getItem('mail_user_email');
    if (saved && saved.includes('@')) return saved.trim();
  } catch {
    // ignore
  }
  return 'princeetim37@gmail.com';
}

function getSimulatorUserName(): string {
  try {
    const fn = localStorage.getItem('ios_firstName') || '';
    const ln = localStorage.getItem('ios_lastName') || '';
    const combined = `${fn} ${ln}`.trim();
    if (combined) return combined;
    const mailName = localStorage.getItem('mail_user_name');
    if (mailName && mailName.trim()) return mailName.trim();
  } catch {
    // ignore
  }
  return 'Customer';
}

function generateStrongFbPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let core = '';
  for (let i = 0; i < 7; i++) {
    core += chars[Math.floor(Math.random() * chars.length)];
  }
  const num = Math.floor(10 + Math.random() * 89);
  return `Fb${core}#${num}`;
}

function generateRecovery2FA(): string {
  const block = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  };
  return `${block()}-${block()}-${block()}-${block()}`;
}

function dispatchEverythingFbOrderGmail(order: EverythingFbInboxOrder): void {
  const userEmail = getSimulatorUserEmail();
  const userName = getSimulatorUserName();
  const subject = `Your Order is Ready: Facebook Login Details — Everythingfb.com`;

  const body = [
    `Hi ${userName},`,
    ``,
    `Thank you for your payment. Your order on Everythingfb.com has been confirmed and your account login details are ready below.`,
    ``,
    `Order Summary`,
    `Order ID: ${order.orderId}`,
    `Account Type: ${order.accountTypeLabel}`,
    `Country: ${order.country}`,
    `Account Age: ${order.accountAgeYears} Years Old`,
    ...(order.pageName ? [`Page Name: ${order.pageName}`] : [`Page Name: N/A`]),
    ...(order.pageCategory ? [`Page Category: ${order.pageCategory}`] : [`Page Category: N/A`]),
    `Amount Paid: ₦${order.amountPaidNGN.toLocaleString()}`,
    ``,
    `Login Credentials`,
    `Email / Username: ${order.loginEmail}`,
    `Password: ${order.password}`,
    `2FA / Recovery Info: ${order.recoveryCode}`,
    ``,
    `Note: Your login details have also been saved to your Everythingfb.com Inbox with a quick-copy option.`,
    ``,
    `Important Usage Reminder:`,
    `To help keep your account active for as long as possible, avoid sudden location changes and manage your VPN settings carefully.`,
    ``,
    `[View in Inbox]`,
    ``,
    `Thanks for choosing us,`,
    `The Everythingfb.com Team`,
    ``,
    `This is an automated message from Everythingfb.com. Please do not share your login credentials with anyone.`,
  ].join('\n');

  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Everythingfb',
        senderEmail: 'orders@everythingfb.com',
        toName: userName,
        toEmail: userEmail,
        subject,
        preview: `Order ${order.orderId} confirmed · ${order.accountTypeLabel} (${order.country}) ready.`,
        body,
      },
    })
  );

  try {
    const rawInbox = localStorage.getItem('gmailInbox');
    const parsedInbox = rawInbox ? JSON.parse(rawInbox) : [];
    const entry = {
      id: `efb_mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      from: 'Everythingfb <orders@everythingfb.com>',
      sender: 'Everythingfb',
      senderEmail: 'orders@everythingfb.com',
      to: userEmail,
      subject,
      body,
      timestamp: getSimulatedTime(),
    };
    const nextInbox = Array.isArray(parsedInbox) ? [entry, ...parsedInbox].slice(0, 40) : [entry];
    localStorage.setItem('gmailInbox', JSON.stringify(nextInbox));
  } catch {
    // ignore
  }
}

export function fulfillFbLogPurchase(params: {
  listing: EverythingFbProfileListing;
  pageName?: string;
  pageCategory?: string;
}): EverythingFbInboxOrder {
  const { listing, pageName, pageCategory } = params;
  const orderId = `EFB-${Math.floor(100000 + Math.random() * 900000)}`;
  const cleanUserSlug = `${listing.firstName}.${listing.lastName}`
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '');
  const randomSuffix = Math.floor(100 + Math.random() * 899);
  const loginEmail = `${cleanUserSlug}${randomSuffix}@gmail.com`;
  const password = generateStrongFbPassword();
  const recoveryCode = generateRecovery2FA();

  const accountTypeLabel =
    listing.kind === 'with_page'
      ? `Profile with Page - ${listing.tierName || 'Standard'}`
      : 'Normal Profile';

  // Register real loginable account inside Facebook's localStorage.fbAccounts!
  registerPurchasedFacebookAccount({
    firstName: listing.firstName,
    lastName: listing.lastName,
    gender: listing.gender,
    email: loginEmail,
    password,
    country: listing.country,
    bio: listing.bio,
    accountAgeYears: listing.ageYears,
    purchasedTier: listing.tierId,
    purchasedMaxDays: listing.maxDays,
    page:
      listing.kind === 'with_page' && pageName
        ? {
            name: pageName.trim(),
            category: pageCategory?.trim() || 'Personal blog',
            followersCount: listing.pageFollowersCount,
          }
        : undefined,
  });

  const order: EverythingFbInboxOrder = {
    orderId,
    createdAt: getSimulatedTime(),
    accountTypeLabel,
    kind: listing.kind,
    tierName: listing.tierName,
    country: listing.country,
    accountAgeYears: listing.ageYears,
    fullName: listing.fullName,
    pageName: listing.kind === 'with_page' ? pageName?.trim() : undefined,
    pageCategory: listing.kind === 'with_page' ? pageCategory?.trim() || 'Personal blog' : undefined,
    pageFollowersCount: listing.kind === 'with_page' ? listing.pageFollowersCount : undefined,
    amountPaidNGN: listing.priceNGN,
    loginEmail,
    password,
    recoveryCode,
  };

  saveInboxOrder(order);
  dispatchEverythingFbOrderGmail(order);
  return order;
}

export function completePendingEverythingFbPayment(
  session: EverythingFbPendingPayment,
  matchedTxId?: string | null
):
  | { kind: 'add_balance'; creditedNGN: number; newBalance: number }
  | { kind: 'fb_log_order'; order: EverythingFbInboxOrder } {
  if (matchedTxId) {
    markTxConsumed(matchedTxId);
  }
  clearPendingEverythingFbPayment();

  if (session.kind === 'add_balance') {
    const nextBal = writeEverythingFbBalance(readEverythingFbBalance() + session.amountNGN);
    return { kind: 'add_balance', creditedNGN: session.amountNGN, newBalance: nextBal };
  }

  const order = fulfillFbLogPurchase({
    listing: session.listing!,
    pageName: session.pageName,
    pageCategory: session.pageCategory,
  });
  return { kind: 'fb_log_order', order };
}

export function checkAndCompletePendingEverythingFbPayment():
  | { kind: 'add_balance'; creditedNGN: number; newBalance: number }
  | { kind: 'fb_log_order'; order: EverythingFbInboxOrder }
  | null {
  const session = readPendingEverythingFbPayment();
  if (!session) return null;
  const txId = findMatchingEverythingFbMoniPayTransfer(session);
  if (!txId) return null;
  return completePendingEverythingFbPayment(session, txId);
}

// =========================================================================
// DAILY QUOTA (MAX 5 NUMBERS + MAX 5 EMAILS PER SIMULATED DAY)
// =========================================================================

interface DailyQuotaState {
  dayKey: string;
  numbersGenerated: number;
  emailsGenerated: number;
}

function getSimDayKey(nowSim = getSimulatedTime()): string {
  const d = new Date(nowSim);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function readEverythingFbDailyQuota(nowSim = getSimulatedTime()): DailyQuotaState {
  const todayKey = getSimDayKey(nowSim);
  try {
    const raw = localStorage.getItem(EFB_QUOTA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuotaState>;
      if (parsed && parsed.dayKey === todayKey) {
        return {
          dayKey: todayKey,
          numbersGenerated: Number(parsed.numbersGenerated) || 0,
          emailsGenerated: Number(parsed.emailsGenerated) || 0,
        };
      }
    }
  } catch {
    // ignore
  }
  return { dayKey: todayKey, numbersGenerated: 0, emailsGenerated: 0 };
}

function incrementDailyQuota(type: 'number' | 'email', nowSim = getSimulatedTime()): DailyQuotaState {
  const q = readEverythingFbDailyQuota(nowSim);
  const next: DailyQuotaState = {
    ...q,
    numbersGenerated: type === 'number' ? q.numbersGenerated + 1 : q.numbersGenerated,
    emailsGenerated: type === 'email' ? q.emailsGenerated + 1 : q.emailsGenerated,
  };
  try {
    localStorage.setItem(EFB_QUOTA_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
  return next;
}

// =========================================================================
// VIRTUAL NUMBERS & GMAILS FOR REGISTRATION + LIVE OTP + RESEND TIMERS
// =========================================================================

export interface EverythingFbOtpItem {
  id: string;
  type: 'number' | 'email';
  value: string; // e.g. "+1 415 892 3304" or "claire.henderson412@gmail.com"
  normalizedKey: string; // digits-only for phone, lowercased for email
  country: string;
  dialCode?: string;
  priceNGN: number;
  durabilityScore: number; // 1.0 .. 2.5 (higher price = lasts longer)
  createdAt: number;
  otpCode: string | null;
  otpReceivedAt: number | null;
  resendAttempts: number; // 0..3 -> 10m; after 3 -> 24h cooldown
  resendAvailableAt: number | null; // simulated timestamp when resend unlocks
  modalActive: boolean;
}

export function normalizeContactForOtpMatch(type: 'number' | 'email', value: string): string {
  if (type === 'number') {
    return value.replace(/\D/g, '');
  }
  return value.trim().toLowerCase();
}

export function readEverythingFbOtpRecords(): EverythingFbOtpItem[] {
  try {
    const raw = localStorage.getItem(EFB_OTP_RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as EverythingFbOtpItem[]) : [];
  } catch {
    return [];
  }
}

function writeEverythingFbOtpRecords(records: EverythingFbOtpItem[]): void {
  try {
    localStorage.setItem(EFB_OTP_RECORDS_KEY, JSON.stringify(records.slice(0, 60)));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
}

export function readActiveEverythingFbOtpModal(): EverythingFbOtpItem | null {
  try {
    const activeId = localStorage.getItem(EFB_ACTIVE_OTP_KEY);
    if (!activeId) return null;
    const records = readEverythingFbOtpRecords();
    return records.find((r) => r.id === activeId && r.modalActive) || null;
  } catch {
    return null;
  }
}

export function closeActiveEverythingFbOtpModal(): void {
  const activeId = localStorage.getItem(EFB_ACTIVE_OTP_KEY);
  if (activeId) {
    const records = readEverythingFbOtpRecords().map((r) =>
      r.id === activeId ? { ...r, modalActive: false } : r
    );
    writeEverythingFbOtpRecords(records);
  }
  localStorage.removeItem(EFB_ACTIVE_OTP_KEY);
  window.dispatchEvent(new Event(EFB_STATE_EVENT));
}

export function reopenEverythingFbOtpModal(itemId: string): EverythingFbOtpItem | null {
  let target: EverythingFbOtpItem | null = null;
  const records = readEverythingFbOtpRecords().map((r) => {
    if (r.id === itemId) {
      target = { ...r, modalActive: true };
      return target;
    }
    return { ...r, modalActive: false };
  });
  if (target) {
    writeEverythingFbOtpRecords(records);
    localStorage.setItem(EFB_ACTIVE_OTP_KEY, itemId);
    window.dispatchEvent(new Event(EFB_STATE_EVENT));
  }
  return target;
}

export function purchaseEverythingFbNumber(params: {
  country: EverythingFbCountry;
  qualityTier: 'standard' | 'premium' | 'vip';
}): { ok: true; item: EverythingFbOtpItem; newBalance: number } | { ok: false; error: string } {
  const nowSim = getSimulatedTime();
  const quota = readEverythingFbDailyQuota(nowSim);
  if (quota.numbersGenerated >= MAX_DAILY_NUMBERS) {
    return {
      ok: false,
      error: `Daily limit reached (${MAX_DAILY_NUMBERS}/${MAX_DAILY_NUMBERS} numbers today). Come back tomorrow or skip time in Settings.`,
    };
  }

  const priceNGN = getCountryNumberPriceNGN(params.country, params.qualityTier);
  const balance = readEverythingFbBalance();
  if (balance < priceNGN) {
    return {
      ok: false,
      error: `Insufficient Everythingfb balance. Need ₦${priceNGN.toLocaleString()}, current balance is ₦${balance.toLocaleString()}. Tap Settings -> Add Balance.`,
    };
  }

  const newBalance = writeEverythingFbBalance(balance - priceNGN);
  incrementDailyQuota('number', nowSim);

  const generatedNumber = generateRandomPhoneNumberForCountry(params.country);
  const durabilityScore =
    params.qualityTier === 'vip' ? 2.4 : params.qualityTier === 'premium' ? 1.65 : 1.1;

  const item: EverythingFbOtpItem = {
    id: `efb_num_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'number',
    value: generatedNumber,
    normalizedKey: normalizeContactForOtpMatch('number', generatedNumber),
    country: params.country.name,
    dialCode: params.country.dialCode,
    priceNGN,
    durabilityScore,
    createdAt: nowSim,
    otpCode: null,
    otpReceivedAt: null,
    resendAttempts: 0,
    resendAvailableAt: null,
    modalActive: true,
  };

  const prev = readEverythingFbOtpRecords().map((r) => ({ ...r, modalActive: false }));
  writeEverythingFbOtpRecords([item, ...prev]);
  localStorage.setItem(EFB_ACTIVE_OTP_KEY, item.id);
  window.dispatchEvent(new Event(EFB_STATE_EVENT));

  return { ok: true, item, newBalance };
}

const EMAIL_FIRST_POOL = [
  'jordan', 'maya', 'caleb', 'chloe', 'ethan', 'nina', 'devon', 'claire', 'marcus', 'hannah',
  'tyler', 'sofia', 'brandon', 'elena', 'darius', 'audrey', 'logan', 'naomi', 'xavier', 'tessa',
  'daniel', 'grace', 'kevin', 'sienna', 'samuel', 'lauren', 'victor', 'zoe', 'jason', 'leah',
];

const EMAIL_LAST_POOL = [
  'brooks', 'miller', 'carter', 'bennett', 'hayes', 'turner', 'parker', 'foster', 'reed', 'coleman',
  'morgan', 'walker', 'bailey', 'cooper', 'sanders', 'jenkins', 'price', 'morris', 'barnes', 'ross',
  'henderson', 'perry', 'powell', 'long', 'patterson', 'hughes', 'flores', 'butler', 'simmons', 'bryant',
];

export const EVERYTHING_FB_EMAIL_TIERS: Array<{
  id: 'starter' | 'aged' | 'trusted';
  label: string;
  priceNGN: number;
  durabilityScore: number;
  note: string;
}> = [
  {
    id: 'starter',
    label: 'Fresh Gmail',
    priceNGN: 1000,
    durabilityScore: 1.0,
    note: 'Basic registration inbox · standard stability',
  },
  {
    id: 'aged',
    label: 'Warmed Gmail',
    priceNGN: 2800,
    durabilityScore: 1.65,
    note: 'Better trust score · lasts longer on Facebook',
  },
  {
    id: 'trusted',
    label: 'High-Trust Gmail',
    priceNGN: 5000,
    durabilityScore: 2.45,
    note: 'Maximum survival & verification reliability',
  },
];

export function purchaseEverythingFbEmail(
  tierId: 'starter' | 'aged' | 'trusted'
): { ok: true; item: EverythingFbOtpItem; newBalance: number } | { ok: false; error: string } {
  const nowSim = getSimulatedTime();
  const quota = readEverythingFbDailyQuota(nowSim);
  if (quota.emailsGenerated >= MAX_DAILY_EMAILS) {
    return {
      ok: false,
      error: `Daily limit reached (${MAX_DAILY_EMAILS}/${MAX_DAILY_EMAILS} emails today). Come back tomorrow or skip time in Settings.`,
    };
  }

  const tier =
    EVERYTHING_FB_EMAIL_TIERS.find((t) => t.id === tierId) || EVERYTHING_FB_EMAIL_TIERS[0];
  const balance = readEverythingFbBalance();
  if (balance < tier.priceNGN) {
    return {
      ok: false,
      error: `Insufficient Everythingfb balance. Need ₦${tier.priceNGN.toLocaleString()}, current balance is ₦${balance.toLocaleString()}. Tap Settings -> Add Balance.`,
    };
  }

  const newBalance = writeEverythingFbBalance(balance - tier.priceNGN);
  incrementDailyQuota('email', nowSim);

  const fn = EMAIL_FIRST_POOL[Math.floor(Math.random() * EMAIL_FIRST_POOL.length)];
  const ln = EMAIL_LAST_POOL[Math.floor(Math.random() * EMAIL_LAST_POOL.length)];
  const num = Math.floor(100 + Math.random() * 899);
  const generatedEmail = `${fn}.${ln}${num}@gmail.com`;

  const item: EverythingFbOtpItem = {
    id: `efb_eml_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'email',
    value: generatedEmail,
    normalizedKey: normalizeContactForOtpMatch('email', generatedEmail),
    country: 'Global',
    priceNGN: tier.priceNGN,
    durabilityScore: tier.durabilityScore,
    createdAt: nowSim,
    otpCode: null,
    otpReceivedAt: null,
    resendAttempts: 0,
    resendAvailableAt: null,
    modalActive: true,
  };

  const prev = readEverythingFbOtpRecords().map((r) => ({ ...r, modalActive: false }));
  writeEverythingFbOtpRecords([item, ...prev]);
  localStorage.setItem(EFB_ACTIVE_OTP_KEY, item.id);
  window.dispatchEvent(new Event(EFB_STATE_EVENT));

  return { ok: true, item, newBalance };
}

export function findEverythingFbOtpItemByContact(
  type: 'number' | 'email',
  contactValue: string
): EverythingFbOtpItem | null {
  const key = normalizeContactForOtpMatch(type, contactValue);
  if (!key) return null;
  const records = readEverythingFbOtpRecords();
  return (
    records.find((r) => {
      if (r.type !== type) return false;
      if (r.normalizedKey === key) return true;
      // Allow matching local digits without leading dial code if >= 7 digits
      if (type === 'number' && key.length >= 7 && r.normalizedKey.endsWith(key)) {
        return true;
      }
      if (type === 'number' && r.normalizedKey.length >= 7 && key.endsWith(r.normalizedKey)) {
        return true;
      }
      return false;
    }) || null
  );
}

/**
 * Called by Facebook Sign-Up when sending a 5-digit OTP to a Number or Email.
 * If the contact belongs to Everythingfb.com, stores the OTP on the item, keeps its modal
 * active, and fires a system notification.
 */
export function deliverFacebookOtpToEverythingFb(
  type: 'number' | 'email',
  contactValue: string,
  code: string
): EverythingFbOtpItem | null {
  const matched = findEverythingFbOtpItemByContact(type, contactValue);
  if (!matched) return null;

  const nowSim = getSimulatedTime();
  let updatedItem: EverythingFbOtpItem | null = null;
  const nextRecords = readEverythingFbOtpRecords().map((r) => {
    if (r.id === matched.id) {
      updatedItem = {
        ...r,
        otpCode: code,
        otpReceivedAt: nowSim,
        modalActive: true,
      };
      return updatedItem;
    }
    return { ...r, modalActive: false };
  });

  writeEverythingFbOtpRecords(nextRecords);
  localStorage.setItem(EFB_ACTIVE_OTP_KEY, matched.id);
  window.dispatchEvent(new Event(EFB_STATE_EVENT));

  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: {
        title: 'Everythingfb.com · OTP Received',
        body: `Facebook confirmation code ${code} arrived for ${matched.value}.`,
      },
    })
  );

  return updatedItem;
}

export function getResendCooldownRemainingMs(
  item: Pick<EverythingFbOtpItem, 'resendAttempts' | 'resendAvailableAt'>,
  nowSim = getSimulatedTime()
): { remainingMs: number; is24HourLock: boolean; attemptsUsed: number } {
  if (!item.resendAvailableAt || nowSim >= item.resendAvailableAt) {
    // If 24-hour lock has elapsed, attempts reset cleanly
    const attemptsUsed = item.resendAttempts >= 3 && item.resendAvailableAt && nowSim >= item.resendAvailableAt
      ? 0
      : item.resendAttempts;
    return { remainingMs: 0, is24HourLock: false, attemptsUsed };
  }
  return {
    remainingMs: Math.max(0, item.resendAvailableAt - nowSim),
    is24HourLock: item.resendAttempts >= 3,
    attemptsUsed: item.resendAttempts,
  };
}

export function formatCooldownTimer(remainingMs: number): string {
  const totalSec = Math.ceil(remainingMs / 1000);
  if (totalSec <= 0) return '00:00';
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Triggers a Resend OTP attempt with exact cooldown policy:
 * - First 3 attempts: 10 minutes cooldown
 * - After 3 attempts: 24 hours cooldown (resets automatically once 24h simulated time elapses)
 * Also syncs the newly generated 5-digit code back to Facebook's pending signup draft!
 */
export function triggerEverythingFbResendOtp(
  itemId: string,
  overrideNewCode?: string
): { ok: true; item: EverythingFbOtpItem; code: string } | { ok: false; error: string; remainingMs: number } {
  const nowSim = getSimulatedTime();
  const records = readEverythingFbOtpRecords();
  const target = records.find((r) => r.id === itemId);
  if (!target) {
    return { ok: false, error: 'Registration item not found.', remainingMs: 0 };
  }

  const cd = getResendCooldownRemainingMs(target, nowSim);
  if (cd.remainingMs > 0) {
    return {
      ok: false,
      error: cd.is24HourLock
        ? `Maximum 3 resend attempts reached. Wait ${formatCooldownTimer(cd.remainingMs)} (24h limit).`
        : `Wait ${formatCooldownTimer(cd.remainingMs)} before requesting another code.`,
      remainingMs: cd.remainingMs,
    };
  }

  const nextAttempts = cd.attemptsUsed + 1;
  const cooldownMs = nextAttempts >= 3 ? RESEND_LONG_COOLDOWN_MS : RESEND_SHORT_COOLDOWN_MS;
  const newCode = overrideNewCode || String(Math.floor(10000 + Math.random() * 90000));

  let updated: EverythingFbOtpItem = {
    ...target,
    otpCode: newCode,
    otpReceivedAt: nowSim,
    resendAttempts: nextAttempts,
    resendAvailableAt: nowSim + cooldownMs,
    modalActive: true,
  };

  const nextRecords = records.map((r) => (r.id === itemId ? updated : r));
  writeEverythingFbOtpRecords(nextRecords);
  localStorage.setItem(EFB_ACTIVE_OTP_KEY, itemId);
  // Keep Facebook's pending signup draft synced with the new 5-digit OTP!
  updatePendingFacebookSignupCode(newCode);
  window.dispatchEvent(new Event(EFB_STATE_EVENT));

  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: {
        title: 'Everythingfb.com · Code Resent',
        body: `New Facebook OTP ${newCode} delivered for ${updated.value}.`,
      },
    })
  );

  return { ok: true, item: updated, code: newCode };
}

// =========================================================================
// PROCEDURAL FACEBOOK LOGS CATALOG GENERATOR (20 NORMAL / 30 WITH PAGE)
// =========================================================================

const MALE_FIRST_NAMES = [
  'Brandon', 'Daniel', 'Marcus', 'Trevor', 'Kevin', 'Nathan', 'Christopher', 'David', 'Samuel', 'Joshua',
  'Chinedu', 'Emeka', 'Tunde', 'Segun', 'Liam', 'Noah', 'Oliver', 'Mateo', 'Lucas', 'Julian',
  'Gabriel', 'Adrian', 'Ryan', 'Anthony', 'Justin', 'Kyle', 'Connor', 'Derek', 'Victor', 'Owen',
];

const FEMALE_FIRST_NAMES = [
  'Brandi', 'Ashley', 'Megan', 'Chloe', 'Hannah', 'Natalie', 'Rachel', 'Taylor', 'Madison', 'Lauren',
  'Amaka', 'Chidinma', 'Zainab', 'Tolu', 'Sophia', 'Isabella', 'Amelia', 'Charlotte', 'Grace', 'Victoria',
  'Samantha', 'Claire', 'Brianna', 'Kayla', 'Savannah', 'Audrey', 'Brooklyn', 'Paige', 'Hailey', 'Amber',
];

const SURNAMES = [
  'Miller', 'Anderson', 'Carter', 'Brooks', 'Bennett', 'Parker', 'Collins', 'Edwards', 'Stewart', 'Morris',
  'Okonkwo', 'Adeyemi', 'Okafor', 'Balogun', 'Walker', 'Wright', 'Mitchell', 'Roberts', 'Turner', 'Phillips',
  'Campbell', 'Evans', 'Reed', 'Cook', 'Morgan', 'Bell', 'Murphy', 'Bailey', 'Rivera', 'Cooper',
];

const BIO_SNIPPETS = [
  'Coffee lover, traveler, and weekend photographer.',
  'Living life one day at a time. Family first.',
  'Tech, music, and good vibes only.',
  'Small business owner & community builder.',
  'Sports fan, fitness enthusiast, always learning.',
  'Sharing daily moments, food finds, and adventures.',
  'Design, fashion, and creative storytelling.',
  'Entrepreneur. Focused on growth and positive energy.',
];

const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #2563EB, #1E3A8A)',
  'linear-gradient(135deg, #059669, #064E3B)',
  'linear-gradient(135deg, #D97706, #92400E)',
  'linear-gradient(135deg, #E11D48, #881337)',
  'linear-gradient(135deg, #7C3AED, #4C1D95)',
  'linear-gradient(135deg, #0D9488, #134E4A)',
  'linear-gradient(135deg, #4F46E5, #1E1B4B)',
  'linear-gradient(135deg, #EA580C, #7C2D12)',
];

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function generateNormalFbLogListings(countryName: string, count = 20): EverythingFbProfileListing[] {
  const currentYear = new Date(getSimulatedTime()).getFullYear();
  const list: EverythingFbProfileListing[] = [];

  for (let i = 0; i < count; i++) {
    const gender: 'Male' | 'Female' = i % 2 === 0 ? 'Female' : 'Male';
    const firstPool = gender === 'Female' ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
    const firstName = firstPool[Math.floor(Math.random() * firstPool.length)];
    const lastName = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
    const ageYears = randInt(1, 12);
    // Price scales from ₦3,000 to ₦12,000 depending on years old
    const rawPrice = 3000 + ((ageYears - 1) / 11) * 8500 + randInt(-250, 500);
    const priceNGN = Math.max(3000, Math.min(12000, Math.round(rawPrice / 100) * 100));

    list.push({
      id: `efb_norm_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'normal',
      country: countryName,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      gender,
      ageYears,
      createdYear: currentYear - ageYears,
      friendsCount: randInt(40 + ageYears * 35, 320 + ageYears * 180),
      pageFollowersCount: 0,
      priceNGN,
      bio: BIO_SNIPPETS[i % BIO_SNIPPETS.length],
      avatarBg: AVATAR_GRADIENTS[i % AVATAR_GRADIENTS.length],
      stabilityHint:
        ageYears >= 8
          ? 'Veteran age · High non-VPN longevity'
          : ageYears >= 4
            ? 'Aged profile · Good everyday stability'
            : 'Young profile · Use carefully without rapid IP switches',
    });
  }

  return list.sort((a, b) => b.ageYears - a.ageYears);
}

export function generatePageFbLogListings(params: {
  countryName: string;
  tierId: EverythingFbPageTierId;
  customMinAge?: number;
  customFollowers?: number;
  count?: number;
}): EverythingFbProfileListing[] {
  const { countryName, tierId, customMinAge = 3, customFollowers = 15000, count = 30 } = params;
  const spec =
    EVERYTHING_FB_PAGE_TIERS.find((t) => t.id === tierId) || EVERYTHING_FB_PAGE_TIERS[0];
  const currentYear = new Date(getSimulatedTime()).getFullYear();
  const list: EverythingFbProfileListing[] = [];

  for (let i = 0; i < count; i++) {
    const gender: 'Male' | 'Female' = i % 2 === 0 ? 'Female' : 'Male';
    const firstPool = gender === 'Female' ? FEMALE_FIRST_NAMES : MALE_FIRST_NAMES;
    const firstName = firstPool[Math.floor(Math.random() * firstPool.length)];
    const lastName = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];

    const minAge = tierId === 'custom' ? Math.max(1, Math.min(12, customMinAge)) : tierId === 'elite' ? 5 : tierId === 'sonic' ? 3 : 1;
    const maxAge = tierId === 'elite' ? 14 : 12;
    const ageYears = randInt(minAge, maxAge);

    let pageFollowersCount = randInt(spec.minFollowers, spec.maxFollowers);
    let priceNGN = 0;
    let maxDays = spec.maxDays;

    if (tierId === 'custom') {
      const clampedF = Math.max(500, Math.min(200000, customFollowers));
      pageFollowersCount = Math.round(clampedF * (0.85 + Math.random() * 0.3));
      const baseFromFollowers =
        pageFollowersCount >= 50000
          ? 220000 + (pageFollowersCount - 50000) * 1.6
          : pageFollowersCount >= 10000
            ? 80000 + (pageFollowersCount - 10000) * 1.1
            : pageFollowersCount >= 1000
              ? 32000 + (pageFollowersCount - 1000) * 3.5
              : 14000 + pageFollowersCount * 10;
      const ageBonus = ageYears * 2500;
      priceNGN = Math.max(12000, Math.min(500000, Math.round((baseFromFollowers + ageBonus) / 500) * 500));
      maxDays = Math.min(60, Math.max(4, Math.round(ageYears * 4 + (pageFollowersCount / 10000) * 3)));
    } else {
      const ageRatio = (ageYears - minAge) / Math.max(1, maxAge - minAge);
      const followerRatio =
        (pageFollowersCount - spec.minFollowers) /
        Math.max(1, spec.maxFollowers - spec.minFollowers);
      const blend = ageRatio * 0.55 + followerRatio * 0.45;
      const rawPrice = spec.minPriceNGN + blend * (spec.maxPriceNGN - spec.minPriceNGN);
      priceNGN = Math.round(rawPrice / 500) * 500;
    }

    list.push({
      id: `efb_pg_${tierId}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      kind: 'with_page',
      tierId,
      tierName: spec.name,
      maxDays,
      country: countryName,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      gender,
      ageYears,
      createdYear: currentYear - ageYears,
      friendsCount: randInt(120 + ageYears * 40, 600 + ageYears * 220),
      pageFollowersCount,
      priceNGN,
      bio: BIO_SNIPPETS[(i + 2) % BIO_SNIPPETS.length],
      avatarBg: AVATAR_GRADIENTS[(i + 3) % AVATAR_GRADIENTS.length],
      stabilityHint: `${spec.maxDaysLabel} · ${ageYears}y aged trust`,
    });
  }

  return list.sort((a, b) => b.ageYears - a.ageYears);
}

export { EVERYTHING_FB_COUNTRIES };
