import { getSimulatedTime } from './time';

export const VPN_SUBSCRIPTION_KEY = 'vpn_subscription';
export const VPN_SUBSCRIPTION_EVENT = 'vpn_subscription_changed';

export type VpnTierId = 'free' | 'standard' | 'pro' | 'elite';

export interface VpnTierSpec {
  id: VpnTierId;
  name: string;
  planLabel: string;
  priceNGN: number;
  stabilityLabel: string;
  minStabilityHours: number;
  typicalStabilityHours: number;
  maxStabilityHours: number;
  encryptionBadge: string;
  tagline: string;
  perks: string[];
}

export const VPN_TIERS: Record<VpnTierId, VpnTierSpec> = {
  free: {
    id: 'free',
    name: 'Free VPN',
    planLabel: 'Free',
    priceNGN: 0,
    stabilityLabel: 'Few hours – Max 1 day',
    minStabilityHours: 3,
    typicalStabilityHours: 10,
    maxStabilityHours: 24,
    encryptionBadge: 'SHARED IP',
    tagline: 'Basic shared proxy tunnel',
    perks: [
      'Shared public datacenter IPs',
      'Basic AES-256 encryption',
      'Facebook stability: few hours to max 1 day',
    ],
  },
  standard: {
    id: 'standard',
    name: 'Standard VPN',
    planLabel: 'Standard',
    priceNGN: 8000,
    stabilityLabel: '<24 hours – 2 days (Max 5 days)',
    minStabilityHours: 16,
    typicalStabilityHours: 48,
    maxStabilityHours: 120,
    encryptionBadge: 'ROTATING RESIDENTIAL',
    tagline: 'Cleaner residential routing for daily browsing',
    perks: [
      'Lower-noise residential IP rotation',
      'Priority global server nodes',
      'Facebook stability: <24h to 2 days (max 5 days)',
    ],
  },
  pro: {
    id: 'pro',
    name: 'Pro VPN',
    planLabel: 'Pro',
    priceNGN: 30000,
    stabilityLabel: '4 days – Max 1 week',
    minStabilityHours: 96,
    typicalStabilityHours: 132,
    maxStabilityHours: 168,
    encryptionBadge: 'DEDICATED ISP',
    tagline: 'High-trust dedicated ISP tunnels',
    perks: [
      'Dedicated ISP-grade IP pool',
      'DNS & WebRTC leak shield',
      'Facebook stability: 4 days to max 1 week',
    ],
  },
  elite: {
    id: 'elite',
    name: 'Elite VPN',
    planLabel: 'Elite',
    priceNGN: 200000,
    stabilityLabel: '15 days – Max 2 months',
    minStabilityHours: 360,
    typicalStabilityHours: 960,
    maxStabilityHours: 1440,
    encryptionBadge: 'PRIVATE STATIC 5G',
    tagline: 'Ultra-clean private residential/5G static IP',
    perks: [
      'Exclusive private static residential 5G IP',
      'Zero blacklist footprint & stealth obfuscation',
      'Facebook stability: 15 days to max 2 months',
    ],
  },
};

export const VPN_TIER_ORDER: VpnTierId[] = ['free', 'standard', 'pro', 'elite'];

export interface VpnSubscriptionState {
  tier: VpnTierId;
  planName: string;
  priceNGN: number;
  status: 'active' | 'expired';
  activatedAt: number;
  expiresAt: number | null; // null for free
  lastPaidTier?: VpnTierId;
  expiredEmailSent?: boolean;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function getUserMailAddress(): string {
  try {
    const saved = localStorage.getItem('mail_user_email');
    if (saved && saved.includes('@')) return saved.trim();
  } catch {
    // ignore
  }
  return 'princeetim37@gmail.com';
}

function getUserDisplayName(): string {
  try {
    const fbRaw = localStorage.getItem('fbAccounts');
    const fbActiveId = localStorage.getItem('fbActiveAccountId');
    if (fbRaw) {
      const parsed = JSON.parse(fbRaw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const active = parsed.find((a) => a && a.id === fbActiveId) || parsed[0];
        if (active?.fullName) return String(active.fullName);
      }
    }
    const mailName = localStorage.getItem('mail_user_name');
    if (mailName && mailName.trim()) return mailName.trim();
  } catch {
    // ignore
  }
  return 'Valued Member';
}

function formatReadableDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function dispatchVpnGmail(params: {
  subject: string;
  preview: string;
  body: string;
}): void {
  const toEmail = getUserMailAddress();
  const toName = getUserDisplayName();
  const sender = 'Secure Tunnel VPN';
  const senderEmail = 'notifications@securetunnelvpn.com';

  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender,
        senderEmail,
        toName,
        toEmail,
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
      id: `vpn_mail_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      from: `${sender} <${senderEmail}>`,
      sender,
      senderEmail,
      to: toEmail,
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

export function sendVpnActivatedGmail(tier: VpnTierSpec, expiresAt: number): void {
  const userName = getUserDisplayName();
  const renewalDate = formatReadableDate(expiresAt);
  const subject = `Your ${tier.name} is now active`;
  const body = [
    `Hi ${userName},`,
    ``,
    `Your Secure Tunnel VPN subscription is now active!`,
    ``,
    `Status: Active`,
    `Plan: ${tier.name} (₦${tier.priceNGN.toLocaleString()}/month)`,
    `Estimated Profile Stability: ${tier.stabilityLabel}`,
    `Next Renewal Date: ${renewalDate}`,
    ``,
    `Your encrypted connection is ready across all global server locations.`,
    ``,
    `Thanks,`,
    `The Secure Tunnel VPN Team`,
  ].join('\n');

  dispatchVpnGmail({
    subject,
    preview: `Status: Active • Plan: ${tier.name} • Stability: ${tier.stabilityLabel}`,
    body,
  });
}

export function sendVpnExpiredGmail(): void {
  const userName = getUserDisplayName();
  const subject = `Action Required: Your VPN subscription has expired`;
  const body = [
    `Hi ${userName},`,
    ``,
    `Your Secure Tunnel VPN subscription has expired and your connection has reverted to the Free VPN tier.`,
    ``,
    `To keep strong encryption and longer account stability, renew your plan anytime from the VPN app:`,
    `• Standard VPN: ₦8,000 / month (<24 hours – 2 days, max 5 days)`,
    `• Pro VPN: ₦30,000 / month (4 days – max 1 week)`,
    `• Elite VPN: ₦200,000 / month (15 days – max 2 months)`,
    ``,
    `[Renew VPN Now]`,
    ``,
    `Thanks,`,
    `The Secure Tunnel VPN Team`,
  ].join('\n');

  dispatchVpnGmail({
    subject,
    preview: `Your VPN subscription has expired. Renew Standard, Pro, or Elite VPN.`,
    body,
  });
}

export function readVpnSubscription(): VpnSubscriptionState {
  try {
    const raw = localStorage.getItem(VPN_SUBSCRIPTION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VpnSubscriptionState>;
      const tier: VpnTierId =
        parsed.tier && parsed.tier in VPN_TIERS ? parsed.tier : 'free';
      const spec = VPN_TIERS[tier];
      return {
        tier,
        planName: parsed.planName || spec.name,
        priceNGN: typeof parsed.priceNGN === 'number' ? parsed.priceNGN : spec.priceNGN,
        status: parsed.status === 'expired' ? 'expired' : 'active',
        activatedAt: typeof parsed.activatedAt === 'number' ? parsed.activatedAt : getSimulatedTime(),
        expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : null,
        lastPaidTier: parsed.lastPaidTier,
        expiredEmailSent: Boolean(parsed.expiredEmailSent),
      };
    }
  } catch {
    // fallback to free
  }

  return {
    tier: 'free',
    planName: VPN_TIERS.free.name,
    priceNGN: 0,
    status: 'active',
    activatedAt: getSimulatedTime(),
    expiresAt: null,
    expiredEmailSent: false,
  };
}

export function writeVpnSubscription(state: VpnSubscriptionState): void {
  try {
    localStorage.setItem(VPN_SUBSCRIPTION_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(VPN_SUBSCRIPTION_EVENT, { detail: state }));
}

/**
 * Evaluates whether a paid VPN subscription has expired against simulated OS time.
 * Safe to invoke from the global OS scheduler, VPNApp, and FacebookApp.
 */
export function evaluateVpnSubscriptionStatus(nowSim = getSimulatedTime()): {
  state: VpnSubscriptionState;
  justExpired: boolean;
} {
  const current = readVpnSubscription();
  if (
    current.tier !== 'free' &&
    current.status === 'active' &&
    current.expiresAt !== null &&
    nowSim >= current.expiresAt
  ) {
    const downgraded: VpnSubscriptionState = {
      tier: 'free',
      planName: VPN_TIERS.free.name,
      priceNGN: 0,
      status: 'expired',
      activatedAt: nowSim,
      expiresAt: null,
      lastPaidTier: current.tier,
      expiredEmailSent: true,
    };
    writeVpnSubscription(downgraded);
    if (!current.expiredEmailSent) {
      sendVpnExpiredGmail();
    }
    return { state: downgraded, justExpired: true };
  }
  return { state: current, justExpired: false };
}

export function getActiveVpnTierSpec(nowSim = getSimulatedTime()): VpnTierSpec {
  const { state } = evaluateVpnSubscriptionStatus(nowSim);
  return VPN_TIERS[state.tier] || VPN_TIERS.free;
}

export function readMoniPayBalanceNGN(): number {
  const raw = localStorage.getItem('monipay_balance');
  const parsed = parseFloat(raw ?? '148500');
  return Number.isFinite(parsed) ? parsed : 148500;
}

export const VPN_CHECKOUT_KEY = 'vpn_pending_checkout_v1';
export const VPN_CONSUMED_TX_KEY = 'vpn_consumed_monipay_txs_v1';

export interface VpnCheckoutSession {
  sessionId: string;
  tierId: VpnTierId;
  planName: string;
  priceNGN: number;
  stabilityLabel: string;
  bankName: string;
  beneficiaryName: string;
  accountNumber: string;
  createdAt: number;
}

function generateVpnTenDigitAccount(): string {
  const prefixes = ['80', '81', '90', '91', '70', '30', '41'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  let rest = '';
  for (let i = 0; i < 8; i++) {
    rest += String(Math.floor(Math.random() * 10));
  }
  return `${prefix}${rest}`;
}

function readConsumedVpnTxIds(): string[] {
  try {
    const raw = localStorage.getItem(VPN_CONSUMED_TX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function markVpnTxConsumed(txId: string): void {
  try {
    const next = Array.from(new Set([...readConsumedVpnTxIds(), txId])).slice(-100);
    localStorage.setItem(VPN_CONSUMED_TX_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function readVpnCheckoutSession(): VpnCheckoutSession | null {
  try {
    const raw = localStorage.getItem(VPN_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<VpnCheckoutSession>;
    if (
      parsed &&
      parsed.tierId &&
      parsed.tierId in VPN_TIERS &&
      typeof parsed.accountNumber === 'string' &&
      typeof parsed.priceNGN === 'number'
    ) {
      return parsed as VpnCheckoutSession;
    }
  } catch {
    // ignore
  }
  return null;
}

export function createVpnCheckoutSession(tierId: VpnTierId): VpnCheckoutSession {
  const spec = VPN_TIERS[tierId];
  const session: VpnCheckoutSession = {
    sessionId: `vpn_ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    tierId,
    planName: spec.name,
    priceNGN: spec.priceNGN,
    stabilityLabel: spec.stabilityLabel,
    bankName: 'MoniPay Business Bank',
    beneficiaryName: 'Secure Tunnel VPN Ltd',
    accountNumber: generateVpnTenDigitAccount(),
    createdAt: getSimulatedTime(),
  };
  try {
    localStorage.setItem(VPN_CHECKOUT_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(VPN_SUBSCRIPTION_EVENT));
  return session;
}

export function clearVpnCheckoutSession(): void {
  try {
    localStorage.removeItem(VPN_CHECKOUT_KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(VPN_SUBSCRIPTION_EVENT));
}

export function findMatchingVpnMoniPayTransfer(session: VpnCheckoutSession): string | null {
  const targetAcct = String(session.accountNumber).trim();
  const targetAmount = Number(session.priceNGN);
  const consumed = new Set(readConsumedVpnTxIds());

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

export function activateVpnFromVerifiedTransfer(
  session: VpnCheckoutSession,
  matchedTxId: string
): VpnSubscriptionState {
  markVpnTxConsumed(matchedTxId);
  clearVpnCheckoutSession();

  const spec = VPN_TIERS[session.tierId];
  const nowSim = getSimulatedTime();
  const expiresAt = nowSim + THIRTY_DAYS_MS;

  const nextState: VpnSubscriptionState = {
    tier: session.tierId,
    planName: spec.name,
    priceNGN: spec.priceNGN,
    status: 'active',
    activatedAt: nowSim,
    expiresAt,
    lastPaidTier: session.tierId,
    expiredEmailSent: false,
  };
  writeVpnSubscription(nextState);
  sendVpnActivatedGmail(spec, expiresAt);
  return nextState;
}

export function checkAndCompletePendingVpnCheckout(): VpnSubscriptionState | null {
  const session = readVpnCheckoutSession();
  if (!session) return null;
  const matchedTxId = findMatchingVpnMoniPayTransfer(session);
  if (!matchedTxId) return null;
  return activateVpnFromVerifiedTransfer(session, matchedTxId);
}

/**
 * Switches directly to Free tier (no payment needed) or verifies an existing transfer.
 * Paid tiers use createVpnCheckoutSession + MoniPay bank transfer verification.
 */
export function subscribeToVpnTier(tierId: VpnTierId):
  | { ok: true; state: VpnSubscriptionState; newMoniPayBalance: number }
  | { ok: false; error: string } {
  const spec = VPN_TIERS[tierId];
  const nowSim = getSimulatedTime();

  if (tierId === 'free') {
    const nextState: VpnSubscriptionState = {
      tier: 'free',
      planName: spec.name,
      priceNGN: 0,
      status: 'active',
      activatedAt: nowSim,
      expiresAt: null,
      expiredEmailSent: false,
    };
    writeVpnSubscription(nextState);
    return { ok: true, state: nextState, newMoniPayBalance: readMoniPayBalanceNGN() };
  }

  return {
    ok: false,
    error: 'Complete the MoniPay bank transfer using the payment modal to activate this VPN tier.',
  };
}

export function getDaysRemainingLabel(expiresAt: number | null, nowSim = getSimulatedTime()): string {
  if (!expiresAt) return 'No expiry';
  const diffMs = expiresAt - nowSim;
  if (diffMs <= 0) return 'Expired';
  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  if (days <= 1) {
    const hrs = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
    return `${hrs}h left`;
  }
  return `${days}d left`;
}
