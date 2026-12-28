import { getSimulatedTime } from './time';
import type { FileAttachmentMeta } from './filesSession';
import { ToolsChatAttachment } from './toolsCom';
import {
  FB_MESSENGER_KEY,
  FB_STATE_EVENT,
  FacebookAccount,
  FacebookMessengerMessage,
  FacebookMessengerThread,
  FacebookUserPost,
  readFacebookAccounts,
  readFacebookUserPosts,
  updateFacebookAccount,
  updateFacebookUserPost,
} from './facebook';
import {
  computeEstimatedAudienceRange,
  META_AUDIENCE_COUNTRIES,
} from './metaAudienceCountries';
import { generateCountryMatchedName } from './worldLocations';
import {
  TattooBotState,
  creditPolynationalUsd,
  generateTattooGiftCardCodesMessage,
  getTattooOpeningReply,
  processTattooClientTurn,
  spawnTattooBotState,
} from './tattooClientEngine';
import {
  ElonBotState,
  checkElonWaitingNoticeOverdue,
  getElonOpeningReply,
  processElonClientTurn,
  spawnElonBotState,
} from './elonClientEngine';
import { creditBtcgoDepositUsd } from './buyBtc';
import { normalizePhoneNumber } from './lifeProfile';
import {
  CloudAdThread,
  appendCloudThreadReply,
  deleteCloudBusinessAd,
  publishCloudBusinessAd,
  updateCloudBusinessAdStatus,
} from './metaCloudAds';
import { APP_ICON_PATHS, pushSystemNotification } from './notifications';

export const META_SUITE_STATE_EVENT = 'meta_suite_state_changed';
export const META_SUITE_ACTIVE_ACCOUNT_KEY = 'meta_suite_active_account_id';
export const META_SUITE_BALANCES_KEY = 'meta_suite_balances_v1';
export const META_SUITE_LINKED_CARD_KEY = 'meta_suite_linked_card_v1';
export const META_SUITE_CHECKOUT_KEY = 'meta_suite_checkout_v1';
export const META_SUITE_CONSUMED_TX_KEY = 'meta_suite_consumed_txs_v1';
export const META_SUITE_ADS_KEY = 'meta_suite_ads_v1';
export const META_SUITE_INBOX_KEY = 'meta_suite_inbox_v1';
export const ELON_WHATSAPP_THREADS_KEY = 'elon_whatsapp_threads_v1';
export const ELON_WA_STATE_EVENT = 'elon_whatsapp_state_changed';

export const MIN_META_DAILY_BUDGET_NGN = 1800;
export const META_VAT_RATE = 0.075;

export type MetaAdGoal = 'followers' | 'messages' | 'engagement';
export type MetaMessageMode = 'purely_business' | 'purely_clients';
export type MetaClientNiche =
  | 'tattoo'
  | 'inheritance'
  | 'hookup'
  | 'amira'
  | 'investment'
  | 'elon'
  | 'apartment'
  | 'celeb';

export const META_CLIENT_NICHES: Array<{
  id: MetaClientNiche;
  label: string;
  desc: string;
  ready: boolean;
}> = [
  { id: 'tattoo', label: 'Tattoo update', desc: 'Requires at least 1 image · full live client engine', ready: true },
  { id: 'inheritance', label: 'Inheritance update', desc: 'Coming soon', ready: false },
  { id: 'hookup', label: 'Hookup update', desc: 'Coming soon', ready: false },
  { id: 'amira', label: 'Amira update', desc: 'Coming soon', ready: false },
  { id: 'investment', label: 'Investment update', desc: 'Coming soon', ready: false },
  { id: 'elon', label: 'Elon update', desc: 'Tesla reservation · full live client engine', ready: true },
  { id: 'apartment', label: 'Apartment update', desc: 'Coming soon', ready: false },
  { id: 'celeb', label: 'Celeb update', desc: 'Coming soon', ready: false },
];

export type MetaGenderTarget = 'all' | 'male' | 'female';
export type MetaDurationMode = 'continuous' | 'end_date';

export interface LinkedMoniPayCard {
  cardNumber: string;
  last4: string;
  expiry: string;
  cvv: string;
  holderName: string;
  linkedAt: number;
}

export interface MetaBankTransferSession {
  sessionId: string;
  accountId: string;
  bankName: string;
  beneficiaryName: 'Facebookads';
  accountNumber: string;
  amountNGN: number;
  createdAt: number;
}

export interface MetaBoostedAd {
  id: string;
  accountId: string;
  pageId?: string;
  authorName: string;
  postId: string;
  postText: string;
  postMediaKey?: string;
  goal: MetaAdGoal;
  messageMode?: MetaMessageMode;
  clientNiche?: MetaClientNiche;
  cloudAdId?: string;
  isCloudConnected?: boolean;
  audienceName: string;
  country: string;
  audienceSize: number;
  minAge: number;
  maxAge: number;
  gender: MetaGenderTarget;
  dailyBudgetNGN: number;
  durationMode: MetaDurationMode;
  durationDays: number;
  businessHoursOnly: boolean;
  status: 'active' | 'paused' | 'completed';
  createdAt: number;
  endsAt: number | null;
  lastTickAt: number;
  nextLeadAt: number;
  // Natural CPM / quality factor (lower = stronger ad, higher = weaker/terrible ad)
  targetCpmNGN: number;
  // Live results
  reach: number;
  conversationsStarted: number;
  followersGained: number;
  engagementsGained: number;
  spentNGN: number;
}

export interface MetaInboxMessage {
  id: string;
  sender: 'lead' | 'page';
  text: string;
  mediaKeys?: string[];
  toolAttachment?: ToolsChatAttachment;
  fileAttachment?: FileAttachmentMeta;
  timestamp: number;
  edited?: boolean;
}

export interface MetaInboxThread {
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
  messages: MetaInboxMessage[];
  clientNiche?: MetaClientNiche;
  /** Hidden Tattoo client engine state — NEVER render trust/balance/personality in UI */
  tattooBot?: TattooBotState;
  /** Hidden Elon/Tesla reservation client engine state — NEVER render hidden stats in UI */
  elonBot?: ElonBotState;
  replyAt?: number;
  simReplyAt?: number;
  burstActive?: boolean;
  pendingReplyText?: string;
  pendingGiftCard?: { amount: number; brand: string };
  pendingBankPayout?: { amount: number; terminalUsed: string; matched: boolean };
  pendingBtcPayout?: { amountUsd: number; addressUsed: string; matched: boolean };
  isCloudThread?: boolean;
  cloudThreadId?: string;
  cloudAdId?: string;
  viewerAccountId?: string;
  channel?: 'messenger' | 'whatsapp';
  deviceId?: string;
  whatsappNumber?: string;
  whatsappDisplayPhone?: string;
  whatsappStartedAt?: number;
  whatsappStartMessageIndex?: number;
}

export interface ElonWhatsappThread {
  id: string;
  sourceMetaThreadId: string;
  accountId: string;
  leadName: string;
  leadCountry: string;
  avatarBg: string;
  deviceId: string;
  whatsappNumber: string;
  whatsappDisplayPhone: string;
  unreadCount: number;
  updatedAt: number;
  createdAt: number;
  /** Completely fresh WhatsApp message store — never clones Messenger history */
  messages: MetaInboxMessage[];
  /** Independent copy of ElonBotState after handoff */
  elonBot: ElonBotState;
  replyAt?: number;
  simReplyAt?: number;
  burstActive?: boolean;
  pendingReplyText?: string;
  pendingBankPayout?: { amount: number; terminalUsed: string; matched: boolean };
  pendingBtcPayout?: { amountUsd: number; addressUsed: string; matched: boolean };
}

// =========================================================================
// ACTIVE ACCOUNT & AD BALANCE STORAGE
// =========================================================================

export function readMetaSuiteAccountId(): string | null {
  try {
    return localStorage.getItem(META_SUITE_ACTIVE_ACCOUNT_KEY) || null;
  } catch {
    return null;
  }
}

export function setMetaSuiteAccountId(accountId: string | null): void {
  try {
    if (accountId) {
      localStorage.setItem(META_SUITE_ACTIVE_ACCOUNT_KEY, accountId);
    } else {
      localStorage.removeItem(META_SUITE_ACTIVE_ACCOUNT_KEY);
    }
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
}

export function getMetaSuiteActiveAccount(): FacebookAccount | null {
  const accounts = readFacebookAccounts().filter((a) => !a.disabled);
  const savedId = readMetaSuiteAccountId();
  if (!savedId) return null;
  return accounts.find((a) => a.id === savedId) || null;
}

function readBalancesMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(META_SUITE_BALANCES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function readMetaAdBalance(accountId: string): number {
  if (!accountId) return 0;
  const map = readBalancesMap();
  const val = Number(map[accountId]);
  return Number.isFinite(val) && val >= 0 ? Math.round(val * 100) / 100 : 0;
}

export function writeMetaAdBalance(accountId: string, nextAmount: number): number {
  const safe = Math.max(0, Math.round(nextAmount * 100) / 100);
  const map = readBalancesMap();
  map[accountId] = safe;
  try {
    localStorage.setItem(META_SUITE_BALANCES_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
  return safe;
}

// =========================================================================
// MONIPAY CARD LINKING & DIRECT 10s CHARGE + BANK TRANSFER ("Facebookads")
// =========================================================================

export function readLinkedMoniPayCard(): LinkedMoniPayCard | null {
  try {
    const raw = localStorage.getItem(META_SUITE_LINKED_CARD_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LinkedMoniPayCard>;
    if (parsed && parsed.cardNumber && parsed.expiry && parsed.cvv) {
      return parsed as LinkedMoniPayCard;
    }
  } catch {
    // ignore
  }
  return null;
}

export function unlinkMoniPayCard(): void {
  try {
    localStorage.removeItem(META_SUITE_LINKED_CARD_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
}

export function verifyAndLinkMoniPayCard(params: {
  cardNumber: string;
  expiry: string;
  cvv: string;
}): { ok: true; card: LinkedMoniPayCard } | { ok: false; error: string } {
  const cleanInputNum = params.cardNumber.replace(/\D/g, '');
  const cleanInputExp = params.expiry.trim();
  const cleanInputCvv = params.cvv.trim();

  const realCardNo = (localStorage.getItem('monipay_card_no') || '4352 9012 3345 6178').replace(
    /\D/g,
    ''
  );
  const realCvv = (localStorage.getItem('monipay_card_cvv') || '419').trim();
  const realExpiry = (localStorage.getItem('monipay_card_expiry') || '09/31').trim();

  if (cleanInputNum !== realCardNo) {
    return {
      ok: false,
      error: 'Card number does not match your active MoniPay card. Check your MoniPay Cards screen.',
    };
  }
  if (cleanInputExp !== realExpiry) {
    return {
      ok: false,
      error: `Expiry date mismatch. Enter the exact expiry shown on your MoniPay card (${realExpiry}).`,
    };
  }
  if (cleanInputCvv !== realCvv) {
    return {
      ok: false,
      error: 'Invalid CVV. Enter the exact 3-digit CVV from your MoniPay card.',
    };
  }

  const fn = localStorage.getItem('ios_firstName') || 'Edward';
  const ln = localStorage.getItem('ios_lastName') || 'Azubuike';

  const card: LinkedMoniPayCard = {
    cardNumber: localStorage.getItem('monipay_card_no') || '4352 9012 3345 6178',
    last4: cleanInputNum.slice(-4),
    expiry: realExpiry,
    cvv: realCvv,
    holderName: `${fn} ${ln}`.trim(),
    linkedAt: getSimulatedTime(),
  };

  try {
    localStorage.setItem(META_SUITE_LINKED_CARD_KEY, JSON.stringify(card));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
  return { ok: true, card };
}

export function chargeLinkedMoniPayCard(
  accountId: string,
  amountNGN: number
): { ok: true; newAdBalance: number; newMoniPayBalance: number } | { ok: false; error: string } {
  const amt = Math.round(amountNGN);
  if (!Number.isFinite(amt) || amt < 500) {
    return { ok: false, error: 'Minimum top-up amount is ₦500.' };
  }

  const card = readLinkedMoniPayCard();
  if (!card) {
    return { ok: false, error: 'No MoniPay card linked.' };
  }

  const rawBal = localStorage.getItem('monipay_balance');
  const currentMoniPayBal = rawBal !== null ? parseFloat(rawBal) : 0;
  if (!Number.isFinite(currentMoniPayBal) || currentMoniPayBal < amt) {
    return {
      ok: false,
      error: `Insufficient MoniPay balance (₦${(currentMoniPayBal || 0).toLocaleString()}). Fund MoniPay and try again.`,
    };
  }

  const nextMoniPayBal = Math.max(0, Math.round((currentMoniPayBal - amt) * 100) / 100);
  localStorage.setItem('monipay_balance', String(nextMoniPayBal));

  try {
    const rawTxs = localStorage.getItem('monipay_transactions');
    const txs = rawTxs ? JSON.parse(rawTxs) : [];
    const list = Array.isArray(txs) ? txs : [];
    const nowDate = new Date(getSimulatedTime());
    const txEntry = {
      id: `tx_meta_card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'outbound',
      txType: 'Send',
      title: 'Facebookads',
      subtitle: `Meta Business Suite Card •••• ${card.last4}`,
      recipientName: 'Facebookads',
      accountNo: `CARD-${card.last4}`,
      bankName: 'Meta Ads Billing',
      amount: amt,
      processingStatus: 'Successful',
      timeStr: nowDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: getSimulatedTime(),
    };
    list.unshift(txEntry);
    localStorage.setItem('monipay_transactions', JSON.stringify(list));
  } catch {
    // ignore
  }

  window.dispatchEvent(new Event('monipay_external_update'));
  const nextAdBal = writeMetaAdBalance(accountId, readMetaAdBalance(accountId) + amt);
  return { ok: true, newAdBalance: nextAdBal, newMoniPayBalance: nextMoniPayBal };
}

function generateTenDigitAcct(): string {
  const prefixes = ['90', '81', '70', '80', '91', '54'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  let tail = '';
  for (let i = 0; i < 8; i++) tail += String(Math.floor(Math.random() * 10));
  return `${p}${tail}`;
}

function readConsumedMetaTxIds(): string[] {
  try {
    const raw = localStorage.getItem(META_SUITE_CONSUMED_TX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function markMetaTxConsumed(txId: string): void {
  try {
    const next = Array.from(new Set([...readConsumedMetaTxIds(), txId])).slice(-150);
    localStorage.setItem(META_SUITE_CONSUMED_TX_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function createMetaBankTransferSession(
  accountId: string,
  amountNGN: number
): MetaBankTransferSession {
  const session: MetaBankTransferSession = {
    sessionId: `meta_dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    accountId,
    bankName: 'MoniPay Merchant Bank',
    beneficiaryName: 'Facebookads',
    accountNumber: generateTenDigitAcct(),
    amountNGN: Math.max(500, Math.round(amountNGN)),
    createdAt: getSimulatedTime(),
  };
  localStorage.setItem(META_SUITE_CHECKOUT_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
  return session;
}

export function readMetaBankTransferSession(): MetaBankTransferSession | null {
  try {
    const raw = localStorage.getItem(META_SUITE_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MetaBankTransferSession>;
    if (parsed && parsed.sessionId && parsed.accountNumber && typeof parsed.amountNGN === 'number') {
      return parsed as MetaBankTransferSession;
    }
  } catch {
    // ignore
  }
  return null;
}

export function clearMetaBankTransferSession(): void {
  try {
    localStorage.removeItem(META_SUITE_CHECKOUT_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
}

export function findMatchingMetaMoniPayTransfer(session: MetaBankTransferSession): string | null {
  const targetAcct = String(session.accountNumber).trim();
  const targetAmount = Number(session.amountNGN);
  const consumed = new Set(readConsumedMetaTxIds());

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

export function checkAndCompletePendingMetaTransfer(): {
  accountId: string;
  creditedNGN: number;
  newBalance: number;
} | null {
  const session = readMetaBankTransferSession();
  if (!session) return null;
  const txId = findMatchingMetaMoniPayTransfer(session);
  if (!txId) return null;
  markMetaTxConsumed(txId);
  clearMetaBankTransferSession();
  const newBalance = writeMetaAdBalance(
    session.accountId,
    readMetaAdBalance(session.accountId) + session.amountNGN
  );
  return {
    accountId: session.accountId,
    creditedNGN: session.amountNGN,
    newBalance,
  };
}

// =========================================================================
// ADS PERSISTENCE, IMPRESSIONS ESTIMATOR & NATURAL AD DELIVERY ENGINE
// =========================================================================

export function readAllMetaAds(): MetaBoostedAd[] {
  try {
    const raw = localStorage.getItem(META_SUITE_ADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MetaBoostedAd[]) : [];
  } catch {
    return [];
  }
}

export function writeAllMetaAds(ads: MetaBoostedAd[]): void {
  try {
    localStorage.setItem(META_SUITE_ADS_KEY, JSON.stringify(ads.slice(0, 60)));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
}

export function readMetaAdsForAccount(accountId: string): MetaBoostedAd[] {
  return readAllMetaAds().filter((ad) => ad.accountId === accountId);
}

/**
 * Estimates daily impressions based on daily budget & audience size:
 * At ₦1,800 on a ~297M audience, yields ~180 - 297 impressions/day (0.0001% baseline).
 * Scales realistically with higher daily budgets!
 */
export function estimateDailyImpressions(dailyBudgetNGN: number, audienceSize: number): {
  low: number;
  high: number;
  label: string;
} {
  const safeBudget = Math.max(MIN_META_DAILY_BUDGET_NGN, dailyBudgetNGN);
  const budgetRatio = safeBudget / MIN_META_DAILY_BUDGET_NGN;
  // Scale gently with audience size relative to 297M baseline
  const audienceFactor = Math.max(0.22, Math.min(1.45, Math.pow(audienceSize / 297_000_000, 0.25)));
  const low = Math.max(40, Math.round(180 * budgetRatio * audienceFactor));
  const high = Math.max(low + 60, Math.round(297 * budgetRatio * audienceFactor * 1.15));

  const fmt = (n: number) =>
    n >= 1_000_000
      ? `${(n / 1_000_000).toFixed(1)}M`
      : n >= 1_000
        ? `${(n / 1_000).toFixed(1)}K`
        : String(n);

  return { low, high, label: `${fmt(low)} – ${fmt(high)}` };
}

function rollNaturalTargetCpmNGN(dailyBudgetNGN: number): number {
  const roll = Math.random();
  // Low budgets (around ₦1,800) have harder optimization & rarer messages
  if (dailyBudgetNGN <= 2200) {
    if (roll < 0.22) return 2600 + Math.random() * 1800; // Terrible ad — rarely/never messages
    if (roll < 0.72) return 900 + Math.random() * 1100; // 1–2 messages max per ₦1,800
    return 420 + Math.random() * 350; // Lucky solid delivery
  }
  // Standard / larger budgets span Meta's real-world CPM tiers (₦50 -> ₦1,000+)
  if (roll < 0.18) return 52 + Math.random() * 68; // Viral / hot ad (₦50–₦120/msg)
  if (roll < 0.58) return 165 + Math.random() * 240; // Good / average ad (₦165–₦405/msg)
  if (roll < 0.85) return 420 + Math.random() * 480; // Expensive ad (₦420–₦900/msg)
  return 1000 + Math.random() * 1600; // Poor ad (rare messages even over days)
}

export function createMetaBoostedAd(params: {
  account: FacebookAccount;
  post: FacebookUserPost;
  goal: MetaAdGoal;
  audienceName: string;
  country: string;
  minAge: number;
  maxAge: number;
  gender: MetaGenderTarget;
  dailyBudgetNGN: number;
  durationMode: MetaDurationMode;
  durationDays: number;
  businessHoursOnly: boolean;
  messageMode?: MetaMessageMode;
  clientNiche?: MetaClientNiche;
}): { ok: true; ad: MetaBoostedAd } | { ok: false; error: string } {
  const balance = readMetaAdBalance(params.account.id);
  const dailyBudget = Math.max(MIN_META_DAILY_BUDGET_NGN, Math.round(params.dailyBudgetNGN));

  if (
    params.goal === 'messages' &&
    params.messageMode === 'purely_clients' &&
    params.clientNiche === 'tattoo'
  ) {
    const hasImage = Boolean(
      params.post.mediaKey || (Array.isArray(params.post.mediaKeys) && params.post.mediaKeys.length > 0)
    );
    if (!hasImage) {
      return {
        ok: false,
        error: 'Tattoo update ads require at least 1 image in the post. Pick or publish a post with a photo first.',
      };
    }
  }

  if (balance < MIN_META_DAILY_BUDGET_NGN) {
    return {
      ok: false,
      error: `Minimum ad balance of ₦${MIN_META_DAILY_BUDGET_NGN.toLocaleString()} is required to boost this post. Tap Add Balance first.`,
    };
  }

  // If choosing an end date, divide available account funds across the selected days
  const effectiveDailyBudget =
    params.durationMode === 'end_date'
      ? Math.max(
          MIN_META_DAILY_BUDGET_NGN,
          Math.min(dailyBudget, Math.round(balance / Math.max(1, params.durationDays)))
        )
      : dailyBudget;

  const aud = computeEstimatedAudienceRange({
    countryName: params.country,
    minAge: params.minAge,
    maxAge: params.maxAge,
    gender: params.gender,
  });

  const nowSim = getSimulatedTime();
  const targetCpmNGN = rollNaturalTargetCpmNGN(effectiveDailyBudget);
  // First natural lead arrives between 2.5 and 11 simulated hours later (never immediate flood!)
  const firstLeadDelayMs = (2.5 + Math.random() * 8.5) * 60 * 60 * 1000;

  const isPurelyBusiness = params.goal === 'messages' && params.messageMode === 'purely_business';
  const adId = `meta_ad_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cloudAdId = isPurelyBusiness ? `cad_${adId}` : undefined;

  const ad: MetaBoostedAd = {
    id: adId,
    accountId: params.account.id,
    pageId: params.post.pageId,
    authorName: params.post.authorName,
    postId: params.post.id,
    postText: params.post.text || 'Sponsored Post',
    postMediaKey: params.post.mediaKey || params.post.mediaKeys?.[0],
    goal: params.goal,
    ...(params.goal === 'messages' && params.messageMode ? { messageMode: params.messageMode } : {}),
    ...(params.goal === 'messages' && params.messageMode === 'purely_clients' && params.clientNiche
      ? { clientNiche: params.clientNiche }
      : {}),
    ...(cloudAdId ? { cloudAdId, isCloudConnected: true } : {}),
    audienceName: params.audienceName.trim() || 'Advantage+ audience',
    country: params.country,
    audienceSize: aud.baseSize,
    minAge: params.minAge,
    maxAge: params.maxAge,
    gender: params.gender,
    dailyBudgetNGN: effectiveDailyBudget,
    durationMode: params.durationMode,
    durationDays: params.durationMode === 'end_date' ? Math.max(1, params.durationDays) : 0,
    businessHoursOnly: params.businessHoursOnly,
    status: 'active',
    createdAt: nowSim,
    endsAt:
      params.durationMode === 'end_date'
        ? nowSim + Math.max(1, params.durationDays) * 24 * 60 * 60 * 1000
        : null,
    lastTickAt: nowSim,
    nextLeadAt: nowSim + firstLeadDelayMs,
    targetCpmNGN,
    reach: 0,
    conversationsStarted: 0,
    followersGained: 0,
    engagementsGained: 0,
    spentNGN: 0,
  };

  writeAllMetaAds([ad, ...readAllMetaAds()]);

  if (isPurelyBusiness && cloudAdId) {
    void publishCloudBusinessAd({
      cloudAdId,
      localAdId: ad.id,
      advertiserAccountId: params.account.id,
      advertiserName: ad.authorName,
      advertiserPageId: ad.pageId,
      postText: ad.postText,
      country: ad.country,
      dailyBudgetNGN: ad.dailyBudgetNGN,
      status: 'active',
      createdAt: Date.now(),
      endsAt: ad.endsAt,
    });
  }

  return { ok: true, ad };
}

export function updateMetaAdStatus(
  adId: string,
  status: 'active' | 'paused' | 'completed'
): void {
  const nowSim = getSimulatedTime();
  let targetCloudId: string | undefined;
  const next = readAllMetaAds().map((ad) => {
    if (ad.id === adId) {
      targetCloudId = ad.cloudAdId;
      return { ...ad, status, lastTickAt: nowSim };
    }
    return ad;
  });
  writeAllMetaAds(next);
  if (targetCloudId) {
    void updateCloudBusinessAdStatus(targetCloudId, status);
  }
}

export function deleteMetaAd(adId: string): void {
  const all = readAllMetaAds();
  const target = all.find((a) => a.id === adId);
  writeAllMetaAds(all.filter((ad) => ad.id !== adId));
  if (target?.cloudAdId) {
    void deleteCloudBusinessAd(target.cloudAdId);
  }
}

// =========================================================================
// META BUSINESS SUITE INBOX (MESSENGER-STYLE WITH SPOOF & EDITING)
// =========================================================================

export function readAllMetaInboxThreads(): MetaInboxThread[] {
  try {
    const raw = localStorage.getItem(META_SUITE_INBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MetaInboxThread[]) : [];
  } catch {
    return [];
  }
}

function syncMetaInboxThreadsToMessenger(metaThreads: MetaInboxThread[]): void {
  try {
    const raw = localStorage.getItem(FB_MESSENGER_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const currentMessenger: FacebookMessengerThread[] = Array.isArray(parsed) ? parsed : [];
    const nextMessenger = [...currentMessenger];

    metaThreads.forEach((mt) => {
      if (!mt || !mt.accountId || !mt.id) return;
      const mappedMessages: FacebookMessengerMessage[] = (mt.messages || []).map((m) => ({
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
        seen: m.sender === 'lead' ? true : (mt.unreadCount || 0) === 0,
      }));

      const idx = nextMessenger.findIndex(
        (t) => t.accountId === mt.accountId && t.peerId === mt.id
      );
      const subtitle =
        mt.channel === 'whatsapp'
          ? 'Continued on WhatsApp'
          : `Ad Inquiry • ${mt.leadCountry || 'Sponsored Ad'}`;

      if (idx >= 0) {
        nextMessenger[idx] = {
          ...nextMessenger[idx],
          peerName: mt.leadName,
          peerAvatarBg: mt.avatarBg || nextMessenger[idx].peerAvatarBg,
          peerSubtitle: mt.channel === 'whatsapp' ? 'Continued on WhatsApp' : nextMessenger[idx].peerSubtitle || subtitle,
          unreadCount: mt.unreadCount || 0,
          updatedAt: mt.updatedAt,
          messages: mappedMessages,
        };
      } else {
        nextMessenger.unshift({
          accountId: mt.accountId,
          peerId: mt.id,
          peerName: mt.leadName,
          peerAvatarUrl: '',
          peerAvatarBg: mt.avatarBg || 'linear-gradient(135deg, #2563EB, #1D4ED8)',
          peerVerified: false,
          peerSubtitle: subtitle,
          unreadCount: mt.unreadCount || 0,
          updatedAt: mt.updatedAt,
          messages: mappedMessages,
        });
      }
    });

    localStorage.setItem(FB_MESSENGER_KEY, JSON.stringify(nextMessenger.slice(0, 150)));
  } catch {
    // ignore
  }
}

export function writeAllMetaInboxThreads(threads: MetaInboxThread[]): void {
  const sliced = threads.slice(0, 120);
  try {
    localStorage.setItem(META_SUITE_INBOX_KEY, JSON.stringify(sliced));
  } catch {
    // ignore
  }
  syncMetaInboxThreadsToMessenger(sliced);
  window.dispatchEvent(new Event(META_SUITE_STATE_EVENT));
  window.dispatchEvent(new Event(FB_STATE_EVENT));
}

export function readMetaInboxForAccount(accountId: string): MetaInboxThread[] {
  return readAllMetaInboxThreads()
    .filter((t) => t.accountId === accountId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function readAllElonWhatsappThreads(): ElonWhatsappThread[] {
  try {
    const raw = localStorage.getItem(ELON_WHATSAPP_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ElonWhatsappThread[]) : [];
  } catch {
    return [];
  }
}

export function writeAllElonWhatsappThreads(threads: ElonWhatsappThread[]): void {
  const sliced = threads.slice(0, 120);
  try {
    localStorage.setItem(ELON_WHATSAPP_THREADS_KEY, JSON.stringify(sliced));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(ELON_WA_STATE_EVENT));
}

export function readElonWhatsappThreadsForDevice(
  activeDeviceId: string,
  activeWaPhoneDigits?: string | null
): ElonWhatsappThread[] {
  const normActivePhone = activeWaPhoneDigits ? normalizePhoneNumber(activeWaPhoneDigits) : '';
  return readAllElonWhatsappThreads()
    .filter((t) => {
      if (!t || !t.elonBot) return false;
      if (t.deviceId && activeDeviceId && t.deviceId === activeDeviceId) return true;
      if (normActivePhone && t.whatsappNumber) {
        return normalizePhoneNumber(t.whatsappNumber) === normActivePhone;
      }
      return false;
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function markElonWhatsappThreadRead(threadId: string): void {
  const all = readAllElonWhatsappThreads();
  const target = all.find((t) => t.id === threadId);
  if (!target || (target.unreadCount || 0) === 0) return;
  writeAllElonWhatsappThreads(
    all.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t))
  );
}

export function addElonWhatsappMessage(
  threadId: string,
  sender: 'lead' | 'page',
  text: string,
  toolAttachment?: ToolsChatAttachment
): MetaInboxMessage | null {
  const clean = text.trim();
  if (!clean && !toolAttachment) return null;
  const nowSim = getSimulatedTime();
  const nowReal = Date.now();
  const msg: MetaInboxMessage = {
    id: `wamsg_${nowReal}_${Math.random().toString(36).slice(2, 6)}`,
    sender,
    text: clean,
    ...(toolAttachment ? { toolAttachment } : {}),
    timestamp: nowSim,
  };

  let changed = false;
  const next = readAllElonWhatsappThreads().map((t) => {
    if (t.id !== threadId) return t;
    changed = true;
    let updated: ElonWhatsappThread = {
      ...t,
      updatedAt: nowSim,
      unreadCount: sender === 'lead' ? (t.unreadCount || 0) + 1 : 0,
      messages: [...t.messages, msg],
    };

    if (sender === 'page' && t.elonBot && t.elonBot.stage !== 'left') {
      const isDoubleText = Boolean(t.replyAt && nowReal < t.replyAt);
      const res = processElonClientTurn({
        state: t.elonBot,
        text: clean,
        toolAttachment,
        nowRealMs: nowReal,
        nowSimMs: nowSim,
        isDoubleTextWhileAway: isDoubleText,
      });
      updated = {
        ...updated,
        elonBot: res.nextState,
        burstActive: res.isBurstReply,
        ...(res.replyText
          ? {
              replyAt: nowReal + res.delayRealMs,
              simReplyAt: nowSim + res.delaySimMs,
              pendingReplyText: res.replyText,
              pendingBankPayout: res.bankPayout,
              pendingBtcPayout: res.btcPayout,
            }
          : {
              replyAt: undefined,
              simReplyAt: undefined,
              pendingReplyText: undefined,
              pendingBankPayout: undefined,
              pendingBtcPayout: undefined,
            }),
      };
    }

    return updated;
  });

  if (changed) writeAllElonWhatsappThreads(next);
  return msg;
}

export function flushPendingElonWhatsappReplies(
  nowReal = Date.now(),
  nowSim = getSimulatedTime()
): boolean {
  const all = readAllElonWhatsappThreads();
  let dirty = false;

  const next = all.map((t) => {
    if (!t.pendingReplyText) return t;
    const dueReal = Boolean(t.replyAt && nowReal >= t.replyAt);
    const dueSim = Boolean(t.simReplyAt && nowSim >= t.simReplyAt);
    if (!dueReal && !dueSim) return t;

    dirty = true;
    const replyMsg: MetaInboxMessage = {
      id: `wamsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'lead',
      text: t.pendingReplyText,
      timestamp: nowSim,
    };

    if (t.pendingBankPayout && t.pendingBankPayout.matched) {
      creditPolynationalUsd(t.pendingBankPayout.amount, t.leadName);
    }
    if (t.pendingBtcPayout && t.pendingBtcPayout.matched) {
      creditBtcgoDepositUsd(t.pendingBtcPayout.amountUsd, t.leadName);
    }

    try {
      const ts = new Date(nowSim).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const preview = `${t.leadName}: ${t.pendingReplyText}`;
      pushSystemNotification({
        appName: 'WhatsApp',
        iconPath: APP_ICON_PATHS.whatsapp,
        title: 'WhatsApp',
        messagePreview: preview,
        timestamp: ts,
      });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('app_trigger_custom_notification', {
            detail: { title: 'WhatsApp', body: preview, alreadyPersisted: true },
          })
        );
      }
    } catch {
      // ignore notification errors
    }

    return {
      ...t,
      updatedAt: nowSim,
      unreadCount: (t.unreadCount || 0) + 1,
      messages: [...t.messages, replyMsg],
      replyAt: undefined,
      simReplyAt: undefined,
      pendingReplyText: undefined,
      pendingBankPayout: undefined,
      pendingBtcPayout: undefined,
      elonBot: { ...t.elonBot, lastSeenAt: nowReal },
    };
  });

  if (dirty) writeAllElonWhatsappThreads(next);
  return dirty;
}

export function markMetaInboxThreadRead(threadId: string): void {
  const all = readAllMetaInboxThreads();
  const target = all.find((t) => t.id === threadId);
  if (!target || (target.unreadCount || 0) === 0) return;
  const next = all.map((t) =>
    t.id === threadId ? { ...t, unreadCount: 0 } : t
  );
  writeAllMetaInboxThreads(next);
}

export function addMetaInboxMessage(
  threadId: string,
  sender: 'lead' | 'page',
  text: string,
  mediaKeys?: string[],
  toolAttachment?: ToolsChatAttachment,
  fileAttachment?: FileAttachmentMeta
): MetaInboxMessage | null {
  const clean = text.trim();
  const validMedia =
    Array.isArray(mediaKeys) && mediaKeys.length > 0
      ? mediaKeys.filter((k) => typeof k === 'string' && k.length > 0)
      : undefined;
  if (!clean && !validMedia && !toolAttachment && !fileAttachment) return null;
  const nowSim = getSimulatedTime();
  const msg: MetaInboxMessage = {
    id: `mmsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    sender,
    text: clean,
    ...(validMedia ? { mediaKeys: validMedia } : {}),
    ...(toolAttachment ? { toolAttachment } : {}),
    ...(fileAttachment ? { fileAttachment } : {}),
    timestamp: nowSim,
  };
  const nowReal = Date.now();
  let mirrorCloudThread: MetaInboxThread | null = null;
  const next = readAllMetaInboxThreads().map((t) => {
    if (t.id !== threadId) return t;
    let updated: MetaInboxThread = {
      ...t,
      updatedAt: nowSim,
      unreadCount: sender === 'lead' ? t.unreadCount + 1 : 0,
      messages: [...t.messages, msg],
    };

    // Route Purely Clients Tattoo bot replies with burst timing & single pending queue
    if (sender === 'page' && t.tattooBot && t.tattooBot.paymentStage !== 'left' && t.tattooBot.paymentStage !== 'completed') {
      const isDoubleText = Boolean(t.replyAt && nowReal < t.replyAt);
      const res = processTattooClientTurn({
        state: t.tattooBot,
        text: clean,
        toolAttachment,
        nowRealMs: nowReal,
        isDoubleTextWhileAway: isDoubleText,
      });
      updated = {
        ...updated,
        tattooBot: res.nextState,
        burstActive: res.isBurstReply,
        ...(res.replyText
          ? {
              replyAt: nowReal + res.delayRealMs,
              simReplyAt: nowSim + res.delaySimMs,
              pendingReplyText: res.replyText,
              pendingGiftCard: res.giftCardPayout,
              pendingBankPayout: res.bankPayout,
              pendingBtcPayout: undefined,
            }
          : {
              replyAt: undefined,
              simReplyAt: undefined,
              pendingReplyText: undefined,
              pendingGiftCard: undefined,
              pendingBankPayout: undefined,
              pendingBtcPayout: undefined,
            }),
      };
    }

    // Route Purely Clients Elon/Tesla Reservation bot replies (ONLY while still on Messenger)
    if (sender === 'page' && t.elonBot && t.elonBot.stage !== 'left' && t.channel !== 'whatsapp') {
      const isDoubleText = Boolean(t.replyAt && nowReal < t.replyAt);
      const res = processElonClientTurn({
        state: t.elonBot,
        text: clean,
        toolAttachment,
        nowRealMs: nowReal,
        nowSimMs: nowSim,
        isDoubleTextWhileAway: isDoubleText,
      });

      if (res.whatsappHandoff) {
        // Create a COMPLETELY FRESH, decoupled WhatsApp thread on the matched device
        // Never clones Messenger messages and never mutates the Messenger thread afterward!
        const existingWa = readAllElonWhatsappThreads();
        const waId = `waelon_${t.id}`;
        if (!existingWa.some((w) => w.id === waId)) {
          const firstName = (t.leadName || 'Hey').split(' ')[0];
          const freshOpener: MetaInboxMessage = {
            id: `wamsg_open_${nowReal}_${Math.random().toString(36).slice(2, 6)}`,
            sender: 'lead',
            text: `Hey, it’s ${firstName}! I just texted you here on WhatsApp — ready to keep going with my Tesla reservation.`,
            timestamp: nowSim,
          };
          const newWaThread: ElonWhatsappThread = {
            id: waId,
            sourceMetaThreadId: t.id,
            accountId: t.accountId,
            leadName: t.leadName,
            leadCountry: t.leadCountry,
            avatarBg: t.avatarBg || 'linear-gradient(135deg,#2563EB,#1D4ED8)',
            deviceId: res.whatsappHandoff.deviceId,
            whatsappNumber: res.whatsappHandoff.phoneNumber,
            whatsappDisplayPhone: res.whatsappHandoff.displayPhone,
            unreadCount: 1,
            updatedAt: nowSim,
            createdAt: nowSim,
            messages: [freshOpener],
            elonBot: { ...res.nextState, paidFeeReasons: [...(res.nextState.paidFeeReasons || [])] },
          };
          writeAllElonWhatsappThreads([newWaThread, ...existingWa]);
          try {
            const ts = new Date(nowSim).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
            const preview = `${t.leadName}: ${freshOpener.text}`;
            pushSystemNotification({
              appName: 'WhatsApp',
              iconPath: APP_ICON_PATHS.whatsapp,
              title: 'WhatsApp',
              messagePreview: preview,
              timestamp: ts,
            });
            if (typeof window !== 'undefined') {
              window.dispatchEvent(
                new CustomEvent('app_trigger_custom_notification', {
                  detail: { title: 'WhatsApp', body: preview, alreadyPersisted: true },
                })
              );
            }
          } catch {
            // ignore notification errors
          }
        }
      }

      updated = {
        ...updated,
        elonBot: res.nextState,
        burstActive: res.isBurstReply,
        ...(res.whatsappHandoff
          ? {
              channel: 'whatsapp' as const,
              deviceId: res.whatsappHandoff.deviceId,
              whatsappNumber: res.whatsappHandoff.phoneNumber,
              whatsappDisplayPhone: res.whatsappHandoff.displayPhone,
              whatsappStartedAt: nowSim,
            }
          : {}),
        ...(res.replyText
          ? {
              replyAt: nowReal + res.delayRealMs,
              simReplyAt: nowSim + res.delaySimMs,
              pendingReplyText: res.replyText,
              pendingGiftCard: undefined,
              pendingBankPayout: res.bankPayout,
              pendingBtcPayout: res.btcPayout,
            }
          : {
              replyAt: undefined,
              simReplyAt: undefined,
              pendingReplyText: undefined,
              pendingGiftCard: undefined,
              pendingBankPayout: undefined,
              pendingBtcPayout: undefined,
            }),
      };
    }

    if (sender === 'page' && t.isCloudThread && t.cloudThreadId && clean) {
      mirrorCloudThread = updated;
    }

    return updated;
  });
  writeAllMetaInboxThreads(next);

  if (mirrorCloudThread) {
    const mt = mirrorCloudThread as MetaInboxThread;
    if (mt.cloudThreadId && mt.cloudAdId && mt.viewerAccountId) {
      const cached: CloudAdThread = {
        threadId: mt.cloudThreadId,
        cloudAdId: mt.cloudAdId,
        advertiserAccountId: mt.accountId,
        advertiserName: mt.postSnippet || 'Business',
        viewerAccountId: mt.viewerAccountId,
        viewerName: mt.leadName,
        viewerCountry: mt.leadCountry,
        postSnippet: mt.postSnippet,
        updatedAt: Date.now(),
        messages: mt.messages.map((m) => ({
          id: m.id,
          sender: m.sender === 'lead' ? 'viewer' : 'advertiser',
          text: m.text,
          timestamp: m.timestamp,
        })),
      };
      void appendCloudThreadReply({
        thread: cached,
        sender: 'advertiser',
        text: clean,
      });
    }
  }

  return msg;
}

const giftCardFlushInFlight = new Set<string>();

export function isThreadInActiveBurst(t: MetaInboxThread, nowReal = Date.now()): boolean {
  if (t.tattooBot) {
    if (t.tattooBot.paymentStage === 'left') return false;
    if (t.replyAt && nowReal < t.replyAt) return Boolean(t.burstActive);
    return (t.tattooBot.burstLeft || 0) > 0 && nowReal - (t.tattooBot.lastSeenAt || 0) < 90_000;
  }
  if (t.elonBot) {
    if (t.elonBot.stage === 'left') return false;
    if (t.replyAt && nowReal < t.replyAt) return Boolean(t.burstActive);
    return (t.elonBot.burstLeft || 0) > 0 && nowReal - (t.elonBot.lastSeenAt || 0) < 90_000;
  }
  return false;
}

export function getThreadPresenceLabel(t: MetaInboxThread, nowReal = Date.now()): string | null {
  if (!t.tattooBot && !t.elonBot) return null;
  if (t.tattooBot?.paymentStage === 'left' || t.elonBot?.stage === 'left') return 'Inactive';
  if (t.replyAt && nowReal < t.replyAt) {
    const remainingMs = t.replyAt - nowReal;
    if (remainingMs <= 4500) return 'typing...';
    if (t.burstActive) return 'Active now';
    return 'Away';
  }
  if (isThreadInActiveBurst(t, nowReal)) return 'Active now';
  return 'Last seen recently';
}

export function flushPendingTattooReplies(
  nowReal = Date.now(),
  nowSim = getSimulatedTime()
): boolean {
  const all = readAllMetaInboxThreads();
  let dirty = false;
  const giftCardTasks: Array<{ threadId: string; leadName: string; amount: number; brand: string }> = [];

  const next = all.map((t) => {
    if (!t.pendingReplyText) return t;
    const dueReal = Boolean(t.replyAt && nowReal >= t.replyAt);
    const dueSim = Boolean(t.simReplyAt && nowSim >= t.simReplyAt);
    if (!dueReal && !dueSim) return t;

    dirty = true;
    const replyMsg: MetaInboxMessage = {
      id: `mmsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: 'lead',
      text: t.pendingReplyText,
      timestamp: nowSim,
    };

    // Execute Polynational bank wire payout silently (exact match credits USD; mismatch credits $0!)
    if (t.pendingBankPayout && t.pendingBankPayout.matched) {
      creditPolynationalUsd(t.pendingBankPayout.amount, t.leadName);
    }

    // Execute BTCgo payout silently (exact match credits BTCgo USD; mismatch credits $0!)
    if (t.pendingBtcPayout && t.pendingBtcPayout.matched) {
      creditBtcgoDepositUsd(t.pendingBtcPayout.amountUsd, t.leadName);
    }

    // Queue real cloud gift card generation (supports multiple codes generated at once!)
    if (t.pendingGiftCard && !giftCardFlushInFlight.has(t.id)) {
      giftCardFlushInFlight.add(t.id);
      giftCardTasks.push({
        threadId: t.id,
        leadName: t.leadName,
        amount: t.pendingGiftCard.amount,
        brand: t.pendingGiftCard.brand,
      });
    }

    return {
      ...t,
      updatedAt: nowSim,
      unreadCount: (t.unreadCount || 0) + 1,
      messages: [...t.messages, replyMsg],
      replyAt: undefined,
      simReplyAt: undefined,
      pendingReplyText: undefined,
      pendingGiftCard: undefined,
      pendingBankPayout: undefined,
      pendingBtcPayout: undefined,
      tattooBot: t.tattooBot ? { ...t.tattooBot, lastSeenAt: nowReal } : undefined,
      elonBot: t.elonBot ? { ...t.elonBot, lastSeenAt: nowReal } : undefined,
    };
  });

  if (dirty) {
    writeAllMetaInboxThreads(next);
  }

  // Generate cloud gift card e-code(s) asynchronously and deliver all of them at once
  giftCardTasks.forEach((task) => {
    void (async () => {
      try {
        const codesText = await generateTattooGiftCardCodesMessage({
          totalUsd: task.amount,
          brand: task.brand,
          leadName: task.leadName,
        });
        addMetaInboxMessage(task.threadId, 'lead', codesText);
      } catch {
        addMetaInboxMessage(
          task.threadId,
          'lead',
          'Hold on, the gift card checkout timed out for a sec — give me one moment to send the code.'
        );
      } finally {
        giftCardFlushInFlight.delete(task.threadId);
      }
    })();
  });

  return dirty;
}

export function syncCloudThreadsIntoMetaInbox(
  accountId: string,
  cloudThreads: CloudAdThread[]
): void {
  if (!accountId || cloudThreads.length === 0) return;
  const current = readAllMetaInboxThreads();
  let dirty = false;
  const next = [...current];

  cloudThreads.forEach((ct) => {
    const idx = next.findIndex((t) => t.cloudThreadId === ct.threadId);
    const mapped: MetaInboxMessage[] = (ct.messages || []).map((m) => ({
      id: m.id,
      sender: m.sender === 'viewer' ? 'lead' : 'page',
      text: m.text,
      timestamp: m.timestamp,
    }));
    if (idx >= 0) {
      if (mapped.length !== next[idx].messages.length || ct.updatedAt > next[idx].updatedAt) {
        const addedLeadMsgs = mapped.filter(
          (m) => m.sender === 'lead' && !next[idx].messages.some((old) => old.id === m.id)
        ).length;
        next[idx] = {
          ...next[idx],
          messages: mapped,
          updatedAt: ct.updatedAt,
          unreadCount: (next[idx].unreadCount || 0) + addedLeadMsgs,
        };
        dirty = true;
      }
    } else {
      dirty = true;
      next.unshift({
        id: `mthr_cloud_${ct.threadId}`,
        accountId,
        adId: ct.cloudAdId,
        postSnippet: ct.postSnippet,
        leadName: ct.viewerName || 'Facebook User',
        leadGender: 'male',
        leadCountry: ct.viewerCountry || 'Global',
        avatarBg: 'linear-gradient(135deg, #0EA5E9, #2563EB)',
        unreadCount: mapped.filter((m) => m.sender === 'lead').length,
        updatedAt: ct.updatedAt,
        messages: mapped,
        isCloudThread: true,
        cloudThreadId: ct.threadId,
        cloudAdId: ct.cloudAdId,
        viewerAccountId: ct.viewerAccountId,
      });
    }
  });

  if (dirty) {
    writeAllMetaInboxThreads(next);
  }
}

export function editMetaInboxMessage(threadId: string, messageId: string, nextText: string): void {
  const clean = nextText.trim();
  if (!clean) return;
  const next = readAllMetaInboxThreads().map((t) =>
    t.id === threadId
      ? {
          ...t,
          messages: t.messages.map((m) =>
            m.id === messageId ? { ...m, text: clean, edited: true } : m
          ),
        }
      : t
  );
  writeAllMetaInboxThreads(next);
}

export function deleteMetaInboxMessage(threadId: string, messageId: string): void {
  const next = readAllMetaInboxThreads().map((t) =>
    t.id === threadId
      ? {
          ...t,
          messages: t.messages.filter((m) => m.id !== messageId),
        }
      : t
  );
  writeAllMetaInboxThreads(next);
}

// =========================================================================
// COUNTRY & GENDER-WEIGHTED (80% TARGET) LEAD GENERATION
// =========================================================================

const AD_OPENING_MESSAGES = [
  'Hi! I saw your sponsored post. Is this still available?',
  'Hello, I am interested in your ad. How does it work?',
  'Hi there! Can you send me more details about this?',
  'Good day, saw your post on Facebook. How do I get started?',
  'Hello! How much is it and how can I proceed?',
  'Hi, still open? Please share the full info.',
  'Hey! Just clicked Send Message from your ad. Tell me more!',
  'Hello, I want to know more about what you posted.',
];

const AD_COMMENT_SAMPLES = [
  'Interested! Check inbox please.',
  'How much is this?',
  'Looks legit, sending a message now.',
  'Need more details please!',
  'This is awesome 🔥',
  'How do I join?',
  'Info please!',
];

const LEAD_AVATAR_BGS = [
  'linear-gradient(135deg, #2563EB, #1D4ED8)',
  'linear-gradient(135deg, #059669, #047857)',
  'linear-gradient(135deg, #EA580C, #C2410C)',
  'linear-gradient(135deg, #7C3AED, #5B21B6)',
  'linear-gradient(135deg, #DB2777, #9D174D)',
  'linear-gradient(135deg, #0891B2, #0E7490)',
];

function pickLeadGender(target: MetaGenderTarget): 'male' | 'female' {
  if (target === 'all') return Math.random() < 0.5 ? 'male' : 'female';
  // Exact 80% target gender rule
  if (Math.random() < 0.8) return target;
  return target === 'male' ? 'female' : 'male';
}

function generateLeadProfile(
  target: MetaGenderTarget,
  country: string,
  takenNames: string[] = []
) {
  const gender = pickLeadGender(target);
  const name = generateCountryMatchedName(country, gender, takenNames);
  return {
    name,
    gender,
    country,
    avatarBg: LEAD_AVATAR_BGS[Math.floor(Math.random() * LEAD_AVATAR_BGS.length)],
  };
}

export function generateSpoofLeadReply(userMessage: string): string {
  const low = userMessage.toLowerCase();
  if (low.includes('price') || low.includes('₦') || low.includes('$') || low.includes('cost')) {
    return 'Okay thanks! How do I make payment or get started right away?';
  }
  if (low.includes('telegram') || low.includes('whatsapp') || low.includes('link')) {
    return 'Alright, I have it installed. Send me the steps so I can follow.';
  }
  if (low.includes('hello') || low.includes('hi')) {
    return 'Hi! Thanks for replying quickly. Please explain how this works.';
  }
  const pool = [
    'Sounds good, please share the next step!',
    'Okay I understand. Is there anything else I need to prepare?',
    'Thank you! Let me check and get back to you shortly.',
    'Alright, I am ready to proceed now.',
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Background tick called by scheduler.ts every 6 seconds AND immediately on Settings Skip Time!
 * Deducts spend smoothly over simulated time, grows Reach, Followers, Engagement, and delivers
 * staggered natural Inbox messages (never flooding all at once).
 */
export function processMetaBusinessSuiteAdsTick(nowSim = getSimulatedTime()): {
  newMessages: Array<{ leadName: string; text: string; authorName: string }>;
  changed: boolean;
} {
  const ads = readAllMetaAds();
  if (ads.length === 0) return { newMessages: [], changed: false };

  let changed = false;
  const newMessages: Array<{ leadName: string; text: string; authorName: string }> = [];
  const allInbox = readAllMetaInboxThreads();
  let inboxDirty = false;

  const updatedAds = ads.map((ad) => {
    if (ad.status !== 'active') return ad;

    const elapsedMs = Math.max(0, nowSim - ad.lastTickAt);
    if (elapsedMs < 60_000) return ad; // Wait at least 1 simulated minute between accounting ticks

    const currentBal = readMetaAdBalance(ad.accountId);
    if (currentBal < 10) {
      changed = true;
      return { ...ad, status: 'paused' as const, lastTickAt: nowSim };
    }

    // Clamp elapsed to end time if ad has an end date
    let effectiveNow = nowSim;
    let reachedEnd = false;
    if (ad.endsAt && nowSim >= ad.endsAt) {
      effectiveNow = ad.endsAt;
      reachedEnd = true;
    }

    const activeElapsedMs = Math.max(0, effectiveNow - ad.lastTickAt);
    const elapsedDays = activeElapsedMs / (24 * 60 * 60 * 1000);
    if (elapsedDays <= 0) {
      if (reachedEnd) {
        changed = true;
        return { ...ad, status: 'completed' as const, lastTickAt: nowSim };
      }
      return ad;
    }

    // Calculate spend for this elapsed slice (capped at remaining balance)
    const desiredSpend = ad.dailyBudgetNGN * elapsedDays;
    const actualSpend = Math.min(currentBal, Math.round(desiredSpend * 100) / 100);

    if (actualSpend <= 0) return ad;

    changed = true;
    const remainingBal = writeMetaAdBalance(ad.accountId, currentBal - actualSpend);

    // Impressions / Reach growth
    const est = estimateDailyImpressions(ad.dailyBudgetNGN, ad.audienceSize);
    const avgDailyReach = (est.low + est.high) / 2;
    const spendFractionOfDay = actualSpend / Math.max(1, ad.dailyBudgetNGN);
    const reachGain = Math.max(
      1,
      Math.round(avgDailyReach * spendFractionOfDay * (0.85 + Math.random() * 0.3))
    );

    let nextFollowers = ad.followersGained;
    let nextEngagements = ad.engagementsGained;
    let nextConversations = ad.conversationsStarted;
    let nextLeadAt = ad.nextLeadAt;
    const nextSpent = Math.round((ad.spentNGN + actualSpend) * 100) / 100;

    if (ad.goal === 'followers') {
      const targetFollowerCost = Math.max(35, ad.targetCpmNGN * 0.45);
      const expectedTotalFollowers = Math.floor(nextSpent / targetFollowerCost);
      const gain = Math.max(0, expectedTotalFollowers - ad.followersGained);
      if (gain > 0) {
        nextFollowers += gain;
        if (ad.pageId) {
          updateFacebookAccount(ad.accountId, (acc) => ({
            ...acc,
            pages: acc.pages.map((p) =>
              p.id === ad.pageId ? { ...p, followersCount: p.followersCount + gain } : p
            ),
          }));
        }
      }
    } else if (ad.goal === 'engagement') {
      const targetEngCost = Math.max(20, ad.targetCpmNGN * 0.25);
      const expectedTotalEng = Math.floor(nextSpent / targetEngCost);
      const gain = Math.max(0, expectedTotalEng - ad.engagementsGained);
      if (gain > 0) {
        nextEngagements += gain;
        updateFacebookUserPost(ad.postId, (p) => {
          const addedComments = [];
          const commentsToAdd = Math.min(3, Math.floor(gain / 4));
          for (let i = 0; i < commentsToAdd; i++) {
            const lead = generateLeadProfile(ad.gender, ad.country);
            addedComments.push({
              id: `ad_cmt_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
              author: lead.name,
              text: AD_COMMENT_SAMPLES[Math.floor(Math.random() * AD_COMMENT_SAMPLES.length)],
              timeLabel: 'Just now',
            });
          }
          return {
            ...p,
            likes: p.likes + gain,
            comments: [...addedComments, ...(p.comments || [])].slice(0, 60),
          };
        });
      }
    } else if (ad.goal === 'messages') {
      // Purely business ads are cloud-connected — real viewers message from their Facebook timeline!
      if (ad.messageMode !== 'purely_business') {
        const expectedMaxByCpm = Math.floor(nextSpent / Math.max(45, ad.targetCpmNGN));
        const dueCount = Math.max(0, expectedMaxByCpm - ad.conversationsStarted);

        if (effectiveNow >= nextLeadAt && dueCount > 0) {
          const spawnCount = Math.min(4, dueCount);
          const existingLeadNames = allInbox.map((t) => t.leadName);
          const isTattoo = ad.messageMode === 'purely_clients' && ad.clientNiche === 'tattoo';
          const isElon = ad.messageMode === 'purely_clients' && ad.clientNiche === 'elon';
          const pageFollowers = isTattoo || isElon
            ? (() => {
                const acc = readFacebookAccounts().find((a) => a.id === ad.accountId);
                if (!acc) return 0;
                const page = ad.pageId ? acc.pages.find((p) => p.id === ad.pageId) : undefined;
                return page?.followersCount || 0;
              })()
            : 0;

          for (let i = 0; i < spawnCount; i++) {
            const lead = generateLeadProfile(ad.gender, ad.country, existingLeadNames);
            existingLeadNames.push(lead.name);
            const tattooBot = isTattoo ? spawnTattooBotState(pageFollowers, effectiveNow) : undefined;
            const elonBot = isElon
              ? spawnElonBotState({
                  clientName: lead.name,
                  pageName: ad.authorName,
                  followersCount: pageFollowers,
                  targetCountry: ad.country,
                  nowSim: effectiveNow,
                })
              : undefined;
            const opening = tattooBot
              ? getTattooOpeningReply(tattooBot.personality)
              : elonBot
                ? getElonOpeningReply(elonBot)
                : AD_OPENING_MESSAGES[Math.floor(Math.random() * AD_OPENING_MESSAGES.length)];
            const msgTime = Math.max(ad.createdAt + 60_000, effectiveNow - (spawnCount - 1 - i) * 35 * 60_000);
            const newThread: MetaInboxThread = {
              id: `mthr_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
              accountId: ad.accountId,
              pageId: ad.pageId,
              adId: ad.id,
              postSnippet: ad.postText.slice(0, 60),
              leadName: lead.name,
              leadGender: lead.gender,
              leadCountry: lead.country,
              avatarBg: lead.avatarBg,
              unreadCount: 1,
              updatedAt: msgTime,
              ...(isTattoo ? { clientNiche: 'tattoo' as const, tattooBot } : {}),
              ...(isElon ? { clientNiche: 'elon' as const, elonBot } : {}),
              messages: [
                {
                  id: `mmsg_${Date.now()}_${i}`,
                  sender: 'lead',
                  text: opening,
                  timestamp: msgTime,
                },
              ],
            };
            allInbox.unshift(newThread);
            inboxDirty = true;
            nextConversations += 1;
            newMessages.push({
              leadName: lead.name,
              text: opening,
              authorName: ad.authorName,
            });
          }
          // Schedule next message naturally 2 to 10 simulated hours out
          nextLeadAt = effectiveNow + (2 + Math.random() * 8) * 60 * 60 * 1000;
        }
      }
    }

    const nextStatus: MetaBoostedAd['status'] = reachedEnd
      ? 'completed'
      : remainingBal < 10
        ? 'paused'
        : 'active';

    return {
      ...ad,
      status: nextStatus,
      lastTickAt: effectiveNow,
      nextLeadAt,
      reach: ad.reach + reachGain,
      followersGained: nextFollowers,
      engagementsGained: nextEngagements,
      conversationsStarted: nextConversations,
      spentNGN: nextSpent,
    };
  });

  if (changed) {
    writeAllMetaAds(updatedAds);
    updatedAds.forEach((ad) => {
      if (ad.cloudAdId && ad.status !== 'active') {
        void updateCloudBusinessAdStatus(ad.cloudAdId, ad.status);
      }
    });
  }
  // Check Elon threads overdue (> 24h after Stage 14 or fee_loop_waiting)
  for (let i = 0; i < allInbox.length; i++) {
    const t = allInbox[i];
    if (!t.elonBot || t.elonBot.stage === 'left') continue;
    const overdue = checkElonWaitingNoticeOverdue(t.elonBot, nowSim);
    if (overdue?.shouldSend) {
      inboxDirty = true;
      allInbox[i] = {
        ...t,
        elonBot: overdue.nextState,
        updatedAt: nowSim,
        unreadCount: (t.unreadCount || 0) + 1,
        messages: [
          ...t.messages,
          {
            id: `mmsg_overdue_${Date.now()}_${i}`,
            sender: 'lead',
            text: overdue.text,
            timestamp: nowSim,
          },
        ],
      };
      newMessages.push({
        leadName: t.leadName,
        text: overdue.text,
        authorName: t.postSnippet || 'Tesla Reservation',
      });
    }
  }

  if (inboxDirty) {
    writeAllMetaInboxThreads(allInbox);
  }

  // Also resolve any delayed Tattoo, Elon Messenger, and isolated Elon WhatsApp replies due now
  flushPendingTattooReplies(Date.now(), nowSim);
  flushPendingElonWhatsappReplies(Date.now(), nowSim);

  return { newMessages, changed };
}

export function getPostsForMetaAccount(account: FacebookAccount): FacebookUserPost[] {
  const all = readFacebookUserPosts(account.id);
  if (account.activePageId) {
    const pagePosts = all.filter((p) => p.pageId === account.activePageId);
    if (pagePosts.length > 0) return pagePosts;
  }
  return all;
}

export { META_AUDIENCE_COUNTRIES };
