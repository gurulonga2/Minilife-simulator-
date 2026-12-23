import React, { useState, useEffect } from 'react';
import { 
  CreditCard, ArrowDownRight, ArrowUpRight, RefreshCw, CheckCircle2, AlertCircle, 
  Settings, Trash2, Send, ShieldCheck, DollarSign, Clock, HelpCircle, Layers, Check, Copy
} from 'lucide-react';

interface CardCosmicAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

export interface CosmicOrder {
  id: string;
  brand: string;
  usdAmount: number;
  rateApplied: number;
  nairaAmount: number;
  status: 'Processing' | 'Completed' | 'Invalid';
  eCode: string;
  timestamp: string;
}

export const CardCosmicApp: React.FC<CardCosmicAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog
}) => {
  // Navigation screen
  const [screen, setScreen] = useState<'dashboard' | 'sell' | 'withdraw' | 'rates' | 'settings'>('dashboard');

  // Balances persistence
  const [nairaBalance, setNairaBalance] = useState<number>(() => {
    const saved = localStorage.getItem('cardcosmic_naira_balance');
    return saved ? parseFloat(saved) : 0;
  });

  const [pendingTotal, setPendingTotal] = useState<number>(0);
  const [completedTotal, setCompletedTotal] = useState<number>(() => {
    const saved = localStorage.getItem('cardcosmic_completed_total');
    return saved ? parseFloat(saved) : 0;
  });

  useEffect(() => {
    localStorage.setItem('cardcosmic_naira_balance', nairaBalance.toString());
  }, [nairaBalance]);

  useEffect(() => {
    localStorage.setItem('cardcosmic_completed_total', completedTotal.toString());
  }, [completedTotal]);

  // Order history persistence
  const [orders, setOrders] = useState<CosmicOrder[]>(() => {
    const saved = localStorage.getItem('cardcosmic_orders');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return [];
  });

  useEffect(() => {
    localStorage.setItem('cardcosmic_orders', JSON.stringify(orders));
  }, [orders]);

  // Live Exchange Rates Table (per $1 USD)
  const exchangeRates: Record<string, number> = {
    'Amazon': 1450,
    'Apple': 1400,
    'Google Play': 1300,
    'Steam': 1250,
    'Xbox': 1250,
    'PlayStation': 1300,
    'Roblox': 1200,
    'Target': 1100,
    'Walmart': 1200,
    'Sephora': 1050,
    'Nike': 1000,
    'eBay': 1150,
    'Nordstrom': 1100,
    'Starbucks': 1000,
    'Generic Gift Card': 1050
  };

  // Sell Gift Card Form
  const [sellBrand, setSellBrand] = useState<string>('Amazon');
  const [sellUsd, setSellUsd] = useState<string>('');
  const [sellECode, setSellECode] = useState<string>('');
  const [sellPin, setSellPin] = useState<string>('');
  const [sellError, setSellError] = useState<string>('');
  const [isProcessingSale, setIsProcessingSale] = useState<boolean>(false);

  // Submit E-Code for Sale with Verification Engine!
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

    // Check if e-code has already been used in Card Cosmic
    const usedEcodesStr = localStorage.getItem('cardcosmic_used_ecodes') || '[]';
    let usedEcodes: string[] = [];
    try { usedEcodes = JSON.parse(usedEcodesStr); } catch (e) {}

    const cleanCode = sellECode.trim().toUpperCase();

    if (usedEcodes.includes(cleanCode)) {
      setSellError('🔴 Gift Card Already Used: This e-code has already been redeemed and processed on Card Cosmic.');
      return;
    }

    const rate = exchangeRates[sellBrand] || 1200;
    const nairaVal = usdVal * rate;

    // Place order in Processing status for 5 seconds
    setIsProcessingSale(true);

    const orderId = 'cosmic_' + Date.now();
    const timeStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newOrder: CosmicOrder = {
      id: orderId,
      brand: sellBrand,
      usdAmount: usdVal,
      rateApplied: rate,
      nairaAmount: nairaVal,
      status: 'Processing',
      eCode: cleanCode,
      timestamp: timeStr
    };

    setOrders(prev => [newOrder, ...prev]);
    setPendingTotal(prev => prev + nairaVal);

    // Verification Engine after 5 seconds: cross-references ShopWithScrip delivered e-codes & emails
    setTimeout(() => {
      setIsProcessingSale(false);

      // Collect known delivered e-codes
      const knownECodes: { brand: string; amount: number; code: string; pin?: string }[] = [];

      // 1. Read from shopwithscrip_delivered_ecodes
      const deliveredStr = localStorage.getItem('shopwithscrip_delivered_ecodes') || '[]';
      try {
        const delivered = JSON.parse(deliveredStr);
        if (Array.isArray(delivered)) {
          delivered.forEach((item: any) => {
            if (item.code) {
              knownECodes.push({
                brand: String(item.brand || '').trim(),
                amount: parseFloat(item.amount || '0'),
                code: String(item.code || '').trim().toUpperCase(),
                pin: item.pin ? String(item.pin).trim() : undefined
              });
            }
          });
        }
      } catch (e) {}

      // 2. Read from ios_mails
      const iosMailsStr = localStorage.getItem('ios_mails') || '[]';
      try {
        const iosMails = JSON.parse(iosMailsStr);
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

              if (!knownECodes.some(e => e.code === code)) {
                knownECodes.push({ brand, amount, code });
              }
            }
          });
        }
      } catch (e) {}

      // Find matching code record
      const cleanCompare = (s: string) => s.replace(/[\s-]/g, '').toUpperCase();
      const normalizeBrand = (b: string) => b.toLowerCase().replace(/[^a-z0-9]/g, '');

      const targetClean = cleanCompare(cleanCode);
      const matchedRecord = knownECodes.find(item => cleanCompare(item.code) === targetClean);

      let isValid = false;
      let failureReason = '';

      if (!matchedRecord) {
        isValid = false;
        failureReason = 'Invalid E-Code: Unrecognized or non-existent e-code.';
      } else {
        const recordBrandNorm = normalizeBrand(matchedRecord.brand);
        const sellBrandNorm = normalizeBrand(sellBrand);

        const brandMatches = recordBrandNorm === sellBrandNorm || 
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
        // Mark code as used in persistent storage
        const currentUsedStr = localStorage.getItem('cardcosmic_used_ecodes') || '[]';
        let currentUsed: string[] = [];
        try { currentUsed = JSON.parse(currentUsedStr); } catch (e) {}
        if (!currentUsed.includes(cleanCode)) {
          currentUsed.push(cleanCode);
          localStorage.setItem('cardcosmic_used_ecodes', JSON.stringify(currentUsed));
        }

        // Valid match! Order completed
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Completed' } : o));
        setPendingTotal(prev => Math.max(0, prev - nairaVal));
        setNairaBalance(prev => prev + nairaVal);
        setCompletedTotal(prev => prev + nairaVal);

        onTriggerNotification("Card Cosmic Sale Verified", `Sold $${usdVal} ${sellBrand} card for ₦${nairaVal.toLocaleString()}! Credited to Available Balance.`);
        addLog(`Card Cosmic: Verified $${usdVal} ${sellBrand} card. Credited ₦${nairaVal.toLocaleString()} to balance.`);
      } else {
        // Invalid match! Order failed
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Invalid', reason: failureReason } : o));
        setPendingTotal(prev => Math.max(0, prev - nairaVal));

        onTriggerNotification("Verification Failed", failureReason);
        addLog(`Card Cosmic: Verification failed for order ${orderId}. ${failureReason}`);
      }

      // Reset form
      setSellUsd('');
      setSellECode('');
      setSellPin('');
      setScreen('dashboard');
    }, 5000);
  };

  // Withdraw to MoniPay Form
  const [withdrawAccount, setWithdrawAccount] = useState<string>('0123456789');
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [withdrawError, setWithdrawError] = useState<string>('');
  const [isProcessingWithdrawal, setIsProcessingWithdrawal] = useState<boolean>(false);

  // Withdrawal Engine to MoniPay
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

    // 10-second processing overlay
    setIsProcessingWithdrawal(true);

    setTimeout(() => {
      setIsProcessingWithdrawal(false);

      // Deduct from Card Cosmic balance
      setNairaBalance(prev => prev - amt);

      // Inject funds into MoniPay balance in localStorage
      const currentMoniStr = localStorage.getItem('monipay_balance') || '2500000';
      const currentMoni = parseFloat(currentMoniStr);
      const newMoni = currentMoni + amt;
      localStorage.setItem('monipay_balance', newMoni.toString());

      // Log transaction receipt in MoniPay history
      const moniTxStr = localStorage.getItem('monipay_transactions') || '[]';
      let moniTxs: any[] = [];
      try { moniTxs = JSON.parse(moniTxStr); } catch (e) {}

      const timeStr = systemTime.toLocaleDateString() + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      moniTxs.unshift({
        id: 'moni_cosmic_' + Date.now(),
        type: 'inbound',
        title: 'Card Cosmic Exchange Ltd',
        subtitle: 'Gift Card Sale Payout',
        amount: amt,
        timeStr: timeStr,
        refId: 'CC-WITHDRAW-' + Math.floor(10000000 + Math.random() * 90000000),
        senderName: 'Card Cosmic Exchange Ltd',
        receiverName: 'Edward Azubuike',
        bankName: 'Card Cosmic Payout',
        accountNo: withdrawAccount,
        processingStatus: 'Successful'
      });

      localStorage.setItem('monipay_transactions', JSON.stringify(moniTxs));

      // Trigger custom event so MoniPay updates live if open
      window.dispatchEvent(new Event('monipay_external_update'));

      onTriggerNotification("Withdrawal Successful", `Withdrew ₦${amt.toLocaleString()} directly to MoniPay Account #${withdrawAccount}.`);
      addLog(`Card Cosmic: Withdrew ₦${amt.toLocaleString()} to MoniPay.`);

      setWithdrawAmount('');
      setScreen('dashboard');
    }, 10000);
  };

  // Terminate Account (permanent purge of state)
  const [showTerminateModal, setShowTerminateModal] = useState<boolean>(false);

  const handleConfirmTerminate = () => {
    localStorage.removeItem('cardcosmic_naira_balance');
    localStorage.removeItem('cardcosmic_completed_total');
    localStorage.removeItem('cardcosmic_orders');

    setNairaBalance(0);
    setCompletedTotal(0);
    setOrders([]);
    setShowTerminateModal(false);

    onTriggerNotification("Account Terminated", "Card Cosmic account state permanently purged from localStorage.");
    addLog("Card Cosmic: Account state purged from localStorage.");
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-white font-sans select-none" id="cardcosmic_app_container">
      
      {/* Top Header */}
      <div className="px-3 pb-3 pt-12 bg-purple-950/80 border-b border-purple-900/40 flex justify-between items-center shrink-0 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-500 flex items-center justify-center text-amber-400 font-black text-sm shadow">
            💳
          </div>
          <div>
            <h2 className="text-xs font-black uppercase tracking-tight">Card Cosmic</h2>
            <span className="text-[8px] text-purple-300 font-mono">Gift Card Exchange Marketplace</span>
          </div>
        </div>

        <button 
          onClick={() => setScreen('rates')}
          className="p-1.5 rounded-xl bg-purple-900/40 border border-purple-800/40 text-purple-200 text-[9px] font-bold"
        >
          Exchange Rates
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        
        {/* DASHBOARD SCREEN */}
        {screen === 'dashboard' && (
          <div className="space-y-4 animate-fadeIn">
            
            {/* Balances Card */}
            <div className="p-4 rounded-3xl bg-gradient-to-br from-purple-900/60 via-indigo-950 to-slate-900 border border-purple-500/30 shadow-xl space-y-3">
              <span className="text-[8px] font-black uppercase tracking-widest text-purple-300 font-sans">
                Available Portfolio Balance (<span className="font-sans text-amber-300">₦</span>)
              </span>
              <h1 className="text-2xl font-black text-amber-400 font-sans tracking-tight">
                <span className="font-sans font-bold mr-0.5">₦</span>{nairaBalance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
              </h1>

              <div className="grid grid-cols-2 gap-2 text-[8.5px] font-sans pt-1 text-slate-300 border-t border-purple-800/40">
                <div>
                  <span className="opacity-60 block text-[7px] uppercase font-sans">Pending Verification</span>
                  <strong className="text-amber-300 font-sans"><span className="font-sans font-bold">₦</span>{pendingTotal.toLocaleString()}</strong>
                </div>
                <div>
                  <span className="opacity-60 block text-[7px] uppercase font-sans">Total Completed Sales</span>
                  <strong className="text-emerald-400 font-sans"><span className="font-sans font-bold">₦</span>{completedTotal.toLocaleString()}</strong>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button 
                  onClick={() => setScreen('sell')}
                  className="py-2.5 px-3 bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition shadow flex items-center justify-center gap-1.5"
                >
                  <DollarSign className="w-3.5 h-3.5" /> Sell Gift Card
                </button>
                <button 
                  onClick={() => setScreen('withdraw')}
                  className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition shadow flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" /> Withdraw to MoniPay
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
                  <p className="text-[10px] text-slate-400 font-mono">No sales or withdrawals logged yet.</p>
                </div>
              ) : (
                orders.map(order => (
                  <div key={order.id} className="p-3 bg-slate-900 border border-slate-800 rounded-2xl space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-black text-white">{order.brand} ${order.usdAmount} USD</span>
                      <strong className={`font-sans text-xs font-bold ${
                        order.status === 'Completed' ? 'text-emerald-400' :
                        order.status === 'Processing' ? 'text-amber-400 animate-pulse' : 'text-rose-500'
                      }`}>
                        {order.status === 'Completed' ? `+₦${order.nairaAmount.toLocaleString()}` :
                         order.status === 'Processing' ? 'Verifying...' : '❌ Invalid'}
                      </strong>
                    </div>

                    {order.status === 'Invalid' && order.reason && (
                      <p className="text-[8.5px] font-mono text-rose-400 bg-rose-500/10 p-1.5 rounded-lg border border-rose-500/20 leading-tight">
                        {order.reason}
                      </p>
                    )}

                    <div className="flex justify-between items-center text-[8px] font-sans text-slate-400">
                      <span>Rate: <span className="font-sans font-bold">₦</span>{order.rateApplied}/$1</span>
                      <span>{order.timestamp}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        )}

        {/* SELL GIFT CARD SCREEN */}
        {screen === 'sell' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white">
                ← Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider">Sell Gift Card for ₦</h3>
              <div></div>
            </div>

            {sellError && (
              <p className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] rounded-xl font-bold">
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
                  {Object.keys(exchangeRates).map(b => (
                    <option key={b} value={b}>{b} (₦{exchangeRates[b]}/$1)</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-400 uppercase text-[8px] font-bold font-mono">USD Amount ($)</label>
                <input 
                  type="number"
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
                  placeholder="e.g. AMZ-4920-8819"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono"
                />
              </div>

              {sellUsd && parseFloat(sellUsd) > 0 && (
                <div className="p-3 bg-purple-950/40 border border-purple-800/40 rounded-xl font-mono text-[10px] flex justify-between items-center">
                  <span className="text-slate-300">Expected Payout:</span>
                  <strong className="text-emerald-400 text-sm">
                    ₦{(parseFloat(sellUsd) * (exchangeRates[sellBrand] || 1200)).toLocaleString()}
                  </strong>
                </div>
              )}

              <button 
                type="submit"
                disabled={isProcessingSale}
                className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                {isProcessingSale ? 'Verifying E-Code with Engine...' : 'Submit E-Code for Verification'}
              </button>
            </form>
          </div>
        )}

        {/* WITHDRAW TO MONIPAY SCREEN */}
        {screen === 'withdraw' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white">
                ← Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider">Withdraw to MoniPay</h3>
              <div></div>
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
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
              >
                {isProcessingWithdrawal ? 'Processing MoniPay Interbank Payout...' : 'Confirm Withdrawal to MoniPay'}
              </button>
            </form>
          </div>
        )}

        {/* EXCHANGE RATES TABLE */}
        {screen === 'rates' && (
          <div className="space-y-3 animate-fadeIn">
            <div className="flex justify-between items-center">
              <button onClick={() => setScreen('dashboard')} className="text-xs font-bold text-slate-400 hover:text-white">
                ← Back
              </button>
              <h3 className="text-xs font-black uppercase tracking-wider text-amber-400">
                Live Rates Index (per $1 USD)
              </h3>
              <div></div>
            </div>

            <div className="space-y-1.5 font-mono text-[10px]">
              {Object.keys(exchangeRates).map(b => (
                <div key={b} className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl flex justify-between items-center">
                  <span className="font-black text-white">{b} Gift Card</span>
                  <strong className="text-emerald-400">₦{exchangeRates[b]} / $1</strong>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* OVERLAY FOR 10-SECOND WITHDRAWAL */}
      {isProcessingWithdrawal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/30 rounded-3xl p-6 max-w-[280px] w-full text-center space-y-4">
            <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin mx-auto"></div>
            <div>
              <h3 className="text-xs font-black uppercase text-emerald-400 tracking-wider">Processing Withdrawal</h3>
              <p className="text-[10px] text-slate-400 font-mono mt-1">Transferring ₦{withdrawAmount} to MoniPay Account #{withdrawAccount}...</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
