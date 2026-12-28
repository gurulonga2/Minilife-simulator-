import { WORLD_COUNTRIES } from '../data/countries';
import { getActiveDeviceSlotKey } from './lifeProfile';
import { evaluateVpnSubscriptionStatus } from './vpnSubscription';
import { POLYNATIONAL_SWIFT_TERMINAL, creditPolynationalUsd } from './tattooClientEngine';
import { APP_ICON_PATHS, pushSystemNotification } from './notifications';

export const surveyConfig = {
  minPayout: 0.50,
  maxPayout: 3.00,
  vpnTiers: {
    off:     { maxSurveys: 2,  minPay: 0.50, maxPay: 0.80, cooldownMins: 180, screenOutRate: 0.40 },
    free:    { maxSurveys: 4,  minPay: 0.50, maxPay: 1.20, cooldownMins: 90,  screenOutRate: 0.25 },
    premium: { maxSurveys: 10, minPay: 1.00, maxPay: 3.00, cooldownMins: 45,  screenOutRate: 0.10 },
  },
  premiumRegions: ['US', 'UK', 'CA', 'AU', 'DE'] as const,
  minSecondsPerQuestion: 2,
  minCashout: 5.00,
};

export type SurveyVpnTier = 'off' | 'free' | 'premium';
export type PremiumRegionCode = (typeof surveyConfig.premiumRegions)[number];

export interface LiveVpnSnapshot {
  connected: boolean;
  tier: SurveyVpnTier;
  subTierName: string;
  regionCode: string;
  countryName: string;
  serverLabel: string;
  ip: string;
  isSupportedPremiumRegion: boolean;
  duplicateNetworkDevice: string | null;
}

export interface SurveyQuestionOption {
  id: string;
  label: string;
}

export interface SurveyQuestion {
  id: string;
  text: string;
  options: SurveyQuestionOption[];
  kind: 'qualifier' | 'normal' | 'attention' | 'age_q1' | 'age_q5';
  correctOptionId?: string;
}

export interface SurveyListing {
  id: string;
  topic: string;
  category: string;
  payout: number;
  questionCount: number;
  riskLabel: 'Low' | 'Medium' | 'High';
  screenOutRate: number;
  hasQualifiers: boolean;
  isBonusTier: boolean;
  regionCode: string;
  vpnTier: SurveyVpnTier;
  status: 'available' | 'completed' | 'screened_out' | 'rejected';
  questions: SurveyQuestion[];
}

export interface SurveyHistoryEntry {
  id: string;
  topic: string;
  payout: number;
  status: 'completed' | 'screened_out' | 'rejected' | 'withdrawal';
  reason?: string;
  regionCode: string;
  vpnTier: SurveyVpnTier;
  timestamp: number;
}

export interface DeviceSurveySession {
  deviceKey: string;
  balanceUsd: number;
  totalEarnedUsd: number;
  vpn_tier: SurveyVpnTier;
  vpn_region: string;
  survey_cooldown_at: number | null;
  regionBatches: Record<string, {
    surveys: SurveyListing[];
    generatedAt: number;
    cooldownAt: number | null;
  }>;
  history: SurveyHistoryEntry[];
  activeIpFlag: boolean;
  lastIpFlagAt: number | null;
}

interface SharedNetworkEntry {
  ip: string;
  regionCode: string;
  serverLabel: string;
  updatedAt: number;
}

const SESSION_PREFIX = 'bluesurvey_session_v1_';
const SHARED_NETWORK_KEY = 'bluesurvey_device_networks_v1';
const PENDING_PAYOUTS_KEY = 'bluesurvey_pending_withdrawals_v1';
export const BLUESURVEY_EVENT = 'bluesurvey_state_updated';

const AGE_BRACKETS: SurveyQuestionOption[] = [
  { id: '18_24', label: '18 – 24' },
  { id: '25_34', label: '25 – 34' },
  { id: '35_44', label: '35 – 44' },
  { id: '45_54', label: '45 – 54' },
  { id: '55_plus', label: '55+' },
];

const TOPIC_POOL = [
  { topic: 'Streaming & Home Entertainment Habits', category: 'Media' },
  { topic: 'Everyday Banking & Mobile Wallet Trust', category: 'Finance' },
  { topic: 'Smartphone Battery & Upgrade Priorities', category: 'Tech' },
  { topic: 'Online Grocery & Delivery Preferences', category: 'Retail' },
  { topic: 'Electric Vehicles & Commute Trends', category: 'Auto' },
  { topic: 'Remote Work Tools & Cloud Storage', category: 'Work' },
  { topic: 'Quick-Service Coffee & Beverage Choices', category: 'Food' },
  { topic: 'Travel Booking & Hotel Loyalty Apps', category: 'Travel' },
  { topic: 'Fitness Trackers & Wellness Subscriptions', category: 'Health' },
  { topic: 'Home Smart Speakers & Privacy Settings', category: 'Tech' },
  { topic: 'Fashion Resale & Sustainable Brands', category: 'Retail' },
  { topic: 'Digital Gaming & Console Subscriptions', category: 'Gaming' },
  { topic: 'Personal Insurance & Renewal Decisions', category: 'Finance' },
  { topic: 'Podcast Listening & Ad Recall Study', category: 'Media' },
];

const NORMAL_QUESTIONS: { text: string; options: string[] }[] = [
  {
    text: 'How frequently do you use this type of product or service?',
    options: ['Daily', 'A few times a week', 'Monthly', 'Rarely'],
  },
  {
    text: 'What matters most when you compare brands in this category?',
    options: ['Price & value', 'Reliability & quality', 'Speed & convenience', 'Customer reviews'],
  },
  {
    text: 'How likely are you to recommend your favorite option to a friend?',
    options: ['Very likely', 'Somewhat likely', 'Neutral', 'Unlikely'],
  },
  {
    text: 'Where do you usually hear about new launches first?',
    options: ['Social media feeds', 'Friends or family', 'Search engines', 'Video reviews'],
  },
  {
    text: 'How has your monthly spending in this area changed over the past year?',
    options: ['Increased noticeably', 'Stayed about the same', 'Decreased slightly', 'Not sure'],
  },
  {
    text: 'Which checkout or payment method do you prefer most?',
    options: ['Debit / Credit card', 'Mobile wallet', 'Bank transfer', 'Gift card balance'],
  },
  {
    text: 'Would you pay a small premium for faster support or instant delivery?',
    options: ['Yes, definitely', 'Only for big orders', 'Probably not', 'No'],
  },
  {
    text: 'Which factor would make you switch to a competing brand?',
    options: ['Lower monthly fee', 'Better mobile app', 'Rewards & cashback', 'Stronger privacy'],
  },
];

const ATTENTION_PROMPTS: { text: string; options: string[]; correctIndex: number }[] = [
  {
    text: 'Quality check: To confirm you are reading carefully, please select "Purple".',
    options: ['Blue', 'Purple', 'Green', 'Orange'],
    correctIndex: 1,
  },
  {
    text: 'Attention check: Which of these is NOT a day of the week?',
    options: ['Tuesday', 'Friday', 'September', 'Sunday'],
    correctIndex: 2,
  },
  {
    text: 'Please choose "Strongly Disagree" below to verify you are an attentive human.',
    options: ['Strongly Agree', 'Neutral', 'Somewhat Agree', 'Strongly Disagree'],
    correctIndex: 3,
  },
];

const QUALIFIER_QUESTIONS: { text: string; options: string[]; qualifyingIndices: number[] }[] = [
  {
    text: 'Qualifier: Have you purchased or used a paid subscription in this category in the last 6 months?',
    options: ['Yes, actively using', 'Yes, once or twice', 'No, not recently'],
    qualifyingIndices: [0, 1],
  },
  {
    text: 'Qualifier: Are you the primary or shared decision-maker for household purchases?',
    options: ['Primary decision-maker', 'Shared decision-maker', 'Someone else decides'],
    qualifyingIndices: [0, 1],
  },
];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function randInt(min: number, max: number): number {
  return Math.floor(randRange(min, max + 1));
}

function normalizeCountryToRegionCode(countryName: string, rawCode?: string): string {
  const c = (countryName || '').trim().toLowerCase();
  const code = (rawCode || '').trim().toUpperCase();
  if (code === 'GB' || code === 'UK' || c.includes('united kingdom') || c === 'uk') return 'UK';
  if (code === 'US' || c.includes('united states') || c === 'usa') return 'US';
  if (code === 'CA' || c.includes('canada')) return 'CA';
  if (code === 'AU' || c.includes('australia')) return 'AU';
  if (code === 'DE' || c.includes('germany')) return 'DE';
  if (code && code.length === 2) return code;
  const match = WORLD_COUNTRIES.find(
    (wc) => wc.name.toLowerCase() === c || c.includes(wc.name.toLowerCase())
  );
  if (match) {
    if (match.code.toUpperCase() === 'GB') return 'UK';
    return match.code.toUpperCase();
  }
  return 'LOCAL';
}

function readSharedNetworks(): Record<string, SharedNetworkEntry> {
  try {
    const raw = localStorage.getItem(SHARED_NETWORK_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, SharedNetworkEntry>) : {};
  } catch {
    return {};
  }
}

function writeSharedNetworkForDevice(deviceKey: string, entry: SharedNetworkEntry): string | null {
  try {
    const all = readSharedNetworks();
    const now = Date.now();
    // Prune entries older than 6 hours
    Object.keys(all).forEach((k) => {
      if (!all[k] || now - (all[k].updatedAt || 0) > 6 * 3_600_000) delete all[k];
    });
    all[deviceKey] = entry;
    localStorage.setItem(SHARED_NETWORK_KEY, JSON.stringify(all));

    // Check if any OTHER device currently shares the exact same VPN IP
    if (entry.ip && entry.ip !== 'LOCAL') {
      const dupeKey = Object.keys(all).find(
        (k) => k !== deviceKey && all[k].ip === entry.ip
      );
      if (dupeKey) return dupeKey;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function getLiveVpnSnapshot(deviceKey = getActiveDeviceSlotKey()): LiveVpnSnapshot {
  const connected = localStorage.getItem('vpn_connected') === 'true';
  if (!connected) {
    writeSharedNetworkForDevice(deviceKey, {
      ip: 'LOCAL',
      regionCode: 'LOCAL',
      serverLabel: 'Local IP (VPN Off)',
      updatedAt: Date.now(),
    });
    return {
      connected: false,
      tier: 'off',
      subTierName: 'No VPN (Local IP)',
      regionCode: 'LOCAL',
      countryName: 'Local Network',
      serverLabel: 'Local IP',
      ip: 'LOCAL',
      isSupportedPremiumRegion: false,
      duplicateNetworkDevice: null,
    };
  }

  let subTier: 'free' | 'standard' | 'pro' | 'elite' = 'free';
  try {
    subTier = evaluateVpnSubscriptionStatus().state.tier;
  } catch {
    subTier = 'free';
  }
  const surveyTier: SurveyVpnTier = subTier === 'free' ? 'free' : 'premium';
  const serverLabel = localStorage.getItem('vpn_server') || 'Switzerland (Zurich)';
  const ip = localStorage.getItem('vpn_ip') || '185.220.101.5';
  let countryName = serverLabel.split(' (')[0].trim() || serverLabel;
  let activeCode = '';
  try {
    const rawActive = localStorage.getItem('activeVPN');
    if (rawActive) {
      const parsed = JSON.parse(rawActive);
      if (parsed?.country) countryName = String(parsed.country);
      if (parsed?.code) activeCode = String(parsed.code);
    }
  } catch {
    // ignore
  }
  const regionCode = normalizeCountryToRegionCode(countryName, activeCode);
  const isSupportedPremiumRegion =
    surveyTier === 'premium' &&
    (surveyConfig.premiumRegions as readonly string[]).includes(regionCode);

  const duplicateNetworkDevice = writeSharedNetworkForDevice(deviceKey, {
    ip,
    regionCode,
    serverLabel,
    updatedAt: Date.now(),
  });

  const subTierName =
    surveyTier === 'premium'
      ? `Premium VPN (${subTier.toUpperCase()})`
      : 'Free VPN';

  return {
    connected: true,
    tier: surveyTier,
    subTierName,
    regionCode,
    countryName,
    serverLabel,
    ip,
    isSupportedPremiumRegion,
    duplicateNetworkDevice,
  };
}

function getBatchKey(vpn: LiveVpnSnapshot): string {
  return `${vpn.tier}_${vpn.regionCode}`;
}

function buildQuestionsForSurvey(payout: number, totalCount: number): SurveyQuestion[] {
  const safeCount = Math.max(3, Math.min(10, totalCount));
  const questions: SurveyQuestion[] = [];
  const hasQualifiers = payout >= 2.0;

  if (hasQualifiers) {
    const qCount = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < qCount; i++) {
      const q = QUALIFIER_QUESTIONS[i % QUALIFIER_QUESTIONS.length];
      questions.push({
        id: `qual_${i}`,
        text: q.text,
        kind: 'qualifier',
        options: q.options.map((label, idx) => ({ id: `q_${i}_${idx}`, label })),
        correctOptionId: q.qualifyingIndices.map((idx) => `q_${i}_${idx}`).join(','),
      });
    }
  }

  const remaining = Math.max(3, safeCount - questions.length);
  const shuffledNormal = [...NORMAL_QUESTIONS].sort(() => Math.random() - 0.5);
  const needsConsistencyCheck = remaining >= 5;
  const needsAttentionCheck = payout >= 1.5;

  let attentionInsertIdx = needsAttentionCheck ? randInt(1, Math.max(1, remaining - 2)) : -1;
  if (needsConsistencyCheck && attentionInsertIdx === 4) {
    attentionInsertIdx = 2;
  }

  for (let i = 0; i < remaining; i++) {
    if (needsConsistencyCheck && i === 0) {
      questions.push({
        id: `age_q1`,
        text: 'Which age bracket do you currently fall into?',
        kind: 'age_q1',
        options: AGE_BRACKETS,
      });
      continue;
    }
    if (needsConsistencyCheck && i === 4) {
      questions.push({
        id: `age_q5`,
        text: 'For verification, please re-select your age range.',
        kind: 'age_q5',
        options: AGE_BRACKETS,
      });
      continue;
    }
    if (needsAttentionCheck && i === attentionInsertIdx) {
      const att = ATTENTION_PROMPTS[randInt(0, ATTENTION_PROMPTS.length - 1)];
      questions.push({
        id: `att_${i}`,
        text: att.text,
        kind: 'attention',
        options: att.options.map((label, idx) => ({ id: `att_${i}_${idx}`, label })),
        correctOptionId: `att_${i}_${att.correctIndex}`,
      });
      continue;
    }
    const nq = shuffledNormal[i % shuffledNormal.length];
    questions.push({
      id: `norm_${i}`,
      text: nq.text,
      kind: 'normal',
      options: nq.options.map((label, idx) => ({ id: `n_${i}_${idx}`, label })),
    });
  }

  return questions;
}

export function generateSurveysForVpn(vpn: LiveVpnSnapshot): SurveyListing[] {
  const cfg = surveyConfig.vpnTiers[vpn.tier];
  let count =
    vpn.tier === 'off'
      ? randInt(1, cfg.maxSurveys)
      : vpn.tier === 'free'
        ? randInt(2, cfg.maxSurveys)
        : randInt(6, cfg.maxSurveys);

  // If duplicate network detected across devices, trim availability slightly
  if (vpn.duplicateNetworkDevice) {
    count = Math.max(1, Math.floor(count * 0.6));
  }

  const shuffledTopics = [...TOPIC_POOL].sort(() => Math.random() - 0.5);
  const listings: SurveyListing[] = [];

  for (let i = 0; i < count; i++) {
    const t = shuffledTopics[i % shuffledTopics.length];
    const isBonusTier =
      vpn.tier === 'premium' && vpn.isSupportedPremiumRegion && i < 2;
    const rawPay = isBonusTier
      ? randRange(2.0, cfg.maxPay)
      : randRange(cfg.minPay, cfg.maxPay);
    const payout = round2(
      Math.max(surveyConfig.minPayout, Math.min(surveyConfig.maxPayout, rawPay))
    );

    // Higher pay = more questions (3-10 range)
    const normalizedRatio =
      (payout - surveyConfig.minPayout) /
      Math.max(0.01, surveyConfig.maxPayout - surveyConfig.minPayout);
    const questionCount = Math.max(3, Math.min(10, Math.round(3 + normalizedRatio * 7)));

    const riskRate = Math.min(
      0.65,
      cfg.screenOutRate + (vpn.duplicateNetworkDevice ? 0.15 : 0)
    );
    const riskLabel: 'Low' | 'Medium' | 'High' =
      riskRate <= 0.15 ? 'Low' : riskRate <= 0.30 ? 'Medium' : 'High';

    listings.push({
      id: `bs_${vpn.regionCode}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
      topic: isBonusTier ? `${t.topic} (Bonus Poll)` : t.topic,
      category: t.category,
      payout,
      questionCount,
      riskLabel,
      screenOutRate: riskRate,
      hasQualifiers: payout >= 2.0,
      isBonusTier,
      regionCode: vpn.regionCode,
      vpnTier: vpn.tier,
      status: 'available',
      questions: buildQuestionsForSurvey(payout, questionCount),
    });
  }

  return listings.sort((a, b) => b.payout - a.payout);
}

export function readDeviceSurveySession(deviceKey = getActiveDeviceSlotKey()): DeviceSurveySession {
  try {
    const raw = localStorage.getItem(`${SESSION_PREFIX}${deviceKey}`);
    if (raw) {
      const parsed = JSON.parse(raw) as DeviceSurveySession;
      if (parsed && typeof parsed === 'object') {
        return {
          deviceKey,
          balanceUsd: Number(parsed.balanceUsd) || 0,
          totalEarnedUsd: Number(parsed.totalEarnedUsd) || 0,
          vpn_tier: parsed.vpn_tier || 'off',
          vpn_region: parsed.vpn_region || 'LOCAL',
          survey_cooldown_at: parsed.survey_cooldown_at || null,
          regionBatches: parsed.regionBatches || {},
          history: Array.isArray(parsed.history) ? parsed.history : [],
          activeIpFlag: Boolean(parsed.activeIpFlag),
          lastIpFlagAt: parsed.lastIpFlagAt || null,
        };
      }
    }
  } catch {
    // fall through
  }
  return {
    deviceKey,
    balanceUsd: 0,
    totalEarnedUsd: 0,
    vpn_tier: 'off',
    vpn_region: 'LOCAL',
    survey_cooldown_at: null,
    regionBatches: {},
    history: [],
    activeIpFlag: false,
    lastIpFlagAt: null,
  };
}

export function writeDeviceSurveySession(session: DeviceSurveySession): void {
  try {
    localStorage.setItem(`${SESSION_PREFIX}${session.deviceKey}`, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(BLUESURVEY_EVENT));
  }
}

export function loadOrRefreshSurveyBatch(
  vpn: LiveVpnSnapshot,
  forceRefresh = false,
  deviceKey = getActiveDeviceSlotKey()
): { session: DeviceSurveySession; surveys: SurveyListing[]; cooldownUntil: number | null; ipFlagged: boolean } {
  const session = readDeviceSurveySession(deviceKey);
  const key = getBatchKey(vpn);
  const now = Date.now();
  const cfg = surveyConfig.vpnTiers[vpn.tier];
  const existing = session.regionBatches[key];

  // Occasional free VPN IP flag (~20% on refresh)
  let ipFlagged = false;
  if (vpn.tier === 'free' && forceRefresh && Math.random() < 0.2) {
    ipFlagged = true;
    session.activeIpFlag = true;
    session.lastIpFlagAt = now;
  } else if (vpn.tier === 'premium') {
    session.activeIpFlag = false;
  }

  const cooldownExpired = !existing?.cooldownAt || now >= existing.cooldownAt;
  const allDone =
    Boolean(existing?.surveys?.length) &&
    existing!.surveys.every((s) => s.status !== 'available');

  let surveys: SurveyListing[];
  let cooldownUntil: number | null = existing?.cooldownAt || null;

  if (!existing || (!allDone && !forceRefresh) || (forceRefresh && cooldownExpired)) {
    if (!existing || cooldownExpired || forceRefresh) {
      surveys = generateSurveysForVpn(vpn);
      // Set short per-region cooldown only once a fresh batch is pulled after completing/refreshing
      cooldownUntil =
        !existing || (forceRefresh && cooldownExpired)
          ? now + cfg.cooldownMins * 60_000
          : existing?.cooldownAt || null;
      session.regionBatches[key] = {
        surveys,
        generatedAt: now,
        cooldownAt: allDone ? now + cfg.cooldownMins * 60_000 : cooldownUntil,
      };
    } else {
      surveys = existing.surveys;
    }
  } else {
    surveys = existing.surveys;
  }

  session.vpn_tier = vpn.tier;
  session.vpn_region = vpn.regionCode;
  session.survey_cooldown_at = session.regionBatches[key]?.cooldownAt || null;

  writeDeviceSurveySession(session);
  return {
    session,
    surveys,
    cooldownUntil: session.regionBatches[key]?.cooldownAt || null,
    ipFlagged,
  };
}

export function recordSurveyOutcome(params: {
  deviceKey?: string;
  vpn: LiveVpnSnapshot;
  survey: SurveyListing;
  status: 'completed' | 'screened_out' | 'rejected';
  payoutUsd: number;
  reason?: string;
}): DeviceSurveySession {
  const deviceKey = params.deviceKey || getActiveDeviceSlotKey();
  const session = readDeviceSurveySession(deviceKey);
  const key = getBatchKey(params.vpn);
  const amt = round2(Math.max(0, params.payoutUsd));

  if (session.regionBatches[key]) {
    session.regionBatches[key].surveys = session.regionBatches[key].surveys.map((s) =>
      s.id === params.survey.id ? { ...s, status: params.status } : s
    );
    const allFinished = session.regionBatches[key].surveys.every(
      (s) => s.status !== 'available'
    );
    if (allFinished) {
      const cfg = surveyConfig.vpnTiers[params.vpn.tier];
      session.regionBatches[key].cooldownAt = Date.now() + cfg.cooldownMins * 60_000;
      session.survey_cooldown_at = session.regionBatches[key].cooldownAt;
    }
  }

  if (amt > 0) {
    session.balanceUsd = round2(session.balanceUsd + amt);
    session.totalEarnedUsd = round2(session.totalEarnedUsd + amt);
  }

  session.history = [
    {
      id: `bsh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      topic: params.survey.topic,
      payout: amt,
      status: params.status,
      reason: params.reason,
      regionCode: params.vpn.regionCode,
      vpnTier: params.vpn.tier,
      timestamp: Date.now(),
    },
    ...session.history,
  ].slice(0, 60);

  writeDeviceSurveySession(session);
  return session;
}

interface PendingWithdrawal {
  id: string;
  amount: number;
  swift: string;
  dueAt: number;
}

function readPendingWithdrawals(): PendingWithdrawal[] {
  try {
    const raw = localStorage.getItem(PENDING_PAYOUTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingWithdrawals(items: PendingWithdrawal[]): void {
  try {
    localStorage.setItem(PENDING_PAYOUTS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function flushPendingBluesurveyWithdrawals(): void {
  const pending = readPendingWithdrawals();
  if (pending.length === 0) return;
  const now = Date.now();
  const remaining: PendingWithdrawal[] = [];
  pending.forEach((p) => {
    if (now >= p.dueAt) {
      creditPolynationalUsd(p.amount, 'Bluesurvey');
      try {
        const ts = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        pushSystemNotification({
          appName: 'Polynational',
          iconPath: APP_ICON_PATHS.polynational,
          title: 'Polynational',
          messagePreview: `Received $${p.amount.toFixed(2)} USD wire from Bluesurvey.`,
          timestamp: ts,
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('app_trigger_custom_notification', {
              detail: {
                title: 'Polynational',
                body: `Received $${p.amount.toFixed(2)} USD wire from Bluesurvey.`,
                alreadyPersisted: true,
              },
            })
          );
        }
      } catch {
        // ignore notification errors
      }
    } else {
      remaining.push(p);
    }
  });
  writePendingWithdrawals(remaining);
}

export function requestBluesurveyWithdrawal(params: {
  swiftTerminal: string;
  amount: number;
  deviceKey?: string;
}): { ok: boolean; error?: string; session?: DeviceSurveySession } {
  const deviceKey = params.deviceKey || getActiveDeviceSlotKey();
  const swift = (params.swiftTerminal || '').trim().toUpperCase();
  const amount = round2(Number(params.amount));

  if (!swift || swift !== POLYNATIONAL_SWIFT_TERMINAL) {
    return {
      ok: false,
      error: `Invalid Polynational SWIFT routing terminal. Enter your exact terminal from Polynational.`,
    };
  }
  if (!Number.isFinite(amount) || amount < surveyConfig.minCashout) {
    return {
      ok: false,
      error: `Minimum withdrawal is $${surveyConfig.minCashout.toFixed(2)}.`,
    };
  }

  const session = readDeviceSurveySession(deviceKey);
  if (amount > session.balanceUsd) {
    return {
      ok: false,
      error: `Insufficient Bluesurvey balance ($${session.balanceUsd.toFixed(2)} available).`,
    };
  }

  session.balanceUsd = round2(session.balanceUsd - amount);
  session.history = [
    {
      id: `bsw_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      topic: `Withdraw to Polynational (${swift})`,
      payout: -amount,
      status: 'withdrawal' as const,
      reason: 'Processed via SWIFT routing',
      regionCode: session.vpn_region,
      vpnTier: session.vpn_tier,
      timestamp: Date.now(),
    },
    ...session.history,
  ].slice(0, 60);

  writeDeviceSurveySession(session);

  // Invisible 5-second delay before crediting Polynational USD with receipt from Bluesurvey
  const pending: PendingWithdrawal = {
    id: `bs_pay_${Date.now()}`,
    amount,
    swift,
    dueAt: Date.now() + 5000,
  };
  writePendingWithdrawals([...readPendingWithdrawals(), pending]);
  if (typeof window !== 'undefined') {
    window.setTimeout(() => {
      flushPendingBluesurveyWithdrawals();
    }, 5000);
  }

  return { ok: true, session };
}

export function formatCooldownRemaining(cooldownUntil: number | null): string | null {
  if (!cooldownUntil) return null;
  const diff = cooldownUntil - Date.now();
  if (diff <= 0) return null;
  const mins = Math.ceil(diff / 60_000);
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  }
  return `${mins}m`;
}

if (typeof window !== 'undefined') {
  window.setTimeout(() => flushPendingBluesurveyWithdrawals(), 1500);
  window.setInterval(() => flushPendingBluesurveyWithdrawals(), 5000);
}
