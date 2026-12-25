import { getSimulatedTime } from './time';

export const GOBET_BALANCE_KEY = 'gobet_balance_v1';
export const GOBET_HISTORY_KEY = 'gobet_history_v1';
export const GOBET_PROFILE_KEY = 'gobet_profile_v1';
export const GOBET_BETS_KEY = 'gobet_bets_v1';
export const GOBET_PENDING_PAYMENT_KEY = 'gobet_pending_payment_v1';
export const GOBET_USED_REFS_KEY = 'gobet_used_tx_refs_v1';
export const GOBET_GENERATED_ACCOUNTS_KEY = 'gobet_generated_accounts_v1';
export const GOBET_EXTERNAL_UPDATE_EVENT = 'gobet_external_update';

export const GOBET_MIN_BET = 30;
export const GOBET_MAX_BET = 30000;
export const GOBET_BANK_NAME = 'MoniPay Merchant Bank';
export const GOBET_ACCOUNT_NAME = 'Gobet Aviator';

export interface GobetProfile {
  displayName: string;
  username: string;
  payoutAccount: string;
  soundEnabled: boolean;
  totalBets: number;
  totalWon: number;
  biggestMultiplier: number;
}

export interface GobetBetRecord {
  id: string;
  roundId: number;
  player: string;
  bet: number;
  cashoutMultiplier: number | null;
  win: number;
  crashPoint: number;
  createdAtMs: number;
  isUser?: boolean;
}

export interface GobetPendingPayment {
  id: string;
  amount: number;
  bankName: string;
  accountName: string;
  accountNumber: string;
  reference: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface GobetSimulatedBetRow {
  id: string;
  name: string;
  color: string;
  bet: number;
  targetMultiplier: number;
  cashedOut: boolean;
  cashoutAt: number | null;
  win: number;
}

const DEFAULT_HISTORY = [2.96, 1.1, 2.14, 62.65, 2.33, 2.37, 1.15, 11.42, 1.54, 4.88, 1.0, 15.2, 3.41, 1.82];

const SIM_PLAYER_NAMES = [
  't***4', 'd***9', 'k***2', 'm***7', 'a***1', 's***8', 'c***5', 'o***3',
  'e***6', 'p***0', 'j***2', 'r***4', 'b***9', 'f***3', 'n***7', 'l***8',
  'w***5', 'v***1', 'z***6', 'g***4', 'h***2', 'u***0', 'y***9', 'i***3',
];

const AVATAR_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4',
  '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#84cc16',
];

export function formatGobetAmount(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function getMultiplierPillClass(mult: number): string {
  if (mult >= 10) return 'bg-[#36133a] text-[#e040fb] border-[#e040fb]/35';
  if (mult >= 2) return 'bg-[#21153b] text-[#a78bfa] border-[#913ef8]/35';
  return 'bg-[#10253a] text-[#34b4ff] border-[#34b4ff]/35';
}

export function getMultiplierTextColor(mult: number): string {
  if (mult >= 10) return 'text-[#e040fb]';
  if (mult >= 2) return 'text-[#a78bfa]';
  return 'text-[#34b4ff]';
}

/**
 * 100% random crash multiplier generator:
 * - ~7% instant crash at 1.00x (before starting)
 * - ~61% below 10x (1.01x – 9.99x)
 * - ~32% above 10x (10.00x – 123.00x)
 */
export function rollGobetCrashPoint(): number {
  const r = Math.random();
  if (r < 0.07) {
    return 1.0;
  }
  if (r < 0.68) {
    const u = Math.random();
    const skewed = 1.01 + Math.pow(u, 1.55) * 8.97;
    return Math.min(9.99, Math.max(1.01, Number(skewed.toFixed(2))));
  }
  const u = Math.random();
  const high = 10.0 + Math.pow(u, 2.2) * 113.0;
  return Math.min(123.0, Math.max(10.0, Number(high.toFixed(2))));
}

export function readGobetBalance(): number {
  try {
    const raw = localStorage.getItem(GOBET_BALANCE_KEY);
    if (raw === null) return 0;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function writeGobetBalance(balance: number): void {
  const safe = Math.max(0, Number((Number.isFinite(balance) ? balance : 0).toFixed(2)));
  try {
    localStorage.setItem(GOBET_BALANCE_KEY, String(safe));
    window.dispatchEvent(new Event(GOBET_EXTERNAL_UPDATE_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function readGobetHistory(): number[] {
  try {
    const raw = localStorage.getItem(GOBET_HISTORY_KEY);
    if (!raw) return [...DEFAULT_HISTORY];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((n) => typeof n === 'number' && Number.isFinite(n) && n >= 1).slice(0, 32);
    }
  } catch {
    // fallback
  }
  return [...DEFAULT_HISTORY];
}

export function pushGobetHistory(mult: number): number[] {
  const clean = Number(Math.max(1.0, mult).toFixed(2));
  const next = [clean, ...readGobetHistory()].slice(0, 32);
  try {
    localStorage.setItem(GOBET_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function readGobetProfile(): GobetProfile {
  const moniAcct = (() => {
    try {
      return localStorage.getItem('monipay_account_number') || '2049583192';
    } catch {
      return '2049583192';
    }
  })();
  const defaultName = (() => {
    try {
      const fn = localStorage.getItem('ios_first_name') || '';
      const ln = localStorage.getItem('ios_last_name') || '';
      return `${fn} ${ln}`.trim() || 'Player';
    } catch {
      return 'Player';
    }
  })();
  try {
    const raw = localStorage.getItem(GOBET_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GobetProfile>;
      return {
        displayName: parsed.displayName?.trim() || defaultName,
        username: parsed.username?.trim() || `g***${moniAcct.slice(-1) || '7'}`,
        payoutAccount: parsed.payoutAccount?.trim() || moniAcct,
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
        totalBets: Number.isFinite(parsed.totalBets) ? Number(parsed.totalBets) : 0,
        totalWon: Number.isFinite(parsed.totalWon) ? Number(parsed.totalWon) : 0,
        biggestMultiplier: Number.isFinite(parsed.biggestMultiplier) ? Number(parsed.biggestMultiplier) : 0,
      };
    }
  } catch {
    // fallback
  }
  return {
    displayName: defaultName,
    username: `g***${moniAcct.slice(-1) || '7'}`,
    payoutAccount: moniAcct,
    soundEnabled: true,
    totalBets: 0,
    totalWon: 0,
    biggestMultiplier: 0,
  };
}

export function writeGobetProfile(profile: GobetProfile): void {
  try {
    localStorage.setItem(GOBET_PROFILE_KEY, JSON.stringify(profile));
    window.dispatchEvent(new Event(GOBET_EXTERNAL_UPDATE_EVENT));
  } catch {
    // ignore
  }
}

export function readGobetBetHistory(): GobetBetRecord[] {
  try {
    const raw = localStorage.getItem(GOBET_BETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 60) : [];
  } catch {
    return [];
  }
}

export function appendGobetBetRecord(record: GobetBetRecord): GobetBetRecord[] {
  const next = [record, ...readGobetBetHistory()].slice(0, 60);
  try {
    localStorage.setItem(GOBET_BETS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function readGobetPendingPayment(): GobetPendingPayment | null {
  try {
    const raw = localStorage.getItem(GOBET_PENDING_PAYMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GobetPendingPayment;
    if (!parsed || !parsed.accountNumber || !Number.isFinite(parsed.amount)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearGobetPendingPayment(): void {
  try {
    localStorage.removeItem(GOBET_PENDING_PAYMENT_KEY);
    window.dispatchEvent(new Event(GOBET_EXTERNAL_UPDATE_EVENT));
  } catch {
    // ignore
  }
}

export function createGobetPendingDeposit(amount: number, nowMs = getSimulatedTime()): GobetPendingPayment {
  const prefix = ['7', '8', '9'][Math.floor(Math.random() * 3)];
  let rest = '';
  for (let i = 0; i < 9; i++) {
    rest += String(Math.floor(Math.random() * 10));
  }
  const payment: GobetPendingPayment = {
    id: `gb_pay_${nowMs}_${Math.floor(Math.random() * 9999)}`,
    amount: Number(Math.max(100, amount).toFixed(2)),
    bankName: GOBET_BANK_NAME,
    accountName: GOBET_ACCOUNT_NAME,
    accountNumber: `${prefix}${rest}`,
    reference: `GB-${Math.floor(100000 + Math.random() * 900000)}`,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + 30 * 60 * 1000,
  };
  try {
    localStorage.setItem(GOBET_PENDING_PAYMENT_KEY, JSON.stringify(payment));
    const rawList = localStorage.getItem(GOBET_GENERATED_ACCOUNTS_KEY);
    const prevList = rawList ? (JSON.parse(rawList) as string[]) : [];
    const nextList = Array.isArray(prevList)
      ? [payment.accountNumber, ...prevList.filter((a) => a !== payment.accountNumber)].slice(0, 40)
      : [payment.accountNumber];
    localStorage.setItem(GOBET_GENERATED_ACCOUNTS_KEY, JSON.stringify(nextList));
    window.dispatchEvent(new Event(GOBET_EXTERNAL_UPDATE_EVENT));
  } catch {
    // ignore
  }
  return payment;
}

export function isGobetDepositAccountNumber(accountNumber: string): boolean {
  const cleaned = accountNumber.trim().replace(/\D/g, '');
  if (!cleaned) return false;
  const pending = readGobetPendingPayment();
  if (pending && pending.accountNumber === cleaned) return true;
  try {
    const rawList = localStorage.getItem(GOBET_GENERATED_ACCOUNTS_KEY);
    if (!rawList) return false;
    const parsed = JSON.parse(rawList);
    return Array.isArray(parsed) && parsed.some((a) => String(a).trim() === cleaned);
  } catch {
    return false;
  }
}

function readUsedTxRefs(): string[] {
  try {
    const raw = localStorage.getItem(GOBET_USED_REFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markTxRefUsed(ref: string): void {
  try {
    const prev = readUsedTxRefs();
    if (prev.includes(ref)) return;
    localStorage.setItem(GOBET_USED_REFS_KEY, JSON.stringify([ref, ...prev].slice(0, 120)));
  } catch {
    // ignore
  }
}

export function verifyGobetDepositInMoniPay(pending: GobetPendingPayment): {
  ok: boolean;
  message: string;
  newBalance?: number;
  txRef?: string;
} {
  try {
    const raw = localStorage.getItem('monipay_transactions');
    const txs = raw ? (JSON.parse(raw) as any[]) : [];
    if (!Array.isArray(txs) || txs.length === 0) {
      return {
        ok: false,
        message: 'No matching transfer found yet. Send the exact amount from MoniPay to Gobet Aviator first.',
      };
    }
    const usedRefs = new Set(readUsedTxRefs());
    const match = txs.find((tx) => {
      if (!tx || typeof tx !== 'object') return false;
      const isOutbound = tx.type === 'outbound' || tx.txType === 'Send';
      if (!isOutbound) return false;
      const refKey = String(tx.refId || tx.id || '');
      if (!refKey || usedRefs.has(refKey)) return false;
      const amtDiff = Math.abs(Number(tx.amount) - Number(pending.amount));
      if (!Number.isFinite(amtDiff) || amtDiff > 0.01) return false;
      const acctMatch =
        String(tx.accountNo || '') === pending.accountNumber ||
        String(tx.subtitle || '').includes(pending.accountNumber);
      const nameMatch =
        String(tx.receiverName || '').toLowerCase().includes('gobet') ||
        String(tx.title || '').toLowerCase().includes('gobet');
      const timeOk =
        typeof tx.timestampMs !== 'number' || tx.timestampMs >= pending.createdAtMs - 120000;
      return timeOk && (acctMatch || nameMatch);
    });

    if (!match) {
      return {
        ok: false,
        message: `Payment of ₦${formatGobetAmount(pending.amount)} to ${pending.accountNumber} (${GOBET_ACCOUNT_NAME}) not detected yet.`,
      };
    }

    const txRef = String(match.refId || match.id);
    markTxRefUsed(txRef);
    const nextBalance = Number((readGobetBalance() + pending.amount).toFixed(2));
    writeGobetBalance(nextBalance);
    clearGobetPendingPayment();
    return {
      ok: true,
      message: `Deposit confirmed! ₦${formatGobetAmount(pending.amount)} credited to your Gobet wallet.`,
      newBalance: nextBalance,
      txRef,
    };
  } catch {
    return {
      ok: false,
      message: 'Unable to verify transfer right now. Please try again.',
    };
  }
}

function formatShortTxDate(ms: number): string {
  const d = new Date(ms);
  const mon = d.toLocaleString('en-US', { month: 'short' });
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${mon} ${day}, ${hh}:${mm}:${ss}`;
}

export function withdrawGobetToMoniPay(
  amount: number,
  accountNumber: string,
  recipientName: string,
  nowMs = getSimulatedTime()
): { ok: boolean; message: string; newBalance?: number } {
  const cleanAmt = Number(amount.toFixed(2));
  if (!Number.isFinite(cleanAmt) || cleanAmt < 100) {
    return { ok: false, message: 'Minimum withdrawal is ₦100.00.' };
  }
  const current = readGobetBalance();
  if (cleanAmt > current) {
    return { ok: false, message: 'Insufficient Gobet wallet balance.' };
  }
  const acct = accountNumber.trim() || '2049583192';
  const cleanAcct = acct.replace(/\D/g, '');
  if (cleanAcct.length < 10) {
    return { ok: false, message: 'Enter a valid 10-digit MoniPay account number.' };
  }

  const nextGobetBal = Number((current - cleanAmt).toFixed(2));
  writeGobetBalance(nextGobetBal);

  try {
    const rawMoniBal = localStorage.getItem('monipay_balance');
    const currentMoniBal =
      rawMoniBal !== null && Number.isFinite(parseFloat(rawMoniBal)) ? parseFloat(rawMoniBal) : 0;
    const nextMoniBal = Number((currentMoniBal + cleanAmt).toFixed(2));
    localStorage.setItem('monipay_balance', String(nextMoniBal));

    const rawTxs = localStorage.getItem('monipay_transactions');
    const existingTxs = rawTxs ? (JSON.parse(rawTxs) as any[]) : [];
    const timeStr = formatShortTxDate(nowMs);
    const refId = `GB-WD-${Math.floor(100000 + Math.random() * 900000)}`;
    const newTx = {
      id: `tx_gb_wd_${nowMs}_${Math.floor(Math.random() * 999)}`,
      type: 'inbound',
      title: `Transfer from ${GOBET_ACCOUNT_NAME}`,
      subtitle: `${GOBET_BANK_NAME} • ${cleanAcct}`,
      amount: cleanAmt,
      timestampMs: nowMs,
      timeStr,
      timestampStr: timeStr,
      category: 'Deposits',
      txType: 'Receive',
      refId,
      fee: 0,
      senderName: GOBET_ACCOUNT_NAME,
      receiverName: recipientName.trim() || 'Player',
      bankName: GOBET_BANK_NAME,
      accountNo: cleanAcct,
      processingStatus: 'Successful',
    };
    const nextLedger = Array.isArray(existingTxs) ? [newTx, ...existingTxs] : [newTx];
    localStorage.setItem('monipay_transactions', JSON.stringify(nextLedger));
    window.dispatchEvent(new Event('monipay_external_update'));

    const tsEmail = new Date(nowMs).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const recipLabel = recipientName.trim() || 'Player';
    window.dispatchEvent(
      new CustomEvent('send_virtual_mail', {
        detail: {
          sender: 'Gobet Payouts',
          senderEmail: 'payouts@gobet.ng',
          subject: `Withdrawal Credited: ₦${formatGobetAmount(cleanAmt)} Sent to MoniPay`,
          preview: `Your Gobet withdrawal of ₦${formatGobetAmount(cleanAmt)} has been credited to account ${cleanAcct}.`,
          time: tsEmail,
          body: [
            `Hi ${recipLabel},`,
            ``,
            `Good news! Your Gobet withdrawal has been processed and credited to your MoniPay wallet.`,
            ``,
            `• Amount Credited: ₦${formatGobetAmount(cleanAmt)}`,
            `• Destination Account: ${cleanAcct} (MoniPay)`,
            `• Reference ID: ${refId}`,
            `• Remaining Gobet Balance: ₦${formatGobetAmount(nextGobetBal)}`,
            `• New MoniPay Balance: ₦${formatGobetAmount(nextMoniBal)}`,
            `• Timestamp: ${timeStr}`,
            ``,
            `Thank you for playing on Gobet.`,
          ].join('\n'),
        },
      })
    );
    window.dispatchEvent(
      new CustomEvent('app_trigger_custom_notification', {
        detail: {
          title: 'Gobet Withdrawal Credited',
          body: `₦${formatGobetAmount(cleanAmt)} has been credited to your MoniPay wallet.`,
        },
      })
    );
  } catch {
    // ignore storage errors
  }

  return {
    ok: true,
    message: `₦${formatGobetAmount(cleanAmt)} sent to MoniPay (${cleanAcct}).`,
    newBalance: nextGobetBal,
  };
}

export function generateSimulatedRoundBets(count = 14): GobetSimulatedBetRow[] {
  const amounts = [50, 100, 150, 200, 300, 500, 1000, 1500, 2000, 3500, 5000, 10000, 15000, 20000, 30000];
  return Array.from({ length: count }, (_, idx) => {
    const name = SIM_PLAYER_NAMES[(idx + Math.floor(Math.random() * SIM_PLAYER_NAMES.length)) % SIM_PLAYER_NAMES.length];
    const bet = amounts[Math.floor(Math.random() * amounts.length)];
    const u = Math.random();
    const targetMultiplier = Number((1.12 + Math.pow(u, 1.9) * 18.0).toFixed(2));
    return {
      id: `sim_${idx}_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      name,
      color: AVATAR_COLORS[idx % AVATAR_COLORS.length],
      bet,
      targetMultiplier,
      cashedOut: false,
      cashoutAt: null,
      win: 0,
    };
  });
}

export function generateTopWins(): Array<{ id: string; player: string; bet: number; mult: number; win: number; color: string }> {
  return [
    { id: 'top1', player: 'd***9', bet: 20000, mult: 62.65, win: 1253000, color: '#ef4444' },
    { id: 'top2', player: 'k***2', bet: 10000, mult: 84.12, win: 841200, color: '#8b5cf6' },
    { id: 'top3', player: 'o***3', bet: 30000, mult: 24.4, win: 732000, color: '#10b981' },
    { id: 'top4', player: 'a***1', bet: 15000, mult: 41.8, win: 627000, color: '#f59e0b' },
    { id: 'top5', player: 's***8', bet: 5000, mult: 102.5, win: 512500, color: '#06b6d4' },
  ];
}
