import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  X,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import {
  CARDCOSMIC_ACCOUNT_NAME,
  CARDCOSMIC_BANK_NAME,
  GIFT_CARD_RATES,
  createCloudGiftCardECode,
  findMatchingCardCosmicMoniPayTx,
  generatePaystackAccountNumber,
  getActiveMoniPayAccountNumber,
  getCardCosmicDeviceOwnerId,
  getCurrentOwnerEmail,
  markCardCosmicTxConsumed,
  readCardCosmicCheckoutSession,
  redeemAndDeleteCloudECode,
  resolveCardCosmicOwnerUid,
  subscribeToUserCloudECodes,
  writeCardCosmicCheckoutSession,
  type CardCosmicCheckoutSession,
  type CloudGiftCardECode,
  type GiftCardRateEntry,
} from '../lib/cardCosmicCloud';

export { GIFT_CARD_RATES, type GiftCardRateEntry };

interface CardCosmicAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  setActiveApp?: (appId: string | null) => void;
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

const normalizeBrandForMatch = (b: string) =>
  String(b || '')
    .toLowerCase()
    .replace(/\bus\b/g, '')
    .replace(/[^a-z0-9]/g, '');

const QUICK_USD_AMOUNTS = [25, 50, 100, 200, 500];

export const CardCosmicApp: React.FC<CardCosmicAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [screen, setScreen] = useState<'dashboard' | 'buy' | 'sell' | 'codes' | 'withdraw' | 'rates'>('dashboard');

  // Card Cosmic Naira balance
  const [nairaBalance, setNairaBalance] = useState<number>(() => {
    const saved = localStorage.getItem('cardcosmic_naira_balance');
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

  // Cloud owner identity & live cloud e-codes
  const [ownerUid, setOwnerUid] = useState<string>(() => getCardCosmicDeviceOwnerId());
  const [cloudCodes, setCloudCodes] = useState<CloudGiftCardECode[]>([]);
  const [isLoadingCodes, setIsLoadingCodes] = useState<boolean>(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Active persistent Paystack checkout modal (survives app switches!)
  const [checkoutSession, setCheckoutSession] = useState<CardCosmicCheckoutSession | null>(() =>
    readCardCosmicCheckoutSession()
  );
  const [payModalError, setPayModalError] = useState<string>('');
  const [isConfirmingPay, setIsConfirmingPay] = useState<boolean>(false);
  const autoConfirmInFlightRef = useRef<boolean>(false);

  useEffect(() => {
    localStorage.setItem('cardcosmic_naira_balance', nairaBalance.toString());
  }, [nairaBalance]);

  useEffect(() => {
    localStorage.setItem('cardcosmic_completed_total', completedTotal.toString());
  }, [completedTotal]);

  useEffect(() => {
    localStorage.setItem('cardcosmic_orders', JSON.stringify(orders));
  }, [orders]);

  // Resolve Firebase Auth UID cleanly for cloud sync
  useEffect(() => {
    let active = true;
    resolveCardCosmicOwnerUid().then((uid) => {
      if (active && uid) setOwnerUid(uid);
    });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to this user's active cloud e-codes (auto-updates when deleted/redeemed by anyone!)
  useEffect(() => {
    if (!ownerUid) return;
    setIsLoadingCodes(true);
    const unsub = subscribeToUserCloudECodes(
      ownerUid,
      (items) => {
        setCloudCodes(items);
        setIsLoadingCodes(false);
      },
      () => {
        setIsLoadingCodes(false);
      }
    );
    return () => {
      unsub();
    };
  }, [ownerUid]);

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

  const handleCopy = (text: string, key?: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    const id = key || text;
    setCopiedKey(id);
    setTimeout(() => setCopiedKey((prev) => (prev === id ? null : prev)), 1800);
  };

  const finalizePurchasedECode = useCallback(
    async (params: {
      brand: string;
      prefix: string;
      usdAmount: number;
      buyRate: number;
      totalNgn: number;
      paymentLabel: string;
      monipayTxId?: string;
    }): Promise<CloudGiftCardECode> => {
      const nowTimeStr =
        systemTime.toLocaleDateString() +
        ' ' +
        systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const activeUid = await resolveCardCosmicOwnerUid();
      setOwnerUid(activeUid);
      const ownerEmail = getCurrentOwnerEmail();

      const cloudCard = await createCloudGiftCardECode({
        brand: params.brand,
        prefix: params.prefix,
        amount: params.usdAmount,
        buyRate: params.buyRate,
        totalPaidNgn: params.totalNgn,
        deliveredAt: nowTimeStr,
        ownerUid: activeUid,
        ownerEmail,
      });

      if (params.monipayTxId) {
        markCardCosmicTxConsumed(params.monipayTxId);
      }

      const buyOrder: CosmicOrder = {
        id: 'cosmic_buy_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        type: 'Buy',
        brand: params.brand,
        usdAmount: params.usdAmount,
        rateApplied: params.buyRate,
        nairaAmount: params.totalNgn,
        status: 'Completed',
        eCode: cloudCard.code,
        pin: cloudCard.pin,
        timestamp: nowTimeStr,
      };
      setOrders((prev) => [buyOrder, ...prev]);

      // Deliver E-Code to internal Mail app
      window.dispatchEvent(
        new CustomEvent('send_virtual_mail', {
          detail: {
            sender: 'Card Cosmic E-Codes',
            subject: `Your $${params.usdAmount} ${params.brand} E-Code is Ready`,
            preview: `E-Code: ${cloudCard.code} | PIN: ${cloudCard.pin}`,
            body: `Thank you for purchasing on Card Cosmic!\n\nYour Digital Gift Card Details:\n- Brand: ${params.brand}\n- Face Value: $${params.usdAmount} USD\n- E-Code: ${cloudCard.code}\n- PIN: ${cloudCard.pin}\n- Total Paid: ₦${params.totalNgn.toLocaleString()} (₦${params.buyRate.toLocaleString()}/$1)\n- Payment Method: ${params.paymentLabel}\n- Delivered: ${nowTimeStr}\n\nThis e-code is stored live in the cloud. Anyone you share it with can redeem it on Card Cosmic — once redeemed, it is permanently deleted.`,
          },
        })
      );

      onTriggerNotification(
        'Card Cosmic E-Code Delivered',
        `Purchased $${params.usdAmount} ${params.brand} (${cloudCard.code}). Saved to My E-Codes.`
      );
      addLog(
        `Card Cosmic: Bought cloud $${params.usdAmount} ${params.brand} e-code (${cloudCard.code}) for ₦${params.totalNgn.toLocaleString()} via ${params.paymentLabel}.`
      );

      return cloudCard;
    },
    [systemTime, onTriggerNotification, addLog]
  );

  // ================= BUY GIFT CARD E-CODE =================
  const [buyBrand, setBuyBrand] = useState<string>(GIFT_CARD_RATES[0].brand);
  const [buyUsd, setBuyUsd] = useState<string>('50');
  const [buyPaymentSource, setBuyPaymentSource] = useState<'monipay' | 'cardcosmic'>('monipay');
  const [buyError, setBuyError] = useState<string>('');
  const [isProcessingBuy, setIsProcessingBuy] = useState<boolean>(false);
  const [lastPurchased, setLastPurchased] = useState<CloudGiftCardECode | null>(null);

  const selectedBuyRate = ratesMap[buyBrand]?.buyRate ?? 1200;
  const buyUsdNum = parseFloat(buyUsd);
  const buyTotalNaira = !isNaN(buyUsdNum) && buyUsdNum > 0 ? buyUsdNum * selectedBuyRate : 0;

  const handleConfirmPaystackTransfer = useCallback(
    async (sessionArg?: CardCosmicCheckoutSession | null, isAuto = false) => {
      const activeSession = sessionArg ?? readCardCosmicCheckoutSession();
      if (!activeSession) return;
      if (autoConfirmInFlightRef.current) return;

      const matchedTxId = findMatchingCardCosmicMoniPayTx(activeSession);
      if (!matchedTxId) {
        if (!isAuto) {
          setPayModalError(
            `Payment not yet detected in MoniPay. Transfer ₦${activeSession.totalNgn.toLocaleString()} to ${CARDCOSMIC_BANK_NAME} · ${activeSession.accountNumber} (${CARDCOSMIC_ACCOUNT_NAME}) in MoniPay, then tap Confirm.`
          );
        }
        return;
      }

      autoConfirmInFlightRef.current = true;
      setIsConfirmingPay(true);
      setPayModalError('');

      try {
        // Reserve tx immediately to avoid duplicate issuance on rapid re-clicks
        markCardCosmicTxConsumed(matchedTxId);
        const cloudCard = await finalizePurchasedECode({
          brand: activeSession.brand,
          prefix: activeSession.prefix,
          usdAmount: activeSession.usdAmount,
          buyRate: activeSession.buyRate,
          totalNgn: activeSession.totalNgn,
          paymentLabel: `MoniPay (${CARDCOSMIC_BANK_NAME} • ${activeSession.accountNumber})`,
          monipayTxId: matchedTxId,
        });

        writeCardCosmicCheckoutSession(null);
        setCheckoutSession(null);
        setLastPurchased(cloudCard);
        setScreen('buy');
      } catch (err: any) {
        setPayModalError(err?.message || 'Could not generate your cloud e-code. Please try confirming again.');
      } finally {
        setIsConfirmingPay(false);
        autoConfirmInFlightRef.current = false;
      }
    },
    [finalizePurchasedECode]
  );

  // Listen for MoniPay payment updates and auto-confirm when the pending checkout is paid
  useEffect(() => {
    const syncCheckout = () => {
      const latest = readCardCosmicCheckoutSession();
      setCheckoutSession(latest);
      if (latest && (latest.status === 'paid' || findMatchingCardCosmicMoniPayTx(latest))) {
        void handleConfirmPaystackTransfer(latest, true);
      }
    };
    window.addEventListener('cardcosmic_checkout_updated', syncCheckout);
    window.addEventListener('monipay_external_update', syncCheckout);
    window.addEventListener('storage', syncCheckout);
    syncCheckout();
    return () => {
      window.removeEventListener('cardcosmic_checkout_updated', syncCheckout);
      window.removeEventListener('monipay_external_update', syncCheckout);
      window.removeEventListener('storage', syncCheckout);
    };
  }, [handleConfirmPaystackTransfer]);

  const handleBuySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBuyError('');
    setLastPurchased(null);

    if (isNaN(buyUsdNum) || buyUsdNum <= 0) {
      setBuyError('Please enter a valid USD amount.');
      return;
    }

    const entry = ratesMap[buyBrand] || GIFT_CARD_RATES[0];
    const totalCost = buyUsdNum * entry.buyRate;

    if (buyPaymentSource === 'monipay') {
      // Generate unique Paystack account number & open persistent payment modal
      const session: CardCosmicCheckoutSession = {
        id: 'cc_pay_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        brand: entry.brand,
        prefix: entry.prefix,
        usdAmount: buyUsdNum,
        buyRate: entry.buyRate,
        totalNgn: totalCost,
        accountNumber: generatePaystackAccountNumber(),
        accountName: CARDCOSMIC_ACCOUNT_NAME,
        bankName: CARDCOSMIC_BANK_NAME,
        status: 'awaiting_payment',
        createdAt: Date.now(),
      };
      setPayModalError('');
      writeCardCosmicCheckoutSession(session);
      setCheckoutSession(session);
      addLog(
        `Card Cosmic: Generated ${CARDCOSMIC_BANK_NAME} account ${session.accountNumber} (${CARDCOSMIC_ACCOUNT_NAME}) for ₦${totalCost.toLocaleString()}.`
      );
      return;
    }

    // Pay with Card Cosmic internal Naira balance
    if (totalCost > nairaBalance) {
      setBuyError(
        `Insufficient Card Cosmic balance. You need ₦${totalCost.toLocaleString()} (Available: ₦${nairaBalance.toLocaleString()}).`
      );
      return;
    }

    setIsProcessingBuy(true);
    try {
      const cloudCard = await finalizePurchasedECode({
        brand: entry.brand,
        prefix: entry.prefix,
        usdAmount: buyUsdNum,
        buyRate: entry.buyRate,
        totalNgn: totalCost,
        paymentLabel: 'Card Cosmic Balance',
      });
      setNairaBalance((prev) => Math.max(0, prev - totalCost));
      setLastPurchased(cloudCard);
    } catch (err: any) {
      setBuyError(err?.message || 'Failed to generate cloud e-code. Please check your connection and try again.');
    } finally {
      setIsProcessingBuy(false);
    }
  };

  // ================= SELL / REDEEM GIFT CARD E-CODE (CLOUD ATOMIC DELETE) =================
  const [sellBrand, setSellBrand] = useState<string>(GIFT_CARD_RATES[0].brand);
  const [sellUsd, setSellUsd] = useState<string>('');
  const [sellECode, setSellECode] = useState<string>('');
  const [sellPin, setSellPin] = useState<string>('');
  const [sellError, setSellError] = useState<string>('');
  const [isProcessingSale, setIsProcessingSale] = useState<boolean>(false);

  const selectedSellRate = ratesMap[sellBrand]?.sellRate ?? 1000;

  const openSellWithCode = (item: CloudGiftCardECode) => {
    const matched = findRateEntry(item.brand);
    setSellBrand(matched ? matched.brand : GIFT_CARD_RATES[0].brand);
    setSellUsd(String(item.amount));
    setSellECode(item.code);
    setSellPin(item.pin || '');
    setSellError('');
    setScreen('sell');
  };

  const handleSellSubmit = async (e: React.FormEvent) => {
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

    const cleanCode = sellECode.trim().toUpperCase();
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

    try {
      // Brief natural verification feel
      await new Promise((r) => setTimeout(r, 1200));

      const res = await redeemAndDeleteCloudECode({
        code: cleanCode,
        brand: sellBrand,
        usdAmount: usdVal,
        pin: sellPin.trim() || undefined,
      });

      if (res.ok) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: 'Completed' } : o)));
        setPendingTotal((prev) => Math.max(0, prev - nairaVal));
        setNairaBalance((prev) => prev + nairaVal);
        setCompletedTotal((prev) => prev + nairaVal);

        onTriggerNotification(
          'Card Cosmic Sale Verified',
          `Sold $${usdVal} ${sellBrand} card for ₦${nairaVal.toLocaleString()}! Code redeemed & deleted from cloud.`
        );
        addLog(
          `Card Cosmic: Verified & deleted cloud e-code ${cleanCode} ($${usdVal} ${sellBrand}). Credited ₦${nairaVal.toLocaleString()}.`
        );
      } else {
        const failureReason = res.reason || 'Invalid or already redeemed e-code.';
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: 'Invalid', reason: failureReason } : o))
        );
        setPendingTotal((prev) => Math.max(0, prev - nairaVal));

        onTriggerNotification('Verification Failed', failureReason);
        addLog(`Card Cosmic: Verification failed for ${cleanCode}. ${failureReason}`);
      }

      setSellUsd('');
      setSellECode('');
      setSellPin('');
      setScreen('dashboard');
    } catch (err: any) {
      const failureReason = err?.message || 'Cloud verification failed. Please try again.';
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'Invalid', reason: failureReason } : o))
      );
      setPendingTotal((prev) => Math.max(0, prev - nairaVal));
      setSellError(failureReason);
    } finally {
      setIsProcessingSale(false);
    }
  };

  // ================= WITHDRAW TO MONIPAY (EXACT ACTIVE ACCOUNT NUMBER ONLY) =================
  const [withdrawAccount, setWithdrawAccount] = useState<string>('');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string>('');
  const [isProcessingWithdrawal, setIsProcessingWithdrawal] = useState<boolean>(false);

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawError('');

    const enteredDigits = withdrawAccount.replace(/\D/g, '').trim();
    const actualMonipayAcct = getActiveMoniPayAccountNumber();

    if (!enteredDigits) {
      setWithdrawError('Please enter your active MoniPay account number.');
      return;
    }

    if (enteredDigits !== actualMonipayAcct) {
      setWithdrawError(
        'Invalid MoniPay account number. Please enter the exact account number currently shown in your MoniPay app.'
      );
      return;
    }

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

      // Re-verify account number hasn't changed while processing
      const liveAcct = getActiveMoniPayAccountNumber();
      if (enteredDigits !== liveAcct) {
        setWithdrawError(
          'Your MoniPay account number changed. Please enter your new active MoniPay account number and try again.'
        );
        return;
      }

      setNairaBalance((prev) => Math.max(0, prev - amt));

      const currentMoni = parseFloat(localStorage.getItem('monipay_balance') || '0') || 0;
      const newMoni = currentMoni + amt;
      localStorage.setItem('monipay_balance', newMoni.toString());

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
        title: CARDCOSMIC_ACCOUNT_NAME,
        subtitle: 'Gift Card Sale Payout',
        amount: amt,
        timeStr,
        refId: 'CC-WITHDRAW-' + Math.floor(10000000 + Math.random() * 90000000),
        senderName: CARDCOSMIC_ACCOUNT_NAME,
        receiverName: 'Account Holder',
        bankName: CARDCOSMIC_BANK_NAME,
        accountNo: liveAcct,
        processingStatus: 'Successful',
      });

      localStorage.setItem('monipay_transactions', JSON.stringify(moniTxs));
      window.dispatchEvent(new Event('monipay_external_update'));

      onTriggerNotification(
        'Withdrawal Successful',
        `Withdrew ₦${amt.toLocaleString()} directly to your MoniPay Account #${liveAcct}.`
      );
      addLog(`Card Cosmic: Withdrew ₦${amt.toLocaleString()} to MoniPay #${liveAcct}.`);

      setWithdrawAccount('');
      setWithdrawAmount('');
      setScreen('dashboard');
    }, 10000);
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white font-sans select-none relative overflow-hidden" id="cardcosmic_app_container">
      {/* Top Header */}
      <div className="px-3 pb-3 pt-12 bg-purple-950/80 border-b border-purple-900/40 flex justify-between items-center shrink-0 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-amber-400 font-black text-sm shadow">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-black uppercase tracking-tight leading-none">Card Cosmic</h2>
            <span className="text-[8px] text-purple-300 font-mono flex items-center gap-1 mt-0.5">
              <Cloud className="w-2.5 h-2.5 text-emerald-400" /> Cloud Gift Card Exchange
            </span>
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
        {/* Pending Paystack Payment Banner if modal dismissed? (Modal stays active whenever session exists!) */}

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
                  {cloudCodes.length} E-Codes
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
                  onClick={() => {
                    setWithdrawError('');
                    setScreen('withdraw');
                  }}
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
                            onClick={() => handleCopy(order.eCode, `ord_${order.id}`)}
                            className="text-slate-400 hover:text-white ml-2 cursor-pointer shrink-0"
                          >
                            {copiedKey === `ord_${order.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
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
                  <CheckCircle2 className="w-4 h-4" /> Cloud E-Code Delivered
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
                        onClick={() => handleCopy(lastPurchased.code, 'last_code')}
                        className="text-slate-300 hover:text-white cursor-pointer"
                      >
                        {copiedKey === 'last_code' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">PIN</span>
                    <strong className="text-white">{lastPurchased.pin}</strong>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        `${lastPurchased.brand} $${lastPurchased.amount} USD\nE-Code: ${lastPurchased.code}\nPIN: ${lastPurchased.pin}`,
                        'last_share'
                      )
                    }
                    className="py-2 bg-slate-800 hover:bg-slate-700 text-white text-[9.5px] font-bold uppercase rounded-xl cursor-pointer flex items-center justify-center gap-1"
                  >
                    {copiedKey === 'last_share' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedKey === 'last_share' ? 'Copied!' : 'Copy to Share'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openSellWithCode(lastPurchased)}
                    className="py-2 bg-purple-600 hover:bg-purple-500 text-white text-[9.5px] font-black uppercase rounded-xl cursor-pointer"
                  >
                    Redeem Now
                  </button>
                </div>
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
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase">
                      <Wallet className="w-3.5 h-3.5 text-emerald-400" /> MoniPay
                    </div>
                    <div className="text-[8.5px] text-slate-400 mt-0.5">
                      Bank transfer via {CARDCOSMIC_BANK_NAME}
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
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase">
                      <CreditCard className="w-3.5 h-3.5 text-amber-400" /> Card Cosmic
                    </div>
                    <div className="text-[9.5px] font-mono text-amber-300 mt-0.5">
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
                {isProcessingBuy
                  ? 'Generating Cloud E-Code...'
                  : buyPaymentSource === 'monipay'
                    ? `Generate ${CARDCOSMIC_BANK_NAME} Account${buyTotalNaira > 0 ? ` · ₦${buyTotalNaira.toLocaleString()}` : ''}`
                    : `Buy E-Code${buyTotalNaira > 0 ? ` · ₦${buyTotalNaira.toLocaleString()}` : ''}`}
              </button>
            </form>
          </div>
        )}

        {/* SELL / REDEEM GIFT CARD SCREEN */}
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

              <p className="text-[8.5px] text-slate-400 leading-snug">
                Redeeming verifies the e-code live in the cloud and permanently deletes it so it cannot be reused.
              </p>

              <button
                type="submit"
                disabled={isProcessingSale}
                className="w-full py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                {isProcessingSale ? 'Verifying E-Code...' : 'Verify & Redeem E-Code'}
              </button>
            </form>
          </div>
        )}

        {/* MY E-CODES (LIVE CLOUD VAULT) */}
        {screen === 'codes' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer">
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
                My E-Codes ({cloudCodes.length})
              </h3>
              <button
                onClick={() => {
                  setBuyError('');
                  setLastPurchased(null);
                  setScreen('buy');
                }}
                className="text-[9.5px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                + Buy
              </button>
            </div>

            {isLoadingCodes ? (
              <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-2">
                <RefreshCw className="w-5 h-5 text-purple-400 animate-spin mx-auto" />
                <p className="text-[10px] text-slate-400">Syncing cloud e-codes...</p>
              </div>
            ) : cloudCodes.length === 0 ? (
              <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-2">
                <Ticket className="w-7 h-7 text-slate-600 mx-auto" />
                <p className="text-[10px] text-slate-400">
                  No active e-codes right now. Purchased codes are stored here and removed immediately when redeemed by anyone.
                </p>
                <button
                  onClick={() => setScreen('buy')}
                  className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl text-[10px] font-black uppercase cursor-pointer"
                >
                  Buy E-Code
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {cloudCodes.map((item) => (
                  <div
                    key={item.codeKey}
                    className="p-3 rounded-2xl border bg-slate-900 border-purple-500/30 space-y-2"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-black text-white">{item.brand}</span>
                      <span className="text-xs font-mono font-bold text-emerald-400">${item.amount} USD</span>
                    </div>
                    <div className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-[10px] font-mono">
                      <span className="text-amber-300">{item.code}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.code, `c_${item.codeKey}`)}
                        className="text-slate-400 hover:text-white cursor-pointer ml-2"
                      >
                        {copiedKey === `c_${item.codeKey}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="flex justify-between items-center text-[9px] gap-2">
                      <span className="font-mono text-slate-400">
                        PIN: <strong className="text-slate-200">{item.pin}</strong>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(
                              `${item.brand} $${item.amount} USD\nE-Code: ${item.code}\nPIN: ${item.pin}`,
                              `sh_${item.codeKey}`
                            )
                          }
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold uppercase text-[8px] cursor-pointer"
                        >
                          {copiedKey === `sh_${item.codeKey}` ? 'Copied' : 'Share'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openSellWithCode(item)}
                          className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold uppercase text-[8px] cursor-pointer"
                        >
                          Redeem
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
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
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[9.5px] rounded-xl font-bold flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{withdrawError}</span>
              </div>
            )}

            <form onSubmit={handleWithdrawSubmit} className="space-y-3 text-[10px]">
              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">
                  Your Active MoniPay Account Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={withdrawAccount}
                  onChange={(e) => setWithdrawAccount(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter your 10-digit MoniPay number"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
                <p className="text-[8px] text-slate-400">
                  Only the exact account number currently visible in your MoniPay app is accepted.
                </p>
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

      {/* PERSISTENT ACTIVE PAYSTACK PAYMENT MODAL */}
      {checkoutSession && (
        <div className="absolute inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-[320px] rounded-3xl bg-slate-900 border border-purple-500/40 p-4 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[8px] font-black uppercase tracking-widest text-amber-400">
                  Gift Card E-Code Checkout
                </span>
                <h3 className="text-xs font-black text-white mt-0.5">
                  {checkoutSession.brand} · ${checkoutSession.usdAmount} USD
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  writeCardCosmicCheckoutSession(null);
                  setCheckoutSession(null);
                  setPayModalError('');
                }}
                className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
                title="Cancel Order"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-[10.5px]">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Bank</span>
                <strong className="text-white">{CARDCOSMIC_BANK_NAME}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Account Name</span>
                <strong className="text-white">{CARDCOSMIC_ACCOUNT_NAME}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Account Number</span>
                <button
                  type="button"
                  onClick={() => handleCopy(checkoutSession.accountNumber, 'pay_acct')}
                  className="font-mono font-extrabold text-sm text-amber-400 flex items-center gap-1 cursor-pointer"
                >
                  {checkoutSession.accountNumber}
                  {copiedKey === 'pay_acct' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-800">
                <span className="text-slate-400">Exact Amount</span>
                <strong className="text-emerald-400 text-sm font-mono">
                  ₦{checkoutSession.totalNgn.toLocaleString()}
                </strong>
              </div>
            </div>

            <p className="text-[9.5px] text-slate-400 leading-relaxed">
              Transfer the exact amount from MoniPay to the {CARDCOSMIC_BANK_NAME} account above. This payment modal stays active until your transfer is confirmed.
            </p>

            {payModalError && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[9.5px] text-rose-300 leading-snug">
                {payModalError}
              </div>
            )}

            {setActiveApp && (
              <button
                type="button"
                onClick={() => setActiveApp('monipay')}
                className="w-full py-2.5 rounded-xl text-[10.5px] font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white cursor-pointer"
              >
                Open MoniPay to Pay
              </button>
            )}

            <button
              type="button"
              disabled={isConfirmingPay}
              onClick={() => void handleConfirmPaystackTransfer(checkoutSession, false)}
              className="w-full py-2.5 rounded-xl text-[10.5px] font-black uppercase tracking-wide bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 cursor-pointer"
            >
              {isConfirmingPay ? 'Verifying & Issuing E-Code...' : "I've Paid — Confirm Transfer"}
            </button>
          </div>
        </div>
      )}

      {/* OVERLAY FOR 10-SECOND WITHDRAWAL */}
      {isProcessingWithdrawal && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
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
