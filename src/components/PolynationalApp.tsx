import React, { useState, useEffect } from 'react';
import { 
  Eye, EyeOff, ArrowUpRight, ArrowDownLeft, Settings, Plus, Check, ChevronRight, 
  CreditCard, Wallet, Send, User, Copy, Moon, Sun, ArrowLeft, RefreshCw, X, HelpCircle,
  Globe, ShieldCheck, Download, Layers, CheckCircle, AlertCircle
} from 'lucide-react';
import {
  createShopitProductInIDB,
  buyShopitProductsInIDB,
  createShopitDeliveryOrderFromPurchase,
  formatShopitOrderLineSummary,
  registerPurchasedSystemsImmediately,
  SHOPIT_DELIVERY_FEE_USD,
} from '../lib/shopitDb';
import { getSimulatedTime } from '../lib/time';
import {
  findKashUserByEmail,
  creditKashFromExternal,
  type KashUserProfile,
} from '../lib/kash';

interface PolynationalAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  pendingPayment?: any | null;
  setPendingPayment?: (payment: any | null) => void;
}

interface WalletItem {
  id: 'usd' | 'eur' | 'gbp' | 'ngn';
  name: string;
  symbol: string;
  flag: string;
  balance: number;
}

interface PNTransaction {
  id: string;
  type: 'Credit' | 'Debit' | 'Exchange';
  source: string;
  amount: number;
  currency: 'USD' | 'EUR' | 'GBP' | 'NGN';
  timestamp: string;
  accountNumber?: string;
  createdAt?: number;
  senderName?: string;
  senderBank?: string;
  senderIdentifier?: string;
  transactionType?: string;
  refId?: string;
}

const SENDER_TRANSACTION_TYPES = [
  'Domestic Wire Transfer',
  'International Wire Transfer',
  'ACH Transfer',
  'Zelle Payment',
  'External Bank Transfer',
  'Internal Account Transfer',
  'Same-Day ACH Transfer',
  'Real-Time Payment',
  'Recurring Transfer',
  'Scheduled Transfer',
  'Business Wire Transfer',
  'Online Bank Transfer',
  'Mobile Banking Transfer',
  'Person-to-Person Payment',
  'Direct Deposit',
  'Bank-to-Bank Transfer',
] as const;

export const PolynationalApp: React.FC<PolynationalAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  pendingPayment,
  setPendingPayment
}) => {
  // Navigation layout: 'dashboard' | 'wire' | 'bridge' | 'cards' | 'settings' | 'receipt'
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'wire' | 'bridge' | 'cards' | 'settings' | 'receipt'>('dashboard');

  // Core wallets persistence
  const [wallets, setWallets] = useState<Record<'usd' | 'eur' | 'gbp' | 'ngn', number>>(() => {
    const saved = localStorage.getItem('polynational_wallets');
    return saved ? JSON.parse(saved) : { usd: 0, eur: 0, gbp: 0, ngn: 0 };
  });

  // Save wallets to localstorage
  useEffect(() => {
    localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
    localStorage.setItem('polynationalBalance', wallets.usd.toString());
    window.dispatchEvent(new Event('life_profile_request_sync'));
  }, [wallets]);

  // General settings persistence
  const [profile, setProfile] = useState<{ name: string; kycStatus: string; defaultCurrency: 'usd' | 'eur' | 'gbp' | 'ngn' }>(() => {
    const saved = localStorage.getItem('polynational_profile');
    return saved ? JSON.parse(saved) : { name: 'Edward Azubuike', kycStatus: 'Tier 3 Verified', defaultCurrency: 'usd' };
  });

  useEffect(() => {
    localStorage.setItem('polynational_profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    const handleProfileUpdate = () => {
      const fn = localStorage.getItem('ios_firstName') || 'Edward';
      const ln = localStorage.getItem('ios_lastName') || 'Azubuike';
      setProfile(prev => ({ ...prev, name: `${fn} ${ln}` }));
    };
    handleProfileUpdate();
    window.addEventListener('monipay_profile_updated', handleProfileUpdate);
    return () => window.removeEventListener('monipay_profile_updated', handleProfileUpdate);
  }, []);

  // Card details persistence
  const [card, setCard] = useState<{ number: string; cvv: string; expiry: string }>(() => {
    const saved = localStorage.getItem('polynational_card');
    return saved ? JSON.parse(saved) : { number: '5543 9012 5543 1892', cvv: '707', expiry: '12/32' };
  });

  useEffect(() => {
    localStorage.setItem('polynational_card', JSON.stringify(card));
  }, [card]);

  // Global Ledger Transactions persistence
  const [transactions, setTransactions] = useState<PNTransaction[]>(() => {
    const saved = localStorage.getItem('polynational_transactions');
    return saved ? JSON.parse(saved) : [
      { id: 'pn_tx_1', type: 'Credit', source: 'Apple Pay Funding', amount: 1200, currency: 'USD', timestamp: 'May 23, 2:10 PM' },
      { id: 'pn_tx_2', type: 'Exchange', source: 'Converted USD to EUR', amount: 450, currency: 'EUR', timestamp: 'May 22, 11:30 AM' },
      { id: 'pn_tx_3', type: 'Exchange', source: 'Converted GBP to NGN', amount: 156000, currency: 'NGN', timestamp: 'May 19, 9:20 AM' }
    ];
  });

  useEffect(() => {
    localStorage.setItem('polynational_transactions', JSON.stringify(transactions));
  }, [transactions]);

  // Sync state dynamically if an external event modification happens (e.g. from Shopit checkout deduction or BTCgo transfer)
  useEffect(() => {
    const handleExternalUpdate = () => {
      const savedWallets = localStorage.getItem('polynational_wallets');
      const savedPolyBal = localStorage.getItem('polynationalBalance');
      if (savedWallets !== null) {
        const parsed = JSON.parse(savedWallets);
        if (savedPolyBal !== null && !isNaN(parseFloat(savedPolyBal))) {
          const balNum = parseFloat(savedPolyBal);
          if (Math.abs(parsed.usd - balNum) > 0.01) {
            parsed.usd = balNum;
          }
        }
        setWallets(parsed);
      } else if (savedPolyBal !== null && !isNaN(parseFloat(savedPolyBal))) {
        const balNum = parseFloat(savedPolyBal);
        setWallets(prev => ({ ...prev, usd: balNum }));
      }
      const savedTransactions = localStorage.getItem('polynational_transactions');
      if (savedTransactions) {
        try {
          setTransactions(JSON.parse(savedTransactions));
        } catch (e) {}
      }
    };

    window.addEventListener('polynational_external_update', handleExternalUpdate);
    return () => {
      window.removeEventListener('polynational_external_update', handleExternalUpdate);
    };
  }, []);

  // UI state
  const [isMasked, setIsMasked] = useState<boolean>(false);
  const [activeWalletIndex, setActiveWalletIndex] = useState<number>(0);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  // Modals / Overlays
  const [isProcessingOverlay, setIsProcessingOverlay] = useState<boolean>(false);
  const [processingText, setProcessingText] = useState<string>('');

  // Form Conversion details
  const [convertFrom, setConvertFrom] = useState<'usd' | 'eur' | 'gbp' | 'ngn'>('usd');
  const [convertTo, setConvertTo] = useState<'usd' | 'eur' | 'gbp' | 'ngn'>('ngn');
  const [convertAmount, setConvertAmount] = useState<string>('');
  const [isConvertOpen, setIsConvertOpen] = useState<boolean>(false);

  // Form Add money details
  const [addMoneyOpen, setAddMoneyOpen] = useState<boolean>(false);
  const [addWallet, setAddWallet] = useState<'usd' | 'eur' | 'gbp' | 'ngn'>('usd');
  const [addAmount, setAddAmount] = useState<string>('');
  const [addSource, setAddSource] = useState<'debit_card' | 'ferizon' | 'sender'>('debit_card');
  const [addFerizonAccount, setAddFerizonAccount] = useState<string>('');
  const [addCardName, setAddCardName] = useState<string>('');
  const [addCardNum, setAddCardNum] = useState<string>('');
  const [addSenderName, setAddSenderName] = useState<string>('');
  const [addSenderBank, setAddSenderBank] = useState<string>('');
  const [addSenderRef, setAddSenderRef] = useState<string>('');
  const [addSenderTxType, setAddSenderTxType] = useState<string>(SENDER_TRANSACTION_TYPES[0]);
  const [addWireBank, setAddWireBank] = useState<string>('');
  const [addWireSender, setAddWireSender] = useState<string>('');
  const [addMoneyError, setAddMoneyError] = useState<string>('');

  // Form Send Globally details (International Wire)
  const [wireFrom, setWireFrom] = useState<'usd' | 'eur' | 'gbp'>('usd');
  const [wireCountry, setWireCountry] = useState<string>('United States 🇺🇸');
  const [wireCountryFlag, setWireCountryFlag] = useState<string>('🇺🇸');
  const [wireName, setWireName] = useState<string>('');
  const [wireIban, setWireIban] = useState<string>('');
  const [wireSwift, setWireSwift] = useState<string>('');
  const [wireAmount, setWireAmount] = useState<string>('');
  const [wireError, setWireError] = useState<string>('');
  const [kashWireRecipient, setKashWireRecipient] = useState<KashUserProfile | null>(null);

  useEffect(() => {
    const val = wireName.trim().toLowerCase();
    if (!val.includes('@') || !val.includes('.')) {
      setKashWireRecipient(null);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      const found = await findKashUserByEmail(val);
      if (!cancelled) {
        setKashWireRecipient(found);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [wireName]);

  useEffect(() => {
    if (pendingPayment && pendingPayment.bankType === 'polynational') {
      setWireFrom('usd');
      setWireCountry('Switzerland 🇨🇭');
      setWireCountryFlag('🇨🇭');
      setWireSwift('CHSWZZ44XXX');
      setWireName(pendingPayment.recipient);
      setWireIban(pendingPayment.iban || 'CH89 0000 1234 5678 9012 3');
      setWireAmount(String(pendingPayment.amount));
      setWireError('');
      setCurrentScreen('wire');
    }
  }, [pendingPayment]);

  // Form Fintech Bridge details (MoniPay transfer)
  const [bridgeAccount, setBridgeAccount] = useState<string>('');
  const [bridgeResolvedName, setBridgeResolvedName] = useState<string>('');
  const [isValidatingBridge, setIsValidatingBridge] = useState<boolean>(false);
  const [bridgeAmount, setBridgeAmount] = useState<string>('');
  const [bridgeError, setBridgeError] = useState<string>('');

  // Active success receipt reference
  const [activeReceipt, setActiveReceipt] = useState<{
    type: 'wire' | 'bridge';
    amount: number;
    currency: 'USD' | 'EUR' | 'GBP' | 'NGN';
    recipientName: string;
    recipientDetails: string;
    rateApplied: string;
    refId: string;
    timeStr: string;
  } | null>(null);

  const handleOpenReceipt = (tx: PNTransaction) => {
    const isSenderCredit = Boolean(tx.senderName || tx.transactionType);
    setActiveReceipt({
      type: tx.type === 'Exchange' ? 'bridge' : 'wire',
      amount: tx.amount,
      currency: tx.currency,
      recipientName: isSenderCredit
        ? `${tx.senderName || 'External Sender'} → ${profile.name}`
        : tx.type === 'Credit'
          ? profile.name
          : tx.source.replace('Wire to ', '').replace('Bridge: ', ''),
      recipientDetails: isSenderCredit
        ? `${tx.transactionType || 'Inbound Transfer'} • ${tx.senderBank || 'External Bank'}${tx.senderIdentifier ? ` (${tx.senderIdentifier})` : ''}`
        : tx.type === 'Credit'
          ? 'Deposited dynamically via Interbank SWIFT Network'
          : tx.type === 'Exchange'
            ? 'Account Swap / Convertible Portfolio operation'
            : `SWIFT International Interbank Remittance`,
      rateApplied: tx.type === 'Exchange' ? 'Dynamic Convertible exchange-rate index' : '1.0000 (Standard Settlement Value)',
      refId: tx.refId || `PLN-WT-${tx.id.replace('pn_wire_', '').replace('pn_bridge_', '').replace('pn_convert_', '').substring(0, 8)}-WT`,
      timeStr: tx.timestamp
    });
    setCurrentScreen('receipt');
  };

  const walletConfigs: Record<'usd' | 'eur' | 'gbp' | 'ngn', { name: string; symbol: string; flag: string }> = {
    usd: { name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
    eur: { name: 'Euro Wallet', symbol: '€', flag: '🇪🇺' },
    gbp: { name: 'British Pound', symbol: '£', flag: '🇬🇧' },
    ngn: { name: 'Naira Account', symbol: '₦', flag: '🇳🇬' }
  };

  const exchangeRates: Record<string, Record<string, number>> = {
    usd: { usd: 1, eur: 0.92, gbp: 0.78, ngn: 1550 },
    eur: { usd: 1 / 0.92, eur: 1, gbp: 0.85, ngn: 1680 },
    gbp: { usd: 1 / 0.78, eur: 1 / 0.85, gbp: 1, ngn: 1980 },
    ngn: { usd: 1 / 1550, eur: 1 / 1680, gbp: 1 / 1980, ngn: 1 }
  };

  // Convert funds handler
  const handleConvertFunds = () => {
    const amt = parseFloat(convertAmount);
    if (isNaN(amt) || amt <= 0) {
      alert('Please enter a valid conversion amount.');
      return;
    }
    if (wallets[convertFrom] < amt) {
      alert(`Insufficient balance in your high-end ${convertFrom.toUpperCase()} wallet.`);
      return;
    }

    const rate = exchangeRates[convertFrom][convertTo];
    const targetAmt = amt * rate;

    setWallets(prev => {
      const next = { ...prev };
      next[convertFrom] = parseFloat((next[convertFrom] - amt).toFixed(2));
      next[convertTo] = parseFloat((next[convertTo] + targetAmt).toFixed(2));
      return next;
    });

    const txTime = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newTx: PNTransaction = {
      id: 'pn_exch_' + Date.now(),
      type: 'Exchange',
      source: `Swapped ${convertFrom.toUpperCase()} to ${convertTo.toUpperCase()}`,
      amount: targetAmt,
      currency: convertTo.toUpperCase() as any,
      timestamp: txTime
    };

    setTransactions(prev => [newTx, ...prev]);
    addLog(`Polynational: Swapped ${walletConfigs[convertFrom].symbol}${amt} to ${walletConfigs[convertTo].symbol}${targetAmt.toFixed(2)}`);

    // Dispatch mail notification for swap/conversion
    window.dispatchEvent(new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Polynational Swiss Bank',
        subject: 'Currency Exchange Execution Advice',
        preview: `Swapped ${walletConfigs[convertFrom].symbol}${amt.toLocaleString()} to ${walletConfigs[convertTo].symbol}${targetAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}.`,
        body: `Dear Edward Azubuike,\n\nWe are pleased to advise that your Currency Swap order has been executed successfully on our elite Swiss ledger network.\n\nExecution Details:\n- Exchange Ref: PN-EXCH-${Date.now()}\n- Sold Amount: ${walletConfigs[convertFrom].symbol}${amt.toLocaleString()} (${convertFrom.toUpperCase()})\n- Purchased Amount: ${walletConfigs[convertTo].symbol}${targetAmt.toLocaleString(undefined, {minimumFractionDigits: 2})} (${convertTo.toUpperCase()})\n- Execution Rate: 1 ${convertFrom.toUpperCase()} = ${rate} ${convertTo.toUpperCase()}\n- Value Date: ${txTime}\n\nYour portfolio state balances have updated live. Thank you for banking with Polynational Asset Management.`
      }
    }));

    onTriggerNotification("Polynational", `Exchange completed: ${walletConfigs[convertFrom].symbol}${amt} swapped for ${walletConfigs[convertTo].symbol}${targetAmt.toLocaleString(undefined, {minimumFractionDigits: 2})}`);

    // clear
    setConvertAmount('');
    setIsConvertOpen(false);
  };

  // Add Money handler
  const handleAddMoneySubmit = () => {
    setAddMoneyError('');

    if (addSource === 'ferizon') {
      if (!addFerizonAccount.trim()) {
        setAddMoneyError('Please enter a valid Ferizon Account Number.');
        return;
      }

      // Read active user/registered user and linked cards from localStorage for Ferizon
      const activeUserStr = localStorage.getItem('ferizon_active_user');
      let activeUser: any = null;
      try { if (activeUserStr) activeUser = JSON.parse(activeUserStr); } catch (e) {}

      // Calculate balance in Ferizon
      const cardsStr = localStorage.getItem('ferizon_linked_cards') || '[]';
      let cards: any[] = [];
      try { cards = JSON.parse(cardsStr); } catch (e) {}

      const totalFerizonBal = cards.reduce((sum: number, c: any) => sum + (parseFloat(c.balance) || 0), 0);

      if (totalFerizonBal <= 0) {
        setAddMoneyError('No available balance found in Ferizon Bank account.');
        return;
      }

      const amtToTransfer = totalFerizonBal;

      // 5-second silent background timer / transfer process
      setProcessingText(`Connecting to Ferizon Account #${addFerizonAccount}... Transferring $${amtToTransfer.toLocaleString()}`);
      setIsProcessingOverlay(true);

      setTimeout(() => {
        setIsProcessingOverlay(false);

        // Deduct/clear cards balance in Ferizon
        localStorage.setItem('ferizon_linked_cards', JSON.stringify([]));
        window.dispatchEvent(new Event('ferizon_cards_updated'));

        // Add to Polynational USD wallet
        setWallets(prev => ({
          ...prev,
          usd: parseFloat((prev.usd + amtToTransfer).toFixed(2))
        }));

        const txTime = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const newTx: PNTransaction = {
          id: 'pn_dep_ferizon_' + Date.now(),
          type: 'Credit',
          source: `Ferizon Bank (Acc #${addFerizonAccount})`,
          amount: amtToTransfer,
          currency: 'USD',
          timestamp: txTime
        };

        setTransactions(prev => [newTx, ...prev]);
        addLog(`Polynational: Transferred $${amtToTransfer} from Ferizon Bank Acc #${addFerizonAccount}`);

        window.dispatchEvent(new CustomEvent('send_virtual_mail', {
          detail: {
            sender: 'Polynational Swiss Bank',
            subject: 'Credit Notice: Ferizon Sweep Transfer Received',
            preview: `Received $${amtToTransfer.toLocaleString()} from Ferizon Commercial Bank Account #${addFerizonAccount}.`,
            body: `Dear Edward Azubuike,\n\nYour inbound sweep transfer from Ferizon Bank Account #${addFerizonAccount} has completed successfully.\n\nSummary:\n- Source: Ferizon Bank\n- Recipient Account: Swiss Vault (USD)\n- Swept Amount: +$${amtToTransfer.toLocaleString()}\n- Timestamp: ${txTime}\n\nYour portfolio balance has updated.`
          }
        }));

        onTriggerNotification("Ferizon Sweep Complete", `$${amtToTransfer.toLocaleString()} transferred to Polynational USD Wallet!`);

        setAddFerizonAccount('');
        setAddAmount('');
        setAddMoneyOpen(false);
      }, 5000);
      return;
    }

    const amt = parseFloat(addAmount);
    if (isNaN(amt) || amt <= 0) {
      setAddMoneyError('Please enter a valid deposit amount greater than zero.');
      return;
    }

    if (addSource === 'sender') {
      const sName = addSenderName.trim();
      const sBank = addSenderBank.trim();
      const sRef = addSenderRef.trim();
      const sType = addSenderTxType || SENDER_TRANSACTION_TYPES[0];

      if (!sName) {
        setAddMoneyError('Please enter the Sender Name.');
        return;
      }
      if (!sBank) {
        setAddMoneyError('Please enter the Sender Bank.');
        return;
      }
      if (!sRef) {
        setAddMoneyError('Please enter the Sender account / reference.');
        return;
      }

      const targetWalletKey = addWallet;
      const targetCurrencyUpper = targetWalletKey.toUpperCase() as 'USD' | 'EUR' | 'GBP' | 'NGN';
      const targetSymbol = walletConfigs[targetWalletKey].symbol;
      const recipientFullName = profile.name || 'Edward Azubuike';

      // Close panel cleanly and start an invisible 5-second countdown timer
      setAddSenderName('');
      setAddSenderBank('');
      setAddSenderRef('');
      setAddAmount('');
      setAddMoneyOpen(false);

      window.setTimeout(() => {
        const nowDate = new Date();
        const txTime =
          nowDate.toLocaleDateString([], { month: 'short', day: 'numeric' }) +
          ', ' +
          nowDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const refId = `PLN-SND-${Math.floor(10000000 + Math.random() * 90000000)}`;
        const createdAt = Date.now();
        const txId = `pn_sender_${createdAt}`;

        // Update wallets directly + persist so it works even if user navigated away during the 5s invisible timer
        try {
          const savedW = localStorage.getItem('polynational_wallets');
          const currentW = savedW
            ? JSON.parse(savedW)
            : { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
          const updatedW = {
            ...currentW,
            [targetWalletKey]: parseFloat(((Number(currentW[targetWalletKey]) || 0) + amt).toFixed(2)),
          };
          localStorage.setItem('polynational_wallets', JSON.stringify(updatedW));
          localStorage.setItem('polynationalBalance', String(updatedW.usd));
          setWallets(updatedW);
        } catch {
          setWallets((prev) => ({
            ...prev,
            [targetWalletKey]: parseFloat((prev[targetWalletKey] + amt).toFixed(2)),
          }));
        }

        const newTx: PNTransaction = {
          id: txId,
          type: 'Credit',
          source: `${sType} from ${sName} (${sBank})`,
          amount: amt,
          currency: targetCurrencyUpper,
          timestamp: txTime,
          accountNumber: sRef,
          createdAt,
          senderName: sName,
          senderBank: sBank,
          senderIdentifier: sRef,
          transactionType: sType,
          refId,
        };

        try {
          const savedTxs = localStorage.getItem('polynational_transactions');
          const parsedTxs: PNTransaction[] = savedTxs ? JSON.parse(savedTxs) : [];
          const nextTxs = [newTx, ...(Array.isArray(parsedTxs) ? parsedTxs : [])];
          localStorage.setItem('polynational_transactions', JSON.stringify(nextTxs));
          setTransactions(nextTxs);
        } catch {
          setTransactions((prev) => [newTx, ...prev]);
        }

        window.dispatchEvent(new Event('polynational_external_update'));
        addLog(
          `Polynational: Received ${targetSymbol}${amt.toLocaleString()} via ${sType} from ${sName} (${sBank}, Ref ${refId}).`
        );

        // Send Polynational Official Credit Email
        window.dispatchEvent(
          new CustomEvent('send_virtual_mail', {
            detail: {
              sender: 'Polynational Swiss Bank',
              senderEmail: 'alerts@polynational.ch',
              subject: `Credit Alert: ${targetSymbol}${amt.toLocaleString(undefined, { minimumFractionDigits: 2 })} Received via ${sType}`,
              preview: `${sName} (${sBank}) sent ${targetSymbol}${amt.toLocaleString(undefined, { minimumFractionDigits: 2 })} to your ${targetCurrencyUpper} Wallet.`,
              body: [
                `Dear ${recipientFullName},`,
                ``,
                `We are pleased to confirm that an inbound transfer has cleared and been credited to your Polynational World Elite ${targetCurrencyUpper} Wallet.`,
                ``,
                `Transaction Receipt`,
                `Reference ID: ${refId}`,
                `Transaction Type: ${sType}`,
                `Sender Name: ${sName}`,
                `Sender Bank: ${sBank}`,
                `Sender Account / Tag: ${sRef}`,
                `Credited Wallet: ${targetCurrencyUpper} (${walletConfigs[targetWalletKey].name})`,
                `Amount Credited: +${targetSymbol}${amt.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                `Value Timestamp: ${txTime}`,
                `Status: Cleared & Settled`,
                ``,
                `Your official receipt has been permanently logged inside your Polynational System Ledgers.`,
                ``,
                `Warm regards,`,
                `Polynational Swiss Clearing & Treasury Division`,
              ].join('\n'),
            },
          })
        );

        onTriggerNotification(
          'Polynational Credit Alert',
          `+${targetSymbol}${amt.toLocaleString(undefined, { minimumFractionDigits: 2 })} received from ${sName} via ${sType}.`
        );
      }, 5000);
      return;
    }

    if (addSource === 'debit_card') {
      if (!addCardName.trim()) {
        setAddMoneyError('Please enter the Cardholder Name.');
        return;
      }
      const cleanNum = addCardNum.trim().replace(/\s/g, '');
      if (cleanNum.length !== 16) {
        setAddMoneyError('Please enter a valid 16-digit Card Number.');
        return;
      }

      // Check against user's purchased CCV logs
      const purchasedLogsStr = localStorage.getItem('purchased_ccv_logs_v1') || '[]';
      let purchasedLogs: any[] = [];
      try { purchasedLogs = JSON.parse(purchasedLogsStr); } catch (e) {}

      const cleanName = addCardName.trim().toLowerCase();
      const matchedLog = purchasedLogs.find((l: any) => {
        const logNum = (l.cardNumber || '').replace(/\s/g, '');
        const logName = (l.cardholderName || '').toLowerCase();
        return logNum === cleanNum && logName === cleanName;
      });

      if (!matchedLog) {
        setAddMoneyError('TRANSACTION FAILED: Invalid or unrecognized card credentials.');
        return;
      }

      const cardBalance = matchedLog.cardBalance;

      // Condition A (Fraud Trap: pullAmount > 95% of card balance)
      if (amt > cardBalance * 0.95) {
        setProcessingText('Verifying Card Network Clearing...');
        setIsProcessingOverlay(true);

        setTimeout(() => {
          setIsProcessingOverlay(false);

          const currentStrikes = Number(localStorage.getItem('polynational_fraud_strikes') || '0');
          const newStrikes = currentStrikes + 1;
          localStorage.setItem('polynational_fraud_strikes', String(newStrikes));

          setAddMoneyError('CARD TRANSACTION DECLINED: Risk flags triggered by card issuer. (Recommended pull limit: Max 95% of total card balance).');

          // Dispatch fraud strike mail
          window.dispatchEvent(new CustomEvent('send_virtual_mail', {
            detail: {
              sender: 'Polynational Security Department',
              subject: 'Polynational Alert: Fraudulent pull attempt detected on your account.',
              preview: `Card pull attempt of $${amt.toLocaleString()} exceeding 95% threshold flagged and blocked.`,
              body: `Dear Valued Client,\n\nA suspicious card pull attempt of $${amt.toLocaleString()} on card ending in ${cleanNum.slice(-4)} (exceeding 95% threshold of $${(cardBalance * 0.95).toLocaleString()}) was intercepted and blocked by our security algorithms.\n\nFraud Strikes Recorded: ${newStrikes}/2.\n\nPlease ensure you only process authorized transactions within compliant parameters.\n\nPolynational Security Division`
            }
          }));

          // Strike 2: Account Freeze (7 days)
          if (newStrikes >= 2) {
            const frozenUntil = Date.now() + 604800000;
            localStorage.setItem('polynational_account_frozen_until', String(frozenUntil));

            window.dispatchEvent(new CustomEvent('send_virtual_mail', {
              detail: {
                sender: 'Polynational Compliance Department',
                subject: 'Polynational Alert: Your account has been temporarily frozen for 7 days due to repeated fraudulent activity.',
                preview: `Account locked for 7 days due to 2 fraud strikes.`,
                body: `Dear Client,\n\nYour Polynational World Elite account has been temporarily frozen for 7 days due to repeated fraudulent card pull activities.\n\nAccount Lockout Period: 7 Days\nAccess Restored: ${new Date(frozenUntil).toLocaleString()}\n\nAll outbound wire, exchange, and debit card clearing capabilities are suspended.\n\nSincerely,\nPolynational Compliance & Risk Team`
              }
            }));

            onTriggerNotification("Account Frozen", "Polynational account frozen for 7 days due to repeated fraud strikes.");
          } else {
            onTriggerNotification("Fraud Alert", "Suspicious activity detected! Strike 1 assigned to your account.");
          }

          addLog(`Polynational Fraud Engine: Blocked pull attempt ($${amt} > 95% of $${cardBalance}). Strike count: ${newStrikes}.`);
        }, 2000);
        return;
      }

      // Condition B (Safe Pull: pullAmount <= 95% of card balance)
      if (amt <= cardBalance * 0.95) {
        setProcessingText('Clearing External Debit Network...');
        setIsProcessingOverlay(true);

        setTimeout(() => {
          setIsProcessingOverlay(false);

          setWallets(prev => ({
            ...prev,
            usd: parseFloat((prev.usd + amt).toFixed(2))
          }));

          const txTime = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const newTx: PNTransaction = {
            id: 'pn_cardpull_' + Date.now(),
            type: 'Credit',
            source: `External Card Pull (Visa ****${cleanNum.slice(-4)})`,
            amount: amt,
            currency: 'USD',
            timestamp: txTime
          };

          setTransactions(prev => [newTx, ...prev]);

          // Burn the log permanently
          const remainingLogs = purchasedLogs.filter((l: any) => {
            const logNum = (l.cardNumber || '').replace(/\s/g, '');
            return logNum !== cleanNum;
          });
          localStorage.setItem('purchased_ccv_logs_v1', JSON.stringify(remainingLogs));

          window.dispatchEvent(new CustomEvent('send_virtual_mail', {
            detail: {
              sender: 'Polynational Swiss Bank',
              subject: 'Credit Notice: Inbound External Card Settlement',
              preview: `External card pull of $${amt.toLocaleString()} settled successfully.`,
              body: `Dear Client,\n\nYour inbound debit card pull of $${amt.toLocaleString()} from card ending in ${cleanNum.slice(-4)} (${addCardName}) has cleared successfully.\n\nCredited to: Polynational USD Vault\nAmount: +$${amt.toLocaleString()}\nTimestamp: ${txTime}\n\nThank you for choosing Polynational Asset Management.`
            }
          }));

          onTriggerNotification("Card Cashout Successful", `Credited +$${amt.toLocaleString()} to your Polynational USD Wallet!`);
          addLog(`Polynational: Successfully cashed out $${amt} from card ending in ${cleanNum.slice(-4)}. Log burned.`);

          setAddAmount('');
          setAddCardName('');
          setAddCardNum('');
          setAddMoneyOpen(false);
        }, 2500);
        return;
      }
      return;
    }

    // Processing starts (3-Seconds rule)
    setProcessingText('Processing Deposit...');
    setIsProcessingOverlay(true);

    setTimeout(() => {
      setIsProcessingOverlay(false);
      
      setWallets(prev => {
        const next = { ...prev };
        next[addWallet] = parseFloat((next[addWallet] + amt).toFixed(2));
        return next;
      });

      const txTime = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newTx: PNTransaction = {
        id: 'pn_dep_' + Date.now(),
        type: 'Credit',
        source: addSource === 'debit_card' ? 'Visa / Mastercard' : 'Ferizon Bank',
        amount: amt,
        currency: addWallet.toUpperCase() as any,
        timestamp: txTime
      };

      setTransactions(prev => [newTx, ...prev]);
      addLog(`Polynational: Deposited ${walletConfigs[addWallet].symbol}${amt}`);

      // Dispatch mail notification for Deposit
      window.dispatchEvent(new CustomEvent('send_virtual_mail', {
        detail: {
          sender: 'Polynational Swiss Bank',
          subject: 'Credit Notice: Inbound Capital Funding',
          preview: `Deposit of ${walletConfigs[addWallet].symbol}${amt.toLocaleString()} received on Swiss Vaults.`,
          body: `Dear Edward Azubuike,\n\nWe notify you of an incoming capital funding credit on your standard ledger Account.\n\nDescription:\n- Originating Channel: ${newTx.source}\n- Amount received: +${walletConfigs[addWallet].symbol}${amt.toLocaleString()} (${addWallet.toUpperCase()})\n- System Timestamp: ${txTime}\n\nYour portfolio balances have updated live. Log into your Polynational virtual gateway to view available assets.\n\nThank you for choosing Polynational Asset Management.`
        }
      }));

      onTriggerNotification("Polynational Success", `Deposit Successful: ${walletConfigs[addWallet].symbol}${amt.toLocaleString()} added to your wallet.`);

      // Reset
      setAddAmount('');
      setAddCardName('');
      setAddCardNum('');
      setAddWireBank('');
      setAddWireSender('');
      setAddMoneyOpen(false);
    }, 3000);
  };

  // Resolve country flag when selected
  const handleCountryChange = (c: string) => {
    setWireCountry(c);
    if (c.includes('USA')) setWireCountryFlag('🇺🇸');
    if (c.includes('Canada')) setWireCountryFlag('🇨🇦');
    if (c.includes('Germany')) setWireCountryFlag('🇩🇪');
    if (c.includes('France')) setWireCountryFlag('🇫🇷');
    if (c.includes('United Kingdom')) setWireCountryFlag('🇬🇧');
    if (c.includes('Australia')) setWireCountryFlag('🇦🇺');
  };

  // Send Globally Wire Transfer handler
  const handleAuthorizeWire = () => {
    setWireError('');
    const amt = parseFloat(wireAmount);
    if (isNaN(amt) || amt <= 0) {
      setWireError('Please enter a valid positive transfer amount.');
      return;
    }
    if (!wireName.trim()) {
      setWireError('Recipient Full Name is required.');
      return;
    }
    const effectiveIban = wireIban.trim() || (kashWireRecipient ? kashWireRecipient.email : '');
    if (!effectiveIban) {
      setWireError('Recipient IBAN or Account Number is required.');
      return;
    }
    const effectiveSwift = wireSwift.trim() || (kashWireRecipient ? 'KASHGLBL' : 'POLAUS33');

    if (wallets[wireFrom] < amt) {
      setWireError(`Insufficient available balance in your active ${wireFrom.toUpperCase()} wallet.`);
      return;
    }

    // 3-seconds spinner intercept
    setProcessingText('Authorizing International Transfer via SWIFT...');
    setIsProcessingOverlay(true);

    setTimeout(() => {
      setIsProcessingOverlay(false);

      // Deduct
      setWallets(prev => {
        const next = { ...prev };
        next[wireFrom] = parseFloat((next[wireFrom] - amt).toFixed(2));
        return next;
      });

      const txTime = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const createdAt = Date.now();
      const txId = 'pn_wire_' + createdAt;

      const newTx: PNTransaction = {
        id: txId,
        type: 'Debit',
        source: `Wire to ${kashWireRecipient ? `KASH (${kashWireRecipient.fullName})` : wireName}`,
        amount: amt,
        currency: wireFrom.toUpperCase() as any,
        timestamp: txTime,
        accountNumber: effectiveIban,
        createdAt,
      };

      setTransactions(prev => {
        const updated = [newTx, ...prev];
        localStorage.setItem('polynational_transactions', JSON.stringify(updated));
        return updated;
      });

      // Save to wire history for Lightweb & Polanco Motors verification
      const existingWireHistoryStr = localStorage.getItem('polynational_wire_history') || '[]';
      let existingWireHistory: any[] = [];
      try { existingWireHistory = JSON.parse(existingWireHistoryStr); } catch (e) {}
      const wireRecord = {
        id: txId,
        accountNumber: effectiveIban,
        iban: effectiveIban,
        swift: effectiveSwift,
        recipientName: kashWireRecipient ? kashWireRecipient.fullName : wireName.trim(),
        amount: amt,
        currency: wireFrom.toUpperCase(),
        timestamp: txTime,
        createdAt,
      };
      existingWireHistory.unshift(wireRecord);
      localStorage.setItem('polynational_wire_history', JSON.stringify(existingWireHistory));
      localStorage.setItem('polynational_last_transfer', JSON.stringify(wireRecord));
      
      // Generate global receipt details
      const refId = 'PLN-WT-' + Math.floor(10000000 + Math.random() * 90000000) + '-WT';
      const displayRecipient = kashWireRecipient ? kashWireRecipient.fullName : wireName;
      const receiptDetails = {
        type: 'wire' as const,
        amount: amt,
        currency: wireFrom.toUpperCase() as 'USD' | 'EUR' | 'GBP' | 'NGN',
        recipientName: displayRecipient,
        recipientDetails: `${wireCountryFlag} ${wireCountry} • ${kashWireRecipient ? `KASH: ${effectiveIban}` : `IBAN: ${effectiveIban}`}`,
        rateApplied: '1.0000 (No conversion premium)',
        refId,
        timeStr: txTime
      };

      setActiveReceipt(receiptDetails);
      addLog(`Polynational: Completed Wire to ${displayRecipient} - ${walletConfigs[wireFrom].symbol}${amt}`);

      // Dispatch mail notification for outgoing Wire
      window.dispatchEvent(new CustomEvent('send_virtual_mail', {
        detail: {
          sender: 'Polynational Swiss Bank',
          subject: 'Outbound Remittance SWIFT Advice',
          preview: `Wire of ${walletConfigs[wireFrom].symbol}${amt.toLocaleString()} to ${displayRecipient} initiated.`,
          body: `Dear ${profile.name},\n\nWe confirm the authorization and processing of your international SWIFT Outbound Wire Transfer.\n\nTransaction Specifications:\n- Remittance Reference: ${refId}\n- Source Portfolio: Swiss Core (${wireFrom.toUpperCase()})\n- Sent Amount: -${walletConfigs[wireFrom].symbol}${amt.toLocaleString()}\n- Recipient Full Name: ${displayRecipient}\n- Recipient Registry IBAN: ${effectiveIban}\n- Destination: ${wireCountryFlag} ${wireCountry}\n- Value Timestamp: ${txTime}\n\nYour portfolio is debited instantly. Should you wish to dispute this wire, consult your bespoke Polynational Private Banker immediately.\n\nSincerely,\nPolynational Capital Remittances Division`
        }
      }));

      onTriggerNotification("Wire Successful", `Sent ${walletConfigs[wireFrom].symbol}${amt} to ${displayRecipient}.`);

      if (kashWireRecipient) {
        void creditKashFromExternal({
          recipientUsername: kashWireRecipient.username,
          currency: wireFrom,
          amount: amt,
          channel: 'Polynational',
          senderDisplayName: profile.name,
          refId,
        });
        setKashWireRecipient(null);
      }

      // Handle custom Shopit checkout / listing upload hook
      if (pendingPayment) {
        if (pendingPayment.isProductUpload && pendingPayment.pendingProduct) {
          createShopitProductInIDB(pendingPayment.pendingProduct).catch(console.error);
          onTriggerNotification("Shopit Admin", `Published product "${pendingPayment.pendingProduct.name}" to catalog.`);
          addLog(`Shopit Admin: Registered product ${pendingPayment.pendingProduct.name}.`);
        } else if (pendingPayment.items && pendingPayment.items.length > 0) {
          buyShopitProductsInIDB(pendingPayment.items).catch(console.error);
          localStorage.setItem('shopit_cart', JSON.stringify([]));

          const deliveryFee =
            typeof pendingPayment.deliveryFee === 'number'
              ? pendingPayment.deliveryFee
              : SHOPIT_DELIVERY_FEE_USD;
          const subtotal =
            typeof pendingPayment.subtotal === 'number'
              ? pendingPayment.subtotal
              : Math.max(0, Number((amt - deliveryFee).toFixed(2)));

          const order = createShopitDeliveryOrderFromPurchase({
            items: pendingPayment.items,
            currency: 'USD',
            subtotal,
            deliveryFee,
            totalPaid: amt,
            paymentMethod: 'Polynational Wire Transfer',
            nowSim: getSimulatedTime(),
          });

          window.dispatchEvent(
            new CustomEvent('send_virtual_mail', {
              detail: {
                sender: 'Shopit International',
                senderEmail: 'orders@shopit.com',
                senderPhoto: '🌍',
                toName: localStorage.getItem('mail_user_name') || 'Customer',
                toEmail: localStorage.getItem('mail_user_email') || 'princeetim37@gmail.com',
                subject: `Shopit International Order Confirmed (${order.orderNumber})`,
                preview: `Paid $${amt.toLocaleString()} (incl. $${deliveryFee.toFixed(2)} delivery). Ships to Nigeria in ${order.shipToNigeriaDays} days.`,
                body: `Thank you for your Shopit International order!\n\nOrder Number: ${order.orderNumber}\nPayment Method: Polynational Wire ($)\nSubtotal: $${subtotal.toLocaleString()}\nDelivery Fee: $${deliveryFee.toFixed(2)}\nTotal Paid: $${amt.toLocaleString()}\n\nItems Ordered:\n${formatShopitOrderLineSummary(pendingPayment.items)}\n\nShipping Schedule:\n1. International transit to Nigeria: ${order.shipToNigeriaDays} days (an email will notify you upon arrival in Nigeria).\n2. Local delivery countdown (${order.deliveryWorkingDays} working days, excluding weekends) starts after arrival in Nigeria.`,
              },
            })
          );

          onTriggerNotification(
            "Shopit Store",
            `Order ${order.orderNumber} confirmed! Shipping to Nigeria in ${order.shipToNigeriaDays} days.`
          );
          addLog(`Shopit: International checkout complete (Order ${order.orderNumber}).`);
        }

        if (setPendingPayment) {
          setPendingPayment(null);
        }
        localStorage.removeItem('ios_pending_payment');

        // Dispatch events so components reload
        window.dispatchEvent(new Event('shopit_cart_updated'));
      }

      // Reset
      setWireAmount('');
      setWireName('');
      setWireIban('');
      setWireSwift('');
      setCurrentScreen('receipt');
    }, 3000);
  };

  // Strict MoniPay Account Lookup: checks the current MoniPay account number and resolves to Settings name
  useEffect(() => {
    const cleanAcct = bridgeAccount.trim();
    if (cleanAcct.length === 10) {
      setIsValidatingBridge(true);
      setBridgeError('');
      setBridgeResolvedName('');

      const waitTimer = setTimeout(() => {
        setIsValidatingBridge(false);
        const currentMonipayAcct = (localStorage.getItem('monipay_account_number') || '2049583192').trim();
        if (cleanAcct === currentMonipayAcct) {
          const fn = (localStorage.getItem('ios_firstName') || '').trim();
          const ln = (localStorage.getItem('ios_lastName') || '').trim();
          const settingsFullName = `${fn} ${ln}`.trim() || profile.name || 'Account Holder';
          setBridgeResolvedName(settingsFullName);
          setBridgeError('');
        } else {
          setBridgeResolvedName('');
          setBridgeError('Account number not found in MoniPay. Enter your current MoniPay account number.');
        }
      }, 600);

      return () => clearTimeout(waitTimer);
    } else {
      setIsValidatingBridge(false);
      setBridgeResolvedName('');
      setBridgeError('');
    }
  }, [bridgeAccount, profile.name]);

  // Fintech Bridge send handler
  const handleAuthorizeBridge = () => {
    setBridgeError('');
    const amt = parseFloat(bridgeAmount);
    if (isNaN(amt) || amt <= 0) {
      setBridgeError('Please enter a valid transfer amount.');
      return;
    }
    if (bridgeAccount.trim().length !== 10) {
      setBridgeError('MoniPay account number must be exactly 10 digits.');
      return;
    }
    const currentMonipayAcct = (localStorage.getItem('monipay_account_number') || '2049583192').trim();
    if (bridgeAccount.trim() !== currentMonipayAcct || !bridgeResolvedName) {
      setBridgeError('Account number does not match the current MoniPay account.');
      return;
    }

    if (wallets.ngn < amt) {
      setBridgeError(`Insufficient funds in your NGN (Naira) Portfolio.`);
      return;
    }

    // 3-seconds spinner intercept
    setProcessingText('Establishing Cross-App Tunnel to MoniPay...');
    setIsProcessingOverlay(true);

    setTimeout(() => {
      setIsProcessingOverlay(false);

      // Deduct from Polynational
      setWallets(prev => {
        const next = { ...prev };
        next.ngn = parseFloat((next.ngn - amt).toFixed(2));
        return next;
      });

      const txTime = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newTx: PNTransaction = {
        id: 'pn_bridge_' + Date.now(),
        type: 'Debit',
        source: 'Bridge: MoniPay Transfer',
        amount: amt,
        currency: 'NGN',
        timestamp: txTime
      };

      setTransactions(prev => [newTx, ...prev]);

      const refId = 'PLN-BRG-' + Math.floor(100000 + Math.random() * 900000);
      const receiptDetails = {
        type: 'bridge' as const,
        amount: amt,
        currency: 'NGN' as const,
        recipientName: bridgeResolvedName,
        recipientDetails: `MoniPay Wallet (NGN) • Acct: ${bridgeAccount}`,
        rateApplied: '1:1 Fintech instant sync',
        refId,
        timeStr: txTime
      };

      setActiveReceipt(receiptDetails);
      addLog(`Fintech Bridge: Initiated ₦${amt} transfer to MoniPay: ${bridgeAccount}`);
      setCurrentScreen('receipt');

      // NOW START EXTREMELY COOL 10-SECOND INVISIBLE BACKGROUND BRIDGE DEPOSIT LOGIC
      setTimeout(() => {
        // Read current MoniPay balance from localStorage
        const monipayBalanceStr = localStorage.getItem('monipay_balance');
        const currentMPB = monipayBalanceStr ? parseFloat(monipayBalanceStr) : 148500;
        const newMPB = currentMPB + amt;
        localStorage.setItem('monipay_balance', newMPB.toString());

        // Log in MoniPay Ledger
        const monipayLedgerStr = localStorage.getItem('monipay_transactions');
        let monipayLedger = [];
        if (monipayLedgerStr) {
          try {
            monipayLedger = JSON.parse(monipayLedgerStr);
          } catch (e) {}
        } else {
          monipayLedger = [
            { id: 'tx_1', type: 'inbound', title: 'Ref: Sarah Jenkins', subtitle: 'Transfer from Sarah', amount: 5000, timeStr: 'Today, 1:45 PM' },
            { id: 'tx_2', type: 'outbound', title: 'Uber Technologies', subtitle: 'Mobility services', amount: 12500, timeStr: 'Yesterday, 8:12 PM' },
            { id: 'tx_3', type: 'outbound', title: 'Yonkers Groceries', subtitle: 'Shopping mart', amount: 30000, timeStr: 'May 22, 11:30 AM' }
          ];
        }

        const systemTimeStr = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' });
        const inboundTx = {
          id: 'tx_pn_bridge_' + Date.now(),
          type: 'inbound',
          title: 'Polynational Bridge',
          subtitle: `Cross-App credit • Ref ${refId}`,
          amount: amt,
          timeStr: systemTimeStr
        };
        monipayLedger.unshift(inboundTx);
        localStorage.setItem('monipay_transactions', JSON.stringify(monipayLedger));

        // Trigger iOS Notification globally
        onTriggerNotification("MoniPay Inbound Credit", `Poly international sent you ₦${amt.toLocaleString(undefined, {minimumFractionDigits: 2})}`);
        addLog(`Fintech Bridge: Silent setTimeout background cleared. credited MoniPay balance +₦${amt}`);

        // Fire custom window event to push real-time changes into active MoniPay render instantly
        window.dispatchEvent(new CustomEvent('monipay_external_update'));

      }, 10000);

      // Reset
      setBridgeAmount('');
      setBridgeAccount('');
      setBridgeResolvedName('');
    }, 3000);
  };

  // Card Destroy & Replacement ($50 USD Fee)
  const handleReplaceCard = () => {
    if (wallets.usd < 50) {
      alert('A $50 configuration fee is required from your USD Wallet to replace the World Elite card.');
      return;
    }

    if (confirm('Are you sure you want to destroy and issue a new Polynational World Elite Black Card? This incurs a non-refundable $50.00 fee.')) {
      setWallets(prev => {
        const next = { ...prev };
        next.usd = parseFloat((next.usd - 50).toFixed(2));
        return next;
      });

      // Generate pristine brand new 16 digit card & CVV
      let newCardNo = '5543';
      for (let i = 0; i < 3; i++) {
        newCardNo += ' ' + Math.floor(1000 + Math.random() * 9000).toString();
      }
      const newCvv = Math.floor(100 + Math.random() * 900).toString();
      
      setCard({
        number: newCardNo,
        cvv: newCvv,
        expiry: '05/33'
      });

      const txTime = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const feeTx: PNTransaction = {
        id: 'pn_card_fee_' + Date.now(),
        type: 'Debit',
        source: 'Elite Card Replacement Fee',
        amount: 50,
        currency: 'USD',
        timestamp: txTime
      };

      setTransactions(prev => [feeTx, ...prev]);
      addLog(`Polynational: Replaced Master Black Card (Charged $50 Fee)`);
      onTriggerNotification("Card Replaced", "Your new World Elite Black Card is active. $50.00 fee deducted.");
    }
  };

  // Switch index of active card carousel
  const carouselActiveId = (['usd', 'eur', 'gbp', 'ngn'] as const)[activeWalletIndex];

  const accountFrozenUntil = Number(localStorage.getItem('polynational_account_frozen_until') || '0');
  const isAccountFrozen = accountFrozenUntil > Date.now();

  return (
    <div className="flex flex-col h-full bg-[#0A1128] text-[#E2E8F0] font-sans relative overflow-hidden" id="polynational_app_root">
      
      {/* Account Frozen Overlay */}
      {isAccountFrozen && (
        <div className="absolute inset-0 bg-[#0A1128]/98 backdrop-blur-xl z-50 flex flex-col items-center justify-center p-6 text-center space-y-4 animate-fadeIn">
          <div className="w-16 h-16 rounded-3xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-rose-500 shadow-2xl">
            <Lock className="w-8 h-8 animate-pulse" />
          </div>
          <div className="space-y-2 max-w-xs">
            <h2 className="text-base font-black text-white uppercase tracking-wider">ACCOUNT FROZEN</h2>
            <p className="text-xs text-rose-400 font-mono font-bold">SECURITY LOCKOUT ACTIVE</p>
            <p className="text-xs text-slate-300 leading-relaxed pt-1">
              Access restricted due to repeated fraud policy violations and unauthorized debit card pull attempts.
            </p>
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-2xl text-[11px] font-mono text-amber-300 mt-2">
              Access restored on:<br />
              <strong className="text-white text-xs">{new Date(accountFrozenUntil).toLocaleString()}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Background ambient gold aura */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>

      {/* TOP HEADER */}
      <div className="px-4 pb-4 pt-12 border-b border-white/5 bg-[#0A1128]/95 flex justify-between items-center z-10 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center font-black text-slate-950 text-[10px]">
            🌐
          </div>
          <div>
            <h1 className="text-[14px] font-black tracking-tight text-white uppercase leading-none">Polynational</h1>
            <span className="text-[8px] font-bold text-amber-500 tracking-widest uppercase">World Elite</span>
          </div>
        </div>

        <span className="text-[8px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-black py-0.5 px-2 rounded-full uppercase tracking-wider">
          KYC Level 3
        </span>
      </div>

      {/* RENDER ACTIVE SCREEN */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4 pb-20">
        
        {currentScreen === 'dashboard' && (
          <div className="space-y-4 animate-fadeIn" id="pn_screen_dashboard">
            
            {/* CAROUSEL HEADER - SWIPE CARD PREVIEW */}
            <div className="flex justify-between items-center px-1">
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">Multi-Currency Portfolios</span>
              <button 
                id="pn_dash_toggle_mask"
                onClick={() => setIsMasked(!isMasked)} 
                className="text-amber-505/80 text-amber-400 hover:text-amber-500 transition cursor-pointer"
                title={isMasked ? "Show balances" : "Hide balances"}
              >
                {isMasked ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {/* HORIZONTAL SWIPE CAROUSEL */}
            <div className="relative overflow-visible" id="pn_portfolio_carousel">
              <div 
                id="pn_carousel_track" 
                className="flex gap-4 overflow-x-auto scrollbar-none snap-x snap-mandatory px-1 pb-2"
                onScroll={(e) => {
                  const scrollLeft = (e.target as HTMLDivElement).scrollLeft;
                  const itemWidth = 260 + 16; // Card size + gap
                  const index = Math.round(scrollLeft / itemWidth);
                  if (index >= 0 && index <= 3 && index !== activeWalletIndex) {
                    setActiveWalletIndex(index);
                  }
                }}
              >
                {(['usd', 'eur', 'gbp', 'ngn'] as const).map((wid, idx) => {
                  const conf = walletConfigs[wid];
                  const bal = wallets[wid];
                  const isActive = activeWalletIndex === idx;

                  return (
                    <div 
                      id={`pn_wallet_card_${wid}`}
                      key={wid}
                      className={`w-[260px] p-4.5 rounded-2xl shrink-0 snap-center select-none transition-all duration-300 transform border relative overflow-hidden flex flex-col justify-between h-[135px] cursor-pointer ${
                        isActive 
                        ? 'bg-gradient-to-br from-[#121E45] to-[#0D1530] border-amber-500/50 shadow-xl shadow-amber-500/5 scale-102' 
                        : 'bg-[#0E1736]/60 border-white/5 opacity-50 scale-95 hover:opacity-85'
                      }`}
                      onClick={() => {
                        setActiveWalletIndex(idx);
                        // Center automatically in code
                        const tracker = document.getElementById('pn_carousel_track');
                        if (tracker) {
                          tracker.scrollTo({ left: idx * (260 + 16), behavior: 'smooth' });
                        }
                      }}
                    >
                      {/* Premium gold card lines */}
                      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-500/10 to-transparent rounded-full blur-xl"></div>
                      
                      {/* Logo, flag */}
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-slate-400 font-mono tracking-wider">{conf.name.toUpperCase()}</span>
                        <span className="text-lg">{conf.flag}</span>
                      </div>

                      {/* Balance section */}
                      <div className="my-2 mt-4">
                        <span className="text-[9px] text-amber-505/70 font-black tracking-widest block uppercase text-amber-400">Available Portfolio</span>
                        <h2 className="text-xl font-extrabold tracking-tight text-white mt-1">
                          {isMasked ? '••••••' : conf.symbol + bal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </h2>
                      </div>

                      {/* Card Footer indicator dots */}
                      <div className="flex justify-between items-center text-[8px] font-mono text-slate-500 mt-2">
                        <span>POLYNATION SWIFT DIRECT</span>
                        <div className="flex gap-1">
                          {[0, 1, 2, 3].map(dot => (
                            <div key={dot} className={`w-1.5 h-1.5 rounded-full ${activeWalletIndex === dot ? 'bg-amber-500' : 'bg-slate-700'}`}></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* QUICK ACTIONS UTILITY GRID */}
            <div className="grid grid-cols-4 gap-2" id="pn_quick_actions">
              <button 
                id="pn_action_add_money"
                onClick={() => { setAddWallet(carouselActiveId); setAddMoneyOpen(true); }}
                className="py-2.5 px-1 bg-[#121E45] hover:bg-[#1A2C64] active:scale-95 transition border border-amber-500/15 rounded-xl flex flex-col items-center gap-1.5 text-center group cursor-pointer"
              >
                <Plus className="w-4 h-4 text-amber-400 group-hover:scale-110 transition" />
                <span className="text-[8.5px] font-black uppercase text-slate-300">Add Money</span>
              </button>
              
              <button 
                id="pn_action_convert"
                onClick={() => { setConvertFrom(carouselActiveId); setIsConvertOpen(true); }}
                className="py-2.5 px-1 bg-[#121E45] hover:bg-[#1A2C64] active:scale-95 transition border border-amber-500/15 rounded-xl flex flex-col items-center gap-1.5 text-center group cursor-pointer"
              >
                <RefreshCw className="w-4 h-4 text-amber-400 group-hover:rotate-180 transition duration-300" />
                <span className="text-[8.5px] font-black uppercase text-slate-300">Convert</span>
              </button>

              <button 
                id="pn_action_send_globally"
                onClick={() => { setWireFrom(carouselActiveId === 'ngn' ? 'usd' : carouselActiveId); setCurrentScreen('wire'); }}
                className="py-2.5 px-1 bg-[#121E45] hover:bg-[#1A2C64] active:scale-95 transition border border-amber-500/15 rounded-xl flex flex-col items-center gap-1.5 text-center group cursor-pointer"
              >
                <Globe className="w-4 h-4 text-amber-400" />
                <span className="text-[8.5px] font-black uppercase text-slate-300">Send Global</span>
              </button>

              <button 
                id="pn_action_local_bridge"
                onClick={() => { setCurrentScreen('bridge'); }}
                className="py-2.5 px-1 bg-[#121E45] hover:bg-[#1A2C64] active:scale-95 transition border border-amber-500/15 rounded-xl flex flex-col items-center gap-1.5 text-center group cursor-pointer"
              >
                <Layers className="w-4 h-4 text-emerald-400" />
                <span className="text-[8.5px] font-black uppercase text-slate-300">To MoniPay</span>
              </button>
            </div>

            {/* DYNAMIC EXCHANGE CONVERTER DROPDOWN BOX */}
            {isConvertOpen && (
              <div className="bg-[#0E1736] border border-amber-505/20 border-amber-500/20 rounded-2xl p-4 space-y-3.5 shadow-xl animate-scaleIn" id="pn_converter_widget">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest">Instant Portfolio Swap</span>
                  <button onClick={() => setIsConvertOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[8.5px] text-slate-400 block mb-1">From Currency</label>
                    <select 
                      id="pn_convert_from_selector"
                      value={convertFrom}
                      onChange={(e) => setConvertFrom(e.target.value as any)}
                      className="w-full bg-[#121E45] border border-white/10 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="usd">USD ($)</option>
                      <option value="eur">EUR (€)</option>
                      <option value="gbp">GBP (£)</option>
                      <option value="ngn">NGN (₦)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[8.5px] text-slate-400 block mb-1">To Currency</label>
                    <select 
                      id="pn_convert_to_selector"
                      value={convertTo}
                      onChange={(e) => setConvertTo(e.target.value as any)}
                      className="w-full bg-[#121E45] border border-white/10 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="usd">USD ($)</option>
                      <option value="eur">EUR (€)</option>
                      <option value="gbp">GBP (£)</option>
                      <option value="ngn">NGN (₦)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[8.5px] text-slate-400 block mb-1">Exchange Rate Applied</label>
                  <p className="text-xs font-mono text-amber-400 px-3 py-1.5 bg-[#121E45] rounded-lg border border-white/5 flex justify-between items-center">
                    <span>1 {convertFrom.toUpperCase()} =</span>
                    <span className="font-extrabold">{exchangeRates[convertFrom][convertTo].toLocaleString(undefined, { maximumFractionDigits: 4 })} {convertTo.toUpperCase()}</span>
                  </p>
                </div>

                <div>
                  <label className="text-[8.5px] text-slate-400 block mb-1">Swap Weight / Amount</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono">{walletConfigs[convertFrom].symbol}</span>
                    <input 
                      id="pn_convert_amount_input"
                      type="number"
                      placeholder="0.00"
                      value={convertAmount}
                      onChange={(e) => setConvertAmount(e.target.value)}
                      className="w-full bg-[#121E45] border border-white/10 focus:border-amber-500/50 outline-none rounded-xl py-2 pl-8 pr-12 text-xs text-white font-mono"
                    />
                    <button 
                      id="pn_convert_max_btn"
                      onClick={() => setConvertAmount(wallets[convertFrom].toString())}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[8px] bg-amber-500/10 hover:bg-amber-500/25 text-amber-400 font-extrabold px-1.5 py-0.5 rounded uppercase cursor-pointer"
                    >
                      Max
                    </button>
                  </div>
                </div>

                {convertAmount && parseFloat(convertAmount) > 0 && (
                  <div className="bg-[#121E45] p-2 rounded-lg text-[9.5px] text-slate-400 text-center font-semibold">
                    You will receive:{' '}
                    <span className="text-white font-black">
                      {walletConfigs[convertTo].symbol}
                      {(parseFloat(convertAmount) * exchangeRates[convertFrom][convertTo]).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                )}

                <button
                  id="pn_convert_auth_btn"
                  onClick={handleConvertFunds}
                  className="w-full py-2 bg-gradient-to-r from-amber-600 to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl hover:from-amber-500 hover:to-amber-350 transition active:scale-98 cursor-pointer"
                >
                  Authorized Instant Swap
                </button>
              </div>
            )}

            {/* ADD MONEY COLLAPSED PANEL */}
            {addMoneyOpen && (
              <div className="bg-[#0E1736] border border-amber-500/20 rounded-2xl p-4 space-y-3.5 shadow-xl animate-scaleIn" id="pn_addmoney_widget">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest">Add Money from External Source</span>
                  <button onClick={() => setAddMoneyOpen(false)} className="text-slate-400 hover:text-white cursor-pointer"><X className="w-4 h-4" /></button>
                </div>

                {addMoneyError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] p-2.5 rounded-xl flex items-center gap-1.5 leading-relaxed">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{addMoneyError}</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[8.5px] text-slate-400 block mb-1">Target Wallet</label>
                    <select 
                      id="pn_add_wallet_selector"
                      value={addWallet}
                      onChange={(e) => setAddWallet(e.target.value as any)}
                      className="w-full bg-[#121E45] border border-white/10 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="usd">USD ($)</option>
                      <option value="eur">EUR (€)</option>
                      <option value="gbp">GBP (£)</option>
                      <option value="ngn">NGN (₦)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[8.5px] text-slate-400 block mb-1">Funding Method</label>
                    <select 
                      id="pn_add_source_selector"
                      value={addSource}
                      onChange={(e) => setAddSource(e.target.value as any)}
                      className="w-full bg-[#121E45] border border-white/10 rounded-lg p-2 text-xs text-white"
                    >
                      <option value="debit_card">Debit Card</option>
                      <option value="ferizon">Ferizon Bank</option>
                      <option value="sender">Sender</option>
                    </select>
                  </div>
                </div>

                {/* Conditional Fields based on Source: Sender */}
                {addSource === 'sender' && (
                  <div className="space-y-2 border-t border-white/5 pt-2">
                    <div>
                      <label className="text-[8px] text-slate-400 block mb-1 uppercase font-bold">Sender Name</label>
                      <input
                        id="pn_add_sender_name_input"
                        type="text"
                        placeholder="e.g. Alexander Sterling"
                        value={addSenderName}
                        onChange={(e) => setAddSenderName(e.target.value)}
                        className="w-full bg-[#121E45] border border-white/10 p-2 text-xs text-white rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-slate-400 block mb-1 uppercase font-bold">Sender Bank</label>
                      <input
                        id="pn_add_sender_bank_input"
                        type="text"
                        placeholder="e.g. JPMorgan Chase / Bank of America"
                        value={addSenderBank}
                        onChange={(e) => setAddSenderBank(e.target.value)}
                        className="w-full bg-[#121E45] border border-white/10 p-2 text-xs text-white rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-slate-400 block mb-1 uppercase font-bold">Sender</label>
                      <input
                        id="pn_add_sender_ref_input"
                        type="text"
                        placeholder="Sender account number, email, or handle"
                        value={addSenderRef}
                        onChange={(e) => setAddSenderRef(e.target.value)}
                        className="w-full bg-[#121E45] border border-white/10 p-2 text-xs text-white rounded-lg focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-slate-400 block mb-1 uppercase font-bold">Transaction Type</label>
                      <select
                        id="pn_add_sender_txtype_select"
                        value={addSenderTxType}
                        onChange={(e) => setAddSenderTxType(e.target.value)}
                        className="w-full bg-[#121E45] border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none"
                      >
                        {SENDER_TRANSACTION_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Conditional Fields based on Source */}
                {addSource === 'ferizon' && (
                  <div className="space-y-2 border-t border-white/5 pt-2">
                    <div>
                      <label className="text-[8px] text-slate-400 block mb-1 uppercase font-bold">Ferizon Account Number</label>
                      <input 
                        id="pn_add_ferizonacc_input"
                        type="text"
                        placeholder="e.g. 10248839"
                        value={addFerizonAccount}
                        onChange={(e) => setAddFerizonAccount(e.target.value)}
                        className="w-full bg-[#121E45] border border-white/10 p-2 text-xs text-white rounded-lg focus:outline-none font-mono"
                      />
                      <p className="text-[8px] text-slate-400 mt-1">
                        Sweeps entire available card balance from Ferizon Bank into Polynational USD Wallet via 5-second transfer.
                      </p>
                    </div>
                  </div>
                )}

                {/* Conditional Fields based on Source */}
                {addSource === 'debit_card' && (
                  <div className="space-y-2 border-t border-white/5 pt-2">
                    <div>
                      <label className="text-[8px] text-slate-400 block mb-1 uppercase">Cardholder Name</label>
                      <input 
                        id="pn_add_cardname_input"
                        type="text"
                        placeholder="e.g. Edward Azubuike"
                        value={addCardName}
                        onChange={(e) => setAddCardName(e.target.value)}
                        className="w-full bg-[#121E45] border border-white/10 p-2 text-xs text-white rounded-lg focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-slate-400 block mb-1 uppercase">16-Digit Card Number</label>
                      <input 
                        id="pn_add_cardnum_input"
                        type="text"
                        maxLength={16}
                        placeholder="4111 2222 3333 4444"
                        value={addCardNum}
                        onChange={(e) => setAddCardNum(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-[#121E45] border border-white/10 p-2 text-xs text-white rounded-lg focus:outline-none font-mono"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[8.5px] text-slate-400 block mb-1">
                    {addSource === 'sender' ? 'Amount' : 'Deposit Amount'}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-slate-400 text-xs">{walletConfigs[addWallet].symbol}</span>
                    <input 
                      id="pn_add_amount_input"
                      type="number"
                      placeholder="0.00"
                      value={addAmount}
                      onChange={(e) => setAddAmount(e.target.value)}
                      className="w-full bg-[#121E45] border border-white/10 rounded-xl py-2 pl-7 pr-4 text-xs text-white font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  id="pn_add_confirm_btn"
                  onClick={handleAddMoneySubmit}
                  className="w-full py-2 bg-gradient-to-r from-amber-600 to-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl hover:from-amber-500 hover:to-amber-305 transition active:scale-98 cursor-pointer"
                >
                  {addSource === 'sender' ? 'Fund' : 'Confirm Inbound Funding'}
                </button>
              </div>
            )}

            {/* CHRONOLOGICAL TRANSACTION LEDGER LIST */}
            <div className="space-y-2">
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 block">System Ledgers</span>
              <div className="space-y-1.5 max-h-[300px] overflow-y-auto" id="pn_ledger_list">
                {transactions.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 text-[10px] bg-[#0E1736]/40 rounded-xl border border-white/5">
                    No transactions found in this account profile.
                  </div>
                ) : (
                  transactions.map((tx) => (
                    <div 
                      key={tx.id} 
                      onClick={() => handleOpenReceipt(tx)}
                      className="p-3 bg-[#0E1736]/40 border border-white/5 rounded-xl flex justify-between items-center cursor-pointer hover:bg-[#0E1736]/75 hover:border-amber-500/30 transition group text-left"
                      id={`pn_ledgertx_${tx.id}`}
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-white group-hover:text-amber-400 transition truncate">{tx.source}</p>
                        <span className="text-[8px] text-slate-500 font-mono mt-0.5 block">{tx.timestamp}</span>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`text-[11px] font-mono font-black ${tx.type === 'Credit' ? 'text-emerald-400' : tx.type === 'Exchange' ? 'text-amber-400' : 'text-rose-400'}`}>
                          {tx.type === 'Credit' ? '+' : tx.type === 'Exchange' ? '★' : '-'}
                          {walletConfigs[(tx.currency || 'USD').toLowerCase() as any]?.symbol || '$'}
                          {typeof tx.amount === 'number' ? tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : (tx.amount || '0.00')}
                        </span>
                        <p className="text-[7.5px] uppercase tracking-widest text-slate-500 font-mono scale-95 origin-right mt-0.5">{tx.type}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}

        {/* SCREEN: GLOBAL WIRE TRANSFER */}
        {currentScreen === 'wire' && (
          <div className="space-y-4 animate-fadeIn" id="pn_screen_wire">
            <div className="flex items-center gap-2 mb-2">
              <button onClick={() => setCurrentScreen('dashboard')} className="p-1 bg-[#121E45] rounded-lg text-amber-400 cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
              <h2 className="text-xs font-black uppercase tracking-wider text-white">Send Globally (SWIFT Wire)</h2>
            </div>

            {wireError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] p-2.5 rounded-xl flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{wireError}</span>
              </div>
            )}

            <div className="bg-[#0E1736]/60 border border-white/5 rounded-2xl p-4 space-y-3.5">
              
              <div>
                <label className="text-[8.5px] text-slate-400 block mb-1">Source Foreign Portfolio</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['usd', 'eur', 'gbp'] as const).map(w => (
                    <button
                      id={`pn_wire_src_${w}`}
                      key={w}
                      onClick={() => setWireFrom(w)}
                      className={`py-1.5 px-2 border rounded-lg text-[9px] font-black uppercase transition cursor-pointer flex justify-between items-center ${
                        wireFrom === w 
                        ? 'bg-[#121E45] text-amber-400 border-amber-500/50' 
                        : 'bg-transparent text-slate-400 border-white/5 hover:bg-white/5'
                      }`}
                    >
                      <span>{w.toUpperCase()}</span>
                      <span className="font-mono text-[8px] opacity-70">({walletConfigs[w].symbol}{wallets[w].toLocaleString(undefined, { maximumFractionDigits: 0 })})</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[8.5px] text-slate-400 block mb-1">Select Country</label>
                  <select 
                    id="pn_wire_country_selector"
                    value={wireCountry}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="w-full bg-[#121E45] border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none cursor-pointer"
                  >
                    <option value="United States 🇺🇸">United States 🇺🇸</option>
                    <option value="United Kingdom 🇬🇧">United Kingdom 🇬🇧</option>
                    <option value="Germany 🇩🇪">Germany 🇩🇪</option>
                    <option value="Canada 🇨🇦">Canada 🇨🇦</option>
                    <option value="France 🇫🇷">France 🇫🇷</option>
                    <option value="Australia 🇦🇺">Australia 🇦🇺</option>
                  </select>
                </div>

                <div>
                  <label className="text-[8.5px] text-slate-400 block mb-1">Beneficiary SWIFT / BIC</label>
                  <input 
                    id="pn_wire_swift_input"
                    type="text"
                    placeholder="e.g. PNATUS33XXX"
                    value={wireSwift}
                    onChange={(e) => setWireSwift(e.target.value.toUpperCase())}
                    className="w-full bg-[#121E45] border border-[#1A2C64] hover:border-white/10 outline-none rounded-lg p-2 text-xs text-white focus:border-amber-500/50 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[8.5px] text-slate-400 block mb-1">Recipient Account Holder Full Name</label>
                <input 
                  id="pn_wire_name_input"
                  type="text"
                  placeholder="Recipient Full Name or KASH email"
                  value={wireName}
                  onChange={(e) => setWireName(e.target.value)}
                  className="w-full bg-[#121E45] border border-[#1A2C64] rounded-lg p-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
                />
                {kashWireRecipient && (
                  <p className="mt-1 text-[9.5px] font-bold text-emerald-400 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3 shrink-0" />
                    KASH Account Detected: {kashWireRecipient.fullName} (@{kashWireRecipient.username})
                  </p>
                )}
              </div>

              <div>
                <label className="text-[8.5px] text-slate-400 block mb-1">IBAN / Account Number</label>
                <input 
                  id="pn_wire_iban_input"
                  type="text"
                  placeholder="GB29 PNAT 9012 5543..."
                  value={wireIban}
                  onChange={(e) => setWireIban(e.target.value.toUpperCase())}
                  className="w-full bg-[#121E45] border border-[#1A2C64] rounded-lg p-2 text-xs text-white focus:outline-none focus:border-amber-500/50 font-mono"
                />
              </div>

              <div className="border-t border-white/5 pt-3">
                <label className="text-[8.5px] text-slate-400 block mb-1">Transfer Volume</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-slate-355 text-xs text-amber-400">{walletConfigs[wireFrom].symbol}</span>
                  <input 
                    id="pn_wire_amount_input"
                    type="number"
                    placeholder="0.00"
                    value={wireAmount}
                    onChange={(e) => setWireAmount(e.target.value)}
                    className="w-full bg-[#121E45] border border-white/10 rounded-xl py-2.5 pl-8 pr-12 text-xs text-white font-mono"
                  />
                  <button 
                    id="pn_wire_max_btn"
                    onClick={() => setWireAmount(wallets[wireFrom].toString())}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[8px] bg-red-400/10 hover:bg-red-400/20 text-amber-500 font-extrabold px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    Max
                  </button>
                </div>
              </div>

              {(() => {
                const parsedAmt = parseFloat(wireAmount);
                const isInsufficient =
                  wallets[wireFrom] <= 0 ||
                  (Number.isFinite(parsedAmt) && parsedAmt > wallets[wireFrom]);
                const isDisabled =
                  !Number.isFinite(parsedAmt) || parsedAmt <= 0 || isInsufficient;
                return (
                  <>
                    {isInsufficient && (
                      <div className="bg-red-500/10 border border-red-500/25 text-red-400 text-[9.5px] font-bold p-2 rounded-xl text-center">
                        Insufficient {wireFrom.toUpperCase()} balance ({walletConfigs[wireFrom].symbol}{wallets[wireFrom].toLocaleString()} available).
                      </div>
                    )}
                    <button
                      id="pn_wire_submit_btn"
                      onClick={handleAuthorizeWire}
                      disabled={isDisabled}
                      className={`w-full py-2.5 font-black text-xs uppercase tracking-wider rounded-xl transition ${
                        isDisabled
                          ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                          : 'bg-gradient-to-r from-amber-600 to-amber-400 text-slate-950 hover:from-amber-500 active:scale-95 cursor-pointer'
                      }`}
                    >
                      {isInsufficient ? 'Insufficient Balance' : 'Authorize SWIFT Wire'}
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* SCREEN: FINTECH BRIDGE TO MONIPAY */}
        {currentScreen === 'bridge' && (
          <div className="space-y-4 animate-fadeIn" id="pn_screen_bridge">
            <div className="flex items-center gap-2 mb-2">
              <button onClick={() => setCurrentScreen('dashboard')} className="p-1 bg-[#121E45] rounded-lg text-amber-400 cursor-pointer"><ArrowLeft className="w-4 h-4" /></button>
              <h2 className="text-xs font-black uppercase tracking-wider text-white">Send to Local Bank (MoniPay Bridge)</h2>
            </div>

            {bridgeError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] p-2.5 rounded-xl flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{bridgeError}</span>
              </div>
            )}

            <div className="bg-[#121E45]/40 border border-amber-500/10 rounded-2xl p-4 space-y-4">
              <div className="p-3 bg-amber-500/5 rounded-xl border border-amber-500/10 mb-1">
                <p className="text-[10px] leading-normal text-amber-400 font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  MoniPay Fintech tunnel is instant and strictly handles Naira (NGN) portfolios.
                </p>
              </div>

              <div>
                <label className="text-[8.5px] text-slate-400 block mb-1">Recipient MoniPay 10-Digit Account Number</label>
                <div className="relative">
                  <input 
                    id="pn_bridge_acct_input"
                    type="text"
                    maxLength={10}
                    placeholder="Enter MoniPay Account (e.g. 2049583192)"
                    value={bridgeAccount}
                    onChange={(e) => setBridgeAccount(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-[#0E1736] border border-[#1A2C64] focus:border-amber-500/50 outline-none rounded-xl p-2.5 text-xs text-white font-mono tracking-widest pl-4"
                  />
                  {isValidatingBridge && (
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[8px] text-amber-500 font-bold tracking-widest uppercase animate-pulse">
                      Resolving...
                    </span>
                  )}
                </div>
              </div>

              {/* Resolved Payee Box */}
              {bridgeAccount.length === 10 && !isValidatingBridge && (
                bridgeResolvedName ? (
                  <div className="p-3 bg-[#0E1736] rounded-xl border border-emerald-500/25 flex justify-between items-center animate-fadeIn" id="pn_bridge_payee_box">
                    <div>
                      <span className="text-[7.5px] uppercase tracking-wider text-slate-500 font-mono block">Resolved Payee Name</span>
                      <p className="text-xs font-black text-amber-400">{bridgeResolvedName}</p>
                    </div>
                    <span className="text-[8px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded-full select-none">
                      Matched ✓
                    </span>
                  </div>
                ) : (
                  <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/25 flex justify-between items-center animate-fadeIn" id="pn_bridge_payee_error_box">
                    <div>
                      <span className="text-[7.5px] uppercase tracking-wider text-red-300/80 font-mono block">Account Verification Failed</span>
                      <p className="text-[11px] font-bold text-red-400">{bridgeError || 'Account number not found in MoniPay.'}</p>
                    </div>
                    <span className="text-[8px] bg-red-500/15 border border-red-500/30 text-red-300 font-bold px-2 py-0.5 rounded-full select-none shrink-0">
                      Not Matched
                    </span>
                  </div>
                )
              )}

              <div>
                <label className="text-[8.5px] text-slate-400 block mb-1">Naira Amount to Bridge</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-slate-400 text-xs text-[#00C37A] font-black">₦</span>
                  <input 
                    id="pn_bridge_amount_input"
                    type="number"
                    placeholder="0.00"
                    value={bridgeAmount}
                    onChange={(e) => setBridgeAmount(e.target.value)}
                    className="w-full bg-[#0E1736] border border-[#1A2C64] focus:border-amber-500/50 outline-none rounded-xl py-2 pl-7 pr-4 text-xs text-white font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[8px] text-slate-550 font-mono font-bold tracking-widest">
                    Available: ₦{wallets.ngn.toLocaleString()}
                  </span>
                </div>
              </div>

              {(() => {
                const parsedAmt = parseFloat(bridgeAmount);
                const isInsufficient =
                  wallets.ngn <= 0 ||
                  (Number.isFinite(parsedAmt) && parsedAmt > wallets.ngn);
                const isAcctInvalid =
                  bridgeAccount.length !== 10 || isValidatingBridge || !bridgeResolvedName;
                const isDisabled =
                  !Number.isFinite(parsedAmt) || parsedAmt <= 0 || isInsufficient || isAcctInvalid;
                return (
                  <>
                    {isInsufficient && (
                      <div className="bg-red-500/10 border border-red-500/25 text-red-400 text-[9.5px] font-bold p-2 rounded-xl text-center">
                        Insufficient NGN balance (₦{wallets.ngn.toLocaleString()} available).
                      </div>
                    )}
                    <button
                      id="pn_bridge_confirm_btn"
                      onClick={handleAuthorizeBridge}
                      disabled={isDisabled}
                      className={`w-full py-2.5 font-black text-xs uppercase tracking-wider rounded-xl transition ${
                        isDisabled
                          ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                          : 'bg-gradient-to-r from-amber-600 to-amber-400 text-slate-950 hover:from-amber-500 active:scale-95 cursor-pointer'
                      }`}
                    >
                      {isInsufficient
                        ? 'Insufficient Balance'
                        : isValidatingBridge
                          ? 'Verifying Account...'
                          : bridgeAccount.length === 10 && !bridgeResolvedName
                            ? 'Invalid Account Number'
                            : 'Confirm Cross-App Transfer'}
                    </button>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* SCREEN: CARD MANAGEMENT (THE BLACK CARD) */}
        {currentScreen === 'cards' && (
          <div className="space-y-4 animate-fadeIn" id="pn_screen_cards">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">Polynational World Elite Black Card</h2>
            </div>

            {/* BLACK CARD DECK */}
            <div className="bg-gradient-to-br from-zinc-900 via-[#111116] to-[#0A0A0F] border border-amber-500/30 rounded-2.5xl rounded-3xl p-5 relative overflow-hidden shadow-2xl h-[160px] flex flex-col justify-between" id="pn_black_card_layer">
              {/* Abstract luxury textures */}
              <div className="absolute top-[-30%] right-[-20%] w-48 h-48 bg-gradient-to-br from-amber-500/10 to-transparent rounded-full blur-2xl"></div>
              <div className="absolute top-1/2 left-3 w-10 h-7 rounded bg-amber-500/20 border border-amber-500/40 opacity-70"></div> {/* Chip */}
              
              <div className="flex justify-between items-start z-10">
                <div>
                  <span className="text-[10px] font-black tracking-widest text-[#D4AF37] block">WORLD ELITE</span>
                  <span className="text-[7.5px] font-mono text-zinc-500 uppercase tracking-widest">Mastercard • Debit</span>
                </div>

                <div className="flex flex-col items-end">
                  <div className="flex gap-1.5 items-center">
                    <div className="w-5 h-5 rounded-full bg-red-500/80"></div>
                    <div className="w-5 h-5 rounded-full bg-amber-500/80 -ml-3"></div>
                  </div>
                </div>
              </div>

              <div className="mt-6 z-10">
                <p className="text-md font-mono text-white tracking-widest leading-none bg-black/20 p-1.5 rounded inline-block backdrop-blur-xs select-text">
                  {card.number}
                </p>
                
                <div className="flex justify-between items-center mt-3 text-[8.5px] font-mono text-zinc-400">
                  <div>
                    <span className="text-[6.5px] text-zinc-500 block uppercase font-sans">Expiry</span>
                    <span>{card.expiry}</span>
                  </div>
                  <div>
                    <span className="text-[6.5px] text-zinc-500 block uppercase font-sans">CVV</span>
                    <span>{card.cvv}</span>
                  </div>
                  <div>
                    <span className="text-[6.5px] text-zinc-500 block uppercase font-sans">Cardholder</span>
                    <span className="font-sans font-extrabold uppercase text-[#D4AF37]">{profile.name}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* UPGRADE AND REPLACE OPTION */}
            <div className="bg-[#0E1736]/40 border border-white/5 p-4 rounded-2xl space-y-3.5">
              <h3 className="text-[10px] font-black uppercase text-white tracking-wider flex items-center gap-1.5">
                <RefreshCw className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
                Premium Card Issuing Engine
              </h3>
              
              <p className="text-[10px] leading-relaxed text-slate-400">
                Need to rotate credentials? Replace your virtual World Elite Card instantly. This destroys your old account details, updates the virtual chip, and deducts the **$50.00 issuing fee** securely from your USD portfolio.
              </p>

              <button
                id="pn_replace_card_btn"
                onClick={handleReplaceCard}
                className="w-full py-2 bg-gradient-to-r from-red-600/30 to-amber-600/30 border border-amber-500/40 text-amber-400 hover:text-white hover:bg-amber-500 hover:border-amber-550 rounded-xl text-xs font-black uppercase tracking-wider transition active:scale-95 cursor-pointer"
              >
                Destroy & Issuing Fresh Elite Card
              </button>
            </div>

          </div>
        )}

        {/* SCREEN: SETTINGS (ADMIN PANEL & KYC SUMMARY) */}
        {currentScreen === 'settings' && (
          <div className="space-y-4 animate-fadeIn" id="pn_screen_settings">
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">Admin settings & KYC</h2>
            </div>

            <div className="bg-[#0E1736]/40 border border-white/5 rounded-2xl p-4 space-y-4">
              <div className="flex gap-3 items-center border-b border-white/5 pb-3.5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center font-black text-slate-950 text-md uppercase">
                  {profile.name[0]}
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">{profile.name}</h3>
                  <span className="text-[9px] text-[#00C37A] font-bold tracking-wider uppercase bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full inline-block mt-0.5">
                    {profile.kycStatus}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Sim. Legal Entity Account</span>
                  <span className="font-extrabold text-white font-mono uppercase">{profile.name} (Local)</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">SWIFT Routing Terminal</span>
                  <span className="font-extrabold text-amber-400 font-mono">PNAT_US_NYXX_01</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Default Carousel Focus</span>
                  <select
                    id="pn_settings_default_currency"
                    value={profile.defaultCurrency}
                    onChange={(e) => setProfile(prev => ({ ...prev, defaultCurrency: e.target.value as any }))}
                    className="bg-[#121E45] border border-white/10 rounded px-2 py-0.5 text-[10.5px] text-white"
                  >
                    <option value="usd">USD ($)</option>
                    <option value="eur">EUR (€)</option>
                    <option value="gbp">GBP (£)</option>
                    <option value="ngn">NGN (₦)</option>
                  </select>
                </div>
              </div>

              <div className="p-3 bg-amber-500/5 rounded-xl border border-amber-505/10 border-amber-500/10 text-[9.5px] leading-relaxed text-amber-500 font-mono text-center">
                KYC Tier 3 permits high-capacity international wire operations up to $500,000 equivalent per block. For adjustments, contact Swiss Admin.
              </div>
            </div>
          </div>
        )}

        {/* SCREEN: PREMIUM GLOWING RECEIPT VIEW */}
        {currentScreen === 'receipt' && activeReceipt && (
          <div className="space-y-4 animate-scaleIn text-center pt-2" id="pn_screen_receipt">
            
            <div className="w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/5">
              <CheckCircle className="w-8 h-8 text-amber-400" />
            </div>

            <div>
              <p className="text-[10px] font-black uppercase text-[#00C37A] tracking-widest font-mono">Transfer Authorized</p>
              <h2 className="text-2xl font-black text-white mt-1">
                {walletConfigs[(activeReceipt?.currency || 'USD').toLowerCase() as any]?.symbol || '$'}
                {typeof activeReceipt?.amount === 'number' ? activeReceipt.amount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : (activeReceipt?.amount || '0.00')}
              </h2>
              <span className="text-[9px] text-slate-400 block mt-0.5">Through SWIFT System Route</span>
            </div>

            <div className="bg-[#0E1736]/60 border border-white/5 rounded-2xl p-4 text-left space-y-3 max-w-[280px] mx-auto text-xs">
              
              <div className="flex justify-between items-start border-b border-white/5 pb-2">
                <span className="text-slate-400">Beneficiary Target</span>
                <div className="text-right">
                  <p className="font-extrabold text-white">{activeReceipt.recipientName}</p>
                  <p className="text-[9px] text-slate-500 mt-0.5 leading-none font-mono">{activeReceipt.recipientDetails}</p>
                </div>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Interbank Conversion</span>
                <span className="font-mono text-amber-400">{activeReceipt.rateApplied}</span>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Clearing Time</span>
                <span className="font-semibold text-[#00C37A]">Cleared ✓</span>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400">Global Reference ID</span>
                <span className="font-mono text-[9px] text-zinc-300 tracking-wider flex items-center gap-1">
                  {activeReceipt.refId}
                  <button 
                    id="pn_receipt_copy_ref"
                    onClick={() => {
                      navigator.clipboard.writeText(activeReceipt.refId);
                      setCopiedText(true);
                      setTimeout(() => setCopiedText(false), 2000);
                    }}
                    className="text-amber-400 hover:text-white cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </span>
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono border-t border-white/5 pt-2">
                <span>TIMESTAMP</span>
                <span>{activeReceipt.timeStr}</span>
              </div>
            </div>

            {copiedText && (
              <span className="text-[8px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-mono uppercase inline-block">
                Reference ID copied to clipboard!
              </span>
            )}

            <div className="space-y-2 max-w-[280px] mx-auto pt-2">
              <button
                id="pn_btn_download_pdf"
                onClick={() => {
                  alert('Premium PDF statement generated! Check folder `/Simulated_Downloads/PDF_' + activeReceipt.refId + '.pdf`');
                }}
                className="w-full py-2 bg-[#121E45] border border-amber-500/10 text-amber-450 text-amber-400 text-xs font-black uppercase rounded-xl hover:bg-amber-500 hover:text-slate-950 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Download Digital PDF Statement
              </button>

              <button
                id="pn_btn_receipt_close"
                onClick={() => { setCurrentScreen('dashboard'); setActiveReceipt(null); }}
                className="w-full py-1.5 text-slate-400 text-[10px] font-bold uppercase hover:text-white cursor-pointer"
              >
                Return to Dashboard
              </button>
            </div>

          </div>
        )}

      </div>

      {/* FULL-SCREEN PREMIUM PROCESSING OVERLAY */}
      {isProcessingOverlay && (
        <div className="absolute inset-0 bg-[#0A1128]/95 z-50 flex flex-col justify-center items-center text-center p-6 animate-fadeIn" id="pn_processing_overlay">
          <div className="relative mb-4">
            {/* Spinning gold rings */}
            <div className="w-12 h-12 rounded-full border-2 border-white/5 border-t-amber-500 animate-spin"></div>
            <div className="w-12 h-12 rounded-full border border-amber-500/10 absolute inset-0"></div>
          </div>
          
          <h3 className="text-xs uppercase font-extrabold text-amber-400 tracking-widest font-mono">Polynational Security Core</h3>
          <p className="text-[10px] text-slate-400 mt-1 max-w-[80%] leading-relaxed">
            {processingText}
          </p>
        </div>
      )}

      {/* Dynamic Shopit International USD Checkout Request Modal */}
      {pendingPayment && pendingPayment.bankType === 'polynational' && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-end justify-center z-[9990] animate-fadeIn">
          <div className="w-full bg-[#0E1530] border-t border-amber-500/30 rounded-t-[32px] p-5 space-y-4 text-left animate-slideUp max-h-[85%] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 py-0.5 px-2.5 rounded-full text-[9px] font-bold font-mono">
                <span>$ USD International Checkout</span>
              </div>
              <button
                onClick={() => {
                  if (setPendingPayment) setPendingPayment(null);
                }}
                className="text-slate-400 hover:text-white font-extrabold text-sm"
              >
                Cancel
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-black text-white">Confirm Swiss Elite World Wire</h3>
              <p className="text-[10px] text-slate-300 leading-normal">
                You are checking out from <strong>Shopit International</strong>. Confirm payment using your Swiss Elite Black Card.
              </p>
            </div>

            {/* Items Summary Table */}
            <div className="bg-[#121A3A] p-3 rounded-2xl border border-white/5 space-y-2">
              <span className="text-[8px] font-bold uppercase text-slate-550 font-mono">Order Contents</span>
              <div className="space-y-1.5 max-h-[140px] overflow-y-auto divide-y divide-white/5">
                {pendingPayment.items?.map((it: any) => {
                  const usdUnit = it.usdPrice !== undefined ? Number(it.usdPrice) : Number(it.price || 0);
                  const qty = it.quantity ?? it.qty ?? 1;
                  return (
                    <div key={it.cartKey || it.id} className="flex justify-between text-[10px] py-1 text-left">
                      <div className="min-w-0 flex-1 pr-2">
                        <p className="font-bold text-slate-200 truncate">{it.name}</p>
                        <p className="text-[8.5px] text-slate-405">
                          {it.category}{it.market ? ` (${it.market === 'NGN' ? 'Local' : 'US'})` : ''} &times; {qty}
                        </p>
                      </div>
                      <span className="text-slate-300 font-mono font-bold">${(usdUnit * qty).toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-white/5 pt-2 flex justify-between items-center text-[11px] font-bold font-mono">
                <span className="text-slate-450">Total Purchase</span>
                <span className="text-amber-400 font-bold">${pendingPayment.amount?.toLocaleString()}</span>
              </div>
            </div>

            {/* Swiss balance strict check (no auto-replenish, greyed out if short) */}
            <div className={`border rounded-xl p-3 flex justify-between items-center ${
              wallets.usd < Number(pendingPayment.amount || 0)
                ? 'bg-red-500/10 border-red-500/30'
                : 'bg-amber-500/5 border-amber-500/15'
            }`}>
              <div className="text-left">
                <span className="text-[8px] uppercase font-bold text-slate-400 block leading-none">Your High-End USD Wallet</span>
                <strong className="text-white text-xs font-mono">${wallets.usd?.toLocaleString()}</strong>
              </div>
              {wallets.usd < Number(pendingPayment.amount || 0) && (
                <span className="text-[8.5px] text-red-400 font-bold bg-red-500/15 px-2 py-1 rounded">
                  Need ${(Number(pendingPayment.amount || 0) - wallets.usd).toLocaleString()} more
                </span>
              )}
            </div>

            {/* Confirm wire button */}
            <button
              disabled={wallets.usd < Number(pendingPayment.amount || 0) || wallets.usd <= 0 || isProcessingOverlay}
              onClick={() => {
                const paymentCost = Number(pendingPayment.amount || 0);
                if (wallets.usd < paymentCost || wallets.usd <= 0) return;
                setIsProcessingOverlay(true);
                setProcessingText("Establishing encrypted Swiss payment tunnels...");

                setTimeout(() => {
                  setWallets(prev => ({
                    ...prev,
                    usd: Math.max(0, prev.usd - paymentCost)
                  }));

                  // Add to ledger
                  const newTx: PNTransaction = {
                    id: 'pn_tx_shopit_' + Date.now(),
                    type: 'Debit',
                    source: `Shopit International Checkout`,
                    amount: paymentCost,
                    currency: 'USD',
                    timestamp: 'Just now'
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
                        : SHOPIT_DELIVERY_FEE_USD;
                    const subtotal =
                      typeof pendingPayment.subtotal === 'number'
                        ? pendingPayment.subtotal
                        : Math.max(0, Number((paymentCost - deliveryFee).toFixed(2)));

                    const order = createShopitDeliveryOrderFromPurchase({
                      items: pendingPayment.items,
                      currency: 'USD',
                      subtotal,
                      deliveryFee,
                      totalPaid: paymentCost,
                      paymentMethod: 'Polynational Swiss Pay',
                      nowSim: getSimulatedTime(),
                    });
                    registerPurchasedSystemsImmediately(pendingPayment.items, 'USD', getSimulatedTime(), order.id);

                    // Clear cart
                    localStorage.setItem('shopit_cart', JSON.stringify([]));

                    window.dispatchEvent(
                      new CustomEvent('send_virtual_mail', {
                        detail: {
                          sender: 'Shopit International',
                          senderEmail: 'orders@shopit.com',
                          senderPhoto: '🌍',
                          toName: localStorage.getItem('mail_user_name') || 'Customer',
                          toEmail: localStorage.getItem('mail_user_email') || 'princeetim37@gmail.com',
                          subject: `Shopit International Order Confirmed (${order.orderNumber})`,
                          preview: `Paid $${paymentCost.toLocaleString()} (incl. $${deliveryFee.toFixed(2)} delivery). Ships to Nigeria in ${order.shipToNigeriaDays} days.`,
                          body: `Thank you for your Shopit International order!\n\nOrder Number: ${order.orderNumber}\nPayment Method: Polynational Swiss Pay ($)\nSubtotal: $${subtotal.toLocaleString()}\nDelivery Fee: $${deliveryFee.toFixed(2)}\nTotal Paid: $${paymentCost.toLocaleString()}\n\nItems Ordered:\n${formatShopitOrderLineSummary(pendingPayment.items)}\n\nShipping Schedule:\n1. International transit to Nigeria: ${order.shipToNigeriaDays} days (an email will notify you upon arrival in Nigeria).\n2. Local delivery countdown (${order.deliveryWorkingDays} working days, excluding weekends) starts after arrival in Nigeria.`,
                        },
                      })
                    );

                    onTriggerNotification(
                      "Polynational Swiss Wire",
                      `Paid $${paymentCost.toLocaleString()}! Order ${order.orderNumber} ships to Nigeria in ${order.shipToNigeriaDays} days.`
                    );
                    addLog(`Shopit: Checkout complete inside Polynational for $${paymentCost} (Order ${order.orderNumber})`);
                  }

                  // Reset payment
                  if (setPendingPayment) {
                    setPendingPayment(null);
                  }
                  localStorage.removeItem('ios_pending_payment');

                  // Dispatch events as well
                  window.dispatchEvent(new Event('shopit_cart_updated'));

                  setIsProcessingOverlay(false);
                }, 2000);
              }}
              className={`w-full py-3.5 font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition text-center ${
                wallets.usd < Number(pendingPayment.amount || 0) || wallets.usd <= 0 || isProcessingOverlay
                  ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                  : 'bg-gradient-to-r from-amber-600 to-amber-500 text-slate-950 active:scale-97 cursor-pointer'
              }`}
            >
              {wallets.usd < Number(pendingPayment.amount || 0) || wallets.usd <= 0
                ? 'Insufficient USD Balance'
                : 'Confirm Swiss Elite Wire ($)'}
            </button>
          </div>
        </div>
      )}

      {/* NAVIGATION BAR BAR */}
      <div className="absolute bottom-0 inset-x-0 bg-[#0A1128]/95 border-t border-white/5 h-14 flex items-center justify-around z-30 shrink-0 text-slate-400 select-none pb-0.5" id="pn_nav_bar">
        <button 
          id="pn_nav_item_dashboard"
          onClick={() => setCurrentScreen('dashboard')} 
          className={`flex flex-col items-center gap-1 group cursor-pointer ${currentScreen === 'dashboard' || currentScreen === 'receipt' ? 'text-amber-400' : 'hover:text-slate-200'}`}
        >
          <Wallet className="w-4 h-4 group-hover:scale-105 transition" />
          <span className="text-[8px] font-black uppercase tracking-wider">Wallets</span>
        </button>

        <button 
          id="pn_nav_item_transfer"
          onClick={() => setCurrentScreen('wire')} 
          className={`flex flex-col items-center gap-1 group cursor-pointer ${currentScreen === 'wire' || currentScreen === 'bridge' ? 'text-amber-400' : 'hover:text-slate-200'}`}
        >
          <Send className="w-4 h-4 group-hover:scale-105 transition" />
          <span className="text-[8px] font-black uppercase tracking-wider">Transfer</span>
        </button>

        <button 
          id="pn_nav_item_cards"
          onClick={() => setCurrentScreen('cards')} 
          className={`flex flex-col items-center gap-1 group cursor-pointer ${currentScreen === 'cards' ? 'text-amber-400' : 'hover:text-slate-200'}`}
        >
          <CreditCard className="w-4 h-4 group-hover:scale-105 transition" />
          <span className="text-[8px] font-black uppercase tracking-wider font-sans">Black Card</span>
        </button>

        <button 
          id="pn_nav_item_settings"
          onClick={() => setCurrentScreen('settings')} 
          className={`flex flex-col items-center gap-1 group cursor-pointer ${currentScreen === 'settings' ? 'text-amber-400' : 'hover:text-slate-200'}`}
        >
          <Settings className="w-4 h-4 group-hover:scale-105 transition" />
          <span className="text-[8px] font-black uppercase tracking-wider font-sans">KYC</span>
        </button>
      </div>

    </div>
  );
};
