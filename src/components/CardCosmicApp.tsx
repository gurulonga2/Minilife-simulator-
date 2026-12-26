import React, { useState, useEffect, useMemo } from 'react';
import {
  CreditCard,
  Send,
  DollarSign,
  ShoppingBag,
  Copy,
  Check,
  Ticket,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Wallet,
} from 'lucide-react';

interface CardCosmicAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

export interface GiftCardRateEntry {
  brand: string;
  buyRate: number;
  sellRate: number;
  prefix: string;
}

export const GIFT_CARD_RATES: GiftCardRateEntry[] = [
  { brand: 'Amazon US', buyRate: 1350, sellRate: 1200, prefix: 'AMZ' },
  { brand: 'Apple US', buyRate: 1400, sellRate: 1250, prefix: 'APL' },
  { brand: 'Steam US', buyRate: 1380, sellRate: 1230, prefix: 'STM' },
  { brand: 'Google Play US', buyRate: 1300, sellRate: 1150, prefix: 'GPL' },
  { brand: 'Razer Gold US', buyRate: 1350, sellRate: 1200, prefix: 'RZR' },
  { brand: 'eBay US', buyRate: 1250, sellRate: 1100, prefix: 'EBY' },
  { brand: 'Sephora US', buyRate: 1200, sellRate: 1050, prefix: 'SPH' },
  { brand: 'Walmart US', buyRate: 1200, sellRate: 1050, prefix: 'WMT' },
  { brand: 'Visa US', buyRate: 1300, sellRate: 1150, prefix: 'VSA' },
  { brand: 'Mastercard US', buyRate: 1300, sellRate: 1150, prefix: 'MCD' },
  { brand: 'American Express US', buyRate: 1250, sellRate: 1100, prefix: 'AMX' },
  { brand: 'Xbox US', buyRate: 1300, sellRate: 1150, prefix: 'XBX' },
  { brand: 'PlayStation US', buyRate: 1350, sellRate: 1200, prefix: 'PSN' },
  { brand: 'Nike US', buyRate: 1200, sellRate: 1050, prefix: 'NKE' },
  { brand: 'Best Buy US', buyRate: 1250, sellRate: 1100, prefix: 'BBY' },
  { brand: 'GameStop US', buyRate: 1250, sellRate: 1100, prefix: 'GST' },
  { brand: 'Roblox US', buyRate: 1200, sellRate: 1050, prefix: 'RBX' },
  { brand: "Macy's US", buyRate: 1150, sellRate: 1000, prefix: 'MCY' },
  { brand: 'Foot Locker US', buyRate: 1150, sellRate: 1000, prefix: 'FTL' },
  { brand: 'Nordstrom US', buyRate: 1200, sellRate: 1050, prefix: 'NRD' },
  { brand: 'Home Depot US', buyRate: 1200, sellRate: 1050, prefix: 'HDP' },
];

export const CARDCOSMIC_ECODES_KEY = 'cardcosmic_delivered_ecodes';
const LEGACY_ECODES_KEY = 'shopwithscrip_delivered_ecodes';

export interface StoredECode {
  id: string;
  brand: string;
  amount: number;
  code: string;
  pin?: string;
  deliveredAt?: string;
  accountEmail?: string;
  isExternal?: boolean;
  source?: string;
}

const cleanCodeCompare = (s: string) => String(s || '').replace(/[\s-]/g, '').toUpperCase();

const normalizeBrandForMatch = (b: string) =>
  String(b || '')
    .toLowerCase()
    .replace(/\bus\b/g, '')
    .replace(/[^a-z0-9]/g, '');

export function readStoredECodes(): StoredECode[] {
  const merged: StoredECode[] = [];
  const seen = new Set<string>();

  const loadFromKey = (key: string) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      parsed.forEach((item: any) => {
        if (!item || !item.code) return;
        const norm = cleanCodeCompare(item.code);
        if (seen.has(norm)) return;
        seen.add(norm);
        merged.push({
          id: String(item.id || `gc_${norm}`),
          brand: String(item.brand || 'Gift Card').trim(),
          amount: parseFloat(item.amount || '0') || 0,
          code: String(item.code).trim().toUpperCase(),
          pin: item.pin ? String(item.pin).trim() : undefined,
          deliveredAt: item.deliveredAt ? String(item.deliveredAt) : undefined,
          accountEmail: item.accountEmail ? String(item.accountEmail) : undefined,
          isExternal: Boolean(item.isExternal),
          source: item.source ? String(item.source) : undefined,
        });
      });
    } catch {}
  };

  loadFromKey(CARDCOSMIC_ECODES_KEY);
  loadFromKey(LEGACY_ECODES_KEY);
  return merged;
}

export function writeStoredECodes(items: StoredECode[]): void {
  try {
    localStorage.setItem(CARDCOSMIC_ECODES_KEY, JSON.stringify(items));
    if (localStorage.getItem(LEGACY_ECODES_KEY) !== null) {
      localStorage.removeItem(LEGACY_ECODES_KEY);
    }
  } catch {}
}

export interface CosmicOrder {
  id: string;
  type?: 'Buy' | 'Sell';
  brand: string;
  usdAmount: number;
  rateApplied: number;
  nairaAmount: number;
  status: 'Processing' | 'Completed' | 'Invalid';
  eCode: string;
  pin?: string;
  reason?: string;
  timestamp: string;
}

const generateSegment = (len: number) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
};

const generateGiftCardCode = (prefix: string) =>
  `${prefix}-${generateSegment(4)}-${generateSegment(4)}-${generateSegment(4)}`;

const generatePin = () => String(Math.floor(1000 + Math.random() * 9000));

const QUICK_USD_AMOUNTS = [25, 50, 100, 200, 500];

export const CardCosmicApp: React.FC<CardCosmicAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
}) => {
  const [screen, setScreen] = useState<'dashboard' | 'buy' | 'sell' | 'codes' | 'withdraw' | 'rates'>('dashboard');

  // Card Cosmic Naira balance
  const [nairaBalance, setNairaBalance] = useState<number>(() => {
    const saved = localStorage.getItem('cardcosmic_naira_balance');
    return saved ? parseFloat(saved) || 0 : 0;
  });

  // Live MoniPay balance for buying gift cards directly
  const [monipayBalance, setMonipayBalance] = useState<number>(() => {
    const saved = localStorage.getItem('monipay_balance');
    return saved ? parseFloat(saved) || 0 : 0;
  });

  const [pendingTotal, setPendingTotal] = useState<number>(0);
  const [completedTotal, setCompletedTotal] = useState<number>(() => {
    const saved = localStorage.getItem('cardcosmic_completed_total');
    return saved ? parseFloat(saved) || 0 : 0;
  });

  // Order history persistence
  const [orders, setOrders] = useState<CosmicOrder[]>(() => {
    const saved = localStorage.getItem('cardcosmic_orders');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed : [];
      } catch {}
    }
    return [];
  });

  // Stored E-Codes Vault state
  const [storedCodes, setStoredCodes] = useState<StoredECode[]>(() => readStoredECodes());
  const [usedCodes, setUsedCodes] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('cardcosmic_used_ecodes') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('cardcosmic_naira_balance', nairaBalance.toString());
  }, [nairaBalance]);

  useEffect(() => {
    localStorage.setItem('cardcosmic_completed_total', completedTotal.toString());
  }, [completedTotal]);

  useEffect(() => {
    localStorage.setItem('cardcosmic_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    const syncExternal = () => {
      const mp = localStorage.getItem('monipay_balance');
      setMonipayBalance(mp ? parseFloat(mp) || 0 : 0);
      setStoredCodes(readStoredECodes());
      try {
        const parsed = JSON.parse(localStorage.getItem('cardcosmic_used_ecodes') || '[]');
        setUsedCodes(Array.isArray(parsed) ? parsed : []);
      } catch {}
    };
    window.addEventListener('monipay_external_update', syncExternal);
    window.addEventListener('storage', syncExternal);
    return () => {
      window.removeEventListener('monipay_external_update', syncExternal);
      window.removeEventListener('storage', syncExternal);
    };
  }, []);

  const ratesMap = useMemo(() => {
    const map: Record<string, GiftCardRateEntry> = {};
    GIFT_CARD_RATES.forEach((entry) => {
      map[entry.brand] = entry;
    });
    return map;
  }, []);

  const findRateEntry = (brandName: string): GiftCardRateEntry | undefined => {
    if (ratesMap[brandName]) return ratesMap[brandName];
    const target = normalizeBrandForMatch(brandName);
    return GIFT_CARD_RATES.find((r) => {
      const norm = normalizeBrandForMatch(r.brand);
      return norm === target || norm.includes(target) || target.includes(norm);
    });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCode(text);
    setTimeout(() => setCopiedCode((prev) => (prev === text ? null : prev)), 1800);
  };

  // ================= BUY GIFT CARD E-CODE =================
  const [buyBrand, setBuyBrand] = useState<string>(GIFT_CARD_RATES[0].brand);
  const [buyUsd, setBuyUsd] = useState<string>('50');
  const [buyPaymentSource, setBuyPaymentSource] = useState<'monipay' | 'cardcosmic'>('monipay');
  const [buyError, setBuyError] = useState<string>('');
  const [isProcessingBuy, setIsProcessingBuy] = useState<boolean>(false);
  const [lastPurchased, setLastPurchased] = useState<StoredECode | null>(null);

  const selectedBuyRate = ratesMap[buyBrand]?.buyRate ?? 1200;
  const buyUsdNum = parseFloat(buyUsd);
  const buyTotalNaira = !isNaN(buyUsdNum) && buyUsdNum > 0 ? buyUsdNum * selectedBuyRate : 0;

  const handleBuySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBuyError('');
    setLastPurchased(null);

    if (isNaN(buyUsdNum) || buyUsdNum <= 0) {
      setBuyError('Please enter a valid USD amount.');
      return;
    }

    const totalCost = buyUsdNum * selectedBuyRate;
    const latestMoni = parseFloat(localStorage.getItem('monipay_balance') || '0') || 0;

    if (buyPaymentSource === 'monipay' && totalCost > latestMoni) {
      setBuyError(`Insufficient MoniPay balance. You need ₦${totalCost.toLocaleString()} (Available: ₦${latestMoni.toLocaleString()}).`);
      return;
    }
    if (buyPaymentSource === 'cardcosmic' && totalCost > nairaBalance) {
      setBuyError(`Insufficient Card Cosmic balance. You need ₦${totalCost.toLocaleString()} (Available: ₦${nairaBalance.toLocaleString()}).`);
      return;
    }

    setIsProcessingBuy(true);

    setTimeout(() => {
      setIsProcessingBuy(false);

      const entry = ratesMap[buyBrand] || GIFT_CARD_RATES[0];
      const eCode = generateGiftCardCode(entry.prefix);
      const pin = generatePin();
      const nowTimeStr =
        systemTime.toLocaleDateString() +
        ' ' +
        systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      if (buyPaymentSource === 'monipay') {
        const freshMoni = parseFloat(localStorage.getItem('monipay_balance') || '0') || 0;
        const nextMoni = Math.max(0, freshMoni - totalCost);
        localStorage.setItem('monipay_balance', nextMoni.toString());
        setMonipayBalance(nextMoni);

        let moniTxs: any[] = [];
        try {
          moniTxs = JSON.parse(localStorage.getItem('monipay_transactions') || '[]');
          if (!Array.isArray(moniTxs)) moniTxs = [];
        } catch {
          moniTxs = [];
        }

        moniTxs.unshift({
          id: 'moni_cc_buy_' + Date.now(),
          type: 'outbound',
          title: 'Card Cosmic Exchange Ltd',
          subtitle: `${buyBrand} $${buyUsdNum} E-Code`,
          amount: totalCost,
          timeStr: nowTimeStr,
          refId: 'CC-BUY-' + Math.floor(10000000 + Math.random() * 90000000),
          senderName: 'Account Holder',
          receiverName: 'Card Cosmic Exchange Ltd',
          bankName: 'Card Cosmic Store',
          accountNo: 'CC-' + entry.prefix,
          processingStatus: 'Successful',
        });

        localStorage.setItem('monipay_transactions', JSON.stringify(moniTxs));
        window.dispatchEvent(new Event('monipay_external_update'));
      } else {
        setNairaBalance((prev) => Math.max(0, prev - totalCost));
      }

      const newStored: StoredECode = {
        id: 'cc_gc_' + Date.now(),
        brand: buyBrand,
        amount: buyUsdNum,
        code: eCode,
        pin,
        deliveredAt: nowTimeStr,
        source: 'Card Cosmic',
      };

      const existing = readStoredECodes();
      const updatedVault = [newStored, ...existing];
      writeStoredECodes(updatedVault);
      setStoredCodes(updatedVault);

      const buyOrder: CosmicOrder = {
        id: 'cosmic_buy_' + Date.now(),
        type: 'Buy',
        brand: buyBrand,
        usdAmount: buyUsdNum,
        rateApplied: selectedBuyRate,
        nairaAmount: totalCost,
        status: 'Completed',
        eCode,
        pin,
        timestamp: nowTimeStr,
      };
      setOrders((prev) => [buyOrder, ...prev]);

      // Deliver E-Code to internal Mail app
      window.dispatchEvent(
        new CustomEvent('send_virtual_mail', {
          detail: {
            sender: 'Card Cosmic E-Codes',
            subject: `Your $${buyUsdNum} ${buyBrand} E-Code is Ready`,
            preview: `E-Code: ${eCode} | PIN: ${pin}`,
            body: `Thank you for purchasing on Card Cosmic!\n\nYour Digital Gift Card Details:\n- Brand: ${buyBrand}\n- Face Value: $${buyUsdNum} USD\n- E-Code: ${eCode}\n- PIN: ${pin}\n- Total Paid: ₦${totalCost.toLocaleString()} (₦${selectedBuyRate.toLocaleString()}/$1)\n- Delivered: ${nowTimeStr}\n\nYour e-code is also saved inside My E-Codes in Card Cosmic so you can copy or sell it anytime.`,
          },
        })
      );

      setLastPurchased(newStored);
      onTriggerNotification(
        'Card Cosmic E-Code Delivered',
        `Purchased $${buyUsdNum} ${buyBrand} (${eCode}) for ₦${totalCost.toLocaleString()}.`
      );
      addLog(`Card Cosmic: Bought $${buyUsdNum} ${buyBrand} e-code (${eCode}) for ₦${totalCost.toLocaleString()}.`);
    }, 1200);
  };

  // ================= SELL GIFT CARD E-CODE =================
  const [sellBrand, setSellBrand] = useState<string>(GIFT_CARD_RATES[0].brand);
  const [sellUsd, setSellUsd] = useState<string>('');
  const [sellECode, setSellECode] = useState<string>('');
  const [sellPin, setSellPin] = useState<string>('');
  const [sellError, setSellError] = useState<string>('');
  const [isProcessingSale, setIsProcessingSale] = useState<boolean>(false);

  const selectedSellRate = ratesMap[sellBrand]?.sellRate ?? 1000;

  const openSellWithCode = (item: StoredECode) => {
    const matched = findRateEntry(item.brand);
    setSellBrand(matched ? matched.brand : GIFT_CARD_RATES[0].brand);
    setSellUsd(String(item.amount));
    setSellECode(item.code);
    setSellPin(item.pin || '');
    setSellError('');
    setScreen('sell');
  };

  const handleSellSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSellError('');

    const usdVal = parseFloat(sellUsd);
    if (isNaN(usdVal) || usdVal <= 0) {
      setSellError('Please enter a valid USD amount.');
      return;
    }
    if (!sellECode.trim()) {
      setSellError('Please enter the E-Code details.');
      return;
    }

    const usedEcodesStr = localStorage.getItem('cardcosmic_used_ecodes') || '[]';
    let usedList: string[] = [];
    try {
      const parsed = JSON.parse(usedEcodesStr);
      if (Array.isArray(parsed)) usedList = parsed;
    } catch {}

    const cleanCode = sellECode.trim().toUpperCase();
    const targetClean = cleanCodeCompare(cleanCode);

    if (usedList.some((c) => cleanCodeCompare(c) === targetClean)) {
      setSellError('Gift Card Already Used: This e-code has already been redeemed on Card Cosmic.');
      return;
    }

    const rate = ratesMap[sellBrand]?.sellRate ?? 1000;
    const nairaVal = usdVal * rate;

    setIsProcessingSale(true);

    const orderId = 'cosmic_sell_' + Date.now();
    const timeStr =
      systemTime.toLocaleDateString() +
      ' ' +
      systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newOrder: CosmicOrder = {
      id: orderId,
      type: 'Sell',
      brand: sellBrand,
      usdAmount: usdVal,
      rateApplied: rate,
      nairaAmount: nairaVal,
      status: 'Processing',
      eCode: cleanCode,
      pin: sellPin.trim() || undefined,
      timestamp: timeStr,
    };

    setOrders((prev) => [newOrder, ...prev]);
    setPendingTotal((prev) => prev + nairaVal);

    setTimeout(() => {
      setIsProcessingSale(false);

      const knownECodes: { brand: string; amount: number; code: string; pin?: string }[] = [];

      // 1. Read from Card Cosmic vault (plus any legacy migrated codes)
      readStoredECodes().forEach((item) => {
        knownECodes.push({
          brand: item.brand,
          amount: item.amount,
          code: item.code,
          pin: item.pin,
        });
      });

      // 2. Also cross-check ios_mails for delivered e-codes
      try {
        const iosMails = JSON.parse(localStorage.getItem('ios_mails') || '[]');
        if (Array.isArray(iosMails)) {
          iosMails.forEach((m: any) => {
            const bodyText = (m.body || '') + '\n' + (m.preview || '');
            const brandMatch = bodyText.match(/Brand:\s*([^\n\r]+)/i);
            const amountMatch = bodyText.match(/(?:Face Value|\$):\s*\$?(\d+(?:\.\d+)?)/i);
            const codeMatch = bodyText.match(/(?:E-Code|Code):\s*([A-Z0-9-]+)/i);

            if (brandMatch && amountMatch && codeMatch) {
              const brand = brandMatch[1].trim();
              const amount = parseFloat(amountMatch[1]);
              const code = codeMatch[1].trim().toUpperCase();
              if (!knownECodes.some((ec) => cleanCodeCompare(ec.code) === cleanCodeCompare(code))) {
                knownECodes.push({ brand, amount, code });
              }
            }
          });
        }
      } catch {}

      const matchedRecord = knownECodes.find(
        (item) => cleanCodeCompare(item.code) === targetClean
      );

      let isValid = false;
      let failureReason = '';

      if (!matchedRecord) {
        isValid = false;
        failureReason = 'Invalid E-Code: Unrecognized or non-existent e-code.';
      } else {
        const recordBrandNorm = normalizeBrandForMatch(matchedRecord.brand);
        const sellBrandNorm = normalizeBrandForMatch(sellBrand);
        const brandMatches =
          recordBrandNorm === sellBrandNorm ||
          recordBrandNorm.includes(sellBrandNorm) ||
          sellBrandNorm.includes(recordBrandNorm);
        const amountMatches = Math.abs(matchedRecord.amount - usdVal) < 0.01;

        if (!brandMatches) {
          isValid = false;
          failureReason = `Brand Mismatch: This e-code belongs to ${matchedRecord.brand}, not ${sellBrand}.`;
        } else if (!amountMatches) {
          isValid = false;
          failureReason = `Amount Mismatch: This e-code face value is $${matchedRecord.amount} USD, not $${usdVal} USD.`;
        } else {
          isValid = true;
        }
      }

      if (isValid) {
        let currentUsed: string[] = [];
        try {
          const parsed = JSON.parse(localStorage.getItem('cardcosmic_used_ecodes') || '[]');
          if (Array.isArray(parsed)) currentUsed = parsed;
        } catch {}
        if (!currentUsed.some((c) => cleanCodeCompare(c) === targetClean)) {
          currentUsed.push(cleanCode);
          localStorage.setItem('cardcosmic_used_ecodes', JSON.stringify(currentUsed));
          setUsedCodes(currentUsed);
        }

        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'Completed' } : o)));
        setPendingTotal((prev) => Math.max(0, prev - nairaVal));
        setNairaBalance((prev) => prev + nairaVal);
        setCompletedTotal((prev) => prev + nairaVal);

        onTriggerNotification(
          'Card Cosmic Sale Verified',
          `Sold $${usdVal} ${sellBrand} card for ₦${nairaVal.toLocaleString()}! Credited to Available Balance.`
        );
        addLog(`Card Cosmic: Verified $${usdVal} ${sellBrand} card. Credited ₦${nairaVal.toLocaleString()}.`);
      } else {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: 'Invalid', reason: failureReason } : o))
        );
        setPendingTotal((prev) => Math.max(0, prev - nairaVal));

        onTriggerNotification('Verification Failed', failureReason);
        addLog(`Card Cosmic: Verification failed for order ${orderId}. ${failureReason}`);
      }

      setSellUsd('');
      setSellECode('');
      setSellPin('');
      setScreen('dashboard');
    }, 5000);
  };

  // ================= WITHDRAW TO MONIPAY =================
  const [withdrawAccount, setWithdrawAccount] = useState<string>('0123456789');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string>('');
  const [isProcessingWithdrawal, setIsProcessingWithdrawal] = useState<boolean>(false);

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');

    const amt = parseFloat(withdrawAmount);
    if (isNaN(amt) || amt <= 0) {
      setWithdrawError('Please enter a valid withdrawal amount in Naira (₦).');
      return;
    }
    if (amt > nairaBalance) {
      setWithdrawError('Insufficient Naira balance.');
      return;
    }

    setIsProcessingWithdrawal(true);

    setTimeout(() => {
      setIsProcessingWithdrawal(false);
      setNairaBalance((prev) => Math.max(0, prev - amt));

      const currentMoni = parseFloat(localStorage.getItem('monipay_balance') || '0') || 0;
      const newMoni = currentMoni + amt;
      localStorage.setItem('monipay_balance', newMoni.toString());
      setMonipayBalance(newMoni);

      let moniTxs: any[] = [];
      try {
        moniTxs = JSON.parse(localStorage.getItem('monipay_transactions') || '[]');
        if (!Array.isArray(moniTxs)) moniTxs = [];
      } catch {
        moniTxs = [];
      }

      const timeStr =
        systemTime.toLocaleDateString() +
        ', ' +
        systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      moniTxs.unshift({
        id: 'moni_cosmic_' + Date.now(),
        type: 'inbound',
        title: 'Card Cosmic Exchange Ltd',
        subtitle: 'Gift Card Sale Payout',
        amount: amt,
        timeStr,
        refId: 'CC-WITHDRAW-' + Math.floor(10000000 + Math.random() * 90000000),
        senderName: 'Card Cosmic Exchange Ltd',
        receiverName: 'Account Holder',
        bankName: 'Card Cosmic Payout',
        accountNo: withdrawAccount,
        processingStatus: 'Successful',
      });

      localStorage.setItem('monipay_transactions', JSON.stringify(moniTxs));
      window.dispatchEvent(new Event('monipay_external_update'));

      onTriggerNotification(
        'Withdrawal Successful',
        `Withdrew ₦${amt.toLocaleString()} directly to MoniPay Account #${withdrawAccount}.`
      );
      addLog(`Card Cosmic: Withdrew ₦${amt.toLocaleString()} to MoniPay.`);

      setWithdrawAmount('');
      setScreen('dashboard');
    }, 10000);
  };

  const usedCleanSet = useMemo(
    () => new Set(usedCodes.map((c) => cleanCodeCompare(c))),
    [usedCodes]
  );

  const activeCodesCount = useMemo(
    () => storedCodes.filter((c) => !usedCleanSet.has(cleanCodeCompare(c.code))).length,
    [storedCodes, usedCleanSet]
  );

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white font-sans select-none" id="cardcosmic_app_container">
      {/* Top Header */}
      <div className="px-3 pb-3 pt-12 bg-purple-950/80 border-b border-purple-900/40 flex justify-between items-center shrink-0 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-amber-400 font-black text-sm shadow">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-black uppercase tracking-tight leading-none">Card Cosmic</h2>
            <span className="text-[8px] text-purple-300 font-mono">Buy &amp; Sell Gift Card E-Codes</span>
          </div>
        </div>

        <button
          onClick={() => setScreen('rates')}
          className="px-2.5 py-1.5 rounded-xl bg-purple-900/50 hover:bg-purple-800/60 border border-purple-700/50 text-amber-300 text-[9px] font-bold transition cursor-pointer"
        >
          Rates Table
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3.5 pb-8 space-y-4">
        {/* DASHBOARD */}
        {screen === 'dashboard' && (
          <div className="space-y-4 animate-fadeIn">
            {/* Balances Card */}
            <div className="p-4 rounded-3xl bg-gradient-to-br from-purple-900/60 via-indigo-950 to-slate-900 border border-purple-500/30 shadow-xl space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[8px] font-black uppercase tracking-widest text-purple-300">
                    Card Cosmic Balance (₦)
                  </span>
                  <h1 className="text-2xl font-black text-amber-400 tracking-tight mt-0.5">
                    ₦{nairaBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </h1>
                </div>
                <button
                  onClick={() => setScreen('codes')}
                  className="px-2.5 py-1.5 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-[9px] font-bold flex items-center gap-1 cursor-pointer hover:bg-indigo-500/30"
                >
                  <Ticket className="w-3 h-3 text-amber-300" />
                  {activeCodesCount} E-Codes
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[8.5px] pt-2 text-slate-300 border-t border-purple-800/40">
                <div>
                  <span className="opacity-60 block text-[7px] uppercase">Pending Verification</span>
                  <strong className="text-amber-300">₦{pendingTotal.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="opacity-60 block text-[7px] uppercase">Total Completed Sales</span>
                  <strong className="text-emerald-400">₦{completedTotal.toLocaleString()}</strong>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => {
                    setBuyError('');
                    setLastPurchased(null);
                    setMonipayBalance(parseFloat(localStorage.getItem('monipay_balance') || '0') || 0);
                    setScreen('buy');
                  }}
                  className="py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider rounded-xl transition shadow flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" /> Buy E-Code
                </button>
                <button
                  onClick={() => {
                    setSellError('');
                    setScreen('sell');
                  }}
                  className="py-2.5 px-3 bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition shadow flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <DollarSign className="w-3.5 h-3.5" /> Sell Gift Card
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setScreen('codes')}
                  className="py-2 px-3 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-200 text-[9.5px] font-bold uppercase tracking-wider rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Ticket className="w-3.5 h-3.5 text-purple-400" /> My E-Codes
                </button>
                <button
                  onClick={() => setScreen('withdraw')}
                  className="py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-[9.5px] font-bold uppercase tracking-wider rounded-xl transition shadow flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Withdraw
                </button>
              </div>
            </div>

            {/* Order History */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-black uppercase tracking-wider text-purple-300 font-mono">
                Order History ({orders.length})
              </h4>

              {orders.length === 0 ? (
                <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-1">
                  <CreditCard className="w-6 h-6 text-slate-600 mx-auto" />
                  <p className="text-[10px] text-slate-400 font-mono">No purchases or sales logged yet.</p>
                </div>
              ) : (
                orders.map((order) => {
                  const isBuy = order.type === 'Buy';
                  return (
                    <div key={order.id} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl space-y-1.5">
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                              isBuy ? 'bg-amber-500/20 text-amber-300' : 'bg-purple-500/20 text-purple-300'
                            }`}
                          >
                            {isBuy ? 'BUY' : 'SELL'}
                          </span>
                          <span className="text-xs font-black text-white truncate">
                            {order.brand} ${order.usdAmount}
                          </span>
                        </div>
                        <strong
                          className={`text-xs font-bold shrink-0 ${
                            order.status === 'Invalid'
                              ? 'text-rose-500'
                              : order.status === 'Processing'
                                ? 'text-amber-400 animate-pulse'
                                : isBuy
                                  ? 'text-amber-300'
                                  : 'text-emerald-400'
                          }`}
                        >
                          {order.status === 'Completed'
                            ? `${isBuy ? '-' : '+'}₦${order.nairaAmount.toLocaleString()}`
                            : order.status === 'Processing'
                              ? 'Verifying...'
                              : 'Invalid'}
                        </strong>
                      </div>

                      {order.status === 'Invalid' && order.reason && (
                        <p className="text-[8.5px] font-mono text-rose-400 bg-rose-500/10 p-1.5 rounded-lg border border-rose-500/20 leading-tight">
                          {order.reason}
                        </p>
                      )}

                      {isBuy && order.eCode && (
                        <div className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-lg px-2 py-1 text-[9px] font-mono">
                          <span className="text-amber-300 truncate">{order.eCode}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(order.eCode)}
                            className="text-slate-400 hover:text-white ml-2 cursor-pointer shrink-0"
                          >
                            {copiedCode === order.eCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      )}

                      <div className="flex justify-between items-center text-[8px] text-slate-400">
                        <span>Rate: ₦{order.rateApplied.toLocaleString()}/$1</span>
                        <span>{order.timestamp}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* BUY GIFT CARD E-CODE SCREEN */}
        {screen === 'buy' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">Buy Gift Card E-Code</h3>
              <div className="w-10" />
            </div>

            {buyError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[9.5px] rounded-xl font-bold flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{buyError}</span>
              </div>
            )}

            {lastPurchased && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-2">
                <div className="flex items-center gap-1.5 text-emerald-400 text-[10px] font-black uppercase">
                  <CheckCircle2 className="w-4 h-4" /> E-Code Delivered Instantly
                </div>
                <div className="bg-slate-950/80 border border-emerald-500/20 rounded-xl p-2.5 space-y-1 text-[10px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Brand</span>
                    <strong className="text-white">{lastPurchased.brand} (${lastPurchased.amount})</strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">E-Code</span>
                    <span className="flex items-center gap-1.5">
                      <strong className="text-amber-300">{lastPurchased.code}</strong>
                      <button
                        type="button"
                        onClick={() => handleCopy(lastPurchased.code)}
                        className="text-slate-300 hover:text-white cursor-pointer"
                      >
                        {copiedCode === lastPurchased.code ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </span>
                  </div>
                  {lastPurchased.pin && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">PIN</span>
                      <strong className="text-white">{lastPurchased.pin}</strong>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openSellWithCode(lastPurchased)}
                  className="w-full py-2 bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black uppercase rounded-xl cursor-pointer"
                >
                  Sell This E-Code Now
                </button>
              </div>
            )}

            <form onSubmit={handleBuySubmit} className="space-y-3 text-[10px]">
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">Select Gift Card</label>
                <select
                  value={buyBrand}
                  onChange={(e) => setBuyBrand(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                >
                  {GIFT_CARD_RATES.map((r) => (
                    <option key={r.brand} value={r.brand}>
                      {r.brand} — Buy: ₦{r.buyRate.toLocaleString()}/$1
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">USD Face Value ($)</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={buyUsd}
                  onChange={(e) => setBuyUsd(e.target.value)}
                  placeholder="e.g. 50"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
                <div className="grid grid-cols-5 gap-1.5">
                  {QUICK_USD_AMOUNTS.map((amt) => (
                    <button
                      type="button"
                      key={amt}
                      onClick={() => setBuyUsd(String(amt))}
                      className={`py-1.5 rounded-lg text-[9px] font-bold font-mono border cursor-pointer transition ${
                        Number(buyUsd) === amt
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-purple-500/50'
                      }`}
                    >
                      ${amt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">Pay With</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBuyPaymentSource('monipay')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      buyPaymentSource === 'monipay'
                        ? 'bg-emerald-500/15 border-emerald-500/60 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-[9px] font-black uppercase">
                      <Wallet className="w-3 h-3 text-emerald-400" /> MoniPay
                    </div>
                    <div className="text-[10px] font-mono text-emerald-300 mt-0.5">
                      ₦{monipayBalance.toLocaleString()}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyPaymentSource('cardcosmic')}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      buyPaymentSource === 'cardcosmic'
                        ? 'bg-purple-500/20 border-purple-500/60 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-[9px] font-black uppercase">
                      <CreditCard className="w-3 h-3 text-amber-400" /> Cosmic Bal
                    </div>
                    <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                      ₦{nairaBalance.toLocaleString()}
                    </div>
                  </button>
                </div>
              </div>

              {buyTotalNaira > 0 && (
                <div className="p-3 bg-purple-950/50 border border-purple-700/40 rounded-xl space-y-1 text-[10px]">
                  <div className="flex justify-between text-slate-300">
                    <span>Buying Rate</span>
                    <span className="font-mono">₦{selectedBuyRate.toLocaleString()} / $1</span>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-purple-800/40">
                    <span className="font-bold text-slate-200">Total Cost</span>
                    <strong className="text-amber-400 text-sm font-mono">₦{buyTotalNaira.toLocaleString()}</strong>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessingBuy}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                {isProcessingBuy ? 'Generating E-Code...' : `Buy E-Code${buyTotalNaira > 0 ? ` · ₦${buyTotalNaira.toLocaleString()}` : ''}`}
              </button>
            </form>
          </div>
        )}

        {/* SELL GIFT CARD SCREEN */}
        {screen === 'sell' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider">Sell Gift Card for ₦</h3>
              <div className="w-10" />
            </div>

            {sellError && (
              <p className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9.5px] rounded-xl font-bold">
                {sellError}
              </p>
            )}

            <form onSubmit={handleSellSubmit} className="space-y-3 text-[10px]">
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">Select Brand</label>
                <select
                  value={sellBrand}
                  onChange={(e) => setSellBrand(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                >
                  {GIFT_CARD_RATES.map((r) => (
                    <option key={r.brand} value={r.brand}>
                      {r.brand} — Sell: ₦{r.sellRate.toLocaleString()}/$1
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">USD Amount ($)</label>
                <input
                  type="number"
                  step="any"
                  value={sellUsd}
                  onChange={(e) => setSellUsd(e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">E-Code Details</label>
                <input
                  type="text"
                  value={sellECode}
                  onChange={(e) => setSellECode(e.target.value)}
                  placeholder="e.g. AMZ-4920-8819-K2P1"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono uppercase"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">Security PIN (Optional)</label>
                <input
                  type="text"
                  value={sellPin}
                  onChange={(e) => setSellPin(e.target.value)}
                  placeholder="e.g. 1234"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
              </div>

              {sellUsd && parseFloat(sellUsd) > 0 && (
                <div className="p-3 bg-purple-950/40 border border-purple-800/40 rounded-xl font-mono text-[10px] flex justify-between items-center">
                  <span className="text-slate-300">Expected Payout:</span>
                  <strong className="text-emerald-400 text-sm">
                    ₦{(parseFloat(sellUsd) * selectedSellRate).toLocaleString()}
                  </strong>
                </div>
              )}

              <button
                type="submit"
                disabled={isProcessingSale}
                className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                {isProcessingSale ? 'Verifying E-Code...' : 'Submit E-Code for Verification'}
              </button>
            </form>
          </div>
        )}

        {/* MY E-CODES VAULT SCREEN */}
        {screen === 'codes' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
                My E-Codes ({storedCodes.length})
              </h3>
              <button
                onClick={() => setScreen('buy')}
                className="text-[9.5px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                + Buy
              </button>
            </div>

            {storedCodes.length === 0 ? (
              <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-2">
                <Ticket className="w-7 h-7 text-slate-600 mx-auto" />
                <p className="text-[10px] text-slate-400">No e-codes yet. Buy one from Card Cosmic to get started.</p>
                <button
                  onClick={() => setScreen('buy')}
                  className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl text-[10px] font-black uppercase cursor-pointer"
                >
                  Buy E-Code
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {storedCodes.map((item) => {
                  const isUsed = usedCleanSet.has(cleanCodeCompare(item.code));
                  return (
                    <div
                      key={item.id || item.code}
                      className={`p-3 rounded-2xl border space-y-2 ${
                        isUsed ? 'bg-slate-900/50 border-slate-800/70 opacity-75' : 'bg-slate-900 border-purple-500/30'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-black text-white">{item.brand}</span>
                        <span className="text-xs font-mono font-bold text-emerald-400">${item.amount} USD</span>
                      </div>
                      <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-[10px] font-mono">
                        <span className={isUsed ? 'line-through text-slate-500' : 'text-amber-300'}>{item.code}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(item.code)}
                          className="text-slate-400 hover:text-white cursor-pointer ml-2"
                        >
                          {copiedCode === item.code ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="flex justify-between items-center text-[9px]">
                        <div className="flex items-center gap-2 text-slate-400">
                          {item.pin && <span className="font-mono">PIN: <strong className="text-slate-200">{item.pin}</strong></span>}
                          <span
                            className={`font-bold uppercase px-1.5 py-0.5 rounded text-[7.5px] ${
                              isUsed ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            {isUsed ? 'Used' : 'Active'}
                          </span>
                        </div>
                        {!isUsed && (
                          <button
                            type="button"
                            onClick={() => openSellWithCode(item)}
                            className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold uppercase text-[8.5px] cursor-pointer"
                          >
                            Sell Now
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* WITHDRAW TO MONIPAY SCREEN */}
        {screen === 'withdraw' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider">Withdraw to MoniPay</h3>
              <div className="w-10" />
            </div>

            {withdrawError && (
              <p className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] rounded-xl font-bold">
                {withdrawError}
              </p>
            )}

            <form onSubmit={handleWithdrawSubmit} className="space-y-3 text-[10px]">
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">MoniPay Account Number</label>
                <input
                  type="text"
                  value={withdrawAccount}
                  onChange={(e) => setWithdrawAccount(e.target.value)}
                  placeholder="0123456789"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">Amount to Withdraw (₦)</label>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="e.g. 50000"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={isProcessingWithdrawal}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                {isProcessingWithdrawal ? 'Processing MoniPay Interbank Payout...' : 'Confirm Withdrawal to MoniPay'}
              </button>
            </form>
          </div>
        )}

        {/* BUY & SELL RATES TABLE */}
        {screen === 'rates' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
                Rates Index (per $1)
              </h3>
              <div className="w-10" />
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="grid grid-cols-[1.5fr_1fr_1fr] px-3 py-2 bg-purple-950/70 border-b border-purple-800/40 text-[8.5px] font-black uppercase tracking-wider text-purple-200">
                <span>Gift Card</span>
                <span className="text-right text-amber-300">Buy (₦)</span>
                <span className="text-right text-emerald-400">Sell (₦)</span>
              </div>
              <div className="divide-y divide-slate-800/80 text-[10px]">
                {GIFT_CARD_RATES.map((r) => (
                  <div
                    key={r.brand}
                    className="grid grid-cols-[1.5fr_1fr_1fr] px-3 py-2.5 items-center hover:bg-slate-800/40 transition"
                  >
                    <span className="font-bold text-white truncate pr-2">{r.brand}</span>
                    <strong className="text-right font-mono text-amber-300">₦{r.buyRate.toLocaleString()}</strong>
                    <strong className="text-right font-mono text-emerald-400">₦{r.sellRate.toLocaleString()}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* OVERLAY FOR 10-SECOND WITHDRAWAL */}
      {isProcessingWithdrawal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-3xl p-6 max-w-[280px] w-full text-center space-y-4">
            <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin mx-auto" />
            <div>
              <h3 className="text-xs font-black uppercase text-emerald-400 tracking-wider">Processing Withdrawal</h3>
              <p className="text-[10px] text-slate-400 font-mono mt-1">
                Transferring ₦{withdrawAmount} to MoniPay Account #{withdrawAccount}...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
