import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowUpRight,
  ArrowDownLeft,
  Settings,
  Copy,
  Check,
  X,
  Sun,
  Moon,
  TrendingUp,
  TrendingDown,
  Building2,
  Coins,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  Banknote,
  AlertCircle,
  User
} from 'lucide-react';
import {
  findKashUserByBtcAddress,
  creditKashFromExternal,
  type KashUserProfile,
} from '../lib/kash';

interface BTCgoAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

export interface BTCTransaction {
  id: string;
  refId: string;
  type: 'Received' | 'Sent' | 'Transfer to Polynational';
  direction: 'incoming' | 'outgoing';
  btcAmount: number;
  usdAmount: number;
  btcPriceAtTx: number;
  addressOrDest: string;
  timestamp: string;
}

const MIN_BTC_PRICE = 55000;
const MAX_BTC_PRICE = 80000;
const BASE_BTC_PRICE = 64476.34;

const generateBtcAddress = (): string => {
  const charset = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
  let suffix = '';
  for (let i = 0; i < 38; i++) {
    suffix += charset[Math.floor(Math.random() * charset.length)];
  }
  return `bc1q${suffix}`; // Strictly 4 + 38 = 42 characters
};

const generateTxId16 = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let res = '';
  for (let i = 0; i < 16; i++) {
    res += chars[Math.floor(Math.random() * chars.length)];
  }
  return res;
};

const formatBtc = (amount: number): string => {
  if (!isFinite(amount) || isNaN(amount)) return '0.00000000';
  return Math.max(0, amount).toFixed(8);
};

const formatUsd = (amount: number): string => {
  if (!isFinite(amount) || isNaN(amount)) return '0.00';
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
};

export const BTCgoApp: React.FC<BTCgoAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog
}) => {
  // User Name & Theme persisted in localStorage
  const [userName, setUserName] = useState<string>(() => {
    const saved = localStorage.getItem('btcgo_user_name');
    if (saved && saved.trim()) return saved;
    const fn = localStorage.getItem('ios_firstName') || 'Edward';
    const ln = localStorage.getItem('ios_lastName') || 'Azubuike';
    return `${fn} ${ln}`.trim();
  });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('btcgo_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  // BTC Balance persisted in localStorage
  const [btcBalance, setBtcBalance] = useState<number>(() => {
    const saved = localStorage.getItem('btcgo_btc_balance');
    if (saved !== null) {
      const parsed = parseFloat(saved);
      if (!isNaN(parsed) && parsed >= 0) return parsed;
    }
    return 0;
  });

  // Live Market Engine: base $64,476.34, bounds $55,000 - $80,000
  const [btcPrice, setBtcPrice] = useState<number>(() => {
    const saved = localStorage.getItem('btcgo_market_price');
    if (saved) {
      const parsed = parseFloat(saved);
      if (!isNaN(parsed) && parsed >= MIN_BTC_PRICE && parsed <= MAX_BTC_PRICE) {
        return parsed;
      }
    }
    return BASE_BTC_PRICE;
  });
  const [prevPrice, setPrevPrice] = useState<number>(BASE_BTC_PRICE);
  const [priceHistory, setPriceHistory] = useState<number[]>(() => {
    const initial = [];
    let p = BASE_BTC_PRICE;
    for (let i = 0; i < 16; i++) {
      initial.push(p);
      const pct = 0.0005 + Math.random() * 0.0015;
      p = Math.min(MAX_BTC_PRICE, Math.max(MIN_BTC_PRICE, p * (1 + (Math.random() < 0.5 ? -1 : 1) * pct)));
    }
    return initial;
  });

  // Transactions persisted in localStorage
  const [transactions, setTransactions] = useState<BTCTransaction[]>(() => {
    const saved = localStorage.getItem('btcgo_transactions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
    }
    return [];
  });

  // Navigation / Modal States
  const [activeTab, setActiveTab] = useState<'home' | 'trade' | 'predict' | 'explore'>('home');
  const [predictionDir, setPredictionDir] = useState<null | 'up' | 'down'>(null);
  const [activeModal, setActiveModal] = useState<
    null | 'receive' | 'send-choice' | 'send-btc' | 'send-polynational' | 'settings'
  >(null);
  const [selectedTx, setSelectedTx] = useState<BTCTransaction | null>(null);

  // Receive Form States
  const [receiveUnit, setReceiveUnit] = useState<'BTC' | 'USD'>('USD');
  const [receiveAmount, setReceiveAmount] = useState<string>('');
  const [receiveAddress, setReceiveAddress] = useState<string>(() => generateBtcAddress());
  const [receiveError, setReceiveError] = useState<string>('');

  // Send BTC Form States
  const [sendRecipientAddr, setSendRecipientAddr] = useState<string>('');
  const [sendBtcUnit, setSendBtcUnit] = useState<'BTC' | 'USD'>('USD');
  const [sendBtcAmount, setSendBtcAmount] = useState<string>('');
  const [sendBtcError, setSendBtcError] = useState<string>('');
  const [kashBtcRecipient, setKashBtcRecipient] = useState<KashUserProfile | null>(null);

  // Send to Polynational Form States
  const [polyUsdAmount, setPolyUsdAmount] = useState<string>('');
  const [polyError, setPolyError] = useState<string>('');

  // Settings Form State
  const [nameDraft, setNameDraft] = useState<string>(userName);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Persist states to localStorage
  useEffect(() => {
    localStorage.setItem('btcgo_user_name', userName);
  }, [userName]);

  useEffect(() => {
    localStorage.setItem('btcgo_theme', theme);
    window.dispatchEvent(new CustomEvent('btcgo_theme_changed', { detail: { theme } }));
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('btcgo_btc_balance', btcBalance.toString());
  }, [btcBalance]);

  useEffect(() => {
    localStorage.setItem('btcgo_market_price', btcPrice.toFixed(2));
  }, [btcPrice]);

  useEffect(() => {
    localStorage.setItem('btcgo_transactions', JSON.stringify(transactions));
  }, [transactions]);

  // Listen for external balance credits (e.g. KASH -> BTCgo withdrawals)
  useEffect(() => {
    const syncExternal = () => {
      const savedBal = localStorage.getItem('btcgo_btc_balance');
      if (savedBal !== null) {
        const parsed = parseFloat(savedBal);
        if (!isNaN(parsed) && parsed >= 0) setBtcBalance(parsed);
      }
      const savedTxs = localStorage.getItem('btcgo_transactions');
      if (savedTxs) {
        try {
          const parsed = JSON.parse(savedTxs);
          if (Array.isArray(parsed)) setTransactions(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('btcgo_external_update', syncExternal);
    return () => window.removeEventListener('btcgo_external_update', syncExternal);
  }, []);

  // Auto-resolve KASH 62-char bc1p address
  useEffect(() => {
    const addr = sendRecipientAddr.trim();
    if (!addr.startsWith('bc1p') || addr.length !== 62) {
      setKashBtcRecipient(null);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      const found = await findKashUserByBtcAddress(addr);
      if (!cancelled) setKashBtcRecipient(found);
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [sendRecipientAddr]);

  // Live Market Engine Tick (every 2.5 seconds, +/- 0.05% to 0.2%, bounded $55,000 - $80,000)
  useEffect(() => {
    const interval = setInterval(() => {
      setBtcPrice(current => {
        setPrevPrice(current);
        const pct = 0.0005 + Math.random() * 0.0015; // 0.05% to 0.20%
        const direction = Math.random() < 0.5 ? -1 : 1;
        let next = parseFloat((current * (1 + direction * pct)).toFixed(2));
        if (next < MIN_BTC_PRICE) next = MIN_BTC_PRICE;
        if (next > MAX_BTC_PRICE) next = MAX_BTC_PRICE;
        setPriceHistory(hist => [...hist.slice(-19), next]);
        return next;
      });
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  // Derived values
  const liveUsdBalance = btcBalance * btcPrice;
  const priceDelta = btcPrice - prevPrice;
  const priceDeltaPct = prevPrice > 0 ? (priceDelta / prevPrice) * 100 : 0;
  const balanceUsdDelta = btcBalance * priceDelta;
  const isPriceUp = priceDelta >= 0;
  const formattedDeltaUsd = `${balanceUsdDelta >= 0 ? '+' : '-'}$${formatUsd(Math.abs(balanceUsdDelta))}`;
  const formattedDeltaPct = `${priceDeltaPct >= 0 ? '+' : ''}${priceDeltaPct.toFixed(2)}%`;

  const currentPolynationalUsd = useMemo(() => {
    try {
      const polyBal = localStorage.getItem('polynationalBalance');
      const walletsStr = localStorage.getItem('polynational_wallets');
      if (walletsStr) {
        const wallets = JSON.parse(walletsStr);
        if (typeof wallets?.usd === 'number') return wallets.usd;
      }
      if (polyBal !== null) {
        const parsed = parseFloat(polyBal);
        if (!isNaN(parsed)) return parsed;
      }
    } catch (e) {}
    return 5000;
  }, [activeModal, transactions]);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Cross-app Email Dispatcher: updates gmailInbox in localStorage AND dispatches simulator Mail event
  const triggerWalletEmail = (subject: string, body: string, preview: string) => {
    const timeStr = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const emailEntry = {
      id: 'btcgo_mail_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      sender: 'BTCgo Wallet',
      senderEmail: 'alerts@btcgo.io',
      toName: userName,
      toEmail: `${userName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      subject,
      preview,
      body,
      time: timeStr,
      timestamp: systemTime.toISOString(),
      read: false
    };

    try {
      const existingStr = localStorage.getItem('gmailInbox');
      const existing = existingStr ? JSON.parse(existingStr) : [];
      const updated = Array.isArray(existing) ? [emailEntry, ...existing] : [emailEntry];
      localStorage.setItem('gmailInbox', JSON.stringify(updated));
    } catch (e) {
      localStorage.setItem('gmailInbox', JSON.stringify([emailEntry]));
    }

    window.dispatchEvent(
      new CustomEvent('send_virtual_mail', {
        detail: {
          sender: emailEntry.sender,
          senderEmail: emailEntry.senderEmail,
          toName: emailEntry.toName,
          toEmail: emailEntry.toEmail,
          subject: emailEntry.subject,
          preview: emailEntry.preview,
          body: emailEntry.body
        }
      })
    );
  };

  // 1. Receive BTC Handler
  const handleConfirmReceive = (e: React.FormEvent) => {
    e.preventDefault();
    setReceiveError('');

    const raw = parseFloat(receiveAmount);
    if (isNaN(raw) || raw <= 0) {
      setReceiveError('Enter a valid amount greater than 0.');
      return;
    }

    const btcAmount = receiveUnit === 'BTC' ? raw : raw / btcPrice;
    const usdAmount = receiveUnit === 'USD' ? raw : raw * btcPrice;
    const txId16 = generateTxId16();
    const timeStr =
      systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
      ', ' +
      systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newBalance = parseFloat((btcBalance + btcAmount).toFixed(8));
    setBtcBalance(newBalance);
    localStorage.setItem('btcgo_btc_balance', newBalance.toString());

    const newTx: BTCTransaction = {
      id: 'tx_' + Date.now(),
      refId: txId16,
      type: 'Received',
      direction: 'incoming',
      btcAmount,
      usdAmount,
      btcPriceAtTx: btcPrice,
      addressOrDest: receiveAddress,
      timestamp: timeStr
    };

    setTransactions(prev => [newTx, ...prev]);

    const subject = '🟢 Deposit Confirmed: Bitcoin (BTC) Received';
    const body = `Dear ${userName}, your deposit of ${formatBtc(btcAmount)} BTC (Current Value: $${formatUsd(usdAmount)}) has been successfully processed and credited to your wallet. Transaction ID: ${txId16}.`;
    triggerWalletEmail(subject, body, `Deposit of ${formatBtc(btcAmount)} BTC ($${formatUsd(usdAmount)}) confirmed.`);

    onTriggerNotification('BTCgo', `Received +${formatBtc(btcAmount)} BTC ($${formatUsd(usdAmount)})`);
    addLog(`BTCgo: Received ${formatBtc(btcAmount)} BTC ($${formatUsd(usdAmount)})`);

    setReceiveAmount('');
    setReceiveAddress(generateBtcAddress());
    setActiveModal(null);
  };

  // 2. Pathway A: Send BTC Handler
  const handleConfirmSendBtc = (e: React.FormEvent) => {
    e.preventDefault();
    setSendBtcError('');

    const recipient = sendRecipientAddr.trim();
    if (!recipient) {
      setSendBtcError('Please enter a recipient BTC address.');
      return;
    }
    if (recipient.length < 14) {
      setSendBtcError('Recipient address looks too short. Enter a valid BTC address.');
      return;
    }

    const raw = parseFloat(sendBtcAmount);
    if (isNaN(raw) || raw <= 0) {
      setSendBtcError('Enter a valid amount greater than 0.');
      return;
    }

    const btcToSend = sendBtcUnit === 'BTC' ? raw : raw / btcPrice;
    const usdEquivalent = sendBtcUnit === 'USD' ? raw : raw * btcPrice;

    if (btcToSend > btcBalance + 1e-10) {
      setSendBtcError(`Insufficient BTC balance. Available: ${formatBtc(btcBalance)} BTC.`);
      return;
    }

    const remainingBtc = Math.max(0, parseFloat((btcBalance - btcToSend).toFixed(8)));
    const refId16 = generateTxId16();
    const timeStr =
      systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
      ', ' +
      systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setBtcBalance(remainingBtc);
    localStorage.setItem('btcgo_btc_balance', remainingBtc.toString());

    const newTx: BTCTransaction = {
      id: 'tx_' + Date.now(),
      refId: refId16,
      type: 'Sent',
      direction: 'outgoing',
      btcAmount: btcToSend,
      usdAmount: usdEquivalent,
      btcPriceAtTx: btcPrice,
      addressOrDest: recipient,
      timestamp: timeStr
    };

    setTransactions(prev => [newTx, ...prev]);

    const subject = '🔴 Withdrawal Alert: BTC Sent';
    const body = `Dear ${userName}, your withdrawal of ${formatBtc(btcToSend)} BTC (Current Value: $${formatUsd(usdEquivalent)}) to address ${recipient} is confirmed. Remaining balance: ${formatBtc(remainingBtc)}. Reference: ${refId16}.`;
    triggerWalletEmail(subject, body, `Sent ${formatBtc(btcToSend)} BTC ($${formatUsd(usdEquivalent)}) to ${recipient.slice(0, 12)}...`);

    onTriggerNotification('BTCgo', `Sent -${formatBtc(btcToSend)} BTC ($${formatUsd(usdEquivalent)})`);
    addLog(`BTCgo: Sent ${formatBtc(btcToSend)} BTC to ${recipient}`);

    if (kashBtcRecipient && kashBtcRecipient.btcAddress === recipient) {
      void creditKashFromExternal({
        recipientUsername: kashBtcRecipient.username,
        currency: 'btc',
        amount: btcToSend,
        usdEquivalent,
        btcPriceAtTx: btcPrice,
        channel: 'BTCgo',
        senderDisplayName: userName,
        refId: refId16,
      });
    }

    setSendRecipientAddr('');
    setSendBtcAmount('');
    setKashBtcRecipient(null);
    setActiveModal(null);
  };

  // 3. Pathway B: Send to Polynational Handler
  const handleConfirmSendPolynational = (e: React.FormEvent) => {
    e.preventDefault();
    setPolyError('');

    const usdAmount = parseFloat(polyUsdAmount);
    if (isNaN(usdAmount) || usdAmount <= 0) {
      setPolyError('Enter a valid USD amount greater than 0.');
      return;
    }

    const btcToDeduct = usdAmount / btcPrice;
    if (btcToDeduct > btcBalance + 1e-10) {
      setPolyError(
        `Insufficient BTC balance. Need ${formatBtc(btcToDeduct)} BTC, have ${formatBtc(btcBalance)} BTC.`
      );
      return;
    }

    const remainingBtc = Math.max(0, parseFloat((btcBalance - btcToDeduct).toFixed(8)));
    const refId16 = generateTxId16();
    const timeStr =
      systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
      ', ' +
      systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Deduct from BTCgo balance
    setBtcBalance(remainingBtc);
    localStorage.setItem('btcgo_btc_balance', remainingBtc.toString());

    // Update Polynational balance (both polynationalBalance key and polynational_wallets.usd for live Polynational app sync)
    let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = {
      usd: 5000,
      eur: 4200,
      gbp: 3500,
      ngn: 1500000
    };
    try {
      const walletsStr = localStorage.getItem('polynational_wallets');
      if (walletsStr) {
        wallets = { ...wallets, ...JSON.parse(walletsStr) };
      } else {
        const polyBalStr = localStorage.getItem('polynationalBalance');
        if (polyBalStr !== null && !isNaN(parseFloat(polyBalStr))) {
          wallets.usd = parseFloat(polyBalStr);
        }
      }
    } catch (e) {}

    const prevPolyBalRaw = localStorage.getItem('polynationalBalance');
    const basePolyBal =
      prevPolyBalRaw !== null && !isNaN(parseFloat(prevPolyBalRaw))
        ? parseFloat(prevPolyBalRaw)
        : wallets.usd;

    const updatedWalletsUsd = parseFloat((wallets.usd + usdAmount).toFixed(2));
    const updatedPolyKey = parseFloat((basePolyBal + usdAmount).toFixed(2));

    wallets.usd = updatedWalletsUsd;
    localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
    localStorage.setItem('polynationalBalance', updatedPolyKey.toString());

    try {
      const pnTxsStr = localStorage.getItem('polynational_transactions') || '[]';
      const pnTxs = JSON.parse(pnTxsStr);
      if (Array.isArray(pnTxs)) {
        pnTxs.unshift({
          id: 'pn_btcgo_' + Date.now(),
          type: 'Credit',
          source: `BTCgo Crypto Transfer (${formatBtc(btcToDeduct)} BTC)`,
          amount: parseFloat(usdAmount.toFixed(2)),
          currency: 'USD',
          timestamp: timeStr
        });
        localStorage.setItem('polynational_transactions', JSON.stringify(pnTxs));
      }
    } catch (e) {}

    window.dispatchEvent(new Event('polynational_external_update'));

    const newTx: BTCTransaction = {
      id: 'tx_' + Date.now(),
      refId: refId16,
      type: 'Transfer to Polynational',
      direction: 'outgoing',
      btcAmount: btcToDeduct,
      usdAmount,
      btcPriceAtTx: btcPrice,
      addressOrDest: 'Polynational Bank (USD Wallet)',
      timestamp: timeStr
    };

    setTransactions(prev => [newTx, ...prev]);

    const subject = '↗️ Transfer Successful: Polynational Bank';
    const body = `Dear ${userName}, your inter-app transfer of $${formatUsd(usdAmount)} to Polynational Bank was successful. ${formatBtc(btcToDeduct)} BTC has been deducted from your wallet. Your new balance is ${formatBtc(remainingBtc)} BTC. Reference: ${refId16}.`;
    triggerWalletEmail(subject, body, `Transferred $${formatUsd(usdAmount)} (${formatBtc(btcToDeduct)} BTC) to Polynational Bank.`);

    // Trigger Polynational Swiss Bank Incoming Transfer confirmation email
    let polyUserName = userName;
    try {
      const polyProfStr = localStorage.getItem('polynational_profile');
      if (polyProfStr) {
        const polyProf = JSON.parse(polyProfStr);
        if (polyProf?.name) polyUserName = polyProf.name;
      }
    } catch (e) {}

    const random14Digits = Array.from({ length: 14 }, (_, idx) =>
      idx === 0 ? Math.floor(1 + Math.random() * 9) : Math.floor(Math.random() * 10)
    ).join('');
    const valueDateStr = `${systemTime.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })}, ${systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const polyMailSubject = '🟢 Incoming Transfer: Executed Successfully';
    const polyMailBody = `Dear ${polyUserName},\n\nWe are pleased to advise that your Currency Swap order has been executed successfully on our elite Swiss ledger network.\n\nExecution Details:\n- Exchange Ref: PN-EXCH-${random14Digits}\n- Sold Amount: ${formatBtc(btcToDeduct)} (BTC)\n- Purchased Amount: $${formatUsd(usdAmount)} (USD)\n- Execution Rate: 1 BTC = ${formatUsd(btcPrice)} USD\n- Value Date: ${valueDateStr}\n\nYour portfolio state balances have updated live. Thank you for banking with Polynational Asset Management.`;
    const polyMailEntry = {
      id: 'pn_btcgo_mail_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      sender: 'Polynational Swiss Bank',
      senderEmail: 'ledger@polynational.ch',
      toName: polyUserName,
      toEmail: `${polyUserName.toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      subject: polyMailSubject,
      preview: `Incoming Currency Swap of $${formatUsd(usdAmount)} USD (${formatBtc(btcToDeduct)} BTC) executed.`,
      body: polyMailBody,
      time: systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      timestamp: systemTime.toISOString(),
      read: false
    };

    try {
      const existingStr = localStorage.getItem('gmailInbox');
      const existing = existingStr ? JSON.parse(existingStr) : [];
      const updated = Array.isArray(existing) ? [polyMailEntry, ...existing] : [polyMailEntry];
      localStorage.setItem('gmailInbox', JSON.stringify(updated));
    } catch (e) {
      localStorage.setItem('gmailInbox', JSON.stringify([polyMailEntry]));
    }

    window.dispatchEvent(
      new CustomEvent('send_virtual_mail', {
        detail: {
          sender: polyMailEntry.sender,
          senderEmail: polyMailEntry.senderEmail,
          toName: polyMailEntry.toName,
          toEmail: polyMailEntry.toEmail,
          subject: polyMailEntry.subject,
          preview: polyMailEntry.preview,
          body: polyMailEntry.body
        }
      })
    );

    onTriggerNotification('BTCgo', `Sent $${formatUsd(usdAmount)} to Polynational Bank`);
    addLog(`BTCgo: Transferred $${formatUsd(usdAmount)} (${formatBtc(btcToDeduct)} BTC) to Polynational`);

    setPolyUsdAmount('');
    setActiveModal(null);
  };

  // Save Settings
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (cleaned) {
      setUserName(cleaned);
    }
    setActiveModal(null);
  };

  // Mini SVG sparkline for live market price
  const sparklinePoints = useMemo(() => {
    if (priceHistory.length < 2) return '';
    const min = Math.min(...priceHistory);
    const max = Math.max(...priceHistory);
    const range = max - min || 1;
    const width = 120;
    const height = 32;
    return priceHistory
      .map((val, idx) => {
        const x = (idx / (priceHistory.length - 1)) * width;
        const y = height - ((val - min) / range) * (height - 6) - 3;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [priceHistory]);

  const isDark = theme === 'dark';

  // Surface tokens matching screenshot's pure obsidian & soft charcoal cards
  const bgCanvas = isDark ? 'bg-[#000000] text-white' : 'bg-[#F8FAFC] text-slate-900';
  const surfaceCard = isDark
    ? 'bg-[#161618] border-white/[0.06]'
    : 'bg-white border-slate-200 shadow-xs';
  const surfaceMuted = isDark ? 'bg-[#1E1E22] border-white/[0.08]' : 'bg-slate-100 border-slate-200';
  const textMuted = isDark ? 'text-zinc-400' : 'text-slate-500';
  const dividerClass = isDark ? 'border-white/[0.08]' : 'border-slate-200';
  const inputClass = isDark
    ? 'bg-[#0C0C0E] border-zinc-700/80 text-white placeholder:text-zinc-500 focus:border-amber-500'
    : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-amber-500';

  const receiveConvertedText = useMemo(() => {
    const val = parseFloat(receiveAmount);
    if (isNaN(val) || val <= 0) return null;
    if (receiveUnit === 'BTC') {
      return `≈ $${formatUsd(val * btcPrice)} USD`;
    }
    return `≈ ${formatBtc(val / btcPrice)} BTC`;
  }, [receiveAmount, receiveUnit, btcPrice]);

  const sendBtcConvertedText = useMemo(() => {
    const val = parseFloat(sendBtcAmount);
    if (isNaN(val) || val <= 0) return null;
    if (sendBtcUnit === 'BTC') {
      return `≈ $${formatUsd(val * btcPrice)} USD`;
    }
    return `≈ ${formatBtc(val / btcPrice)} BTC`;
  }, [sendBtcAmount, sendBtcUnit, btcPrice]);

  const polyConvertedBtc = useMemo(() => {
    const val = parseFloat(polyUsdAmount);
    if (isNaN(val) || val <= 0) return null;
    return val / btcPrice;
  }, [polyUsdAmount, btcPrice]);

  return (
    <div
      id="btcgo_app_container"
      className={`flex flex-col h-full w-full ${bgCanvas} font-sans select-none relative overflow-hidden transition-colors duration-200`}
    >
      {/* Top Pill Navigation Bar (matching attached screenshot) */}
      <header className="px-4 pt-12 pb-3 flex items-center gap-2 shrink-0 overflow-x-auto scrollbar-none">
        <button
          id="btcgo_open_settings_btn"
          type="button"
          onClick={() => {
            setNameDraft(userName);
            setActiveModal('settings');
          }}
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition active:scale-95 cursor-pointer border ${
            isDark
              ? 'bg-[#1B1B1E] border-white/10 text-zinc-200 hover:bg-[#26262B]'
              : 'bg-slate-200 border-slate-300 text-slate-700 hover:bg-slate-300'
          }`}
          aria-label="Wallet Settings"
          title="Wallet Settings"
        >
          <User className="w-5 h-5" />
        </button>

        {(
          [
            { id: 'home', label: 'Home' },
            { id: 'trade', label: 'Trade' },
            { id: 'predict', label: 'Predict' },
            { id: 'explore', label: 'Explore' },
          ] as const
        ).map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`btcgo_tab_${tab.id}`}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-10 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition active:scale-95 cursor-pointer border ${
                isActive
                  ? isDark
                    ? 'bg-white text-black border-white'
                    : 'bg-slate-900 text-white border-slate-900'
                  : isDark
                    ? 'bg-[#141416] text-zinc-200 border-white/[0.08] hover:bg-[#1E1E22]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </header>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8 space-y-5 scrollbar-none">
        {activeTab === 'home' && (
          <>
            {/* Account Header + Hero Balance */}
            <section className="space-y-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setNameDraft(userName);
                  setActiveModal('settings');
                }}
                className={`inline-flex items-center gap-1 text-[14px] font-semibold cursor-pointer active:opacity-70 transition ${
                  isDark ? 'text-zinc-200' : 'text-slate-700'
                }`}
              >
                <span>Account 1</span>
                <ChevronDown className="w-4 h-4 opacity-80" />
              </button>

              <h1
                id="btcgo_total_usd_balance"
                className="text-[44px] leading-[1.06] font-bold tracking-tight tabular-nums"
              >
                ${formatUsd(liveUsdBalance)}
              </h1>

              <div className="flex items-center gap-2 pt-0.5">
                <span
                  className={`text-[14px] font-semibold tabular-nums ${
                    isDark ? 'text-zinc-100' : 'text-slate-800'
                  }`}
                >
                  {formattedDeltaUsd}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-[12px] font-bold tabular-nums ${
                    priceDelta === 0
                      ? isDark
                        ? 'bg-[#2C2C30] text-zinc-200'
                        : 'bg-slate-200 text-slate-700'
                      : isPriceUp
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {formattedDeltaPct}
                </span>
              </div>
            </section>

            {/* Cash Row Card */}
            <button
              id="btcgo_cash_card_btn"
              type="button"
              onClick={() => {
                setPolyError('');
                setActiveModal('send-polynational');
              }}
              className={`w-full rounded-[22px] border px-4 py-4 flex items-center justify-between transition active:scale-[0.99] cursor-pointer ${surfaceCard}`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    isDark ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  <Banknote className="w-5 h-5" />
                </div>
                <span className="text-[16px] font-bold tracking-tight">Cash</span>
              </div>
              <span className="text-[16px] font-bold tabular-nums">$0.00</span>
            </button>

            {/* Tokens Section (BTC instead of USDT) */}
            <section className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => setActiveTab('trade')}
                className="inline-flex items-center gap-1 text-[20px] font-bold tracking-tight cursor-pointer active:opacity-75"
              >
                <span>Tokens</span>
                <ChevronRight className="w-5 h-5 opacity-75" />
              </button>

              <button
                id="btcgo_btc_token_row"
                type="button"
                onClick={() => setActiveTab('trade')}
                className={`w-full rounded-[22px] border px-4 py-4 flex items-center justify-between gap-3 text-left transition active:scale-[0.99] cursor-pointer ${surfaceCard}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-[#F7931A] flex items-center justify-center shrink-0 shadow-sm">
                    <span className="text-white font-black text-xl leading-none">₿</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold leading-tight">BTC</p>
                    <p
                      id="btcgo_total_btc_balance"
                      className={`text-[12.5px] font-medium tabular-nums truncate mt-0.5 ${textMuted}`}
                    >
                      {btcBalance.toFixed(5)} BTC
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[16px] font-bold tabular-nums leading-tight">
                    ${formatUsd(liveUsdBalance)}
                  </p>
                  <p
                    className={`text-[12.5px] font-medium tabular-nums mt-0.5 ${
                      priceDelta === 0
                        ? textMuted
                        : isPriceUp
                          ? isDark
                            ? 'text-zinc-200'
                            : 'text-emerald-600'
                          : 'text-rose-400'
                    }`}
                  >
                    {formattedDeltaUsd}
                  </p>
                </div>
              </button>
            </section>

            {/* Quick Send & Receive Actions */}
            <section className="grid grid-cols-2 gap-3 pt-1">
              <button
                id="btcgo_receive_btn"
                type="button"
                onClick={() => {
                  setReceiveError('');
                  setReceiveAddress(generateBtcAddress());
                  setActiveModal('receive');
                }}
                className={`min-h-[48px] rounded-full border font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer ${
                  isDark
                    ? 'bg-[#161618] hover:bg-[#202024] border-white/10 text-white'
                    : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-900 shadow-xs'
                }`}
              >
                <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
                <span>Receive</span>
              </button>

              <button
                id="btcgo_send_btn"
                type="button"
                onClick={() => setActiveModal('send-choice')}
                className={`min-h-[48px] rounded-full font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition cursor-pointer ${
                  isDark
                    ? 'bg-white hover:bg-zinc-200 text-black'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Send</span>
              </button>
            </section>

            {/* Recent Activity Preview */}
            {transactions.length > 0 && (
              <section className="space-y-2 pt-1">
                <div className="flex items-center justify-between px-0.5">
                  <h2 className="text-[14px] font-bold tracking-tight">Recent Activity</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('explore')}
                    className={`text-[12px] font-semibold cursor-pointer ${textMuted} hover:text-white`}
                  >
                    See all
                  </button>
                </div>
                <div className={`rounded-[22px] border divide-y overflow-hidden ${surfaceCard} ${dividerClass}`}>
                  {transactions.slice(0, 3).map(tx => {
                    const isIncoming = tx.direction === 'incoming';
                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
                          isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                              isIncoming ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {isIncoming ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold truncate">{tx.type}</p>
                            <p className={`text-[11px] truncate ${textMuted}`}>{tx.timestamp}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={`text-[13px] font-bold tabular-nums ${
                              isIncoming ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {isIncoming ? '+' : '-'}{tx.btcAmount.toFixed(5)} BTC
                          </p>
                          <p className={`text-[11px] tabular-nums ${textMuted}`}>
                            ${formatUsd(tx.usdAmount)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}

        {activeTab === 'trade' && (
          <section className="space-y-4 pt-1">
            <div className={`rounded-[24px] border p-5 space-y-4 ${surfaceCard}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#F7931A] flex items-center justify-center text-white font-black text-lg">
                    ₿
                  </div>
                  <div>
                    <p className="text-[15px] font-bold">Bitcoin (BTC)</p>
                    <p className={`text-[11px] ${textMuted}`}>Live Market Price</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tabular-nums ${
                    isPriceUp ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {isPriceUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {formattedDeltaPct}
                </span>
              </div>

              <div>
                <p id="btcgo_live_price" className="text-3xl font-bold tabular-nums tracking-tight">
                  ${formatUsd(btcPrice)}
                </p>
                <p className={`text-xs mt-1 tabular-nums ${textMuted}`}>
                  Holdings: {formatBtc(btcBalance)} BTC (${formatUsd(liveUsdBalance)})
                </p>
              </div>

              <svg
                width="100%"
                height="64"
                viewBox="0 0 120 32"
                preserveAspectRatio="none"
                className="overflow-visible"
                aria-hidden="true"
              >
                <polyline
                  fill="none"
                  stroke={isPriceUp ? '#10b981' : '#f43f5e'}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparklinePoints}
                />
              </svg>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setReceiveError('');
                  setReceiveAddress(generateBtcAddress());
                  setActiveModal('receive');
                }}
                className="min-h-[50px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
              >
                <ArrowDownLeft className="w-4 h-4" />
                Receive BTC
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('send-choice')}
                className={`min-h-[50px] rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer ${
                  isDark ? 'bg-white text-black hover:bg-zinc-200' : 'bg-slate-900 text-white'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                Send BTC
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setPolyError('');
                setActiveModal('send-polynational');
              }}
              className={`w-full rounded-[22px] border p-4 flex items-center justify-between transition active:scale-[0.99] cursor-pointer ${surfaceCard}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-sky-500/15 text-sky-400 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold">Send to Polynational</p>
                  <p className={`text-[11px] ${textMuted}`}>Convert BTC to Polynational USD</p>
                </div>
              </div>
              <ChevronRight className={`w-5 h-5 ${textMuted}`} />
            </button>
          </section>
        )}

        {activeTab === 'predict' && (
          <section className="space-y-4 pt-1">
            <div className={`rounded-[24px] border p-5 space-y-4 ${surfaceCard}`}>
              <div className="space-y-1">
                <p className={`text-[11px] font-semibold uppercase tracking-wider ${textMuted}`}>
                  BTC Price Move
                </p>
                <h2 className="text-xl font-bold tracking-tight">Will BTC go Up or Down next?</h2>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold tabular-nums">${formatUsd(btcPrice)}</span>
                <span className={`text-xs font-bold tabular-nums ${isPriceUp ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formattedDeltaPct}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPredictionDir('up')}
                  className={`min-h-[48px] rounded-2xl border font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                    predictionDir === 'up'
                      ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                      : 'bg-emerald-500/12 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  Up
                </button>
                <button
                  type="button"
                  onClick={() => setPredictionDir('down')}
                  className={`min-h-[48px] rounded-2xl border font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                    predictionDir === 'down'
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-rose-500/12 text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                  }`}
                >
                  <TrendingDown className="w-4 h-4" />
                  Down
                </button>
              </div>
              {predictionDir && (
                <p className={`text-xs font-medium ${textMuted}`}>
                  Current pick: <span className="font-bold text-white uppercase">{predictionDir}</span> · Range ${formatUsd(MIN_BTC_PRICE)} – ${formatUsd(MAX_BTC_PRICE)}
                </p>
              )}
            </div>
          </section>
        )}

        {activeTab === 'explore' && (
          <section className="space-y-3 pt-1">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-base font-bold tracking-tight">Transaction History</h2>
              <span className={`text-xs tabular-nums ${textMuted}`}>
                {transactions.length} {transactions.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {transactions.length === 0 ? (
              <div className={`rounded-[22px] border p-6 text-center space-y-2 ${surfaceCard}`}>
                <div className="w-10 h-10 rounded-full bg-[#F7931A]/15 text-[#F7931A] flex items-center justify-center mx-auto">
                  <Coins className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold">No transactions yet</p>
                <p className={`text-[11px] leading-relaxed ${textMuted}`}>
                  Tap Receive on Home to deposit BTC into your wallet.
                </p>
              </div>
            ) : (
              <div className={`rounded-[22px] border divide-y overflow-hidden ${surfaceCard} ${dividerClass}`}>
                {transactions.map(tx => {
                  const isIncoming = tx.direction === 'incoming';
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => setSelectedTx(tx)}
                      className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 transition cursor-pointer ${
                        isDark ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                            isIncoming ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {isIncoming ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-bold truncate ${isIncoming ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {tx.type}
                          </p>
                          <p className={`text-[11px] truncate ${textMuted}`}>
                            {tx.timestamp} · {tx.addressOrDest}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-xs font-bold tabular-nums ${isIncoming ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isIncoming ? '+' : '-'}{formatBtc(tx.btcAmount)} BTC
                        </p>
                        <p className={`text-[11px] tabular-nums ${textMuted}`}>
                          ${formatUsd(tx.usdAmount)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* MODAL: RECEIVE BTC */}
      {activeModal === 'receive' && (
        <div className="absolute inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center">
          <div
            className={`w-full rounded-t-3xl border-t p-5 pb-7 space-y-4 max-h-[88%] overflow-y-auto ${
              isDark ? 'bg-[#121722] border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Receive Bitcoin</h3>
              <button
                onClick={() => setActiveModal(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-zinc-500/15 cursor-pointer"
                aria-label="Close Receive modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Generated 42-char bc1q Address Box */}
            <div className={`rounded-2xl border p-3.5 space-y-2 ${surfaceMuted}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-medium ${textMuted}`}>
                  Deposit Address (Native SegWit)
                </span>
                <button
                  type="button"
                  onClick={() => setReceiveAddress(generateBtcAddress())}
                  className="text-[11px] font-semibold text-amber-500 hover:text-amber-400 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> New Address
                </button>
              </div>
              <p
                id="btcgo_generated_address"
                className="text-[11px] font-mono break-all leading-relaxed select-all font-semibold"
              >
                {receiveAddress}
              </p>
              <button
                type="button"
                onClick={() => handleCopy(receiveAddress, 'recv_addr')}
                className={`w-full min-h-[40px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isDark
                    ? 'bg-[#121722] border-zinc-700 hover:bg-zinc-800'
                    : 'bg-white border-slate-300 hover:bg-slate-50'
                }`}
              >
                {copiedId === 'recv_addr' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span className="text-emerald-500">Address Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>
            </div>

            <form onSubmit={handleConfirmReceive} className="space-y-3.5">
              {/* Unit Toggle */}
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold">Deposit Amount</label>
                <div className={`flex p-0.5 rounded-xl border ${surfaceMuted}`}>
                  <button
                    type="button"
                    onClick={() => setReceiveUnit('USD')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      receiveUnit === 'USD'
                        ? 'bg-amber-500 text-zinc-950'
                        : textMuted
                    }`}
                  >
                    USD
                  </button>
                  <button
                    type="button"
                    onClick={() => setReceiveUnit('BTC')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      receiveUnit === 'BTC'
                        ? 'bg-amber-500 text-zinc-950'
                        : textMuted
                    }`}
                  >
                    BTC
                  </button>
                </div>
              </div>

              <div>
                <input
                  id="btcgo_receive_amount_input"
                  type="number"
                  step="any"
                  min="0"
                  placeholder={receiveUnit === 'USD' ? 'e.g. 2500.00' : 'e.g. 0.05'}
                  value={receiveAmount}
                  onChange={e => setReceiveAmount(e.target.value)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm font-mono font-bold focus:outline-none ${inputClass}`}
                />
                {receiveConvertedText && (
                  <p className={`text-xs font-mono mt-1.5 ${textMuted}`}>{receiveConvertedText}</p>
                )}
              </div>

              {receiveError && (
                <div className="flex items-center gap-2 text-xs text-rose-500 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{receiveError}</span>
                </div>
              )}

              <button
                id="btcgo_confirm_receive_btn"
                type="submit"
                className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-sm transition active:scale-[0.98] cursor-pointer"
              >
                Confirm Deposit
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SEND PATHWAY PICKER */}
      {activeModal === 'send-choice' && (
        <div className="absolute inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center">
          <div
            className={`w-full rounded-t-3xl border-t p-5 pb-7 space-y-3.5 ${
              isDark ? 'bg-[#121722] border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Choose Send Method</h3>
              <button
                onClick={() => setActiveModal(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-zinc-500/15 cursor-pointer"
                aria-label="Close Send choice"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              id="btcgo_pathway_btc_btn"
              onClick={() => {
                setSendBtcError('');
                setActiveModal('send-btc');
              }}
              className={`w-full p-4 rounded-2xl border flex items-center justify-between text-left transition active:scale-[0.99] cursor-pointer ${surfaceMuted}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">Send BTC</p>
                  <p className={`text-xs ${textMuted}`}>Withdraw to external Bitcoin address</p>
                </div>
              </div>
              <ChevronRight className={`w-5 h-5 ${textMuted}`} />
            </button>

            <button
              id="btcgo_pathway_polynational_btn"
              onClick={() => {
                setPolyError('');
                setActiveModal('send-polynational');
              }}
              className={`w-full p-4 rounded-2xl border flex items-center justify-between text-left transition active:scale-[0.99] cursor-pointer ${surfaceMuted}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">Send to Polynational</p>
                  <p className={`text-xs ${textMuted}`}>Convert BTC & credit Polynational Bank USD</p>
                </div>
              </div>
              <ChevronRight className={`w-5 h-5 ${textMuted}`} />
            </button>
          </div>
        </div>
      )}

      {/* MODAL: PATHWAY A - SEND BTC */}
      {activeModal === 'send-btc' && (
        <div className="absolute inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center">
          <div
            className={`w-full rounded-t-3xl border-t p-5 pb-7 space-y-4 max-h-[88%] overflow-y-auto ${
              isDark ? 'bg-[#121722] border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Send Bitcoin</h3>
              <button
                onClick={() => setActiveModal(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-zinc-500/15 cursor-pointer"
                aria-label="Close Send BTC modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-xs ${surfaceMuted}`}>
              <span className={textMuted}>Available</span>
              <span className="font-mono font-bold tabular-nums">
                {formatBtc(btcBalance)} BTC (${formatUsd(liveUsdBalance)})
              </span>
            </div>

            <form onSubmit={handleConfirmSendBtc} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold block">Recipient BTC Address</label>
                <input
                  id="btcgo_send_recipient_input"
                  type="text"
                  placeholder="bc1q... or KASH bc1p..."
                  value={sendRecipientAddr}
                  onChange={e => setSendRecipientAddr(e.target.value)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl border text-xs font-mono focus:outline-none ${inputClass}`}
                />
                {kashBtcRecipient && (
                  <p className="text-[11px] font-bold text-emerald-500">
                    ✓ KASH Account: {kashBtcRecipient.fullName} (@{kashBtcRecipient.username})
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Amount</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSendBtcAmount(
                          sendBtcUnit === 'BTC' ? formatBtc(btcBalance) : liveUsdBalance.toFixed(2)
                        )
                      }
                      className="text-[11px] font-bold text-amber-500 hover:text-amber-400 cursor-pointer"
                    >
                      Max
                    </button>
                    <div className={`flex p-0.5 rounded-xl border ${surfaceMuted}`}>
                      <button
                        type="button"
                        onClick={() => setSendBtcUnit('USD')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          sendBtcUnit === 'USD' ? 'bg-amber-500 text-zinc-950' : textMuted
                        }`}
                      >
                        USD
                      </button>
                      <button
                        type="button"
                        onClick={() => setSendBtcUnit('BTC')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                          sendBtcUnit === 'BTC' ? 'bg-amber-500 text-zinc-950' : textMuted
                        }`}
                      >
                        BTC
                      </button>
                    </div>
                  </div>
                </div>

                <input
                  id="btcgo_send_amount_input"
                  type="number"
                  step="any"
                  min="0"
                  placeholder={sendBtcUnit === 'USD' ? '0.00' : '0.00000000'}
                  value={sendBtcAmount}
                  onChange={e => setSendBtcAmount(e.target.value)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm font-mono font-bold focus:outline-none ${inputClass}`}
                />
                {sendBtcConvertedText && (
                  <p className={`text-xs font-mono ${textMuted}`}>{sendBtcConvertedText}</p>
                )}
              </div>

              {sendBtcError && (
                <div className="flex items-center gap-2 text-xs text-rose-500 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{sendBtcError}</span>
                </div>
              )}

              <button
                id="btcgo_confirm_send_btc_btn"
                type="submit"
                className="w-full min-h-[48px] rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold text-sm transition active:scale-[0.98] cursor-pointer"
              >
                Send Bitcoin
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PATHWAY B - SEND TO POLYNATIONAL */}
      {activeModal === 'send-polynational' && (
        <div className="absolute inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center">
          <div
            className={`w-full rounded-t-3xl border-t p-5 pb-7 space-y-4 max-h-[88%] overflow-y-auto ${
              isDark ? 'bg-[#121722] border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Send to Polynational</h3>
              <button
                onClick={() => setActiveModal(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-zinc-500/15 cursor-pointer"
                aria-label="Close Polynational modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`p-3.5 rounded-2xl border space-y-1.5 text-xs ${surfaceMuted}`}>
              <div className="flex items-center justify-between">
                <span className={textMuted}>BTCgo Available</span>
                <span className="font-mono font-bold tabular-nums">
                  {formatBtc(btcBalance)} BTC (${formatUsd(liveUsdBalance)})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className={textMuted}>Polynational USD Wallet</span>
                <span className="font-mono font-bold tabular-nums text-sky-500">
                  ${formatUsd(currentPolynationalUsd)}
                </span>
              </div>
            </div>

            <form onSubmit={handleConfirmSendPolynational} className="space-y-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Transfer Amount (USD)</label>
                  <button
                    type="button"
                    onClick={() => setPolyUsdAmount(liveUsdBalance.toFixed(2))}
                    className="text-[11px] font-bold text-amber-500 hover:text-amber-400 cursor-pointer"
                  >
                    Max (${formatUsd(liveUsdBalance)})
                  </button>
                </div>

                <input
                  id="btcgo_polynational_amount_input"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 500.00"
                  value={polyUsdAmount}
                  onChange={e => setPolyUsdAmount(e.target.value)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm font-mono font-bold focus:outline-none ${inputClass}`}
                />

                {polyConvertedBtc !== null && (
                  <p className={`text-xs font-mono ${textMuted}`}>
                    Deducts {formatBtc(polyConvertedBtc)} BTC at ${formatUsd(btcPrice)}/BTC
                  </p>
                )}
              </div>

              {polyError && (
                <div className="flex items-center gap-2 text-xs text-rose-500 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{polyError}</span>
                </div>
              )}

              <button
                id="btcgo_confirm_polynational_btn"
                type="submit"
                className="w-full min-h-[48px] rounded-2xl bg-sky-500 hover:bg-sky-400 text-zinc-950 font-extrabold text-sm transition active:scale-[0.98] cursor-pointer"
              >
                Transfer to Polynational Bank
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SETTINGS */}
      {activeModal === 'settings' && (
        <div className="absolute inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center">
          <div
            className={`w-full rounded-t-3xl border-t p-5 pb-7 space-y-5 ${
              isDark ? 'bg-[#121722] border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Wallet Settings</h3>
              <button
                onClick={() => setActiveModal(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-zinc-500/15 cursor-pointer"
                aria-label="Close Settings"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-amber-500" />
                  <span>Account Holder Name</span>
                </label>
                <input
                  id="btcgo_settings_name_input"
                  type="text"
                  value={nameDraft}
                  onChange={e => setNameDraft(e.target.value)}
                  placeholder="Enter your name"
                  className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm font-medium focus:outline-none ${inputClass}`}
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold block">Appearance</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    id="btcgo_theme_dark_btn"
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`min-h-[46px] rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : `${surfaceMuted}`
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                    <span>Dark Mode</span>
                  </button>
                  <button
                    id="btcgo_theme_light_btn"
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`min-h-[46px] rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      theme === 'light'
                        ? 'bg-amber-500 text-zinc-950 border-amber-500'
                        : `${surfaceMuted}`
                    }`}
                  >
                    <Sun className="w-4 h-4" />
                    <span>Light Mode</span>
                  </button>
                </div>
              </div>

              <button
                id="btcgo_save_settings_btn"
                type="submit"
                className="w-full min-h-[48px] rounded-2xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-sm transition active:scale-[0.98] cursor-pointer"
              >
                Save Settings
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TRANSACTION DETAILS */}
      {selectedTx && (
        <div className="absolute inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end justify-center">
          <div
            className={`w-full rounded-t-3xl border-t p-5 pb-7 space-y-4 ${
              isDark ? 'bg-[#121722] border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">{selectedTx.type}</h3>
              <button
                onClick={() => setSelectedTx(null)}
                className="min-h-[40px] min-w-[40px] rounded-full flex items-center justify-center hover:bg-zinc-500/15 cursor-pointer"
                aria-label="Close transaction detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center py-2">
              <p
                className={`text-xl font-extrabold font-mono tabular-nums ${
                  selectedTx.direction === 'incoming' ? 'text-emerald-500' : 'text-rose-500'
                }`}
              >
                {selectedTx.direction === 'incoming' ? '+' : '-'}
                {formatBtc(selectedTx.btcAmount)} BTC
              </p>
              <p className={`text-sm font-mono tabular-nums mt-0.5 ${textMuted}`}>
                ${formatUsd(selectedTx.usdAmount)} USD
              </p>
            </div>

            <div className={`rounded-2xl border p-3.5 space-y-2.5 text-xs ${surfaceMuted}`}>
              <div className="flex justify-between gap-3">
                <span className={textMuted}>Time</span>
                <span className="font-medium text-right">{selectedTx.timestamp}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className={textMuted}>Market Rate</span>
                <span className="font-mono font-semibold tabular-nums">
                  ${formatUsd(selectedTx.btcPriceAtTx)}/BTC
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className={textMuted}>Reference / TX ID</span>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedTx.refId, 'tx_ref')}
                  className="font-mono font-bold text-amber-500 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{selectedTx.refId}</span>
                  {copiedId === 'tx_ref' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <div className="pt-1 border-t border-zinc-500/20">
                <span className={`block mb-1 ${textMuted}`}>Address / Destination</span>
                <p className="font-mono text-[11px] break-all font-medium">
                  {selectedTx.addressOrDest}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
