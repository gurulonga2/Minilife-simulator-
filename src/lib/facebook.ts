import { getSimulatedTime } from './time';
import type { FileAttachmentMeta } from './filesSession';
import { ToolsChatAttachment } from './toolsCom';
import { getActiveVpnInfo } from './x';
import { getActiveVpnTierSpec, VpnTierId } from './vpnSubscription';
import { deleteFacebookAccountMedia } from './facebookDb';

export const FB_ACCOUNTS_KEY = 'fbAccounts';
export const FB_ACTIVE_ACCOUNT_KEY = 'fbActiveAccountId';
export const FB_PENDING_SIGNUP_KEY = 'fbPendingSignup';
export const FB_THEME_KEY = 'fbTheme';
export const FB_USER_POSTS_KEY = 'fbUserPosts';
export const FB_MESSENGER_KEY = 'fbMessengerChats';
export const FB_THEME_EVENT = 'facebook_theme_changed';
export const FB_STATE_EVENT = 'facebook_state_changed';

export const MAX_PAGES_PER_ACCOUNT = 2;

export type FacebookThemeMode = 'light' | 'dark';
export type FacebookGender = 'Male' | 'Female';
export type FacebookPageType = 'Business' | 'Creator';

export interface FollowedFacebookCreator {
  creatorId: string;
  name: string;
  avatarUrl: string;
  verified: boolean;
  category: string;
  region: string;
  followedAt: number;
}

export interface FacebookPage {
  id: string;
  name: string;
  category: string;
  pageType: FacebookPageType;
  bio: string;
  note?: string;
  followersCount: number;
  followingCount?: number;
  likesCount: number;
  hasAvatar: boolean;
  hasCover: boolean;
  createdAt: number;
  disabled?: boolean;
  disabledAt?: number;
  disableReason?: string;
  appealSubmitted?: boolean;
  disableEmailSent?: boolean;
  banScheduledAt?: number | null;
  vpnBanScheduledAt?: number | null;
  vpnBanTier?: VpnTierId | null;
}

export interface FacebookFriendRequest {
  personId: string;
  name: string;
  avatarUrl: string;
  avatarBg: string;
  location: string;
  verified: boolean;
  category: string;
  mutualCount: number;
  sentAt: number;
  willAcceptAt: number | null; // null = never answered
  delayHint: string;
}

export interface FacebookFriend {
  personId: string;
  name: string;
  avatarUrl: string;
  avatarBg: string;
  location: string;
  verified: boolean;
  category: string;
  mutualCount: number;
  acceptedAt: number;
}

export interface FacebookAccount {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: FacebookGender;
  birthday: {
    day: number;
    month: number; // 1-12
    year: number;
  };
  contactMethod: 'email' | 'mobile';
  email?: string;
  mobile?: string;
  password: string;
  bio: string;
  note: string;
  work: string;
  education: string;
  livesIn: string;
  hometown: string;
  relationship: string;
  hasProfilePicture: boolean;
  hasCoverPhoto: boolean;
  followedCreators: FollowedFacebookCreator[];
  pages: FacebookPage[];
  activePageId?: string | null;
  friendRequests: FacebookFriendRequest[];
  friends: FacebookFriend[];
  isPurchasedAccount?: boolean;
  accountAgeYears?: number;
  accountCountry?: string;
  originalCountry?: string;
  numberLocationResetAt?: number | null;
  durabilityScore?: number;
  purchasedTier?: string;
  purchasedMaxDays?: number;
  disabled?: boolean;
  disabledAt?: number;
  disableReason?: string;
  appealDeadline?: number;
  appealSubmitted?: boolean;
  disableEmailSent?: boolean;
  organicBanScheduledAt?: number | null;
  vpnBanScheduledAt?: number | null;
  vpnBanTier?: VpnTierId | null;
  createdAt: number;
}

export interface PendingFacebookSignup {
  step: 1 | 2 | 'gender' | 3 | 4 | 'verify' | 5;
  firstName: string;
  lastName: string;
  day: number;
  month: number;
  year: number;
  gender: FacebookGender;
  contactMethod: 'email' | 'mobile';
  email: string;
  mobile: string;
  password: string;
  verificationCode: string;
  verificationSentAt?: number;
  createdAccountId?: string;
  otpTarget?: 'gmail' | 'everythingfb';
  everythingFbItemId?: string | null;
  everythingFbCountry?: string | null;
  everythingFbDurability?: number | null;
  resendAttempts?: number;
  resendAvailableAt?: number | null;
}

export interface FacebookPostMusicTrack {
  id: string;
  title: string;
  artist: string;
  album?: string;
  coverGradient: string;
  duration: number;
}

export interface FacebookUserPost {
  id: string;
  accountId: string;
  authorName: string;
  pageId?: string;
  text: string;
  bgGradient?: string;
  mediaKey?: string;
  mediaKeys?: string[];
  musicTrack?: FacebookPostMusicTrack;
  createdAt: number;
  likes: number;
  likedByMe: boolean;
  comments: Array<{
    id: string;
    author: string;
    text: string;
    timeLabel: string;
  }>;
  shares: number;
}

export function getPostMediaKeys(post: Pick<FacebookUserPost, 'mediaKey' | 'mediaKeys'>): string[] {
  if (Array.isArray(post.mediaKeys) && post.mediaKeys.length > 0) {
    return post.mediaKeys.filter((k): k is string => typeof k === 'string' && k.length > 0);
  }
  return post.mediaKey ? [post.mediaKey] : [];
}

export interface FacebookMessengerMessage {
  id: string;
  sender: 'user' | 'peer';
  text: string;
  mediaKeys?: string[];
  toolAttachment?: ToolsChatAttachment;
  fileAttachment?: FileAttachmentMeta;
  timestamp: number;
  timeLabel: string;
  seen: boolean;
}

export interface FacebookMessengerThread {
  accountId: string;
  peerId: string;
  peerName: string;
  peerAvatarUrl: string;
  peerAvatarBg: string;
  peerVerified: boolean;
  peerSubtitle: string;
  unreadCount: number;
  updatedAt: number;
  messages: FacebookMessengerMessage[];
}

export function readFacebookTheme(): FacebookThemeMode {
  try {
    return localStorage.getItem(FB_THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function writeFacebookTheme(theme: FacebookThemeMode): void {
  try {
    localStorage.setItem(FB_THEME_KEY, theme);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(FB_THEME_EVENT, { detail: { theme } }));
}

export function getSimulatorGmailAddress(): string {
  try {
    const saved = localStorage.getItem('mail_user_email');
    if (saved && saved.includes('@')) return saved.trim();
  } catch {
    // ignore
  }
  return 'princeetim37@gmail.com';
}

export function getFacebookCurrentRegion(): {
  country: string;
  isVpnActive: boolean;
} {
  const vpn = getActiveVpnInfo();
  if (vpn && vpn.country) {
    return {
      country: vpn.country,
      isVpnActive: true,
    };
  }
  return {
    country: 'Nigeria',
    isVpnActive: false,
  };
}

function normalizeFacebookAccount(raw: Partial<FacebookAccount> & { id: string }): FacebookAccount {
  const fullName =
    raw.fullName || `${raw.firstName || ''} ${raw.lastName || ''}`.trim() || 'Facebook User';
  return {
    id: raw.id,
    firstName: raw.firstName || fullName.split(' ')[0] || 'User',
    lastName: raw.lastName || fullName.split(' ').slice(1).join(' ') || '',
    fullName,
    gender: raw.gender === 'Female' ? 'Female' : 'Male',
    birthday: raw.birthday || { day: 14, month: 5, year: 2000 },
    contactMethod: raw.contactMethod === 'mobile' ? 'mobile' : 'email',
    email: raw.email,
    mobile: raw.mobile,
    password: raw.password || '',
    bio: typeof raw.bio === 'string' ? raw.bio : '',
    note: typeof raw.note === 'string' ? raw.note : '',
    work: typeof raw.work === 'string' ? raw.work : '',
    education: typeof raw.education === 'string' ? raw.education : '',
    livesIn: typeof raw.livesIn === 'string' ? raw.livesIn : '',
    hometown: typeof raw.hometown === 'string' ? raw.hometown : '',
    relationship: typeof raw.relationship === 'string' ? raw.relationship : '',
    hasProfilePicture: Boolean(raw.hasProfilePicture),
    hasCoverPhoto: Boolean(raw.hasCoverPhoto),
    followedCreators: Array.isArray(raw.followedCreators) ? raw.followedCreators : [],
    pages: Array.isArray(raw.pages) ? raw.pages : [],
    activePageId: typeof raw.activePageId === 'string' ? raw.activePageId : null,
    friendRequests: Array.isArray(raw.friendRequests) ? raw.friendRequests : [],
    friends: Array.isArray(raw.friends) ? raw.friends : [],
    isPurchasedAccount: Boolean(raw.isPurchasedAccount),
    accountAgeYears: typeof raw.accountAgeYears === 'number' ? raw.accountAgeYears : undefined,
    accountCountry: typeof raw.accountCountry === 'string' ? raw.accountCountry : undefined,
    originalCountry: typeof raw.originalCountry === 'string' ? raw.originalCountry : undefined,
    numberLocationResetAt:
      raw.numberLocationResetAt === undefined ? null : raw.numberLocationResetAt,
    durabilityScore: typeof raw.durabilityScore === 'number' ? raw.durabilityScore : undefined,
    purchasedTier: typeof raw.purchasedTier === 'string' ? raw.purchasedTier : undefined,
    purchasedMaxDays: typeof raw.purchasedMaxDays === 'number' ? raw.purchasedMaxDays : undefined,
    disabled: Boolean(raw.disabled),
    disabledAt: raw.disabledAt,
    disableReason: raw.disableReason,
    appealDeadline: raw.appealDeadline,
    appealSubmitted: Boolean(raw.appealSubmitted),
    disableEmailSent: Boolean(raw.disableEmailSent),
    organicBanScheduledAt:
      raw.organicBanScheduledAt === undefined ? null : raw.organicBanScheduledAt,
    vpnBanScheduledAt: raw.vpnBanScheduledAt === undefined ? null : raw.vpnBanScheduledAt,
    vpnBanTier: raw.vpnBanTier ?? null,
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : getSimulatedTime(),
  };
}

export function readFacebookAccounts(): FacebookAccount[] {
  try {
    const raw = localStorage.getItem(FB_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Partial<FacebookAccount> & { id: string } =>
        Boolean(item && typeof item === 'object' && item.id)
      )
      .map(normalizeFacebookAccount);
  } catch {
    return [];
  }
}

export function writeFacebookAccounts(accounts: FacebookAccount[]): void {
  try {
    localStorage.setItem(FB_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (err) {
    console.warn('Failed to persist fbAccounts:', err);
  }
  window.dispatchEvent(new Event(FB_STATE_EVENT));
}

export function getActiveFacebookAccountId(): string | null {
  try {
    return localStorage.getItem(FB_ACTIVE_ACCOUNT_KEY) || null;
  } catch {
    return null;
  }
}

export function setActiveFacebookAccountId(accountId: string | null): void {
  try {
    if (accountId) {
      localStorage.setItem(FB_ACTIVE_ACCOUNT_KEY, accountId);
    } else {
      localStorage.removeItem(FB_ACTIVE_ACCOUNT_KEY);
    }
  } catch {
    // ignore
  }
}

export function getActiveFacebookAccount(): FacebookAccount | null {
  const id = getActiveFacebookAccountId();
  if (!id) return null;
  const accounts = readFacebookAccounts();
  return accounts.find((acc) => acc.id === id) || null;
}

export function readPendingFacebookSignup(): PendingFacebookSignup | null {
  try {
    const raw = localStorage.getItem(FB_PENDING_SIGNUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as PendingFacebookSignup;
  } catch {
    return null;
  }
}

export function writePendingFacebookSignup(draft: PendingFacebookSignup | null): void {
  try {
    if (!draft) {
      localStorage.removeItem(FB_PENDING_SIGNUP_KEY);
    } else {
      localStorage.setItem(FB_PENDING_SIGNUP_KEY, JSON.stringify(draft));
    }
  } catch {
    // ignore
  }
}

export function updatePendingFacebookSignupCode(newCode: string): void {
  const current = readPendingFacebookSignup();
  if (!current) return;
  writePendingFacebookSignup({
    ...current,
    verificationCode: newCode,
    verificationSentAt: getSimulatedTime(),
  });
  window.dispatchEvent(new Event(FB_STATE_EVENT));
}

export function generateFiveDigitVerificationCode(): string {
  return String(Math.floor(10000 + Math.random() * 90000));
}

function dispatchFacebookGmail(params: {
  senderEmail: string;
  toName: string;
  toEmail: string;
  subject: string;
  preview: string;
  body: string;
}): void {
  const cleanEmail = params.toEmail.trim() || getSimulatorGmailAddress();
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Facebook',
        senderEmail: params.senderEmail,
        toName: params.toName,
        toEmail: cleanEmail,
        subject: params.subject,
        preview: params.preview,
        body: params.body,
      },
    })
  );

  try {
    const rawInbox = localStorage.getItem('gmailInbox');
    const parsedInbox = rawInbox ? JSON.parse(rawInbox) : [];
    const entry = {
      id: `fb_mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      from: `Facebook <${params.senderEmail}>`,
      sender: 'Facebook',
      senderEmail: params.senderEmail,
      to: cleanEmail,
      subject: params.subject,
      body: params.body,
      timestamp: getSimulatedTime(),
    };
    const nextInbox = Array.isArray(parsedInbox) ? [entry, ...parsedInbox].slice(0, 40) : [entry];
    localStorage.setItem('gmailInbox', JSON.stringify(nextInbox));
  } catch {
    // ignore mirror write failure
  }
}

/**
 * 1. Official Facebook 5-digit email confirmation code email
 */
export function sendFacebookVerificationGmail(params: {
  firstName: string;
  lastName?: string;
  email: string;
  verificationCode: string;
}): void {
  const cleanFirstName = params.firstName.trim() || 'there';
  const cleanEmail = params.email.trim();
  const code = params.verificationCode.trim();
  const fullName = `${cleanFirstName} ${(params.lastName || '').trim()}`.trim();

  const subject = `${code} is your Facebook confirmation code`;
  const body = [
    `Hi ${cleanFirstName},`,
    ``,
    `You recently registered for Facebook. To complete your registration, please confirm your account.`,
    ``,
    `Enter the following confirmation code:`,
    `${code}`,
    ``,
    `You may be asked to enter this confirmation code to verify your email address.`,
    ``,
    `If you didn't create a Facebook account using this email address, please let us know so we can remove your address from this account.`,
    ``,
    `Thanks,`,
    `The Facebook Team`,
    ``,
    `This message was sent to ${cleanEmail} at your request.`,
    `Meta Platforms, Inc., Attention: Community Support, 1 Meta Way, Menlo Park, CA 94025.`,
  ].join('\n');

  dispatchFacebookGmail({
    senderEmail: 'registration@facebookmail.com',
    toName: fullName,
    toEmail: cleanEmail,
    subject,
    preview: `Hi ${cleanFirstName}, Enter the following confirmation code: ${code}`,
    body,
  });
}

/**
 * 2. Official Facebook Page Created Email (Exact user-specified template)
 */
export function sendFacebookPageCreatedGmail(params: {
  userName: string;
  pageName: string;
  email?: string;
}): void {
  const emailAddr = params.email?.trim() || getSimulatorGmailAddress();
  const subject = `Your new Facebook Page, ${params.pageName}, is live`;
  const body = [
    `Hi ${params.userName},`,
    ``,
    `Congratulations! You've successfully created ${params.pageName} on Facebook.`,
    ``,
    `Here are a few quick steps to set up your Page and start reaching your audience:`,
    `Add a profile picture and cover photo`,
    `Complete your bio and contact information`,
    `Invite friends to like and follow your Page`,
    `Create your first post`,
    ``,
    `[Go to Your Page]`,
    ``,
    `You can manage your Page, update settings, and view insights anytime from your Facebook account or Meta Business Suite.`,
    ``,
    `Thanks,`,
    `The Facebook Team`,
    ``,
    `This message was sent to ${emailAddr}.`,
    `Meta Platforms, Inc., Attention: Community Support, 1 Meta Way, Menlo Park, CA 94025`,
  ].join('\n');

  dispatchFacebookGmail({
    senderEmail: 'notification@facebookmail.com',
    toName: params.userName,
    toEmail: emailAddr,
    subject,
    preview: `Congratulations! You've successfully created ${params.pageName} on Facebook.`,
    body,
  });
}

/**
 * 3. Official Facebook Account Disabled Email (Exact user-specified template)
 */
export function sendFacebookAccountDisabledGmail(params: {
  userName: string;
  email?: string;
  appealDays?: number;
  appealDeadlineTs: number;
}): void {
  const emailAddr = params.email?.trim() || getSimulatorGmailAddress();
  const days = params.appealDays ?? 180;
  const deadlineFormatted = new Date(params.appealDeadlineTs).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const subject = `Your Facebook account has been disabled`;
  const body = [
    `Hi ${params.userName},`,
    ``,
    `Your Facebook account has been disabled because it did not follow our Community Standards or Terms of Service.`,
    ``,
    `This decision was made to help keep our community safe and authentic. While your account is disabled, you will not be able to log in, post, or access any Pages linked to this account.`,
    ``,
    `If you think we made a mistake, you have ${days} days (until ${deadlineFormatted}) to request a review and disagree with this decision. If you do not request a review before this date, your account will be permanently disabled.`,
    ``,
    `[Request a Review]`,
    ``,
    `Thanks,`,
    `The Facebook Team`,
    ``,
    `This message was sent to ${emailAddr}.`,
    `Meta Platforms, Inc., Attention: Community Support, 1 Meta Way, Menlo Park, CA 94025.`,
  ].join('\n');

  dispatchFacebookGmail({
    senderEmail: 'notification@facebookmail.com',
    toName: params.userName,
    toEmail: emailAddr,
    subject,
    preview: `Your Facebook account has been disabled because it did not follow our Community Standards.`,
    body,
  });
}

/**
 * 4. Official Facebook Page Unpublished / Disabled Email (Exact user-specified template)
 */
export function sendFacebookPageDisabledGmail(params: {
  userName: string;
  pageName: string;
  email?: string;
}): void {
  const emailAddr = params.email?.trim() || getSimulatorGmailAddress();
  const subject = `Your Facebook Page, ${params.pageName}, has been unpublished`;
  const body = [
    `Hi ${params.userName},`,
    ``,
    `Your Facebook Page, ${params.pageName}, has been unpublished because it did not follow our Community Standards or Page Policies.`,
    ``,
    `While your Page is unpublished, people on Facebook will not be able to view it, search for it, or interact with your posts.`,
    ``,
    `If you believe this was a mistake, you can appeal this decision from your Page Support Inbox within 180 days.`,
    ``,
    `[Appeal Decision]`,
    ``,
    `Thanks,`,
    `The Facebook Team`,
    ``,
    `This message was sent to ${emailAddr}.`,
    `Meta Platforms, Inc., Attention: Community Support, 1 Meta Way, Menlo Park, CA 94025.`,
  ].join('\n');

  dispatchFacebookGmail({
    senderEmail: 'notification@facebookmail.com',
    toName: params.userName,
    toEmail: emailAddr,
    subject,
    preview: `Your Facebook Page, ${params.pageName}, has been unpublished due to Community Standards.`,
    body,
  });
}

// Compute a realistic disablement delay in ms based on active VPN strength & account durability
function computeVpnBanDelayMs(
  tierId: VpnTierId,
  isPurchased = false,
  durabilityScore = 1
): number {
  const spec = getActiveVpnTierSpec();
  const minH = spec.minStabilityHours;
  const maxH = spec.maxStabilityHours;
  const factor = (isPurchased ? 0.72 : 1) * Math.max(0.85, Math.min(2.2, durabilityScore));
  const randomHours = (minH + Math.random() * (maxH - minH)) * factor;
  // Prevent instant 0ms ban while honoring tier bounds
  const clampedHours = Math.max(tierId === 'free' ? 2.5 : minH * 0.85, randomHours);
  return Math.round(clampedHours * 60 * 60 * 1000);
}

export function createFacebookAccount(params: {
  firstName: string;
  lastName: string;
  gender: FacebookGender;
  day: number;
  month: number;
  year: number;
  contactMethod: 'email' | 'mobile';
  email?: string;
  mobile?: string;
  password: string;
  isPurchasedAccount?: boolean;
  accountCountry?: string;
  durabilityScore?: number;
  fromVirtualNumber?: boolean;
}): FacebookAccount {
  const accounts = readFacebookAccounts();
  const cleanFirst = params.firstName.trim();
  const cleanLast = params.lastName.trim();
  const cleanEmail = params.email?.trim().toLowerCase();
  const cleanMobile = params.mobile?.trim();
  const nowSim = getSimulatedTime();
  const region = getFacebookCurrentRegion();
  const durability = params.durabilityScore ?? 1;

  // Ban Policy Rule #2: 30% of newly created Facebook accounts carry organic disable risk
  // Higher-priced Everythingfb numbers/emails improve survival odds & delay
  const organicRiskChance = Math.max(0.12, 0.3 / Math.max(1, durability * 0.8));
  const hasOrganicRisk = Math.random() < organicRiskChance || Boolean(params.isPurchasedAccount);
  const organicHours = params.isPurchasedAccount
    ? 6 + Math.random() * 48
    : (18 + Math.random() * (24 * 12)) * durability;
  const organicBanScheduledAt = hasOrganicRisk
    ? nowSim + Math.round(organicHours * 3600 * 1000)
    : null;

  // Ban Policy Rule #1: If VPN is active at creation, schedule VPN stability timer based on tier
  let vpnBanScheduledAt: number | null = null;
  let vpnBanTier: VpnTierId | null = null;
  if (region.isVpnActive) {
    const tierSpec = getActiveVpnTierSpec(nowSim);
    vpnBanTier = tierSpec.id;
    vpnBanScheduledAt =
      nowSim + computeVpnBanDelayMs(tierSpec.id, params.isPurchasedAccount, durability);
  }

  // Virtual number automatically sets location to that number's country.
  // If VPN is NOT active, it can reset back to original country in a few hours (2h - 6h).
  const effectiveCountry = params.accountCountry || region.country;
  const numberLocationResetAt =
    params.fromVirtualNumber && params.accountCountry && !region.isVpnActive
      ? nowSim + Math.round((2 + Math.random() * 4) * 3600 * 1000)
      : null;

  const newAccount: FacebookAccount = {
    id: `fb_acc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    firstName: cleanFirst,
    lastName: cleanLast,
    fullName: `${cleanFirst} ${cleanLast}`.trim(),
    gender: params.gender,
    birthday: {
      day: params.day,
      month: params.month,
      year: params.year,
    },
    contactMethod: params.contactMethod,
    email: params.contactMethod === 'email' ? cleanEmail : undefined,
    mobile: params.contactMethod === 'mobile' ? cleanMobile : undefined,
    password: params.password,
    bio: '',
    note: '',
    work: '',
    education: '',
    livesIn: effectiveCountry === 'Nigeria' ? 'Lagos, Nigeria' : effectiveCountry,
    hometown: '',
    relationship: '',
    hasProfilePicture: false,
    hasCoverPhoto: false,
    followedCreators: [],
    pages: [],
    activePageId: null,
    friendRequests: [],
    friends: [],
    isPurchasedAccount: Boolean(params.isPurchasedAccount),
    accountCountry: effectiveCountry,
    originalCountry: region.country,
    numberLocationResetAt,
    durabilityScore: durability,
    disabled: false,
    organicBanScheduledAt,
    vpnBanScheduledAt,
    vpnBanTier,
    createdAt: nowSim,
  };

  const filtered = accounts.filter((acc) => {
    if (cleanEmail && acc.email && acc.email.toLowerCase() === cleanEmail) return false;
    if (cleanMobile && acc.mobile && acc.mobile === cleanMobile) return false;
    return true;
  });

  writeFacebookAccounts([newAccount, ...filtered]);
  setActiveFacebookAccountId(newAccount.id);
  return newAccount;
}

/**
 * Registers a purchased Facebook account (from Everythingfb.com) into localStorage.fbAccounts
 * WITHOUT forcing active session switch so user can log in via Email & Password from Gmail/Inbox.
 */
export function registerPurchasedFacebookAccount(params: {
  firstName: string;
  lastName: string;
  gender: FacebookGender;
  email: string;
  password: string;
  country: string;
  bio: string;
  accountAgeYears: number;
  purchasedTier?: string;
  purchasedMaxDays?: number;
  page?: {
    name: string;
    category: string;
    followersCount: number;
  };
}): FacebookAccount {
  const accounts = readFacebookAccounts();
  const nowSim = getSimulatedTime();
  const cleanEmail = params.email.trim().toLowerCase();
  const ageFactor = Math.max(1, Math.min(2.4, 0.8 + params.accountAgeYears * 0.14));

  // Longevity calculation:
  // - Profile with Page respects tier maxDays (Standard 2d, Overboard 8d, Sonic 22d, Elite 56d)
  // - Normal Profile lasts longer the older the account is without VPN
  const maxDays = params.purchasedMaxDays
    ? params.purchasedMaxDays
    : Math.max(3, Math.round(params.accountAgeYears * 4.5));
  const minHours = Math.max(6, maxDays * 24 * 0.45);
  const maxHours = Math.max(minHours + 6, maxDays * 24);
  const scheduledHours = minHours + Math.random() * (maxHours - minHours);
  const organicBanScheduledAt = nowSim + Math.round(scheduledHours * 3600 * 1000);

  const pages: FacebookPage[] = [];
  if (params.page) {
    pages.push({
      id: `fb_page_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: params.page.name,
      category: params.page.category || 'Personal blog',
      pageType: 'Creator',
      bio: `Official ${params.page.category || 'Creator'} page.`,
      note: '',
      followersCount: params.page.followersCount,
      followingCount: Math.floor(Math.random() * 12),
      likesCount: Math.round(params.page.followersCount * 0.88),
      hasAvatar: false,
      hasCover: false,
      createdAt: nowSim - params.accountAgeYears * 180 * 24 * 3600 * 1000,
      disabled: false,
      banScheduledAt: organicBanScheduledAt + 6 * 3600 * 1000,
      vpnBanScheduledAt: null,
      vpnBanTier: null,
    });
  }

  const birthYear = Math.max(1975, new Date(nowSim).getFullYear() - (19 + params.accountAgeYears));
  const newAccount: FacebookAccount = {
    id: `fb_acc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    firstName: params.firstName.trim(),
    lastName: params.lastName.trim(),
    fullName: `${params.firstName.trim()} ${params.lastName.trim()}`.trim(),
    gender: params.gender,
    birthday: {
      day: 1 + Math.floor(Math.random() * 27),
      month: 1 + Math.floor(Math.random() * 12),
      year: birthYear,
    },
    contactMethod: 'email',
    email: cleanEmail,
    password: params.password,
    bio: params.bio,
    note: '',
    work: '',
    education: '',
    livesIn: params.country,
    hometown: params.country,
    relationship: '',
    hasProfilePicture: false,
    hasCoverPhoto: false,
    followedCreators: [],
    pages,
    activePageId: null,
    friendRequests: [],
    friends: [],
    isPurchasedAccount: true,
    accountAgeYears: params.accountAgeYears,
    accountCountry: params.country,
    originalCountry: params.country,
    numberLocationResetAt: null,
    durabilityScore: ageFactor,
    purchasedTier: params.purchasedTier,
    purchasedMaxDays: maxDays,
    disabled: false,
    organicBanScheduledAt,
    vpnBanScheduledAt: null,
    vpnBanTier: null,
    createdAt: nowSim - params.accountAgeYears * 365 * 24 * 3600 * 1000,
  };

  const filtered = accounts.filter(
    (acc) => !(acc.email && acc.email.toLowerCase() === cleanEmail)
  );
  writeFacebookAccounts([newAccount, ...filtered]);
  return newAccount;
}

export function authenticateFacebookAccount(
  identifier: string,
  password: string
): { ok: true; account: FacebookAccount } | { ok: false; error: string } {
  const cleanId = identifier.trim().toLowerCase();
  const accounts = readFacebookAccounts();

  if (!cleanId || !password) {
    return { ok: false, error: 'Enter your mobile number or email and password.' };
  }

  const matched = accounts.find((acc) => {
    const emailMatch = acc.email && acc.email.toLowerCase() === cleanId;
    const mobileMatch =
      acc.mobile && acc.mobile.replace(/\s+/g, '') === cleanId.replace(/\s+/g, '');
    const nameMatch = acc.fullName.toLowerCase() === cleanId;
    return Boolean(emailMatch || mobileMatch || nameMatch);
  });

  if (!matched) {
    return {
      ok: false,
      error: 'No Facebook account found with that email or mobile number. Create a new account first.',
    };
  }

  if (matched.password !== password) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  setActiveFacebookAccountId(matched.id);
  return { ok: true, account: matched };
}

export function updateFacebookAccount(
  accountId: string,
  updater: (acc: FacebookAccount) => FacebookAccount
): FacebookAccount | null {
  const accounts = readFacebookAccounts();
  let updatedAccount: FacebookAccount | null = null;
  const next = accounts.map((acc) => {
    if (acc.id !== accountId) return acc;
    updatedAccount = updater(acc);
    return updatedAccount;
  });
  if (updatedAccount) {
    writeFacebookAccounts(next);
  }
  return updatedAccount;
}

export function createFacebookPageForAccount(
  accountId: string,
  params: {
    name: string;
    category: string;
    pageType: FacebookPageType;
  }
): { ok: true; account: FacebookAccount; page: FacebookPage } | { ok: false; error: string } {
  const accounts = readFacebookAccounts();
  const target = accounts.find((a) => a.id === accountId);
  if (!target) {
    return { ok: false, error: 'Account not found.' };
  }
  if (target.pages.length >= MAX_PAGES_PER_ACCOUNT) {
    return {
      ok: false,
      error: `You can only create up to ${MAX_PAGES_PER_ACCOUNT} Pages per Facebook account.`,
    };
  }

  const nowSim = getSimulatedTime();
  const region = getFacebookCurrentRegion();
  let vpnBanScheduledAt: number | null = null;
  let vpnBanTier: VpnTierId | null = null;

  if (region.isVpnActive) {
    const tierSpec = getActiveVpnTierSpec(nowSim);
    vpnBanTier = tierSpec.id;
    vpnBanScheduledAt = nowSim + computeVpnBanDelayMs(tierSpec.id, target.isPurchasedAccount);
  }

  // 25% organic policy review chance for pages
  const banScheduledAt =
    Math.random() < 0.25
      ? nowSim + Math.round((24 + Math.random() * 24 * 14) * 3600 * 1000)
      : null;

  const newPage: FacebookPage = {
    id: `fb_page_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: params.name.trim(),
    category: params.category.trim() || 'Digital creator',
    pageType: params.pageType,
    bio: '',
    followersCount: 0,
    likesCount: 0,
    hasAvatar: false,
    hasCover: false,
    createdAt: nowSim,
    disabled: false,
    banScheduledAt,
    vpnBanScheduledAt,
    vpnBanTier,
  };

  const updated = updateFacebookAccount(accountId, (acc) => ({
    ...acc,
    pages: [...acc.pages, newPage],
  }));

  if (!updated) {
    return { ok: false, error: 'Could not save new Page.' };
  }

  // Send exact Page Created Gmail
  sendFacebookPageCreatedGmail({
    userName: updated.fullName,
    pageName: newPage.name,
    email: updated.email,
  });

  return { ok: true, account: updated, page: newPage };
}

export function toggleFollowFacebookCreator(
  accountId: string,
  creator: Omit<FollowedFacebookCreator, 'followedAt'>
): { account: FacebookAccount | null; isNowFollowing: boolean } {
  let isNowFollowing = false;
  const updated = updateFacebookAccount(accountId, (acc) => {
    const exists = acc.followedCreators.some((c) => c.creatorId === creator.creatorId);
    if (exists) {
      isNowFollowing = false;
      return {
        ...acc,
        followedCreators: acc.followedCreators.filter((c) => c.creatorId !== creator.creatorId),
      };
    }
    isNowFollowing = true;
    return {
      ...acc,
      followedCreators: [
        { ...creator, followedAt: getSimulatedTime() },
        ...acc.followedCreators,
      ],
    };
  });
  return { account: updated, isNowFollowing };
}

// =========================================================================
// FRIEND REQUEST LIFECYCLE (hours, weeks, months, or unanswered)
// =========================================================================

export function sendFacebookFriendRequest(
  accountId: string,
  person: {
    personId: string;
    name: string;
    avatarUrl: string;
    avatarBg: string;
    location: string;
    verified: boolean;
    category: string;
    mutualCount: number;
  }
): FacebookAccount | null {
  const nowSim = getSimulatedTime();
  const roll = Math.random();
  let willAcceptAt: number | null = null;
  let delayHint = 'Pending';

  if (roll < 0.28) {
    // Hours (2h to 20h)
    const hrs = 2 + Math.floor(Math.random() * 18);
    willAcceptAt = nowSim + hrs * 3600 * 1000;
    delayHint = 'Usually responds within hours';
  } else if (roll < 0.54) {
    // Weeks (4 days to 28 days)
    const days = 4 + Math.floor(Math.random() * 24);
    willAcceptAt = nowSim + days * 24 * 3600 * 1000;
    delayHint = 'May take weeks';
  } else if (roll < 0.72) {
    // Months (35 days to 110 days)
    const days = 35 + Math.floor(Math.random() * 75);
    willAcceptAt = nowSim + days * 24 * 3600 * 1000;
    delayHint = 'May take months';
  } else {
    // Unanswered
    willAcceptAt = null;
    delayHint = 'Request sent';
  }

  return updateFacebookAccount(accountId, (acc) => {
    if (
      acc.friends.some((f) => f.personId === person.personId) ||
      acc.friendRequests.some((r) => r.personId === person.personId)
    ) {
      return acc;
    }
    const req: FacebookFriendRequest = {
      ...person,
      sentAt: nowSim,
      willAcceptAt,
      delayHint,
    };
    return {
      ...acc,
      friendRequests: [req, ...acc.friendRequests],
    };
  });
}

export function cancelFacebookFriendRequest(
  accountId: string,
  personId: string
): FacebookAccount | null {
  return updateFacebookAccount(accountId, (acc) => ({
    ...acc,
    friendRequests: acc.friendRequests.filter((r) => r.personId !== personId),
  }));
}

export function unfriendFacebookPerson(
  accountId: string,
  personId: string
): FacebookAccount | null {
  return updateFacebookAccount(accountId, (acc) => ({
    ...acc,
    friends: acc.friends.filter((f) => f.personId !== personId),
  }));
}

// =========================================================================
// BACKGROUND LIFECYCLE EVALUATOR (Ban Policy + Friend Request Acceptances)
// Called by OS Scheduler on every tick / time skip AND when Facebook opens.
// =========================================================================

export function evaluateFacebookLifecycle(nowSim = getSimulatedTime()): {
  changed: boolean;
  acceptedFriends: Array<{ accountId: string; friendName: string }>;
  disabledAccounts: string[];
  disabledPages: string[];
} {
  const accounts = readFacebookAccounts();
  if (accounts.length === 0) {
    return { changed: false, acceptedFriends: [], disabledAccounts: [], disabledPages: [] };
  }

  const region = getFacebookCurrentRegion();
  const activeVpnSpec = region.isVpnActive ? getActiveVpnTierSpec(nowSim) : null;
  let changed = false;
  const acceptedFriends: Array<{ accountId: string; friendName: string }> = [];
  const disabledAccounts: string[] = [];
  const disabledPages: string[] = [];

  const nextAccounts = accounts.map((acc) => {
    let nextAcc = acc;

    // 1. Evaluate pending friend request acceptances
    if (nextAcc.friendRequests.length > 0) {
      const stillPending: FacebookFriendRequest[] = [];
      const newlyAccepted: FacebookFriend[] = [];

      for (const req of nextAcc.friendRequests) {
        if (req.willAcceptAt !== null && nowSim >= req.willAcceptAt) {
          newlyAccepted.push({
            personId: req.personId,
            name: req.name,
            avatarUrl: req.avatarUrl,
            avatarBg: req.avatarBg,
            location: req.location,
            verified: req.verified,
            category: req.category,
            mutualCount: req.mutualCount,
            acceptedAt: nowSim,
          });
          acceptedFriends.push({ accountId: nextAcc.id, friendName: req.name });
        } else {
          stillPending.push(req);
        }
      }

      if (newlyAccepted.length > 0) {
        changed = true;
        nextAcc = {
          ...nextAcc,
          friendRequests: stillPending,
          friends: [...newlyAccepted, ...nextAcc.friends],
        };
      }
    }

    // 1b. Virtual number location reset back to original country if VPN is not active
    if (
      !nextAcc.disabled &&
      !region.isVpnActive &&
      nextAcc.numberLocationResetAt &&
      nowSim >= nextAcc.numberLocationResetAt
    ) {
      changed = true;
      const fallbackCountry = nextAcc.originalCountry || region.country || 'Nigeria';
      nextAcc = {
        ...nextAcc,
        accountCountry: fallbackCountry,
        livesIn: fallbackCountry === 'Nigeria' ? 'Lagos, Nigeria' : fallbackCountry,
        numberLocationResetAt: null,
      };
    }

    // 2. Evaluate VPN ban timer scheduling/rescaling when VPN is active
    if (!nextAcc.disabled && activeVpnSpec) {
      if (!nextAcc.vpnBanScheduledAt || nextAcc.vpnBanTier !== activeVpnSpec.id) {
        changed = true;
        nextAcc = {
          ...nextAcc,
          vpnBanTier: activeVpnSpec.id,
          vpnBanScheduledAt:
            nowSim +
            computeVpnBanDelayMs(
              activeVpnSpec.id,
              nextAcc.isPurchasedAccount,
              nextAcc.durabilityScore ?? 1
            ),
        };
      }
    }

    // 3. Evaluate Account Disablement Trigger
    if (!nextAcc.disabled) {
      const hitVpnBan =
        region.isVpnActive &&
        nextAcc.vpnBanScheduledAt !== null &&
        nextAcc.vpnBanScheduledAt !== undefined &&
        nowSim >= nextAcc.vpnBanScheduledAt;

      const hitOrganicBan =
        nextAcc.organicBanScheduledAt !== null &&
        nextAcc.organicBanScheduledAt !== undefined &&
        nowSim >= nextAcc.organicBanScheduledAt;

      if (hitVpnBan || hitOrganicBan) {
        changed = true;
        const appealDeadline = nowSim + 180 * 24 * 3600 * 1000;
        const reason = hitVpnBan
          ? `Suspicious login / proxy activity detected (${activeVpnSpec?.name || 'VPN'})`
          : nextAcc.isPurchasedAccount
            ? 'Unusual account ownership / authenticity check'
            : 'Community Standards automated integrity review';

        nextAcc = {
          ...nextAcc,
          disabled: true,
          disabledAt: nowSim,
          disableReason: reason,
          appealDeadline,
          disableEmailSent: true,
        };

        if (!acc.disableEmailSent) {
          sendFacebookAccountDisabledGmail({
            userName: nextAcc.fullName,
            email: nextAcc.email,
            appealDays: 180,
            appealDeadlineTs: appealDeadline,
          });
        }
        disabledAccounts.push(nextAcc.fullName);
      }
    }

    // 4. Evaluate Pages Disablement Triggers
    if (nextAcc.pages.length > 0) {
      let pagesChanged = false;
      const updatedPages = nextAcc.pages.map((pg) => {
        let nextPg = pg;

        if (!nextPg.disabled && activeVpnSpec) {
          if (!nextPg.vpnBanScheduledAt || nextPg.vpnBanTier !== activeVpnSpec.id) {
            pagesChanged = true;
            nextPg = {
              ...nextPg,
              vpnBanTier: activeVpnSpec.id,
              vpnBanScheduledAt:
                nowSim + computeVpnBanDelayMs(activeVpnSpec.id, nextAcc.isPurchasedAccount),
            };
          }
        }

        if (!nextPg.disabled) {
          const hitPageVpnBan =
            region.isVpnActive &&
            nextPg.vpnBanScheduledAt !== null &&
            nextPg.vpnBanScheduledAt !== undefined &&
            nowSim >= nextPg.vpnBanScheduledAt;

          const hitPageOrganicBan =
            nextPg.banScheduledAt !== null &&
            nextPg.banScheduledAt !== undefined &&
            nowSim >= nextPg.banScheduledAt;

          if (hitPageVpnBan || hitPageOrganicBan) {
            pagesChanged = true;
            nextPg = {
              ...nextPg,
              disabled: true,
              disabledAt: nowSim,
              disableReason: hitPageVpnBan
                ? `VPN / Automated Page Policy enforcement (${activeVpnSpec?.name || 'VPN'})`
                : 'Page Policies & Community Standards review',
              disableEmailSent: true,
            };
            if (!pg.disableEmailSent) {
              sendFacebookPageDisabledGmail({
                userName: nextAcc.fullName,
                pageName: nextPg.name,
                email: nextAcc.email,
              });
            }
            disabledPages.push(nextPg.name);
          }
        }

        return nextPg;
      });

      if (pagesChanged) {
        changed = true;
        nextAcc = { ...nextAcc, pages: updatedPages };
      }
    }

    return nextAcc;
  });

  if (changed) {
    writeFacebookAccounts(nextAccounts);
  }

  return { changed, acceptedFriends, disabledAccounts, disabledPages };
}

// =========================================================================
// MESSENGER CHATS & SPOOF PERSISTENCE (WhatsApp-style spoof support)
// =========================================================================

const META_INBOX_MIRROR_KEY = 'meta_suite_inbox_v1';
const META_STATE_MIRROR_EVENT = 'meta_suite_state_changed';

interface MirroredMetaInboxMessage {
  id: string;
  sender: 'lead' | 'page';
  text: string;
  mediaKeys?: string[];
  toolAttachment?: ToolsChatAttachment;
  fileAttachment?: FileAttachmentMeta;
  timestamp: number;
  edited?: boolean;
}

interface MirroredMetaInboxThread {
  id: string;
  accountId: string;
  pageId?: string;
  adId: string;
  postSnippet: string;
  leadName: string;
  leadGender: 'male' | 'female';
  leadCountry: string;
  avatarBg: string;
  unreadCount: number;
  updatedAt: number;
  messages: MirroredMetaInboxMessage[];
}

function readMirroredMetaInboxThreads(): MirroredMetaInboxThread[] {
  try {
    const raw = localStorage.getItem(META_INBOX_MIRROR_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MirroredMetaInboxThread[]) : [];
  } catch {
    return [];
  }
}

function writeMirroredMetaInboxThreads(threads: MirroredMetaInboxThread[]): void {
  try {
    localStorage.setItem(META_INBOX_MIRROR_KEY, JSON.stringify(threads.slice(0, 120)));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(META_STATE_MIRROR_EVENT));
}

function mapMetaMessageToMessenger(
  m: MirroredMetaInboxMessage,
  unreadCount: number
): FacebookMessengerMessage {
  return {
    id: m.id,
    sender: m.sender === 'lead' ? 'peer' : 'user',
    text: m.text,
    ...(m.mediaKeys && m.mediaKeys.length > 0 ? { mediaKeys: m.mediaKeys } : {}),
    ...(m.toolAttachment ? { toolAttachment: m.toolAttachment } : {}),
    ...(m.fileAttachment ? { fileAttachment: m.fileAttachment } : {}),
    timestamp: m.timestamp,
    timeLabel: new Date(m.timestamp).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    }),
    seen: m.sender === 'lead' ? true : unreadCount === 0,
  };
}

export function readMessengerThreads(accountId: string): FacebookMessengerThread[] {
  try {
    const existingAll = readAllMessengerThreads();
    const metaThreads = readMirroredMetaInboxThreads().filter((t) => t && t.accountId === accountId);

    if (metaThreads.length > 0) {
      let dirty = false;
      const nextAll = [...existingAll];

      metaThreads.forEach((mt) => {
        const mappedMsgs = (mt.messages || []).map((m) =>
          mapMetaMessageToMessenger(m, mt.unreadCount || 0)
        );
        const existingIdx = nextAll.findIndex(
          (t) => t.accountId === accountId && t.peerId === mt.id
        );
        const subtitle = `Ad Inquiry • ${mt.leadCountry || 'Sponsored Ad'}`;

        if (existingIdx < 0) {
          nextAll.unshift({
            accountId,
            peerId: mt.id,
            peerName: mt.leadName,
            peerAvatarUrl: '',
            peerAvatarBg: mt.avatarBg || 'linear-gradient(135deg, #2563EB, #1D4ED8)',
            peerVerified: false,
            peerSubtitle: subtitle,
            unreadCount: mt.unreadCount || 0,
            updatedAt: mt.updatedAt || Date.now(),
            messages: mappedMsgs,
          });
          dirty = true;
        } else {
          const cur = nextAll[existingIdx];
          const sameLen = cur.messages.length === mappedMsgs.length;
          const sameLast =
            cur.messages[cur.messages.length - 1]?.id === mappedMsgs[mappedMsgs.length - 1]?.id &&
            cur.messages[cur.messages.length - 1]?.text ===
              mappedMsgs[mappedMsgs.length - 1]?.text;
          const sameBodies =
            sameLen &&
            cur.messages.every(
              (cm, idx) =>
                cm.id === mappedMsgs[idx]?.id &&
                cm.text === mappedMsgs[idx]?.text &&
                cm.sender === mappedMsgs[idx]?.sender
            );
          if (
            !sameBodies ||
            !sameLast ||
            cur.unreadCount !== (mt.unreadCount || 0) ||
            cur.updatedAt !== mt.updatedAt ||
            cur.peerName !== mt.leadName
          ) {
            nextAll[existingIdx] = {
              ...cur,
              peerName: mt.leadName,
              peerAvatarBg: mt.avatarBg || cur.peerAvatarBg,
              peerSubtitle: cur.peerSubtitle || subtitle,
              unreadCount: mt.unreadCount || 0,
              updatedAt: mt.updatedAt,
              messages: mappedMsgs,
            };
            dirty = true;
          }
        }
      });

      if (dirty) {
        writeAllMessengerThreads(nextAll);
      }

      return nextAll
        .filter((t): t is FacebookMessengerThread => Boolean(t && t.accountId === accountId && t.peerId))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    }

    return existingAll
      .filter((t): t is FacebookMessengerThread => Boolean(t && t.accountId === accountId && t.peerId))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

function readAllMessengerThreads(): FacebookMessengerThread[] {
  try {
    const raw = localStorage.getItem(FB_MESSENGER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAllMessengerThreads(threads: FacebookMessengerThread[]): void {
  try {
    localStorage.setItem(FB_MESSENGER_KEY, JSON.stringify(threads.slice(0, 150)));
  } catch {
    // ignore
  }
}

export function getOrCreateMessengerThread(
  accountId: string,
  peer: {
    peerId: string;
    peerName: string;
    peerAvatarUrl: string;
    peerAvatarBg: string;
    peerVerified?: boolean;
    peerSubtitle?: string;
  }
): FacebookMessengerThread {
  const all = readAllMessengerThreads();
  const existing = all.find((t) => t.accountId === accountId && t.peerId === peer.peerId);
  if (existing) return existing;

  const created: FacebookMessengerThread = {
    accountId,
    peerId: peer.peerId,
    peerName: peer.peerName,
    peerAvatarUrl: peer.peerAvatarUrl,
    peerAvatarBg: peer.peerAvatarBg,
    peerVerified: Boolean(peer.peerVerified),
    peerSubtitle: peer.peerSubtitle || 'Facebook',
    unreadCount: 0,
    updatedAt: getSimulatedTime(),
    messages: [],
  };
  writeAllMessengerThreads([created, ...all]);
  return created;
}

export function appendMessengerMessage(
  accountId: string,
  peer: {
    peerId: string;
    peerName: string;
    peerAvatarUrl: string;
    peerAvatarBg: string;
    peerVerified?: boolean;
    peerSubtitle?: string;
  },
  sender: 'user' | 'peer',
  text: string,
  options?: { markUnread?: boolean; mediaKeys?: string[]; toolAttachment?: ToolsChatAttachment; fileAttachment?: FileAttachmentMeta }
): FacebookMessengerThread {
  const nowSim = getSimulatedTime();
  const timeLabel = new Date(nowSim).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const all = readAllMessengerThreads();
  const idx = all.findIndex((t) => t.accountId === accountId && t.peerId === peer.peerId);
  const validMediaKeys =
    Array.isArray(options?.mediaKeys) && options!.mediaKeys.length > 0
      ? options!.mediaKeys.filter((k) => typeof k === 'string' && k.length > 0)
      : undefined;

  const msg: FacebookMessengerMessage = {
    id: `fb_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sender,
    text: text.trim(),
    ...(validMediaKeys ? { mediaKeys: validMediaKeys } : {}),
    ...(options?.toolAttachment ? { toolAttachment: options.toolAttachment } : {}),
    ...(options?.fileAttachment ? { fileAttachment: options.fileAttachment } : {}),
    timestamp: nowSim,
    timeLabel,
    seen: sender === 'peer',
  };

  let nextThread: FacebookMessengerThread;
  if (idx >= 0) {
    const existing = all[idx];
    const updatedMessages =
      sender === 'peer'
        ? existing.messages.map((m) => (m.sender === 'user' ? { ...m, seen: true } : m))
        : existing.messages;
    nextThread = {
      ...existing,
      unreadCount:
        sender === 'peer' && options?.markUnread ? existing.unreadCount + 1 : existing.unreadCount,
      updatedAt: nowSim,
      messages: [...updatedMessages, msg],
    };
    const nextAll = [...all];
    nextAll[idx] = nextThread;
    writeAllMessengerThreads(nextAll);
  } else {
    nextThread = {
      accountId,
      peerId: peer.peerId,
      peerName: peer.peerName,
      peerAvatarUrl: peer.peerAvatarUrl,
      peerAvatarBg: peer.peerAvatarBg,
      peerVerified: Boolean(peer.peerVerified),
      peerSubtitle: peer.peerSubtitle || 'Facebook',
      unreadCount: sender === 'peer' && options?.markUnread ? 1 : 0,
      updatedAt: nowSim,
      messages: [msg],
    };
    writeAllMessengerThreads([nextThread, ...all]);
  }

  // Mirror Messenger reply/spoof back if this thread belongs to a Meta Business Suite Ad Inbox lead
  const metaThreads = readMirroredMetaInboxThreads();
  const metaIdx = metaThreads.findIndex((mt) => mt.accountId === accountId && mt.id === peer.peerId);
  if (metaIdx >= 0) {
    const mt = metaThreads[metaIdx];
    const mirroredMsg: MirroredMetaInboxMessage = {
      id: msg.id,
      sender: sender === 'peer' ? 'lead' : 'page',
      text: msg.text,
      ...(msg.mediaKeys ? { mediaKeys: msg.mediaKeys } : {}),
      ...(msg.toolAttachment ? { toolAttachment: msg.toolAttachment } : {}),
      ...(msg.fileAttachment ? { fileAttachment: msg.fileAttachment } : {}),
      timestamp: msg.timestamp,
    };
    const nextMeta = [...metaThreads];
    nextMeta[metaIdx] = {
      ...mt,
      updatedAt: nowSim,
      unreadCount:
        sender === 'peer' && options?.markUnread ? (mt.unreadCount || 0) + 1 : sender === 'user' ? 0 : mt.unreadCount,
      messages: [...mt.messages, mirroredMsg],
    };
    writeMirroredMetaInboxThreads(nextMeta);
  }

  return nextThread;
}

export function markMessengerThreadRead(accountId: string, peerId: string): void {
  const all = readAllMessengerThreads();
  const next = all.map((t) =>
    t.accountId === accountId && t.peerId === peerId ? { ...t, unreadCount: 0 } : t
  );
  writeAllMessengerThreads(next);

  const metaThreads = readMirroredMetaInboxThreads();
  let metaChanged = false;
  const nextMeta = metaThreads.map((mt) => {
    if (mt.accountId === accountId && mt.id === peerId && mt.unreadCount !== 0) {
      metaChanged = true;
      return { ...mt, unreadCount: 0 };
    }
    return mt;
  });
  if (metaChanged) {
    writeMirroredMetaInboxThreads(nextMeta);
  }
}

export function markMessengerUserMessagesSeen(accountId: string, peerId: string): void {
  const all = readAllMessengerThreads();
  const next = all.map((t) => {
    if (t.accountId !== accountId || t.peerId !== peerId) return t;
    return {
      ...t,
      messages: t.messages.map((m) => (m.sender === 'user' ? { ...m, seen: true } : m)),
    };
  });
  writeAllMessengerThreads(next);
}

// =========================================================================
// USER POSTS PERSISTENCE & COUNT FORMATTING
// =========================================================================

export function readFacebookUserPosts(accountId: string): FacebookUserPost[] {
  try {
    const raw = localStorage.getItem(FB_USER_POSTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((p) => p && p.accountId === accountId);
  } catch {
    return [];
  }
}

export function saveFacebookUserPost(post: FacebookUserPost): void {
  try {
    const raw = localStorage.getItem(FB_USER_POSTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    localStorage.setItem(FB_USER_POSTS_KEY, JSON.stringify([post, ...list].slice(0, 120)));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(FB_STATE_EVENT));
}

export function updateFacebookUserPost(
  postId: string,
  updater: (p: FacebookUserPost) => FacebookUserPost
): void {
  try {
    const raw = localStorage.getItem(FB_USER_POSTS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const next = parsed.map((p: FacebookUserPost) => (p.id === postId ? updater(p) : p));
    localStorage.setItem(FB_USER_POSTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(FB_STATE_EVENT));
}

/**
 * Permanently deletes a Facebook account from localStorage, clears its active session,
 * strips its posts, messenger threads, saved credentials, and IndexedDB media so it is
 * completely removed from the iPhone and can never be used to sign in again.
 */
export async function deleteFacebookAccountPermanently(accountId: string): Promise<void> {
  const accounts = readFacebookAccounts();
  const target = accounts.find((a) => a.id === accountId);
  const remaining = accounts.filter((a) => a.id !== accountId);
  writeFacebookAccounts(remaining);

  if (getActiveFacebookAccountId() === accountId) {
    setActiveFacebookAccountId(null);
  }

  // Purge posts authored by this account and gather mediaKeys
  const postMediaKeys: string[] = [];
  const chatMediaKeys: string[] = [];
  try {
    const rawPosts = localStorage.getItem(FB_USER_POSTS_KEY);
    if (rawPosts) {
      const parsed = JSON.parse(rawPosts);
      if (Array.isArray(parsed)) {
        const kept = parsed.filter((p: FacebookUserPost) => {
          if (p && p.accountId === accountId) {
            if (p.mediaKey) postMediaKeys.push(p.mediaKey);
            if (Array.isArray(p.mediaKeys)) postMediaKeys.push(...p.mediaKeys);
            return false;
          }
          return true;
        });
        localStorage.setItem(FB_USER_POSTS_KEY, JSON.stringify(kept));
      }
    }
  } catch {
    // ignore
  }

  // Purge Messenger threads for this account
  try {
    const allThreads = readAllMessengerThreads();
    const keptThreads = allThreads.filter((t) => {
      if (t.accountId === accountId) {
        t.messages.forEach((m) => {
          if (Array.isArray(m.mediaKeys)) chatMediaKeys.push(...m.mediaKeys);
        });
        return false;
      }
      return true;
    });
    writeAllMessengerThreads(keptThreads);
  } catch {
    // ignore
  }

  // Clear Meta Business Suite active session if pointing to this deleted account
  try {
    if (localStorage.getItem('meta_suite_active_account_id') === accountId) {
      localStorage.removeItem('meta_suite_active_account_id');
    }
  } catch {
    // ignore
  }

  // Purge IndexedDB photos for this account & its pages
  const pageIds = target ? target.pages.map((p) => p.id) : [];
  await deleteFacebookAccountMedia(accountId, pageIds, postMediaKeys, chatMediaKeys);
  window.dispatchEvent(new Event(FB_STATE_EVENT));
}

export function formatFacebookCount(num: number): string {
  const safe = Math.max(0, Math.floor(Number(num) || 0));
  if (safe < 1000) return String(safe);
  if (safe < 1_000_000) {
    const k = Math.floor((safe / 1000) * 10) / 10;
    return `${k % 1 === 0 ? Math.trunc(k) : k.toFixed(1)}K`;
  }
  const m = Math.floor((safe / 1_000_000) * 10) / 10;
  return `${m % 1 === 0 ? Math.trunc(m) : m.toFixed(1)}M`;
}
