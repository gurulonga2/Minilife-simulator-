import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Globe,
  Inbox,
  Key,
  Layers,
  Loader2,
  Mail,
  Palette,
  Phone,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import {
  EVERYTHING_FB_COUNTRIES,
  EverythingFbCountry,
  getCountryNumberPriceNGN,
} from '../lib/everythingFbCountries';
import {
  checkAndCompletePendingEverythingFbPayment,
  clearPendingEverythingFbPayment,
  closeActiveEverythingFbOtpModal,
  completePendingEverythingFbPayment,
  createAddBalancePaymentSession,
  createFbLogPaymentSession,
  EFB_STATE_EVENT,
  EVERYTHING_FB_EMAIL_TIERS,
  EVERYTHING_FB_PAGE_TIERS,
  EVERYTHING_FB_THEMES,
  EverythingFbInboxOrder,
  EverythingFbOtpItem,
  EverythingFbPageTierId,
  EverythingFbPendingPayment,
  EverythingFbProfileListing,
  EverythingFbThemeSpec,
  findMatchingEverythingFbMoniPayTransfer,
  formatCooldownTimer,
  fulfillFbLogPurchase,
  generateNormalFbLogListings,
  generatePageFbLogListings,
  getResendCooldownRemainingMs,
  MAX_DAILY_EMAILS,
  MAX_DAILY_NUMBERS,
  PAGE_CATEGORY_SUGGESTIONS,
  purchaseEverythingFbEmail,
  purchaseEverythingFbNumber,
  readActiveEverythingFbOtpModal,
  readEverythingFbBalance,
  readEverythingFbDailyQuota,
  readEverythingFbInbox,
  readEverythingFbOtpRecords,
  readEverythingFbTheme,
  readPendingEverythingFbPayment,
  reopenEverythingFbOtpModal,
  triggerEverythingFbResendOtp,
  writeEverythingFbBalance,
  writeEverythingFbTheme,
} from '../lib/everythingFb';
import { getSimulatedTime } from '../lib/time';

interface EverythingFbAppProps {
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

type MainView =
  | 'home'
  | 'settings'
  | 'numbers'
  | 'gmail'
  | 'fb_logs_country'
  | 'fb_logs_type'
  | 'fb_logs_tier'
  | 'fb_logs_listings'
  | 'fb_logs_detail';

type SettingsTab = 'theme' | 'balance' | 'inbox';

const QUICK_POPULAR_COUNTRIES = [
  'United States',
  'United Kingdom',
  'Nigeria',
  'Canada',
  'Germany',
  'France',
  'Australia',
  'South Africa',
];

const BALANCE_PRESETS = [5000, 15000, 50000, 100000, 250000];

const SUGGESTED_PAGE_NAMES = [
  'Daily Pulse Hub',
  'Urban Lifestyle Journal',
  'Vibe Central Media',
  'Prime Creator Studio',
  'Global Trend Watch',
  'Everyday Moments Blog',
];

export const EverythingFbApp: React.FC<EverythingFbAppProps> = ({
  onTriggerNotification,
  addLog,
}) => {
  const [theme, setTheme] = useState<EverythingFbThemeSpec>(() => readEverythingFbTheme());
  const [balance, setBalance] = useState<number>(() => readEverythingFbBalance());
  const [quota, setQuota] = useState(() => readEverythingFbDailyQuota());
  const [inbox, setInbox] = useState<EverythingFbInboxOrder[]>(() => readEverythingFbInbox());
  const [otpRecords, setOtpRecords] = useState<EverythingFbOtpItem[]>(() =>
    readEverythingFbOtpRecords()
  );
  const [activeOtpModal, setActiveOtpModal] = useState<EverythingFbOtpItem | null>(() =>
    readActiveEverythingFbOtpModal()
  );
  const [pendingPayment, setPendingPayment] = useState<EverythingFbPendingPayment | null>(() =>
    readPendingEverythingFbPayment()
  );

  // Navigation state
  const [view, setView] = useState<MainView>('home');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('theme');
  const [inboxSubTab, setInboxSubTab] = useState<'logs' | 'contacts'>('logs');

  // Toast & clipboard feedback
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Add Balance form
  const [depositAmountInput, setDepositAmountInput] = useState<string>('25000');

  // Numbers flow
  const [numberSearch, setNumberSearch] = useState('');
  const [selectedNumberCountry, setSelectedNumberCountry] = useState<EverythingFbCountry | null>(
    null
  );
  const [numberQuality, setNumberQuality] = useState<'standard' | 'premium' | 'vip'>('standard');

  // Gmail flow
  const [selectedEmailTier, setSelectedEmailTier] = useState<'starter' | 'aged' | 'trusted'>(
    'aged'
  );

  // FB Logs flow
  const [fbCountrySearch, setFbCountrySearch] = useState('');
  const [fbSelectedCountry, setFbSelectedCountry] = useState<EverythingFbCountry | null>(null);
  const [fbLogKind, setFbLogKind] = useState<'normal' | 'with_page'>('normal');
  const [fbSelectedTier, setFbSelectedTier] = useState<EverythingFbPageTierId>('standard');
  const [customMinAge, setCustomMinAge] = useState<number>(4);
  const [customFollowers, setCustomFollowers] = useState<number>(18000);
  const [isLoadingListings, setIsLoadingListings] = useState(false);
  const [fbListings, setFbListings] = useState<EverythingFbProfileListing[]>([]);
  const [selectedListing, setSelectedListing] = useState<EverythingFbProfileListing | null>(null);
  const [pageNameInput, setPageNameInput] = useState('');
  const [pageCategoryInput, setPageCategoryInput] = useState('Personal blog');

  // Payment modal status & delivered order modal
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [paymentStatusMsg, setPaymentStatusMsg] = useState<string | null>(null);
  const [deliveredOrder, setDeliveredOrder] = useState<EverythingFbInboxOrder | null>(null);

  // 1-second ticker for live OTP resend cooldown countdowns
  const [simNow, setSimNow] = useState<number>(() => getSimulatedTime());

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const copyText = (value: string, key: string, label?: string) => {
    try {
      navigator.clipboard?.writeText(value);
    } catch {
      // fallback silently
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((cur) => (cur === key ? null : cur));
    }, 1600);
    if (label) showToast(`${label} copied`);
  };

  const syncAllState = () => {
    setTheme(readEverythingFbTheme());
    setBalance(readEverythingFbBalance());
    setQuota(readEverythingFbDailyQuota());
    setInbox(readEverythingFbInbox());
    setOtpRecords(readEverythingFbOtpRecords());
    setActiveOtpModal(readActiveEverythingFbOtpModal());
    setPendingPayment(readPendingEverythingFbPayment());
  };

  useEffect(() => {
    syncAllState();
    const onState = () => syncAllState();
    window.addEventListener(EFB_STATE_EVENT, onState);
    window.addEventListener('storage', onState);
    return () => {
      window.removeEventListener(EFB_STATE_EVENT, onState);
      window.removeEventListener('storage', onState);
    };
  }, []);

  // Tick simulated clock every second for live resend cooldown countdowns
  useEffect(() => {
    const id = window.setInterval(() => {
      setSimNow(getSimulatedTime());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-verify pending MoniPay transfer when returning from MoniPay or while modal is open
  useEffect(() => {
    if (!pendingPayment) return;

    const verifyNow = () => {
      const result = checkAndCompletePendingEverythingFbPayment();
      if (!result) return;
      syncAllState();
      setPaymentStatusMsg(null);
      if (result.kind === 'add_balance') {
        onTriggerNotification(
          'Everythingfb.com · Balance Added',
          `₦${result.creditedNGN.toLocaleString()} credited to your Total Balance.`
        );
        addLog(`Everythingfb.com: Verified MoniPay deposit of ₦${result.creditedNGN.toLocaleString()}.`);
        showToast(`₦${result.creditedNGN.toLocaleString()} added to your balance!`);
      } else {
        setDeliveredOrder(result.order);
        onTriggerNotification(
          'Everythingfb.com · Order Ready',
          `Order ${result.order.orderId} confirmed! Credentials saved to Inbox & sent to Gmail.`
        );
        addLog(`Everythingfb.com: Order ${result.order.orderId} delivered (${result.order.accountTypeLabel}).`);
      }
    };

    verifyNow();
    const onMoniPay = () => verifyNow();
    window.addEventListener('monipay_external_update', onMoniPay);
    const poll = window.setInterval(verifyNow, 1200);
    return () => {
      window.removeEventListener('monipay_external_update', onMoniPay);
      window.clearInterval(poll);
    };
  }, [pendingPayment?.sessionId]);

  const filteredNumberCountries = useMemo(() => {
    const q = numberSearch.trim().toLowerCase();
    if (!q) return EVERYTHING_FB_COUNTRIES;
    return EVERYTHING_FB_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        String(c.index) === q
    );
  }, [numberSearch]);

  const filteredFbCountries = useMemo(() => {
    const q = fbCountrySearch.trim().toLowerCase();
    if (!q) return EVERYTHING_FB_COUNTRIES;
    return EVERYTHING_FB_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        String(c.index) === q
    );
  }, [fbCountrySearch]);

  const handleStartAddBalance = () => {
    const numeric = parseFloat(depositAmountInput.replace(/[^\d.]/g, ''));
    if (!Number.isFinite(numeric) || numeric < 1000) {
      showToast('Minimum deposit is ₦1,000.');
      return;
    }
    const session = createAddBalancePaymentSession(numeric);
    setPendingPayment(session);
    setPaymentStatusMsg(null);
    addLog(`Everythingfb.com: Created ₦${session.amountNGN.toLocaleString()} MoniPay deposit invoice.`);
  };

  const handleManualVerifyPayment = () => {
    if (!pendingPayment) return;
    setIsCheckingPayment(true);
    setPaymentStatusMsg(null);
    window.setTimeout(() => {
      setIsCheckingPayment(false);
      const matchedTxId = findMatchingEverythingFbMoniPayTransfer(pendingPayment);
      if (matchedTxId) {
        const result = completePendingEverythingFbPayment(pendingPayment, matchedTxId);
        syncAllState();
        if (result.kind === 'add_balance') {
          onTriggerNotification(
            'Everythingfb.com · Balance Added',
            `₦${result.creditedNGN.toLocaleString()} credited to your Total Balance.`
          );
          addLog(`Everythingfb.com: Deposit ₦${result.creditedNGN.toLocaleString()} verified.`);
          showToast(`₦${result.creditedNGN.toLocaleString()} added to balance!`);
        } else {
          setDeliveredOrder(result.order);
          onTriggerNotification(
            'Everythingfb.com · Order Ready',
            `Order ${result.order.orderId} confirmed! Login details saved to Inbox & Gmail.`
          );
          addLog(`Everythingfb.com: Order ${result.order.orderId} delivered.`);
        }
      } else {
        setPaymentStatusMsg(
          `No completed MoniPay transfer of ₦${pendingPayment.amountNGN.toLocaleString()} to account ${pendingPayment.accountNumber} found yet. Open MoniPay, send the exact amount, and tap verify again.`
        );
      }
    }, 900);
  };

  const handlePayPendingOrderWithBalance = () => {
    if (!pendingPayment || pendingPayment.kind !== 'fb_log_order' || !pendingPayment.listing) {
      return;
    }
    const currentBal = readEverythingFbBalance();
    if (currentBal < pendingPayment.amountNGN) {
      showToast('Insufficient balance. Send via MoniPay or add balance in Settings.');
      return;
    }
    writeEverythingFbBalance(currentBal - pendingPayment.amountNGN);
    clearPendingEverythingFbPayment();
    const order = fulfillFbLogPurchase({
      listing: pendingPayment.listing,
      pageName: pendingPayment.pageName,
      pageCategory: pendingPayment.pageCategory,
    });
    syncAllState();
    setDeliveredOrder(order);
    onTriggerNotification(
      'Everythingfb.com · Order Ready',
      `Order ${order.orderId} paid with balance! Login details saved to Inbox & Gmail.`
    );
    addLog(`Everythingfb.com: Paid Order ${order.orderId} using Everythingfb balance.`);
  };

  const handleBuyNumber = () => {
    if (!selectedNumberCountry) return;
    const res = purchaseEverythingFbNumber({
      country: selectedNumberCountry,
      qualityTier: numberQuality,
    });
    if (!res.ok) {
      const errMsg = 'error' in res ? res.error : 'Unable to generate number.';
      showToast(errMsg);
      return;
    }
    syncAllState();
    setSelectedNumberCountry(null);
    addLog(
      `Everythingfb.com: Purchased ${res.item.country} registration number (${res.item.value}) for ₦${res.item.priceNGN.toLocaleString()}.`
    );
    showToast(`${res.item.country} number generated! Copy & use on Facebook.`);
  };

  const handleBuyGmail = () => {
    const res = purchaseEverythingFbEmail(selectedEmailTier);
    if (!res.ok) {
      const errMsg = 'error' in res ? res.error : 'Unable to generate email.';
      showToast(errMsg);
      return;
    }
    syncAllState();
    addLog(
      `Everythingfb.com: Purchased Gmail (${res.item.value}) for ₦${res.item.priceNGN.toLocaleString()}.`
    );
    showToast('Registration Gmail ready! Copy & use on Facebook.');
  };

  const handleResendActiveOtp = () => {
    if (!activeOtpModal) return;
    const res = triggerEverythingFbResendOtp(activeOtpModal.id);
    if (!res.ok) {
      const errMsg = 'error' in res ? res.error : 'Cooldown active.';
      showToast(errMsg);
      return;
    }
    syncAllState();
    showToast(`New 5-digit OTP (${res.code}) delivered!`);
  };

  const openNormalProfileListings = (country: EverythingFbCountry) => {
    setFbLogKind('normal');
    setIsLoadingListings(true);
    setView('fb_logs_listings');
    window.setTimeout(() => {
      setFbListings(generateNormalFbLogListings(country.name, 20));
      setIsLoadingListings(false);
    }, 650);
  };

  const openPageTierListings = (tierId: EverythingFbPageTierId) => {
    if (!fbSelectedCountry) return;
    setFbSelectedTier(tierId);
    setFbLogKind('with_page');
    setIsLoadingListings(true);
    setView('fb_logs_listings');
    window.setTimeout(() => {
      setFbListings(
        generatePageFbLogListings({
          countryName: fbSelectedCountry.name,
          tierId,
          customMinAge,
          customFollowers,
          count: 30,
        })
      );
      setIsLoadingListings(false);
    }, 850);
  };

  const handleSelectListingForCheckout = (listing: EverythingFbProfileListing) => {
    setSelectedListing(listing);
    setPageNameInput(
      listing.kind === 'with_page' ? `${listing.firstName} ${listing.lastName} Official` : ''
    );
    setPageCategoryInput('Personal blog');
    setView('fb_logs_detail');
  };

  const handleProceedToLogPayment = () => {
    if (!selectedListing) return;
    if (selectedListing.kind === 'with_page' && !pageNameInput.trim()) {
      showToast('Please enter a Page Name before continuing.');
      return;
    }
    const session = createFbLogPaymentSession({
      listing: selectedListing,
      pageName: selectedListing.kind === 'with_page' ? pageNameInput.trim() : undefined,
      pageCategory: selectedListing.kind === 'with_page' ? pageCategoryInput.trim() : undefined,
    });
    setPendingPayment(session);
    setPaymentStatusMsg(null);
    addLog(
      `Everythingfb.com: Started checkout for ${selectedListing.fullName} (${selectedListing.country}) — ₦${selectedListing.priceNGN.toLocaleString()}.`
    );
  };

  const activeCooldown = activeOtpModal
    ? getResendCooldownRemainingMs(activeOtpModal, simNow)
    : null;

  return (
    <div
      className="min-h-full -m-3 flex flex-col font-sans select-none relative transition-colors duration-200"
      style={{ backgroundColor: theme.pageBg, color: theme.textPrimary }}
      id="everythingfb_site_root"
    >
      {/* Top Site Header */}
      <header
        className="sticky top-0 z-20 px-3.5 py-3 flex items-center justify-between gap-2 border-b backdrop-blur-md"
        style={{
          backgroundColor: theme.cardBg,
          borderColor: theme.border,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {view !== 'home' && (
            <button
              type="button"
              onClick={() => {
                if (view === 'fb_logs_detail') setView('fb_logs_listings');
                else if (view === 'fb_logs_listings')
                  setView(fbLogKind === 'with_page' ? 'fb_logs_tier' : 'fb_logs_type');
                else if (view === 'fb_logs_tier') setView('fb_logs_type');
                else if (view === 'fb_logs_type') setView('fb_logs_country');
                else setView('home');
              }}
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition active:scale-95"
              style={{ backgroundColor: theme.subCardBg, color: theme.textPrimary }}
              aria-label="Go back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setView('home')}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-[15px] shrink-0 shadow-sm"
              style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
            >
              f
            </div>
            <div className="min-w-0">
              <p className="text-[14px] font-black tracking-tight leading-none truncate">
                Everythingfb<span style={{ color: theme.accentBg }}>.com</span>
              </p>
              <p className="text-[10px] leading-tight mt-0.5 truncate" style={{ color: theme.textMuted }}>
                Logs · Numbers · Gmail
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSettingsTab('balance');
              setView('settings');
            }}
            className="px-2.5 h-9 rounded-xl flex items-center gap-1.5 text-[12px] font-extrabold tabular-nums cursor-pointer transition active:scale-95 border"
            style={{
              backgroundColor: theme.subCardBg,
              borderColor: theme.border,
              color: theme.textPrimary,
            }}
            title="Total Balance — Tap to Add Balance"
          >
            <Wallet className="w-3.5 h-3.5" style={{ color: theme.accentBg }} />
            <span>₦{balance.toLocaleString()}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSettingsTab('theme');
              setView('settings');
            }}
            className="w-9 h-9 rounded-xl flex items-center justify-center relative cursor-pointer transition active:scale-95 border"
            style={{
              backgroundColor: view === 'settings' ? theme.accentBg : theme.subCardBg,
              borderColor: theme.border,
              color: view === 'settings' ? theme.accentText : theme.textPrimary,
            }}
            aria-label="Everythingfb Settings"
          >
            <Settings className="w-4 h-4" />
            {inbox.length > 0 && view !== 'settings' && (
              <span
                className="w-2 h-2 rounded-full absolute top-1.5 right-1.5"
                style={{ backgroundColor: theme.accentBg }}
              />
            )}
          </button>
        </div>
      </header>

      {/* Inline Toast */}
      {toast && (
        <div
          className="mx-3.5 mt-2.5 px-3 py-2 rounded-xl text-[12px] font-semibold flex items-center justify-between gap-2 border shadow-sm"
          style={{
            backgroundColor: theme.cardBg,
            borderColor: theme.accentBg,
            color: theme.textPrimary,
          }}
        >
          <span className="leading-snug">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 p-3.5 space-y-3.5 pb-10">
        {/* ================= HOME DASHBOARD ================= */}
        {view === 'home' && (
          <>
            {/* Balance Hero Card */}
            <section
              className="rounded-2xl p-4 border space-y-3"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                    Total Balance
                  </p>
                  <p className="text-[28px] font-black tracking-tight tabular-nums leading-tight mt-0.5">
                    ₦{balance.toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab('balance');
                    setView('settings');
                  }}
                  className="px-3.5 min-h-[40px] rounded-xl text-[12.5px] font-bold cursor-pointer transition active:scale-95 shrink-0"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  + Add Balance
                </button>
              </div>

              <div
                className="pt-2.5 border-t flex items-center justify-between text-[11.5px]"
                style={{ borderColor: theme.border, color: theme.textMuted }}
              >
                <span className="tabular-nums">
                  Today: {quota.numbersGenerated}/{MAX_DAILY_NUMBERS} Numbers · {quota.emailsGenerated}/{MAX_DAILY_EMAILS} Gmail
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsTab('inbox');
                    setView('settings');
                  }}
                  className="font-bold flex items-center gap-1 cursor-pointer"
                  style={{ color: theme.accentBg }}
                >
                  <Inbox className="w-3.5 h-3.5" />
                  <span>Inbox ({inbox.length})</span>
                </button>
              </div>
            </section>

            {/* Primary 3 Services */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider px-0.5" style={{ color: theme.textMuted }}>
                Marketplace Services
              </p>

              {/* 1. Facebook Logs */}
              <button
                type="button"
                onClick={() => {
                  setFbCountrySearch('');
                  setView('fb_logs_country');
                }}
                className="w-full rounded-2xl p-3.5 border text-left flex items-center gap-3.5 cursor-pointer transition active:scale-[0.99]"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: theme.accentSoft, color: theme.accentBg }}
                >
                  <UserCheck className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-extrabold leading-tight">Facebook Logs</h2>
                    <span className="text-[11px] font-bold tabular-nums" style={{ color: theme.accentBg }}>
                      From ₦3,000
                    </span>
                  </div>
                  <p className="text-[12px] mt-1 leading-snug" style={{ color: theme.textMuted }}>
                    Aged normal profiles &amp; Creator Page logs (Standard, Overboard, Sonic, Elite, Custom) across 180 countries.
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-60" />
              </button>

              {/* 2. Numbers */}
              <button
                type="button"
                onClick={() => {
                  setNumberSearch('');
                  setSelectedNumberCountry(null);
                  setView('numbers');
                }}
                className="w-full rounded-2xl p-3.5 border text-left flex items-center gap-3.5 cursor-pointer transition active:scale-[0.99]"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: theme.accentSoft, color: theme.accentBg }}
                >
                  <Phone className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-extrabold leading-tight">Numbers</h2>
                    <span className="text-[11px] font-bold tabular-nums" style={{ color: theme.accentBg }}>
                      ₦4,000 – ₦10k+
                    </span>
                  </div>
                  <p className="text-[12px] mt-1 leading-snug" style={{ color: theme.textMuted }}>
                    180 country calling codes for Facebook registration with live 5-digit OTP receiver. ({quota.numbersGenerated}/{MAX_DAILY_NUMBERS} today)
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-60" />
              </button>

              {/* 3. Gmail */}
              <button
                type="button"
                onClick={() => setView('gmail')}
                className="w-full rounded-2xl p-3.5 border text-left flex items-center gap-3.5 cursor-pointer transition active:scale-[0.99]"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: theme.accentSoft, color: theme.accentBg }}
                >
                  <Mail className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[15px] font-extrabold leading-tight">Gmail</h2>
                    <span className="text-[11px] font-bold tabular-nums" style={{ color: theme.accentBg }}>
                      ₦1,000 – ₦5,000
                    </span>
                  </div>
                  <p className="text-[12px] mt-1 leading-snug" style={{ color: theme.textMuted }}>
                    Instant random Gmail addresses for Facebook sign-up with live OTP delivery. ({quota.emailsGenerated}/{MAX_DAILY_EMAILS} today)
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 opacity-60" />
              </button>
            </div>

            {/* Quick Settings Strip */}
            <section
              className="rounded-2xl p-3 border grid grid-cols-3 gap-2"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('theme');
                  setView('settings');
                }}
                className="min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer transition active:scale-95"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <Palette className="w-4 h-4" style={{ color: theme.accentBg }} />
                <span>12 Themes</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('balance');
                  setView('settings');
                }}
                className="min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer transition active:scale-95"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <CreditCard className="w-4 h-4" style={{ color: theme.accentBg }} />
                <span>Add Balance</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettingsTab('inbox');
                  setView('settings');
                }}
                className="min-h-[44px] rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold cursor-pointer transition active:scale-95"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <Inbox className="w-4 h-4" style={{ color: theme.accentBg }} />
                <span>Inbox ({inbox.length})</span>
              </button>
            </section>
          </>
        )}

        {/* ================= SETTINGS (3 ITEMS: THEME MODE, ADD BALANCE, INBOX) ================= */}
        {view === 'settings' && (
          <div className="space-y-3.5">
            {/* 3 Settings Tabs */}
            <div
              className="p-1 rounded-2xl border grid grid-cols-3 gap-1"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              {(
                [
                  { id: 'theme', label: 'Theme Mode', icon: Palette },
                  { id: 'balance', label: 'Add Balance', icon: Wallet },
                  { id: 'inbox', label: `Inbox (${inbox.length})`, icon: Inbox },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = settingsTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSettingsTab(tab.id)}
                    className="min-h-[40px] rounded-xl text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                    style={{
                      backgroundColor: active ? theme.accentBg : 'transparent',
                      color: active ? theme.accentText : theme.textMuted,
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* 1. THEME MODE (12 ACTIVE COLORS INCLUDING BLACK & WHITE) */}
            {settingsTab === 'theme' && (
              <section
                className="rounded-2xl p-4 border space-y-3"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                <div>
                  <h2 className="text-[15px] font-extrabold">Theme Mode (12 Colors)</h2>
                  <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                    Active theme: <strong>{theme.name}</strong>. Tap any color to apply instantly.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {EVERYTHING_FB_THEMES.map((t) => {
                    const isSelected = t.id === theme.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          const next = writeEverythingFbTheme(t.id);
                          setTheme(next);
                          showToast(`Theme switched to ${next.name}`);
                        }}
                        className="rounded-xl p-2.5 border text-left flex flex-col items-start gap-2 cursor-pointer transition active:scale-95"
                        style={{
                          backgroundColor: theme.subCardBg,
                          borderColor: isSelected ? theme.accentBg : theme.border,
                          borderWidth: isSelected ? '2px' : '1px',
                        }}
                      >
                        <div className="w-full flex items-center justify-between">
                          <span
                            className="w-6 h-6 rounded-full border shadow-sm flex items-center justify-center"
                            style={{
                              backgroundColor: t.swatch,
                              borderColor: t.id === 'white' ? '#CBD5E1' : 'rgba(255,255,255,0.25)',
                            }}
                          >
                            {isSelected && (
                              <Check
                                className="w-3.5 h-3.5"
                                style={{ color: t.id === 'white' ? '#0F172A' : '#FFFFFF' }}
                              />
                            )}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold leading-tight">{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 2. ADD BALANCE */}
            {settingsTab === 'balance' && (
              <section
                className="rounded-2xl p-4 border space-y-3.5"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                    Current Total Balance
                  </p>
                  <p className="text-[26px] font-black tabular-nums mt-0.5">
                    ₦{balance.toLocaleString()}
                  </p>
                  <p className="text-[12px] mt-1 leading-snug" style={{ color: theme.textMuted }}>
                    Fund your wallet via MoniPay bank transfer. Once verified, funds appear automatically in your Total Balance.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {BALANCE_PRESETS.map((amt) => {
                    const selected = depositAmountInput === String(amt);
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setDepositAmountInput(String(amt))}
                        className="min-h-[40px] rounded-xl text-[12px] font-bold tabular-nums border cursor-pointer transition active:scale-95"
                        style={{
                          backgroundColor: selected ? theme.accentBg : theme.subCardBg,
                          color: selected ? theme.accentText : theme.textPrimary,
                          borderColor: selected ? theme.accentBg : theme.border,
                        }}
                      >
                        ₦{amt.toLocaleString()}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11.5px] font-bold" style={{ color: theme.textMuted }}>
                    Custom Amount (NGN)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={depositAmountInput}
                    onChange={(e) => setDepositAmountInput(e.target.value)}
                    placeholder="Enter amount (min ₦1,000)"
                    className="w-full h-11 px-3.5 rounded-xl border text-[14px] font-bold tabular-nums focus:outline-none"
                    style={{
                      backgroundColor: theme.subCardBg,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleStartAddBalance}
                  className="w-full min-h-[46px] rounded-xl text-[13.5px] font-extrabold cursor-pointer transition active:scale-[0.99]"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  Generate Payment Details
                </button>
              </section>
            )}

            {/* 3. INBOX */}
            {settingsTab === 'inbox' && (
              <div className="space-y-3">
                <div
                  className="p-1 rounded-xl border grid grid-cols-2 gap-1"
                  style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
                >
                  <button
                    type="button"
                    onClick={() => setInboxSubTab('logs')}
                    className="min-h-[36px] rounded-lg text-[12px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: inboxSubTab === 'logs' ? theme.accentBg : 'transparent',
                      color: inboxSubTab === 'logs' ? theme.accentText : theme.textMuted,
                    }}
                  >
                    Facebook Logs ({inbox.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setInboxSubTab('contacts')}
                    className="min-h-[36px] rounded-lg text-[12px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: inboxSubTab === 'contacts' ? theme.accentBg : 'transparent',
                      color: inboxSubTab === 'contacts' ? theme.accentText : theme.textMuted,
                    }}
                  >
                    Numbers &amp; Gmail ({otpRecords.length})
                  </button>
                </div>

                {inboxSubTab === 'logs' ? (
                  inbox.length === 0 ? (
                    <div
                      className="rounded-2xl p-6 border text-center space-y-1.5"
                      style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
                    >
                      <Inbox className="w-7 h-7 mx-auto opacity-50" />
                      <p className="text-[13.5px] font-bold">Inbox is empty</p>
                      <p className="text-[12px]" style={{ color: theme.textMuted }}>
                        Purchased Facebook profile logins and passwords will be stored here with quick-copy buttons.
                      </p>
                    </div>
                  ) : (
                    inbox.map((order) => (
                      <article
                        key={order.orderId}
                        className="rounded-2xl p-3.5 border space-y-2.5"
                        style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[13.5px] font-extrabold leading-tight">
                              {order.fullName}
                            </p>
                            <p className="text-[11px] mt-0.5" style={{ color: theme.textMuted }}>
                              {order.orderId} · {order.accountTypeLabel} · {order.country} ({order.accountAgeYears}y)
                            </p>
                          </div>
                          <span className="text-[11.5px] font-extrabold tabular-nums shrink-0" style={{ color: theme.accentBg }}>
                            ₦{order.amountPaidNGN.toLocaleString()}
                          </span>
                        </div>

                        {order.pageName && (
                          <div
                            className="px-3 py-2 rounded-xl text-[11.5px] flex items-center justify-between gap-2"
                            style={{ backgroundColor: theme.subCardBg }}
                          >
                            <span className="truncate">
                              Creator Page: <strong>{order.pageName}</strong> ({order.pageCategory || 'Personal blog'})
                            </span>
                            {order.pageFollowersCount ? (
                              <span className="tabular-nums font-bold shrink-0" style={{ color: theme.accentBg }}>
                                {order.pageFollowersCount.toLocaleString()} flw
                              </span>
                            ) : null}
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <div
                            className="px-3 py-2 rounded-xl flex items-center justify-between gap-2"
                            style={{ backgroundColor: theme.subCardBg }}
                          >
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-bold" style={{ color: theme.textMuted }}>
                                Email / Username
                              </p>
                              <p className="text-[12.5px] font-mono font-bold truncate">{order.loginEmail}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText(order.loginEmail, `${order.orderId}_em`, 'Email')}
                              className="px-2.5 h-8 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                              style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                            >
                              {copiedKey === `${order.orderId}_em` ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>Copy</span>
                            </button>
                          </div>

                          <div
                            className="px-3 py-2 rounded-xl flex items-center justify-between gap-2"
                            style={{ backgroundColor: theme.subCardBg }}
                          >
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-bold" style={{ color: theme.textMuted }}>
                                Password
                              </p>
                              <p className="text-[12.5px] font-mono font-bold truncate">{order.password}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText(order.password, `${order.orderId}_pw`, 'Password')}
                              className="px-2.5 h-8 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                              style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                            >
                              {copiedKey === `${order.orderId}_pw` ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>Copy</span>
                            </button>
                          </div>

                          <div
                            className="px-3 py-2 rounded-xl flex items-center justify-between gap-2"
                            style={{ backgroundColor: theme.subCardBg }}
                          >
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase font-bold" style={{ color: theme.textMuted }}>
                                2FA / Recovery Code
                              </p>
                              <p className="text-[11.5px] font-mono font-semibold truncate">{order.recoveryCode}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => copyText(order.recoveryCode, `${order.orderId}_2fa`, '2FA Code')}
                              className="px-2.5 h-8 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer border"
                              style={{ borderColor: theme.border, color: theme.textPrimary }}
                            >
                              {copiedKey === `${order.orderId}_2fa` ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>Copy</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )
                ) : otpRecords.length === 0 ? (
                  <div
                    className="rounded-2xl p-6 border text-center space-y-1.5"
                    style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
                  >
                    <Phone className="w-7 h-7 mx-auto opacity-50" />
                    <p className="text-[13.5px] font-bold">No numbers or emails yet</p>
                    <p className="text-[12px]" style={{ color: theme.textMuted }}>
                      Generated registration numbers and Gmail addresses will appear here so you can reopen their OTP inbox anytime.
                    </p>
                  </div>
                ) : (
                  otpRecords.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl p-3 border flex items-center justify-between gap-2"
                      style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-mono font-bold truncate">{item.value}</p>
                        <p className="text-[11px] mt-0.5" style={{ color: theme.textMuted }}>
                          {item.type === 'number' ? item.country : 'Gmail'} ·{' '}
                          {item.otpCode ? `OTP: ${item.otpCode}` : 'Waiting for OTP'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const reopened = reopenEverythingFbOtpModal(item.id);
                          if (reopened) setActiveOtpModal(reopened);
                        }}
                        className="px-3 h-9 rounded-xl text-[11.5px] font-bold shrink-0 cursor-pointer"
                        style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                      >
                        Open OTP
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= NUMBERS (180 COUNTRIES) ================= */}
        {view === 'numbers' && (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-3.5 border space-y-2.5"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-extrabold">Registration Numbers</h2>
                  <p className="text-[11.5px]" style={{ color: theme.textMuted }}>
                    All 180 international calling codes · Auto-sets Facebook account location
                  </p>
                </div>
                <span
                  className="text-[11px] font-extrabold tabular-nums px-2.5 py-1 rounded-lg shrink-0"
                  style={{ backgroundColor: theme.subCardBg, color: theme.accentBg }}
                >
                  {quota.numbersGenerated}/{MAX_DAILY_NUMBERS} today
                </span>
              </div>

              <div
                className="flex items-center gap-2 px-3 h-10 rounded-xl border"
                style={{ backgroundColor: theme.subCardBg, borderColor: theme.border }}
              >
                <Search className="w-4 h-4 shrink-0 opacity-60" />
                <input
                  type="text"
                  value={numberSearch}
                  onChange={(e) => setNumberSearch(e.target.value)}
                  placeholder="Search country or code (e.g. United States, +44, Nigeria)..."
                  className="flex-1 bg-transparent text-[12.5px] focus:outline-none"
                  style={{ color: theme.textPrimary }}
                />
                {numberSearch && (
                  <button
                    type="button"
                    onClick={() => setNumberSearch('')}
                    className="p-0.5 opacity-60 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {selectedNumberCountry ? (
              <section
                className="rounded-2xl p-4 border space-y-3.5"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.accentBg }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.accentBg }}>
                      Selected Country #{selectedNumberCountry.index}
                    </p>
                    <h3 className="text-[17px] font-black mt-0.5">{selectedNumberCountry.name}</h3>
                    <p className="text-[12px] mt-0.5 font-mono" style={{ color: theme.textMuted }}>
                      Code: {selectedNumberCountry.dialCode} ·{' '}
                      {selectedNumberCountry.minDigits === selectedNumberCountry.maxDigits
                        ? `${selectedNumberCountry.minDigits} digits`
                        : `${selectedNumberCountry.minDigits}–${selectedNumberCountry.maxDigits} digits`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNumberCountry(null)}
                    className="px-2.5 h-8 rounded-lg text-[11.5px] font-bold cursor-pointer"
                    style={{ backgroundColor: theme.subCardBg, color: theme.textMuted }}
                  >
                    Change
                  </button>
                </div>

                {/* Quality / Longevity Selector */}
                <div className="space-y-2">
                  <p className="text-[11.5px] font-bold" style={{ color: theme.textMuted }}>
                    Select Line Quality (Higher price = lasts longer on Facebook)
                  </p>
                  {(
                    [
                      {
                        id: 'standard',
                        label: 'Standard SIM',
                        desc: 'Instant OTP delivery · standard stability',
                      },
                      {
                        id: 'premium',
                        label: 'Premium Carrier',
                        desc: 'Aged carrier line · stronger account longevity',
                      },
                      {
                        id: 'vip',
                        label: 'VIP Private Line',
                        desc: 'Highest trust rating · maximum survival duration',
                      },
                    ] as const
                  ).map((tier) => {
                    const price = getCountryNumberPriceNGN(selectedNumberCountry, tier.id);
                    const active = numberQuality === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setNumberQuality(tier.id)}
                        className="w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition"
                        style={{
                          backgroundColor: active ? theme.accentSoft : theme.subCardBg,
                          borderColor: active ? theme.accentBg : theme.border,
                        }}
                      >
                        <div>
                          <p className="text-[13px] font-extrabold">{tier.label}</p>
                          <p className="text-[11px]" style={{ color: theme.textMuted }}>
                            {tier.desc}
                          </p>
                        </div>
                        <span className="text-[13px] font-black tabular-nums shrink-0" style={{ color: theme.accentBg }}>
                          ₦{price.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] leading-relaxed px-3 py-2 rounded-xl" style={{ backgroundColor: theme.subCardBg, color: theme.textMuted }}>
                  Registering on Facebook with this number sets your account country to{' '}
                  <strong>{selectedNumberCountry.name}</strong>. Keep VPN matched or Facebook will revert location within a few hours.
                </p>

                <button
                  type="button"
                  onClick={handleBuyNumber}
                  className="w-full min-h-[46px] rounded-xl text-[13.5px] font-extrabold cursor-pointer transition active:scale-[0.99]"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  Generate {selectedNumberCountry.name} Number — ₦
                  {getCountryNumberPriceNGN(selectedNumberCountry, numberQuality).toLocaleString()}
                </button>
              </section>
            ) : (
              <div
                className="rounded-2xl border divide-y overflow-hidden"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                {filteredNumberCountries.map((country) => {
                  const basePrice = getCountryNumberPriceNGN(country, 'standard');
                  return (
                    <button
                      key={country.index}
                      type="button"
                      onClick={() => setSelectedNumberCountry(country)}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer transition hover:opacity-90"
                      style={{ borderColor: theme.border }}
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold truncate">
                          <span className="opacity-50 mr-1.5 tabular-nums text-[11px]">
                            {country.index}.
                          </span>
                          {country.name}
                        </p>
                        <p className="text-[11px] font-mono" style={{ color: theme.textMuted }}>
                          {country.dialCode} ·{' '}
                          {country.minDigits === country.maxDigits
                            ? `${country.minDigits} digits`
                            : `${country.minDigits}–${country.maxDigits} digits`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[12px] font-extrabold tabular-nums" style={{ color: theme.accentBg }}>
                          ₦{basePrice.toLocaleString()}
                        </span>
                        <ChevronRight className="w-4 h-4 opacity-50" />
                      </div>
                    </button>
                  );
                })}
                {filteredNumberCountries.length === 0 && (
                  <p className="p-6 text-center text-[12.5px]" style={{ color: theme.textMuted }}>
                    No countries matched "{numberSearch}".
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= GMAIL FOR REGISTRATION ================= */}
        {view === 'gmail' && (
          <div className="space-y-3">
            <section
              className="rounded-2xl p-4 border space-y-3"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-extrabold">Gmail for Registration</h2>
                  <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                    Random Gmail address + live Facebook 5-digit OTP receiver
                  </p>
                </div>
                <span
                  className="text-[11px] font-extrabold tabular-nums px-2.5 py-1 rounded-lg shrink-0"
                  style={{ backgroundColor: theme.subCardBg, color: theme.accentBg }}
                >
                  {quota.emailsGenerated}/{MAX_DAILY_EMAILS} today
                </span>
              </div>

              <div className="space-y-2">
                {EVERYTHING_FB_EMAIL_TIERS.map((tier) => {
                  const active = selectedEmailTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedEmailTier(tier.id)}
                      className="w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition"
                      style={{
                        backgroundColor: active ? theme.accentSoft : theme.subCardBg,
                        borderColor: active ? theme.accentBg : theme.border,
                      }}
                    >
                      <div>
                        <p className="text-[13.5px] font-extrabold">{tier.label}</p>
                        <p className="text-[11.5px] mt-0.5" style={{ color: theme.textMuted }}>
                          {tier.note}
                        </p>
                      </div>
                      <span className="text-[14px] font-black tabular-nums shrink-0" style={{ color: theme.accentBg }}>
                        ₦{tier.priceNGN.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleBuyGmail}
                className="w-full min-h-[46px] rounded-xl text-[13.5px] font-extrabold cursor-pointer transition active:scale-[0.99]"
                style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
              >
                Generate Random Gmail — ₦
                {(
                  EVERYTHING_FB_EMAIL_TIERS.find((t) => t.id === selectedEmailTier)?.priceNGN || 1000
                ).toLocaleString()}
              </button>
            </section>
          </div>
        )}

        {/* ================= FB LOGS STEP 1: CHOOSE COUNTRY ================= */}
        {view === 'fb_logs_country' && (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-3.5 border space-y-2.5"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.accentBg }}>
                  Step 1 of 3
                </p>
                <h2 className="text-[16px] font-black mt-0.5">Choose Account Country</h2>
                <p className="text-[12px]" style={{ color: theme.textMuted }}>
                  Select any of 180 countries for your Facebook profile log.
                </p>
              </div>

              <div
                className="flex items-center gap-2 px-3 h-10 rounded-xl border"
                style={{ backgroundColor: theme.subCardBg, borderColor: theme.border }}
              >
                <Search className="w-4 h-4 shrink-0 opacity-60" />
                <input
                  type="text"
                  value={fbCountrySearch}
                  onChange={(e) => setFbCountrySearch(e.target.value)}
                  placeholder="Search country..."
                  className="flex-1 bg-transparent text-[12.5px] focus:outline-none"
                  style={{ color: theme.textPrimary }}
                />
              </div>

              {!fbCountrySearch && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {QUICK_POPULAR_COUNTRIES.map((name) => {
                    const match = EVERYTHING_FB_COUNTRIES.find((c) => c.name === name);
                    if (!match) return null;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => {
                          setFbSelectedCountry(match);
                          setView('fb_logs_type');
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold border cursor-pointer transition active:scale-95"
                        style={{ backgroundColor: theme.subCardBg, borderColor: theme.border }}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              className="rounded-2xl border divide-y overflow-hidden"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              {filteredFbCountries.map((country) => (
                <button
                  key={country.index}
                  type="button"
                  onClick={() => {
                    setFbSelectedCountry(country);
                    setView('fb_logs_type');
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Globe className="w-4 h-4 shrink-0 opacity-60" />
                    <span className="text-[13px] font-bold truncate">{country.name}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================= FB LOGS STEP 2: NORMAL PROFILE VS PROFILE WITH PAGE ================= */}
        {view === 'fb_logs_type' && fbSelectedCountry && (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-4 border"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.accentBg }}>
                Step 2 of 3 · {fbSelectedCountry.name}
              </p>
              <h2 className="text-[16px] font-black mt-0.5">Select Facebook Log Type</h2>
              <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                Older profiles last significantly longer even without VPN.
              </p>
            </div>

            <button
              type="button"
              onClick={() => openNormalProfileListings(fbSelectedCountry)}
              className="w-full rounded-2xl p-4 border text-left space-y-2 cursor-pointer transition active:scale-[0.99]"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15.5px] font-extrabold">Normal Profile</h3>
                <span className="text-[12px] font-black tabular-nums" style={{ color: theme.accentBg }}>
                  ₦3,000 – ₦12,000
                </span>
              </div>
              <p className="text-[12px] leading-snug" style={{ color: theme.textMuted }}>
                Generates up to 20 random {fbSelectedCountry.name} profiles (1–12 years old). Pricing scales with account age for longer non-VPN durability.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setView('fb_logs_tier')}
              className="w-full rounded-2xl p-4 border text-left space-y-2 cursor-pointer transition active:scale-[0.99]"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.accentBg }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" style={{ color: theme.accentBg }} />
                  <h3 className="text-[15.5px] font-extrabold">Profile with Page</h3>
                </div>
                <span className="text-[12px] font-black tabular-nums" style={{ color: theme.accentBg }}>
                  ₦8,000 – ₦500k
                </span>
              </div>
              <p className="text-[12px] leading-snug" style={{ color: theme.textMuted }}>
                Choose Standard, Overboard, Sonic, Elite, or Custom tier. Includes a ready Creator Page where you set your own Page Name &amp; Category!
              </p>
            </button>
          </div>
        )}

        {/* ================= FB LOGS STEP 2B: PROFILE WITH PAGE TIERS ================= */}
        {view === 'fb_logs_tier' && fbSelectedCountry && (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-4 border"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: theme.accentBg }}>
                Profile with Page · {fbSelectedCountry.name}
              </p>
              <h2 className="text-[16px] font-black mt-0.5">Choose Performance Tier</h2>
              <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                Every page bundled here is a Creator Page. Pick your durability and audience tier.
              </p>
            </div>

            {EVERYTHING_FB_PAGE_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="rounded-2xl p-4 border space-y-2.5"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-extrabold flex items-center gap-1.5">
                      <Layers className="w-4 h-4" style={{ color: theme.accentBg }} />
                      <span>{tier.name}</span>
                    </h3>
                    <p className="text-[11.5px] font-semibold mt-0.5" style={{ color: theme.accentBg }}>
                      {tier.maxDaysLabel} · {tier.followersLabel}
                    </p>
                  </div>
                  <span className="text-[12px] font-black tabular-nums text-right shrink-0">
                    ₦{tier.minPriceNGN.toLocaleString()} – ₦{tier.maxPriceNGN.toLocaleString()}
                  </span>
                </div>

                <p className="text-[12px]" style={{ color: theme.textMuted }}>
                  {tier.description}
                </p>

                {tier.id === 'custom' && (
                  <div
                    className="p-3 rounded-xl space-y-2.5"
                    style={{ backgroundColor: theme.subCardBg }}
                  >
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-bold">Min Account Age</span>
                      <span className="font-black tabular-nums">{customMinAge} Years</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={12}
                      value={customMinAge}
                      onChange={(e) => setCustomMinAge(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-bold">Target Page Followers</span>
                      <span className="font-black tabular-nums">{customFollowers.toLocaleString()}</span>
                    </div>
                    <input
                      type="range"
                      min={500}
                      max={200000}
                      step={500}
                      value={customFollowers}
                      onChange={(e) => setCustomFollowers(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => openPageTierListings(tier.id)}
                  className="w-full min-h-[42px] rounded-xl text-[12.5px] font-extrabold cursor-pointer transition active:scale-[0.99]"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  Browse {tier.name} Profiles (Up to 30)
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ================= FB LOGS STEP 3: LISTINGS ================= */}
        {view === 'fb_logs_listings' && fbSelectedCountry && (
          <div className="space-y-3">
            <div
              className="rounded-2xl p-3.5 border flex items-center justify-between gap-2"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <div>
                <h2 className="text-[14.5px] font-black">
                  {fbLogKind === 'normal'
                    ? `${fbSelectedCountry.name} Normal Profiles`
                    : `${fbSelectedCountry.name} · ${
                        EVERYTHING_FB_PAGE_TIERS.find((t) => t.id === fbSelectedTier)?.name
                      } Tier`}
                </h2>
                <p className="text-[11.5px]" style={{ color: theme.textMuted }}>
                  {isLoadingListings
                    ? 'Fetching verified stock...'
                    : `${fbListings.length} profiles ready · tap any profile to configure`}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  fbLogKind === 'normal'
                    ? openNormalProfileListings(fbSelectedCountry)
                    : openPageTierListings(fbSelectedTier)
                }
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                style={{ backgroundColor: theme.subCardBg, color: theme.textPrimary }}
                title="Refresh stock"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingListings ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {isLoadingListings ? (
              <div
                className="rounded-2xl p-10 border flex flex-col items-center justify-center gap-3 text-center"
                style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
              >
                <Loader2 className="w-8 h-8 animate-spin" style={{ color: theme.accentBg }} />
                <div>
                  <p className="text-[14px] font-extrabold">Loading available profiles...</p>
                  <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                    Checking aged {fbSelectedCountry.name} logs &amp; creator page trust scores
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {fbListings.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectListingForCheckout(item)}
                    className="w-full rounded-2xl p-3.5 border text-left flex items-center gap-3 cursor-pointer transition active:scale-[0.99]"
                    style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
                  >
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-white font-black text-[15px] shrink-0"
                      style={{ background: item.avatarBg }}
                    >
                      {item.firstName[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13.5px] font-extrabold truncate">{item.fullName}</p>
                        <span className="text-[13px] font-black tabular-nums shrink-0" style={{ color: theme.accentBg }}>
                          ₦{item.priceNGN.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[11.5px] mt-0.5 truncate" style={{ color: theme.textMuted }}>
                        {item.ageYears} yrs old (Joined {item.createdYear}) · {item.friendsCount.toLocaleString()} friends
                      </p>
                      <p className="text-[11px] mt-0.5 font-semibold truncate" style={{ color: theme.textMuted }}>
                        {item.kind === 'with_page'
                          ? `Creator Page · ${item.pageFollowersCount.toLocaleString()} followers · ${item.stabilityHint}`
                          : item.stabilityHint}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 opacity-50 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= FB LOGS STEP 4: PROFILE DETAIL & ADD PAGE NAME ================= */}
        {view === 'fb_logs_detail' && selectedListing && (
          <div className="space-y-3">
            <section
              className="rounded-2xl p-4 border space-y-3.5"
              style={{ backgroundColor: theme.cardBg, borderColor: theme.border }}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-white font-black text-[20px] shrink-0"
                  style={{ background: selectedListing.avatarBg }}
                >
                  {selectedListing.firstName[0]}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[17px] font-black leading-tight truncate">
                    {selectedListing.fullName}
                  </h2>
                  <p className="text-[12px] mt-0.5" style={{ color: theme.textMuted }}>
                    {selectedListing.country} · {selectedListing.gender} · {selectedListing.ageYears} Years Old
                  </p>
                  <p className="text-[11.5px] font-bold mt-0.5" style={{ color: theme.accentBg }}>
                    {selectedListing.kind === 'with_page'
                      ? `${selectedListing.tierName} Creator Page · ${selectedListing.pageFollowersCount.toLocaleString()} followers`
                      : `Normal Profile · ${selectedListing.friendsCount.toLocaleString()} friends`}
                  </p>
                </div>
              </div>

              <div
                className="p-3 rounded-xl text-[12px] space-y-1.5"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <div className="flex items-center justify-between">
                  <span style={{ color: theme.textMuted }}>Joined Year</span>
                  <span className="font-bold tabular-nums">{selectedListing.createdYear}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: theme.textMuted }}>Stability Rating</span>
                  <span className="font-bold">{selectedListing.stabilityHint}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: theme.textMuted }}>Price</span>
                  <span className="font-black text-[14px] tabular-nums" style={{ color: theme.accentBg }}>
                    ₦{selectedListing.priceNGN.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Add Page Name (Always Creator Page) */}
              {selectedListing.kind === 'with_page' && (
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] font-extrabold">Add Page Name</label>
                      <button
                        type="button"
                        onClick={() => {
                          const pick =
                            SUGGESTED_PAGE_NAMES[
                              Math.floor(Math.random() * SUGGESTED_PAGE_NAMES.length)
                            ];
                          setPageNameInput(pick);
                        }}
                        className="text-[11px] font-bold cursor-pointer"
                        style={{ color: theme.accentBg }}
                      >
                        Suggest Name
                      </button>
                    </div>
                    <input
                      type="text"
                      value={pageNameInput}
                      onChange={(e) => setPageNameInput(e.target.value)}
                      placeholder="Enter your Creator Page name..."
                      className="w-full h-11 px-3.5 rounded-xl border text-[13.5px] font-semibold focus:outline-none"
                      style={{
                        backgroundColor: theme.subCardBg,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      }}
                    />
                    <p className="text-[11px]" style={{ color: theme.textMuted }}>
                      Page Type is pre-configured as <strong>Creator</strong>.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] font-extrabold">Page Category</label>
                    <input
                      type="text"
                      value={pageCategoryInput}
                      onChange={(e) => setPageCategoryInput(e.target.value)}
                      placeholder="e.g. Personal blog"
                      className="w-full h-10 px-3 rounded-xl border text-[13px] font-semibold focus:outline-none"
                      style={{
                        backgroundColor: theme.subCardBg,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      }}
                    />
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {PAGE_CATEGORY_SUGGESTIONS.slice(0, 8).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPageCategoryInput(cat)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer"
                          style={{
                            backgroundColor:
                              pageCategoryInput === cat ? theme.accentSoft : theme.subCardBg,
                            borderColor:
                              pageCategoryInput === cat ? theme.accentBg : theme.border,
                            color: pageCategoryInput === cat ? theme.accentBg : theme.textMuted,
                          }}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleProceedToLogPayment}
                className="w-full min-h-[48px] rounded-xl text-[14px] font-extrabold cursor-pointer transition active:scale-[0.99]"
                style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
              >
                Continue to Payment — ₦{selectedListing.priceNGN.toLocaleString()}
              </button>
            </section>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* PERSISTENT ACTIVE OTP MODAL (NUMBER / GMAIL)                          */}
      {/* Stays open across app switches until user taps "Back to Main Menu"    */}
      {/* ===================================================================== */}
      {activeOtpModal && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-3.5 bg-black/75 backdrop-blur-sm"
          id="everythingfb_active_otp_modal"
        >
          <div
            className="w-full max-w-[350px] rounded-3xl p-4 border shadow-2xl space-y-3.5"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textPrimary }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: theme.accentBg }}>
                  {activeOtpModal.type === 'number'
                    ? `${activeOtpModal.country} Registration Number`
                    : 'Registration Gmail'}
                </p>
                <h3 className="text-[16px] font-black mt-0.5">Active OTP Session</h3>
              </div>
              <span
                className="px-2 py-1 rounded-lg text-[10.5px] font-bold"
                style={{ backgroundColor: theme.accentSoft, color: theme.accentBg }}
              >
                Live
              </span>
            </div>

            {/* Copyable Number or Gmail */}
            <div
              className="p-3 rounded-2xl border space-y-2"
              style={{ backgroundColor: theme.subCardBg, borderColor: theme.border }}
            >
              <p className="text-[10.5px] font-bold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                {activeOtpModal.type === 'number' ? 'Generated Phone Number' : 'Generated Gmail Address'}
              </p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] font-mono font-black break-all leading-snug">
                  {activeOtpModal.value}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      activeOtpModal.value,
                      'active_contact_val',
                      activeOtpModal.type === 'number' ? 'Number' : 'Gmail'
                    )
                  }
                  className="px-3 h-9 rounded-xl text-[12px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  {copiedKey === 'active_contact_val' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Copy</span>
                </button>
              </div>
            </div>

            <p className="text-[11.5px] leading-snug" style={{ color: theme.textMuted }}>
              Copy and paste this into Facebook Sign-Up. This modal stays open while you switch apps — your 5-digit OTP will appear below.
            </p>

            {/* Received OTP Display Box */}
            <div
              className="p-3.5 rounded-2xl border space-y-2"
              style={{
                backgroundColor: activeOtpModal.otpCode ? theme.accentSoft : theme.subCardBg,
                borderColor: activeOtpModal.otpCode ? theme.accentBg : theme.border,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: theme.textMuted }}>
                  Facebook Verification OTP
                </span>
                {activeOtpModal.otpCode && (
                  <span className="text-[11px] font-bold flex items-center gap-1" style={{ color: theme.accentBg }}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Received
                  </span>
                )}
              </div>

              {activeOtpModal.otpCode ? (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <p className="text-[28px] font-mono font-black tracking-[0.22em] tabular-nums">
                    {activeOtpModal.otpCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyText(activeOtpModal.otpCode!, 'active_otp_code', 'OTP Code')}
                    className="px-3.5 h-10 rounded-xl text-[12.5px] font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer"
                    style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                  >
                    {copiedKey === 'active_otp_code' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>Copy OTP</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 py-1.5 text-[12.5px] font-semibold" style={{ color: theme.textMuted }}>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" style={{ color: theme.accentBg }} />
                  <span>Waiting for Facebook confirmation code...</span>
                </div>
              )}
            </div>

            {/* Resend Code & Cooldown Timer (10 min x 3 -> 24h) */}
            <div className="space-y-1.5">
              <button
                type="button"
                disabled={Boolean(activeCooldown && activeCooldown.remainingMs > 0)}
                onClick={handleResendActiveOtp}
                className="w-full min-h-[42px] rounded-xl border text-[12.5px] font-extrabold flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-55 disabled:cursor-not-allowed"
                style={{
                  backgroundColor: theme.subCardBg,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {activeCooldown && activeCooldown.remainingMs > 0
                    ? `Resend Code (${formatCooldownTimer(activeCooldown.remainingMs)})`
                    : 'Resend Code'}
                </span>
              </button>

              {activeCooldown && activeCooldown.remainingMs > 0 && (
                <div
                  className="flex items-center justify-center gap-1.5 text-[11px] font-semibold tabular-nums"
                  style={{ color: theme.textMuted }}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentBg }} />
                  <span>
                    {activeCooldown.is24HourLock
                      ? `3/3 attempts used · 24-hour cooldown: ${formatCooldownTimer(activeCooldown.remainingMs)}`
                      : `Next resend in ${formatCooldownTimer(activeCooldown.remainingMs)} (Attempt ${activeCooldown.attemptsUsed}/3)`}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                closeActiveEverythingFbOtpModal();
                setActiveOtpModal(null);
                setView('home');
              }}
              className="w-full min-h-[42px] rounded-xl text-[12.5px] font-bold cursor-pointer border"
              style={{ borderColor: theme.border, color: theme.textMuted }}
            >
              Back to Main Menu
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PERSISTENT MONIPAY BANK TRANSFER PAYMENT MODAL                        */}
      {/* Stays open across app switches until paid or cancelled                */}
      {/* ===================================================================== */}
      {pendingPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-3.5 bg-black/80 backdrop-blur-sm"
          id="everythingfb_payment_modal"
        >
          <div
            className="w-full max-w-[355px] max-h-[92%] overflow-y-auto rounded-3xl p-3.5 sm:p-4 border shadow-2xl space-y-3"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textPrimary }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: theme.accentBg }}>
                  {pendingPayment.kind === 'add_balance'
                    ? 'Add Wallet Balance'
                    : 'Everythingfb.com Checkout'}
                </p>
                <h3 className="text-[16.5px] font-black mt-0.5">Bank Transfer Payment</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearPendingEverythingFbPayment();
                  setPendingPayment(null);
                  setPaymentStatusMsg(null);
                }}
                className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: theme.subCardBg, color: theme.textMuted }}
                aria-label="Cancel payment"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {pendingPayment.kind === 'fb_log_order' && pendingPayment.listing && (
              <div
                className="p-3 rounded-2xl text-[12px] space-y-0.5"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <p className="font-extrabold">
                  {pendingPayment.listing.fullName} ({pendingPayment.listing.country})
                </p>
                <p style={{ color: theme.textMuted }}>
                  {pendingPayment.listing.kind === 'with_page'
                    ? `Creator Page: ${pendingPayment.pageName} (${pendingPayment.pageCategory || 'Personal blog'})`
                    : `Normal Profile · ${pendingPayment.listing.ageYears} Years Old`}
                </p>
              </div>
            )}

            <p className="text-[11.5px] leading-snug" style={{ color: theme.textMuted }}>
              Open <strong>MoniPay</strong> and transfer the exact amount below. This payment modal stays active while you switch apps.
            </p>

            {/* Bank Transfer Details */}
            <div
              className="p-3.5 rounded-2xl border space-y-2.5"
              style={{ backgroundColor: theme.subCardBg, borderColor: theme.border }}
            >
              <div className="flex items-center justify-between text-[12px]">
                <span style={{ color: theme.textMuted }}>Bank Name</span>
                <span className="font-bold">{pendingPayment.bankName}</span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span style={{ color: theme.textMuted }}>Account Name</span>
                <span className="font-bold">{pendingPayment.beneficiaryName}</span>
              </div>
              <div
                className="pt-2 border-t flex items-center justify-between gap-2"
                style={{ borderColor: theme.border }}
              >
                <div>
                  <p className="text-[10.5px] font-bold uppercase" style={{ color: theme.textMuted }}>
                    Account Number
                  </p>
                  <p className="text-[16px] font-mono font-black tracking-wider tabular-nums">
                    {pendingPayment.accountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(pendingPayment.accountNumber, 'pay_acct', 'Account Number')}
                  className="px-3 h-9 rounded-xl text-[11.5px] font-bold flex items-center gap-1 cursor-pointer"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  {copiedKey === 'pay_acct' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy</span>
                </button>
              </div>
              <div
                className="pt-2 border-t flex items-center justify-between gap-2"
                style={{ borderColor: theme.border }}
              >
                <div>
                  <p className="text-[10.5px] font-bold uppercase" style={{ color: theme.textMuted }}>
                    Exact Amount
                  </p>
                  <p className="text-[18px] font-black tabular-nums" style={{ color: theme.accentBg }}>
                    ₦{pendingPayment.amountNGN.toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(String(pendingPayment.amountNGN), 'pay_amt', 'Amount')}
                  className="px-3 h-9 rounded-xl text-[11.5px] font-bold flex items-center gap-1 cursor-pointer border"
                  style={{ borderColor: theme.border, color: theme.textPrimary }}
                >
                  {copiedKey === 'pay_amt' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>Copy</span>
                </button>
              </div>
            </div>

            {paymentStatusMsg && (
              <p className="text-[11.5px] leading-snug p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
                {paymentStatusMsg}
              </p>
            )}

            <div className="space-y-2">
              <button
                type="button"
                disabled={isCheckingPayment}
                onClick={handleManualVerifyPayment}
                className="w-full min-h-[46px] rounded-xl text-[13.5px] font-extrabold flex items-center justify-center gap-2 cursor-pointer transition active:scale-[0.99] disabled:opacity-60"
                style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
              >
                {isCheckingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying Transfer...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>I Have Paid — Verify Transfer</span>
                  </>
                )}
              </button>

              {pendingPayment.kind === 'fb_log_order' && balance >= pendingPayment.amountNGN && (
                <button
                  type="button"
                  onClick={handlePayPendingOrderWithBalance}
                  className="w-full min-h-[42px] rounded-xl text-[12.5px] font-bold border cursor-pointer"
                  style={{
                    backgroundColor: theme.subCardBg,
                    borderColor: theme.accentBg,
                    color: theme.textPrimary,
                  }}
                >
                  Pay Instantly from Balance (₦{balance.toLocaleString()})
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* DELIVERED ORDER CREDENTIALS MODAL                                     */}
      {/* ===================================================================== */}
      {deliveredOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-3.5 bg-black/80 backdrop-blur-sm"
          id="everythingfb_order_delivered_modal"
        >
          <div
            className="w-full max-w-[355px] max-h-[92%] overflow-y-auto rounded-3xl p-3.5 sm:p-4 border shadow-2xl space-y-3"
            style={{ backgroundColor: theme.cardBg, borderColor: theme.border, color: theme.textPrimary }}
          >
            <div className="text-center space-y-1">
              <div
                className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
                style={{ backgroundColor: theme.accentSoft, color: theme.accentBg }}
              >
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-[17px] font-black">Order Ready!</h3>
              <p className="text-[12px]" style={{ color: theme.textMuted }}>
                {deliveredOrder.orderId} · Saved to your Inbox &amp; sent to Gmail.
              </p>
            </div>

            <div className="space-y-2">
              <div
                className="p-3 rounded-xl flex items-center justify-between gap-2"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase" style={{ color: theme.textMuted }}>
                    Facebook Login Email
                  </p>
                  <p className="text-[12.5px] font-mono font-bold truncate">
                    {deliveredOrder.loginEmail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(deliveredOrder.loginEmail, 'del_em', 'Email')}
                  className="px-2.5 h-8 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  {copiedKey === 'del_em' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div
                className="p-3 rounded-xl flex items-center justify-between gap-2"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase" style={{ color: theme.textMuted }}>
                    Password
                  </p>
                  <p className="text-[12.5px] font-mono font-bold truncate">
                    {deliveredOrder.password}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(deliveredOrder.password, 'del_pw', 'Password')}
                  className="px-2.5 h-8 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer"
                  style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
                >
                  {copiedKey === 'del_pw' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div
                className="p-3 rounded-xl flex items-center justify-between gap-2"
                style={{ backgroundColor: theme.subCardBg }}
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase" style={{ color: theme.textMuted }}>
                    2FA / Recovery Code
                  </p>
                  <p className="text-[11.5px] font-mono font-semibold truncate">
                    {deliveredOrder.recoveryCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(deliveredOrder.recoveryCode, 'del_2fa', '2FA Code')}
                  className="px-2.5 h-8 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer border"
                  style={{ borderColor: theme.border }}
                >
                  {copiedKey === 'del_2fa' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px]" style={{ color: theme.textMuted }}>
              <Key className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentBg }} />
              <span>You can sign into this account right now inside the Facebook app.</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setDeliveredOrder(null);
                setSettingsTab('inbox');
                setView('settings');
              }}
              className="w-full min-h-[44px] rounded-xl text-[13px] font-extrabold cursor-pointer"
              style={{ backgroundColor: theme.accentBg, color: theme.accentText }}
            >
              View in Inbox
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
