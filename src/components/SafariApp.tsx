import React, { useState, useEffect } from 'react';
import { 
  Globe, ShieldAlert, ShieldCheck, Search, ArrowLeft, ArrowRight, RefreshCw, 
  Lock, Copy, Check, CheckCircle2, AlertTriangle, ExternalLink, Mail, Key, Clock, CreditCard
} from 'lucide-react';
import { EverythingFbApp } from './EverythingFbApp';
import { ToolsComSite } from './ToolsComSite';
import { KashApp } from './KashApp';
import { BlueSurveySite } from './BlueSurveySite';
import { Meta9TraderSite } from './Meta9TraderSite';

interface SafariAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  setActiveApp?: (id: string | null) => void;
  isSystemBrowser?: boolean;
}

export interface LogListing {
  id: string;
  platform: 'Ferizon';
  accountType: string;
  balance: number;
  price: number;
  expiresInSeconds: number;
  isScam: boolean; // 20% secret flag
  username: string;
  createdTime: number;
}

export interface CCVLogListing {
  id: string;
  purchasePrice: number;
  cardBalance: number;
  cardNumber: string;
  cardholderName: string;
  escrowAccount?: string;
}

export const SafariApp: React.FC<SafariAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  setActiveApp,
  isSystemBrowser = false
}) => {
  const [url, setUrl] = useState<string>(() => {
    const saved = localStorage.getItem('safari_url_input_v1') || localStorage.getItem('safari_active_url_v1') || '';
    return saved.toLowerCase().includes('ai.studio') ? '' : saved;
  });
  const [activeTabUrl, setActiveTabUrl] = useState<string>(() => {
    const saved = localStorage.getItem('safari_active_url_v1') || '';
    return saved.toLowerCase().includes('ai.studio') ? '' : saved;
  });

  useEffect(() => {
    if (activeTabUrl) {
      localStorage.setItem('safari_active_url_v1', activeTabUrl);
    } else {
      localStorage.removeItem('safari_active_url_v1');
    }
  }, [activeTabUrl]);

  useEffect(() => {
    if (url) {
      localStorage.setItem('safari_url_input_v1', url);
    } else {
      localStorage.removeItem('safari_url_input_v1');
    }
  }, [url]);
  
  // CCV Darkweb Gateway Subscription State
  const [ccvSubExpiresAt, setCcvSubExpiresAt] = useState<number>(() => {
    return Number(localStorage.getItem('ccv_subscription_expires_at') || '0');
  });
  const [isVerifyingSub, setIsVerifyingSub] = useState<boolean>(false);
  const [copiedGateAcc, setCopiedGateAcc] = useState<boolean>(false);
  const [copiedGateName, setCopiedGateName] = useState<boolean>(false);

  // CCV Marketplace Logs Inventory Persistence (30 active generated listings)
  const [ccvLogs, setCcvLogs] = useState<CCVLogListing[]>(() => {
    const saved = localStorage.getItem('ccv_marketplace_logs_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 30) return parsed;
      } catch (e) {}
    }
    return generate30CCVLogs();
  });

  useEffect(() => {
    localStorage.setItem('ccv_marketplace_logs_v1', JSON.stringify(ccvLogs));
  }, [ccvLogs]);

  function generate30CCVLogs(): CCVLogListing[] {
    const list: CCVLogListing[] = [];
    for (let i = 0; i < 30; i++) {
      list.push(createRandomCCVLog(i));
    }
    return list;
  }

  function createRandomCCVLog(offset = 0): CCVLogListing {
    const firstNames = ['Marcus', 'Elena', 'David', 'Sophia', 'Alexander', 'Chloe', 'James', 'Isabella', 'Viktor', 'Olivia', 'Carlos', 'Mia', 'Dmitri', 'Emily', 'Jackson', 'Ava', 'Lucas', 'Charlotte', 'Benjamin', 'Amelia'];
    const lastNames = ['Vance', 'Rostova', 'Miller', 'Rodriguez', 'Sokolov', 'Chen', 'Dupont', 'Kovac', 'Schneider', 'O\'Connor', 'Petrov', 'Gallagher', 'Novak', 'Takahashi', 'Moreau', 'Sinclair', 'Varga', 'Nakamura'];

    const purchasePrice = Math.floor(1000 + Math.random() * 49000); // $1,000 - $50,000
    
    // Weighted card balance: 85% < $500k ($30k-$480k), 15% > $500k ($500k-$1M)
    const isUltraHigh = Math.random() < 0.15;
    let cardBalance = 0;
    if (isUltraHigh) {
      cardBalance = Math.floor(500000 + Math.random() * 500000);
    } else {
      cardBalance = Math.floor(30000 + Math.random() * 450000);
    }

    if (cardBalance < purchasePrice * 2) {
      cardBalance = purchasePrice * 2 + Math.floor(Math.random() * 50000);
    }

    const prefix = ['4532', '5421', '4111', '5200', '4916', '3782', '5543'][Math.floor(Math.random() * 7)];
    let numStr = prefix;
    for (let k = 0; k < 3; k++) {
      numStr += ' ' + Math.floor(1000 + Math.random() * 9000).toString();
    }

    const name = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;

    return {
      id: 'ccv_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7) + '_' + offset,
      purchasePrice,
      cardBalance,
      cardNumber: numStr,
      cardholderName: name
    };
  }

  // Generate a random 10-digit number string for Escrow
  const generateEscrowAccount = () => {
    return Math.floor(1000000000 + Math.random() * 9000000000).toString();
  };

  // Selected CCV log for purchase checkout modal (persisted across app switching)
  const [selectedCCVLogForBuyState, setSelectedCCVLogForBuyState] = useState<CCVLogListing | null>(() => {
    try {
      const saved = sessionStorage.getItem("ccvActiveCheckout") || localStorage.getItem("ccvActiveCheckout");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return null;
  });

  const selectedCCVLogForBuy = selectedCCVLogForBuyState;

  const setSelectedCCVLogForBuy = (log: CCVLogListing | null) => {
    if (log) {
      const escrowAccount = log.escrowAccount || generateEscrowAccount();
      const logWithEscrow = { ...log, escrowAccount };
      setSelectedCCVLogForBuyState(logWithEscrow);
      try {
        sessionStorage.setItem("ccvActiveCheckout", JSON.stringify(logWithEscrow));
        localStorage.setItem("ccvActiveCheckout", JSON.stringify(logWithEscrow));
      } catch (e) {}
    } else {
      setSelectedCCVLogForBuyState(null);
      try {
        sessionStorage.removeItem("ccvActiveCheckout");
        localStorage.removeItem("ccvActiveCheckout");
      } catch (e) {}
    }
  };
  const [isVerifyingCCVBuy, setIsVerifyingCCVBuy] = useState<boolean>(false);
  const [copiedEscrowAcc, setCopiedEscrowAcc] = useState<boolean>(false);
  const [copiedEscrowName, setCopiedEscrowName] = useState<boolean>(false);

  // Delivered CCV Order Modal state
  const [deliveredCCVOrder, setDeliveredCCVOrder] = useState<{
    log: CCVLogListing;
    orderId: number;
  } | null>(null);
  const [copiedDeliveredCard, setCopiedDeliveredCard] = useState<boolean>(false);
  const [copiedDeliveredName, setCopiedDeliveredName] = useState<boolean>(false);
  
  // Check VPN connection
  const [vpnConnected, setVpnConnected] = useState<boolean>(() => {
    return localStorage.getItem('vpn_connected') === 'true';
  });

  // Listen for VPN updates
  useEffect(() => {
    const handleStorage = () => {
      setVpnConnected(localStorage.getItem('vpn_connected') === 'true');
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('vpn_status_changed', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('vpn_status_changed', handleStorage);
    };
  }, []);

  // Category filter for Logs Portal
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Ferizon'>('All');

  // Logs inventory persistence (purges any removed platforms)
  const [logListings, setLogListings] = useState<LogListing[]>(() => {
    const saved = localStorage.getItem('safari_log_listings_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((l: any) => l && l.platform === 'Ferizon');
          if (filtered.length > 0) return filtered;
        }
      } catch (e) {}
    }
    // Generate initial 30 listings
    return generateInitialLogs();
  });

  useEffect(() => {
    localStorage.setItem('safari_log_listings_v1', JSON.stringify(logListings));
  }, [logListings]);

  // Generate initial 30 logs
  function generateInitialLogs(): LogListing[] {
    const items: LogListing[] = [];
    for (let i = 0; i < 32; i++) {
      items.push(createNewLogItem(i));
    }
    return items;
  }

  function createNewLogItem(indexOffset = 0): LogListing {
    const platform: 'Ferizon' = 'Ferizon';
    const isHighTier = Math.random() > 0.5;
    
    // Balance and price rules
    let price = 0;
    let balance = 0;
    if (isHighTier) {
      price = Math.floor(200 + Math.random() * 150); // $200 - $350
      balance = Math.floor(2000 + Math.random() * 3000); // $2,000 - $5,000
    } else {
      price = Math.floor(60 + Math.random() * 40); // $60 - $100
      balance = Math.floor(500 + Math.random() * 1000); // $500 - $1,500
    }

    // 20% secret scam probability
    const isScam = Math.random() < 0.20;

    const prefix = 'fer_usr';
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const username = `${prefix}_${randomNum}@domain.com`;

    return {
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6) + '_' + indexOffset,
      platform,
      accountType: isHighTier ? 'Premier Institutional' : 'Verified Individual',
      balance,
      price,
      expiresInSeconds: Math.floor(300 + Math.random() * 1200), // 5m - 25m
      isScam,
      username,
      createdTime: Date.now()
    };
  }

  // Timer loop for log expirations
  useEffect(() => {
    const timer = setInterval(() => {
      setLogListings(prev => {
        let changed = false;
        const next = prev.map(item => {
          if (item.expiresInSeconds > 0) {
            return { ...item, expiresInSeconds: item.expiresInSeconds - 1 };
          }
          return item;
        });

        // Replace expired items
        const nonExpired = next.filter(item => item.expiresInSeconds > 0);
        if (nonExpired.length < next.length) {
          changed = true;
          const diff = next.length - nonExpired.length;
          for (let i = 0; i < diff; i++) {
            nonExpired.push(createNewLogItem(i));
          }
          return nonExpired;
        }

        return changed ? nonExpired : next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Checkout modal states - persisted in localStorage so switching apps keeps modal active!
  const [selectedLogForCheckout, setSelectedLogForCheckout] = useState<LogListing | null>(() => {
    const saved = localStorage.getItem('lightweb_checkout_persisted_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.selectedLogForCheckout || null;
      } catch (e) {}
    }
    return null;
  });

  const [beneficiaryDetails, setBeneficiaryDetails] = useState<{
    accountName: string;
    bankName: string;
    accountNumber: string;
    amount: number;
  } | null>(() => {
    const saved = localStorage.getItem('lightweb_checkout_persisted_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.beneficiaryDetails || null;
      } catch (e) {}
    }
    return null;
  });

  // Payment Verification steps
  const [isVerifyingWire, setIsVerifyingWire] = useState<boolean>(false);
  const [paymentStep, setPaymentStep] = useState<'details' | 'animating' | 'email_modal' | 'error'>(() => {
    const saved = localStorage.getItem('lightweb_checkout_persisted_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.paymentStep || 'details';
      } catch (e) {}
    }
    return 'details';
  });

  const [inputEmail, setInputEmail] = useState<string>(() => {
    const saved = localStorage.getItem('lightweb_checkout_persisted_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.inputEmail || '';
      } catch (e) {}
    }
    return '';
  });

  const [emailError, setEmailError] = useState<string>('');
  const [copiedAccNum, setCopiedAccNum] = useState<boolean>(false);

  // Persist modal state changes to localStorage
  useEffect(() => {
    if (selectedLogForCheckout && beneficiaryDetails) {
      localStorage.setItem('lightweb_checkout_persisted_state', JSON.stringify({
        selectedLogForCheckout,
        beneficiaryDetails,
        paymentStep,
        inputEmail
      }));
    } else {
      localStorage.removeItem('lightweb_checkout_persisted_state');
    }
  }, [selectedLogForCheckout, beneficiaryDetails, paymentStep, inputEmail]);

  // Transition animating state to email_modal reliably (prevents continuous verification loop on app switch)
  useEffect(() => {
    if (paymentStep === 'animating') {
      const timer = setTimeout(() => {
        setPaymentStep('email_modal');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [paymentStep]);

  // Auto-detect verified wire transfer from Polynational when returning to app
  useEffect(() => {
    if (paymentStep === 'details' && beneficiaryDetails && selectedLogForCheckout) {
      const checkWire = () => {
        const wireHistoryStr = localStorage.getItem('polynational_wire_history') || '[]';
        let wireHistory: any[] = [];
        try { wireHistory = JSON.parse(wireHistoryStr); } catch (e) {}

        const lastTransferStr = localStorage.getItem('polynational_last_transfer');
        let lastTransfer: any = null;
        try { if (lastTransferStr) lastTransfer = JSON.parse(lastTransferStr); } catch (e) {}

        const latest = wireHistory[0] || lastTransfer;

        const isValidWire = latest && 
          (latest.iban === beneficiaryDetails.accountNumber || latest.accountNumber === beneficiaryDetails.accountNumber) &&
          Math.abs(parseFloat(latest.amount) - beneficiaryDetails.amount) < 0.01;

        if (isValidWire) {
          setPaymentStep('animating');
        }
      };

      checkWire();
      const interval = setInterval(checkWire, 1000);
      return () => clearInterval(interval);
    }
  }, [paymentStep, beneficiaryDetails, selectedLogForCheckout]);

  // Handle Buy click
  const handleBuyClick = (log: LogListing) => {
    setSelectedLogForCheckout(log);
    
    // Generate random USD beneficiary details
    const accountNum = Math.floor(1000000000 + Math.random() * 9000000000).toString();
    const banks = ['Polynational Swiss Vault', 'Polynational Capital NY', 'Polynational Zurich Clearing'];
    const names = ['Geneva Escrow Services LLC', 'Zuerich Log Clearing SA', 'Capital Escrow Partners'];
    
    const details = {
      accountName: names[Math.floor(Math.random() * names.length)],
      bankName: banks[Math.floor(Math.random() * banks.length)],
      accountNumber: accountNum,
      amount: log.price
    };

    setBeneficiaryDetails(details);
    
    // Store in localStorage for Polynational to read / auto-resolve beneficiary name!
    localStorage.setItem('safari_active_log_checkout', JSON.stringify({
      logId: log.id,
      platform: log.platform,
      accountName: details.accountName,
      bankName: details.bankName,
      accountNumber: details.accountNumber,
      amount: details.amount
    }));

    setPaymentStep('details');
    setInputEmail('');
    setEmailError('');
  };

  // Verify Payment from Polynational
  const handleVerifyWirePayment = () => {
    if (!beneficiaryDetails || !selectedLogForCheckout) return;

    setIsVerifyingWire(true);

    setTimeout(() => {
      setIsVerifyingWire(false);

      const wireHistoryStr = localStorage.getItem('polynational_wire_history') || '[]';
      let wireHistory: any[] = [];
      try { wireHistory = JSON.parse(wireHistoryStr); } catch (e) {}

      const lastTransferStr = localStorage.getItem('polynational_last_transfer');
      let lastTransfer: any = null;
      try { if (lastTransferStr) lastTransfer = JSON.parse(lastTransferStr); } catch (e) {}

      // Latest transaction check
      const latest = wireHistory[0] || lastTransfer;

      const isValidWire = latest && 
        (latest.iban === beneficiaryDetails.accountNumber || latest.accountNumber === beneficiaryDetails.accountNumber) &&
        Math.abs(parseFloat(latest.amount) - beneficiaryDetails.amount) < 0.01;

      if (isValidWire) {
        // Trigger Payment Animation
        setPaymentStep('animating');
        
        // 3-second bounce checkmark animation then open email modal
        setTimeout(() => {
          setPaymentStep('email_modal');
        }, 3000);
      } else {
        alert("Payment Not Found: Transaction details do not match. Please ensure you sent the exact amount ($" + beneficiaryDetails.amount + ") to Account #" + beneficiaryDetails.accountNumber + " via Polynational.");
      }
    }, 1500);
  };

  // Submit Email Address for Delivery
  const handleEmailSubmit = () => {
    setEmailError('');
    if (!inputEmail.trim()) {
      setEmailError('Please enter your primary email address.');
      return;
    }

    const primaryEmail = (localStorage.getItem('mail_user_email') || 'edwardazubuike47@gmail.com').toLowerCase().trim();
    const enteredEmail = inputEmail.trim().toLowerCase();

    if (enteredEmail !== primaryEmail) {
      // Mismatched email failure
      setPaymentStep('error');
      addLog(`Safari Logs Portal: Email mismatch error! Funds lost.`);
      onTriggerNotification("Delivery Failed", "Email address mismatch. Credentials could not be dispatched.");
      return;
    }

    // Email match successful!
    if (!selectedLogForCheckout) return;

    const isScam = selectedLogForCheckout.isScam;
    const platform = selectedLogForCheckout.platform;
    const balance = selectedLogForCheckout.balance;
    const password = `Pass_${Math.floor(1000 + Math.random() * 9000)}!#`;
    const username = selectedLogForCheckout.username;
    
    const expiryDate = new Date(systemTime.getTime() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString([], {
      month: 'long', day: 'numeric', year: 'numeric'
    });

    if (!isScam) {
      // Store credentials into localStorage for Ferizon login authentication!
      const existingStr = localStorage.getItem('purchased_log_accounts') || '[]';
      let existing: any[] = [];
      try { existing = JSON.parse(existingStr); } catch (e) {}
      
      existing.push({
        platform,
        username,
        password,
        balance,
        isLightWebLog: true,
        purchasedDate: systemTime.toISOString(),
        expiryDate
      });

      localStorage.setItem('purchased_log_accounts', JSON.stringify(existing));

      // If account was previously terminated, remove from platform terminated lists
      const userLower = username.toLowerCase().trim();
      if (platform === 'Ferizon') {
        const termStr = localStorage.getItem('ferizon_terminated_accounts') || '[]';
        try {
          let termArr: string[] = JSON.parse(termStr);
          termArr = termArr.filter((u: string) => u.toLowerCase().trim() !== userLower);
          localStorage.setItem('ferizon_terminated_accounts', JSON.stringify(termArr));
        } catch (e) {}
      }

      // Dispatch automated delivery email to internal Gmail app!
      window.dispatchEvent(new CustomEvent('send_virtual_mail', {
        detail: {
          sender: `${platform} Security Delivery`,
          subject: `${platform} Account Credentials Delivered — Order Verified`,
          preview: `Your purchased ${platform} account logs are ready. Username: ${username}`,
          body: `Dear Valued Buyer,\n\nYour purchase on the Light Web Logs Portal has been verified and processed successfully.\n\nAccount Credentials Details:\n- Platform: ${platform}\n- Username / Email: ${username}\n- Temporary Password: ${password}\n- Available Portfolio Balance: $${balance.toLocaleString()}\n- Account Status: Active & Unrestricted\n\n⚠️ EXPIRATION WARNING:\nPlease use these credentials before they expire on: ${expiryDate}.\n\nYou can log into the ${platform} application directly using these credentials.\n\nThank you for choosing Light Web Logs Portal.`
        }
      }));

      onTriggerNotification(`${platform} Delivery`, `Credentials dispatched to ${enteredEmail}. Check Mail app!`);
      addLog(`Safari Portal: Delivered ${platform} log credentials to ${enteredEmail}`);
    } else {
      // Scam log - payment processed but no delivery email sent!
      addLog(`Safari Portal: 20% Scam mechanic triggered for order #${selectedLogForCheckout.id}. Payment absorbed, no credentials sent.`);
      onTriggerNotification("Order Processed", "Payment completed. Order confirmation recorded.");
    }

    // Remove purchased log and generate new one at bottom
    setLogListings(prev => {
      const filtered = prev.filter(l => l.id !== selectedLogForCheckout.id);
      filtered.push(createNewLogItem(filtered.length));
      return filtered;
    });

    // Close modal & clear checkout
    setSelectedLogForCheckout(null);
    setBeneficiaryDetails(null);
    localStorage.removeItem('safari_active_log_checkout');
  };

  const normalizeHost = (value: string) =>
    value
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/^www\./i, '')
      .replace(/\/+$/, '')
      .toLowerCase();

  const isMeta9Host = (host: string) =>
    host === 'meta9.0trader' ||
    host === 'meta9.0trader.com' ||
    host === 'meta9trader.com';

  const handleNavigate = (targetUrl: string) => {
    const trimmed = targetUrl.trim();
    const host = normalizeHost(trimmed);
    // Strictly isolate Meta9.0trader to system browsers; searching on mobile does nothing.
    if (!isSystemBrowser && isMeta9Host(host)) {
      return;
    }
    setUrl(trimmed);
    setActiveTabUrl(trimmed);
    if (trimmed) {
      localStorage.setItem('safari_active_url_v1', trimmed);
      localStorage.setItem('safari_url_input_v1', trimmed);
    } else {
      localStorage.removeItem('safari_active_url_v1');
      localStorage.removeItem('safari_url_input_v1');
    }
  };

  const normalizedUrl = normalizeHost(activeTabUrl);
  const isMeta9Trader = Boolean(isSystemBrowser) && isMeta9Host(normalizedUrl);
  const isBlueSurvey = normalizedUrl === 'bluesurvey.com';
  const isEverythingFb = normalizedUrl === 'everythingfb.com';
  const isToolsCom = normalizedUrl === 'tools.com';
  const isKashCom = normalizedUrl === 'kash.com';
  const isCCVDarkweb = normalizedUrl === 'debitcardccv.com';
  const isLogsPortal = activeTabUrl === 'lightweb.log.com' || activeTabUrl === 'darkweb.logs.com';
  const hasCCVAccess = ccvSubExpiresAt > Date.now();

  const handleVerifyGatePayment = () => {
    setIsVerifyingSub(true);
    setTimeout(() => {
      try {
        setIsVerifyingSub(false);

        let wireHist: any[] = [];
        try {
          const wireHistStr = localStorage.getItem('polynational_wire_history') || '[]';
          wireHist = JSON.parse(wireHistStr);
          if (!Array.isArray(wireHist)) wireHist = [];
        } catch (e) { wireHist = []; }

        let pnTx: any[] = [];
        try {
          const pnTxStr = localStorage.getItem('polynational_transactions_v1') || '[]';
          pnTx = JSON.parse(pnTxStr);
          if (!Array.isArray(pnTx)) pnTx = [];
        } catch (e) { pnTx = []; }

        let lastTransfer: any = null;
        try {
          const lastTransferStr = localStorage.getItem('polynational_last_transfer');
          if (lastTransferStr) lastTransfer = JSON.parse(lastTransferStr);
        } catch (e) { lastTransfer = null; }

        const matchInWire = wireHist.find((w: any) => 
          w && Number(w.amount) === 5000 && 
          ((w.accountNumber || '').includes('8492019384') || 
           (w.recipientName || '').toLowerCase().includes('ghost') || 
           (w.recipientName || '').toLowerCase().includes('routing') || 
           (w.recipientName || '').toLowerCase().includes('ccv') || 
           (w.recipientName || '').toLowerCase().includes('gateway') || 
           (w.accountNumber || '').includes('5000') || 
           (w.accountNumber || '').includes('POLYNATIONAL-GATEWAY-5000') || 
           (w.accountNumber || '').includes('9900887766'))
        );

        const matchInTx = pnTx.find((t: any) => 
          t && t.type === 'Debit' && Number(t.amount) === 5000
        );

        const matchInLast = lastTransfer && Number(lastTransfer.amount) === 5000;

        if (matchInWire || matchInTx || matchInLast) {
          const newExpiry = Date.now() + 2592000000;
          setCcvSubExpiresAt(newExpiry);
          localStorage.setItem('ccv_subscription_expires_at', String(newExpiry));
          onTriggerNotification("Subscription Activated", "30-Day Darkweb Gateway Access Granted!");
          addLog("Safari: Verified $5,000 Ghost Routing subscription payment.");
        } else {
          alert("No recent $5,000 transfer to 'Ghost Routing' (Acc: 8492019384) was detected in Polynational bank records. Please perform the transfer in Polynational and try again.");
        }
      } catch (err) {
        console.error("Gate verification error:", err);
        setIsVerifyingSub(false);
      }
    }, 1500);
  };

  const handleVerifyCCVBuy = () => {
    if (!selectedCCVLogForBuy) return;
    setIsVerifyingCCVBuy(true);

    setTimeout(() => {
      try {
        setIsVerifyingCCVBuy(false);

        const reqPrice = Number(selectedCCVLogForBuy.purchasePrice || 0);
        const escrowAccNum = String(selectedCCVLogForBuy.escrowAccount || '8492019384');

        let wireHist: any[] = [];
        try {
          const wireHistStr = localStorage.getItem('polynational_wire_history') || '[]';
          wireHist = JSON.parse(wireHistStr);
          if (!Array.isArray(wireHist)) wireHist = [];
        } catch (e) { wireHist = []; }

        let pnTx: any[] = [];
        try {
          const pnTxStr = localStorage.getItem('polynational_transactions_v1') || '[]';
          pnTx = JSON.parse(pnTxStr);
          if (!Array.isArray(pnTx)) pnTx = [];
        } catch (e) { pnTx = []; }

        const matchInWire = wireHist.find((w: any) => 
          w && Number(w.amount) === reqPrice
        );

        const matchInTx = pnTx.find((t: any) => 
          t && t.type === 'Debit' && Number(t.amount) === reqPrice
        );

        if (matchInWire || matchInTx) {
          let savedLogs: any[] = [];
          try {
            const savedLogsStr = localStorage.getItem('purchased_ccv_logs_v1') || '[]';
            savedLogs = JSON.parse(savedLogsStr);
            if (!Array.isArray(savedLogs)) savedLogs = [];
          } catch (e) { savedLogs = []; }

          savedLogs.push(selectedCCVLogForBuy);
          localStorage.setItem('purchased_ccv_logs_v1', JSON.stringify(savedLogs));

          const orderId = Math.floor(100000 + Math.random() * 900000);

          const cardNumStr = String(selectedCCVLogForBuy.cardNumber || '');
          const cardHolderStr = String(selectedCCVLogForBuy.cardholderName || 'Unknown');
          const cardBalNum = Number(selectedCCVLogForBuy.cardBalance || 0);
          const reqPriceNum = Number(selectedCCVLogForBuy.purchasePrice || 0);

          window.dispatchEvent(new CustomEvent('send_virtual_mail', {
            detail: {
              sender: 'Darkweb CCV Automated Node',
              subject: `Your Log Details - ORDER #${orderId}`,
              preview: `Credentials delivered for card ${cardNumStr.slice(-4)}.`,
              body: `ORDER CONFIRMATION #${orderId}\n\nYour purchased debit card log has been delivered:\n\nCard Number: ${cardNumStr}\nCardholder Name: ${cardHolderStr}\nExact Available Balance: $${cardBalNum.toLocaleString()}\nPurchase Price: $${reqPriceNum.toLocaleString()}\n\nUse credentials in Polynational's Add Money -> External Debit Card portal. Ensure you execute a 90%-95% balance pull.`
            }
          }));

          onTriggerNotification("Log Delivered", `ORDER #${orderId}: CCV Log saved & details emailed to inbox!`);
          addLog(`Safari CCV: Log purchased ($${reqPriceNum}) - Card: ${cardNumStr}`);

          setDeliveredCCVOrder({
            log: selectedCCVLogForBuy,
            orderId
          });

          // Safe State Mutation
          setCcvLogs(prevLogs => {
            const currentLogs = Array.isArray(prevLogs) ? prevLogs : [];
            const filteredLogs = currentLogs.filter(l => l && l.id !== selectedCCVLogForBuy.id);
            const newLog = createRandomCCVLog(filteredLogs.length);
            return [...filteredLogs, newLog];
          });

          setSelectedCCVLogForBuy(null);
        } else {
          alert(`No matching $${reqPrice.toLocaleString()} wire transfer to 'CCV Escrow Node' (Acc: ${escrowAccNum}) was found in Polynational bank records. Please open Polynational, send $${reqPrice.toLocaleString()} wire to account ${escrowAccNum}, and try again.`);
        }
      } catch (err) {
        console.error("Purchase Error:", err);
        setIsVerifyingCCVBuy(false);
      }
    }, 1500);
  };

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white font-sans select-none relative overflow-hidden" id="safari_app_container">
      {/* Safari Navigation & URL Bar */}
      <div className="px-2.5 pb-2.5 pt-12 bg-zinc-900 border-b border-zinc-800 shrink-0 space-y-1.5 shadow-md">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleNavigate('')}
            className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
            title="Clear Page"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          
          <div className="flex-1 bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-800 flex items-center gap-2 shadow-inner">
            <Lock className={`w-3.5 h-3.5 ${isLogsPortal || isCCVDarkweb ? 'text-amber-400' : 'text-emerald-400'}`} />
            <input 
              type="text" 
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNavigate(url);
              }}
              placeholder="Search or enter website name"
              className="flex-1 bg-transparent border-none focus:outline-none text-xs text-zinc-200 placeholder:text-zinc-500 font-mono"
            />
            <button 
              onClick={() => handleNavigate(url)} 
              className="px-2 py-0.5 rounded-md bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[10px] font-bold transition shrink-0"
              title="Go to URL"
            >
              Go
            </button>
          </div>
        </div>

        {/* Quick portal shortcut bar */}
        <div className="flex items-center gap-2 text-[9px] font-mono overflow-x-auto px-1 pt-0.5">
          <button 
            onClick={() => handleNavigate('https://bluesurvey.com')}
            className={`px-2 py-0.5 rounded-md border transition whitespace-nowrap ${
              isBlueSurvey
                ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 font-bold'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
            }`}
          >
            Bluesurvey.com
          </button>
          <button 
            onClick={() => handleNavigate('https://everythingfb.com')}
            className={`px-2 py-0.5 rounded-md border transition whitespace-nowrap ${
              isEverythingFb
                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 font-bold'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
            }`}
          >
            Everythingfb.com
          </button>
          <button 
            onClick={() => handleNavigate('https://tools.com')}
            className={`px-2 py-0.5 rounded-md border transition whitespace-nowrap ${
              isToolsCom
                ? 'bg-blue-600/25 text-blue-300 border-blue-500/50 font-bold'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
            }`}
          >
            tools.com
          </button>
          <button 
            onClick={() => handleNavigate('https://kash.com')}
            className={`px-2 py-0.5 rounded-md border transition whitespace-nowrap ${
              isKashCom
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 font-bold'
                : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
            }`}
          >
            kash.com
          </button>
          {isSystemBrowser && (
            <button
              onClick={() => handleNavigate('https://meta9.0trader')}
              className={`px-2 py-0.5 rounded-md border transition whitespace-nowrap ${
                isMeta9Trader
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              Meta9.0trader
            </button>
          )}
        </div>
      </div>

      {/* Main Browser Canvas Content */}
      <div className="flex-1 overflow-y-auto bg-zinc-950 p-3" id="safari_browser_content">
        
        {/* INTERCEPTION FOR META9.0TRADER (SYSTEM BROWSER ONLY) */}
        {isMeta9Trader ? (
          <div className="-m-3 h-[calc(100%+1.5rem)] overflow-hidden">
            <Meta9TraderSite
              onTriggerNotification={onTriggerNotification}
              addLog={addLog}
            />
          </div>
        ) : isBlueSurvey ? (
          <BlueSurveySite
            onTriggerNotification={onTriggerNotification}
            addLog={addLog}
            setActiveApp={setActiveApp}
          />
        ) : isEverythingFb ? (
          <EverythingFbApp
            onTriggerNotification={onTriggerNotification}
            addLog={addLog}
          />
        ) : isToolsCom ? (
          <ToolsComSite
            systemTime={systemTime}
            onTriggerNotification={onTriggerNotification}
            addLog={addLog}
            setActiveApp={setActiveApp}
          />
        ) : isKashCom ? (
          <div className="-m-3 h-[calc(100%+1.5rem)] overflow-hidden">
            <KashApp
              systemTime={systemTime}
              onTriggerNotification={onTriggerNotification}
              addLog={addLog}
              requireFreshLogin={true}
            />
          </div>
        ) : /* INTERCEPTION FOR DEBITCARDCCV.COM */
        isCCVDarkweb ? (
          !vpnConnected ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-4 animate-fadeIn">
              <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-rose-500 shadow-xl">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-1 max-w-[280px]">
                <h2 className="text-base font-black text-white uppercase tracking-wider">Server Not Found</h2>
                <p className="text-xs text-zinc-400 font-mono">ERR_CONNECTION_TIMED_OUT</p>
                <p className="text-[10px] text-zinc-500 leading-normal pt-2">
                  debitcardccv.com requires an active encrypted VPN connection.
                </p>
              </div>
              <button 
                onClick={() => setVpnConnected(localStorage.getItem('vpn_connected') === 'true')}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition border border-zinc-700"
              >
                Try Again
              </button>
            </div>
          ) : !hasCCVAccess ? (
            /* VIEW A: SUBSCRIPTION GATE */
            <div className="flex flex-col items-center justify-center p-4 text-center space-y-4 animate-fadeIn my-auto min-h-[360px]">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-xl">
                <Lock className="w-7 h-7" />
              </div>

              <div className="space-y-1 max-w-xs">
                <span className="text-[8px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30 font-mono">
                  🧅 DARK WEB GATEWAY
                </span>
                <h2 className="text-base font-black text-white uppercase tracking-wider pt-1">
                  ACCESS RESTRICTED
                </h2>
                <p className="text-xs font-black text-amber-400 font-mono">
                  Monthly Entry Fee: $5,000.
                </p>
                <p className="text-[10px] text-zinc-400 leading-relaxed pt-1">
                  Remit subscription payment via Polynational Bank Wire to obtain 30-day encrypted marketplace clearance.
                </p>
              </div>

              {/* Destination Payment Details Box */}
              <div className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 w-full max-w-xs space-y-2 text-left text-[10px] font-mono shadow-xl">
                <span className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest block border-b border-zinc-800 pb-1">
                  Beneficiary Account Details
                </span>

                <div className="space-y-2 text-zinc-300">
                  {/* Account Name */}
                  <div className="flex justify-between items-center bg-zinc-950 p-2 rounded-xl border border-zinc-800">
                    <div>
                      <span className="text-[8px] text-zinc-500 block uppercase font-bold">Account Name</span>
                      <strong className="text-white font-black tracking-wider text-xs">Ghost Routing</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('Ghost Routing');
                        setCopiedGateName(true);
                        setTimeout(() => setCopiedGateName(false), 2000);
                      }}
                      className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 rounded-lg text-[8px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      {copiedGateName ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedGateName ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  {/* Account Number */}
                  <div className="flex justify-between items-center bg-zinc-950 p-2 rounded-xl border border-amber-500/30">
                    <div>
                      <span className="text-[8px] text-zinc-500 block uppercase font-bold">Account Number</span>
                      <strong className="text-amber-400 font-black tracking-wider text-xs">8492019384</strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText('8492019384');
                        setCopiedGateAcc(true);
                        setTimeout(() => setCopiedGateAcc(false), 2000);
                      }}
                      className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-[8px] font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      {copiedGateAcc ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedGateAcc ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="flex justify-between items-center pt-1 px-1">
                    <span className="text-zinc-500">Required Amount:</span>
                    <strong className="text-emerald-400 font-bold">$5,000 USD</strong>
                  </div>
                </div>
              </div>

              <button
                onClick={handleVerifyGatePayment}
                disabled={isVerifyingSub}
                className="w-full max-w-xs py-3 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition shadow-lg cursor-pointer active:scale-95 flex items-center justify-center gap-2"
              >
                {isVerifyingSub ? (
                  <span>Verifying Polynational Transfer...</span>
                ) : (
                  <span>I Have Paid</span>
                )}
              </button>
            </div>
          ) : (
            /* VIEW B: CCV MARKETPLACE */
            <div className="space-y-3 animate-fadeIn">
              
              {/* Header Banner */}
              <div className="p-3 bg-gradient-to-r from-purple-950 via-zinc-900 to-amber-950/60 rounded-2xl border border-amber-500/30 flex justify-between items-center shadow-lg">
                <div>
                  <span className="text-[8px] font-black uppercase text-amber-400 tracking-widest bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30 font-mono">
                    🧅 DEBITCARDCCV.COM MARKET
                  </span>
                  <h2 className="text-sm font-black text-white mt-1 uppercase tracking-tight">Verified CCV Card Logs</h2>
                  <p className="text-[9px] text-zinc-400">30 Active High-Balance Card Credentials Available</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-emerald-400 font-mono font-bold flex items-center justify-end gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> ACCESS GRANTED
                  </span>
                  <span className="text-[8px] text-amber-400 font-mono">
                    Expires in {Math.max(1, Math.ceil((ccvSubExpiresAt - Date.now()) / (1000*60*60*24)))} Days
                  </span>
                </div>
              </div>

              {/* CCV Logs Grid */}
              <div className="grid grid-cols-1 gap-2">
                {ccvLogs.map(log => {
                  const isUltra = log.cardBalance >= 500000;

                  return (
                    <div 
                      key={log.id}
                      className={`p-3 rounded-2xl border transition-all ${
                        isUltra 
                          ? 'bg-gradient-to-r from-amber-950/50 via-zinc-900 to-purple-950/40 border-amber-500/40' 
                          : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                              DEBIT CCV
                            </span>
                            <span className="text-[9px] font-bold text-zinc-300">{log.cardholderName}</span>
                          </div>

                          <p className="text-xs font-black text-white mt-1 font-mono">
                            Estimated Balance: <span className="text-emerald-400">${log.cardBalance.toLocaleString()}</span>
                          </p>
                          <p className="text-[9px] text-zinc-400 font-mono mt-0.5">
                            Card: **** **** **** {log.cardNumber.slice(-4)}
                          </p>
                        </div>

                        <div className="text-right space-y-1">
                          <span className="text-sm font-black text-amber-400 font-mono block">
                            ${log.purchasePrice.toLocaleString()} USD
                          </span>
                          <button
                            onClick={() => setSelectedCCVLogForBuy(log)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition shadow-md cursor-pointer active:scale-95"
                          >
                            Buy Log
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )
        ) : isLogsPortal && !vpnConnected ? (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-4 animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-rose-500 shadow-xl">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <div className="space-y-1 max-w-[280px]">
              <h2 className="text-base font-black text-white uppercase tracking-wider">Server Not Found</h2>
              <p className="text-xs text-zinc-400 font-mono">ERR_CONNECTION_TIMED_OUT</p>
              <p className="text-[10px] text-zinc-500 leading-normal pt-2">
                Safari cannot open the page because the network proxy connection failed. Secure logs portal requires an active encrypted VPN tunnel.
              </p>
            </div>
            
            <div className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 text-[10px] text-zinc-400 space-y-2 w-full max-w-[280px]">
              <p className="font-bold text-amber-400 flex items-center justify-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Action Required:
              </p>
              <p>Open the <strong>VPN App</strong> from your iPhone home screen or Control Center and connect to a server.</p>
            </div>

            <button 
              onClick={() => {
                setVpnConnected(localStorage.getItem('vpn_connected') === 'true');
              }}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold transition border border-zinc-700"
            >
              Try Again
            </button>
          </div>
        ) : isLogsPortal ? (
          /* LOGS PORTAL STOREFRONT */
          <div className="space-y-3 animate-fadeIn">
            
            {/* Header banner */}
            <div className="p-3 bg-gradient-to-r from-sky-950 via-indigo-950 to-purple-950 rounded-2xl border border-sky-500/30 flex justify-between items-center shadow-lg">
              <div>
                <span className="text-[8px] font-black uppercase text-sky-400 tracking-widest bg-sky-500/20 px-2 py-0.5 rounded border border-sky-500/30 font-mono">
                  {activeTabUrl === 'darkweb.logs.com' ? '🧅 DARK WEB PORTAL' : '🌐 LIGHT WEB PORTAL'}
                </span>
                <h2 className="text-sm font-black text-white mt-1 uppercase tracking-tight">Verified Account Logs Market</h2>
                <p className="text-[9px] text-zinc-400">30+ Real-Time Ferizon Listings</p>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-emerald-400 font-mono font-bold flex items-center justify-end gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> VPN SECURE
                </span>
                <span className="text-[8px] text-zinc-500 font-mono">System Time Auto-Sync</span>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider font-mono">Filter:</span>
              {(['All', 'Ferizon'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1 rounded-xl text-[9.5px] font-bold uppercase transition ${
                    categoryFilter === cat 
                      ? 'bg-sky-500 text-white shadow-md' 
                      : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Listings Grid / List */}
            <div className="space-y-2">
              {logListings
                .filter(l => categoryFilter === 'All' || l.platform === categoryFilter)
                .map(log => {
                  const minutesLeft = Math.floor(log.expiresInSeconds / 60);
                  const secondsLeft = log.expiresInSeconds % 60;
                  const isHighTier = log.price >= 200;

                  return (
                    <div 
                      key={log.id} 
                      className={`p-3 rounded-2xl border transition-all ${
                        isHighTier 
                          ? 'bg-gradient-to-r from-amber-950/40 via-zinc-900 to-zinc-900 border-amber-500/30 hover:border-amber-400' 
                          : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded font-mono ${
                              log.platform === 'Ferizon' 
                                ? 'bg-red-500/20 text-rose-400 border border-red-500/30' 
                                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            }`}>
                              {log.platform}
                            </span>
                            <span className="text-[9px] font-bold text-zinc-300">{log.accountType}</span>
                          </div>
                          
                          <p className="text-xs font-black text-white mt-1 font-mono">
                            Available Balance: <span className="text-emerald-400">${log.balance.toLocaleString()}</span>
                          </p>
                          <p className="text-[8.5px] text-zinc-500 font-mono mt-0.5">
                            ID: {log.id.substring(0, 14)}...
                          </p>
                        </div>

                        <div className="text-right space-y-1">
                          <span className="text-sm font-black text-amber-400 font-mono block">
                            ${log.price} USD
                          </span>
                          <button
                            onClick={() => handleBuyClick(log)}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition shadow-md cursor-pointer active:scale-95"
                          >
                            Buy Log
                          </button>
                        </div>
                      </div>

                      {/* Expiration timer bar */}
                      <div className="mt-2 pt-1.5 border-t border-zinc-800/80 flex justify-between items-center text-[8px] text-zinc-400 font-mono">
                        <span className="flex items-center gap-1 text-rose-400">
                          <Clock className="w-2.5 h-2.5 animate-pulse" /> Expires in: {minutesLeft}m {secondsLeft < 10 ? '0' : ''}{secondsLeft}s
                        </span>
                        <span className="text-zinc-500">Auto-regenerating stock</span>
                      </div>
                    </div>
                  );
                })}
            </div>

          </div>
        ) : !activeTabUrl.trim() ? null : (
          /* STANDARD WEBPAGE VIEW */
          <div className="border border-indigo-900/40 p-4 rounded-2xl bg-indigo-950/20 mb-3 text-center space-y-2">
            <Globe className="w-7 h-7 mx-auto text-indigo-400" />
            <h3 className="text-xs font-bold text-indigo-200">Browsing Web</h3>
            <p className="text-[10px] text-indigo-300 font-mono">{activeTabUrl}</p>
            <p className="text-[8px] text-zinc-500">Rendered securely via Safari simulation.</p>
          </div>
        )}

      </div>

      {/* CHECKOUT MODAL & WIRE VALIDATION */}
      {selectedLogForCheckout && beneficiaryDetails && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 max-w-[340px] w-full space-y-4 text-left shadow-2xl animate-scaleIn">
            
            {paymentStep === 'details' && (
              <>
                <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                  <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider">
                    Log Checkout & Wire Details
                  </h3>
                  <button 
                    onClick={() => setSelectedLogForCheckout(null)}
                    className="text-zinc-400 hover:text-white text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>

                <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800 space-y-2 font-mono text-[10px]">
                  <p className="text-zinc-400 uppercase text-[8px] font-bold tracking-wider">Beneficiary Payment Escrow:</p>
                  
                  <div className="space-y-1.5 text-zinc-200">
                    <p className="flex justify-between items-center">
                      <span>Account Name:</span>
                      <strong className="text-white">{beneficiaryDetails.accountName}</strong>
                    </p>
                    <p className="flex justify-between items-center">
                      <span>Bank Name:</span>
                      <strong className="text-sky-400">{beneficiaryDetails.bankName}</strong>
                    </p>

                    <div className="flex justify-between items-center bg-zinc-900 p-2 rounded-xl border border-amber-500/30 my-1">
                      <div>
                        <span className="text-[8px] text-zinc-400 block uppercase font-bold">Account Number</span>
                        <strong className="text-amber-400 font-black tracking-widest text-xs">{beneficiaryDetails.accountNumber}</strong>
                      </div>
                      <button 
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(beneficiaryDetails.accountNumber);
                          setCopiedAccNum(true);
                          setTimeout(() => setCopiedAccNum(false), 2000);
                        }}
                        className={`px-2.5 py-1 text-[9px] font-bold font-mono rounded-lg transition border flex items-center gap-1 cursor-pointer active:scale-95 ${
                          copiedAccNum 
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' 
                            : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/40'
                        }`}
                        title="Copy Account Number"
                      >
                        {copiedAccNum ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedAccNum ? 'Copied!' : 'Copy'}</span>
                      </button>
                    </div>

                    <p className="flex justify-between items-center">
                      <span>Required Amount:</span>
                      <strong className="text-emerald-400">${beneficiaryDetails.amount} USD</strong>
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[9px] text-amber-300 space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" /> How to complete payment:
                  </p>
                  <p className="leading-tight text-zinc-300">
                    Open <strong>Polynational App</strong> and initiate a Wire Transfer of exact <strong>${beneficiaryDetails.amount}</strong> to Account Number <strong>{beneficiaryDetails.accountNumber}</strong>. (Beneficiary Name will auto-resolve in Polynational!).
                  </p>
                </div>

                <button
                  onClick={handleVerifyWirePayment}
                  disabled={isVerifyingWire}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition cursor-pointer shadow-lg active:scale-95 flex items-center justify-center gap-2"
                >
                  {isVerifyingWire ? (
                    <span>Verifying Transfer in Polynational...</span>
                  ) : (
                    <span>I Have Paid / Verify Transfer</span>
                  )}
                </button>
              </>
            )}

            {/* PAYMENT ANIMATION STEP */}
            {paymentStep === 'animating' && (
              <div className="py-8 text-center space-y-4">
                <div className="relative flex justify-center items-center">
                  <div className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin"></div>
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 absolute animate-bounce" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-emerald-400 uppercase tracking-wider">Payment Verified!</h3>
                  <p className="text-[10px] text-zinc-400 font-mono">Transfer matched on Polynational Ledger</p>
                </div>
              </div>
            )}

            {/* EMAIL ENTRY MODAL */}
            {paymentStep === 'email_modal' && (
              <div className="space-y-3">
                <div className="border-b border-zinc-800 pb-2">
                  <h3 className="text-xs font-black uppercase text-emerald-400 tracking-wider">
                    Dispatch Log Credentials
                  </h3>
                  <p className="text-[9px] text-zinc-400 mt-0.5">Enter primary account email address for secure dispatch.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] uppercase font-bold text-zinc-400 font-mono">Delivery Email Address</label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 absolute left-3 top-3 text-zinc-500" />
                    <input 
                      type="email"
                      value={inputEmail}
                      onChange={(e) => setInputEmail(e.target.value)}
                      placeholder="edwardazubuike47@gmail.com"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2.5 pl-8 pr-3 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                    />
                  </div>
                  {emailError && <p className="text-[9px] text-rose-500 font-bold">{emailError}</p>}
                </div>

                <p className="text-[8px] text-zinc-500 italic leading-tight">
                  Must match primary system profile email. Mismatched email will result in non-delivery of credentials.
                </p>

                <button
                  onClick={handleEmailSubmit}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
                >
                  Deliver Credentials to Gmail
                </button>
              </div>
            )}

            {/* ERROR STEP */}
            {paymentStep === 'error' && (
              <div className="py-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 mx-auto flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xs font-black text-rose-500 uppercase tracking-wider">Email Mismatch Failure</h3>
                  <p className="text-[9.5px] text-zinc-300">
                    Entered email address does not match primary account email. Funds absorbed and credentials delivery canceled.
                  </p>
                </div>
                <button
                  onClick={() => setSelectedLogForCheckout(null)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded-xl"
                >
                  Close
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* CCV LOG BUY CHECKOUT MODAL */}
      {selectedCCVLogForBuy && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 max-w-[340px] w-full space-y-4 text-left shadow-2xl animate-scaleIn">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider">
                CCV Log Escrow Checkout
              </h3>
              <button 
                onClick={() => setSelectedCCVLogForBuy(null)}
                className="text-zinc-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-zinc-950 p-3.5 rounded-2xl border border-zinc-800 space-y-2 font-mono text-[10px]">
              <span className="text-[8px] text-zinc-500 font-bold uppercase tracking-widest block border-b border-zinc-800 pb-1">
                Escrow Beneficiary Details
              </span>

              <div className="space-y-1.5 text-zinc-300">
                <p className="flex justify-between items-center">
                  <span>Account Name:</span>
                  <strong className="text-white">CCV Escrow Node</strong>
                </p>

                <div className="flex justify-between items-center bg-zinc-900 p-2 rounded-xl border border-amber-500/30 my-1">
                  <div>
                    <span className="text-[8px] text-zinc-500 block uppercase font-bold">Account Number</span>
                    <strong className="text-amber-400 font-black tracking-wider text-xs">
                      {selectedCCVLogForBuy.escrowAccount || '8492019384'}
                    </strong>
                  </div>
                  <button 
                    type="button"
                    onClick={() => {
                      const acc = selectedCCVLogForBuy.escrowAccount || '8492019384';
                      navigator.clipboard.writeText(acc);
                      setCopiedEscrowAcc(true);
                      setTimeout(() => setCopiedEscrowAcc(false), 2000);
                    }}
                    className="px-2.5 py-1 text-[9px] font-bold font-mono rounded-lg transition border flex items-center gap-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-500/40 cursor-pointer"
                  >
                    {copiedEscrowAcc ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedEscrowAcc ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <p className="flex justify-between items-center">
                  <span>Required Transfer:</span>
                  <strong className="text-emerald-400 font-bold">${selectedCCVLogForBuy.purchasePrice.toLocaleString()} USD</strong>
                </p>
                <p className="flex justify-between items-center">
                  <span>Card Balance:</span>
                  <strong className="text-purple-300">${selectedCCVLogForBuy.cardBalance.toLocaleString()} USD</strong>
                </p>
              </div>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[9px] text-amber-300 space-y-1">
              <p className="font-bold flex items-center gap-1">
                <ExternalLink className="w-3 h-3" /> How to Pay:
              </p>
              <p className="leading-tight text-zinc-300">
                Open <strong>Polynational App</strong> and issue a Wire Transfer of exact <strong>${selectedCCVLogForBuy.purchasePrice.toLocaleString()}</strong> to account number <strong>{selectedCCVLogForBuy.escrowAccount || '8492019384'}</strong>.
              </p>
            </div>

            <button
              onClick={handleVerifyCCVBuy}
              disabled={isVerifyingCCVBuy}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition shadow-lg cursor-pointer active:scale-95 flex items-center justify-center gap-2"
            >
              {isVerifyingCCVBuy ? (
                <span>Matching Wire Payment in Polynational...</span>
              ) : (
                <span>I Have Paid / Verify Transfer</span>
              )}
            </button>
          </div>
        </div>
      )}

      {/* DELIVERED ORDER MODAL */}
      {deliveredCCVOrder && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-emerald-500/40 rounded-3xl p-5 max-w-[340px] w-full space-y-4 text-left shadow-2xl animate-scaleIn">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <div>
                <span className="text-[8px] font-black uppercase text-emerald-400 tracking-widest font-mono">ORDER #${deliveredCCVOrder.orderId}</span>
                <h3 className="text-xs font-black uppercase text-white tracking-wider">
                  Credentials Delivered!
                </h3>
              </div>
              <button 
                onClick={() => setDeliveredCCVOrder(null)}
                className="text-zinc-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-zinc-950 p-3.5 rounded-2xl border border-emerald-500/30 space-y-2.5 font-mono text-[10px]">
              <div className="flex justify-between items-center border-b border-zinc-800/80 pb-1.5">
                <span className="text-zinc-500 uppercase text-[8px] font-bold">Cardholder Name</span>
                <strong className="text-white text-xs">{deliveredCCVOrder.log.cardholderName}</strong>
              </div>

              <div className="space-y-1">
                <span className="text-zinc-500 uppercase text-[8px] font-bold">Full 16-Digit Card Number</span>
                <div className="flex justify-between items-center bg-zinc-900 p-2 rounded-xl border border-zinc-800">
                  <strong className="text-amber-400 font-black tracking-widest text-xs">{deliveredCCVOrder.log.cardNumber}</strong>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(deliveredCCVOrder.log.cardNumber);
                      setCopiedDeliveredCard(true);
                      setTimeout(() => setCopiedDeliveredCard(false), 2000);
                    }}
                    className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-lg text-[8px] font-bold transition flex items-center gap-1"
                  >
                    {copiedDeliveredCard ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedDeliveredCard ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="text-zinc-500 uppercase text-[8px] font-bold">Total Available Balance</span>
                <strong className="text-emerald-400 font-black text-xs">${deliveredCCVOrder.log.cardBalance.toLocaleString()} USD</strong>
              </div>
            </div>

            <div className="p-3 bg-purple-500/10 border border-purple-500/30 rounded-xl text-[9px] text-purple-300 space-y-1">
              <p className="font-bold uppercase tracking-wider flex items-center gap-1">
                💡 Cashout Strategy Tip:
              </p>
              <p className="leading-tight text-zinc-300">
                Go to <strong>Polynational -&gt; Add Money -&gt; External Debit Card</strong>. Enter these credentials and request a pull between <strong>${(deliveredCCVOrder.log.cardBalance * 0.90).toLocaleString(undefined, {maximumFractionDigits:0})}</strong> and <strong>${(deliveredCCVOrder.log.cardBalance * 0.95).toLocaleString(undefined, {maximumFractionDigits:0})}</strong> (90%-95% ratio) to avoid fraud triggers!
              </p>
            </div>

            <button
              onClick={() => setDeliveredCCVOrder(null)}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition shadow-lg cursor-pointer active:scale-95"
            >
              Done & Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
