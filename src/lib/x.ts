import { getSimulatedTime } from './time';
import {
  generateTenDigitAccountNumber,
  readConsumedTxIds,
  markTxIdConsumed,
} from './polanco';
import {
  DEFAULT_AD_COUNTRY,
  findWorldCountry,
  generateUniqueLeadPersona,
  generateRealisticPhoneForCountry,
} from './worldLocations';
import { generateForYouBatch } from './xForYouGenerator';

export const X_USER_KEY = 'xUser';
export const X_ACCOUNTS_KEY = 'xAccounts';
export const X_THEME_KEY = 'xTheme';
export const X_CHECKOUT_KEY = 'xCheckoutSession';
export const X_FOR_YOU_FEED_KEY = 'xForYouFeed';
export const X_FOR_YOU_LAST_REGEN_KEY = 'xForYouLastRegen';
export const FOR_YOU_REGEN_INTERVAL_MS = 600_000; // 10 minutes in ms

// Legacy flat keys (purged after one-time migration so they can never leak across accounts)
const LEGACY_TIMELINE_KEY = 'xTimeline';
const LEGACY_ACTIVE_ADS_KEY = 'xActiveAds';
const LEGACY_COMMENTS_KEY = 'xPostComments';
const LEGACY_CHATS_KEY = 'xChats';
const LEGACY_NOTIFICATIONS_KEY = 'xNotifications';
const LEGACY_PENDING_WA_HANDOFFS_KEY = 'xPendingWaHandoffs';

export const X_STATE_EVENT = 'x_state_updated';
export const X_THEME_EVENT = 'x_theme_changed';
export const WHATSAPP_EXTERNAL_EVENT = 'whatsapp_external_update';
export const WHATSAPP_PROFILE_EVENT = 'whatsapp_profile_updated';

export type XThemeMode = 'black' | 'white';
export type XPremiumTierId = 'plus' | 'premium' | 'super' | 'ultra';
export type XBillingCycle = 'monthly' | 'annual';
export type XAdObjective = 'Views' | 'Comments' | 'Chats';

export const NIGERIAN_STATES: string[] = [
  'Abia State',
  'Adamawa State',
  'Akwa Ibom State',
  'Anambra State',
  'Bauchi State',
  'Bayelsa State',
  'Benue State',
  'Borno State',
  'Cross River State',
  'Delta State',
  'Ebonyi State',
  'Edo State',
  'Ekiti State',
  'Enugu State',
  'Gombe State',
  'Imo State',
  'Jigawa State',
  'Kaduna State',
  'Kano State',
  'Katsina State',
  'Kebbi State',
  'Kogi State',
  'Kwara State',
  'Lagos State',
  'Nasarawa State',
  'Niger State',
  'Ogun State',
  'Ondo State',
  'Osun State',
  'Oyo State',
  'Plateau State',
  'Rivers State',
  'Sokoto State',
  'Taraba State',
  'Yobe State',
  'Zamfara State',
];

export const DEFAULT_X_LOCATION = 'Rivers State';

export interface XUser {
  id: string;
  fullName: string;
  accountName: string;
  email: string;
  username: string; // normalized without @
  password: string;
  bio: string;
  location: string;
  isNativeLocation?: boolean;
  website: string;
  birthDate: string;
  joinTimestamp: number;
  followersCount: number;
  followingCount: number;
  followingList: string[];
  profileImageId: string | null;
  profileAvatarUrl?: string | null;
  coverImageId: string | null;
  premiumTier: XPremiumTierId | null;
  premiumCycle: XBillingCycle | null;
  premiumActivatedAt: number | null;
  premiumExpiresAt: number | null;
}

export interface XPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatarId: string | null;
  authorAvatarUrl?: string | null;
  authorAvatarColor?: string;
  authorPremiumTier: XPremiumTierId | null;
  content: string;
  createdAt: number;
  likesCount: number;
  repostsCount: number;
  repliesCount: number;
  viewsCount: number;
  bookmarksCount?: number;
  likedByUser?: boolean;
  repostedByUser?: boolean;
  bookmarkedByUser?: boolean;
  mediaId?: string | null;
  isUserPost?: boolean;
  isBoosted?: boolean;
  boostObjective?: XAdObjective;
  boostBudgetPerDay?: number;
  boostDurationDays?: number;
  boostTotalNGN?: number;
  boostedAt?: number;
  boostTargetCountry?: string;
  boostTargetCountryCode?: string;
}

export interface XActiveAdCampaign {
  id: string;
  postId: string;
  dailyBudget: number;
  durationDays: number;
  totalBudget: number;
  objective: XAdObjective;
  targetCountry: string;
  targetCountryCode: string;
  maxLeadsCap: number;
  startTime: number;
  endTime: number;
  lastProcessedTime: number;
  status: 'active' | 'expired' | 'completed';
  reachGained: number;
  likesGained: number;
  repostsGained: number;
  bookmarksGained: number;
  followersGained: number;
  commentsGained: number;
  chatsGained: number;
}

export interface XPostComment {
  id: string;
  postId: string;
  authorName: string;
  authorUsername: string;
  authorColor: string;
  authorPremiumTier: XPremiumTierId | null;
  content: string;
  createdAt: number;
  likesCount: number;
  isFromAd?: boolean;
}

export interface XChatMessage {
  id: string;
  sender: 'them' | 'me';
  text: string;
  timestamp: number;
}

export interface XChatThread {
  id: string;
  peerName: string;
  peerUsername: string;
  peerColor: string;
  peerPremiumTier: XPremiumTierId | null;
  postId?: string;
  country?: string;
  countryCode?: string;
  waHandoffStatus?: 'none' | 'scheduled' | 'completed';
  waHandoffScheduledAt?: number;
  lastMessage: string;
  lastTimestamp: number;
  unread: boolean;
  messages: XChatMessage[];
}

export interface XPendingWaHandoff {
  id: string;
  threadId: string;
  peerName: string;
  peerUsername: string;
  country: string;
  countryCode: string;
  scheduledAt: number;
  createdAt: number;
  completed: boolean;
}

export interface CompletedWaHandoffNotice {
  peerName: string;
  waOpeningMessage: string;
  phone: string;
  country: string;
  timestamp: number;
}

export interface XNotificationItem {
  id: string;
  type: 'comment' | 'chat' | 'follower' | 'ad' | 'like';
  title: string;
  body: string;
  postId?: string;
  threadId?: string;
  createdAt: number;
  read: boolean;
}

/**
 * Strictly isolated per-account container stored under localStorage.xAccounts[usernameKey]
 */
export interface XAccountRecord {
  profile: XUser;
  followingList: string[];
  chats: XChatThread[];
  notifications: XNotificationItem[];
  activeAds: XActiveAdCampaign[];
  posts: XPost[];
  comments: XPostComment[];
  pendingWaHandoffs: XPendingWaHandoff[];
  likedPostIds: string[];
  repostedPostIds: string[];
  bookmarkedPostIds: string[];
  followedPostsCache: XPost[];
}

export interface XPremiumTierConfig {
  id: XPremiumTierId;
  name: string;
  monthlyNGN: number;
  annualNGN: number;
  checkmarkColor: 'blue' | 'yellow';
  longerPostsLabel: string;
  boostLabel: string;
  tagline: string;
  perks: string[];
}

export const X_PREMIUM_TIERS: XPremiumTierConfig[] = [
  {
    id: 'plus',
    name: 'Plus',
    monthlyNGN: 10000,
    annualNGN: 120000,
    checkmarkColor: 'blue',
    longerPostsLabel: '10 longer posts / month',
    boostLabel: 'Standard verification priority',
    tagline: 'Blue Checkmark & 10 longer posts/mo',
    perks: [
      'Blue Checkmark verification badge',
      '10 longer posts per month (up to 4,000 chars)',
      'Edit posts & fewer ads in timeline',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    monthlyNGN: 45000,
    annualNGN: 500000,
    checkmarkColor: 'blue',
    longerPostsLabel: '50 longer posts / month',
    boostLabel: 'More organic reply & feed boost',
    tagline: 'Plus benefits + 50 longer posts/mo + more boost',
    perks: [
      'Everything in Plus',
      '50 longer posts per month',
      'More organic boost on posts & replies',
    ],
  },
  {
    id: 'super',
    name: 'Super',
    monthlyNGN: 150000,
    annualNGN: 1750000,
    checkmarkColor: 'blue',
    longerPostsLabel: 'Unlimited longer posts',
    boostLabel: '10x algorithmic boost',
    tagline: 'Plus benefits + unlimited longer posts + 10x boost',
    perks: [
      'Everything in Plus & Premium',
      'Unlimited longer posts',
      '10x algorithmic timeline & reply boost',
    ],
  },
  {
    id: 'ultra',
    name: 'Ultra',
    monthlyNGN: 200000,
    annualNGN: 2400000,
    checkmarkColor: 'yellow',
    longerPostsLabel: 'Unlimited longer posts',
    boostLabel: '10x boost + Gold Prestige',
    tagline: 'Super benefits + exclusive Yellow Checkmark',
    perks: [
      'Everything in Super (unlimited long posts + 10x boost)',
      'Exclusive Yellow Checkmark badge',
      'Priority creator spotlight & ad credits eligibility',
    ],
  },
];

export interface XCheckoutSession {
  sessionId: string;
  kind: 'premium' | 'ads';
  accountNumber: string;
  accountName: 'X Subscriptions' | 'X Ads';
  amountNGN: number;
  createdAt: number;
  ownerUsername?: string;
  tierId?: XPremiumTierId;
  billingCycle?: XBillingCycle;
  targetPostId?: string;
  adBudgetPerDay?: number;
  adDurationDays?: number;
  adObjective?: XAdObjective;
  adTargetCountry?: string;
  adTargetCountryCode?: string;
}

const X_HANDOFF_REPLY_TEMPLATES: string[] = [
  "Ok, I'll chat you soon",
  'Got it, messaging you on WhatsApp now',
  "Alright, I'll reach out there",
  'Thanks! Saving your number and texting you on WhatsApp now',
  "Sure thing, I'll message you on WhatsApp shortly",
  'Okay dear, heading over to WhatsApp now',
];

const WA_OPENING_TEMPLATES: string[] = [
  'Hi, hello I came from X',
  "Hey, I'm reaching out from your X post",
  'Hello, we just spoke on X',
  'Hi there! Got your WhatsApp number from X Chats',
  'Hey! Messaging you here from X as we discussed',
];

const COMMENT_TEMPLATES: string[] = [
  'This popped up on my feed at the exact right time. Solid point!',
  'Honestly been saying this for weeks, glad someone finally put it out clearly.',
  'Heavy on this. Reposting so my timeline sees it too.',
  'Wait this actually caught my attention — dropping a follow right away.',
  'Needed to read this today. Clean delivery!',
  'Underrated take right here. More people need to see this.',
  'How do I get more info on this? Looks super promising.',
  'Respect the consistency, been seeing your updates gain real traction lately.',
  'Bookmarking this immediately so I can come back to it later.',
  'No lies detected. Straight facts from start to finish.',
  'Just came across this from my For You page — instant like.',
  'Love the energy here. Keep pushing!',
  'This is the kind of content I actually stay on X for.',
  'Real talk! Shared this with two friends already.',
  'Top tier post. Wishing you massive reach on this one.',
];

const DM_TEMPLATES: string[] = [
  'Hey! Just saw your promoted post on my timeline and had to reach out. Are you available to chat?',
  'Hi there, your post caught my eye right away. Can you share more details?',
  'Saw your post on X just now — really impressed. Would love to connect and discuss!',
  'Hello! Came straight from your post. How does this work and what are the next steps?',
  'Hey, loved what you shared on the timeline. Dropping a quick DM to inquire!',
  'Hi! Found your profile through your boosted post. Do you have a minute to talk?',
  'Just saw your post on my feed — definitely interested. Let me know when you are free.',
  'Greetings! Saw your update on X and wanted to ask a quick question about it.',
  'Hey there! Your post really resonated with me. Can we connect here in chats?',
  'Hi! Reaching out from your promoted post — looks super clean, tell me more!',
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function formatNGN(amount: number): string {
  return `₦${Math.round(Number(amount) || 0).toLocaleString('en-NG')}`;
}

export function readXTheme(): XThemeMode {
  const raw = localStorage.getItem(X_THEME_KEY);
  return raw === 'white' ? 'white' : 'black';
}

export function writeXTheme(theme: XThemeMode): void {
  localStorage.setItem(X_THEME_KEY, theme);
  window.dispatchEvent(new CustomEvent(X_THEME_EVENT, { detail: { theme } }));
  window.dispatchEvent(new Event(X_STATE_EVENT));
}

export function getActiveVpnInfo(): { country: string; server: string } | null {
  try {
    const rawActive = localStorage.getItem('activeVPN');
    if (rawActive) {
      try {
        const parsed = JSON.parse(rawActive);
        if (parsed && typeof parsed === 'object' && parsed.country) {
          return {
            country: String(parsed.country),
            server: String(parsed.server || parsed.country),
          };
        }
      } catch {
        const trimmed = rawActive.trim();
        if (trimmed && trimmed !== 'false' && trimmed !== 'null') {
          return {
            country: trimmed.split(' (')[0].trim() || trimmed,
            server: trimmed,
          };
        }
      }
    }

    const connected = localStorage.getItem('vpn_connected') === 'true';
    const server = localStorage.getItem('vpn_server');
    if (connected && server) {
      return {
        country: server.split(' (')[0].trim() || server,
        server,
      };
    }
  } catch {
    // ignore storage read error
  }
  return null;
}

/**
 * Formats large counts compactly for the X Profile page:
 * - Under 1,000: exact number (e.g. 842)
 * - 1,000 to 999,999: K format truncated to 1 decimal, dropping .0 (e.g. 2,300 -> 2.3K, 120,000 -> 120K)
 * - 1,000,000+: M format truncated to 1 decimal, dropping .0 (e.g. 3,965,032 -> 3.9M)
 */
export function formatCompactCount(num: number): string {
  const safe = Math.max(0, Math.floor(Number(num) || 0));
  if (safe < 1_000) return String(safe);
  if (safe < 1_000_000) {
    const k = Math.floor((safe / 1_000) * 10) / 10;
    return `${k % 1 === 0 ? Math.trunc(k) : k.toFixed(1)}K`;
  }
  const m = Math.floor((safe / 1_000_000) * 10) / 10;
  return `${m % 1 === 0 ? Math.trunc(m) : m.toFixed(1)}M`;
}

export function resolveDisplayedLocation(
  userLocation?: string,
  isNativeLocation?: boolean
): {
  label: string;
  isVpnOverridden: boolean;
  isNativeLocation: boolean;
} {
  const cleanLocation =
    userLocation && userLocation.trim() ? userLocation.trim() : DEFAULT_X_LOCATION;

  // Accounts purchased/created with a native country via logs.com always display
  // their clean registered country name with NO "(VPN)" tag.
  if (isNativeLocation) {
    return {
      label: cleanLocation,
      isVpnOverridden: false,
      isNativeLocation: true,
    };
  }

  const vpn = getActiveVpnInfo();
  if (vpn && vpn.country) {
    return {
      label: vpn.country,
      isVpnOverridden: true,
      isNativeLocation: false,
    };
  }

  return {
    label: cleanLocation,
    isVpnOverridden: false,
    isNativeLocation: false,
  };
}

// ============================================================================
// STRICT PER-ACCOUNT STORAGE ARCHITECTURE (localStorage.xAccounts[usernameKey])
// ============================================================================

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9_]/g, '');
}

function accountKeyFor(username: string): string {
  return normalizeUsername(username).toLowerCase();
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function createCleanAccountRecord(profile: XUser): XAccountRecord {
  const normalizedList = Array.isArray(profile.followingList)
    ? Array.from(new Set(profile.followingList.map((u) => u.toLowerCase())))
    : [];
  const cleanProfile: XUser = {
    ...profile,
    isNativeLocation: Boolean(profile.isNativeLocation),
    followingList: normalizedList,
    followingCount: Math.max(normalizedList.length, Number(profile.followingCount) || 0),
    followersCount: Math.max(0, Number(profile.followersCount) || 0),
    premiumTier: profile.premiumTier ?? null,
    premiumCycle: profile.premiumCycle ?? null,
    premiumActivatedAt: profile.premiumActivatedAt ?? null,
    premiumExpiresAt: profile.premiumExpiresAt ?? null,
  };
  return {
    profile: cleanProfile,
    followingList: normalizedList,
    chats: [],
    notifications: [],
    activeAds: [],
    posts: [],
    comments: [],
    pendingWaHandoffs: [],
    likedPostIds: [],
    repostedPostIds: [],
    bookmarkedPostIds: [],
    followedPostsCache: [],
  };
}

function normalizeAccountRecord(raw: any): XAccountRecord | null {
  if (!raw || typeof raw !== 'object') return null;

  // Handle legacy XUser object stored directly instead of XAccountRecord
  if (raw.username && !raw.profile) {
    return createCleanAccountRecord(raw as XUser);
  }

  if (!raw.profile || !raw.profile.username) return null;

  const list: string[] = Array.isArray(raw.followingList)
    ? Array.from(new Set(raw.followingList.map((u: any) => String(u).toLowerCase()).filter(Boolean)))
    : Array.isArray(raw.profile.followingList)
    ? Array.from(new Set(raw.profile.followingList.map((u: any) => String(u).toLowerCase()).filter(Boolean)))
    : [];

  const profile: XUser = {
    ...raw.profile,
    isNativeLocation: Boolean(raw.profile.isNativeLocation),
    followingList: list,
    followingCount: Math.max(list.length, Number(raw.profile.followingCount) || 0),
    followersCount: Math.max(0, Number(raw.profile.followersCount) || 0),
    premiumTier: raw.profile.premiumTier ?? null,
    premiumCycle: raw.profile.premiumCycle ?? null,
    premiumActivatedAt: raw.profile.premiumActivatedAt ?? null,
    premiumExpiresAt: raw.profile.premiumExpiresAt ?? null,
  };

  return {
    profile,
    followingList: list,
    chats: Array.isArray(raw.chats) ? raw.chats : [],
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
    activeAds: Array.isArray(raw.activeAds) ? raw.activeAds : [],
    posts: Array.isArray(raw.posts) ? raw.posts : [],
    comments: Array.isArray(raw.comments) ? raw.comments : [],
    pendingWaHandoffs: Array.isArray(raw.pendingWaHandoffs) ? raw.pendingWaHandoffs : [],
    likedPostIds: Array.isArray(raw.likedPostIds) ? raw.likedPostIds : [],
    repostedPostIds: Array.isArray(raw.repostedPostIds) ? raw.repostedPostIds : [],
    bookmarkedPostIds: Array.isArray(raw.bookmarkedPostIds) ? raw.bookmarkedPostIds : [],
    followedPostsCache: Array.isArray(raw.followedPostsCache) ? raw.followedPostsCache : [],
  };
}

export function readXAccountsMap(): Record<string, XAccountRecord> {
  let map: Record<string, XAccountRecord> = {};
  let needsSave = false;

  try {
    const raw = localStorage.getItem(X_ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // One-time migration from legacy array xAccounts -> master keyed object
        needsSave = true;
        const legacyActiveUser = safeReadJson<XUser | null>(X_USER_KEY, null);
        const legacyActiveKey = legacyActiveUser?.username
          ? accountKeyFor(legacyActiveUser.username)
          : null;

        const legacyChats = safeReadJson<XChatThread[]>(LEGACY_CHATS_KEY, []);
        const legacyNotifs = safeReadJson<XNotificationItem[]>(LEGACY_NOTIFICATIONS_KEY, []);
        const legacyAds = safeReadJson<XActiveAdCampaign[]>(LEGACY_ACTIVE_ADS_KEY, []);
        const legacyComments = safeReadJson<XPostComment[]>(LEGACY_COMMENTS_KEY, []);
        const legacyHandoffs = safeReadJson<XPendingWaHandoff[]>(LEGACY_PENDING_WA_HANDOFFS_KEY, []);
        const legacyTimeline = safeReadJson<XPost[]>(LEGACY_TIMELINE_KEY, []);

        for (const item of parsed) {
          const rec = normalizeAccountRecord(item);
          if (!rec) continue;
          const key = accountKeyFor(rec.profile.username);
          if (!key) continue;

          // Migrate legacy flat data ONLY to the account that owned it, never to others
          const ownedPosts = legacyTimeline.filter(
            (p) =>
              p.authorId === rec.profile.id ||
              (p.isUserPost && p.authorUsername?.toLowerCase() === key)
          );
          rec.posts = ownedPosts;

          if (legacyActiveKey && key === legacyActiveKey) {
            rec.chats = Array.isArray(legacyChats) ? legacyChats : [];
            rec.notifications = Array.isArray(legacyNotifs) ? legacyNotifs : [];
            rec.activeAds = Array.isArray(legacyAds) ? legacyAds : [];
            rec.comments = Array.isArray(legacyComments) ? legacyComments : [];
            rec.pendingWaHandoffs = Array.isArray(legacyHandoffs) ? legacyHandoffs : [];
          }
          map[key] = rec;
        }

        // Purge legacy shared keys so zero leakage can ever occur
        localStorage.removeItem(LEGACY_TIMELINE_KEY);
        localStorage.removeItem(LEGACY_ACTIVE_ADS_KEY);
        localStorage.removeItem(LEGACY_COMMENTS_KEY);
        localStorage.removeItem(LEGACY_CHATS_KEY);
        localStorage.removeItem(LEGACY_NOTIFICATIONS_KEY);
        localStorage.removeItem(LEGACY_PENDING_WA_HANDOFFS_KEY);
      } else if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          const rec = normalizeAccountRecord(v);
          if (rec) {
            const normKey = accountKeyFor(rec.profile.username) || k.toLowerCase();
            map[normKey] = rec;
          }
        }
      }
    }
  } catch {
    map = {};
  }

  // Ensure currently logged-in xUser has an isolated record in xAccounts
  const rawActiveUser = safeReadJson<XUser | null>(X_USER_KEY, null);
  if (rawActiveUser && rawActiveUser.username) {
    const activeKey = accountKeyFor(rawActiveUser.username);
    if (activeKey && !map[activeKey]) {
      map[activeKey] = createCleanAccountRecord(rawActiveUser);
      needsSave = true;
    }
  }

  if (needsSave) {
    try {
      localStorage.setItem(X_ACCOUNTS_KEY, JSON.stringify(map));
    } catch {
      // ignore quota errors
    }
  }

  return map;
}

function writeXAccountsMap(map: Record<string, XAccountRecord>): void {
  try {
    localStorage.setItem(X_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

function getActiveUsernameKey(): string | null {
  try {
    const raw = localStorage.getItem(X_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.username) return null;
    return accountKeyFor(String(parsed.username));
  } catch {
    return null;
  }
}

export function readActiveAccountRecord(): { key: string; record: XAccountRecord } | null {
  const key = getActiveUsernameKey();
  if (!key) return null;
  const map = readXAccountsMap();
  const record = map[key];
  if (!record) return null;
  return { key, record };
}

function saveAccountRecord(
  usernameKey: string,
  record: XAccountRecord,
  options?: { syncActiveUser?: boolean; emitEvent?: boolean }
): void {
  const map = readXAccountsMap();
  const syncedProfile: XUser = {
    ...record.profile,
    followingList: record.followingList,
    followingCount: record.followingList.length,
  };
  const nextRecord: XAccountRecord = {
    ...record,
    profile: syncedProfile,
  };
  map[usernameKey] = nextRecord;
  writeXAccountsMap(map);

  const activeKey = getActiveUsernameKey();
  if (options?.syncActiveUser !== false && activeKey === usernameKey) {
    localStorage.setItem(X_USER_KEY, JSON.stringify(syncedProfile));
  }
  if (options?.emitEvent !== false) {
    window.dispatchEvent(new Event(X_STATE_EVENT));
  }
}

export function readXUser(): XUser | null {
  const active = readActiveAccountRecord();
  return active ? active.record.profile : null;
}

export function readXAccounts(): XUser[] {
  return Object.values(readXAccountsMap()).map((r) => r.profile);
}

export function registerXAccount(input: {
  fullName: string;
  email: string;
  username: string;
  password: string;
  accountName: string;
}): { ok: true; user: XUser } | { ok: false; error: string } {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const username = normalizeUsername(input.username);
  const password = input.password;
  const accountName = input.accountName.trim() || fullName;

  if (!fullName || !email || !username || !password || !accountName) {
    return { ok: false, error: 'All sign up fields are required.' };
  }
  if (!email.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (username.length < 3) {
    return {
      ok: false,
      error: 'Username must be at least 3 characters (letters, numbers, underscore).',
    };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Password must be at least 4 characters.' };
  }

  const accountsMap = readXAccountsMap();
  const key = accountKeyFor(username);
  const conflict =
    Boolean(accountsMap[key]) ||
    Object.values(accountsMap).some((r) => r.profile.email.toLowerCase() === email);
  if (conflict) {
    return {
      ok: false,
      error: 'An account with this username or email already exists. Log in instead.',
    };
  }

  const nowSim = getSimulatedTime();
  // STRICT FRESH ACCOUNT INITIALIZATION: 0 followers, 0 following, empty lists & null premium
  const newUser: XUser = {
    id: `x_usr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fullName,
    accountName,
    email,
    username,
    password,
    bio: '',
    location: DEFAULT_X_LOCATION,
    website: '',
    birthDate: '',
    joinTimestamp: nowSim,
    followersCount: 0,
    followingCount: 0,
    followingList: [],
    profileImageId: null,
    coverImageId: null,
    premiumTier: null,
    premiumCycle: null,
    premiumActivatedAt: null,
    premiumExpiresAt: null,
  };

  const freshRecord: XAccountRecord = {
    profile: newUser,
    followingList: [],
    chats: [],
    notifications: [],
    activeAds: [],
    posts: [],
    comments: [],
    pendingWaHandoffs: [],
    likedPostIds: [],
    repostedPostIds: [],
    bookmarkedPostIds: [],
    followedPostsCache: [],
  };

  accountsMap[key] = freshRecord;
  writeXAccountsMap(accountsMap);
  localStorage.setItem(X_USER_KEY, JSON.stringify(newUser));
  localStorage.removeItem(X_CHECKOUT_KEY);

  ensureForYouFeed(nowSim);
  window.dispatchEvent(new Event(X_STATE_EVENT));
  return { ok: true, user: newUser };
}

export function getGeneratedXAvatarUrl(handle: string): string {
  const clean = handle.trim().replace(/^@+/, '') || 'x_user';
  return `https://i.pravatar.cc/150?u=${encodeURIComponent(clean)}`;
}

export function getFallbackXAvatarUrl(handle: string): string {
  const clean = handle.trim().replace(/^@+/, '') || 'x_user';
  return `https://picsum.photos/seed/${encodeURIComponent(clean)}/150/150`;
}

/**
 * Registers a purchased account from Safari's logs.com directly into localStorage.xAccounts
 * without overwriting the currently signed-in X session so the user can log into it at any time.
 */
export function registerPurchasedXAccount(params: {
  accountName: string;
  username: string;
  email: string;
  password: string;
  followersCount: number;
  followingCount?: number;
  avatarUrl: string;
  bio?: string;
  location?: string;
  isNativeLocation?: boolean;
  premiumTier?: XPremiumTierId | null;
}): XUser {
  const accountsMap = readXAccountsMap();
  const baseHandle =
    params.username
      .trim()
      .replace(/^@+/, '')
      .replace(/[^a-zA-Z0-9_]/g, '')
      .toLowerCase() || `loguser_${Math.floor(1000 + Math.random() * 9000)}`;

  let finalUsername = baseHandle;
  let suffix = 1;
  while (accountsMap[finalUsername]) {
    finalUsername = `${baseHandle}_${suffix}`;
    suffix += 1;
  }

  const finalEmail =
    params.email.trim().toLowerCase() || `${finalUsername}@logsmail.com`;
  const nowSim = getSimulatedTime();
  const displayName = params.accountName.trim() || finalUsername;
  const nativeLocation = params.location?.trim() || 'United States';

  const purchasedUser: XUser = {
    id: `x_log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fullName: displayName,
    accountName: displayName,
    email: finalEmail,
    username: finalUsername,
    password: params.password,
    bio: params.bio || '',
    location: nativeLocation,
    isNativeLocation: params.isNativeLocation ?? true,
    website: '',
    birthDate: '',
    joinTimestamp: Math.max(0, nowSim - Math.floor(120 + Math.random() * 900) * 86_400_000),
    followersCount: Math.max(0, Math.round(params.followersCount)),
    followingCount: Math.max(0, Math.round(params.followingCount ?? Math.floor(42 + Math.random() * 380))),
    followingList: [],
    profileImageId: null,
    profileAvatarUrl: params.avatarUrl || getGeneratedXAvatarUrl(finalUsername),
    coverImageId: null,
    premiumTier: params.premiumTier ?? null,
    premiumCycle: params.premiumTier ? 'annual' : null,
    premiumActivatedAt: params.premiumTier ? nowSim : null,
    premiumExpiresAt: params.premiumTier ? nowSim + 365 * 86_400_000 : null,
  };

  const freshRecord: XAccountRecord = {
    profile: purchasedUser,
    followingList: [],
    chats: [],
    notifications: [],
    activeAds: [],
    posts: [],
    comments: [],
    pendingWaHandoffs: [],
    likedPostIds: [],
    repostedPostIds: [],
    bookmarkedPostIds: [],
    followedPostsCache: [],
  };

  accountsMap[finalUsername] = freshRecord;
  writeXAccountsMap(accountsMap);
  window.dispatchEvent(new Event(X_STATE_EVENT));
  return purchasedUser;
}

export function loginXAccount(
  identifier: string,
  password: string
): { ok: true; user: XUser } | { ok: false; error: string } {
  const cleanId = identifier.trim().replace(/^@+/, '').toLowerCase();
  if (!cleanId || !password) {
    return { ok: false, error: 'Enter your username or email and password.' };
  }

  const accountsMap = readXAccountsMap();
  const matchEntry = Object.entries(accountsMap).find(
    ([key, rec]) =>
      (key === cleanId || rec.profile.email.toLowerCase() === cleanId) &&
      rec.profile.password === password
  );

  if (!matchEntry) {
    return { ok: false, error: 'Invalid username/email or password.' };
  }

  const [, record] = matchEntry;
  localStorage.setItem(X_USER_KEY, JSON.stringify(record.profile));
  localStorage.removeItem(X_CHECKOUT_KEY);

  ensureForYouFeed(getSimulatedTime());
  window.dispatchEvent(new Event(X_STATE_EVENT));
  return { ok: true, user: record.profile };
}

export function updateXUserProfile(
  updates: Partial<
    Pick<
      XUser,
      | 'fullName'
      | 'accountName'
      | 'bio'
      | 'location'
      | 'website'
      | 'birthDate'
      | 'profileImageId'
      | 'coverImageId'
    >
  >
): XUser | null {
  const active = readActiveAccountRecord();
  if (!active) return null;

  const updatedProfile: XUser = {
    ...active.record.profile,
    ...updates,
    location: active.record.profile.isNativeLocation
      ? active.record.profile.location || 'United States'
      : updates.location && updates.location.trim()
        ? updates.location
        : active.record.profile.location || DEFAULT_X_LOCATION,
  };

  const syncedPosts = active.record.posts.map((p) =>
    p.authorId === updatedProfile.id
      ? {
          ...p,
          authorName: updatedProfile.accountName || updatedProfile.fullName,
          authorUsername: updatedProfile.username,
          authorAvatarId: updatedProfile.profileImageId,
          authorPremiumTier: updatedProfile.premiumTier,
        }
      : p
  );

  saveAccountRecord(active.key, {
    ...active.record,
    profile: updatedProfile,
    posts: syncedPosts,
  });

  return updatedProfile;
}

export function logoutXUser(): void {
  localStorage.removeItem(X_USER_KEY);
  localStorage.removeItem(X_CHECKOUT_KEY);
  window.dispatchEvent(new Event(X_STATE_EVENT));
}

// ============================================================================
// 100-TWEET "FOR YOU" FEED + 10-MINUTE TIME-SYNCED REGENERATION
// ============================================================================

export function ensureForYouFeed(
  nowMs: number = getSimulatedTime()
): { feed: XPost[]; regenerated: boolean } {
  const rawLastRegen = localStorage.getItem(X_FOR_YOU_LAST_REGEN_KEY);
  const lastRegen = rawLastRegen ? parseInt(rawLastRegen, 10) : NaN;
  let existing: XPost[] = [];

  try {
    const rawFeed = localStorage.getItem(X_FOR_YOU_FEED_KEY);
    const parsed = rawFeed ? JSON.parse(rawFeed) : [];
    if (Array.isArray(parsed)) {
      existing = parsed as XPost[];
    }
  } catch {
    existing = [];
  }

  const elapsed = Number.isFinite(lastRegen) ? nowMs - lastRegen : Infinity;
  const shouldRegenerate =
    existing.length !== 100 ||
    !Number.isFinite(lastRegen) ||
    elapsed >= FOR_YOU_REGEN_INTERVAL_MS ||
    elapsed < -FOR_YOU_REGEN_INTERVAL_MS;

  if (shouldRegenerate) {
    const freshBatch = generateForYouBatch(nowMs, 100);
    try {
      localStorage.setItem(X_FOR_YOU_FEED_KEY, JSON.stringify(freshBatch));
      localStorage.setItem(X_FOR_YOU_LAST_REGEN_KEY, String(nowMs));
    } catch {
      // ignore storage quota errors
    }
    window.dispatchEvent(new Event(X_STATE_EVENT));
    return { feed: freshBatch, regenerated: true };
  }

  return { feed: existing, regenerated: false };
}

function hydratePostForAccount(post: XPost, record: XAccountRecord | null): XPost {
  if (!record) {
    return {
      ...post,
      likedByUser: false,
      repostedByUser: false,
      bookmarkedByUser: false,
    };
  }
  return {
    ...post,
    likedByUser: record.likedPostIds.includes(post.id),
    repostedByUser: record.repostedPostIds.includes(post.id),
    bookmarkedByUser: record.bookmarkedPostIds.includes(post.id),
  };
}

export function readXForYouFeed(nowMs: number = getSimulatedTime()): XPost[] {
  const { feed } = ensureForYouFeed(nowMs);
  const active = readActiveAccountRecord();
  const record = active?.record ?? null;
  return feed.map((p) => hydratePostForAccount(p, record));
}

export function readXUserPosts(): XPost[] {
  const active = readActiveAccountRecord();
  if (!active) return [];
  return active.record.posts.map((p) => hydratePostForAccount(p, active.record));
}

export function readXFollowingList(): string[] {
  const active = readActiveAccountRecord();
  return active ? active.record.followingList : [];
}

export function isFollowingXAccount(targetUsername: string): boolean {
  const clean = accountKeyFor(targetUsername);
  if (!clean) return false;
  return readXFollowingList().includes(clean);
}

export function toggleFollowXAccount(
  targetUsername: string,
  postSnapshot?: XPost
): { following: boolean; followingList: string[] } {
  const active = readActiveAccountRecord();
  if (!active) return { following: false, followingList: [] };

  const cleanTarget = accountKeyFor(targetUsername);
  if (!cleanTarget || cleanTarget === active.key) {
    return { following: false, followingList: active.record.followingList };
  }

  const exists = active.record.followingList.includes(cleanTarget);
  const nextList = exists
    ? active.record.followingList.filter((u) => u !== cleanTarget)
    : [cleanTarget, ...active.record.followingList];

  let nextFollowedCache = [...active.record.followedPostsCache];
  if (exists) {
    nextFollowedCache = nextFollowedCache.filter(
      (p) => accountKeyFor(p.authorUsername) !== cleanTarget
    );
  } else {
    const forYouMatches = readXForYouFeed().filter(
      (p) => accountKeyFor(p.authorUsername) === cleanTarget
    );
    const additions = postSnapshot ? [postSnapshot, ...forYouMatches] : forYouMatches;
    const seen = new Set(nextFollowedCache.map((p) => p.id));
    for (const p of additions) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        nextFollowedCache.unshift(p);
      }
    }
    nextFollowedCache = nextFollowedCache.slice(0, 80);
  }

  saveAccountRecord(active.key, {
    ...active.record,
    followingList: nextList,
    followedPostsCache: nextFollowedCache,
  });

  return { following: !exists, followingList: nextList };
}

export function readXFollowingFeed(nowMs: number = getSimulatedTime()): XPost[] {
  const active = readActiveAccountRecord();
  if (!active || active.record.followingList.length === 0) return [];

  const followingSet = new Set(active.record.followingList.map((u) => u.toLowerCase()));
  const { feed: forYouRaw } = ensureForYouFeed(nowMs);

  const combined = new Map<string, XPost>();
  for (const p of forYouRaw) {
    if (followingSet.has(accountKeyFor(p.authorUsername))) {
      combined.set(p.id, hydratePostForAccount(p, active.record));
    }
  }
  for (const p of active.record.followedPostsCache) {
    if (followingSet.has(accountKeyFor(p.authorUsername)) && !combined.has(p.id)) {
      combined.set(p.id, hydratePostForAccount(p, active.record));
    }
  }

  return Array.from(combined.values()).sort((a, b) => b.createdAt - a.createdAt);
}

export function readXTimeline(nowMs: number = getSimulatedTime()): XPost[] {
  const userPosts = readXUserPosts();
  const forYou = readXForYouFeed(nowMs);
  const seen = new Set<string>();
  const merged: XPost[] = [];

  for (const p of userPosts) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      merged.push(p);
    }
  }
  for (const p of forYou) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      merged.push(p);
    }
  }
  return merged;
}

export function createXPost(content: string, mediaId?: string | null): XPost | null {
  const active = readActiveAccountRecord();
  const cleanText = content.trim();
  if (!active || (!cleanText && !mediaId)) return null;

  const user = active.record.profile;
  const newPost: XPost = {
    id: `x_post_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorId: user.id,
    authorName: user.accountName || user.fullName,
    authorUsername: user.username,
    authorAvatarId: user.profileImageId,
    authorAvatarUrl: user.profileAvatarUrl || null,
    authorPremiumTier: user.premiumTier,
    content: cleanText,
    createdAt: getSimulatedTime(),
    likesCount: 0,
    repostsCount: 0,
    repliesCount: 0,
    viewsCount: 1,
    bookmarksCount: 0,
    likedByUser: false,
    repostedByUser: false,
    bookmarkedByUser: false,
    mediaId: mediaId || null,
    isUserPost: true,
  };

  saveAccountRecord(active.key, {
    ...active.record,
    posts: [newPost, ...active.record.posts],
  });

  return newPost;
}

export function toggleXPostInteraction(
  postId: string,
  action: 'like' | 'repost' | 'bookmark'
): XPost[] {
  const active = readActiveAccountRecord();
  if (!active) return readXTimeline();

  const rec = active.record;
  let likedPostIds = [...rec.likedPostIds];
  let repostedPostIds = [...rec.repostedPostIds];
  let bookmarkedPostIds = [...rec.bookmarkedPostIds];

  let delta = 0;
  if (action === 'like') {
    if (likedPostIds.includes(postId)) {
      likedPostIds = likedPostIds.filter((id) => id !== postId);
      delta = -1;
    } else {
      likedPostIds.unshift(postId);
      delta = 1;
    }
  } else if (action === 'repost') {
    if (repostedPostIds.includes(postId)) {
      repostedPostIds = repostedPostIds.filter((id) => id !== postId);
      delta = -1;
    } else {
      repostedPostIds.unshift(postId);
      delta = 1;
    }
  } else {
    if (bookmarkedPostIds.includes(postId)) {
      bookmarkedPostIds = bookmarkedPostIds.filter((id) => id !== postId);
      delta = -1;
    } else {
      bookmarkedPostIds.unshift(postId);
      delta = 1;
    }
  }

  const applyDelta = (p: XPost): XPost => {
    if (p.id !== postId) return p;
    if (action === 'like') {
      return { ...p, likesCount: Math.max(0, p.likesCount + delta) };
    }
    if (action === 'repost') {
      return { ...p, repostsCount: Math.max(0, p.repostsCount + delta) };
    }
    return { ...p, bookmarksCount: Math.max(0, (p.bookmarksCount || 0) + delta) };
  };

  // Update in account's own posts and followed cache
  const nextUserPosts = rec.posts.map(applyDelta);
  const nextFollowedCache = rec.followedPostsCache.map(applyDelta);

  // Also update count inside the shared For You feed if the tweet is from For You
  try {
    const rawForYou = localStorage.getItem(X_FOR_YOU_FEED_KEY);
    if (rawForYou) {
      const parsed = JSON.parse(rawForYou) as XPost[];
      if (Array.isArray(parsed) && parsed.some((p) => p.id === postId)) {
        const updatedForYou = parsed.map(applyDelta);
        localStorage.setItem(X_FOR_YOU_FEED_KEY, JSON.stringify(updatedForYou));
      }
    }
  } catch {
    // ignore
  }

  saveAccountRecord(active.key, {
    ...rec,
    posts: nextUserPosts,
    followedPostsCache: nextFollowedCache,
    likedPostIds: likedPostIds.slice(0, 400),
    repostedPostIds: repostedPostIds.slice(0, 400),
    bookmarkedPostIds: bookmarkedPostIds.slice(0, 400),
  });

  return readXTimeline();
}

// ============================================================================
// ACCOUNT-SCOPED COMMENTS, CHATS, NOTIFICATIONS & ACTIVE ADS
// ============================================================================

export function readXPostComments(postId?: string): XPostComment[] {
  const active = readActiveAccountRecord();
  if (!active) return [];
  const list = active.record.comments;
  return postId ? list.filter((c) => c.postId === postId) : list;
}

export function addUserCommentToXPost(postId: string, content: string): XPostComment | null {
  const active = readActiveAccountRecord();
  const clean = content.trim();
  if (!active || !clean) return null;

  const user = active.record.profile;
  const comment: XPostComment = {
    id: `x_cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    postId,
    authorName: user.accountName || user.fullName,
    authorUsername: user.username,
    authorColor: '#1D9BF0',
    authorPremiumTier: user.premiumTier,
    content: clean,
    createdAt: getSimulatedTime(),
    likesCount: 0,
    isFromAd: false,
  };

  const nextPosts = active.record.posts.map((p) =>
    p.id === postId ? { ...p, repliesCount: p.repliesCount + 1 } : p
  );
  const nextFollowedCache = active.record.followedPostsCache.map((p) =>
    p.id === postId ? { ...p, repliesCount: p.repliesCount + 1 } : p
  );

  try {
    const rawForYou = localStorage.getItem(X_FOR_YOU_FEED_KEY);
    if (rawForYou) {
      const parsed = JSON.parse(rawForYou) as XPost[];
      if (Array.isArray(parsed) && parsed.some((p) => p.id === postId)) {
        const updatedForYou = parsed.map((p) =>
          p.id === postId ? { ...p, repliesCount: p.repliesCount + 1 } : p
        );
        localStorage.setItem(X_FOR_YOU_FEED_KEY, JSON.stringify(updatedForYou));
      }
    }
  } catch {
    // ignore
  }

  saveAccountRecord(active.key, {
    ...active.record,
    posts: nextPosts,
    followedPostsCache: nextFollowedCache,
    comments: [comment, ...active.record.comments].slice(0, 250),
  });

  return comment;
}

export function readXChats(): XChatThread[] {
  const active = readActiveAccountRecord();
  return active ? active.record.chats : [];
}

export function readActiveWhatsAppPhone(): string {
  try {
    const activeId = localStorage.getItem('wa_active_account');
    const rawAccounts = localStorage.getItem('wa_accounts');
    if (rawAccounts) {
      const accounts = JSON.parse(rawAccounts);
      if (Array.isArray(accounts) && accounts.length > 0) {
        const match =
          (activeId && accounts.find((a: any) => a && a.id === activeId)) || accounts[0];
        if (match && typeof match.phone === 'string' && match.phone.trim()) {
          return match.phone.trim();
        }
      }
    }
    const rawProfile = localStorage.getItem('wa_profile');
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed && typeof parsed.phone === 'string' && parsed.phone.trim()) {
        return parsed.phone.trim();
      }
    }
  } catch {
    // ignore storage errors
  }
  return '+1 (555) 019-4820';
}

export function buildWaHandoffMessage(phone?: string): string {
  const num = (phone && phone.trim()) || readActiveWhatsAppPhone();
  return `Hello dear, here's my WhatsApp number, let's continue from there: ${num}`;
}

export function readPendingWaHandoffs(): XPendingWaHandoff[] {
  const active = readActiveAccountRecord();
  return active ? active.record.pendingWaHandoffs : [];
}

function pickRealisticHandoffDelayMs(): number {
  const r = Math.random();
  if (r < 0.35) {
    return (12 + Math.floor(Math.random() * 34)) * 1000;
  }
  if (r < 0.65) {
    return (1 + Math.floor(Math.random() * 16)) * 3_600_000 + Math.floor(Math.random() * 3_600_000);
  }
  if (r < 0.9) {
    return (1 + Math.floor(Math.random() * 4)) * 86_400_000 + Math.floor(Math.random() * 43_200_000);
  }
  return (5 + Math.floor(Math.random() * 10)) * 86_400_000;
}

export function scheduleXToWhatsAppHandoff(
  threadId: string,
  nowMs: number = getSimulatedTime()
): XPendingWaHandoff | null {
  const active = readActiveAccountRecord();
  if (!active) return null;

  const thread = active.record.chats.find((t) => t.id === threadId);
  if (!thread) return null;

  const alreadyPending = active.record.pendingWaHandoffs.find(
    (h) => h.threadId === threadId && !h.completed
  );
  if (alreadyPending) return alreadyPending;

  const resolvedCountry = findWorldCountry(thread.country || DEFAULT_AD_COUNTRY.name);
  const country = thread.country || resolvedCountry.name;
  const countryCode = thread.countryCode || resolvedCountry.dialCode;

  const delayMs = pickRealisticHandoffDelayMs();
  const scheduledAt = nowMs + delayMs;

  const entry: XPendingWaHandoff = {
    id: `wa_handoff_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    threadId: thread.id,
    peerName: thread.peerName,
    peerUsername: thread.peerUsername,
    country,
    countryCode,
    scheduledAt,
    createdAt: nowMs,
    completed: false,
  };

  const updatedChats = active.record.chats.map((t) =>
    t.id === threadId
      ? {
          ...t,
          country,
          countryCode,
          waHandoffStatus: 'scheduled' as const,
          waHandoffScheduledAt: scheduledAt,
        }
      : t
  );

  saveAccountRecord(active.key, {
    ...active.record,
    chats: updatedChats,
    pendingWaHandoffs: [entry, ...active.record.pendingWaHandoffs].slice(0, 100),
  });

  return entry;
}

export function sendXChatMessage(
  threadId: string,
  text: string,
  options?: { triggerWaHandoff?: boolean }
): XChatThread[] {
  const active = readActiveAccountRecord();
  const clean = text.trim();
  if (!active || !clean) return readXChats();

  const nowSim = getSimulatedTime();
  const nextChats = active.record.chats.map((t) => {
    if (t.id !== threadId) return t;
    const msg: XChatMessage = {
      id: `x_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'me',
      text: clean,
      timestamp: nowSim,
    };
    return {
      ...t,
      unread: false,
      lastMessage: clean,
      lastTimestamp: nowSim,
      messages: [...t.messages, msg],
    };
  });

  saveAccountRecord(active.key, {
    ...active.record,
    chats: nextChats,
  });

  const activePhone = readActiveWhatsAppPhone();
  const lower = clean.toLowerCase();
  const shouldTriggerHandoff =
    Boolean(options?.triggerWaHandoff) ||
    lower.includes('whatsapp number') ||
    (activePhone.length >= 6 && clean.includes(activePhone));

  if (shouldTriggerHandoff) {
    scheduleXToWhatsAppHandoff(threadId, nowSim);
    return readXChats();
  }

  return nextChats;
}

function formatWaMessageTime(tsMs: number): string {
  const d = new Date(tsMs);
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes < 10 ? '0' + minutes : minutes} ${ampm}`;
}

function injectConvertedLeadIntoWhatsApp(params: {
  peerName: string;
  country: string;
  countryCode: string;
  openingMessage: string;
  timestampMs: number;
}): { phone: string } {
  const activeAccountId = localStorage.getItem('wa_active_account') || 'wa_acc_default';
  const contactsAccKey = `wa_contacts_${activeAccountId}`;
  const messagesAccKey = `wa_messages_${activeAccountId}`;

  let contacts: any[] = [];
  try {
    const raw = localStorage.getItem(contactsAccKey) || localStorage.getItem('wa_contacts');
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) contacts = parsed;
  } catch {
    contacts = [];
  }

  let messagesMap: Record<string, any[]> = {};
  try {
    const raw =
      localStorage.getItem(messagesAccKey) ||
      localStorage.getItem('wa_messages') ||
      localStorage.getItem('whatsappChats');
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      messagesMap = parsed;
    }
  } catch {
    messagesMap = {};
  }

  let targetContact = contacts.find(
    (c) =>
      c &&
      typeof c.name === 'string' &&
      c.name.trim().toLowerCase() === params.peerName.trim().toLowerCase()
  );
  const phone =
    targetContact?.phone || generateRealisticPhoneForCountry(params.countryCode, params.country);

  if (!targetContact) {
    const contactId = `wa_c_xlead_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    targetContact = {
      id: contactId,
      name: params.peerName,
      phone,
      isFavorite: false,
      isGroup: false,
      unreadCount: 1,
      lastSeen: 'online',
      createdAt: params.timestampMs,
    };
    contacts = [targetContact, ...contacts];
  } else {
    contacts = contacts.map((c) =>
      c.id === targetContact.id
        ? { ...c, unreadCount: (Number(c.unreadCount) || 0) + 1, lastSeen: 'online' }
        : c
    );
  }

  const newWaMsg = {
    id: `wa_m_xlead_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    contactId: targetContact.id,
    sender: 'contact',
    type: 'text',
    text: params.openingMessage,
    timestamp: formatWaMessageTime(params.timestampMs),
    createdAt: params.timestampMs,
    status: 'double-grey',
  };

  const existingThreadMsgs = Array.isArray(messagesMap[targetContact.id])
    ? messagesMap[targetContact.id]
    : [];
  messagesMap[targetContact.id] = [...existingThreadMsgs, newWaMsg];

  try {
    localStorage.setItem(contactsAccKey, JSON.stringify(contacts));
    localStorage.setItem('wa_contacts', JSON.stringify(contacts));
    localStorage.setItem(messagesAccKey, JSON.stringify(messagesMap));
    localStorage.setItem('wa_messages', JSON.stringify(messagesMap));
    localStorage.setItem('whatsappChats', JSON.stringify(messagesMap));
  } catch {
    // ignore storage quota errors
  }

  window.dispatchEvent(new Event(WHATSAPP_EXTERNAL_EVENT));
  return { phone };
}

export function processPendingWaHandoffs(
  nowMs: number = getSimulatedTime()
): CompletedWaHandoffNotice[] {
  const active = readActiveAccountRecord();
  if (!active) return [];

  const handoffs = active.record.pendingWaHandoffs;
  if (handoffs.length === 0) return [];

  const due = handoffs.filter((h) => !h.completed && nowMs >= h.scheduledAt);
  if (due.length === 0) return [];

  const chats = [...active.record.chats];
  const newXNotifs: XNotificationItem[] = [];
  const completedNotices: CompletedWaHandoffNotice[] = [];
  const dueIds = new Set(due.map((d) => d.id));

  for (const h of due) {
    const eventTs = Math.min(nowMs, h.scheduledAt);
    const xReplyText = pickRandom(X_HANDOFF_REPLY_TEMPLATES);
    const waOpeningMessage = pickRandom(WA_OPENING_TEMPLATES);

    const threadIdx = chats.findIndex((t) => t.id === h.threadId);
    if (threadIdx >= 0) {
      const thread = chats[threadIdx];
      const replyMsg: XChatMessage = {
        id: `x_handoff_reply_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender: 'them',
        text: xReplyText,
        timestamp: eventTs,
      };
      chats[threadIdx] = {
        ...thread,
        lastMessage: xReplyText,
        lastTimestamp: eventTs,
        unread: true,
        waHandoffStatus: 'completed',
        messages: [...thread.messages, replyMsg],
      };
    }

    newXNotifs.unshift({
      id: `x_notif_handoff_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'chat',
      title: `${h.peerName} replied in X Chats`,
      body: xReplyText,
      threadId: h.threadId,
      createdAt: eventTs,
      read: false,
    });

    const { phone } = injectConvertedLeadIntoWhatsApp({
      peerName: h.peerName,
      country: h.country,
      countryCode: h.countryCode,
      openingMessage: waOpeningMessage,
      timestampMs: eventTs,
    });

    completedNotices.push({
      peerName: h.peerName,
      waOpeningMessage,
      phone,
      country: h.country,
      timestamp: eventTs,
    });
  }

  const nextHandoffs = handoffs.map((h) => (dueIds.has(h.id) ? { ...h, completed: true } : h));
  chats.sort((a, b) => b.lastTimestamp - a.lastTimestamp);

  saveAccountRecord(active.key, {
    ...active.record,
    chats: chats.slice(0, 80),
    pendingWaHandoffs: nextHandoffs,
    notifications: [...newXNotifs, ...active.record.notifications].slice(0, 80),
  });

  return completedNotices;
}

export function markXChatRead(threadId: string): XChatThread[] {
  const active = readActiveAccountRecord();
  if (!active) return [];
  const next = active.record.chats.map((t) => (t.id === threadId ? { ...t, unread: false } : t));
  saveAccountRecord(active.key, {
    ...active.record,
    chats: next,
  });
  return next;
}

export function readXNotifications(): XNotificationItem[] {
  const active = readActiveAccountRecord();
  return active ? active.record.notifications : [];
}

export function pushXNotifications(items: XNotificationItem[]): void {
  if (items.length === 0) return;
  const active = readActiveAccountRecord();
  if (!active) return;
  saveAccountRecord(
    active.key,
    {
      ...active.record,
      notifications: [...items, ...active.record.notifications].slice(0, 80),
    },
    { emitEvent: false }
  );
}

export function markAllXNotificationsRead(): XNotificationItem[] {
  const active = readActiveAccountRecord();
  if (!active) return [];
  const next = active.record.notifications.map((n) => ({ ...n, read: true }));
  saveAccountRecord(active.key, {
    ...active.record,
    notifications: next,
  });
  return next;
}

export function computeAdMaxLeadsCap(
  dailyBudget: number,
  durationDays: number,
  objective: XAdObjective
): number {
  const cleanBudget = Math.max(1000, Number(dailyBudget) || 1000);
  const cleanDays = Math.max(1, Number(durationDays) || 1);
  const units = (cleanBudget / 1000) * cleanDays;

  if (objective === 'Chats') {
    return Math.max(1, Math.min(80, Math.round(units * 1.6)));
  }
  if (objective === 'Comments') {
    return Math.max(1, Math.min(120, Math.round(units * 2.2)));
  }
  return 0;
}

export function readXActiveAds(): XActiveAdCampaign[] {
  const active = readActiveAccountRecord();
  if (!active) return [];

  const nowSim = getSimulatedTime();
  let mutated = false;

  const ads = active.record.activeAds.map((ad) => {
    const countryObj = findWorldCountry(ad.targetCountry || DEFAULT_AD_COUNTRY.name);
    const computedCap =
      typeof ad.maxLeadsCap === 'number' && ad.maxLeadsCap >= 0
        ? ad.maxLeadsCap
        : computeAdMaxLeadsCap(ad.dailyBudget, ad.durationDays, ad.objective);
    const shouldBeExpired =
      ad.status === 'completed' ||
      (ad.status === 'active' && nowSim >= ad.endTime && ad.lastProcessedTime >= ad.endTime);

    if (
      !ad.targetCountry ||
      !ad.targetCountryCode ||
      typeof ad.maxLeadsCap !== 'number' ||
      shouldBeExpired
    ) {
      mutated = true;
      return {
        ...ad,
        targetCountry: ad.targetCountry || countryObj.name,
        targetCountryCode: ad.targetCountryCode || countryObj.dialCode,
        maxLeadsCap: computedCap,
        status: shouldBeExpired ? ('expired' as const) : ad.status,
      };
    }
    return ad;
  });

  if (mutated) {
    saveAccountRecord(active.key, { ...active.record, activeAds: ads }, { emitEvent: false });
  }

  return ads;
}

// ============================================================================
// CHECKOUT SESSIONS (MONIPAY 10-DIGIT)
// ============================================================================

export function readXCheckoutSession(): XCheckoutSession | null {
  try {
    const raw = localStorage.getItem(X_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as XCheckoutSession;
    if (!parsed || !parsed.accountNumber) return null;
    const activeKey = getActiveUsernameKey();
    if (parsed.ownerUsername && activeKey && parsed.ownerUsername !== activeKey) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createXPremiumCheckoutSession(
  tier: XPremiumTierConfig,
  billingCycle: XBillingCycle
): XCheckoutSession {
  const amountNGN = billingCycle === 'annual' ? tier.annualNGN : tier.monthlyNGN;
  const session: XCheckoutSession = {
    sessionId: `x_prem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'premium',
    accountNumber: generateTenDigitAccountNumber(),
    accountName: 'X Subscriptions',
    amountNGN,
    createdAt: getSimulatedTime(),
    ownerUsername: getActiveUsernameKey() || undefined,
    tierId: tier.id,
    billingCycle,
  };
  localStorage.setItem(X_CHECKOUT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(X_STATE_EVENT));
  return session;
}

export function createXAdsCheckoutSession(params: {
  postId: string;
  budgetPerDay: number;
  durationDays: number;
  objective: XAdObjective;
  targetCountry?: string;
}): XCheckoutSession {
  const cleanBudget = Math.max(1000, Math.round(params.budgetPerDay));
  const cleanDuration = Math.max(1, Math.round(params.durationDays));
  const totalNGN = cleanBudget * cleanDuration;
  const countryObj = findWorldCountry(params.targetCountry || DEFAULT_AD_COUNTRY.name);

  const session: XCheckoutSession = {
    sessionId: `x_ads_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'ads',
    accountNumber: generateTenDigitAccountNumber(),
    accountName: 'X Ads',
    amountNGN: totalNGN,
    createdAt: getSimulatedTime(),
    ownerUsername: getActiveUsernameKey() || undefined,
    targetPostId: params.postId,
    adBudgetPerDay: cleanBudget,
    adDurationDays: cleanDuration,
    adObjective: params.objective,
    adTargetCountry: countryObj.name,
    adTargetCountryCode: countryObj.dialCode,
  };
  localStorage.setItem(X_CHECKOUT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(X_STATE_EVENT));
  return session;
}

export function clearXCheckoutSession(): void {
  localStorage.removeItem(X_CHECKOUT_KEY);
  window.dispatchEvent(new Event(X_STATE_EVENT));
}

export function findMatchingXMoniPayTransfer(session: XCheckoutSession): string | null {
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

export function completeXCheckoutPayment(
  session: XCheckoutSession,
  matchedTxId: string
): {
  kind: 'premium' | 'ads';
  user: XUser | null;
  post?: XPost | null;
  campaign?: XActiveAdCampaign | null;
} {
  markTxIdConsumed(matchedTxId);
  localStorage.removeItem(X_CHECKOUT_KEY);
  const nowSim = getSimulatedTime();

  const active = readActiveAccountRecord();
  if (!active) return { kind: session.kind, user: null };

  if (session.kind === 'premium' && session.tierId) {
    const durationMs =
      session.billingCycle === 'annual' ? 365 * 86_400_000 : 30 * 86_400_000;
    const updatedUser: XUser = {
      ...active.record.profile,
      premiumTier: session.tierId,
      premiumCycle: session.billingCycle || 'monthly',
      premiumActivatedAt: nowSim,
      premiumExpiresAt: nowSim + durationMs,
    };

    const syncedPosts = active.record.posts.map((p) =>
      p.authorId === updatedUser.id
        ? { ...p, authorPremiumTier: updatedUser.premiumTier }
        : p
    );

    saveAccountRecord(active.key, {
      ...active.record,
      profile: updatedUser,
      posts: syncedPosts,
    });

    return { kind: 'premium', user: updatedUser };
  }

  const durationDays = Math.max(1, session.adDurationDays || 1);
  const dailyBudget = Math.max(1000, session.adBudgetPerDay || 1000);
  const objective: XAdObjective = session.adObjective || 'Views';
  const countryObj = findWorldCountry(session.adTargetCountry || DEFAULT_AD_COUNTRY.name);
  const targetCountry = session.adTargetCountry || countryObj.name;
  const targetCountryCode = session.adTargetCountryCode || countryObj.dialCode;
  const maxLeadsCap = computeAdMaxLeadsCap(dailyBudget, durationDays, objective);

  let boostedPost: XPost | null = null;
  let updatedPosts = active.record.posts.map((p) => {
    if (p.id !== session.targetPostId) return p;
    boostedPost = {
      ...p,
      isBoosted: true,
      boostObjective: objective,
      boostBudgetPerDay: dailyBudget,
      boostDurationDays: durationDays,
      boostTotalNGN: session.amountNGN,
      boostedAt: nowSim,
      boostTargetCountry: targetCountry,
      boostTargetCountryCode: targetCountryCode,
    };
    return boostedPost;
  });

  // If user boosted a post from the For You feed, clone it into their boosted posts list so campaign metrics track cleanly per account
  if (!boostedPost && session.targetPostId) {
    const matchInFeed = readXForYouFeed(nowSim).find((p) => p.id === session.targetPostId);
    if (matchInFeed) {
      boostedPost = {
        ...matchInFeed,
        isBoosted: true,
        boostObjective: objective,
        boostBudgetPerDay: dailyBudget,
        boostDurationDays: durationDays,
        boostTotalNGN: session.amountNGN,
        boostedAt: nowSim,
        boostTargetCountry: targetCountry,
        boostTargetCountryCode: targetCountryCode,
      };
      updatedPosts = [boostedPost, ...updatedPosts];
    }
  }

  const newCampaign: XActiveAdCampaign = {
    id: `x_ad_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    postId: session.targetPostId || '',
    dailyBudget,
    durationDays,
    totalBudget: session.amountNGN,
    objective,
    targetCountry,
    targetCountryCode,
    maxLeadsCap,
    startTime: nowSim,
    endTime: nowSim + durationDays * 86_400_000,
    lastProcessedTime: nowSim,
    status: 'active',
    reachGained: 0,
    likesGained: 0,
    repostsGained: 0,
    bookmarksGained: 0,
    followersGained: 0,
    commentsGained: 0,
    chatsGained: 0,
  };

  const adStartNotif: XNotificationItem = {
    id: `x_notif_adstart_${Date.now()}`,
    type: 'ad',
    title: `X Ads Campaign Live (${objective})`,
    body: `Promoting in ${targetCountry} (${targetCountryCode}) at ${formatNGN(dailyBudget)}/day for ${durationDays} day(s).`,
    postId: newCampaign.postId,
    createdAt: nowSim,
    read: false,
  };

  saveAccountRecord(active.key, {
    ...active.record,
    posts: updatedPosts,
    activeAds: [newCampaign, ...active.record.activeAds],
    notifications: [adStartNotif, ...active.record.notifications].slice(0, 80),
  });

  return { kind: 'ads', user: active.record.profile, post: boostedPost, campaign: newCampaign };
}

// ============================================================================
// ORGANIC AD PROMOTION ENGINE (Strictly Account-Isolated)
// ============================================================================

function getPremiumBoostMultiplier(tier?: XPremiumTierId | null): number {
  switch (tier) {
    case 'ultra':
      return 6.0;
    case 'super':
      return 4.5;
    case 'premium':
      return 2.0;
    case 'plus':
      return 1.25;
    default:
      return 1.0;
  }
}

export interface XAdGrowthTickSummary {
  changed: boolean;
  totalViewsAdded: number;
  totalCommentsAdded: number;
  totalChatsAdded: number;
  totalFollowersAdded: number;
  alertTitle?: string;
  alertBody?: string;
}

export function processActiveXAdsTick(nowMs: number = getSimulatedTime()): XAdGrowthTickSummary {
  const active = readActiveAccountRecord();
  if (!active || active.record.activeAds.length === 0) {
    return {
      changed: false,
      totalViewsAdded: 0,
      totalCommentsAdded: 0,
      totalChatsAdded: 0,
      totalFollowersAdded: 0,
    };
  }

  const rec = active.record;
  const user = rec.profile;
  const premiumMultiplier = getPremiumBoostMultiplier(user.premiumTier);
  const posts = [...rec.posts];
  const comments = [...rec.comments];
  const chats = [...rec.chats];
  const newNotifications: XNotificationItem[] = [];

  let changed = false;
  let totalViewsAdded = 0;
  let totalLikesAdded = 0;
  let totalCommentsAdded = 0;
  let totalChatsAdded = 0;
  let totalFollowersAdded = 0;
  let latestCommentAuthor = '';
  let latestChatAuthor = '';
  let latestChatPreview = '';

  const postMap = new Map<string, XPost>();
  for (const p of posts) {
    postMap.set(p.id, { ...p });
  }

  const existingChatNames = new Set<string>(
    chats.map((c) => c.peerName.trim().toLowerCase())
  );

  const nextAds: XActiveAdCampaign[] = rec.activeAds.map((ad) => {
    if (ad.status === 'expired' || ad.status === 'completed') {
      return ad;
    }

    if (ad.lastProcessedTime >= ad.endTime) {
      changed = true;
      return { ...ad, status: 'expired' as const };
    }

    const isNowExpired = nowMs >= ad.endTime;
    const effectiveNow = Math.min(nowMs, ad.endTime);
    const elapsedMs = Math.max(0, effectiveNow - ad.lastProcessedTime);

    if (elapsedMs < 3500 && !isNowExpired) {
      return ad;
    }

    const post = postMap.get(ad.postId);
    if (!post) {
      changed = true;
      return {
        ...ad,
        lastProcessedTime: effectiveNow,
        status: isNowExpired ? ('expired' as const) : ad.status,
      };
    }

    changed = true;

    const totalDurationMs = Math.max(1, ad.endTime - ad.startTime);
    const progressFraction = Math.min(
      1,
      Math.max(0, (effectiveNow - ad.startTime) / totalDurationMs)
    );
    const cap =
      typeof ad.maxLeadsCap === 'number'
        ? ad.maxLeadsCap
        : computeAdMaxLeadsCap(ad.dailyBudget, ad.durationDays, ad.objective);

    const budgetScale = Math.pow(Math.max(1000, ad.dailyBudget) / 1000, 0.88);
    const jitter = 0.72 + Math.random() * 0.56;
    const isSkipJump = elapsedMs >= 60_000;

    let viewsDelta = 0;
    let likesDelta = 0;
    let repostsDelta = 0;
    let bookmarksDelta = 0;
    let followersDelta = 0;
    let commentsToInject = 0;
    let chatsToInject = 0;

    if (isSkipJump) {
      const elapsedHours = elapsedMs / 3_600_000;
      const baseViewsPerHour = ad.objective === 'Views' ? 185 : 125;
      viewsDelta = Math.max(
        3,
        Math.round(elapsedHours * baseViewsPerHour * budgetScale * premiumMultiplier * jitter)
      );
      const likeRate = ad.objective === 'Views' ? 0.052 : 0.062;
      likesDelta = Math.max(0, Math.round(viewsDelta * likeRate * (0.7 + Math.random() * 0.6)));
      repostsDelta = Math.max(0, Math.round(viewsDelta * 0.009 * (0.6 + Math.random() * 0.8)));
      bookmarksDelta = Math.max(0, Math.round(viewsDelta * 0.008 * (0.6 + Math.random() * 0.8)));
      followersDelta = Math.max(
        0,
        Math.round(
          viewsDelta * (ad.objective === 'Views' ? 0.0055 : 0.0032) * (0.5 + Math.random() * 0.9)
        )
      );

      if (ad.objective === 'Comments') {
        const remaining = Math.max(0, cap - ad.commentsGained);
        const targetByNow = isNowExpired ? cap : Math.round(cap * progressFraction);
        const owed = Math.max(0, targetByNow - ad.commentsGained);
        commentsToInject = Math.min(remaining, Math.min(12, owed));
      } else if (ad.objective === 'Chats') {
        const remaining = Math.max(0, cap - ad.chatsGained);
        const targetByNow = isNowExpired ? cap : Math.round(cap * progressFraction);
        const owed = Math.max(0, targetByNow - ad.chatsGained);
        chatsToInject = Math.min(remaining, Math.min(12, owed));
      }
    } else {
      const tickSeconds = Math.max(4, elapsedMs / 1000);
      const liveBase = (tickSeconds / 6) * (ad.objective === 'Views' ? 4.2 : 2.8);
      viewsDelta = Math.max(1, Math.round(liveBase * budgetScale * Math.sqrt(premiumMultiplier) * jitter));

      if (Math.random() < Math.min(0.85, 0.32 * budgetScale)) {
        likesDelta = Math.max(1, Math.round(viewsDelta * (0.08 + Math.random() * 0.12)));
      }
      if (Math.random() < Math.min(0.45, 0.12 * budgetScale)) {
        repostsDelta = 1;
      }
      if (Math.random() < Math.min(0.4, 0.1 * budgetScale)) {
        bookmarksDelta = 1;
      }
      if (ad.objective === 'Views' && Math.random() < Math.min(0.35, 0.11 * budgetScale)) {
        followersDelta = 1;
      }

      if (ad.objective === 'Comments') {
        const remaining = Math.max(0, cap - ad.commentsGained);
        if (remaining > 0) {
          const commentChance = Math.min(0.42, 0.14 + 0.06 * Math.sqrt(budgetScale));
          if (Math.random() < commentChance) {
            commentsToInject = 1;
          }
        }
      } else if (ad.objective === 'Chats') {
        const remaining = Math.max(0, cap - ad.chatsGained);
        if (remaining > 0) {
          const chatChance = Math.min(0.38, 0.12 + 0.06 * Math.sqrt(budgetScale));
          if (Math.random() < chatChance) {
            chatsToInject = 1;
          }
        }
      }
    }

    post.viewsCount = (post.viewsCount || 0) + viewsDelta;
    post.likesCount = (post.likesCount || 0) + likesDelta;
    post.repostsCount = (post.repostsCount || 0) + repostsDelta;
    post.bookmarksCount = (post.bookmarksCount || 0) + bookmarksDelta;

    totalViewsAdded += viewsDelta;
    totalLikesAdded += likesDelta;
    totalFollowersAdded += followersDelta;

    for (let i = 0; i < commentsToInject; i++) {
      const persona = generateUniqueLeadPersona(ad.targetCountry, Array.from(existingChatNames));
      existingChatNames.add(persona.name.toLowerCase());
      const replyText = pickRandom(COMMENT_TEMPLATES);
      const tsOffset =
        commentsToInject > 1
          ? Math.floor(((i + 1) / (commentsToInject + 1)) * elapsedMs)
          : elapsedMs;
      const commentTs = Math.min(effectiveNow, ad.lastProcessedTime + tsOffset);
      const organicTier: XPremiumTierId | null = Math.random() < 0.18 ? 'plus' : null;

      comments.unshift({
        id: `x_cmt_ad_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        postId: post.id,
        authorName: persona.name,
        authorUsername: persona.username,
        authorColor: persona.color,
        authorPremiumTier: organicTier,
        content: replyText,
        createdAt: commentTs,
        likesCount: Math.floor(Math.random() * 6),
        isFromAd: true,
      });

      post.repliesCount = (post.repliesCount || 0) + 1;
      totalCommentsAdded += 1;
      latestCommentAuthor = `@${persona.username}`;

      newNotifications.unshift({
        id: `x_notif_cmt_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'comment',
        title: `${persona.name} replied to your promoted post`,
        body: `"${replyText}"`,
        postId: post.id,
        createdAt: commentTs,
        read: false,
      });
    }

    for (let i = 0; i < chatsToInject; i++) {
      const persona = generateUniqueLeadPersona(ad.targetCountry, Array.from(existingChatNames));
      existingChatNames.add(persona.name.toLowerCase());

      const dmText = pickRandom(DM_TEMPLATES);
      const tsOffset =
        chatsToInject > 1
          ? Math.floor(((i + 1) / (chatsToInject + 1)) * elapsedMs)
          : elapsedMs;
      const dmTs = Math.min(effectiveNow, ad.lastProcessedTime + tsOffset);
      const organicTier: XPremiumTierId | null = Math.random() < 0.16 ? 'plus' : null;

      const newMsg: XChatMessage = {
        id: `x_dm_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        sender: 'them',
        text: dmText,
        timestamp: dmTs,
      };

      const threadId = `x_chat_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
      chats.unshift({
        id: threadId,
        peerName: persona.name,
        peerUsername: persona.username,
        peerColor: persona.color,
        peerPremiumTier: organicTier,
        postId: post.id,
        country: persona.country,
        countryCode: persona.countryCode,
        waHandoffStatus: 'none',
        lastMessage: dmText,
        lastTimestamp: dmTs,
        unread: true,
        messages: [newMsg],
      });

      totalChatsAdded += 1;
      latestChatAuthor = persona.name;
      latestChatPreview = dmText;

      newNotifications.unshift({
        id: `x_notif_dm_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'chat',
        title: `New message from ${persona.name}`,
        body: dmText,
        postId: post.id,
        threadId,
        createdAt: dmTs,
        read: false,
      });
    }

    if (followersDelta > 0 && isSkipJump) {
      newNotifications.unshift({
        id: `x_notif_flw_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'follower',
        title: `+${followersDelta} new follower${followersDelta > 1 ? 's' : ''}`,
        body: `Your promoted post brought in new profile followers organically.`,
        postId: post.id,
        createdAt: effectiveNow,
        read: false,
      });
    }

    const updatedCampaign: XActiveAdCampaign = {
      ...ad,
      maxLeadsCap: cap,
      lastProcessedTime: effectiveNow,
      status: isNowExpired ? 'expired' : 'active',
      reachGained: ad.reachGained + viewsDelta,
      likesGained: ad.likesGained + likesDelta,
      repostsGained: ad.repostsGained + repostsDelta,
      bookmarksGained: ad.bookmarksGained + bookmarksDelta,
      followersGained: ad.followersGained + followersDelta,
      commentsGained: ad.commentsGained + commentsToInject,
      chatsGained: ad.chatsGained + chatsToInject,
    };

    if (isNowExpired) {
      newNotifications.unshift({
        id: `x_notif_addone_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'ad',
        title: `Ad Campaign Expired (${ad.objective})`,
        body: `Ended in ${ad.targetCountry} with +${updatedCampaign.reachGained.toLocaleString()} views and +${updatedCampaign.chatsGained || updatedCampaign.commentsGained || updatedCampaign.likesGained} engagements.`,
        postId: post.id,
        createdAt: ad.endTime,
        read: false,
      });
    }

    return updatedCampaign;
  });

  if (!changed) {
    return {
      changed: false,
      totalViewsAdded: 0,
      totalCommentsAdded: 0,
      totalChatsAdded: 0,
      totalFollowersAdded: 0,
    };
  }

  const nextPosts = posts.map((p) => postMap.get(p.id) || p);
  chats.sort((a, b) => b.lastTimestamp - a.lastTimestamp);

  const updatedProfile: XUser = {
    ...user,
    followersCount: (user.followersCount || 0) + totalFollowersAdded,
  };

  saveAccountRecord(active.key, {
    ...rec,
    profile: updatedProfile,
    posts: nextPosts,
    activeAds: nextAds,
    comments: comments.slice(0, 250),
    chats: chats.slice(0, 80),
    notifications: [...newNotifications, ...rec.notifications].slice(0, 80),
  });

  let alertTitle: string | undefined;
  let alertBody: string | undefined;
  if (totalChatsAdded > 0) {
    alertTitle = 'X Chats';
    alertBody =
      totalChatsAdded === 1
        ? `${latestChatAuthor}: ${latestChatPreview}`
        : `${latestChatAuthor} and ${totalChatsAdded - 1} other(s) messaged you from your X Ad.`;
  } else if (totalCommentsAdded > 0) {
    alertTitle = 'X Notifications';
    alertBody =
      totalCommentsAdded === 1
        ? `${latestCommentAuthor} replied to your promoted post.`
        : `${latestCommentAuthor} and ${totalCommentsAdded - 1} others replied to your promoted post.`;
  } else if (totalLikesAdded >= 15 && totalViewsAdded >= 200) {
    alertTitle = 'X Ads';
    alertBody = `Your promoted post gained +${formatCompactCount(totalViewsAdded)} organic views and +${formatCompactCount(totalLikesAdded)} likes.`;
  }

  return {
    changed: true,
    totalViewsAdded,
    totalCommentsAdded,
    totalChatsAdded,
    totalFollowersAdded,
    alertTitle,
    alertBody,
  };
}

export function formatAdRemaining(endTimeMs: number, nowMs: number = getSimulatedTime()): string {
  const rem = Math.max(0, endTimeMs - nowMs);
  if (rem === 0) return 'Expired';
  const days = Math.floor(rem / 86_400_000);
  const hours = Math.floor((rem % 86_400_000) / 3_600_000);
  const mins = Math.floor((rem % 3_600_000) / 60_000);
  if (days > 0) return `${days}d ${hours}h remaining`;
  if (hours > 0) return `${hours}h ${mins}m remaining`;
  return `${Math.max(1, mins)}m remaining`;
}

export function formatRelativeXTime(timestampMs: number, nowMs: number = getSimulatedTime()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 60) return `${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return new Date(timestampMs).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatJoinDate(timestampMs: number): string {
  return new Date(timestampMs).toLocaleDateString([], {
    month: 'long',
    year: 'numeric',
  });
}
