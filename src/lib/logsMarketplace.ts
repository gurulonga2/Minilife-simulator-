import { getSimulatedTime } from './time';
import {
  generateTenDigitAccountNumber,
  readConsumedTxIds,
  markTxIdConsumed,
} from './polanco';
import {
  getGeneratedXAvatarUrl,
  registerPurchasedXAccount,
  XPremiumTierId,
  XUser,
} from './x';

export const LOGS_INVENTORY_KEY = 'logsInventory';
export const LOGS_CHECKOUT_KEY = 'logsCheckoutSession';
export const LOGS_STATE_EVENT = 'logs_marketplace_updated';
export const LOGS_REGEN_INTERVAL_MS = 3_600_000; // 1 hour in simulated ms
export const LOGS_INVENTORY_COUNT = 50;

export type LogsTierId = 'tier_1k' | 'tier_10k' | 'tier_100k' | 'tier_1m';

export interface LogsTierConfig {
  id: LogsTierId;
  label: string;
  shortLabel: string;
  minFollowers: number;
  maxFollowers: number;
  minPriceNGN: number;
  maxPriceNGN: number;
  customBasePriceNGN: number;
}

export const LOGS_TIERS: LogsTierConfig[] = [
  {
    id: 'tier_1k',
    label: '1,000 – 9,999 Followers',
    shortLabel: '1K – 10K',
    minFollowers: 1_000,
    maxFollowers: 9_999,
    minPriceNGN: 10_000,
    maxPriceNGN: 25_000,
    customBasePriceNGN: 18_000,
  },
  {
    id: 'tier_10k',
    label: '10,000 – 50,000 Followers',
    shortLabel: '10K – 50K',
    minFollowers: 10_000,
    maxFollowers: 50_000,
    minPriceNGN: 100_000,
    maxPriceNGN: 250_000,
    customBasePriceNGN: 175_000,
  },
  {
    id: 'tier_100k',
    label: '100,000 – 500,000 Followers',
    shortLabel: '100K – 500K',
    minFollowers: 100_000,
    maxFollowers: 500_000,
    minPriceNGN: 350_000,
    maxPriceNGN: 1_000_000,
    customBasePriceNGN: 650_000,
  },
  {
    id: 'tier_1m',
    label: '1,000,000+ Followers',
    shortLabel: '1M+',
    minFollowers: 1_000_000,
    maxFollowers: 4_850_000,
    minPriceNGN: 2_000_000,
    maxPriceNGN: 7_000_000,
    customBasePriceNGN: 4_200_000,
  },
];

export interface LogsProfileListing {
  id: string;
  accountName: string;
  username: string;
  avatarUrl: string;
  followersCount: number;
  followingCount: number;
  tierId: LogsTierId;
  priceNGN: number;
  niche: string;
  location: string;
  bio: string;
  accountAgeYears: number;
  premiumTier: XPremiumTierId | null;
}

export interface LogsInventoryPayload {
  lastRegenTime: number;
  profiles: LogsProfileListing[];
}

export interface LogsCheckoutSession {
  sessionId: string;
  kind: 'catalog' | 'custom';
  listingId?: string;
  accountName: string;
  username: string;
  avatarUrl: string;
  followersCount: number;
  followingCount: number;
  tierId: LogsTierId;
  location: string;
  bio: string;
  premiumTier: XPremiumTierId | null;
  accountNumber: string;
  beneficiaryName: 'Logs.com Marketplace';
  amountNGN: number;
  createdAt: number;
}

export interface DeliveredLogsAccount {
  user: XUser;
  loginEmail: string;
  password: string;
  amountNGN: number;
  orderRef: string;
  kind: 'catalog' | 'custom';
}

const FIRST_NAMES = [
  'Tunde', 'Zara', 'Chidi', 'Elena', 'Marcus', 'Amara', 'Damilola', 'Sofia', 'Kenji', 'Nadia',
  'Kofi', 'Hannah', 'Seyi', 'Lucas', 'Priya', 'Ibrahim', 'Chloe', 'Mateo', 'Ngozi', 'Liam',
  'Bola', 'Sienna', 'Tariq', 'Maya', 'Obinna', 'Claire', 'Rohan', 'Amina', 'David', 'Yuki',
  'Kemi', 'Gabriel', 'Layla', 'Femi', 'Valentina', 'Victor', 'Jade', 'Daniel', 'Zainab', 'Oliver',
  'Emeka', 'Nora', 'Kabir', 'Aria', 'Uche', 'Ethan', 'Samira', 'Tolu', 'Camila', 'Aarav',
];

const LAST_NAMES = [
  'Balogun', 'Vance', 'Okafor', 'Rostova', 'Adeyemi', 'Chen', 'Bello', 'Martinez', 'Tanaka', 'Khan',
  'Mensah', 'Brooks', 'Fashola', 'Silva', 'Kapoor', 'Lawal', 'Bennett', 'Alvarez', 'Nwosu', 'Clarke',
  'Ogunleye', 'Morales', 'Malik', 'Patel', 'Okonkwo', 'Hayes', 'Sharma', 'Musa', 'Cooper', 'Sato',
  'Adebayo', 'Castro', 'Hassan', 'Eze', 'Delgado', 'Grant', 'Lin', 'Reed', 'Ibrahim', 'Parker',
  'Chukwu', 'Jensen', 'Rao', 'Kim', 'Kalu', 'Foster', 'Dias', 'Danjuma', 'Torres', 'Verma',
];

const HANDLE_TAGS = [
  '', '_hq', 'daily', '_x', 'media', 'live', '_tv', 'insider', 'club', 'studio',
  'notes', 'world', 'capital', 'pulse', '_ng', 'global', 'wire', 'hq', 'hub', 'zone',
];

const NICHES = [
  { niche: 'Tech & AI', bio: 'Breaking down startups, software shipping, and frontier tech every day.' },
  { niche: 'Finance & Markets', bio: 'Macro trends, digital banking, and practical wealth playbooks.' },
  { niche: 'Crypto & Web3', bio: 'On-chain liquidity notes, market structure, and protocol research.' },
  { niche: 'Pop Culture', bio: 'Music drops, film reviews, viral moments, and late-night threads.' },
  { niche: 'Sports & Football', bio: 'Matchday tactical threads, transfer news, and live commentary.' },
  { niche: 'Luxury & Lifestyle', bio: 'Architecture, travel journals, timepieces, and curated living.' },
  { niche: 'Business & Brands', bio: 'Founder stories, growth experiments, and high-margin playbooks.' },
  { niche: 'News & Commentary', bio: 'Fast summaries of global headlines and cultural shifts.' },
];

const STANDARD_LISTING_COUNTRIES: string[] = [
  'United States',
  'United Kingdom',
  'Canada',
  'Nigeria',
  'Australia',
  'Germany',
  'France',
  'Netherlands',
  'United Arab Emirates',
  'Singapore',
  'South Africa',
  'Japan',
  'Brazil',
  'Spain',
  'Italy',
  'Switzerland',
  'Ireland',
  'Sweden',
  'India',
  'South Korea',
  'Ghana',
  'Kenya',
  'Mexico',
  'Portugal',
  'New Zealand',
  'Norway',
];

function pickStandardListingCountry(): string {
  return STANDARD_LISTING_COUNTRIES[Math.floor(Math.random() * STANDARD_LISTING_COUNTRIES.length)];
}

/**
 * Generates an organic, non-round follower count within [min, max].
 * Avoids flat round numbers ending in 00 or 000 so every account looks authentic.
 */
export function generateOrganicFollowerCount(min: number, max: number): number {
  const raw = Math.floor(min + Math.random() * (max - min + 1));
  let adjusted = raw;
  // Break up flat multiples of 10 or 100
  if (adjusted % 10 === 0) {
    const jitter = 1 + Math.floor(Math.random() * 9);
    adjusted = adjusted + jitter <= max ? adjusted + jitter : adjusted - jitter;
  }
  if (Math.floor(adjusted / 10) % 10 === 0) {
    const tensJitter = (1 + Math.floor(Math.random() * 8)) * 10;
    adjusted = adjusted + tensJitter <= max ? adjusted + tensJitter : adjusted - tensJitter;
  }
  return Math.max(min, Math.min(max, adjusted));
}

export function calculateTierPriceNGN(tier: LogsTierConfig, followersCount: number): number {
  const ratio = Math.max(
    0,
    Math.min(1, (followersCount - tier.minFollowers) / Math.max(1, tier.maxFollowers - tier.minFollowers))
  );
  // Slight organic market variance (+/- 6%) clamped strictly inside tier bounds
  const variance = (Math.random() - 0.5) * 0.12;
  const effectiveRatio = Math.max(0, Math.min(1, ratio + variance));
  const rawPrice = tier.minPriceNGN + effectiveRatio * (tier.maxPriceNGN - tier.minPriceNGN);
  const step = tier.minPriceNGN >= 1_000_000 ? 50_000 : tier.minPriceNGN >= 100_000 ? 5_000 : 500;
  const rounded = Math.round(rawPrice / step) * step;
  return Math.max(tier.minPriceNGN, Math.min(tier.maxPriceNGN, rounded));
}

export function calculateCustomProfilePriceNGN(tierId: LogsTierId): {
  basePriceNGN: number;
  customPriceNGN: number;
  tier: LogsTierConfig;
} {
  const tier = LOGS_TIERS.find((t) => t.id === tierId) || LOGS_TIERS[0];
  return {
    basePriceNGN: tier.customBasePriceNGN,
    customPriceNGN: tier.customBasePriceNGN * 2,
    tier,
  };
}

export function generateLogsInventoryBatch(nowMs: number = getSimulatedTime()): LogsInventoryPayload {
  const usedHandles = new Set<string>();
  const profiles: LogsProfileListing[] = [];

  // Balanced distribution across all 4 tiers (total = 50)
  // 16x 1K-10K, 14x 10K-50K, 12x 100K-500K, 8x 1M+
  const tierPool: LogsTierId[] = [
    ...Array<LogsTierId>(16).fill('tier_1k'),
    ...Array<LogsTierId>(14).fill('tier_10k'),
    ...Array<LogsTierId>(12).fill('tier_100k'),
    ...Array<LogsTierId>(8).fill('tier_1m'),
  ];

  // Fisher-Yates shuffle tier pool so catalog feels naturally mixed
  for (let i = tierPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tierPool[i], tierPool[j]] = [tierPool[j], tierPool[i]];
  }

  for (let i = 0; i < LOGS_INVENTORY_COUNT; i++) {
    const tierId = tierPool[i % tierPool.length];
    const tier = LOGS_TIERS.find((t) => t.id === tierId) || LOGS_TIERS[0];

    const first = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
    const tag = HANDLE_TAGS[Math.floor(Math.random() * HANDLE_TAGS.length)];
    const styleRoll = Math.random();

    let username =
      styleRoll < 0.45
        ? `${first.toLowerCase()}${last.toLowerCase()}${tag}`
        : styleRoll < 0.78
        ? `${first.toLowerCase()}_${last.toLowerCase()}`
        : `${first.toLowerCase()}${tag || Math.floor(10 + Math.random() * 89)}`;

    username = username.replace(/[^a-z0-9_]/g, '').slice(0, 18);
    let uniqueAttempt = username;
    let counter = 2;
    while (usedHandles.has(uniqueAttempt) || uniqueAttempt.length < 4) {
      uniqueAttempt = `${username}${counter}${Math.floor(Math.random() * 9)}`;
      counter += 1;
    }
    usedHandles.add(uniqueAttempt);

    const followersCount = generateOrganicFollowerCount(tier.minFollowers, tier.maxFollowers);
    const followingCount = generateOrganicFollowerCount(112, 1_480);
    const priceNGN = calculateTierPriceNGN(tier, followersCount);
    const nichePick = NICHES[Math.floor(Math.random() * NICHES.length)];
    const accountAgeYears =
      tierId === 'tier_1m'
        ? 5 + Math.floor(Math.random() * 7)
        : tierId === 'tier_100k'
        ? 3 + Math.floor(Math.random() * 6)
        : 1 + Math.floor(Math.random() * 5);

    const premRoll = Math.random();
    const premiumTier: XPremiumTierId | null =
      tierId === 'tier_1m'
        ? premRoll < 0.35
          ? 'ultra'
          : 'premium'
        : tierId === 'tier_100k'
        ? premRoll < 0.55
          ? 'premium'
          : null
        : premRoll < 0.18
        ? 'plus'
        : null;

    profiles.push({
      id: `logs_prof_${nowMs}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      accountName: `${first} ${last}`,
      username: uniqueAttempt,
      avatarUrl: getGeneratedXAvatarUrl(uniqueAttempt),
      followersCount,
      followingCount,
      tierId,
      priceNGN,
      niche: nichePick.niche,
      location: pickStandardListingCountry(),
      bio: nichePick.bio,
      accountAgeYears,
      premiumTier,
    });
  }

  return {
    lastRegenTime: nowMs,
    profiles,
  };
}

export function ensureLogsInventory(nowMs: number = getSimulatedTime()): LogsInventoryPayload {
  try {
    const raw = localStorage.getItem(LOGS_INVENTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LogsInventoryPayload>;
      const validTime = typeof parsed.lastRegenTime === 'number' && !Number.isNaN(parsed.lastRegenTime);
      const validProfiles = Array.isArray(parsed.profiles) && parsed.profiles.length > 0;

      if (validTime && validProfiles) {
        const elapsed = nowMs - (parsed.lastRegenTime as number);
        if (elapsed >= 0 && elapsed < LOGS_REGEN_INTERVAL_MS) {
          let backfilled = false;
          const hydratedProfiles = (parsed.profiles as LogsProfileListing[]).map((p) => {
            if (p.location && p.location.trim()) return p;
            backfilled = true;
            return { ...p, location: pickStandardListingCountry() };
          });
          const payload: LogsInventoryPayload = {
            lastRegenTime: parsed.lastRegenTime as number,
            profiles: hydratedProfiles,
          };
          if (backfilled) {
            try {
              localStorage.setItem(LOGS_INVENTORY_KEY, JSON.stringify(payload));
            } catch {
              // ignore quota
            }
          }
          return payload;
        }
      }
    }
  } catch {
    // regenerate cleanly
  }

  const fresh = generateLogsInventoryBatch(nowMs);
  try {
    localStorage.setItem(LOGS_INVENTORY_KEY, JSON.stringify(fresh));
  } catch {
    // storageGuard handles quota
  }
  window.dispatchEvent(new Event(LOGS_STATE_EVENT));
  return fresh;
}

export function readLogsCheckoutSession(): LogsCheckoutSession | null {
  try {
    const raw = localStorage.getItem(LOGS_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.accountNumber === 'string' && typeof parsed.amountNGN === 'number') {
      return parsed as LogsCheckoutSession;
    }
  } catch {
    // ignore
  }
  return null;
}

export function createLogsCatalogCheckout(listing: LogsProfileListing): LogsCheckoutSession {
  const session: LogsCheckoutSession = {
    sessionId: `logs_ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'catalog',
    listingId: listing.id,
    accountName: listing.accountName,
    username: listing.username,
    avatarUrl: listing.avatarUrl,
    followersCount: listing.followersCount,
    followingCount: listing.followingCount,
    tierId: listing.tierId,
    location: listing.location || 'United States',
    bio: listing.bio,
    premiumTier: listing.premiumTier,
    accountNumber: generateTenDigitAccountNumber(),
    beneficiaryName: 'Logs.com Marketplace',
    amountNGN: listing.priceNGN,
    createdAt: getSimulatedTime(),
  };
  localStorage.setItem(LOGS_CHECKOUT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(LOGS_STATE_EVENT));
  return session;
}

export function createLogsCustomCheckout(params: {
  accountName: string;
  username: string;
  tierId: LogsTierId;
  location: string;
  bio?: string;
}): LogsCheckoutSession {
  const cleanName = params.accountName.trim();
  const cleanUsername = params.username
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .toLowerCase();
  const cleanLocation = params.location.trim() || 'United States';
  const cleanBio = (params.bio || '').trim().slice(0, 160);

  const { customPriceNGN, tier } = calculateCustomProfilePriceNGN(params.tierId);
  const followersCount = generateOrganicFollowerCount(tier.minFollowers, tier.maxFollowers);
  const followingCount = generateOrganicFollowerCount(95, 620);

  const session: LogsCheckoutSession = {
    sessionId: `logs_cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'custom',
    accountName: cleanName,
    username: cleanUsername,
    avatarUrl: getGeneratedXAvatarUrl(cleanUsername),
    followersCount,
    followingCount,
    tierId: params.tierId,
    location: cleanLocation,
    bio: cleanBio || `Verified custom X profile curated via Logs.com Marketplace.`,
    premiumTier: params.tierId === 'tier_1m' ? 'ultra' : params.tierId === 'tier_100k' ? 'premium' : null,
    accountNumber: generateTenDigitAccountNumber(),
    beneficiaryName: 'Logs.com Marketplace',
    amountNGN: customPriceNGN,
    createdAt: getSimulatedTime(),
  };
  localStorage.setItem(LOGS_CHECKOUT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(LOGS_STATE_EVENT));
  return session;
}

export function clearLogsCheckoutSession(): void {
  localStorage.removeItem(LOGS_CHECKOUT_KEY);
  window.dispatchEvent(new Event(LOGS_STATE_EVENT));
}

export function findMatchingLogsMoniPayTransfer(session: LogsCheckoutSession): string | null {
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
    // ignore parse errors
  }
  return null;
}

function generateSecureLogsPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let part = '';
  for (let i = 0; i < 6; i++) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  const num = Math.floor(10 + Math.random() * 89);
  return `Lx${part}!${num}`;
}

/**
 * Completes a verified Logs.com MoniPay purchase:
 * 1. Marks MoniPay tx consumed & clears persistent checkout modal
 * 2. Registers the purchased account directly into localStorage.xAccounts
 * 3. Removes the sold listing from localStorage.logsInventory
 * 4. Sends a confirmation email to Gmail from orders@logs.com with copyable Login Email & Password
 */
export function completeLogsCheckoutPayment(
  session: LogsCheckoutSession,
  matchedTxId: string
): DeliveredLogsAccount {
  markTxIdConsumed(matchedTxId);
  localStorage.removeItem(LOGS_CHECKOUT_KEY);

  const generatedPassword = generateSecureLogsPassword();
  const initialEmail = `${session.username}@logsmail.com`;

  const registeredUser = registerPurchasedXAccount({
    accountName: session.accountName,
    username: session.username,
    email: initialEmail,
    password: generatedPassword,
    followersCount: session.followersCount,
    followingCount: session.followingCount,
    avatarUrl: session.avatarUrl,
    bio: session.bio,
    location: session.location || 'United States',
    isNativeLocation: true,
    premiumTier: session.premiumTier,
  });

  // Ensure email reflects final registered username if deduplicated
  const finalLoginEmail = registeredUser.email;

  // Remove purchased listing from catalog inventory
  if (session.kind === 'catalog' && session.listingId) {
    try {
      const inv = ensureLogsInventory(getSimulatedTime());
      const nextProfiles = inv.profiles.filter((p) => p.id !== session.listingId);
      localStorage.setItem(
        LOGS_INVENTORY_KEY,
        JSON.stringify({
          lastRegenTime: inv.lastRegenTime,
          profiles: nextProfiles,
        })
      );
    } catch {
      // ignore
    }
  }

  const orderRef = `LOGS-${Math.floor(100000 + Math.random() * 900000)}`;
  const formattedFollowers = registeredUser.followersCount.toLocaleString();
  const formattedPrice = `₦${session.amountNGN.toLocaleString()}`;

  // Dispatch confirmation email into simulator's Gmail app from orders@logs.com
  // Formatted with `Login Email:` and `Password:` so Gmail's EmailBodyWithCopyButtons attaches Copy buttons!
  const mailBody = [
    `Order Confirmation · ${orderRef}`,
    ``,
    `Thank you for your purchase on Logs.com Marketplace. Your X (Twitter) account has been provisioned and is ready for immediate sign-in inside the X app.`,
    ``,
    `Account Summary`,
    `- Account Name: ${registeredUser.accountName}`,
    `- Username: @${registeredUser.username}`,
    `- Location: ${registeredUser.location}`,
    ...(registeredUser.bio ? [`- Bio: ${registeredUser.bio}`] : []),
    `- Followers: ${formattedFollowers}`,
    `- Order Type: ${session.kind === 'custom' ? 'Custom Build (2x Tier)' : 'Instant Catalog Drop'}`,
    `- Amount Paid: ${formattedPrice}`,
    ``,
    `Sign-In Credentials (Use in X App -> Log In)`,
    `- Login Email: ${finalLoginEmail}`,
    `- Password: ${generatedPassword}`,
    ``,
    `Open the X app, tap Log In, and enter the Login Email (or username) and Password above.`,
    ``,
    `— Logs.com Marketplace Fulfillment`,
  ].join('\n');

  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Logs.com Marketplace',
        senderEmail: 'orders@logs.com',
        subject: `Your X Account Credentials (@${registeredUser.username}) — ${orderRef}`,
        preview: `Account @${registeredUser.username} (${formattedFollowers} followers) is ready. Login Email & Password inside.`,
        body: mailBody,
      },
    })
  );

  // Also mirror into gmailInbox for cross-app consistency
  try {
    const rawInbox = localStorage.getItem('gmailInbox');
    const parsedInbox = rawInbox ? JSON.parse(rawInbox) : [];
    const entry = {
      id: `logs_mail_${Date.now()}`,
      from: 'orders@logs.com',
      sender: 'Logs.com Marketplace',
      subject: `Your X Account Credentials (@${registeredUser.username}) — ${orderRef}`,
      body: mailBody,
      timestamp: getSimulatedTime(),
    };
    const nextInbox = Array.isArray(parsedInbox) ? [entry, ...parsedInbox].slice(0, 25) : [entry];
    localStorage.setItem('gmailInbox', JSON.stringify(nextInbox));
  } catch {
    // ignore
  }

  window.dispatchEvent(new Event(LOGS_STATE_EVENT));

  return {
    user: registeredUser,
    loginEmail: finalLoginEmail,
    password: generatedPassword,
    amountNGN: session.amountNGN,
    orderRef,
    kind: session.kind,
  };
}
