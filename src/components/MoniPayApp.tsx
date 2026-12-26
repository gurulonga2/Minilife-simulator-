import React, { useState, useEffect, useMemo } from 'react';
import { 
  Eye, EyeOff, ArrowUpRight, ArrowDownLeft, Settings, Plus, Check, ChevronRight, ChevronDown,
  CreditCard, Wallet, Send, User, Copy, Moon, Sun, Phone, Share2, ClipboardCheck, ArrowLeft, RefreshCw, X, Printer, Download,
  SlidersHorizontal, ArrowUp, ArrowDown, Search, Wifi, Megaphone, BarChart2, Landmark, ShieldAlert, Lock, Bitcoin
} from 'lucide-react';
import {
  buildStorageItemsFromCart,
  createShopitProductInIDB,
  buyShopitProductsInIDB,
  createShopitDeliveryOrderFromPurchase,
  formatShopitOrderLineSummary,
  registerPurchasedSystemsImmediately,
  SHOPIT_DELIVERY_FEE_NGN,
} from '../lib/shopitDb';
import { setHeavyItem } from '../lib/db';
import { getSimulatedTime } from '../lib/time';
import {
  GOBET_ACCOUNT_NAME,
  GOBET_BANK_NAME,
  isGobetDepositAccountNumber,
} from '../lib/gobet';
import {
  MAX_LOAN_AMOUNT_NGN,
  LOAN_DURATION_OPTIONS,
  getLoanDurationMeta,
  computeMonipayTransactedVolume,
  computeMaxEligibleLoan,
  readOwnedCollateralAssets,
  readActiveMonipayLoan,
  writeActiveMonipayLoan,
  setCollateralSeizedFlag,
  forfeitActiveLoanCollateral,
  processMonipayLoanTick,
  MONIPAY_LOAN_UPDATED_EVENT,
  type LoanDurationKey,
  type MonipayLoan,
  type CollateralAsset,
} from '../lib/monipayLoan';
import {
  findKashUserByAccountNumber,
  creditKashFromExternal,
  type KashUserProfile,
} from '../lib/kash';
import {
  VNUMBERS_ACCOUNT_NAME,
  VNUMBERS_BANK_NAME,
  completeVnumbersPayment,
  isVnumbersActiveAccountNumber,
} from '../lib/phoneNumbers';
import { setSecondaryDevicePhone } from '../lib/lifeProfile';
import {
  HAVENSTONE_ACCOUNT_NAME,
  isHavenstoneActiveAccountNumber,
} from '../lib/havenstone';
import {
  CARDCOSMIC_ACCOUNT_NAME,
  CARDCOSMIC_BANK_NAME,
  isCardCosmicActiveAccountNumber,
  markCardCosmicCheckoutPaid,
} from '../lib/cardCosmicCloud';
import { BuyBtcModal } from './BuyBtcModal';
import { creditBtcgoFromPurchase } from '../lib/buyBtc';

interface MoniPayAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  pendingPayment?: any | null;
  setPendingPayment?: (payment: any | null) => void;
}

type TxCategory = 'Transfers' | 'Subscriptions/Ads' | 'Deposits' | 'Airtime/Data';

interface Transaction {
  id: string;
  type: 'inbound' | 'outbound';
  title: string;
  subtitle: string;
  amount: number;
  timeStr: string;
  timestampMs?: number;
  category?: TxCategory;
  txType?: 'Send' | 'Receive' | 'Deposit' | 'Withdrawal';
  refId?: string;
  fee?: number;
  senderName?: string;
  receiverName?: string;
  bankName?: string;
  accountNo?: string;
  processingStatus?: 'Successful' | 'Pending' | 'Failed';
  timestampStr?: string;
}

const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const getDayOrdinal = (day: number): string => {
  if (day >= 11 && day <= 13) return `${day}th`;
  const last = day % 10;
  if (last === 1) return `${day}st`;
  if (last === 2) return `${day}nd`;
  if (last === 3) return `${day}rd`;
  return `${day}th`;
};

const formatOPayDateTime = (ms: number): string => {
  const d = new Date(ms);
  if (isNaN(d.getTime())) return formatOPayDateTime(getSimulatedTime());
  const month = MONTH_SHORT_NAMES[d.getMonth()] || 'Jan';
  const dayOrd = getDayOrdinal(d.getDate());
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${month} ${dayOrd}, ${hh}:${mm}:${ss}`;
};

const formatOPayMonthKey = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const formatOPayMonthLabel = (ms: number): string => {
  const d = new Date(ms);
  return `${MONTH_SHORT_NAMES[d.getMonth()] || 'Jan'} ${d.getFullYear()}`;
};

const formatOPayCurrency = (amt: number): string => {
  const val = Number.isFinite(amt) ? Math.abs(amt) : 0;
  return `₦${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const inferTxCategory = (tx: Partial<Transaction>): TxCategory => {
  if (tx.category && ['Transfers', 'Subscriptions/Ads', 'Deposits', 'Airtime/Data'].includes(tx.category)) {
    return tx.category;
  }
  const combined = `${tx.title || ''} ${tx.subtitle || ''} ${tx.receiverName || ''}`.toLowerCase();
  if (
    combined.includes('airtime') ||
    combined.includes('data plan') ||
    combined.includes('data purchase') ||
    combined.includes('recharge')
  ) {
    return 'Airtime/Data';
  }
  if (
    combined.includes('x ads') ||
    combined.includes('x subscriptions') ||
    combined.includes('netflix') ||
    combined.includes('subscription') ||
    combined.includes('premium') ||
    combined.includes('ad campaign') ||
    combined.includes('migration fee') ||
    combined.includes('replacement fee')
  ) {
    return 'Subscriptions/Ads';
  }
  if (
    tx.type === 'inbound' ||
    tx.txType === 'Receive' ||
    tx.txType === 'Deposit' ||
    combined.startsWith('receive') ||
    combined.startsWith('ref:') ||
    combined.includes('deposit') ||
    combined.includes('funds from')
  ) {
    return 'Deposits';
  }
  return 'Transfers';
};

const resolveTxTimestampMs = (tx: Transaction, baseNowMs: number, fallbackIdx: number): number => {
  if (typeof tx.timestampMs === 'number' && Number.isFinite(tx.timestampMs) && tx.timestampMs > 1_000_000_000_000) {
    return tx.timestampMs;
  }
  const createdAtRaw = (tx as any).createdAt;
  if (typeof createdAtRaw === 'number' && Number.isFinite(createdAtRaw) && createdAtRaw > 1_000_000_000_000) {
    return createdAtRaw;
  }
  const candidates = [tx.timestampStr, tx.timeStr];
  for (const raw of candidates) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (/just now|today|yesterday/i.test(trimmed)) continue;
    // Handle "Nov 19th, 10:53:18"
    const opayMatch = trimmed.match(/^([A-Za-z]{3})\s+(\d{1,2})(?:st|nd|rd|th),\s+(\d{2}):(\d{2}):(\d{2})$/);
    if (opayMatch) {
      const mIdx = MONTH_SHORT_NAMES.findIndex((m) => m.toLowerCase() === opayMatch[1].toLowerCase());
      if (mIdx >= 0) {
        const refDate = new Date(baseNowMs);
        const parsed = new Date(
          refDate.getFullYear(),
          mIdx,
          parseInt(opayMatch[2], 10),
          parseInt(opayMatch[3], 10),
          parseInt(opayMatch[4], 10),
          parseInt(opayMatch[5], 10)
        ).getTime();
        if (!isNaN(parsed)) return parsed;
      }
    }
    const parsedDirect = Date.parse(trimmed);
    if (!isNaN(parsedDirect) && parsedDirect > 1_000_000_000_000) {
      return parsedDirect;
    }
  }
  // Anchor seeded/legacy entries neatly relative to simulated time so dates feel realistic
  const offsetHours = fallbackIdx === 0 ? 1 : fallbackIdx === 1 ? 18 : fallbackIdx * 32;
  return baseNowMs - offsetHours * 3_600_000 - ((fallbackIdx * 739) % 3600) * 1000;
};

const normalizeTransactionsList = (list: Transaction[], baseNowMs: number): Transaction[] => {
  if (!Array.isArray(list)) return [];
  const seenIds = new Set<string>();
  const normalized: Transaction[] = [];
  list.forEach((tx, idx) => {
    if (!tx || typeof tx !== 'object') return;
    const txId = tx.id ? String(tx.id) : `tx_norm_${idx}_${baseNowMs}`;
    if (seenIds.has(txId)) return;
    seenIds.add(txId);
    const ts = resolveTxTimestampMs(tx, baseNowMs, idx);
    const formatted = formatOPayDateTime(ts);
    normalized.push({
      ...tx,
      id: txId,
      timestampMs: ts,
      timeStr: formatted,
      timestampStr: tx.timestampStr && !/just now/i.test(tx.timestampStr) ? tx.timestampStr : formatted,
      category: inferTxCategory(tx),
      processingStatus: tx.processingStatus || 'Successful',
    });
  });
  return normalized;
};

export const MoniPayApp: React.FC<MoniPayAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  pendingPayment,
  setPendingPayment
}) => {
  // Theme Selection: Dark (default) or Light inside MoniPay settings
  const [monipayTheme, setMonipayTheme] = useState<'dark' | 'light'>('dark');

  // Cascading Profile Names
  const [profileName, setProfileName] = useState<string>(() => {
    const fn = localStorage.getItem('ios_firstName') || 'Edward';
    const ln = localStorage.getItem('ios_lastName') || 'Azubuike';
    return `${fn} ${ln}`;
  });
  const [firstName, setFirstName] = useState<string>(() => {
    return localStorage.getItem('ios_firstName') || 'Edward';
  });

  useEffect(() => {
    const handleProfileUpdate = () => {
      const fn = localStorage.getItem('ios_firstName') || 'Edward';
      const ln = localStorage.getItem('ios_lastName') || 'Azubuike';
      setProfileName(`${fn} ${ln}`);
      setFirstName(fn);
    };
    window.addEventListener('monipay_profile_updated', handleProfileUpdate);
    return () => window.removeEventListener('monipay_profile_updated', handleProfileUpdate);
  }, []);

  // Screen layout: 'dashboard' | 'transfer' | 'add_money' | 'receipt' | 'settings' | 'cards' | 'history'
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'transfer' | 'add_money' | 'receipt' | 'settings' | 'cards' | 'history'>('dashboard');
  const [receiptReturnScreen, setReceiptReturnScreen] = useState<'dashboard' | 'history'>('dashboard');

  // OPay-style History Filters & Modals
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'All' | TxCategory>('All');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<'All' | 'Successful' | 'Pending' | 'Failed'>('All');
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('ALL');
  const [selectedDirectionFilter, setSelectedDirectionFilter] = useState<'all' | 'inbound' | 'outbound'>('all');
  const [historySearch, setHistorySearch] = useState<string>('');
  const [showFilterDrawer, setShowFilterDrawer] = useState<boolean>(false);
  const [openHistoryDropdown, setOpenHistoryDropdown] = useState<null | 'type' | 'status' | 'month'>(null);
  const [analysisMonthKey, setAnalysisMonthKey] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string>('');

  // MoniPay Loan & Collateral state (inside Settings)
  const [activeLoan, setActiveLoan] = useState<MonipayLoan | null>(() => readActiveMonipayLoan());
  const [loanAmountInput, setLoanAmountInput] = useState<string>('');
  const [loanDuration, setLoanDuration] = useState<LoanDurationKey>('1w');
  const [selectedCollateralId, setSelectedCollateralId] = useState<string>('');
  const [loanError, setLoanError] = useState<string>('');
  const [collateralAssets, setCollateralAssets] = useState<CollateralAsset[]>(() =>
    readOwnedCollateralAssets()
  );

  useEffect(() => {
    const syncLoans = () => {
      processMonipayLoanTick(getSimulatedTime());
      setActiveLoan(readActiveMonipayLoan());
      setCollateralAssets(readOwnedCollateralAssets());
    };
    syncLoans();
    window.addEventListener(MONIPAY_LOAN_UPDATED_EVENT, syncLoans);
    window.addEventListener('storage_inventory_updated', syncLoans);
    window.addEventListener('polanco_garage_updated', syncLoans);
    return () => {
      window.removeEventListener(MONIPAY_LOAN_UPDATED_EVENT, syncLoans);
      window.removeEventListener('storage_inventory_updated', syncLoans);
      window.removeEventListener('polanco_garage_updated', syncLoans);
    };
  }, [systemTime]);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => {
      setStatusToast((curr) => (curr === msg ? '' : curr));
    }, 2400);
  };

  const systemTimeRef = React.useRef<Date>(systemTime);
  useEffect(() => {
    systemTimeRef.current = systemTime;
  }, [systemTime]);

  // Core Account States
  const [availableBalance, setAvailableBalance] = useState<number>(() => {
    const saved = localStorage.getItem('monipay_balance');
    return saved !== null ? parseFloat(saved) : 0;
  });
  const [isBalanceMasked, setIsBalanceMasked] = useState<boolean>(false);
  const [userAccountNumber, setUserAccountNumber] = useState<string>(() => {
    return localStorage.getItem('monipay_account_number') || '2049583192';
  });

  // Requesting new account state (fee 1000, 10s wait)
  const [isGeneratingAccount, setIsGeneratingAccount] = useState<boolean>(false);
  const [accountCountdown, setAccountCountdown] = useState<number>(0);

  // Card details
  const [cardNo, setCardNo] = useState<string>(() => {
    return localStorage.getItem('monipay_card_no') || '4352 9012 3345 6178';
  });
  const [cardCvv, setCardCvv] = useState<string>(() => {
    return localStorage.getItem('monipay_card_cvv') || '419';
  });
  const [cardExpiry, setCardExpiry] = useState<string>(() => {
    return localStorage.getItem('monipay_card_expiry') || '09/31';
  });

  // Standard transactions list (normalized to simulated timestamps + OPay format)
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const nowMs = getSimulatedTime();
    const saved = localStorage.getItem('monipay_transactions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return normalizeTransactionsList(parsed, nowMs);
        }
      } catch (e) {}
    }
    return [];
  });

  // Persist MoniPay States to LocalStorage
  useEffect(() => {
    localStorage.setItem('monipay_balance', availableBalance.toString());
    window.dispatchEvent(new Event('life_profile_request_sync'));
  }, [availableBalance]);

  useEffect(() => {
    localStorage.setItem('monipay_account_number', userAccountNumber);
  }, [userAccountNumber]);

  useEffect(() => {
    localStorage.setItem('monipay_card_no', cardNo);
    localStorage.setItem('monipay_card_cvv', cardCvv);
    localStorage.setItem('monipay_card_expiry', cardExpiry);
  }, [cardNo, cardCvv, cardExpiry]);

  useEffect(() => {
    localStorage.setItem('monipay_transactions', JSON.stringify(transactions));
    window.dispatchEvent(new Event('life_profile_request_sync'));
  }, [transactions]);

  // Sync state dynamically if an external event modification happens
  useEffect(() => {
    const handleExternalUpdate = () => {
      const savedBalance = localStorage.getItem('monipay_balance');
      if (savedBalance !== null) {
        setAvailableBalance(parseFloat(savedBalance));
      }
      const savedTransactions = localStorage.getItem('monipay_transactions');
      if (savedTransactions) {
        try {
          const parsed = JSON.parse(savedTransactions);
          if (Array.isArray(parsed)) {
            setTransactions(normalizeTransactionsList(parsed, getSimulatedTime()));
          }
        } catch (e) {}
      }
    };

    window.addEventListener('monipay_external_update', handleExternalUpdate);
    return () => {
      window.removeEventListener('monipay_external_update', handleExternalUpdate);
    };
  }, []);

  // Outbound transfer states
  const [transferTargetAcct, setTransferTargetAcct] = useState<string>('');
  const [transferBank, setTransferBank] = useState<string>('MoniBank');
  const [customTransferBank, setCustomTransferBank] = useState<string>('');
  const [transferAmount, setTransferAmount] = useState<string>('');
  const [resolvedName, setResolvedName] = useState<string>('');
  const [resolvedBankLabel, setResolvedBankLabel] = useState<string>('');
  const [isEditingResolvedName, setIsEditingResolvedName] = useState<boolean>(false);
  const [isRecipientLocked, setIsRecipientLocked] = useState<boolean>(false);
  const [matchedKashRecipient, setMatchedKashRecipient] = useState<KashUserProfile | null>(null);
  const [customRecipientName, setCustomRecipientName] = useState<string>('');
  const [isResolvingAccount, setIsResolvingAccount] = useState<boolean>(false);
  const [isProcessingTransaction, setIsProcessingTransaction] = useState<boolean>(false);
  const [buyBtcOpen, setBuyBtcOpen] = useState<boolean>(false);

  useEffect(() => {
    if (pendingPayment && pendingPayment.bankType === 'monipay') {
      const targetAcct = String(pendingPayment.accountNo || '8099234812').trim();
      const targetName = pendingPayment.recipient || 'Shopit Store';
      const shouldLock = targetAcct === '8099234812' || targetName === 'Shopit Store';
      setTransferTargetAcct(targetAcct);
      setTransferBank(shouldLock ? 'MoniBank' : 'Other');
      setCustomTransferBank(shouldLock ? '' : 'OPay');
      setTransferAmount(String(pendingPayment.amount));
      setResolvedName(shouldLock ? 'Shopit Store' : targetName);
      setCustomRecipientName(shouldLock ? 'Shopit Store' : targetName);
      setIsRecipientLocked(shouldLock);
      setIsEditingResolvedName(false);
      setCurrentScreen('transfer');
    }
  }, [pendingPayment]);

  // Receipt visual state
  const [activeReceipt, setActiveReceipt] = useState<{
    id: string;
    type: 'Send' | 'Receive' | 'Deposit' | 'Withdrawal';
    amount: number;
    timeStr: string;
    refId: string;
    fee: number;
    senderName: string;
    receiverName: string;
    bankName?: string;
    accountNo?: string;
    processingStatus: 'Successful' | 'Pending' | 'Failed';
  } | null>(null);

  // Inbound money states
  const [inboundSender, setInboundSender] = useState<string>('');
  const [inboundAcct, setInboundAcct] = useState<string>('');
  const [inboundBank, setInboundBank] = useState<string>('Access Bank');
  const [customInboundBank, setCustomInboundBank] = useState<string>('');
  const [inboundAmount, setInboundAmount] = useState<string>('');

  // Receive transaction status tracking & immediate receipt modal state
  const [receiveTxStatus, setReceiveTxStatus] = useState<'idle' | 'Pending' | 'Successful'>('idle');
  const [receiveReceiptModal, setReceiveReceiptModal] = useState<{
    id: string;
    type: 'Receive';
    amount: number;
    timeStr: string;
    refId: string;
    fee: number;
    senderName: string;
    receiverName: string;
    bankName: string;
    accountNo: string;
    processingStatus: 'Pending' | 'Successful';
  } | null>(null);

  // Clipboard toast (stores string of what was copied)
  const [copiedText, setCopiedText] = useState<string>('');

  // Keep countdown timer for account generation
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isGeneratingAccount && accountCountdown > 0) {
      timer = setInterval(() => {
        setAccountCountdown(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isGeneratingAccount, accountCountdown]);

  // Handle countdown termination side effects safely
  useEffect(() => {
    if (isGeneratingAccount && accountCountdown === 0) {
      setIsGeneratingAccount(false);
      const newAcctNum = Math.floor(1000000000 + Math.random() * 9000000000).toString();
      setUserAccountNumber(newAcctNum);
      addLog(`MoniPay: Created new Account Number: ${newAcctNum}`);
      onTriggerNotification("MoniPay", "Your new Account Number has been successfully provisioned!");
    }
  }, [isGeneratingAccount, accountCountdown, addLog, onTriggerNotification]);

  // Instantly resolve account name when account number is 10 digits (prioritizing active Polanco / Garage checkout sessions)
  useEffect(() => {
    const cleaned = transferTargetAcct.trim();
    if (cleaned.length === 6) {
      try {
        const rawSession = localStorage.getItem('polancoCheckoutSession');
        const session = rawSession ? JSON.parse(rawSession) : null;
        if (session && String(session.accountNumber).trim() === cleaned) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName('Polanco Motors');
            setCustomRecipientName('Polanco Motors');
            setIsResolvingAccount(false);
          }, 500);
          return () => clearTimeout(timer);
        }
      } catch {
        // ignore
      }
      setResolvedName('');
      setIsResolvingAccount(false);
      return;
    }

    if (cleaned.length === 10) {
      if (cleaned === '8099234812') {
        setIsResolvingAccount(true);
        setIsEditingResolvedName(false);
        const timer = setTimeout(() => {
          setResolvedName('Shopit Store');
          setCustomRecipientName('Shopit Store');
          setResolvedBankLabel('MoniBank');
          setIsRecipientLocked(true);
          setIsEditingResolvedName(false);
          setIsResolvingAccount(false);
        }, 300);
        return () => clearTimeout(timer);
      }
      setIsRecipientLocked(false);

      // Check active 10-digit Polanco Motors or Garage checkout sessions first
      try {
        const rawPolanco = localStorage.getItem('polancoCheckoutSession');
        const polancoSession = rawPolanco ? JSON.parse(rawPolanco) : null;
        if (polancoSession && String(polancoSession.accountNumber).trim() === cleaned) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName('Polanco Motors');
            setCustomRecipientName('Polanco Motors');
            setIsResolvingAccount(false);
          }, 450);
          return () => clearTimeout(timer);
        }

        const rawGarage = localStorage.getItem('garageCheckoutSession');
        const garageSession = rawGarage ? JSON.parse(rawGarage) : null;
        if (garageSession && String(garageSession.accountNumber).trim() === cleaned) {
          const resolvedAcctName = garageSession.accountName || 'Garage Services';
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(resolvedAcctName);
            setCustomRecipientName(resolvedAcctName);
            setIsResolvingAccount(false);
          }, 450);
          return () => clearTimeout(timer);
        }

        const rawNetflix = localStorage.getItem('netflixCheckoutSession');
        const netflixSession = rawNetflix ? JSON.parse(rawNetflix) : null;
        if (netflixSession && String(netflixSession.accountNumber).trim() === cleaned) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName('Netflix NG');
            setCustomRecipientName('Netflix NG');
            setIsResolvingAccount(false);
          }, 450);
          return () => clearTimeout(timer);
        }

        const rawX = localStorage.getItem('xCheckoutSession');
        const xSession = rawX ? JSON.parse(rawX) : null;
        if (xSession && String(xSession.accountNumber).trim() === cleaned) {
          const resolvedXName = xSession.accountName || 'X Subscriptions';
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(resolvedXName);
            setCustomRecipientName(resolvedXName);
            setIsResolvingAccount(false);
          }, 400);
          return () => clearTimeout(timer);
        }

        const rawLogs = localStorage.getItem('logsCheckoutSession');
        const logsSession = rawLogs ? JSON.parse(rawLogs) : null;
        if (logsSession && String(logsSession.accountNumber).trim() === cleaned) {
          const resolvedLogsName = logsSession.beneficiaryName || 'Logs.com Marketplace';
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(resolvedLogsName);
            setCustomRecipientName(resolvedLogsName);
            setIsResolvingAccount(false);
          }, 400);
          return () => clearTimeout(timer);
        }

        const rawMeta = localStorage.getItem('meta_suite_checkout_v1');
        const metaSession = rawMeta ? JSON.parse(rawMeta) : null;
        if (metaSession && String(metaSession.accountNumber).trim() === cleaned) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName('Facebookads');
            setCustomRecipientName('Facebookads');
            setIsResolvingAccount(false);
          }, 400);
          return () => clearTimeout(timer);
        }

        const rawEfb = localStorage.getItem('everythingfb_pending_payment_v1');
        const efbSession = rawEfb ? JSON.parse(rawEfb) : null;
        if (efbSession && String(efbSession.accountNumber).trim() === cleaned) {
          const resolvedEfbName = efbSession.beneficiaryName || 'Everythingfb.com Escrow';
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(resolvedEfbName);
            setCustomRecipientName(resolvedEfbName);
            setIsResolvingAccount(false);
          }, 400);
          return () => clearTimeout(timer);
        }

        const rawVpn = localStorage.getItem('vpn_monipay_checkout_v1');
        const vpnSession = rawVpn ? JSON.parse(rawVpn) : null;
        if (vpnSession && String(vpnSession.accountNumber).trim() === cleaned) {
          const resolvedVpnName = vpnSession.beneficiaryName || 'Secure Tunnel VPN Ltd';
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(resolvedVpnName);
            setCustomRecipientName(resolvedVpnName);
            setResolvedBankLabel('');
            setIsResolvingAccount(false);
          }, 400);
          return () => clearTimeout(timer);
        }

        const rawTools = localStorage.getItem('tools_com_checkout_v1');
        const toolsSession = rawTools ? JSON.parse(rawTools) : null;
        if (toolsSession && String(toolsSession.accountNumber).trim() === cleaned) {
          const resolvedToolsName = toolsSession.accountName || 'Tools.com Services';
          const resolvedToolsBank = toolsSession.bankName || 'ToolsPro Microfinance Bank';
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(resolvedToolsName);
            setCustomRecipientName(resolvedToolsName);
            setResolvedBankLabel(resolvedToolsBank);
            setTransferBank('Other');
            setCustomTransferBank(resolvedToolsBank);
            setIsResolvingAccount(false);
          }, 400);
          return () => clearTimeout(timer);
        }
        const rawFoodora = localStorage.getItem('foodoraCheckoutSession');
        const foodoraSession = rawFoodora ? JSON.parse(rawFoodora) : null;
        if (
          foodoraSession &&
          foodoraSession.status === 'awaiting_payment' &&
          String(foodoraSession.accountNumber).trim() === cleaned
        ) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName('Foodora');
            setCustomRecipientName('Foodora');
            setResolvedBankLabel('Flutterwave');
            setTransferBank('Other');
            setCustomTransferBank('Flutterwave');
            setIsRecipientLocked(true);
            setIsResolvingAccount(false);
          }, 300);
          return () => clearTimeout(timer);
        }
        const vnumSession = isVnumbersActiveAccountNumber(cleaned);
        if (vnumSession) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(VNUMBERS_ACCOUNT_NAME);
            setCustomRecipientName(VNUMBERS_ACCOUNT_NAME);
            setResolvedBankLabel(VNUMBERS_BANK_NAME);
            setTransferBank('Other');
            setCustomTransferBank(VNUMBERS_BANK_NAME);
            setIsRecipientLocked(true);
            setIsResolvingAccount(false);
          }, 280);
          return () => clearTimeout(timer);
        }
        if (isGobetDepositAccountNumber(cleaned)) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(GOBET_ACCOUNT_NAME);
            setCustomRecipientName(GOBET_ACCOUNT_NAME);
            setResolvedBankLabel(GOBET_BANK_NAME);
            setTransferBank('Other');
            setCustomTransferBank(GOBET_BANK_NAME);
            setIsRecipientLocked(true);
            setIsResolvingAccount(false);
          }, 350);
          return () => clearTimeout(timer);
        }
        const hsSession = isHavenstoneActiveAccountNumber(cleaned);
        if (hsSession) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(HAVENSTONE_ACCOUNT_NAME);
            setCustomRecipientName(HAVENSTONE_ACCOUNT_NAME);
            setResolvedBankLabel('GT Bank');
            setTransferBank('Guaranty Trust Bank');
            setCustomTransferBank('GT Bank');
            setIsRecipientLocked(true);
            setIsResolvingAccount(false);
          }, 280);
          return () => clearTimeout(timer);
        }
        const ccSession = isCardCosmicActiveAccountNumber(cleaned);
        if (ccSession) {
          setIsResolvingAccount(true);
          const timer = setTimeout(() => {
            setResolvedName(CARDCOSMIC_ACCOUNT_NAME);
            setCustomRecipientName(CARDCOSMIC_ACCOUNT_NAME);
            setResolvedBankLabel(CARDCOSMIC_BANK_NAME);
            setTransferBank('Other');
            setCustomTransferBank(CARDCOSMIC_BANK_NAME);
            setIsRecipientLocked(true);
            setIsResolvingAccount(false);
          }, 280);
          return () => clearTimeout(timer);
        }
      } catch {
        // ignore parse errors
      }

      setIsResolvingAccount(true);
      setResolvedName('');
      setResolvedBankLabel('');
      setMatchedKashRecipient(null);
      let cancelledLookup = false;
      const timer = setTimeout(async () => {
        if (/^\d{10}$/.test(cleaned)) {
          const kashUser = await findKashUserByAccountNumber(cleaned);
          if (cancelledLookup) return;
          if (kashUser) {
            setMatchedKashRecipient(kashUser);
            setResolvedName(kashUser.fullName);
            setCustomRecipientName(kashUser.fullName);
            setResolvedBankLabel('KASH');
            setTransferBank('Other');
            setCustomTransferBank('KASH');
            setIsRecipientLocked(true);
            setIsResolvingAccount(false);
            return;
          }
        }
        if (cancelledLookup) return;
        // Mock deterministic names
        const suffix = cleaned.slice(-3);
        let name = "Sarah Jenkins";
        if (suffix.includes('1') || suffix.includes('4')) name = "Alex Benson";
        if (suffix.includes('2') || suffix.includes('5')) name = "Monica Geller";
        if (suffix.includes('3') || suffix.includes('8')) name = "David Beckham";
        if (suffix.includes('0') || suffix.includes('7')) name = "Chioma Adebayo";
        if (suffix.includes('9') || suffix.includes('6')) name = "Olumide Awosika";
        
        setResolvedName(name);
        setCustomRecipientName(name);
        setResolvedBankLabel('');
        setIsResolvingAccount(false);
      }, 450);
      return () => {
        cancelledLookup = true;
        clearTimeout(timer);
      };
    } else {
      setResolvedName('');
      setResolvedBankLabel('');
      setMatchedKashRecipient(null);
      setIsRecipientLocked(false);
      setIsResolvingAccount(false);
    }
  }, [transferTargetAcct]);

  // Helper to format naira
  const formatNaira = (amt: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2
    }).format(amt);
  };

  const handleTxClick = (tx: Transaction, fromScreen?: 'dashboard' | 'history') => {
    // Determine type: Send, Receive, Deposit, Withdrawal
    let txType: 'Send' | 'Receive' | 'Deposit' | 'Withdrawal' = 'Send';
    let senderName = profileName;
    let receiverName = '';
    let bankName = 'MoniBank';
    let accountNo = userAccountNumber;
    let fee = 0;
    let refId = tx.refId || '';

    if (!refId) {
      // Auto-generate random unique reference ID
      refId = 'MP-' + Math.floor(100000 + Math.random() * 900000) + '-' + Math.floor(100000000 + Math.random() * 900000000);
    }

    if (tx.txType) {
      txType = tx.txType;
      senderName = tx.senderName || profileName;
      receiverName = tx.receiverName || '';
      bankName = tx.bankName || 'MoniBank';
      accountNo = tx.accountNo || userAccountNumber;
      fee = tx.fee !== undefined ? tx.fee : 0;
    } else {
      // Parse dynamically
      if (tx.type === 'inbound') {
        txType = 'Receive';
        const parsedSender = tx.title.replace('Ref: ', '').replace('Funds from ', '').replace('Transfer from ', '');
        senderName = parsedSender;
        receiverName = profileName;
        bankName = tx.subtitle.split(' • ')[0] || 'Zion Bank';
        accountNo = '509' + Math.floor(1000000 + Math.random() * 9000000);
        fee = 0;
      } else {
        // outbound
        if (tx.title.startsWith('Transfer to ')) {
          txType = 'Send';
          senderName = profileName;
          receiverName = tx.title.replace('Transfer to ', '');
          const parts = tx.subtitle.split(' • ');
          bankName = parts[0] || 'Other Bank';
          accountNo = parts[1] || '204' + Math.floor(1000000 + Math.random() * 9000000);
          fee = tx.amount >= 10000 ? tx.amount * 0.02 : 0;
        } else if (tx.title.includes('Airtime') || tx.title.includes('Data') || tx.title.includes('Fee') || tx.title.includes('Replacement') || tx.title.includes('Migration')) {
          txType = 'Withdrawal';
          senderName = profileName;
          receiverName = tx.title;
          const parts = tx.subtitle.split(' • ');
          accountNo = parts[1] || userAccountNumber;
          bankName = 'MoniPay Network';
          fee = 0;
        } else {
          // generic outbound e.g. Uber Technologies, Yonkers Groceries
          txType = 'Withdrawal';
          senderName = profileName;
          receiverName = tx.title;
          bankName = 'MoniCard Terminal';
          accountNo = userAccountNumber;
          fee = 0;
        }
      }
    }

    const resolvedTs = resolveTxTimestampMs(tx, getSimulatedTime(), 0);
    const formattedDateTime = formatOPayDateTime(resolvedTs);

    const txDetails = {
      id: tx.id,
      type: txType,
      amount: tx.amount,
      timeStr: formattedDateTime,
      refId,
      fee,
      senderName,
      receiverName,
      bankName,
      accountNo,
      processingStatus: tx.processingStatus || ('Successful' as const)
    };

    setReceiptReturnScreen(fromScreen || (currentScreen === 'history' ? 'history' : 'dashboard'));
    setActiveReceipt(txDetails);
    setCurrentScreen('receipt');
  };

  // Switch Theme Specific styling colors
  const styleBg = monipayTheme === 'dark' ? 'bg-[#121212] text-white' : 'bg-[#FAFAFB] text-zinc-900';
  const styleCard = monipayTheme === 'dark' ? 'bg-[#1E1E1E] border border-zinc-800 text-white' : 'bg-white border border-zinc-150 text-zinc-900 shadow-xs';
  const styleSub = monipayTheme === 'dark' ? 'text-zinc-400' : 'text-zinc-500';

  // Quick Action Handlers
  const handleProceedTransfer = () => {
    const amt = parseFloat(transferAmount);
    const cleanedAcct = transferTargetAcct.trim();
    const isValidAcctLen = cleanedAcct.length === 10 || cleanedAcct.length === 6;
    if (!cleanedAcct || !isValidAcctLen) {
      return;
    }
    if (isNaN(amt) || amt <= 0) {
      alert("Please enter a valid positive transfer amount.");
      return;
    }
    
    // Calculate 2% transaction fee on transfers of 10,000 naira and above only
    const fee = amt >= 10000 ? amt * 0.02 : 0;
    const totalDeduction = amt + fee;

    if (totalDeduction > availableBalance) {
      alert(`Insufficient balance to perform this transfer. Total deduction including 2% fee is ${formatNaira(totalDeduction)} (Fee: ${formatNaira(fee)}).`);
      return;
    }

    // Intercept with a 4-second processing timer
    setIsProcessingTransaction(true);

    setTimeout(() => {
      // Deduct transfer amount and transaction fee atomically from persisted balance
      const finalRecipient = customRecipientName || resolvedName || "Beneficiary";
      const persistedBalRaw = localStorage.getItem('monipay_balance');
      const baseBal =
        persistedBalRaw !== null && Number.isFinite(parseFloat(persistedBalRaw))
          ? parseFloat(persistedBalRaw)
          : availableBalance;
      const nextBalance = Math.max(0, baseBal - totalDeduction);
      try {
        localStorage.setItem('monipay_balance', nextBalance.toString());
      } catch {
        // ignore storage quota errors
      }
      setAvailableBalance(nextBalance);

      // Random unique Reference ID
      const txNo = 'MP-' + Math.floor(100000 + Math.random() * 900000) + '-' + Math.floor(100000000 + Math.random() * 900000000);

      // Format current simulated time using OPay timestamp format
      const txNowMs = getSimulatedTime();
      const timeFormat = formatOPayDateTime(txNowMs);

      const resolvedBankName = transferBank === 'Other' ? (customTransferBank || 'Other Bank') : transferBank;

      const txDetails = {
        id: 'tx_out_' + txNowMs + '_' + Math.floor(Math.random() * 999),
        type: 'Send' as const,
        amount: amt,
        timeStr: timeFormat,
        refId: txNo,
        fee,
        senderName: profileName,
        receiverName: finalRecipient,
        bankName: resolvedBankName,
        accountNo: transferTargetAcct,
        processingStatus: 'Successful' as const
      };

      // Log outbound transaction
      const newTx: Transaction = {
        id: txDetails.id,
        type: 'outbound',
        title: `Transfer to ${finalRecipient}`,
        subtitle: `${resolvedBankName} • ${transferTargetAcct}`,
        amount: amt,
        timestampMs: txNowMs,
        timeStr: timeFormat,
        timestampStr: timeFormat,
        category: inferTxCategory({
          type: 'outbound',
          title: `Transfer to ${finalRecipient}`,
          subtitle: `${resolvedBankName} • ${transferTargetAcct}`,
          receiverName: finalRecipient,
        }),
        txType: 'Send',
        refId: txNo,
        fee,
        senderName: profileName,
        receiverName: finalRecipient,
        bankName: resolvedBankName,
        accountNo: transferTargetAcct,
        processingStatus: 'Successful'
      };

      // Merge with latest persisted ledger so external updates and this transfer are never lost
      let latestStored: Transaction[] = transactions;
      try {
        const rawStored = localStorage.getItem('monipay_transactions');
        if (rawStored) {
          const parsed = JSON.parse(rawStored);
          if (Array.isArray(parsed)) latestStored = parsed;
        }
      } catch {
        // fallback to in-memory state
      }
      const updatedLedger = [newTx, ...latestStored.filter((t) => t && t.id !== newTx.id)];
      try {
        localStorage.setItem('monipay_transactions', JSON.stringify(updatedLedger));
      } catch {
        // ignore storage errors
      }
      setTransactions(updatedLedger);
      setTimeout(() => {
        window.dispatchEvent(new Event('monipay_external_update'));
      }, 60);
      setReceiptReturnScreen('dashboard');
      setActiveReceipt(txDetails);
      addLog(`MoniPay: Transferred ₦${amt} (Fee: ₦${fee}) to ${finalRecipient}`);

      // Complete pending Vnumbers virtual number purchase if matched
      const vnumDone = completeVnumbersPayment(transferTargetAcct, amt);
      if (vnumDone.ok && vnumDone.newNumber && vnumDone.session) {
        setSecondaryDevicePhone(vnumDone.newNumber, vnumDone.session.countryName);
        addLog(`Vnumbers: Purchased ${vnumDone.session.countryName} number ${vnumDone.newNumber}`);
      }

      // Mark pending Card Cosmic Paystack checkout paid if matched
      if (markCardCosmicCheckoutPaid(transferTargetAcct, amt, txDetails.id)) {
        onTriggerNotification('Card Cosmic Payment Detected', `Return to Card Cosmic to claim your e-code.`);
        addLog(`Card Cosmic: Payment of ₦${amt.toLocaleString()} confirmed to ${CARDCOSMIC_ACCOUNT_NAME} (${CARDCOSMIC_BANK_NAME}).`);
      }

      // Dispatch mail notification for Transfer
      window.dispatchEvent(new CustomEvent('send_virtual_mail', {
        detail: {
          sender: 'MoniPay Alerts',
          subject: 'Debit Alert: Transfer Completed',
          preview: `₦${amt.toLocaleString()} successfully transferred to ${finalRecipient}.`,
          body: `Hello Edward,\n\nWe wish to inform you that a debit transaction occurred on your account.\n\nTransaction Details:\n- Ref ID: ${txNo}\n- Recipient Name: ${finalRecipient}\n- Recipient Account: ${transferTargetAcct} (${resolvedBankName})\n- Amount: ₦${amt.toLocaleString()}\n- Transaction Fee: ₦${fee.toLocaleString()}\n- Timestamp: ${timeFormat}\n\nIf you did not authorize this, please freeze your card instantly in Settings.\n\nThank you for choosing MoniPay,\nLedger Operations Centre`
        }
      }));

      // Handle custom Shopit checkout / listing upload hook
      if (pendingPayment) {
        if (pendingPayment.isProductUpload && pendingPayment.pendingProduct) {
          createShopitProductInIDB(pendingPayment.pendingProduct).catch(console.error);
          onTriggerNotification("Shopit Admin", `Published product "${pendingPayment.pendingProduct.name}" to catalog.`);
          addLog(`Shopit Admin: Registered product ${pendingPayment.pendingProduct.name}.`);
        } else if (pendingPayment.items && pendingPayment.items.length > 0) {
          buyShopitProductsInIDB(pendingPayment.items).catch(console.error);

          localStorage.setItem('shopit_cart', JSON.stringify([]));
          
          const existingInventoryStr = localStorage.getItem('storage_inventory') || '[]';
          let existingInventory: any[] = [];
          try {
            existingInventory = JSON.parse(existingInventoryStr);
          } catch (e) {}

          const boughtItems = buildStorageItemsFromCart(
            pendingPayment.items,
            'NGN',
            systemTime.getTime()
          );

          const updatedInventory = [...boughtItems, ...existingInventory];
          try {
            localStorage.setItem('storage_inventory', JSON.stringify(updatedInventory));
          } catch {
            // ignore quota error
          }
          void setHeavyItem('storage_inventory', updatedInventory).catch(() => {});

          onTriggerNotification("Shopit Store", `Pay Complete! Checked out ${boughtItems.length} items. Added to Storage inventory!`);
          addLog(`Shopit: Checkout complete! Pushed items to Storage Inventory.`);
        }

        if (setPendingPayment) {
          setPendingPayment(null);
        }
        localStorage.removeItem('ios_pending_payment');

        // Dispatch events so components reload
        window.dispatchEvent(new Event('shopit_cart_updated'));
        window.dispatchEvent(new Event('storage_inventory_updated'));
      }
      
      // If sending to a real KASH 10-digit account, credit their KASH NGN balance in cloud + trigger KASH email
      if (
        matchedKashRecipient &&
        matchedKashRecipient.accountNumber === cleanedAcct
      ) {
        void creditKashFromExternal({
          recipientUsername: matchedKashRecipient.username,
          currency: 'ngn',
          amount: amt,
          channel: 'MoniPay',
          senderDisplayName: profileName,
          refId: txNo,
        });
      }

      // Clear inputs
      setTransferTargetAcct('');
      setTransferAmount('');
      setTransferBank('MoniBank');
      setCustomTransferBank('');
      setResolvedName('');
      setMatchedKashRecipient(null);
      setIsProcessingTransaction(false);
      setCurrentScreen('receipt');
    }, 4000);
  };

  const handleProceedAddMoney = () => {
    const amt = parseFloat(inboundAmount);
    const sender = inboundSender.trim();
    const acct = inboundAcct.trim();
    const srcBank = inboundBank === 'Other' ? customInboundBank.trim() : inboundBank;

    if (isNaN(amt) || amt <= 0) {
      alert("Please enter a valid positive amount.");
      return;
    }
    if (!acct) {
      alert("Please enter the sender's account number.");
      return;
    }
    if (!sender) {
      alert("Please enter the sender's name.");
      return;
    }
    if (!srcBank) {
      alert("Please enter the custom bank name.");
      return;
    }

    const resolvedAmt = amt;
    const initNowMs = getSimulatedTime();
    const initTimeStr = formatOPayDateTime(initNowMs);
    const txNo = 'MP-' + Math.floor(100000 + Math.random() * 900000) + '-' + Math.floor(100000000 + Math.random() * 900000000);
    const txId = 'tx_in_' + initNowMs + '_' + Math.floor(Math.random() * 999);

    // Close form and return to dashboard, immediately showing the Receipt modal in Pending state
    setCurrentScreen('dashboard');
    setReceiveTxStatus('Pending');
    setReceiveReceiptModal({
      id: txId,
      type: 'Receive',
      amount: resolvedAmt,
      timeStr: initTimeStr,
      refId: txNo,
      fee: 0,
      senderName: sender,
      receiverName: profileName,
      bankName: srcBank,
      accountNo: acct,
      processingStatus: 'Pending'
    });

    // Clear form fields
    setInboundSender('');
    setInboundAcct('');
    setInboundAmount('');
    setCustomInboundBank('');
    setInboundBank('Access Bank');

    // Processing timer for exactly 5 seconds
    setTimeout(() => {
      // Add amount to MoniPay available balance in localStorage & state
      setAvailableBalance(prev => {
        const nextBal = prev + resolvedAmt;
        localStorage.setItem('monipay_balance', nextBal.toString());
        return nextBal;
      });

      const currentNowMs = getSimulatedTime();
      const currentSysTime = new Date(currentNowMs);
      const timeOnly = currentSysTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const timeStr = formatOPayDateTime(currentNowMs);

      const newTx: Transaction = {
        id: txId,
        type: 'inbound',
        title: `Transfer from ${sender}`,
        subtitle: `${srcBank} • ${acct}`,
        amount: resolvedAmt,
        timestampMs: currentNowMs,
        timeStr,
        timestampStr: timeStr,
        category: 'Deposits',
        txType: 'Receive',
        refId: txNo,
        fee: 0,
        senderName: sender,
        receiverName: profileName,
        bankName: srcBank,
        accountNo: acct,
        processingStatus: 'Successful'
      };

      let latestReceiveStored: Transaction[] = transactions;
      try {
        const rawStored = localStorage.getItem('monipay_transactions');
        if (rawStored) {
          const parsed = JSON.parse(rawStored);
          if (Array.isArray(parsed)) latestReceiveStored = parsed;
        }
      } catch {
        // fallback to in-memory state
      }
      const updatedReceiveLedger = [newTx, ...latestReceiveStored.filter((t) => t && t.id !== newTx.id)];
      try {
        localStorage.setItem('monipay_transactions', JSON.stringify(updatedReceiveLedger));
      } catch {
        // ignore storage errors
      }
      setTransactions(updatedReceiveLedger);

      // Immediately update status UI to Successful
      setReceiveTxStatus('Successful');
      setReceiveReceiptModal(prev =>
        prev && prev.id === txId
          ? { ...prev, timeStr, processingStatus: 'Successful' }
          : prev
      );
      addLog(`MoniPay: Received ₦${resolvedAmt.toLocaleString()} from ${sender}`);

      const emailSubject = '🟢 Credit Alert: Funds Received';
      const emailBody = `Hello ${profileName},\n\nYour MoniPay account has been successfully credited with funds from ${sender}.\n\nTransaction Details:\n- Ref ID: ${txNo}\n- Sender Name: ${sender}\n- Sender Account: ${acct} (${srcBank})\n- Amount Received: ₦${resolvedAmt.toLocaleString()}\n- Transaction Fee: Free\n- Timestamp: ${timeStr}\n\nYour available balance has been updated in your app. \n\nThank you for choosing MoniPay,\nLedger Operations Centre`;
      const emailPreview = `Your MoniPay account has been credited with ₦${resolvedAmt.toLocaleString()} from ${sender}.`;

      const gmailEntry = {
        id: 'mp_credit_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        sender: 'MoniPay Alerts',
        senderEmail: 'alerts@monipay.network',
        toName: profileName,
        toEmail: `${profileName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
        subject: emailSubject,
        preview: emailPreview,
        body: emailBody,
        time: timeOnly,
        timestamp: currentSysTime.toISOString(),
        read: false
      };

      try {
        const existingStr = localStorage.getItem('gmailInbox');
        const existing = existingStr ? JSON.parse(existingStr) : [];
        const updated = Array.isArray(existing) ? [gmailEntry, ...existing] : [gmailEntry];
        localStorage.setItem('gmailInbox', JSON.stringify(updated));
      } catch (e) {
        localStorage.setItem('gmailInbox', JSON.stringify([gmailEntry]));
      }

      // Dispatch mail notification for Received Payment
      window.dispatchEvent(new CustomEvent('send_virtual_mail', {
        detail: {
          sender: 'MoniPay Alerts',
          senderEmail: 'alerts@monipay.network',
          toName: profileName,
          toEmail: gmailEntry.toEmail,
          subject: emailSubject,
          preview: emailPreview,
          body: emailBody
        }
      }));

      // DRIVER FOR DYNAMIC ISLAND BANNER BLOCK NOTIFICATION
      onTriggerNotification("MoniPay", `${sender} sent you ₦${resolvedAmt.toLocaleString()}`);
    }, 5000);
  };

  // Advanced settings requests
  const handleRequestNewAccount = () => {
    if (availableBalance < 1000) {
      alert("Insufficient balance. Preparing a new account costs ₦1,000.");
      return;
    }
    // Deduct instant cost
    setAvailableBalance(prev => prev - 1000);
    
    // Add transaction log
    const nowMs = getSimulatedTime();
    const formatted = formatOPayDateTime(nowMs);
    const refId = 'MP-' + Math.floor(100000 + Math.random() * 900000) + '-' + Math.floor(100000000 + Math.random() * 900000000);
    const feeTx: Transaction = {
      id: 'fee_acct_' + nowMs,
      type: 'outbound',
      title: 'MoniPay Account Migration Fee',
      subtitle: 'System administrative charge',
      amount: 1000,
      timestampMs: nowMs,
      timeStr: formatted,
      timestampStr: formatted,
      category: 'Subscriptions/Ads',
      txType: 'Withdrawal',
      refId,
      fee: 0,
      senderName: profileName,
      receiverName: 'MoniPay Operations',
      bankName: 'MoniPay Network',
      accountNo: userAccountNumber,
      processingStatus: 'Successful'
    };
    setTransactions(prev => [feeTx, ...prev]);

    // Start strict 10-second silent countdown in UI
    setIsGeneratingAccount(true);
    setAccountCountdown(10);
    addLog(`MoniPay: Account change requested. Cost ₦1,000. Under validation...`);
  };

  const handleRequestNewCard = () => {
    if (availableBalance < 5000) {
      showToast("Insufficient balance. Card replacement costs ₦5,000.");
      return;
    }
    // Deduct instantly
    setAvailableBalance(prev => prev - 5000);

    // Add transaction log
    const nowMs = getSimulatedTime();
    const formatted = formatOPayDateTime(nowMs);
    const refId = 'MP-' + Math.floor(100000 + Math.random() * 900000) + '-' + Math.floor(100000000 + Math.random() * 900000000);
    const cardTx: Transaction = {
      id: 'fee_card_' + nowMs,
      type: 'outbound',
      title: 'Virtual Card Replacement Fee',
      subtitle: 'New Visa card generation cost',
      amount: 5000,
      timestampMs: nowMs,
      timeStr: formatted,
      timestampStr: formatted,
      category: 'Subscriptions/Ads',
      txType: 'Withdrawal',
      refId,
      fee: 0,
      senderName: profileName,
      receiverName: 'Visa Card Issuer',
      bankName: 'MoniCard Terminal',
      accountNo: userAccountNumber,
      processingStatus: 'Successful'
    };
    setTransactions(prev => [cardTx, ...prev]);

    // Instantly generate new values
    let freshCard = '4352 ';
    for (let i = 0; i < 3; i++) {
      freshCard += Math.floor(1000 + Math.random() * 9000).toString() + (i < 2 ? ' ' : '');
    }
    const freshCvv = Math.floor(100 + Math.random() * 900).toString();
    
    setCardNo(freshCard);
    setCardCvv(freshCvv);
    addLog("MoniPay: Instant Virtual Visa renewal processed. Bill ₦5,000.");
    onTriggerNotification("MoniPay", "Your new virtual Visa Card has been generated instantly!");
    showToast("New Virtual Visa generated!");
  };

  // Mask helper for account numbers
  const maskAccountNumber = (acct: string) => {
    if (!acct) return "N/A";
    const clean = acct.replace(/\s+/g, '');
    if (clean.length >= 8) {
      return clean.slice(0, 4) + '****' + clean.slice(-4);
    }
    return clean;
  };

  // Canvas builder to draw high fidelity receipts and trigger immediate local download
  const downloadReceiptAsImage = (receipt: any) => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background white (standard for receipt paper prints)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 600, 760);

    // Beautiful slate border
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 580, 740);

    // Brand icon / symbol (₦ inside a green circle)
    ctx.fillStyle = '#00C37A';
    ctx.beginPath();
    ctx.arc(300, 60, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₦', 300, 60);

    // App name brand label
    ctx.fillStyle = '#09090B';
    ctx.font = '900 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('MONIPAY', 300, 100);

    // Title label
    ctx.fillStyle = '#71717A';
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('TRANSACTION RECEIPT', 300, 120);

    // Dotted divide line
    ctx.strokeStyle = '#D4D4D8';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(40, 140);
    ctx.lineTo(560, 140);
    ctx.stroke();
    ctx.setLineDash([]); // Reset dashed state

    // Successful badge block
    const statusLabel = (receipt.processingStatus || 'Successful').toUpperCase();
    ctx.fillStyle = statusLabel === 'PENDING' ? '#FEF3C7' : '#ECFDF5';
    ctx.beginPath();
    const badgeW = 100;
    const badgeH = 22;
    const badgeX = 300 - badgeW / 2;
    const badgeY = 155;
    // Drawing a simple rounded rect manually
    ctx.roundRect ? ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 11) : ctx.rect(badgeX, badgeY, badgeW, badgeH);
    ctx.fill();

    ctx.fillStyle = statusLabel === 'PENDING' ? '#D97706' : '#059669';
    ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(statusLabel, 300, 166);

    // Giant amount display
    ctx.fillStyle = '#00C37A';
    ctx.font = '900 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    const amountVal = formatNaira(receipt.amount);
    ctx.fillText(amountVal, 300, 215);

    // Prepare table lines
    const rows = [
      { label: 'TRANSACTION TYPE', value: receipt.type },
      { label: 'AMOUNT', value: amountVal },
      { label: 'DATE & TIME', value: receipt.timeStr },
      { label: 'REFERENCE ID', value: receipt.refId },
      { label: 'TRANSACTION FEE', value: receipt.fee > 0 ? formatNaira(receipt.fee) : 'Free' },
      { label: 'SENDER NAME', value: receipt.senderName || profileName },
      { label: 'RECEIVER NAME', value: receipt.receiverName || 'MoniPay User' },
      { label: 'SENDER BANK', value: receipt.bankName || 'MoniBank' },
      { label: 'SENDER ACCOUNT', value: receipt.type === 'Receive' ? (receipt.accountNo || 'N/A') : maskAccountNumber(receipt.accountNo || '') },
      { label: 'PROCESSING STATUS', value: receipt.processingStatus || 'Successful' }
    ];

    if (receipt.type === 'Send') {
      rows.push(
        { label: 'DESTINATION BANK', value: receipt.bankName || 'Other Bank' },
        { label: 'BENEFICIARY NAME', value: receipt.receiverName }
      );
    }

    // Iterate and draw key-value pairs
    let currentY = 265;
    ctx.textAlign = 'left';
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

    rows.forEach(row => {
      // Draw label in soft slate
      ctx.fillStyle = '#71717A';
      ctx.fillText(row.label, 50, currentY);

      // Draw value in heavy charcoal
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'right';
      ctx.fillText(row.value, 550, currentY);
      ctx.textAlign = 'left'; // Reset back to left

      // Soft row divider line
      ctx.strokeStyle = '#F4F4F5';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(50, currentY + 10);
      ctx.lineTo(550, currentY + 10);
      ctx.stroke();

      currentY += 30;
    });

    // Disclaimer footer
    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Thank you for choosing MoniPay.', 300, 710);
    ctx.fillText('Secure Ledger Operations • support@monipay.network', 300, 725);

    // Instigate direct download trigger
    const link = document.createElement('a');
    link.download = `monipay-receipt-${receipt.refId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    addLog(`MoniPay: Downloaded receipt PNG for Ref ID ${receipt.refId}`);
  };

  // High fidelity printable PDF engine inside sandbox
  const printReceiptPDF = (receipt: any) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) return;

    const receiptHtml = `
      <html>
        <head>
          <title>MoniPay Receipt - ${receipt.refId}</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              padding: 40px;
              color: #1f2937;
              background: #fff;
              font-size: 14px;
            }
            .receipt-card {
              max-width: 500px;
              margin: 0 auto;
              border: 1px solid #e5e7eb;
              border-radius: 20px;
              padding: 30px;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            }
            .header {
              text-align: center;
              margin-bottom: 25px;
            }
            .logo-circle {
              width: 44px;
              height: 44px;
              background-color: #00C37A;
              color: white;
              border-radius: 50%;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              font-weight: 900;
              font-size: 20px;
              margin: 0 auto 10px auto;
            }
            .brand {
              font-weight: 900;
              font-size: 18px;
              letter-spacing: -0.025em;
              margin: 0;
            }
            .title {
              font-size: 11px;
              font-weight: 700;
              color: #6b7280;
              letter-spacing: 0.15em;
              margin: 5px 0 0 0;
            }
            .status-badge {
              display: inline-block;
              background: ${receipt.processingStatus === 'Pending' ? '#fffbeb' : '#ecfdf5'};
              color: ${receipt.processingStatus === 'Pending' ? '#d97706' : '#059669'};
              font-weight: 800;
              font-size: 10px;
              padding: 4px 12px;
              border-radius: 12px;
              margin: 15px 0;
              letter-spacing: 0.05em;
            }
            .amount {
              font-size: 28px;
              font-weight: 900;
              color: #00C37A;
              margin: 5px 0 20px 0;
            }
            .divider {
              border-top: 1px dashed #d1d5db;
              margin: 20px 0;
            }
            .row {
              display: flex;
              justify-content: space-between;
              padding: 8px 0;
              border-bottom: 1px solid #f3f4f6;
            }
            .label {
              color: #6b7280;
              font-weight: 600;
              font-size: 11px;
            }
            .value {
              font-weight: 700;
              color: #111827;
              font-size: 12px;
            }
            .footer {
              text-align: center;
              color: #9ca3af;
              font-size: 10px;
              margin-top: 30px;
              line-height: 1.5;
            }
          </style>
        </head>
        <body>
          <div class="receipt-card">
            <div class="header">
              <div class="logo-circle">₦</div>
              <h2 class="brand">MONIPAY</h2>
              <p class="title">TRANSACTION RECEIPT</p>
              <div class="status-badge">${(receipt.processingStatus || 'Successful').toUpperCase()}</div>
              <div class="amount">${formatNaira(receipt.amount)}</div>
            </div>
            
            <div class="row">
              <span class="label">TRANSACTION TYPE</span>
              <span class="value">${receipt.type}</span>
            </div>
            <div class="row">
              <span class="label">DATE & TIME</span>
              <span class="value">${receipt.timeStr}</span>
            </div>
            <div class="row">
              <span class="label">REFERENCE ID</span>
              <span class="value">${receipt.refId}</span>
            </div>
            <div class="row">
              <span class="label">TRANSACTION FEE</span>
              <span class="value">${formatNaira(receipt.fee || 0)}</span>
            </div>
            <div class="row">
              <span class="label">SENDER NAME</span>
              <span class="value">${receipt.senderName || 'Edward Azubuike'}</span>
            </div>
            <div class="row">
              <span class="label">RECEIVER NAME</span>
              <span class="value">${receipt.receiverName || 'MoniPay User'}</span>
            </div>
            <div class="row">
              <span class="label">${receipt.type === 'Receive' ? 'SENDER BANK' : 'BANK NAME'}</span>
              <span class="value">${receipt.bankName || 'MoniBank'}</span>
            </div>
            <div class="row">
              <span class="label">${receipt.type === 'Receive' ? 'SENDER ACCOUNT' : 'ACCOUNT NUMBER'}</span>
              <span class="value">${receipt.type === 'Receive' ? (receipt.accountNo || 'N/A') : maskAccountNumber(receipt.accountNo || '')}</span>
            </div>
            ${receipt.type === 'Receive' ? `
            <div class="row">
              <span class="label">PROCESSING STATUS</span>
              <span class="value">${receipt.processingStatus || 'Successful'}</span>
            </div>
            ` : ''}
            ${receipt.type === 'Send' ? `
            <div class="row">
              <span class="label">DESTINATION BANK</span>
              <span class="value">${receipt.bankName || 'Other Bank'}</span>
            </div>
            <div class="row">
              <span class="label">BENEFICIARY NAME</span>
              <span class="value">${receipt.receiverName}</span>
            </div>
            <div class="row">
              <span class="label">PROCESSING STATUS</span>
              <span class="value">${receipt.processingStatus || 'Successful'}</span>
            </div>
            ` : ''}

            <div class="divider"></div>

            <div class="footer">
              Thank you for choosing MoniPay.<br>
              Secure Ledger System • support@monipay.network
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() {
                window.parent.postMessage('close_print_iframe', '*');
              }, 1000);
            }
          </script>
        </body>
      </html>
    `;

    doc.open();
    doc.write(receiptHtml);
    doc.close();

    const listener = (event: MessageEvent) => {
      if (event.data === 'close_print_iframe') {
        try {
          document.body.removeChild(iframe);
        } catch (e) {}
        window.removeEventListener('message', listener);
      }
    };
    window.addEventListener('message', listener);
    addLog(`MoniPay: Triggered print PDF for Ref ID ${receipt.refId}`);
  };

  // Share Receipt summary builder supporting file and text API with clipboard backups
  const handleShareReceipt = (receipt: any) => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 600, 760);

    // Draw border
    ctx.strokeStyle = '#E4E4E7';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 580, 740);

    // Draw branding icon
    ctx.fillStyle = '#00C37A';
    ctx.beginPath();
    ctx.arc(300, 60, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₦', 300, 60);

    ctx.fillStyle = '#09090B';
    ctx.font = '900 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('MONIPAY', 300, 100);

    ctx.fillStyle = '#71717A';
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('TRANSACTION RECEIPT', 300, 120);

    // Dotted divide line
    ctx.strokeStyle = '#D4D4D8';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(40, 140);
    ctx.lineTo(560, 140);
    ctx.stroke();
    ctx.setLineDash([]);

    // Success badge
    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(250, 155, 100, 22, 11) : ctx.rect(250, 155, 100, 22);
    ctx.fill();

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText('SUCCESSFUL', 300, 166);

    // Amount
    ctx.fillStyle = '#00C37A';
    ctx.font = '900 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(formatNaira(receipt.amount), 300, 215);

    // Rows
    const rows = [
      { label: 'TRANSACTION TYPE', value: receipt.type },
      { label: 'DATE & TIME', value: receipt.timeStr },
      { label: 'REFERENCE ID', value: receipt.refId },
      { label: 'TRANSACTION FEE', value: formatNaira(receipt.fee || 0) },
      { label: 'SENDER NAME', value: receipt.senderName || profileName },
      { label: 'RECEIVER NAME', value: receipt.receiverName || 'MoniPay User' },
      { label: 'BANK NAME', value: receipt.bankName || 'MoniBank' },
      { label: 'ACCOUNT NUMBER', value: maskAccountNumber(receipt.accountNo || '') }
    ];

    let currentY = 265;
    ctx.textAlign = 'left';
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

    rows.forEach(row => {
      ctx.fillStyle = '#71717A';
      ctx.fillText(row.label, 50, currentY);
      ctx.fillStyle = '#09090B';
      ctx.textAlign = 'right';
      ctx.fillText(row.value, 550, currentY);
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#F4F4F5';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(50, currentY + 10);
      ctx.lineTo(550, currentY + 10);
      ctx.stroke();
      currentY += 30;
    });

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Thank you for choosing MoniPay.', 300, 710);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `monipay-receipt-${receipt.refId}.png`, { type: 'image/png' });

      // If sharing image file is supported natively
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'MoniPay Transaction Receipt',
            text: `Receipt for transaction ${receipt.refId} (${formatNaira(receipt.amount)})`
          });
          addLog(`MoniPay: Shared receipt PNG via system share sheet`);
          return;
        } catch (err) {
          console.log('Error sharing receipt file:', err);
        }
      }

      // If standard share text is supported natively
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'MoniPay Transaction Receipt',
            text: `🧾 MoniPay Transaction Receipt\nRef: ${receipt.refId}\nType: ${receipt.type}\nAmount: ${formatNaira(receipt.amount)}\nFee: ${formatNaira(receipt.fee || 0)}\nDate: ${receipt.timeStr}\nStatus: Successful`
          });
          addLog(`MoniPay: Shared receipt text via system share sheet`);
          return;
        } catch (err) {
          console.log('Error sharing receipt text:', err);
        }
      }

      // Clipboard fallback
      const summaryText = `🧾 MONIPAY TRANSACTION RECEIPT\n---------------------------\nStatus: Successful\nType: ${receipt.type}\nAmount: ${formatNaira(receipt.amount)}\nRef: ${receipt.refId}\nFee: ${formatNaira(receipt.fee || 0)}\nDate: ${receipt.timeStr}\nSender: ${receipt.senderName || profileName}\nReceiver: ${receipt.receiverName || 'MoniPay User'}\nAccount: ${maskAccountNumber(receipt.accountNo || '')}`;
      navigator.clipboard.writeText(summaryText);
      setCopiedText('Receipt Summary');
      setTimeout(() => setCopiedText(''), 2000);
      alert('System share sheet is not supported in this browser. We have copied a structured receipt summary to your clipboard and triggered a direct image download of the receipt card!');
      
      const link = document.createElement('a');
      link.download = `monipay-receipt-${receipt.refId}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    }, 'image/png');
  };

  // Copy helper
  const handleCopyClipboard = (text: string, label: string = 'Reference ID') => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(''), 2000);
  };

  // Derived OPay-style transactions preserving newest-first ledger insertion order
  // (so newly completed transfers always appear first even if simulated time was shifted earlier)
  const sortedNormalizedTransactions = useMemo(() => {
    const nowMs = getSimulatedTime();
    return normalizeTransactionsList(transactions, nowMs);
  }, [transactions]);

  // All available months from history for month selector dropdown
  const availableMonths = useMemo(() => {
    const map = new Map<string, string>();
    for (const tx of sortedNormalizedTransactions) {
      const ts = tx.timestampMs || getSimulatedTime();
      const key = formatOPayMonthKey(ts);
      if (!map.has(key)) {
        map.set(key, formatOPayMonthLabel(ts));
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [sortedNormalizedTransactions]);

  // Filtered transactions for OPay History Page
  const filteredHistoryTransactions = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return sortedNormalizedTransactions.filter((tx) => {
      const cat = inferTxCategory(tx);
      if (selectedTypeFilter !== 'All' && cat !== selectedTypeFilter) return false;
      const status = tx.processingStatus || 'Successful';
      if (selectedStatusFilter !== 'All' && status !== selectedStatusFilter) return false;
      if (selectedDirectionFilter !== 'all' && tx.type !== selectedDirectionFilter) return false;
      if (selectedMonthKey !== 'ALL') {
        const key = formatOPayMonthKey(tx.timestampMs || getSimulatedTime());
        if (key !== selectedMonthKey) return false;
      }
      if (q) {
        const hay = `${tx.title} ${tx.subtitle} ${tx.receiverName || ''} ${tx.senderName || ''} ${tx.refId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    sortedNormalizedTransactions,
    selectedTypeFilter,
    selectedStatusFilter,
    selectedDirectionFilter,
    selectedMonthKey,
    historySearch,
  ]);

  // Group filtered transactions by Month & Year with exact In/Out totals
  const monthlyTransactionGroups = useMemo(() => {
    const groupMap = new Map<
      string,
      {
        monthKey: string;
        monthLabel: string;
        totalIn: number;
        totalOut: number;
        items: Transaction[];
      }
    >();

    for (const tx of filteredHistoryTransactions) {
      const ts = tx.timestampMs || getSimulatedTime();
      const monthKey = formatOPayMonthKey(ts);
      const monthLabel = formatOPayMonthLabel(ts);
      let group = groupMap.get(monthKey);
      if (!group) {
        group = { monthKey, monthLabel, totalIn: 0, totalOut: 0, items: [] };
        groupMap.set(monthKey, group);
      }
      if (tx.type === 'inbound') {
        group.totalIn += Number(tx.amount) || 0;
      } else {
        group.totalOut += Number(tx.amount) || 0;
      }
      group.items.push(tx);
    }

    return Array.from(groupMap.values());
  }, [filteredHistoryTransactions]);

  // Export filtered transactions statement (PDF via jsPDF or CSV fallback)
  const handleDownloadStatement = () => {
    const rows = filteredHistoryTransactions;
    if (rows.length === 0) {
      showToast('No transactions to export');
      return;
    }

    const totalIn = rows.filter((t) => t.type === 'inbound').reduce((sum, t) => sum + t.amount, 0);
    const totalOut = rows.filter((t) => t.type === 'outbound').reduce((sum, t) => sum + t.amount, 0);

    try {
      const jsPDFCtor = (window as any)?.jspdf?.jsPDF;
      if (jsPDFCtor) {
        const doc = new jsPDFCtor();
        doc.setFontSize(16);
        doc.setTextColor(0, 195, 122);
        doc.text('MONIPAY ACCOUNT STATEMENT', 14, 18);
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        doc.text(`Account Holder: ${profileName}  |  Account No: ${userAccountNumber}`, 14, 25);
        doc.text(`Generated: ${formatOPayDateTime(getSimulatedTime())}  |  Transactions: ${rows.length}`, 14, 30);
        doc.text(`Total In: NGN ${totalIn.toLocaleString('en-US', { minimumFractionDigits: 2 })}   |   Total Out: NGN ${totalOut.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 14, 36);

        let y = 46;
        doc.setFontSize(8.5);
        doc.setTextColor(20, 20, 20);
        rows.slice(0, 35).forEach((tx) => {
          const sign = tx.type === 'inbound' ? '+' : '-';
          const line = `${tx.timeStr}  |  ${tx.title.slice(0, 28)}  |  ${sign}NGN ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}  |  ${tx.processingStatus || 'Successful'}`;
          doc.text(line, 14, y);
          y += 6.5;
          if (y > 280) {
            doc.addPage();
            y = 20;
          }
        });
        doc.save(`MoniPay_Statement_${formatOPayMonthKey(getSimulatedTime())}.pdf`);
        showToast('Statement PDF downloaded');
        addLog(`MoniPay: Downloaded statement PDF (${rows.length} entries)`);
        return;
      }
    } catch {
      // Fallback to CSV below
    }

    const csvHeader = ['Date & Time', 'Title', 'Category', 'Direction', 'Amount (NGN)', 'Status', 'Reference ID'];
    const csvLines = [
      csvHeader.join(','),
      ...rows.map((tx) =>
        [
          `"${tx.timeStr}"`,
          `"${(tx.title || '').replace(/"/g, '""')}"`,
          `"${inferTxCategory(tx)}"`,
          tx.type === 'inbound' ? 'In' : 'Out',
          (tx.type === 'inbound' ? tx.amount : -tx.amount).toFixed(2),
          tx.processingStatus || 'Successful',
          `"${tx.refId || tx.id}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `MoniPay_Statement_${formatOPayMonthKey(getSimulatedTime())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Statement CSV downloaded');
    addLog(`MoniPay: Downloaded statement CSV (${rows.length} entries)`);
  };

  // Helper to render OPay circular icon for a transaction
  const renderOPayTxIcon = (tx: Transaction) => {
    const cat = inferTxCategory(tx);
    if (tx.type === 'inbound') {
      return (
        <div className="w-9 h-9 rounded-full bg-[#00C37A]/14 text-[#00C37A] flex items-center justify-center shrink-0">
          <ArrowDown className="w-4 h-4 stroke-[2.4]" />
        </div>
      );
    }
    if (cat === 'Airtime/Data') {
      return (
        <div className="w-9 h-9 rounded-full bg-sky-500/14 text-sky-400 flex items-center justify-center shrink-0">
          {tx.title.toLowerCase().includes('data') ? (
            <Wifi className="w-4 h-4" />
          ) : (
            <Phone className="w-4 h-4" />
          )}
        </div>
      );
    }
    if (cat === 'Subscriptions/Ads') {
      return (
        <div className="w-9 h-9 rounded-full bg-violet-500/14 text-violet-400 flex items-center justify-center shrink-0">
          <Megaphone className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
          monipayTheme === 'dark'
            ? 'bg-[#00C37A]/12 text-[#00C37A]'
            : 'bg-emerald-50 text-[#00A868]'
        }`}
      >
        <ArrowUp className="w-4 h-4 stroke-[2.4]" />
      </div>
    );
  };

  const latestTx = sortedNormalizedTransactions[0] || null;

  return (
    <div id="monipay_main_wrapper" className={`flex flex-col h-full ${styleBg} font-sans relative select-none`}>
      {/* Toast popup */}
      {(copiedText || statusToast) && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 bg-zinc-900 border border-zinc-700 text-white rounded-full py-1.5 text-center px-4 shadow-lg text-[10px] font-semibold z-[9998] flex items-center gap-1.5 whitespace-nowrap">
          <Check className="w-3.5 h-3.5 text-[#00C37A]" />
          {statusToast ? statusToast : `${copiedText} Copied to Clipboard`}
        </div>
      )}

      {/* Top Banner Header context (hidden on full OPay Transactions screen which uses its own dedicated header) */}
      {currentScreen !== 'history' && (
        <div className="px-5 pt-12 pb-2.5 border-b border-zinc-500/10 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-[#00C37A] text-black font-black flex items-center justify-center text-[10px]">
              ₦
            </div>
            <div>
              <h2 className="text-xs font-black tracking-tight leading-none uppercase">MoniPay</h2>
              <p className="text-[7.5px] uppercase tracking-widest text-[#00C37A] font-bold mt-0.5">Fintech Ultra</p>
            </div>
          </div>

          {/* Header menu selector icons */}
          <div className="flex items-center gap-2">
            {/* Quick theme toggler in top header */}
            <button 
              id="monipay_theme_toggle_header"
              onClick={() => setMonipayTheme(prev => prev === 'dark' ? 'light' : 'dark')}
              className={`p-1.5 rounded-lg ${monipayTheme === 'dark' ? 'bg-[#1E1E1E] border border-zinc-800 hover:bg-zinc-800' : 'bg-white border border-zinc-200 hover:bg-zinc-100'} cursor-pointer text-[#00C37A]`}
              title="Toggle MoniPay Light/Dark mode"
            >
              {monipayTheme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            
            <button 
              id="monipay_cards_screen_btn"
              onClick={() => setCurrentScreen('cards')} 
              className={`p-1.5 rounded-lg ${currentScreen === 'cards' ? 'bg-[#00C37A] text-black' : monipayTheme === 'dark' ? 'bg-[#1E1E1E]' : 'bg-white border border-zinc-200'} cursor-pointer`}
            >
              <CreditCard className="w-3.5 h-3.5" />
            </button>

            <button 
              id="monipay_settings_screen_btn"
              onClick={() => setCurrentScreen('settings')} 
              className={`p-1.5 rounded-lg ${currentScreen === 'settings' ? 'bg-[#00C37A] text-black' : monipayTheme === 'dark' ? 'bg-[#1E1E1E]' : 'bg-white border border-zinc-200'} cursor-pointer`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Screen container body with scroll */}
      <div className={`flex-1 overflow-y-auto ${currentScreen === 'history' ? 'flex flex-col overflow-hidden' : 'px-4 py-3 pb-8'}`}>
        
        {/* VIEW 1: DASHBOARD */}
        {currentScreen === 'dashboard' && (
          <div className="space-y-3.5 animate-fadeIn" id="monipay_screen_dashboard">
            
            {/* Balance container card */}
            <div className={`p-4 rounded-[22px] ${styleCard} relative overflow-hidden flex flex-col justify-between shadow-xs`}>
              <div className="absolute top-[-30%] right-[-10%] w-24 h-24 bg-[#00C37A]/8 rounded-full blur-xl pointer-events-none"></div>
              
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold tracking-wider uppercase opacity-75">Available Balance</span>
                  <button 
                    id="monipay_balance_toggle_eye"
                    onClick={() => setIsBalanceMasked(!isBalanceMasked)}
                    className="p-1 text-[#00C37A] hover:bg-zinc-800/10 rounded cursor-pointer"
                  >
                    {isBalanceMasked ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <button
                  id="monipay_balance_tx_history_link"
                  onClick={() => setCurrentScreen('history')}
                  className="text-[10.5px] font-bold text-[#00C37A] flex items-center gap-0.5 hover:opacity-80 active:scale-95 transition cursor-pointer"
                >
                  Transaction History <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              <div className="my-2.5">
                <h1 className="text-2xl font-black tracking-tight leading-none text-[#00C37A] tabular-nums">
                  {isBalanceMasked ? "••••••" : formatOPayCurrency(availableBalance)}
                </h1>
              </div>

              <div className="flex justify-between items-center border-t pt-2 mt-1 border-zinc-500/10 text-[9.5px]">
                <span className="opacity-70">Acct No: <span className="font-mono font-bold">{userAccountNumber}</span></span>
                {isGeneratingAccount && (
                  <span className="font-semibold text-rose-500 flex items-center gap-1 animate-pulse">
                    <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Provisioning in {accountCountdown}s
                  </span>
                )}
              </div>
            </div>

            {/* OPAY-STYLE RECENT TRANSACTION PREVIEW BAR DIRECTLY UNDER BALANCE CARD */}
            <div
              id="monipay_home_tx_preview_bar"
              className={`rounded-[20px] ${styleCard} overflow-hidden`}
            >
              <div className={`px-3.5 pt-2.5 pb-2 flex items-center justify-between border-b ${
                monipayTheme === 'dark' ? 'border-zinc-800/80' : 'border-zinc-100'
              }`}>
                <span className="text-[10.5px] font-bold opacity-75">Latest Activity</span>
                <button
                  id="monipay_home_transactions_link"
                  onClick={() => setCurrentScreen('history')}
                  className="text-[11px] font-bold text-[#00C37A] flex items-center gap-0.5 hover:opacity-80 active:scale-95 transition cursor-pointer"
                >
                  Transactions <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {latestTx ? (
                <div
                  id={`home_preview_tx_${latestTx.id}`}
                  onClick={() => handleTxClick(latestTx, 'dashboard')}
                  className={`px-3.5 py-2.5 flex items-center justify-between gap-2.5 cursor-pointer transition ${
                    monipayTheme === 'dark' ? 'hover:bg-zinc-800/40 active:bg-zinc-800/70' : 'hover:bg-zinc-50 active:bg-zinc-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderOPayTxIcon(latestTx)}
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold truncate leading-tight">{latestTx.title}</p>
                      <p className={`text-[10px] mt-0.5 tabular-nums ${styleSub}`}>{latestTx.timeStr}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-[12px] font-bold block leading-tight tabular-nums ${
                        latestTx.type === 'inbound'
                          ? 'text-[#00C37A]'
                          : monipayTheme === 'dark'
                            ? 'text-white'
                            : 'text-zinc-900'
                      }`}
                    >
                      {latestTx.type === 'inbound' ? '+' : '-'}{formatOPayCurrency(latestTx.amount)}
                    </span>
                    <span
                      className={`text-[9.5px] font-medium block mt-0.5 ${
                        latestTx.processingStatus === 'Pending'
                          ? 'text-amber-400'
                          : latestTx.processingStatus === 'Failed'
                            ? 'text-rose-500'
                            : 'text-[#00C37A]'
                      }`}
                    >
                      {latestTx.processingStatus || 'Successful'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="px-3.5 py-3 text-[11px] text-zinc-500 text-center">
                  No transactions yet
                </div>
              )}
            </div>

            {/* QUICK ACTIONS UTILITY GRID */}
            <div className="space-y-1.5" id="monipay_actions_section">
              <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-70">Quick Actions</span>
              <div className="grid grid-cols-4 gap-2">
                <button 
                  id="action_transfer_funds"
                  onClick={() => setCurrentScreen('transfer')}
                  className={`p-2.5 rounded-2xl ${styleCard} flex flex-col items-center gap-1 hover:border-[#00C37A] hover:scale-102 transition duration-150 cursor-pointer`}
                >
                  <div className="w-7 h-7 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500">
                    <Send className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black whitespace-nowrap">Transfer</span>
                </button>

                <button 
                  id="action_buy_btc"
                  onClick={() => setBuyBtcOpen(true)}
                  className={`p-2.5 rounded-2xl ${styleCard} flex flex-col items-center gap-1 hover:border-amber-400 hover:scale-102 transition duration-150 cursor-pointer`}
                >
                  <div className="w-7 h-7 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-400">
                    <Bitcoin className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black whitespace-nowrap">Buy BTC</span>
                </button>

                <button 
                  id="action_airtime"
                  onClick={() => {
                    const numberStr = prompt("Enter mobile phone number to top-up airtime:");
                    if (numberStr) {
                      const amountStr = prompt("Enter airtime amount (₦):", "500");
                      const amt = parseFloat(amountStr || '0');
                      if (amt > 0 && availableBalance >= amt) {
                        const nowMs = getSimulatedTime();
                        const formatted = formatOPayDateTime(nowMs);
                        setAvailableBalance(prev => prev - amt);
                        setTransactions(prev => [{
                          id: 'airtime_' + nowMs,
                          type: 'outbound',
                          title: 'Airtime Recharge',
                          subtitle: `Recharge to ${numberStr}`,
                          amount: amt,
                          timestampMs: nowMs,
                          timeStr: formatted,
                          timestampStr: formatted,
                          category: 'Airtime/Data',
                          processingStatus: 'Successful',
                        }, ...prev]);
                        showToast('Airtime recharge successful');
                      } else {
                        showToast('Insufficient balance or invalid amount');
                      }
                    }
                  }}
                  className={`p-2.5 rounded-2xl ${styleCard} flex flex-col items-center gap-1 hover:border-[#00C37A] hover:scale-102 transition duration-150 cursor-pointer`}
                >
                  <div className="w-7 h-7 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black whitespace-nowrap">Airtime</span>
                </button>

                <button 
                  id="action_data"
                  onClick={() => {
                    const numberStr = prompt("Enter mobile phone number to purchase internet data:");
                    if (numberStr) {
                      const cost = 1200;
                      if (availableBalance >= cost) {
                        const nowMs = getSimulatedTime();
                        const formatted = formatOPayDateTime(nowMs);
                        setAvailableBalance(prev => prev - cost);
                        setTransactions(prev => [{
                          id: 'data_' + nowMs,
                          type: 'outbound',
                          title: '1.5GB Data Plan',
                          subtitle: `Data purchase for ${numberStr}`,
                          amount: cost,
                          timestampMs: nowMs,
                          timeStr: formatted,
                          timestampStr: formatted,
                          category: 'Airtime/Data',
                          processingStatus: 'Successful',
                        }, ...prev]);
                        showToast('1.5GB Data Plan activated');
                      } else {
                        showToast('Insufficient available balance');
                      }
                    }
                  }}
                  className={`p-2.5 rounded-2xl ${styleCard} flex flex-col items-center gap-1 hover:border-[#00C37A] hover:scale-102 transition duration-150 cursor-pointer`}
                >
                  <div className="w-7 h-7 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400">
                    <Wallet className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[9px] font-black whitespace-nowrap">Data</span>
                </button>
              </div>
            </div>

            {/* CHRONOLOGICAL "RECENT TRANSACTIONS" LEDGER */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-70">Recent Transactions</span>
                <button
                  id="monipay_recent_all_btn"
                  onClick={() => setCurrentScreen('history')}
                  className="text-[10.5px] font-bold text-[#00C37A] flex items-center gap-0.5 cursor-pointer"
                >
                  See All <ChevronRight className="w-3 h-3" />
                </button>
              </div>
              
              <div
                className={`rounded-[20px] ${styleCard} overflow-hidden divide-y ${
                  monipayTheme === 'dark' ? 'divide-zinc-800/80' : 'divide-zinc-100'
                }`}
                id="monipay_transactions_ledger"
              >
                {sortedNormalizedTransactions.slice(0, 5).map(tx => (
                  <div 
                    id={`ledger_item_${tx.id}`}
                    key={tx.id}
                    onClick={() => handleTxClick(tx, 'dashboard')}
                    className={`px-3.5 py-3 flex justify-between items-center gap-2.5 cursor-pointer transition ${
                      monipayTheme === 'dark' ? 'hover:bg-zinc-800/40 active:bg-zinc-800/70' : 'hover:bg-zinc-50 active:bg-zinc-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {renderOPayTxIcon(tx)}
                      <div className="min-w-0">
                        <h4 className="text-[12px] font-semibold truncate leading-tight">{tx.title}</h4>
                        <p className={`text-[10px] mt-0.5 tabular-nums truncate ${styleSub}`}>{tx.timeStr}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-[12px] font-bold block leading-tight tabular-nums ${
                          tx.type === 'inbound'
                            ? 'text-[#00C37A]'
                            : monipayTheme === 'dark'
                              ? 'text-white'
                              : 'text-zinc-900'
                        }`}
                      >
                        {tx.type === 'inbound' ? '+' : '-'}{formatOPayCurrency(tx.amount)}
                      </span>
                      <span
                        className={`text-[9.5px] font-medium block mt-0.5 ${
                          tx.processingStatus === 'Pending'
                            ? 'text-amber-400'
                            : tx.processingStatus === 'Failed'
                              ? 'text-rose-500'
                              : 'text-[#00C37A]'
                        }`}
                      >
                        {tx.processingStatus || 'Successful'}
                      </span>
                    </div>
                  </div>
                ))}

                {sortedNormalizedTransactions.length === 0 && (
                  <div className="text-center py-6 text-xs text-zinc-500 font-medium">
                    No transactions recorded yet.
                  </div>
                )}
              </div>

              {sortedNormalizedTransactions.length > 0 && (
                <button
                  id="monipay_view_all_transactions_btn"
                  onClick={() => setCurrentScreen('history')}
                  className="w-full py-2.5 mt-1 bg-[#00C37A]/8 border border-[#00C37A]/25 text-[#00C37A] text-[10.5px] font-bold rounded-xl hover:bg-[#00C37A]/15 active:scale-[0.98] transition cursor-pointer flex items-center justify-center gap-1"
                >
                  View All Transactions ({sortedNormalizedTransactions.length}) <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: OUTBOUND TRANSFER */}
        {currentScreen === 'transfer' && (
          <div className="space-y-4 animate-fadeIn" id="monipay_screen_transfer">
            {/* Header / Back */}
            <div className="flex items-center justify-between pb-1">
              <button 
                id="transfer_back_to_dashboard_btn"
                onClick={() => setCurrentScreen('dashboard')}
                className="text-xs font-bold text-[#00C37A] flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="text-[10px] font-black tracking-widest uppercase">Send Instant Funds</span>
              <div className="w-6"></div>
            </div>

            <div className={`p-4 rounded-[24px] ${styleCard} space-y-3`}>
              {/* Target Bank Input */}
              <div className="space-y-1">
                <label className="text-[9.5px] font-bold uppercase opacity-60">Recipient Bank</label>
                <select 
                  id="transfer_bank_select"
                  value={transferBank}
                  onChange={(e) => setTransferBank(e.target.value)}
                  className={`w-full p-2.5 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] ${
                    monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-800 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                >
                  <option value="MoniBank">MoniBank Microfinance</option>
                  <option value="Guaranty Trust Bank">Guaranty Trust Bank (GTB)</option>
                  <option value="Access Bank">Access Bank Plc</option>
                  <option value="Zion Bank">Zion Bank Nigeria</option>
                  <option value="United Bank for Africa">United Bank for Africa (UBA)</option>
                  <option value="Zenith Bank">Zenith Bank Plc</option>
                  <option value="Other">Other</option>
                </select>

                {transferBank === 'Other' && (
                  <input
                    id="transfer_custom_bank_input"
                    type="text"
                    placeholder="Type unlisted bank name"
                    value={customTransferBank}
                    onChange={(e) => setCustomTransferBank(e.target.value)}
                    className={`w-full p-2.5 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] mt-1.5 ${
                      monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-700 text-white' : 'bg-zinc-50 border border-zinc-205 text-zinc-800'
                    }`}
                  />
                )}
              </div>

              {/* 10-digit or 6-digit Merchant Account Number */}
              <div className="space-y-1">
                <label className="text-[9.5px] font-bold uppercase opacity-60">Account Number (10-Digit or 6-Digit Pay)</label>
                <input 
                  id="transfer_target_acct_input"
                  type="text" 
                  maxLength={10}
                  placeholder="e.g. 2049583192 or 992384"
                  value={transferTargetAcct}
                  onChange={(e) => setTransferTargetAcct(e.target.value.replace(/\D/g, ''))}
                  className={`w-full p-2.5 text-xs text-left rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] font-mono ${
                    monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-800 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                />
              </div>

              {/* Account Resolution Loading Spinner */}
              {isResolvingAccount && (
                <div className="p-3 bg-zinc-500/5 border border-zinc-500/20 rounded-2xl flex items-center justify-center gap-2 animate-pulse">
                  <span className="w-3.5 h-3.5 border-2 border-[#00C37A] border-t-transparent rounded-full animate-spin"></span>
                  <span className="text-[10px] font-bold text-zinc-400">Verifying account number...</span>
                </div>
              )}

              {/* Instantly Resolved Name Widget */}
              {resolvedName && !isResolvingAccount && (
                <div className="p-3 bg-[#00C37A]/5 border border-[#00C37A]/25 rounded-2xl flex items-center justify-between gap-2 animate-fadeIn">
                  <div className="min-w-0">
                    <span className="text-[8px] font-bold text-[#00C37A] uppercase tracking-wider block">
                      {isRecipientLocked ? 'Verified Merchant · Locked' : 'Recipient Verification'}
                    </span>
                    {isEditingResolvedName && !isRecipientLocked ? (
                      <input 
                        id="override_recipient_name_input"
                        type="text"
                        value={customRecipientName}
                        onChange={(e) => setCustomRecipientName(e.target.value)}
                        className={`text-xs font-black mt-0.5 border-b focus:outline-none bg-transparent w-full ${
                          monipayTheme === 'dark' ? 'text-white border-zinc-700' : 'text-zinc-800 border-zinc-350'
                        }`}
                        autoFocus
                      />
                    ) : (
                      <span className="text-xs font-extrabold truncate block">
                        {customRecipientName || resolvedName}
                      </span>
                    )}
                    {resolvedBankLabel && (
                      <span className="text-[10px] font-semibold text-[#00C37A] block mt-0.5 truncate">
                        Bank: {resolvedBankLabel}
                      </span>
                    )}
                  </div>

                  {isRecipientLocked ? (
                    <span
                      id="recipient_locked_badge"
                      className="text-[9.5px] bg-[#00C37A]/15 text-[#00C37A] font-bold py-1 px-2.5 rounded-lg border border-[#00C37A]/30 shrink-0"
                    >
                      Locked
                    </span>
                  ) : (
                    <button 
                      id="toggle_edit_recipient_btn"
                      onClick={() => setIsEditingResolvedName(!isEditingResolvedName)}
                      className="text-[9.5px] bg-[#00C37A]/10 text-[#00C37A] font-semibold py-1 px-2.5 rounded-lg border border-[#00C37A]/20 active:scale-95 transition"
                    >
                      {isEditingResolvedName ? "Save" : "Edit"}
                    </button>
                  )}
                </div>
              )}

              {/* Amount Input */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[9.5px] font-bold uppercase opacity-60">Amount (₦)</label>
                  <span className="text-[8.5px] font-bold text-[#00C37A]">Bal: {formatNaira(availableBalance)}</span>
                </div>
                <input 
                  id="transfer_amount_input"
                  type="number" 
                  placeholder="₦ Max Amount"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className={`w-full p-2.5 text-xs text-left rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] font-sans font-bold text-[#00C37A] ${
                    monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-800 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                />
              </div>

              {/* Trigger Submit Action — strictly greyed out on insufficient / negative balance */}
              {(() => {
                const parsedTransferAmt = parseFloat(transferAmount);
                const transferFee = Number.isFinite(parsedTransferAmt) && parsedTransferAmt >= 10000 ? parsedTransferAmt * 0.02 : 0;
                const totalNeeded = Number.isFinite(parsedTransferAmt) && parsedTransferAmt > 0 ? parsedTransferAmt + transferFee : 0;
                const isInsufficient = availableBalance <= 0 || (totalNeeded > 0 && totalNeeded > availableBalance);
                const isInvalid = !(transferTargetAcct.length === 10 || transferTargetAcct.length === 6) || !Number.isFinite(parsedTransferAmt) || parsedTransferAmt <= 0;
                const isDisabled = isInvalid || isInsufficient;
                return (
                  <>
                    {isInsufficient && (
                      <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-[9.5px] font-bold p-2 rounded-xl text-center">
                        Insufficient balance: need {formatNaira(totalNeeded || 1)} (have {formatNaira(availableBalance)}).
                      </div>
                    )}
                    <button 
                      id="transfer_proceed_submit_btn"
                      onClick={handleProceedTransfer}
                      disabled={isDisabled}
                      className={`w-full py-3 mt-2 font-extrabold text-xs rounded-xl shadow-xs select-none transition duration-150 ${
                        isDisabled
                          ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                          : 'bg-[#00C37A] text-black hover:bg-emerald-450 active:scale-98 cursor-pointer'
                      }`}
                    >
                      {isInsufficient ? 'Insufficient Balance' : 'Send Transfer Instantly'}
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* VIEW 3: RECEIVE FUNDS (INBOUND FORM WITH 5s SILENT DELAY) */}
        {currentScreen === 'add_money' && (
          <div className="space-y-4 animate-fadeIn" id="monipay_screen_receive">
            {/* Header / Back */}
            <div className="flex items-center justify-between pb-1">
              <button 
                id="receive_back_to_dashboard_btn"
                onClick={() => setCurrentScreen('dashboard')}
                className="text-xs font-bold text-[#00C37A] flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="text-[10px] font-black tracking-widest uppercase">Receive Funds</span>
              <div className="w-6"></div>
            </div>

            <div className={`p-4 rounded-[24px] ${styleCard} space-y-3`}>
              {/* Amount (₦) */}
              <div className="space-y-1">
                <label className="text-[9.5px] font-bold uppercase opacity-60">Amount (₦)</label>
                <input 
                  id="receive_amount_input"
                  type="number" 
                  min="1"
                  step="any"
                  placeholder="e.g. 25000"
                  value={inboundAmount}
                  onChange={(e) => setInboundAmount(e.target.value)}
                  className={`w-full p-2.5 text-xs text-left rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] font-sans font-bold text-[#00C37A] ${
                    monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-800 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                />
              </div>

              {/* Sender's Account Number */}
              <div className="space-y-1">
                <label className="text-[9.5px] font-bold uppercase opacity-60">Sender's Account Number</label>
                <input 
                  id="receive_sender_acct_input"
                  type="text" 
                  maxLength={10}
                  placeholder="e.g. 0123456789"
                  value={inboundAcct}
                  onChange={(e) => setInboundAcct(e.target.value.replace(/\D/g, ''))}
                  className={`w-full p-2.5 text-xs text-left rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] font-mono ${
                    monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-800 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                />
              </div>

              {/* Sender's Name */}
              <div className="space-y-1">
                <label className="text-[9.5px] font-bold uppercase opacity-60">Sender's Name</label>
                <input 
                  id="receive_sender_name_input"
                  type="text" 
                  placeholder="e.g. Chioma Adebayo"
                  value={inboundSender}
                  onChange={(e) => setInboundSender(e.target.value)}
                  className={`w-full p-2.5 text-xs text-left rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] ${
                    monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-800 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                />
              </div>

              {/* Bank Name Dropdown */}
              <div className="space-y-1">
                <label className="text-[9.5px] font-bold uppercase opacity-60">Bank Name</label>
                <select 
                  id="receive_bank_select"
                  value={inboundBank}
                  onChange={(e) => setInboundBank(e.target.value)}
                  className={`w-full p-2.5 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] ${
                    monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-800 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                  }`}
                >
                  {[
                    'Access Bank',
                    'Zenith Bank',
                    'Guaranty Trust Bank (GTB)',
                    'First Bank',
                    'UBA',
                    'Union Bank',
                    'Fidelity Bank',
                    'FCMB',
                    'Stanbic IBTC',
                    'Sterling Bank',
                    'Wema Bank',
                    'Polaris Bank',
                    'Keystone Bank',
                    'Heritage Bank',
                    'Providus Bank',
                    'Globus Bank',
                    'Titan Trust Bank',
                    'SunTrust Bank',
                    'PremiumTrust Bank',
                    'Optimus Bank',
                    'Parallex Bank',
                    'Signature Bank',
                    'OPay',
                    'PalmPay',
                    'Kuda',
                    'Moniepoint',
                    'Paga',
                    'VFD Microfinance',
                    'Sparkle',
                    'Rubies',
                    'Mintyn',
                    'Other'
                  ].map((bankName) => (
                    <option key={bankName} value={bankName}>{bankName}</option>
                  ))}
                </select>

                {inboundBank === 'Other' && (
                  <input
                    id="receive_custom_bank_input"
                    type="text"
                    placeholder="Type custom bank name"
                    value={customInboundBank}
                    onChange={(e) => setCustomInboundBank(e.target.value)}
                    className={`w-full p-2.5 text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00C37A] mt-1.5 ${
                      monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-700 text-white' : 'bg-zinc-50 border border-zinc-200 text-zinc-800'
                    }`}
                  />
                )}
              </div>

              {/* Submit / Done Button */}
              <button 
                id="receive_proceed_submit_btn"
                onClick={handleProceedAddMoney}
                disabled={!inboundAmount || !inboundSender.trim() || !inboundAcct.trim() || (inboundBank === 'Other' && !customInboundBank.trim())}
                className="w-full py-3 mt-2 bg-[#00C37A] text-black font-extrabold text-xs rounded-xl shadow-xs hover:bg-emerald-450 disabled:opacity-45 select-none active:scale-98 transition duration-150 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* VIEW 6: FULL OPAY-STYLE TRANSACTION LEDGER HISTORY */}
        {currentScreen === 'history' && (
          <div className="flex flex-col h-full animate-fadeIn relative" id="monipay_screen_history">
            {/* OPAY TOP BAR: < Transactions | Download */}
            <div
              className={`px-4 pt-12 pb-3 flex items-center justify-between shrink-0 border-b ${
                monipayTheme === 'dark' ? 'bg-[#121212] border-zinc-800/80' : 'bg-white border-zinc-200/80'
              }`}
            >
              <button
                id="history_back_to_dashboard_btn"
                onClick={() => {
                  setOpenHistoryDropdown(null);
                  setAnalysisMonthKey(null);
                  setCurrentScreen('dashboard');
                }}
                className="flex items-center gap-2 min-h-[36px] cursor-pointer active:opacity-70 transition"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
                <span className="text-[15px] font-bold tracking-tight">Transactions</span>
              </button>

              <button
                id="history_download_statement_btn"
                onClick={handleDownloadStatement}
                className="text-[12.5px] font-semibold text-[#00C37A] px-2 py-1.5 rounded-lg hover:bg-[#00C37A]/10 active:scale-95 transition cursor-pointer"
              >
                Download
              </button>
            </div>

            {/* OPAY FILTER ROW: All Types ▾ | All Status ▾ | Filter Icon */}
            <div
              className={`px-4 py-2.5 flex items-center justify-between gap-2 shrink-0 relative z-20 ${
                monipayTheme === 'dark' ? 'bg-[#121212]' : 'bg-[#F5F6F8]'
              }`}
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {/* All Types Dropdown Pill */}
                <button
                  id="history_filter_type_btn"
                  onClick={() => setOpenHistoryDropdown((prev) => (prev === 'type' ? null : 'type'))}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer truncate ${
                    selectedTypeFilter !== 'All'
                      ? 'bg-[#00C37A]/15 text-[#00C37A] border border-[#00C37A]/35'
                      : monipayTheme === 'dark'
                        ? 'bg-[#1E1E1E] text-zinc-200 border border-zinc-800'
                        : 'bg-white text-zinc-700 border border-zinc-200'
                  }`}
                >
                  <span className="truncate">{selectedTypeFilter === 'All' ? 'All Types' : selectedTypeFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                </button>

                {/* All Status Dropdown Pill */}
                <button
                  id="history_filter_status_btn"
                  onClick={() => setOpenHistoryDropdown((prev) => (prev === 'status' ? null : 'status'))}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer truncate ${
                    selectedStatusFilter !== 'All'
                      ? 'bg-[#00C37A]/15 text-[#00C37A] border border-[#00C37A]/35'
                      : monipayTheme === 'dark'
                        ? 'bg-[#1E1E1E] text-zinc-200 border border-zinc-800'
                        : 'bg-white text-zinc-700 border border-zinc-200'
                  }`}
                >
                  <span className="truncate">{selectedStatusFilter === 'All' ? 'All Status' : selectedStatusFilter}</span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
                </button>
              </div>

              {/* Filter Icon Button */}
              <button
                id="history_filter_drawer_btn"
                onClick={() => {
                  setOpenHistoryDropdown(null);
                  setShowFilterDrawer((prev) => !prev);
                }}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition cursor-pointer shrink-0 ${
                  showFilterDrawer || selectedDirectionFilter !== 'all' || historySearch.trim().length > 0
                    ? 'bg-[#00C37A] text-black'
                    : monipayTheme === 'dark'
                      ? 'bg-[#1E1E1E] text-zinc-300 border border-zinc-800'
                      : 'bg-white text-zinc-600 border border-zinc-200'
                }`}
                aria-label="Toggle search and direction filters"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>

              {/* DROPDOWN POPOVERS */}
              {openHistoryDropdown === 'type' && (
                <div
                  className={`absolute left-4 top-[46px] w-48 rounded-2xl shadow-xl border p-1.5 z-30 ${
                    monipayTheme === 'dark' ? 'bg-[#1D1D20] border-zinc-700' : 'bg-white border-zinc-200'
                  }`}
                >
                  {(['All', 'Transfers', 'Subscriptions/Ads', 'Deposits', 'Airtime/Data'] as const).map((opt) => (
                    <button
                      key={opt}
                      onClick={() => {
                        setSelectedTypeFilter(opt);
                        setOpenHistoryDropdown(null);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-[11.5px] font-semibold flex items-center justify-between cursor-pointer ${
                        selectedTypeFilter === opt
                          ? 'bg-[#00C37A]/15 text-[#00C37A]'
                          : monipayTheme === 'dark'
                            ? 'text-zinc-200 hover:bg-zinc-800'
                            : 'text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <span>{opt === 'All' ? 'All Types' : opt}</span>
                      {selectedTypeFilter === opt && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}

              {openHistoryDropdown === 'status' && (
                <div
                  className={`absolute left-28 top-[46px] w-40 rounded-2xl shadow-xl border p-1.5 z-30 ${
                    monipayTheme === 'dark' ? 'bg-[#1D1D20] border-zinc-700' : 'bg-white border-zinc-200'
                  }`}
                >
                  {(['All', 'Successful', 'Pending', 'Failed'] as const).map((opt) => (
                    <button
                      key={opt}
                      onClick={() => {
                        setSelectedStatusFilter(opt);
                        setOpenHistoryDropdown(null);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-[11.5px] font-semibold flex items-center justify-between cursor-pointer ${
                        selectedStatusFilter === opt
                          ? 'bg-[#00C37A]/15 text-[#00C37A]'
                          : monipayTheme === 'dark'
                            ? 'text-zinc-200 hover:bg-zinc-800'
                            : 'text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <span>{opt === 'All' ? 'All Status' : opt}</span>
                      {selectedStatusFilter === opt && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}

              {openHistoryDropdown === 'month' && (
                <div
                  className={`absolute left-4 top-[92px] w-44 rounded-2xl shadow-xl border p-1.5 z-30 ${
                    monipayTheme === 'dark' ? 'bg-[#1D1D20] border-zinc-700' : 'bg-white border-zinc-200'
                  }`}
                >
                  <button
                    onClick={() => {
                      setSelectedMonthKey('ALL');
                      setOpenHistoryDropdown(null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-[11.5px] font-semibold flex items-center justify-between cursor-pointer ${
                      selectedMonthKey === 'ALL'
                        ? 'bg-[#00C37A]/15 text-[#00C37A]'
                        : monipayTheme === 'dark'
                          ? 'text-zinc-200 hover:bg-zinc-800'
                          : 'text-zinc-700 hover:bg-zinc-100'
                    }`}
                  >
                    <span>All Months</span>
                    {selectedMonthKey === 'ALL' && <Check className="w-3.5 h-3.5" />}
                  </button>
                  {availableMonths.map((m) => (
                    <button
                      key={m.key}
                      onClick={() => {
                        setSelectedMonthKey(m.key);
                        setOpenHistoryDropdown(null);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-[11.5px] font-semibold flex items-center justify-between cursor-pointer ${
                        selectedMonthKey === m.key
                          ? 'bg-[#00C37A]/15 text-[#00C37A]'
                          : monipayTheme === 'dark'
                            ? 'text-zinc-200 hover:bg-zinc-800'
                            : 'text-zinc-700 hover:bg-zinc-100'
                      }`}
                    >
                      <span>{m.label}</span>
                      {selectedMonthKey === m.key && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* OPTIONAL INLINE FILTER DRAWER (Search + Money In / Money Out) */}
            {showFilterDrawer && (
              <div
                className={`px-4 pb-3 space-y-2 shrink-0 border-b ${
                  monipayTheme === 'dark' ? 'bg-[#121212] border-zinc-800/80' : 'bg-[#F5F6F8] border-zinc-200'
                }`}
              >
                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border ${
                    monipayTheme === 'dark' ? 'bg-[#1E1E1E] border-zinc-800' : 'bg-white border-zinc-200'
                  }`}
                >
                  <Search className="w-3.5 h-3.5 opacity-50 shrink-0" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search recipient, X Ads, ref..."
                    className="bg-transparent text-[11.5px] w-full focus:outline-none"
                  />
                  {historySearch && (
                    <button onClick={() => setHistorySearch('')} className="opacity-60 hover:opacity-100 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {([
                      { id: 'all', label: 'All Flow' },
                      { id: 'inbound', label: 'Money In' },
                      { id: 'outbound', label: 'Money Out' },
                    ] as const).map((dir) => (
                      <button
                        key={dir.id}
                        onClick={() => setSelectedDirectionFilter(dir.id)}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold cursor-pointer transition ${
                          selectedDirectionFilter === dir.id
                            ? 'bg-[#00C37A] text-black'
                            : monipayTheme === 'dark'
                              ? 'bg-[#1E1E1E] text-zinc-400'
                              : 'bg-white text-zinc-600 border border-zinc-200'
                        }`}
                      >
                        {dir.label}
                      </button>
                    ))}
                  </div>

                  {(selectedTypeFilter !== 'All' ||
                    selectedStatusFilter !== 'All' ||
                    selectedMonthKey !== 'ALL' ||
                    selectedDirectionFilter !== 'all' ||
                    historySearch.trim().length > 0) && (
                    <button
                      onClick={() => {
                        setSelectedTypeFilter('All');
                        setSelectedStatusFilter('All');
                        setSelectedMonthKey('ALL');
                        setSelectedDirectionFilter('all');
                        setHistorySearch('');
                      }}
                      className="text-[10.5px] font-bold text-[#00C37A] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* SCROLLABLE MONTHLY GROUPS LIST */}
            <div
              className="flex-1 overflow-y-auto px-4 pb-8 space-y-4"
              onClick={() => {
                if (openHistoryDropdown) setOpenHistoryDropdown(null);
              }}
            >
              {monthlyTransactionGroups.map((group) => (
                <div key={group.monthKey} className="space-y-2">
                  {/* MONTHLY HEADER WITH IN/OUT TOTALS & ANALYSIS PILL */}
                  <div className="pt-1 px-0.5 space-y-1">
                    <div className="flex items-center justify-between">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenHistoryDropdown((prev) => (prev === 'month' ? null : 'month'));
                        }}
                        className="flex items-center gap-1 text-[14px] font-bold tracking-tight cursor-pointer active:opacity-75"
                      >
                        <span>{group.monthLabel}</span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                      </button>

                      <button
                        id={`history_analysis_btn_${group.monthKey}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setAnalysisMonthKey(group.monthKey);
                        }}
                        className="px-3 py-1 rounded-full bg-[#00C37A] text-black text-[11px] font-bold flex items-center gap-1 hover:bg-[#00d485] active:scale-95 transition cursor-pointer"
                      >
                        Analysis
                      </button>
                    </div>

                    {/* DYNAMIC MONTHLY IN / OUT TOTALS */}
                    <div className="flex items-center flex-wrap gap-x-4 gap-y-0.5 text-[11.5px] tabular-nums">
                      <span className={styleSub}>
                        In:{' '}
                        <strong className={monipayTheme === 'dark' ? 'text-zinc-100 font-bold' : 'text-zinc-900 font-bold'}>
                          {formatOPayCurrency(group.totalIn)}
                        </strong>
                      </span>
                      <span className={styleSub}>
                        Out:{' '}
                        <strong className={monipayTheme === 'dark' ? 'text-zinc-100 font-bold' : 'text-zinc-900 font-bold'}>
                          {formatOPayCurrency(group.totalOut)}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* TRANSACTION ROWS CARD */}
                  <div
                    className={`rounded-[20px] ${styleCard} overflow-hidden divide-y ${
                      monipayTheme === 'dark' ? 'divide-zinc-800/80' : 'divide-zinc-100'
                    }`}
                  >
                    {group.items.map((tx) => (
                      <div
                        id={`history_item_${tx.id}`}
                        key={tx.id}
                        onClick={() => handleTxClick(tx, 'history')}
                        className={`px-3.5 py-3 flex items-center justify-between gap-3 cursor-pointer transition ${
                          monipayTheme === 'dark' ? 'hover:bg-zinc-800/40 active:bg-zinc-800/70' : 'hover:bg-zinc-50 active:bg-zinc-100'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {renderOPayTxIcon(tx)}
                          <div className="min-w-0">
                            <h4 className="text-[12.5px] font-semibold truncate leading-snug">{tx.title}</h4>
                            <p className={`text-[10.5px] mt-0.5 tabular-nums truncate ${styleSub}`}>
                              {tx.timeStr}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`text-[12.5px] font-bold block leading-snug tabular-nums ${
                              tx.type === 'inbound'
                                ? 'text-[#00C37A]'
                                : monipayTheme === 'dark'
                                  ? 'text-white'
                                  : 'text-zinc-900'
                            }`}
                          >
                            {tx.type === 'inbound' ? '+' : '-'}{formatOPayCurrency(tx.amount)}
                          </span>
                          <span
                            className={`text-[10px] font-medium block mt-0.5 ${
                              tx.processingStatus === 'Pending'
                                ? 'text-amber-400'
                                : tx.processingStatus === 'Failed'
                                  ? 'text-rose-500'
                                  : 'text-[#00C37A]'
                            }`}
                          >
                            {tx.processingStatus || 'Successful'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {monthlyTransactionGroups.length === 0 && (
                <div className="text-center py-14 space-y-2">
                  <p className="text-xs font-semibold opacity-70">No matching transactions</p>
                  <button
                    onClick={() => {
                      setSelectedTypeFilter('All');
                      setSelectedStatusFilter('All');
                      setSelectedMonthKey('ALL');
                      setSelectedDirectionFilter('all');
                      setHistorySearch('');
                    }}
                    className="text-[11px] font-bold text-[#00C37A] cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* MONTHLY CASHFLOW ANALYSIS BOTTOM SHEET */}
            {analysisMonthKey && (() => {
              const group = monthlyTransactionGroups.find((g) => g.monthKey === analysisMonthKey);
              if (!group) return null;
              const totalFlow = Math.max(1, group.totalIn + group.totalOut);
              const inPct = Math.round((group.totalIn / totalFlow) * 100);
              const outPct = 100 - inPct;
              const netFlow = group.totalIn - group.totalOut;

              const categoryTotals: Record<TxCategory, number> = {
                Transfers: 0,
                'Subscriptions/Ads': 0,
                Deposits: 0,
                'Airtime/Data': 0,
              };
              group.items.forEach((tx) => {
                const c = inferTxCategory(tx);
                categoryTotals[c] += Number(tx.amount) || 0;
              });

              return (
                <div
                  id="monipay_monthly_analysis_modal"
                  className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-end justify-center z-40 animate-fadeIn"
                  onClick={() => setAnalysisMonthKey(null)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`w-full rounded-t-[28px] border-t p-5 pb-7 space-y-4 max-h-[82%] overflow-y-auto ${
                      monipayTheme === 'dark'
                        ? 'bg-[#18181B] border-zinc-800 text-white'
                        : 'bg-white border-zinc-200 text-zinc-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-[#00C37A]/15 text-[#00C37A] flex items-center justify-center">
                          <BarChart2 className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-[13px] font-bold leading-tight">{group.monthLabel} Analysis</h3>
                          <p className={`text-[10px] ${styleSub}`}>{group.items.length} transactions</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setAnalysisMonthKey(null)}
                        className={`p-1.5 rounded-full cursor-pointer ${
                          monipayTheme === 'dark' ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className={`p-3 rounded-2xl ${monipayTheme === 'dark' ? 'bg-zinc-900' : 'bg-zinc-50'}`}>
                        <span className={`text-[10px] font-semibold block ${styleSub}`}>Money In</span>
                        <span className="text-[14px] font-black text-[#00C37A] tabular-nums mt-0.5 block">
                          +{formatOPayCurrency(group.totalIn)}
                        </span>
                      </div>
                      <div className={`p-3 rounded-2xl ${monipayTheme === 'dark' ? 'bg-zinc-900' : 'bg-zinc-50'}`}>
                        <span className={`text-[10px] font-semibold block ${styleSub}`}>Money Out</span>
                        <span className="text-[14px] font-black tabular-nums mt-0.5 block">
                          -{formatOPayCurrency(group.totalOut)}
                        </span>
                      </div>
                    </div>

                    {/* Visual In vs Out Ratio Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[10.5px] font-semibold tabular-nums">
                        <span className="text-[#00C37A]">In {inPct}%</span>
                        <span className={styleSub}>
                          Net: {netFlow >= 0 ? '+' : '-'}{formatOPayCurrency(Math.abs(netFlow))}
                        </span>
                        <span className="opacity-80">Out {outPct}%</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-zinc-800">
                        <div style={{ width: `${inPct}%` }} className="bg-[#00C37A] h-full transition-all" />
                        <div style={{ width: `${outPct}%` }} className="bg-zinc-500 h-full transition-all" />
                      </div>
                    </div>

                    {/* Category Breakdown */}
                    <div className="space-y-2">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider opacity-60 block">
                        Category Breakdown
                      </span>
                      <div className={`rounded-2xl divide-y ${
                        monipayTheme === 'dark' ? 'bg-zinc-900 divide-zinc-800' : 'bg-zinc-50 divide-zinc-200/70'
                      }`}>
                        {(Object.entries(categoryTotals) as [TxCategory, number][]).map(([cat, total]) => (
                          <div key={cat} className="px-3.5 py-2.5 flex items-center justify-between text-[11.5px]">
                            <span className="font-medium">{cat}</span>
                            <span className="font-bold tabular-nums">{formatOPayCurrency(total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* VIEW 4: TRANSACTION RECEIPTS VIEW (FULL SCREEN) */}
        {currentScreen === 'receipt' && activeReceipt && (() => {
          const recType = activeReceipt.type || 'Send';
          const recAmount = activeReceipt.amount;
          const recTime = activeReceipt.timeStr;
          const recRef = activeReceipt.refId || (activeReceipt as any).transactionNo || 'MP-590218';
          const recFee = activeReceipt.fee !== undefined ? activeReceipt.fee : (recAmount >= 10000 && recType === 'Send' ? recAmount * 0.02 : 0);
          const recSender = activeReceipt.senderName || profileName;
          const recReceiver = activeReceipt.receiverName || (activeReceipt as any).recipientName || 'MoniPay User';
          const recBank = activeReceipt.bankName || 'MoniBank';
          const recAcct = activeReceipt.accountNo || (activeReceipt as any).recipientAcct || '';
          const recStatus = activeReceipt.processingStatus || 'Successful';

          const isBankTransfer = recType === 'Send';

          return (
            <div className="space-y-4 animate-fadeIn" id="monipay_screen_receipt">
              {/* Top Nav Control with Back & Close */}
              <div className="flex items-center justify-between">
                <button 
                  id="receipt_back_nav_btn"
                  onClick={() => setCurrentScreen(receiptReturnScreen)}
                  className="text-xs font-bold text-[#00C37A] flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <span className="text-[10px] font-black tracking-widest uppercase">E-Receipt</span>
                <button 
                  id="receipt_close_btn"
                  onClick={() => {
                    setActiveReceipt(null);
                    setCurrentScreen('dashboard');
                  }}
                  className={`p-1.5 rounded-full ${monipayTheme === 'dark' ? 'bg-zinc-850 text-white hover:bg-zinc-800' : 'bg-zinc-100 text-zinc-600'}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* CARD CONTAINER */}
              <div className={`p-5 rounded-[28px] ${styleCard} relative overflow-hidden flex flex-col space-y-4 shadow-sm`}>
                
                {/* Branding & Status Header */}
                <div className="flex flex-col items-center text-center pb-2 border-b border-zinc-500/10">
                  <div className="w-10 h-10 rounded-full bg-[#00C37A] text-black font-black flex items-center justify-center text-sm shadow-xs mb-2">
                    ₦
                  </div>
                  <h3 className="text-xs font-black tracking-widest leading-none uppercase">Monipay</h3>
                  <p className="text-[8px] font-bold text-zinc-500 uppercase mt-0.5">Transaction Receipt</p>
                  
                  {/* Status Badge */}
                  <div className="mt-2.5 inline-flex items-center gap-1 bg-[#00C37A]/10 border border-[#00C37A]/25 text-[#00C37A] text-[8px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full">
                    <Check className="w-3 h-3 stroke-[3]" /> {recStatus}
                  </div>
                </div>

                {/* Giant stylized Amount block */}
                <div className="text-center py-1">
                  <span className="text-[8px] font-bold uppercase opacity-50 tracking-wider">
                    {recType === 'Receive' ? 'Amount Received' : 'Amount Paid'}
                  </span>
                  <h2 className="text-3xl font-black text-[#00C37A] tracking-tight leading-none mt-1">
                    {formatNaira(recAmount)}
                  </h2>
                </div>

                {/* SECTION 1: TRANSACTION DETAILS */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-1 px-1">
                    <span className="text-[8px] font-black uppercase tracking-widest text-[#00C37A]">💳 Transaction Details</span>
                  </div>
                  <div className="space-y-1.5 bg-zinc-500/5 p-3 rounded-2xl text-[9.5px]">
                    <div className="flex justify-between items-center py-0.5">
                      <span className="opacity-60 font-medium">Transaction Type</span>
                      <span className="font-extrabold text-zinc-400 uppercase">{recType}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="opacity-60 font-medium">Date & Time</span>
                      <span className="font-bold">{recTime}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="opacity-60 font-medium">Reference ID</span>
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="font-mono font-bold text-zinc-400 select-all truncate max-w-[120px]">{recRef}</span>
                        <button 
                          id="receipt_copy_ref_btn"
                          onClick={() => handleCopyClipboard(recRef, 'Reference ID')}
                          className="p-1 hover:bg-[#00C37A]/10 text-[#00C37A] rounded transition duration-150 cursor-pointer"
                          title="Copy reference number"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="opacity-60 font-medium">Transaction Fee</span>
                      <span className="font-bold text-[#00C37A]">{recFee > 0 ? formatNaira(recFee) : 'Free'}</span>
                    </div>
                  </div>
                </div>

                {/* SECTION 2: PARTY DETAILS */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1 px-1">
                    <span className="text-[8px] font-black uppercase tracking-widest text-[#00C37A]">👤 Party Details</span>
                  </div>
                  <div className="space-y-1.5 bg-zinc-500/5 p-3 rounded-2xl text-[9.5px]">
                    <div className="flex justify-between items-center py-0.5">
                      <span className="opacity-60 font-medium">Sender Name</span>
                      <span className="font-extrabold truncate max-w-[60%]">{recSender}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="opacity-60 font-medium">Receiver Name</span>
                      <span className="font-extrabold truncate max-w-[60%]">{recReceiver}</span>
                    </div>
                    <div className="flex justify-between items-center py-0.5">
                      <span className="opacity-60 font-medium">Bank Name</span>
                      <span className="font-semibold">{recBank}</span>
                    </div>
                    {recAcct && (
                      <div className="flex justify-between items-center py-0.5">
                        <span className="opacity-60 font-medium">Account Number</span>
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="font-mono font-bold text-zinc-400 select-all">{maskAccountNumber(recAcct)}</span>
                          <button 
                            id="receipt_copy_acct_btn"
                            onClick={() => handleCopyClipboard(recAcct, 'Account Number')}
                            className="p-1 hover:bg-[#00C37A]/10 text-[#00C37A] rounded transition duration-150 cursor-pointer"
                            title="Copy masked account number"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* SECTION 3: EXTRA INFO (TRANSFER OR RECEIVE) */}
                {(isBankTransfer || recType === 'Receive') && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1 px-1">
                      <span className="text-[8px] font-black uppercase tracking-widest text-[#00C37A]">🏦 Extra Transfer Info</span>
                    </div>
                    <div className="space-y-1.5 bg-zinc-500/5 p-3 rounded-2xl text-[9.5px]">
                      <div className="flex justify-between items-center py-0.5">
                        <span className="opacity-60 font-medium">{recType === 'Receive' ? 'Origin Bank' : 'Destination Bank'}</span>
                        <span className="font-semibold">{recBank}</span>
                      </div>
                      <div className="flex justify-between items-center py-0.5">
                        <span className="opacity-60 font-medium">{recType === 'Receive' ? 'Sender Name' : 'Beneficiary Name'}</span>
                        <span className="font-bold truncate max-w-[60%]">{recType === 'Receive' ? recSender : recReceiver}</span>
                      </div>
                      <div className="flex justify-between items-center py-0.5">
                        <span className="opacity-60 font-medium">Processing Status</span>
                        <span className="font-extrabold text-[#00C37A] text-[8.5px] uppercase tracking-wider">{recStatus}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* ACTION TRIGGER BUTTONS */}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button 
                    id="receipt_download_img_btn"
                    onClick={() => downloadReceiptAsImage({
                      type: recType,
                      amount: recAmount,
                      timeStr: recTime,
                      refId: recRef,
                      fee: recFee,
                      senderName: recSender,
                      receiverName: recReceiver,
                      bankName: recBank,
                      accountNo: recAcct,
                      processingStatus: recStatus
                    })}
                    className="py-2 px-3 bg-zinc-500/10 hover:bg-zinc-500/15 text-[10px] font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition duration-150 cursor-pointer text-zinc-300 border border-zinc-700/40"
                    title="Download receipt directly as pixel-perfect PNG card"
                  >
                    <Download className="w-3.5 h-3.5 text-[#00C37A]" /> Save Image
                  </button>

                  <button 
                    id="receipt_print_pdf_btn"
                    onClick={() => printReceiptPDF({
                      type: recType,
                      amount: recAmount,
                      timeStr: recTime,
                      refId: recRef,
                      fee: recFee,
                      senderName: recSender,
                      receiverName: recReceiver,
                      bankName: recBank,
                      accountNo: recAcct,
                      processingStatus: recStatus
                    })}
                    className="py-2 px-3 bg-zinc-500/10 hover:bg-zinc-500/15 text-[10px] font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition duration-150 cursor-pointer text-zinc-300 border border-zinc-700/40"
                    title="Save receipt as PDF or send to print device"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#00C37A]" /> Save PDF
                  </button>
                </div>

                <button 
                  id="receipt_share_button"
                  onClick={() => handleShareReceipt({
                    type: recType,
                    amount: recAmount,
                    timeStr: recTime,
                    refId: recRef,
                    fee: recFee,
                    senderName: recSender,
                    receiverName: recReceiver,
                    bankName: recBank,
                    accountNo: recAcct,
                    processingStatus: recStatus
                  })}
                  className="w-full py-2.5 bg-[#00C37A] text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 hover:bg-emerald-450 active:scale-95 transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share Receipt Card
                </button>
              </div>
            </div>
          );
        })()}

        {/* VIEW 5: ADVANCED CARDS MANAGEMENT */}
        {currentScreen === 'cards' && (
          <div className="space-y-4 animate-fadeIn" id="monipay_screen_cards">
            {/* Header / Back */}
            <div className="flex items-center justify-between pb-1">
              <button 
                id="cards_back_to_dashboard_btn"
                onClick={() => setCurrentScreen('dashboard')}
                className="text-xs font-bold text-[#00C37A] flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="text-[10px] font-black tracking-widest uppercase font-mono">My Virtual Visa</span>
              <div className="w-6"></div>
            </div>

            {/* VISA CARD GRAPHIC CONTAINER */}
            <div className="relative w-full aspect-[1.586/1] rounded-2xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 border border-zinc-800 p-4 shadow-lg flex flex-col justify-between text-white overflow-hidden">
              {/* Subtle background glow */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none"></div>
              
              <div className="flex justify-between items-start">
                <div className="space-y-0.5">
                  <span className="text-[7.5px] uppercase tracking-widest text-[#00C37A] font-bold">MoniPay Premium Card</span>
                  <h3 className="text-xs font-black tracking-widest">VISA GOLD</h3>
                </div>
                {/* Chip graphic */}
                <div className="w-6.5 h-5 rounded bg-amber-400/80 flex items-center gap-0.5 p-1">
                  <span className="w-0.5 h-full bg-zinc-950/20"></span>
                  <span className="w-0.5 h-full bg-zinc-950/20"></span>
                </div>
              </div>


              <div className="space-y-3">
                <p className="text-sm font-bold tracking-widest font-mono select-all">
                  {cardNo}
                </p>
                
                <div className="flex justify-between items-end text-[8.5px] font-medium uppercase text-zinc-400">
                  <div>
                    <span className="block text-[6px] text-zinc-500 leading-none">Card Holder</span>
                    <span className="font-bold text-white tracking-wide mt-1 block h-3.5 uppercase">{profileName}</span>
                  </div>

                  <div>
                    <span className="block text-[6px] text-zinc-500 leading-none">Expires</span>
                    <span className="font-mono text-white mt-1 block">{cardExpiry}</span>
                  </div>

                  <div className="text-right">
                    <span className="block text-[6px] text-zinc-500 leading-none">CVV</span>
                    <span className="font-mono text-white mt-1 block">{cardCvv}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Replace Actions */}
            <div className={`p-4 rounded-[24px] ${styleCard} space-y-3.5`}>
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold">Reissue Custom Card Fee</span>
                <span className="font-mono text-rose-500 font-bold">₦5,000.00</span>
              </div>
              
              <p className="text-[9px] text-zinc-400 leading-normal">
                Deduct ₦5,000 immediately from available funds. Visa replacement executes instantly, modifying numeric sequences and 3-digit security blocks visuals.
              </p>

              <button 
                id="cards_replace_visa_btn"
                onClick={handleRequestNewCard}
                className="w-full py-2.5 bg-[#00C37A] text-black font-extrabold text-xs rounded-xl flex items-center justify-center gap-1 shadow-sm active:scale-95 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reissue Visa Card
              </button>
            </div>
          </div>
        )}

        {/* VIEW 6: MONIPAY SETTINGS */}
        {currentScreen === 'settings' && (
          <div className="space-y-4 animate-fadeIn" id="monipay_screen_settings">
            {/* Header / Back */}
            <div className="flex items-center justify-between pb-1">
              <button 
                id="settings_back_to_dashboard_btn"
                onClick={() => setCurrentScreen('dashboard')}
                className="text-xs font-bold text-[#00C37A] flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <span className="text-[10px] font-black tracking-widest uppercase">MoniPay Configuration</span>
              <div className="w-6"></div>
            </div>

            {/* SETTINGS CONTENT WRAPPERS */}
            <div className={`p-4 rounded-[24px] ${styleCard} space-y-3`}>
              <div className="flex justify-between items-center text-xs border-b pb-2.5 border-zinc-500/10">
                <span className="font-semibold">Account Number</span>
                <span className="font-mono select-all font-bold text-[#00C37A]">{userAccountNumber}</span>
              </div>

              {/* Theme switch in MoniPay Settings */}
              <div className="flex justify-between items-center text-xs py-1 border-b pb-2.5 border-zinc-500/10">
                <span className="font-semibold">Light/Dark Mode</span>
                <div className="flex gap-1.5" id="settings_theme_selectors">
                  <button 
                    id="monipay_set_theme_dark"
                    onClick={() => setMonipayTheme('dark')}
                    className={`py-1 px-2 text-[9px] font-bold rounded-lg transition-all ${
                      monipayTheme === 'dark' ? 'bg-[#00C37A] text-black' : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    Dark
                  </button>
                  <button 
                    id="monipay_set_theme_light"
                    onClick={() => setMonipayTheme('light')}
                    className={`py-1 px-2 text-[9px] font-bold rounded-lg transition-all ${
                      monipayTheme === 'light' ? 'bg-[#00C37A] text-black shadow-xs' : 'bg-[#1E1E1E] text-zinc-400'
                    }`}
                  >
                    Light
                  </button>
                </div>
              </div>

              {/* Advanced Account upgrade */}
              <div className="space-y-2 pt-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold">Migrate Account Number</span>
                  <span className="font-mono text-rose-500 font-bold">₦1,000.00</span>
                </div>
                
                <p className="text-[8.5px] text-zinc-400 leading-normal">
                  Migrate and modify current 10-digit database sequences instantly. Costs 1,000 Naira, executing a strict **10-second validation timer** before update.
                </p>

                <button 
                  id="settings_request_new_account_btn"
                  onClick={handleRequestNewAccount}
                  disabled={isGeneratingAccount}
                  className="w-full py-2 bg-[#00C37A]/15 text-[#00C37A] border border-[#00C37A]/30 font-extrabold text-xs rounded-xl flex items-center justify-center gap-1 active:scale-95 disabled:opacity-50 transition"
                >
                  {isGeneratingAccount ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Provisioning ({accountCountdown}s)
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5" /> Request New Account Number
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* MONIPAY LOAN & COLLATERAL SECTION */}
            <div className={`p-4 rounded-[24px] ${styleCard} space-y-3`} id="monipay_loan_section">
              <div className="flex items-center justify-between border-b pb-2 border-zinc-500/10">
                <div className="flex items-center gap-1.5">
                  <Landmark className="w-4 h-4 text-[#00C37A]" />
                  <span className="text-xs font-black uppercase tracking-wider">
                    {activeLoan ? (activeLoan.status === 'seized' ? 'Collateral Seized' : 'Active Loan') : 'Take a Loan'}
                  </span>
                </div>
                <span className="text-[8.5px] font-bold text-[#00C37A]">Max ₦3M</span>
              </div>

              {activeLoan ? (
                <div className="space-y-2.5 text-xs">
                  {activeLoan.status === 'seized' && (
                    <div className="bg-red-500/15 border border-red-500/40 rounded-xl p-2.5 text-red-300 space-y-1">
                      <div className="flex items-center gap-1.5 font-black text-[10px] uppercase">
                        <ShieldAlert className="w-3.5 h-3.5" /> Collateral Seized — Overdue
                      </div>
                      <p className="text-[9px] leading-snug text-red-200/90">
                        <strong>{activeLoan.collateral.name}</strong> is locked and will not be released until you repay.
                        {activeLoan.graceDeadlineAt
                          ? ` Deadline: ${Math.max(0, Math.ceil((activeLoan.graceDeadlineAt - getSimulatedTime()) / 86_400_000))} day(s) left (${activeLoan.graceDeadlineDays}d max).`
                          : ''}
                      </p>
                    </div>
                  )}

                  <div className="bg-black/25 border border-white/10 rounded-xl p-2.5 space-y-1 text-[10px]">
                    <div className="flex justify-between"><span className="opacity-70">Principal</span><span className="font-mono font-bold">₦{activeLoan.principal.toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="opacity-70">Interest ({Math.round(activeLoan.interestRate * 100)}%)</span><span className="font-mono font-bold text-amber-400">₦{activeLoan.interestAmount.toLocaleString()}</span></div>
                    <div className="flex justify-between border-t border-white/10 pt-1"><span className="font-bold">Total to Repay</span><span className="font-mono font-black text-[#00C37A]">₦{activeLoan.totalDue.toLocaleString()}</span></div>
                    <div className="flex justify-between"><span className="opacity-70">Collateral</span><span className="font-bold truncate max-w-[140px]">{activeLoan.collateral.name}</span></div>
                    <div className="flex justify-between"><span className="opacity-70">Duration</span><span>{activeLoan.durationLabel} · Due {new Date(activeLoan.dueAt).toLocaleDateString()}</span></div>
                  </div>

                  {(() => {
                    const canRepay = availableBalance >= activeLoan.totalDue && availableBalance > 0;
                    return (
                      <div className="space-y-2">
                        {!canRepay && (
                          <div className="text-[9px] font-bold text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg p-1.5 text-center">
                            Insufficient balance to repay (need ₦{(activeLoan.totalDue - availableBalance).toLocaleString()} more).
                          </div>
                        )}
                        <button
                          id="monipay_repay_loan_btn"
                          disabled={!canRepay}
                          onClick={() => {
                            if (!canRepay) return;
                            const nextBal = Math.max(0, availableBalance - activeLoan.totalDue);
                            localStorage.setItem('monipay_balance', nextBal.toString());
                            setAvailableBalance(nextBal);
                            setCollateralSeizedFlag(activeLoan.collateral, false);
                            const txNow = getSimulatedTime();
                            const newTx: Transaction = {
                              id: 'tx_loan_repay_' + txNow,
                              type: 'outbound',
                              title: 'MoniPay Loan Repayment',
                              subtitle: `Released: ${activeLoan.collateral.name}`,
                              amount: activeLoan.totalDue,
                              timestampMs: txNow,
                              timeStr: formatOPayDateTime(txNow),
                              category: 'Transfers',
                              processingStatus: 'Successful',
                            };
                            setTransactions((prev) => [newTx, ...prev]);
                            writeActiveMonipayLoan(null);
                            showToast(`Loan repaid! ${activeLoan.collateral.name} released.`);
                            onTriggerNotification('MoniPay Loan Repaid', `Paid ₦${activeLoan.totalDue.toLocaleString()}. ${activeLoan.collateral.name} has been released.`);
                          }}
                          className={`w-full py-2.5 rounded-xl font-black text-[10.5px] uppercase tracking-wider transition ${
                            canRepay
                              ? 'bg-[#00C37A] text-black hover:bg-emerald-400 cursor-pointer'
                              : 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                          }`}
                        >
                          {canRepay ? `Repay ₦${activeLoan.totalDue.toLocaleString()}` : 'Insufficient Balance to Repay'}
                        </button>

                        {activeLoan.status === 'seized' && (
                          <button
                            id="monipay_forfeit_collateral_btn"
                            onClick={() => {
                              forfeitActiveLoanCollateral(false);
                              showToast('Collateral left with MoniPay. Loan wiped out.');
                            }}
                            className="w-full py-2 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/40 text-red-300 font-bold text-[10px] uppercase tracking-wider cursor-pointer"
                          >
                            Leave {activeLoan.collateral.name} with MoniPay (Wipe Loan)
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (() => {
                const transactedVol = computeMonipayTransactedVolume();
                const maxEligible = computeMaxEligibleLoan(transactedVol);
                const parsedPrincipal = Math.floor(Number(loanAmountInput) || 0);
                const durMeta = getLoanDurationMeta(loanDuration);
                const interestAmt = Math.round(parsedPrincipal * durMeta.interestRate);
                const totalRepay = parsedPrincipal + interestAmt;
                const qualifyingCollaterals = collateralAssets.filter((c) => c.valueNGN >= (parsedPrincipal || 1));
                const pickedCollateral = qualifyingCollaterals.find((c) => `${c.source}:${c.id}` === selectedCollateralId) || null;
                const canApply =
                  maxEligible > 0 &&
                  parsedPrincipal >= 1000 &&
                  parsedPrincipal <= maxEligible &&
                  Boolean(pickedCollateral);

                return (
                  <div className="space-y-2.5 text-[10px]">
                    <div className="bg-black/25 border border-white/10 rounded-xl p-2 flex justify-between">
                      <span className="opacity-75">Transacted Volume</span>
                      <span className="font-mono font-bold">₦{transactedVol.toLocaleString()}</span>
                    </div>
                    <div className="bg-[#00C37A]/10 border border-[#00C37A]/25 rounded-xl p-2 flex justify-between">
                      <span className="text-[#00C37A] font-bold">Eligible Loan Limit</span>
                      <span className="font-mono font-black text-[#00C37A]">₦{maxEligible.toLocaleString()}</span>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold uppercase text-[8.5px] opacity-70">Loan Amount (₦)</label>
                      <input
                        type="number"
                        placeholder={`Up to ₦${maxEligible.toLocaleString()}`}
                        value={loanAmountInput}
                        onChange={(e) => {
                          setLoanAmountInput(e.target.value);
                          setLoanError('');
                        }}
                        className={`w-full p-2 rounded-xl text-xs font-mono font-bold outline-none ${
                          monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-700 text-white' : 'bg-zinc-100 border border-zinc-300 text-zinc-900'
                        }`}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold uppercase text-[8.5px] opacity-70">Repayment Period & Interest</label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {LOAN_DURATION_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setLoanDuration(opt.id)}
                            className={`py-1.5 px-2 rounded-lg border text-[9px] font-bold cursor-pointer ${
                              loanDuration === opt.id
                                ? 'bg-[#00C37A] text-black border-emerald-300'
                                : 'bg-black/25 border-white/10 opacity-80'
                            }`}
                          >
                            {opt.label} · {opt.percentLabel}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold uppercase text-[8.5px] opacity-70 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Collateral (worth ≥ ₦{parsedPrincipal.toLocaleString()})
                      </label>
                      {qualifyingCollaterals.length === 0 ? (
                        <div className="text-[8.5px] text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2">
                          No purchased item in Storage or Garage is worth at least ₦{(parsedPrincipal || 1).toLocaleString()}.
                        </div>
                      ) : (
                        <select
                          value={selectedCollateralId}
                          onChange={(e) => setSelectedCollateralId(e.target.value)}
                          className={`w-full p-2 rounded-xl text-[10px] font-bold ${
                            monipayTheme === 'dark' ? 'bg-zinc-900 border border-zinc-700 text-white' : 'bg-zinc-100 border border-zinc-300 text-zinc-900'
                          }`}
                        >
                          <option value="">-- Select Collateral --</option>
                          {qualifyingCollaterals.map((c) => (
                            <option key={`${c.source}:${c.id}`} value={`${c.source}:${c.id}`}>
                              {c.name} ({c.categoryLabel}) — ₦{c.valueNGN.toLocaleString()}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {parsedPrincipal > 0 && (
                      <div className="bg-black/25 border border-white/10 rounded-xl p-2 space-y-0.5 text-[9.5px]">
                        <div className="flex justify-between"><span>Interest ({durMeta.percentLabel})</span><span className="font-mono text-amber-400">₦{interestAmt.toLocaleString()}</span></div>
                        <div className="flex justify-between font-black"><span>Total Repayable</span><span className="font-mono text-[#00C37A]">₦{totalRepay.toLocaleString()}</span></div>
                      </div>
                    )}

                    {loanError && <p className="text-[9px] text-red-400 font-bold">{loanError}</p>}

                    <button
                      id="monipay_take_loan_btn"
                      type="button"
                      disabled={!canApply}
                      onClick={() => {
                        if (!pickedCollateral) {
                          setLoanError('Select a collateral worth at least the loan amount.');
                          return;
                        }
                        if (parsedPrincipal > maxEligible || parsedPrincipal > MAX_LOAN_AMOUNT_NGN) {
                          setLoanError(`Maximum eligible loan is ₦${maxEligible.toLocaleString()}.`);
                          return;
                        }
                        const nowMs = getSimulatedTime();
                        const newLoan: MonipayLoan = {
                          id: 'loan_' + nowMs,
                          principal: parsedPrincipal,
                          interestRate: durMeta.interestRate,
                          interestAmount: interestAmt,
                          totalDue: totalRepay,
                          durationKey: loanDuration,
                          durationLabel: durMeta.label,
                          takenAt: nowMs,
                          dueAt: nowMs + durMeta.days * 86_400_000,
                          status: 'active',
                          collateral: pickedCollateral,
                        };
                        const nextBal = availableBalance + parsedPrincipal;
                        localStorage.setItem('monipay_balance', nextBal.toString());
                        setAvailableBalance(nextBal);
                        const loanTx: Transaction = {
                          id: 'tx_loan_' + nowMs,
                          type: 'inbound',
                          title: 'MoniPay Loan Disbursed',
                          subtitle: `Collateral: ${pickedCollateral.name} (${durMeta.label})`,
                          amount: parsedPrincipal,
                          timestampMs: nowMs,
                          timeStr: formatOPayDateTime(nowMs),
                          category: 'Deposits',
                          processingStatus: 'Successful',
                        };
                        setTransactions((prev) => [loanTx, ...prev]);
                        writeActiveMonipayLoan(newLoan);
                        setLoanAmountInput('');
                        setSelectedCollateralId('');
                        showToast(`₦${parsedPrincipal.toLocaleString()} loan credited!`);
                        onTriggerNotification('MoniPay Loan Approved', `₦${parsedPrincipal.toLocaleString()} credited. Repay ₦${totalRepay.toLocaleString()} in ${durMeta.label}.`);
                      }}
                      className={`w-full py-2.5 rounded-xl font-black text-[10.5px] uppercase tracking-wider transition ${
                        canApply
                          ? 'bg-[#00C37A] text-black hover:bg-emerald-400 cursor-pointer'
                          : 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                      }`}
                    >
                      Take Loan
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Profile Info block */}
            <div className={`p-4 rounded-[24px] ${styleCard} text-center space-y-1`}>
              <User className="w-6 h-6 text-[#00C37A] mx-auto" />
              <h4 className="text-[10px] font-bold uppercase tracking-wider">Verified Identity Profile</h4>
              <p className="text-[10px] font-extrabold text-blue-500 capitalize">{profileName}</p>
              <p className="text-[8.5px] text-zinc-400">Grade Tier 3 Premium Account Holder • GTB Partner Channel</p>
            </div>
          </div>
        )}

        {/* 4-Second Transaction Processing Loading Modal Overlay */}
        {isProcessingTransaction && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center space-y-4 z-[9999] animate-fadeIn">
            <div className="relative flex items-center justify-center">
              {/* Outer spinning ring */}
              <div className="w-14 h-14 rounded-full border-4 border-[#00C37A]/20 border-t-[#00C37A] animate-spin"></div>
              {/* Inner spinning ring */}
              <div className="absolute w-10 h-10 rounded-full border-4 border-[#00C37A]/10 border-b-[#00C37A] animate-spin" style={{ animationDirection: 'reverse', animationDuration: '0.8s' }}></div>
            </div>
            <div className="text-center space-y-1 px-5">
              <h3 className="text-sm font-black text-white tracking-wide uppercase">Processing Transaction...</h3>
              <p className="text-[10px] text-zinc-450 text-zinc-400 font-medium leading-normal max-w-[220px] mx-auto">
                Authorizing secure ledger transfer. Please do not close MoniPay or turn off your device.
              </p>
            </div>
          </div>
        )}

        {/* Dynamic Shopit Naira Checkout Request Modal */}
        {pendingPayment && pendingPayment.bankType === 'monipay' && (
          <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-end justify-center z-[9990] animate-fadeIn">
            <div className="w-full bg-zinc-950 border-t border-zinc-805 rounded-t-[32px] p-5 space-y-4 text-left animate-slideUp max-h-[85%] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 bg-[#00C37A]/10 text-[#00C37A] border border-[#00C37A]/20 py-0.5 px-2.5 rounded-full text-[9px] font-bold font-mono">
                  <span>₦ NGN Checkout</span>
                </div>
                <button
                  onClick={() => {
                    if (setPendingPayment) setPendingPayment(null);
                  }}
                  className="text-zinc-400 hover:text-white font-extrabold text-sm"
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-black text-white">Authorize Shopit Local NFC Payment</h3>
                <p className="text-[10px] text-zinc-400 leading-normal">
                  You are checking out from <strong>Shopit Local Centre</strong>. Complete payment instantly with your saved MoniPay Naira wallet.
                </p>
              </div>

              {/* Items Summary Table */}
              <div className="bg-zinc-900/60 p-3 rounded-2xl border border-zinc-850 space-y-2">
                <span className="text-[8px] font-bold uppercase text-zinc-550 font-mono">Items In Order</span>
                <div className="space-y-1.5 max-h-[140px] overflow-y-auto divide-y divide-zinc-850">
                  {pendingPayment.items?.map((it: any) => {
                    const usdUnit = it.usdPrice !== undefined ? Number(it.usdPrice) : Number(it.price || 0);
                    const qty = it.quantity ?? it.qty ?? 1;
                    return (
                      <div key={it.cartKey || it.id} className="flex justify-between text-[10px] py-1 text-left">
                        <div className="min-w-0 flex-1 pr-2">
                          <p className="font-bold text-zinc-200 truncate">{it.name}</p>
                          <p className="text-[8.5px] text-zinc-400">
                            {it.category}{it.market ? ` (${it.market === 'NGN' ? 'Local' : 'US'})` : ''} &times; {qty}
                          </p>
                        </div>
                        <span className="text-zinc-350 font-mono font-bold">₦{Math.round(usdUnit * 1500 * qty).toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="border-t border-zinc-800 pt-2 flex justify-between items-center text-[11px] font-bold font-mono">
                  <span className="text-zinc-450">Total Purchase</span>
                  <span className="text-[#00C37A]">₦{Number(pendingPayment.amount || 0).toLocaleString()}</span>
                </div>
              </div>

              {/* Strict balance check (no auto-replenish — greyed out if short) */}
              <div className={`border rounded-xl p-3 flex justify-between items-center ${
                availableBalance < Number(pendingPayment.amount || 0) || availableBalance <= 0
                  ? 'bg-red-500/10 border-red-500/30'
                  : 'bg-[#00C37A]/5 border-[#00C37A]/15'
              }`}>
                <div className="text-left">
                  <span className="text-[8px] uppercase font-bold text-zinc-400 block leading-none">Your MoniPay Balance</span>
                  <strong className="text-white text-xs font-mono">₦{availableBalance.toLocaleString()}</strong>
                </div>
                {availableBalance < Number(pendingPayment.amount || 0) && (
                  <span className="text-[8.5px] text-red-400 font-bold bg-red-500/15 px-2 py-1 rounded">
                    Need ₦{(Number(pendingPayment.amount || 0) - availableBalance).toLocaleString()} more
                  </span>
                )}
              </div>

              {/* Confirm submit button */}
              <button
                disabled={availableBalance < Number(pendingPayment.amount || 0) || availableBalance <= 0 || isProcessingTransaction}
                onClick={() => {
                  const paymentCost = Number(pendingPayment.amount || 0);
                  if (availableBalance < paymentCost || availableBalance <= 0) return;
                  setIsProcessingTransaction(true);

                  setTimeout(() => {
                    const finalBal = Math.max(0, availableBalance - paymentCost);
                    setAvailableBalance(finalBal);

                    // Add to transactions list of MoniPay
                    const shopNowMs = getSimulatedTime();
                    const shopFormatted = formatOPayDateTime(shopNowMs);
                    const newTx: Transaction = {
                      id: 'moni_tx_shopit_' + shopNowMs,
                      type: 'outbound',
                      title: `Shopit Local Centre Pay`,
                      subtitle: `Card Merchant Checkout`,
                      amount: paymentCost,
                      timestampMs: shopNowMs,
                      timeStr: shopFormatted,
                      timestampStr: shopFormatted,
                      category: 'Transfers',
                      processingStatus: 'Successful',
                    };
                    setTransactions(prev => [newTx, ...prev]);

                    if (pendingPayment.isProductUpload && pendingPayment.pendingProduct) {
                      createShopitProductInIDB(pendingPayment.pendingProduct).catch(console.error);
                      onTriggerNotification("Shopit Admin", `Published product "${pendingPayment.pendingProduct.name}" to catalog.`);
                      addLog(`Shopit Admin: Registered product ${pendingPayment.pendingProduct.name}.`);
                    } else if (pendingPayment.items && pendingPayment.items.length > 0) {
                      buyShopitProductsInIDB(pendingPayment.items).catch(console.error);

                      const deliveryFee =
                        typeof pendingPayment.deliveryFee === 'number'
                          ? pendingPayment.deliveryFee
                          : SHOPIT_DELIVERY_FEE_NGN;
                      const subtotal =
                        typeof pendingPayment.subtotal === 'number'
                          ? pendingPayment.subtotal
                          : Math.max(0, paymentCost - deliveryFee);

                      const order = createShopitDeliveryOrderFromPurchase({
                        items: pendingPayment.items,
                        currency: 'NGN',
                        subtotal,
                        deliveryFee,
                        totalPaid: paymentCost,
                        paymentMethod: 'MoniPay Naira Pay',
                        nowSim: shopNowMs,
                      });
                      registerPurchasedSystemsImmediately(pendingPayment.items, 'NGN', shopNowMs, order.id);

                      // Clear cart
                      localStorage.setItem('shopit_cart', JSON.stringify([]));

                      const etaDate = new Date(order.deliveredAt).toLocaleDateString([], {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                      });

                      window.dispatchEvent(
                        new CustomEvent('send_virtual_mail', {
                          detail: {
                            sender: 'Shopit Store',
                            senderEmail: 'orders@shopit.com',
                            senderPhoto: '🛒',
                            toName: localStorage.getItem('mail_user_name') || 'Customer',
                            toEmail: localStorage.getItem('mail_user_email') || 'princeetim37@gmail.com',
                            subject: `Shopit Order Confirmed (${order.orderNumber})`,
                            preview: `Paid ₦${paymentCost.toLocaleString()} (incl. ₦${deliveryFee.toLocaleString()} delivery). Delivery in ${order.deliveryWorkingDays} working days.`,
                            body: `Thank you for your Shopit purchase!\n\nOrder Number: ${order.orderNumber}\nPayment Method: MoniPay (₦)\nSubtotal: ₦${subtotal.toLocaleString()}\nDelivery Fee: ₦${deliveryFee.toLocaleString()}\nTotal Paid: ₦${paymentCost.toLocaleString()}\n\nItems Ordered:\n${formatShopitOrderLineSummary(pendingPayment.items)}\n\nDelivery Schedule:\nYour Naira order will be delivered in ${order.deliveryWorkingDays} working days (estimated arrival: ${etaDate}, excluding weekends). An email will be sent once delivered to your Storage App.`,
                          },
                        })
                      );

                      onTriggerNotification(
                        "Shopit Local Centre",
                        `Paid ₦${paymentCost.toLocaleString()}! Delivery in ${order.deliveryWorkingDays} working days (${etaDate}).`
                      );
                      addLog(`Shopit: Checkout complete inside MoniPay app for ₦${paymentCost.toLocaleString()} (Order ${order.orderNumber})`);
                    }

                    // Reset payment
                    if (setPendingPayment) {
                      setPendingPayment(null);
                    }
                    localStorage.removeItem('ios_pending_payment');

                    // Dispatch events so components reload
                    window.dispatchEvent(new Event('shopit_cart_updated'));

                    setIsProcessingTransaction(false);
                  }, 2000);
                }}
                className={`w-full py-3.5 font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition ${
                  availableBalance < Number(pendingPayment.amount || 0) || availableBalance <= 0 || isProcessingTransaction
                    ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                    : 'bg-[#00C37A] hover:bg-[#00B06F] text-black active:scale-97 cursor-pointer'
                }`}
              >
                {availableBalance < Number(pendingPayment.amount || 0) || availableBalance <= 0
                  ? 'Insufficient Naira Balance'
                  : 'Confirm Naira Authorization'}
              </button>
            </div>
          </div>
        )}
        {/* Immediate Receive Receipt Modal */}
        {receiveReceiptModal && (() => {
          const isSuccess =
            receiveReceiptModal.processingStatus === 'Successful' ||
            receiveTxStatus === 'Successful';
          const resolvedModalReceipt = {
            ...receiveReceiptModal,
            processingStatus: (isSuccess ? 'Successful' : 'Pending') as 'Successful' | 'Pending'
          };

          return (
            <div
              id="monipay_receive_receipt_modal"
              className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-end justify-center z-[9995] animate-fadeIn"
            >
              <div
                className={`w-full rounded-t-[32px] border-t p-5 pb-7 space-y-4 max-h-[90%] overflow-y-auto ${
                  monipayTheme === 'dark'
                    ? 'bg-[#18181B] border-zinc-800 text-white'
                    : 'bg-white border-zinc-200 text-zinc-900'
                }`}
              >
                {/* Modal Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-[#00C37A] text-black font-black flex items-center justify-center text-xs">
                      ₦
                    </div>
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-wider leading-none">
                        Receive Receipt
                      </h3>
                      <p className="text-[9px] opacity-60 mt-0.5">MoniPay E-Receipt</p>
                    </div>
                  </div>

                  <button
                    id="receive_receipt_modal_close_btn"
                    onClick={() => {
                      setReceiveReceiptModal(null);
                      if (isSuccess) setReceiveTxStatus('idle');
                    }}
                    className={`p-1.5 rounded-full cursor-pointer ${
                      monipayTheme === 'dark'
                        ? 'bg-zinc-800 text-zinc-300 hover:text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:text-zinc-900'
                    }`}
                    aria-label="Close Receipt modal"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Transaction Status & Amount */}
                <div className="text-center py-2 space-y-2 border-b border-zinc-500/15">
                  <div
                    id="receive_receipt_status_badge"
                    className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-full border ${
                      isSuccess
                        ? 'bg-[#00C37A]/15 border-[#00C37A]/35 text-[#00C37A]'
                        : 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                    }`}
                  >
                    {isSuccess ? (
                      <>
                        <Check className="w-3 h-3 stroke-[3]" /> Successful
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" /> Pending
                      </>
                    )}
                  </div>

                  <div>
                    <span className="text-[9px] uppercase tracking-wider opacity-55 block font-bold">
                      Amount Received
                    </span>
                    <h2 className="text-3xl font-black text-[#00C37A] tracking-tight mt-0.5 tabular-nums">
                      {formatNaira(resolvedModalReceipt.amount)}
                    </h2>
                  </div>
                </div>

                {/* Details Card: Ref ID, Sender Name, Sender Bank, Sender Account Number */}
                <div
                  className={`rounded-2xl p-3.5 space-y-2.5 text-[10.5px] ${
                    monipayTheme === 'dark' ? 'bg-zinc-900/90 border border-zinc-800' : 'bg-zinc-50 border border-zinc-200'
                  }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <span className="opacity-60 font-medium">Transaction Status</span>
                    <span
                      className={`font-extrabold uppercase ${
                        isSuccess ? 'text-[#00C37A]' : 'text-amber-400'
                      }`}
                    >
                      {resolvedModalReceipt.processingStatus}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="opacity-60 font-medium">Ref ID</span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        id="receive_receipt_ref_id"
                        className="font-mono font-bold select-all truncate"
                      >
                        {resolvedModalReceipt.refId}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyClipboard(resolvedModalReceipt.refId, 'Reference ID')}
                        className="p-1 rounded hover:bg-[#00C37A]/15 text-[#00C37A] cursor-pointer"
                        title="Copy Ref ID"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="opacity-60 font-medium">Sender Name</span>
                    <span id="receive_receipt_sender_name" className="font-bold text-right truncate max-w-[60%]">
                      {resolvedModalReceipt.senderName}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="opacity-60 font-medium">Sender Bank</span>
                    <span id="receive_receipt_sender_bank" className="font-bold text-right truncate max-w-[60%]">
                      {resolvedModalReceipt.bankName}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="opacity-60 font-medium">Sender Account Number</span>
                    <span id="receive_receipt_sender_acct" className="font-mono font-bold select-all">
                      {resolvedModalReceipt.accountNo}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="opacity-60 font-medium">Transaction Fee</span>
                    <span className="font-bold text-[#00C37A]">Free</span>
                  </div>

                  <div className="flex justify-between items-center gap-2">
                    <span className="opacity-60 font-medium">Timestamp</span>
                    <span className="font-semibold text-right">{resolvedModalReceipt.timeStr}</span>
                  </div>
                </div>

                {/* Download / Print Actions */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    id="receive_receipt_download_btn"
                    type="button"
                    onClick={() => downloadReceiptAsImage(resolvedModalReceipt)}
                    className={`py-2.5 px-3 rounded-xl text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 border cursor-pointer active:scale-95 transition ${
                      monipayTheme === 'dark'
                        ? 'bg-zinc-900 border-zinc-700 text-zinc-200 hover:bg-zinc-800'
                        : 'bg-zinc-100 border-zinc-300 text-zinc-800 hover:bg-zinc-200'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5 text-[#00C37A]" /> Download
                  </button>

                  <button
                    id="receive_receipt_print_btn"
                    type="button"
                    onClick={() => printReceiptPDF(resolvedModalReceipt)}
                    className="py-2.5 px-3 rounded-xl text-[10.5px] font-extrabold flex items-center justify-center gap-1.5 bg-[#00C37A] text-black hover:bg-emerald-400 cursor-pointer active:scale-95 transition"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Live Buy BTC Modal (NGN -> BTCgo) */}
      <BuyBtcModal
        open={buyBtcOpen}
        onClose={() => setBuyBtcOpen(false)}
        sourceApp="MoniPay"
        balances={{ NGN: availableBalance }}
        allowedCurrencies={['NGN']}
        defaultCurrency="NGN"
        onConfirmPurchase={({ fiatAmount, usdAmount, btcAmount, btcPriceAtTx }) => {
          const nowMs = getSimulatedTime();
          const timeStr = formatOPayDateTime(nowMs);
          setAvailableBalance((prev) => {
            const next = Math.max(0, Number((prev - fiatAmount).toFixed(2)));
            localStorage.setItem('monipay_balance', String(next));
            return next;
          });
          const newTx: Transaction = {
            id: `tx_btc_buy_${nowMs}_${Math.floor(Math.random() * 999)}`,
            type: 'outbound',
            title: 'Buy BTC (BTCgo)',
            subtitle: `${btcAmount.toFixed(8)} BTC • $${usdAmount.toFixed(2)}`,
            amount: fiatAmount,
            timestampMs: nowMs,
            timeStr,
            category: 'Transfers',
            txType: 'Withdrawal',
            refId: `MP-BTC-${Math.floor(100000 + Math.random() * 900000)}`,
            fee: 0,
            receiverName: 'BTCgo Wallet',
            bankName: 'BTCgo Exchange',
            processingStatus: 'Successful',
          };
          setTransactions((prev) => {
            const next = [newTx, ...prev];
            try {
              localStorage.setItem('monipay_transactions', JSON.stringify(next));
            } catch {
              // ignore
            }
            return next;
          });
          addLog(`MoniPay: Purchased ${btcAmount.toFixed(8)} BTC for ₦${fiatAmount.toLocaleString()}. Crediting BTCgo in 3s.`);

          // Invisible 3-second delay before crediting BTCgo + dual emails
          const holder = profileName || 'Account Holder';
          window.setTimeout(() => {
            creditBtcgoFromPurchase({
              sourceApp: 'MoniPay',
              fiatCurrency: 'NGN',
              fiatAmount,
              usdAmount,
              btcAmount,
              btcPriceAtTx,
              accountHolder: holder,
            });
          }, 3000);
        }}
      />
    </div>
  );
};
