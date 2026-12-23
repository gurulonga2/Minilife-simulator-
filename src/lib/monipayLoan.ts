import { setHeavyItem } from './db';
import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';
import { readUserGarage, writeUserGarage } from './polanco';

export const MONIPAY_LOAN_STORAGE_KEY = 'monipay_active_loan_v1';
export const MONIPAY_LOAN_HISTORY_KEY = 'monipay_loan_history_v1';
export const MONIPAY_LOAN_UPDATED_EVENT = 'monipay_loan_updated';

export const MAX_LOAN_AMOUNT_NGN = 3_000_000;
export const USD_TO_NGN_RATE = 1500;

export type LoanDurationKey = '1w' | '2w' | '3w' | '1m';

export interface LoanDurationOption {
  id: LoanDurationKey;
  label: string;
  days: number;
  interestRate: number; // decimal, e.g. 0.13 = 13%
  percentLabel: string;
}

export const LOAN_DURATION_OPTIONS: LoanDurationOption[] = [
  { id: '1w', label: '1 Week', days: 7, interestRate: 0.13, percentLabel: '13%' },
  { id: '2w', label: '2 Weeks', days: 14, interestRate: 0.15, percentLabel: '15%' },
  { id: '3w', label: '3 Weeks', days: 21, interestRate: 0.2, percentLabel: '20%' },
  { id: '1m', label: '1 Month', days: 30, interestRate: 0.25, percentLabel: '25%' },
];

export interface CollateralAsset {
  source: 'storage' | 'garage';
  id: string;
  name: string;
  categoryLabel: string;
  valueNGN: number;
  image?: string;
}

export interface MonipayLoan {
  id: string;
  principal: number;
  interestRate: number;
  interestAmount: number;
  totalDue: number;
  durationKey: LoanDurationKey;
  durationLabel: string;
  takenAt: number;
  dueAt: number;
  status: 'active' | 'seized';
  collateral: CollateralAsset;
  seizedAt?: number;
  graceDeadlineDays?: number;
  graceDeadlineAt?: number;
  seizureEmailSent?: boolean;
}

export function getLoanDurationMeta(key: LoanDurationKey): LoanDurationOption {
  return LOAN_DURATION_OPTIONS.find((d) => d.id === key) || LOAN_DURATION_OPTIONS[0];
}

export function computeMonipayTransactedVolume(): number {
  try {
    const raw = localStorage.getItem('monipay_transactions');
    if (!raw) return 0;
    const txs = JSON.parse(raw);
    if (!Array.isArray(txs)) return 0;
    return txs.reduce((sum: number, tx: any) => {
      if (!tx || typeof tx !== 'object') return sum;
      // Exclude prior loan disbursements so users can't recursively inflate eligibility
      if (tx.category === 'Loan' || String(tx.id || '').startsWith('tx_loan_')) return sum;
      const amt = Number(tx.amount || 0);
      return Number.isFinite(amt) && amt > 0 ? sum + amt : sum;
    }, 0);
  } catch {
    return 0;
  }
}

export function computeMaxEligibleLoan(transactedVolumeNGN: number): number {
  if (!Number.isFinite(transactedVolumeNGN) || transactedVolumeNGN <= 0) return 0;
  // Eligible limit equals total transacted volume capped at ₦3,000,000
  return Math.min(MAX_LOAN_AMOUNT_NGN, Math.floor(transactedVolumeNGN));
}

export function readOwnedCollateralAssets(): CollateralAsset[] {
  const results: CollateralAsset[] = [];

  // 1. Storage items (phones, laptops/systems, electronics, goods)
  try {
    const raw = localStorage.getItem('storage_inventory');
    const items = raw ? JSON.parse(raw) : [];
    if (Array.isArray(items)) {
      for (const it of items) {
        if (!it || typeof it !== 'object') continue;
        if (it.seizedByMonipayLoan) continue;
        const qty = Math.max(1, Number(it.quantity ?? 1) || 1);
        const unitPrice = Number(it.purchasePrice || 0);
        const usdPrice = Number(it.usdPrice || 0);
        let valueNGN = 0;
        if (it.purchaseCurrency === 'USD') {
          valueNGN = Math.round(unitPrice * USD_TO_NGN_RATE * qty);
        } else if (unitPrice > 0) {
          valueNGN = Math.round(unitPrice * qty);
        } else if (usdPrice > 0) {
          valueNGN = Math.round(usdPrice * USD_TO_NGN_RATE * qty);
        }
        if (valueNGN <= 0) continue; // exclude free base device
        const cat =
          it.electronicsSubType === 'system'
            ? 'Laptop / System'
            : it.electronicsSubType === 'device'
              ? 'Phone'
              : it.category || 'Storage Item';
        results.push({
          source: 'storage',
          id: String(it.id),
          name: String(it.name || 'Purchased Item'),
          categoryLabel: cat,
          valueNGN,
          image: it.image || it.img,
        });
      }
    }
  } catch {
    // ignore parse errors
  }

  // 2. Garage cars (Polanco Motors purchases)
  try {
    const cars = readUserGarage();
    for (const car of cars as any[]) {
      if (!car || car.seizedByMonipayLoan) continue;
      let valueNGN = 0;
      if (typeof car.priceNGN === 'number' && car.priceNGN > 0) {
        valueNGN = Math.round(car.priceNGN);
      } else if (typeof car.purchasePrice === 'number' && car.purchasePrice > 0) {
        valueNGN =
          car.currency === 'USD'
            ? Math.round(car.purchasePrice * USD_TO_NGN_RATE)
            : Math.round(car.purchasePrice);
      } else if (typeof car.price === 'number' && car.price > 0) {
        valueNGN =
          car.currency === 'USD'
            ? Math.round(car.price * USD_TO_NGN_RATE)
            : Math.round(car.price);
      } else if (typeof car.priceUSD === 'number' && car.priceUSD > 0) {
        valueNGN = Math.round(car.priceUSD * USD_TO_NGN_RATE);
      }
      if (valueNGN <= 0) valueNGN = 5_000_000; // fallback conservative value for purchased cars missing numeric price
      results.push({
        source: 'garage',
        id: String(car.purchaseId || car.id),
        name: String(car.name || car.model || 'Owned Vehicle'),
        categoryLabel: 'Vehicle (Garage)',
        valueNGN,
      });
    }
  } catch {
    // ignore garage errors
  }

  return results.sort((a, b) => b.valueNGN - a.valueNGN);
}

export function readActiveMonipayLoan(): MonipayLoan | null {
  try {
    const raw = localStorage.getItem(MONIPAY_LOAN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.id) return null;
    return parsed as MonipayLoan;
  } catch {
    return null;
  }
}

export function writeActiveMonipayLoan(loan: MonipayLoan | null): void {
  try {
    if (!loan) {
      localStorage.removeItem(MONIPAY_LOAN_STORAGE_KEY);
    } else {
      localStorage.setItem(MONIPAY_LOAN_STORAGE_KEY, JSON.stringify(loan));
    }
  } catch {
    // ignore quota error
  }
  window.dispatchEvent(new Event(MONIPAY_LOAN_UPDATED_EVENT));
}

function appendLoanHistory(entry: any): void {
  try {
    const raw = localStorage.getItem(MONIPAY_LOAN_HISTORY_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [entry, ...(Array.isArray(list) ? list : [])].slice(0, 30);
    localStorage.setItem(MONIPAY_LOAN_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function setCollateralSeizedFlag(asset: CollateralAsset, seized: boolean, loanId?: string): void {
  if (asset.source === 'storage') {
    try {
      const raw = localStorage.getItem('storage_inventory');
      const items = raw ? JSON.parse(raw) : [];
      if (Array.isArray(items)) {
        const next = items.map((it: any) => {
          if (String(it?.id) !== asset.id) return it;
          if (seized) {
            return { ...it, seizedByMonipayLoan: true, seizedLoanId: loanId || null };
          }
          const { seizedByMonipayLoan: _s, seizedLoanId: _id, ...rest } = it;
          return rest;
        });
        localStorage.setItem('storage_inventory', JSON.stringify(next));
        void setHeavyItem('storage_inventory', next).catch(() => {});
        window.dispatchEvent(new Event('storage_inventory_updated'));
      }
    } catch {
      // ignore
    }
  } else if (asset.source === 'garage') {
    try {
      const cars = readUserGarage();
      const next = cars.map((car: any) => {
        if (String(car?.purchaseId || car?.id) !== asset.id) return car;
        if (seized) {
          return { ...car, seizedByMonipayLoan: true, seizedLoanId: loanId || null };
        }
        const { seizedByMonipayLoan: _s, seizedLoanId: _id, ...rest } = car;
        return rest;
      });
      writeUserGarage(next as any);
    } catch {
      // ignore
    }
  }
}

export function removeCollateralPermanently(asset: CollateralAsset): void {
  if (asset.source === 'storage') {
    try {
      const raw = localStorage.getItem('storage_inventory');
      const items = raw ? JSON.parse(raw) : [];
      if (Array.isArray(items)) {
        const next = items.filter((it: any) => String(it?.id) !== asset.id);
        localStorage.setItem('storage_inventory', JSON.stringify(next));
        void setHeavyItem('storage_inventory', next).catch(() => {});
        window.dispatchEvent(new Event('storage_inventory_updated'));
      }
    } catch {
      // ignore
    }
  } else if (asset.source === 'garage') {
    try {
      const cars = readUserGarage();
      const next = cars.filter((car: any) => String(car?.purchaseId || car?.id) !== asset.id);
      writeUserGarage(next as any);
    } catch {
      // ignore
    }
  }
}

function sendLoanEmail(subject: string, preview: string, body: string): void {
  if (typeof window === 'undefined') return;
  const userName = `${localStorage.getItem('ios_firstName') || 'Edward'} ${localStorage.getItem('ios_lastName') || 'Azubuike'}`.trim();
  const userEmail = localStorage.getItem('gmail_email') || localStorage.getItem('ios_email') || 'user@gmail.com';
  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'MoniPay Credit Desk',
        senderEmail: 'loans@monipay.ng',
        senderPhoto: '🏦',
        toName: userName,
        toEmail: userEmail,
        subject,
        preview,
        body,
      },
    })
  );
}

export function forfeitActiveLoanCollateral(autoExpired = false): MonipayLoan | null {
  const loan = readActiveMonipayLoan();
  if (!loan) return null;
  removeCollateralPermanently(loan.collateral);
  appendLoanHistory({
    ...loan,
    closedAt: getSimulatedTime(),
    resolution: autoExpired ? 'auto_forfeited' : 'forfeited_by_user',
  });
  writeActiveMonipayLoan(null);

  sendLoanEmail(
    `MoniPay Loan Closed — Collateral Claimed (${loan.collateral.name})`,
    `Your loan of ₦${loan.totalDue.toLocaleString()} has been wiped out using your collateral.`,
    `Dear Customer,\n\n${
      autoExpired
        ? 'Your grace period deadline passed without repayment.'
        : 'Per your instruction, you chose to leave your collateral with MoniPay.'
    }\n\nCollateral Claimed: ${loan.collateral.name} (${loan.collateral.categoryLabel})\nEstimated Value: ₦${loan.collateral.valueNGN.toLocaleString()}\nLoan Balance Wiped: ₦${loan.totalDue.toLocaleString()} → ₦0.00\n\nThis loan is now permanently closed.\n\nMoniPay Credit Desk`
  );
  pushSystemNotification({
    appName: 'MoniPay',
    title: 'Loan Wiped Out',
    messagePreview: `${loan.collateral.name} transferred to MoniPay. Loan balance is now ₦0.`,
    createdAt: getSimulatedTime(),
  });
  return loan;
}

export function processMonipayLoanTick(nowSim = getSimulatedTime()): void {
  const loan = readActiveMonipayLoan();
  if (!loan) return;

  // Step 1: Due date passed -> seize collateral & grant 5–14 day grace deadline
  if (loan.status === 'active' && nowSim >= loan.dueAt) {
    const graceDays = 5 + Math.floor(Math.random() * 10); // 5 to 14 days max
    const graceDeadlineAt = nowSim + graceDays * 86_400_000;
    const deadlineDateStr = new Date(graceDeadlineAt).toLocaleDateString();

    const updated: MonipayLoan = {
      ...loan,
      status: 'seized',
      seizedAt: nowSim,
      graceDeadlineDays: graceDays,
      graceDeadlineAt,
      seizureEmailSent: true,
    };

    setCollateralSeizedFlag(loan.collateral, true, loan.id);
    writeActiveMonipayLoan(updated);

    sendLoanEmail(
      `URGENT: Collateral Seized — ${loan.collateral.name}`,
      `Your MoniPay loan is overdue. ${loan.collateral.name} has been seized (${graceDays}-day deadline).`,
      `Dear Customer,\n\nYour MoniPay loan repayment deadline has elapsed without settlement.\n\nAction Taken:\n- Collateral Seized: ${loan.collateral.name} (${loan.collateral.categoryLabel})\n- Amount Owed: ₦${loan.totalDue.toLocaleString()}\n- Release Grace Deadline: ${graceDays} days (${deadlineDateStr})\n\nYour item will remain locked and will NOT be released until full payment is made. You can open MoniPay Settings to either:\n1. Repay ₦${loan.totalDue.toLocaleString()} and release your item.\n2. Leave the item with MoniPay to permanently wipe out the loan.\n\nIf unpaid after ${graceDays} days, MoniPay will permanently claim the collateral and wipe out the loan.\n\nMoniPay Credit Recovery`
    );
    pushSystemNotification({
      appName: 'MoniPay',
      title: 'Collateral Seized!',
      messagePreview: `${loan.collateral.name} seized for overdue ₦${loan.totalDue.toLocaleString()} loan. ${graceDays} days to repay.`,
      createdAt: nowSim,
    });
    return;
  }

  // Step 2: Grace deadline passed -> permanently claim collateral & wipe loan
  if (
    loan.status === 'seized' &&
    typeof loan.graceDeadlineAt === 'number' &&
    nowSim >= loan.graceDeadlineAt
  ) {
    forfeitActiveLoanCollateral(true);
  }
}
