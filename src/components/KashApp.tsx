import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Home,
  Lock,
  LogOut,
  Palette,
  PiggyBank,
  Plus,
  Send,
  Settings as SettingsIcon,
  ShieldCheck,
  ThumbsUp,
  Upload,
  User,
  Users,
  Wallet,
  X,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { compressImageFileToDataUrl } from '../lib/facebookDb';
import { getSimulatedTime } from '../lib/time';
import {
  KASH_PROFILE_EVENT,
  KashCurrency,
  KashSavingsPot,
  KashSendDraft,
  KashTransaction,
  KashUserProfile,
  addMoreToKashSavings,
  changeKashPassword,
  clearKashSendDraft,
  clearStoredKashSession,
  createKashSavings,
  findKashUserByUsername,
  formatKashMoney,
  getLiveBtcPrice,
  getStoredKashUsername,
  loginKashAccount,
  normalizeKashUsername,
  processMaturedKashSavings,
  readKashSendDraft,
  readStoredKashProfile,
  registerKashAccount,
  saveKashSendDraft,
  saveStoredKashSession,
  sendKashToKashUser,
  subscribeToIncomingKashEmails,
  subscribeToKashProfile,
  subscribeToKashTransactions,
  updateKashAvatar,
  updateKashTheme,
  withdrawKashSavings,
  withdrawKashToBtcgo,
  withdrawKashToMonipay,
  withdrawKashToPolynational,
} from '../lib/kash';
import { KASH_THEMES, KashTheme, KashThemeId, getKashTheme } from '../lib/kashThemes';

interface KashAppProps {
  systemTime?: Date;
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
  /** When opened in Safari at kash.com, user must sign in every time */
  requireFreshLogin?: boolean;
}

const CURRENCIES: { id: KashCurrency; label: string; short: string; symbol: string }[] = [
  { id: 'ngn', label: 'Naira', short: 'Ngn', symbol: '₦' },
  { id: 'usd', label: 'US Dollar', short: 'Usd', symbol: '$' },
  { id: 'eur', label: 'Euro', short: 'Eur', symbol: '€' },
  { id: 'gbp', label: 'Pound', short: 'Gbp', symbol: '£' },
  { id: 'btc', label: 'Bitcoin', short: 'Btc', symbol: '₿' },
];

const formatDobInput = (raw: string): string => {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

const toDatetimeLocalValue = (ms: number): string => {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const formatCountdown = (targetMs: number, nowMs: number): string => {
  const diff = targetMs - nowMs;
  if (diff <= 0) return 'Ready to release';
  const totalMins = Math.ceil(diff / 60_000);
  if (totalMins < 60) return `${totalMins}m left`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs < 24) return mins > 0 ? `${hrs}h ${mins}m left` : `${hrs}h left`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs > 0 ? `${days}d ${remHrs}h left` : `${days}d left`;
};

const AvatarBubble: React.FC<{
  name: string;
  src?: string | null;
  size?: number;
  theme: KashTheme;
}> = ({ name, src, size = 48, theme }) => {
  const initials = name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'K';

  return (
    <div
      className="rounded-full overflow-hidden flex items-center justify-center shrink-0 font-bold select-none"
      style={{
        width: size,
        height: size,
        background: src ? 'transparent' : theme.accentSoft,
        color: theme.textPrimary,
        border: `1.5px solid ${theme.cardBorder}`,
        fontSize: Math.max(11, Math.round(size * 0.34)),
      }}
    >
      {src ? (
        <img src={src} alt={name} className="w-full h-full object-cover" />
      ) : (
        initials
      )}
    </div>
  );
};

export const KashApp: React.FC<KashAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  requireFreshLogin = false,
}) => {
  const [profile, setProfile] = useState<KashUserProfile | null>(() => {
    if (requireFreshLogin) return null;
    return readStoredKashProfile();
  });
  const [sessionUsername, setSessionUsername] = useState<string | null>(() => {
    if (requireFreshLogin) return null;
    return getStoredKashUsername();
  });

  // Theme tracks profile theme, defaulting to 'white'
  const activeThemeId: KashThemeId = (profile?.theme ||
    (!requireFreshLogin ? (localStorage.getItem('kash_theme_v1') as KashThemeId) : null) ||
    'white') as KashThemeId;
  const theme = useMemo(() => getKashTheme(activeThemeId), [activeThemeId]);

  const [transactions, setTransactions] = useState<KashTransaction[]>([]);
  const [selectedCurrency, setSelectedCurrency] = useState<KashCurrency>('ngn');
  const [hideBalance, setHideBalance] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'savings' | 'settings'>('home');
  const [liveBtcPrice, setLiveBtcPrice] = useState<number>(() => getLiveBtcPrice());
  const [nowSim, setNowSim] = useState<number>(() => systemTime?.getTime() ?? getSimulatedTime());

  // Auth form states
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [regFirstName, setRegFirstName] = useState('');
  const [regSurname, setRegSurname] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [authShowPw, setAuthShowPw] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Overlays / Modals
  const [showProfileSheet, setShowProfileSheet] = useState(false);
  const [showAllBeneficiaries, setShowAllBeneficiaries] = useState(false);
  const [selectedTx, setSelectedTx] = useState<KashTransaction | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Circling -> Bouncing Thumbs-Up Success Animation Overlay
  const [successAnim, setSuccessAnim] = useState<{
    phase: 'spinner' | 'done';
    title: string;
    subtitle: string;
  } | null>(null);

  // Withdraw Modal State
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawDest, setWithdrawDest] = useState<null | 'monipay' | 'polynational' | 'btcgo'>(null);
  const [withdrawPolyCurrency, setWithdrawPolyCurrency] = useState<Exclude<KashCurrency, 'btc'>>('usd');
  const [withdrawBtcUnit, setWithdrawBtcUnit] = useState<'BTC' | 'USD'>('USD');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawBusy, setWithdrawBusy] = useState(false);

  // Send Money Flow (Draft persisted across exiting app!)
  const [showSendFlow, setShowSendFlow] = useState<boolean>(() => {
    if (requireFreshLogin) return false;
    const d = readKashSendDraft();
    return Boolean(d && (d.recipientUsername || d.amountInput || d.step > 1));
  });
  const [sendDraft, setSendDraft] = useState<KashSendDraft>(() => {
    if (!requireFreshLogin) {
      const saved = readKashSendDraft();
      if (saved) return saved;
    }
    return {
      step: 1,
      recipientUsername: '',
      recipientProfile: null,
      currencyCategory: 'ngn',
      selectedCurrency: 'ngn',
      amountInput: '',
      cryptoUnit: 'USD',
    };
  });
  const [usernameCheckState, setUsernameCheckState] = useState<
    'idle' | 'checking' | 'exists' | 'missing' | 'self'
  >('idle');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendBusy, setSendBusy] = useState(false);

  // Savings creation & early withdraw confirmation
  const [showNewSavingsModal, setShowNewSavingsModal] = useState(false);
  const [savCurrency, setSavCurrency] = useState<KashCurrency>('ngn');
  const [savAmount, setSavAmount] = useState('');
  const [savLabel, setSavLabel] = useState('');
  const [savReleaseStr, setSavReleaseStr] = useState<string>(() =>
    toDatetimeLocalValue(getSimulatedTime() + 2 * 3_600_000)
  );
  const [savError, setSavError] = useState<string | null>(null);
  const [savBusy, setSavBusy] = useState(false);
  const [addMorePot, setAddMorePot] = useState<KashSavingsPot | null>(null);
  const [addMoreAmount, setAddMoreAmount] = useState('');
  const [earlyWithdrawPot, setEarlyWithdrawPot] = useState<KashSavingsPot | null>(null);
  const [earlyWithdrawBusy, setEarlyWithdrawBusy] = useState(false);

  // Settings password change
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  // Sync live simulated time & BTCgo price
  useEffect(() => {
    const sync = () => {
      setLiveBtcPrice(getLiveBtcPrice());
      setNowSim(getSimulatedTime());
    };
    sync();
    const id = window.setInterval(sync, 2500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (systemTime) setNowSim(systemTime.getTime());
  }, [systemTime]);

  // Listen to profile session updates in native mode
  useEffect(() => {
    if (requireFreshLogin) return;
    const syncSession = () => {
      setSessionUsername(getStoredKashUsername());
      const p = readStoredKashProfile();
      if (p) setProfile(p);
      else setProfile(null);
    };
    window.addEventListener(KASH_PROFILE_EVENT, syncSession);
    return () => window.removeEventListener(KASH_PROFILE_EVENT, syncSession);
  }, [requireFreshLogin]);

  // Live Firestore profile + transactions subscription
  useEffect(() => {
    if (!sessionUsername) return;
    const unsubProfile = subscribeToKashProfile(sessionUsername, (next) => {
      if (next) {
        setProfile(next);
        if (!requireFreshLogin) {
          saveStoredKashSession(next);
        }
      }
    });
    const unsubTx = subscribeToKashTransactions(sessionUsername, (txs) => {
      setTransactions(txs);
    });
    const unsubMail = requireFreshLogin
      ? subscribeToIncomingKashEmails(sessionUsername)
      : () => {};
    void processMaturedKashSavings(getSimulatedTime());
    return () => {
      unsubProfile();
      unsubTx();
      unsubMail();
    };
  }, [sessionUsername, requireFreshLogin]);

  // Persist active Send Money draft so mistakenly exiting returns user right back to their details
  useEffect(() => {
    if (requireFreshLogin) return;
    if (showSendFlow) {
      saveKashSendDraft(sendDraft);
    }
  }, [sendDraft, showSendFlow, requireFreshLogin]);

  // Live username check in Send Money Step 1
  useEffect(() => {
    if (!showSendFlow || sendDraft.step !== 1) return;
    const norm = normalizeKashUsername(sendDraft.recipientUsername);
    if (!norm || norm.length < 2) {
      setUsernameCheckState('idle');
      return;
    }
    if (profile && norm === profile.username) {
      setUsernameCheckState('self');
      return;
    }
    let cancelled = false;
    setUsernameCheckState('checking');
    const timer = window.setTimeout(async () => {
      const found = await findKashUserByUsername(norm);
      if (cancelled) return;
      if (found) {
        setUsernameCheckState('exists');
        setSendDraft((prev) => ({
          ...prev,
          recipientProfile: {
            username: found.username,
            fullName: found.fullName,
            avatarDataUrl: found.avatarDataUrl || null,
            email: found.email,
          },
        }));
      } else {
        setUsernameCheckState('missing');
        setSendDraft((prev) => ({ ...prev, recipientProfile: null }));
      }
    }, 320);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sendDraft.recipientUsername, sendDraft.step, showSendFlow, profile]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    onTriggerNotification?.('KASH', msg);
    window.setTimeout(() => setToastMsg(null), 2600);
  };

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    showToast(`${label} copied`);
    window.setTimeout(() => setCopiedField(null), 1500);
  };

  const playSuccessAnimation = (title: string, subtitle: string) => {
    setSuccessAnim({ phase: 'spinner', title, subtitle });
    window.setTimeout(() => {
      setSuccessAnim({ phase: 'done', title, subtitle });
    }, 780);
  };

  // =========================================================================
  // AUTH HANDLERS
  // =========================================================================

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    const res = await loginKashAccount({
      identifier: authIdentifier,
      password: authPassword,
      persistSession: !requireFreshLogin,
    });
    setAuthBusy(false);
    if (!res.ok || !res.profile) {
      setAuthError(res.error || 'Could not sign in.');
      return;
    }
    setProfile(res.profile);
    setSessionUsername(res.profile.username);
    setAuthPassword('');
    addLog?.(`KASH: Signed in as @${res.profile.username}`);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    const res = await registerKashAccount({
      firstName: regFirstName,
      surname: regSurname,
      dob: regDob,
      username: regUsername,
      email: regEmail,
      password: regPassword,
      confirmPassword: regConfirmPassword,
      persistSession: !requireFreshLogin,
    });
    setAuthBusy(false);
    if (!res.ok || !res.profile) {
      setAuthError(res.error || 'Registration failed.');
      return;
    }
    setProfile(res.profile);
    setSessionUsername(res.profile.username);
    addLog?.(`KASH: Created account @${res.profile.username}`);
    showToast('Welcome to KASH! Your accounts are ready.');
  };

  const handleLogout = () => {
    if (!requireFreshLogin) {
      clearStoredKashSession();
    }
    setProfile(null);
    setSessionUsername(null);
    setTransactions([]);
    setShowSendFlow(false);
    setShowProfileSheet(false);
    setActiveTab('home');
    setAuthMode('login');
  };

  const handleAvatarPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 260, 0.72);
      const res = await updateKashAvatar(profile.username, dataUrl);
      if (res.ok) {
        setProfile((prev) => (prev ? { ...prev, avatarDataUrl: dataUrl } : prev));
        showToast('Profile picture updated!');
      } else {
        showToast(res.error || 'Could not update photo.');
      }
    } catch {
      showToast('Failed to process image.');
    }
  };

  // =========================================================================
  // WITHDRAW HANDLER
  // =========================================================================

  const handleExecuteWithdraw = async () => {
    if (!profile || !withdrawDest) return;
    setWithdrawError(null);
    const raw = parseFloat(withdrawAmount);
    if (!Number.isFinite(raw) || raw <= 0) {
      setWithdrawError('Enter a valid amount greater than 0.');
      return;
    }

    if (withdrawDest === 'monipay') {
      if (raw > (profile.balances.ngn || 0) + 0.001) {
        setWithdrawError('Amount cannot exceed your Naira balance.');
        return;
      }
      setWithdrawBusy(true);
      const res = await withdrawKashToMonipay(profile.username, raw);
      setWithdrawBusy(false);
      if (!res.ok) {
        setWithdrawError(res.error || 'Withdrawal failed.');
        return;
      }
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      setWithdrawDest(null);
      playSuccessAnimation('Money withdrawn to Monipay successfully', formatKashMoney(raw, 'ngn'));
      addLog?.(`KASH: Withdrew ${formatKashMoney(raw, 'ngn')} to MoniPay`);
      return;
    }

    if (withdrawDest === 'polynational') {
      const avail = profile.balances[withdrawPolyCurrency] || 0;
      if (raw > avail + 0.001) {
        setWithdrawError(`Amount cannot exceed your ${withdrawPolyCurrency.toUpperCase()} balance.`);
        return;
      }
      setWithdrawBusy(true);
      const res = await withdrawKashToPolynational(profile.username, withdrawPolyCurrency, raw);
      setWithdrawBusy(false);
      if (!res.ok) {
        setWithdrawError(res.error || 'Withdrawal failed.');
        return;
      }
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      setWithdrawDest(null);
      playSuccessAnimation(
        'Money withdrawn to Polynational successfully',
        formatKashMoney(raw, withdrawPolyCurrency)
      );
      addLog?.(`KASH: Withdrew ${formatKashMoney(raw, withdrawPolyCurrency)} to Polynational`);
      return;
    }

    if (withdrawDest === 'btcgo') {
      const btcAmt = withdrawBtcUnit === 'BTC' ? raw : raw / liveBtcPrice;
      const availBtc = profile.balances.btc || 0;
      if (btcAmt > availBtc + 1e-10) {
        setWithdrawError(`Insufficient BTC balance. Available: ${availBtc.toFixed(8)} BTC`);
        return;
      }
      setWithdrawBusy(true);
      const res = await withdrawKashToBtcgo(profile.username, btcAmt, liveBtcPrice);
      setWithdrawBusy(false);
      if (!res.ok) {
        setWithdrawError(res.error || 'Withdrawal failed.');
        return;
      }
      setShowWithdrawModal(false);
      setWithdrawAmount('');
      setWithdrawDest(null);
      playSuccessAnimation(
        'Money withdrawn to BTCgo successfully',
        `${btcAmt.toFixed(8)} BTC`
      );
      addLog?.(`KASH: Withdrew ${btcAmt.toFixed(8)} BTC to BTCgo`);
    }
  };

  // =========================================================================
  // SEND MONEY HANDLER (KASH -> KASH)
  // =========================================================================

  const openSendFlowWithBeneficiary = (username: string, fullName?: string, avatarDataUrl?: string | null) => {
    setSendError(null);
    setSendDraft({
      step: fullName ? 2 : 1,
      recipientUsername: username,
      recipientProfile: fullName
        ? { username, fullName, avatarDataUrl: avatarDataUrl || null, email: '' }
        : null,
      currencyCategory: selectedCurrency === 'ngn' ? 'ngn' : selectedCurrency === 'btc' ? 'btc' : 'intl',
      selectedCurrency,
      amountInput: '',
      cryptoUnit: 'USD',
    });
    setShowSendFlow(true);
  };

  const handleConfirmSend = async () => {
    if (!profile || !sendDraft.recipientProfile) return;
    setSendError(null);
    const raw = parseFloat(sendDraft.amountInput);
    if (!Number.isFinite(raw) || raw <= 0) {
      setSendError('Enter a valid amount greater than 0.');
      return;
    }

    const cur = sendDraft.selectedCurrency;
    const isCrypto = cur === 'btc';
    const finalAmt = isCrypto
      ? sendDraft.cryptoUnit === 'BTC'
        ? raw
        : raw / liveBtcPrice
      : raw;
    const usdEq = isCrypto
      ? sendDraft.cryptoUnit === 'USD'
        ? raw
        : raw * liveBtcPrice
      : undefined;

    const avail = profile.balances[cur] || 0;
    if (finalAmt > avail + (isCrypto ? 1e-10 : 0.001)) {
      setSendError(`Insufficient ${cur.toUpperCase()} balance (${formatKashMoney(avail, cur)} available).`);
      return;
    }

    setSendBusy(true);
    const res = await sendKashToKashUser({
      senderUsername: profile.username,
      recipientUsername: sendDraft.recipientProfile.username,
      currency: cur,
      amount: finalAmt,
      usdEquivalent: usdEq,
      btcPriceAtTx: isCrypto ? liveBtcPrice : undefined,
    });
    setSendBusy(false);

    if (!res.ok) {
      setSendError(res.error || 'Transfer failed.');
      return;
    }

    setShowSendFlow(false);
    clearKashSendDraft();
    setSendDraft({
      step: 1,
      recipientUsername: '',
      recipientProfile: null,
      currencyCategory: 'ngn',
      selectedCurrency: 'ngn',
      amountInput: '',
      cryptoUnit: 'USD',
    });
    playSuccessAnimation(
      'Money sent successfully',
      `${res.formattedAmount || formatKashMoney(finalAmt, cur)} to ${res.recipient?.fullName || 'recipient'}`
    );
    addLog?.(`KASH: Sent ${formatKashMoney(finalAmt, cur)} to @${res.recipient?.username}`);
  };

  // =========================================================================
  // SAVINGS HANDLERS
  // =========================================================================

  const handleCreateSavings = async () => {
    if (!profile) return;
    setSavError(null);
    const amt = parseFloat(savAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setSavError('Enter a valid amount to save.');
      return;
    }
    const releaseMs = new Date(savReleaseStr).getTime();
    if (!Number.isFinite(releaseMs) || releaseMs < getSimulatedTime() + 55 * 60 * 1000) {
      setSavError('Release date/time must be at least +1 hour from now.');
      return;
    }
    setSavBusy(true);
    const res = await createKashSavings({
      username: profile.username,
      currency: savCurrency,
      amount: amt,
      releaseAtMs: releaseMs,
      label: savLabel,
    });
    setSavBusy(false);
    if (!res.ok) {
      setSavError(res.error || 'Could not save funds.');
      return;
    }
    setShowNewSavingsModal(false);
    setSavAmount('');
    setSavLabel('');
    showToast(`${formatKashMoney(amt, savCurrency)} has been saved!`);
    addLog?.(`KASH Savings: Locked ${formatKashMoney(amt, savCurrency)}`);
  };

  const handleAddMoreSavings = async () => {
    if (!profile || !addMorePot) return;
    const amt = parseFloat(addMoreAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast('Enter a valid amount.');
      return;
    }
    const res = await addMoreToKashSavings({
      username: profile.username,
      potId: addMorePot.id,
      amount: amt,
    });
    if (!res.ok) {
      showToast(res.error || 'Could not add funds.');
      return;
    }
    showToast(`Added ${formatKashMoney(amt, addMorePot.currency)} to savings!`);
    setAddMorePot(null);
    setAddMoreAmount('');
  };

  const handleWithdrawSavingsClick = async (pot: KashSavingsPot) => {
    if (!profile) return;
    const currentNow = getSimulatedTime();
    if (currentNow < pot.releaseAtMs) {
      setEarlyWithdrawPot(pot);
      return;
    }
    const res = await withdrawKashSavings({ username: profile.username, potId: pot.id });
    if (res.ok) {
      playSuccessAnimation(
        'Savings released to main balance',
        formatKashMoney(pot.amount, pot.currency)
      );
    } else {
      showToast(res.error || 'Withdrawal failed.');
    }
  };

  const confirmEarlyWithdrawSavings = async () => {
    if (!profile || !earlyWithdrawPot) return;
    setEarlyWithdrawBusy(true);
    const res = await withdrawKashSavings({
      username: profile.username,
      potId: earlyWithdrawPot.id,
    });
    setEarlyWithdrawBusy(false);
    const pot = earlyWithdrawPot;
    setEarlyWithdrawPot(null);
    if (res.ok && res.payout !== undefined) {
      playSuccessAnimation(
        'Withdrawn to main balance',
        `${formatKashMoney(res.payout, pot.currency)} credited (15% fee deducted)`
      );
    } else {
      showToast(res.error || 'Failed to withdraw.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setPwMsg(null);
    setPwBusy(true);
    const res = await changeKashPassword({
      username: profile.username,
      currentPassword: pwCurrent,
      newPassword: pwNew,
      confirmPassword: pwConfirm,
    });
    setPwBusy(false);
    if (!res.ok) {
      setPwMsg({ ok: false, text: res.error || 'Failed to change password.' });
      return;
    }
    setPwCurrent('');
    setPwNew('');
    setPwConfirm('');
    setPwMsg({ ok: true, text: 'Password updated successfully.' });
  };

  // Subtle decorative backdrop layer for themed hero card
  const renderHeroDecor = () => {
    if (theme.decorStyle === 'stars') {
      return (
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(1.2px 1.2px at 18% 22%, #DCE6F5 100%, transparent), radial-gradient(1.5px 1.5px at 78% 18%, #F5D77A 100%, transparent), radial-gradient(1px 1px at 62% 72%, #FFFFFF 100%, transparent), radial-gradient(1.3px 1.3px at 34% 66%, #DCE6F5 100%, transparent), radial-gradient(1.2px 1.2px at 88% 58%, #F5D77A 100%, transparent)',
          }}
        />
      );
    }
    if (theme.decorStyle === 'aurora') {
      return (
        <div
          className="absolute -top-10 -right-10 w-44 h-44 rounded-full pointer-events-none blur-2xl opacity-45"
          style={{ background: 'linear-gradient(135deg, #52E3B1, #9875FF)' }}
        />
      );
    }
    if (theme.decorStyle === 'nebula') {
      return (
        <div
          className="absolute -top-8 -left-6 w-48 h-48 rounded-full pointer-events-none blur-2xl opacity-35"
          style={{ background: 'radial-gradient(circle, #E58BFF, #8755E8 55%, transparent 75%)' }}
        />
      );
    }
    if (theme.decorStyle === 'gold') {
      return (
        <div
          className="absolute top-0 inset-x-0 h-[1.5px] pointer-events-none opacity-70"
          style={{ background: `linear-gradient(90deg, transparent, ${theme.accentHex}, transparent)` }}
        />
      );
    }
    if (theme.decorStyle === 'neon') {
      return (
        <div
          className="absolute -bottom-10 -right-8 w-36 h-36 rounded-full pointer-events-none blur-2xl opacity-30"
          style={{ background: '#FF6B35' }}
        />
      );
    }
    if (theme.decorStyle === 'waves') {
      return (
        <div
          className="absolute -bottom-12 inset-x-0 h-28 rounded-t-[100%] pointer-events-none opacity-25"
          style={{ background: 'linear-gradient(180deg, #39C6C8, transparent)' }}
        />
      );
    }
    if (theme.decorStyle === 'horizon') {
      return (
        <div
          className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-56 h-24 rounded-full pointer-events-none blur-2xl opacity-35"
          style={{ background: '#D99735' }}
        />
      );
    }
    return null;
  };

  // =========================================================================
  // AUTH SCREEN (CREATE ACCOUNT / LOGIN)
  // =========================================================================
  if (!profile) {
    return (
      <div
        id="kash_auth_screen"
        className="w-full h-full flex flex-col overflow-hidden"
        style={{ background: theme.appBg, color: theme.textPrimary }}
      >
        <div
          className={`relative px-5 ${requireFreshLogin ? 'pt-5' : 'pt-12'} pb-4 shrink-0`}
          style={{ background: theme.heroBg, borderBottom: `1px solid ${theme.cardBorder}` }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-2xl flex items-center justify-center font-black text-base shadow-sm"
                style={{ background: theme.accentBg, color: theme.accentText }}
              >
                K
              </div>
              <div>
                <h1 className="text-lg font-black tracking-tight leading-none">KASH</h1>
                <p className="text-[10px] font-medium mt-0.5" style={{ color: theme.textSecondary }}>
                  {requireFreshLogin ? 'kash.com · Web Login' : 'Global Multi-Currency Cloud Wallet'}
                </p>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 opacity-60" />
          </div>

          <div
            className="p-1 rounded-2xl flex gap-1"
            style={{ background: theme.surfaceMuted }}
          >
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setAuthMode(m);
                  setAuthError(null);
                }}
                className="flex-1 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer"
                style={{
                  background: authMode === m ? theme.pillActiveBg : 'transparent',
                  color: authMode === m ? theme.pillActiveText : theme.pillInactiveText,
                }}
              >
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={authMode === 'login' ? handleLogin : handleRegister}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-3"
        >
          {authError && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-500/12 border border-rose-500/35 px-3 py-2 text-[11px] text-rose-500 font-semibold">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {authMode === 'login' ? (
            <>
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                  Username or Email
                </label>
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  value={authIdentifier}
                  onChange={(e) => setAuthIdentifier(e.target.value)}
                  placeholder="@username or you@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium outline-none"
                  style={{
                    background: theme.inputBg,
                    border: `1px solid ${theme.inputBorder}`,
                    color: theme.textPrimary,
                  }}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                  Password
                </label>
                <div className="relative">
                  <input
                    type={authShowPw ? 'text' : 'password'}
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl text-xs font-medium outline-none"
                    style={{
                      background: theme.inputBg,
                      border: `1px solid ${theme.inputBorder}`,
                      color: theme.textPrimary,
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setAuthShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 cursor-pointer"
                  >
                    {authShowPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 rounded-2xl text-xs font-extrabold tracking-wide shadow-sm transition active:scale-[0.98] disabled:opacity-60 cursor-pointer mt-2"
                style={{ background: theme.accentBg, color: theme.accentText }}
              >
                {authBusy ? 'Signing In...' : 'Sign In to KASH'}
              </button>
              <p className="text-[10px] text-center pt-1" style={{ color: theme.textSecondary }}>
                {requireFreshLogin
                  ? 'Safari web sessions always ask you to sign in for security.'
                  : 'Your KASH account syncs to cloud and stays logged in across devices.'}
              </p>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={regFirstName}
                    onChange={(e) => setRegFirstName(e.target.value)}
                    placeholder="First name"
                    className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                    style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                    Surname
                  </label>
                  <input
                    type="text"
                    required
                    value={regSurname}
                    onChange={(e) => setRegSurname(e.target.value)}
                    placeholder="Surname"
                    className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                    style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                    DOB (dd/mm/yyyy)
                  </label>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    value={regDob}
                    onChange={(e) => setRegDob(formatDobInput(e.target.value))}
                    placeholder="dd/mm/yyyy"
                    maxLength={10}
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-mono outline-none"
                    style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    autoCapitalize="none"
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value.replace(/\s+/g, ''))}
                    placeholder="yourhandle"
                    className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                    style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoCapitalize="none"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                  style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                  Password
                </label>
                <input
                  type={authShowPw ? 'text' : 'password'}
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                  style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider block mb-1" style={{ color: theme.textSecondary }}>
                  Confirm Password
                </label>
                <input
                  type={authShowPw ? 'text' : 'password'}
                  required
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                  style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 rounded-2xl text-xs font-extrabold tracking-wide shadow-sm transition active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                style={{ background: theme.accentBg, color: theme.accentText }}
              >
                {authBusy ? 'Creating Account...' : 'Create KASH Account'}
              </button>
              <p className="text-[9.5px] text-center pb-4" style={{ color: theme.textSecondary }}>
                Assigns your 10-digit Naira account, International email, & 62-char bc1p BTC address. All balances start at 0.
              </p>
            </>
          )}
        </form>
      </div>
    );
  }

  // =========================================================================
  // LOGGED-IN APP
  // =========================================================================
  const currentBal = Number(profile.balances?.[selectedCurrency] ?? 0);
  const beneficiaries = Array.isArray(profile.beneficiaries) ? profile.beneficiaries : [];
  const activeSavings = (Array.isArray(profile.savings) ? profile.savings : []).filter(
    (s) => s.status === 'active'
  );

  const balanceDisplay = hideBalance
    ? '••••••'
    : selectedCurrency === 'btc'
      ? `${currentBal.toFixed(6)}`
      : formatKashMoney(currentBal, selectedCurrency);

  return (
    <div
      id="kash_app_root"
      className="relative w-full h-full flex flex-col overflow-hidden"
      style={{ background: theme.appBg, color: theme.textPrimary }}
    >
      <input
        ref={avatarFileRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarPick}
        className="hidden"
      />

      {/* Main Scrollable Viewport */}
      <div className={`flex-1 overflow-y-auto ${requireFreshLogin ? 'pt-3' : 'pt-11'} pb-20`}>
        {activeTab === 'home' && (
          <div className="px-3.5 space-y-5">
            {/* Hero Balance Card matching reference screenshot */}
            <div
              className="relative rounded-[28px] p-5 overflow-hidden shadow-xs"
              style={{
                background: theme.heroBg,
                border: `1px solid ${theme.heroBorder}`,
              }}
            >
              {renderHeroDecor()}

              {/* Top row: analytics/savings icon & circular user profile pic */}
              <div className="relative flex items-center justify-between mb-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('savings')}
                  className="w-9 h-9 rounded-full flex items-center justify-center transition hover:opacity-80 cursor-pointer"
                  style={{ background: theme.accentSoft, color: theme.textPrimary }}
                  aria-label="Savings"
                >
                  <BarChart3 className="w-4.5 h-4.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowProfileSheet(true)}
                  className="flex items-center gap-2 cursor-pointer"
                  aria-label="Open profile and account details"
                >
                  <div className="text-right hidden xs:block">
                    <p className="text-[10.5px] font-bold leading-none">{profile.firstName}</p>
                    <p className="text-[9px] mt-0.5" style={{ color: theme.textSecondary }}>
                      @{profile.username}
                    </p>
                  </div>
                  <AvatarBubble
                    name={profile.fullName}
                    src={profile.avatarDataUrl}
                    size={38}
                    theme={theme}
                  />
                </button>
              </div>

              {/* Giant Bold Balance Display */}
              <div className="relative text-center space-y-1 mb-6">
                <div className="flex items-center justify-center gap-2">
                  <h2
                    className="text-[31px] font-black tracking-tight tabular-nums leading-none"
                    style={{ color: theme.textPrimary }}
                  >
                    {balanceDisplay}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setHideBalance((v) => !v)}
                    className="opacity-50 hover:opacity-100 cursor-pointer"
                    aria-label="Toggle balance visibility"
                  >
                    {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] font-medium" style={{ color: theme.textSecondary }}>
                  {selectedCurrency === 'btc'
                    ? `BTC ≈ $${(currentBal * liveBtcPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : `total ${selectedCurrency.toUpperCase()} balance`}
                </p>
              </div>

              {/* Currency Switcher Row (NGN, USD, EUR, GBP, BTC) */}
              <div className="relative flex items-center justify-center gap-1.5 flex-wrap">
                {CURRENCIES.map((c) => {
                  const active = selectedCurrency === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCurrency(c.id)}
                      className="px-3.5 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer"
                      style={{
                        background: active ? theme.pillActiveBg : 'transparent',
                        color: active ? theme.pillActiveText : theme.pillInactiveText,
                      }}
                    >
                      {c.short}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Send & Withdraw Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5 px-1">
              <button
                id="kash_send_btn"
                type="button"
                onClick={() => setShowSendFlow(true)}
                className="py-3 rounded-2xl text-[12px] font-extrabold flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-xs cursor-pointer"
                style={{ background: theme.accentBg, color: theme.accentText }}
              >
                <Send className="w-3.5 h-3.5" />
                {readKashSendDraft()?.recipientUsername ? 'Resume Send' : 'Send'}
              </button>
              <button
                id="kash_withdraw_btn"
                type="button"
                onClick={() => {
                  setWithdrawError(null);
                  setWithdrawDest(null);
                  setWithdrawAmount('');
                  setShowWithdrawModal(true);
                }}
                className="py-3 rounded-2xl text-[12px] font-extrabold flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
                style={{
                  background: theme.surfaceMuted,
                  color: theme.textPrimary,
                  border: `1px solid ${theme.cardBorder}`,
                }}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" /> Withdraw
              </button>
            </div>

            {/* Send Funds / Beneficiaries Row (exact reference layout) */}
            <div className="space-y-3 px-1">
              <h3 className="text-[16px] font-extrabold tracking-tight">Send funds</h3>
              <div className="flex items-start gap-3 overflow-x-auto pb-1">
                {beneficiaries.slice(0, 4).map((b) => (
                  <button
                    key={b.username}
                    type="button"
                    onClick={() => openSendFlowWithBeneficiary(b.username, b.fullName, b.avatarDataUrl)}
                    className="flex flex-col items-center gap-1.5 shrink-0 w-14 cursor-pointer active:scale-95 transition"
                  >
                    <AvatarBubble name={b.fullName} src={b.avatarDataUrl} size={48} theme={theme} />
                    <span className="text-[10.5px] font-bold truncate w-full text-center">
                      {b.fullName.split(' ')[0]}
                    </span>
                  </button>
                ))}
                {beneficiaries.length === 0 && (
                  <div
                    className="flex-1 min-w-[160px] px-3 py-3 rounded-2xl text-[10.5px] font-medium flex items-center gap-2"
                    style={{ background: theme.surfaceMuted, color: theme.textSecondary }}
                  >
                    <Users className="w-4 h-4 shrink-0" />
                    <span>People you send money to appear here.</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowAllBeneficiaries(true)}
                  className="flex flex-col items-center gap-1.5 shrink-0 w-14 cursor-pointer active:scale-95 transition"
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center"
                    style={{
                      background: theme.accentSoft,
                      color: theme.textPrimary,
                      border: `1px solid ${theme.cardBorder}`,
                    }}
                  >
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-[10.5px] font-bold">More</span>
                </button>
              </div>
            </div>

            {/* Latest Transactions */}
            <div className="space-y-3 px-1">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-extrabold tracking-tight">Latest transactions</h3>
                <button
                  type="button"
                  onClick={() => setShowProfileSheet(true)}
                  className="text-[10.5px] font-bold cursor-pointer"
                  style={{ color: theme.textSecondary }}
                >
                  Account Details
                </button>
              </div>

              {transactions.length === 0 ? (
                <div
                  className="rounded-2xl p-5 text-center text-[11px]"
                  style={{ background: theme.surfaceMuted, color: theme.textSecondary }}
                >
                  No transactions yet. Receive funds via MoniPay, Polynational, BTCgo, or another KASH user.
                </div>
              ) : (
                <div className="space-y-2">
                  {transactions.slice(0, 12).map((tx) => {
                    const isIn = tx.direction === 'in';
                    return (
                      <button
                        key={tx.id}
                        type="button"
                        onClick={() => setSelectedTx(tx)}
                        className="w-full rounded-2xl p-3 flex items-center gap-3 text-left transition active:scale-[0.99] cursor-pointer"
                        style={{
                          background: theme.cardBg,
                          border: `1px solid ${theme.cardBorder}`,
                        }}
                      >
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            background: isIn ? 'rgba(16,185,129,0.14)' : theme.accentSoft,
                            color: isIn ? '#10B981' : theme.textPrimary,
                          }}
                        >
                          {isIn ? (
                            <ArrowDownLeft className="w-4.5 h-4.5" />
                          ) : (
                            <ArrowUpRight className="w-4.5 h-4.5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-bold truncate">{tx.counterpartyName}</p>
                          <p className="text-[10px] truncate" style={{ color: theme.textSecondary }}>
                            {tx.note || tx.channel}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className="text-[12px] font-extrabold tabular-nums"
                            style={{ color: isIn ? '#10B981' : theme.textPrimary }}
                          >
                            {isIn ? '+' : '-'}
                            {formatKashMoney(tx.amount, tx.currency)}
                          </p>
                          <p className="text-[9px]" style={{ color: theme.textSecondary }}>
                            {new Date(tx.createdAt).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                            })}{' '}
                            {new Date(tx.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SAVINGS TAB */}
        {activeTab === 'savings' && (
          <div className="px-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black tracking-tight">Savings</h2>
                <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                  Lock funds for +1 hour or longer. Early withdrawal has a 15% charge.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSavError(null);
                  setSavReleaseStr(toDatetimeLocalValue(getSimulatedTime() + 2 * 3_600_000));
                  setShowNewSavingsModal(true);
                }}
                className="px-3.5 py-2 rounded-xl text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shrink-0"
                style={{ background: theme.accentBg, color: theme.accentText }}
              >
                <Plus className="w-3.5 h-3.5" /> Save
              </button>
            </div>

            {activeSavings.length === 0 ? (
              <div
                className="rounded-3xl p-8 text-center space-y-3"
                style={{ background: theme.heroBg, border: `1px solid ${theme.heroBorder}` }}
              >
                <div
                  className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
                  style={{ background: theme.accentSoft }}
                >
                  <PiggyBank className="w-6 h-6" />
                </div>
                <p className="text-sm font-extrabold">No Active Savings</p>
                <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                  Create a locked savings goal and it will automatically release to your main balance when the date & time arrives.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeSavings.map((pot) => {
                  const isMatured = nowSim >= pot.releaseAtMs;
                  return (
                    <div
                      key={pot.id}
                      className="rounded-2xl p-4 space-y-3"
                      style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}` }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-bold" style={{ color: theme.textSecondary }}>
                            {pot.label}
                          </p>
                          <p className="text-xl font-black tabular-nums mt-0.5">
                            {formatKashMoney(pot.amount, pot.currency)}
                          </p>
                        </div>
                        <span
                          className="text-[10px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 shrink-0"
                          style={{
                            background: isMatured ? 'rgba(16,185,129,0.15)' : theme.accentSoft,
                            color: isMatured ? '#10B981' : theme.textPrimary,
                          }}
                        >
                          <Clock className="w-3 h-3" />
                          {formatCountdown(pot.releaseAtMs, nowSim)}
                        </span>
                      </div>

                      <p className="text-[10px]" style={{ color: theme.textSecondary }}>
                        Releases: {new Date(pot.releaseAtMs).toLocaleString([], {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAddMorePot(pot);
                            setAddMoreAmount('');
                          }}
                          className="py-2 rounded-xl text-[11px] font-bold cursor-pointer"
                          style={{ background: theme.accentSoft, color: theme.textPrimary }}
                        >
                          Add More
                        </button>
                        <button
                          type="button"
                          onClick={() => handleWithdrawSavingsClick(pot)}
                          className="py-2 rounded-xl text-[11px] font-bold cursor-pointer"
                          style={{ background: theme.accentBg, color: theme.accentText }}
                        >
                          {isMatured ? 'Release Now' : 'Withdraw'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="px-4 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black tracking-tight">Settings</h2>
              <button
                type="button"
                onClick={() => setShowProfileSheet(true)}
                className="text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                style={{ color: theme.textSecondary }}
              >
                <Wallet className="w-3.5 h-3.5" /> Accounts
              </button>
            </div>

            {/* Theme Picker (White, Black + 15 Exact Themes) */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" />
                <h3 className="text-sm font-extrabold">Themes</h3>
                <span className="text-[10px] font-semibold" style={{ color: theme.textSecondary }}>
                  ({KASH_THEMES.length} available)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {KASH_THEMES.map((t) => {
                  const selected = t.id === theme.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setProfile((prev) => (prev ? { ...prev, theme: t.id } : prev));
                        void updateKashTheme(profile.username, t.id);
                      }}
                      className="rounded-2xl p-2.5 text-left transition active:scale-[0.98] cursor-pointer"
                      style={{
                        background: theme.cardBg,
                        border: selected
                          ? `2px solid ${theme.accentHex}`
                          : `1px solid ${theme.cardBorder}`,
                      }}
                    >
                      <div
                        className="h-12 rounded-xl mb-2 relative overflow-hidden"
                        style={{ background: t.swatch }}
                      >
                        {selected && (
                          <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <p className="text-[11px] font-extrabold truncate">{t.name}</p>
                      <div className="flex items-center gap-1 mt-1">
                        {t.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-2.5 h-2.5 rounded-full border border-black/15"
                            style={{ background: hex }}
                          />
                        ))}
                        <span className="text-[9px] ml-auto" style={{ color: theme.textSecondary }}>
                          {t.tag}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Change Password */}
            <form
              onSubmit={handleChangePassword}
              className="rounded-2xl p-4 space-y-3"
              style={{ background: theme.cardBg, border: `1px solid ${theme.cardBorder}` }}
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4" />
                <h3 className="text-sm font-extrabold">Change Password</h3>
              </div>

              {pwMsg && (
                <p
                  className={`text-[11px] font-semibold ${
                    pwMsg.ok ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {pwMsg.text}
                </p>
              )}

              <input
                type="password"
                value={pwCurrent}
                onChange={(e) => setPwCurrent(e.target.value)}
                placeholder="Current password"
                className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
              />
              <input
                type="password"
                value={pwNew}
                onChange={(e) => setPwNew(e.target.value)}
                placeholder="New password (min. 6 chars)"
                className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
              />
              <input
                type="password"
                value={pwConfirm}
                onChange={(e) => setPwConfirm(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3 py-2.5 rounded-xl text-xs outline-none"
                style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
              />
              <button
                type="submit"
                disabled={pwBusy}
                className="w-full py-2.5 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                style={{ background: theme.accentBg, color: theme.accentText }}
              >
                {pwBusy ? 'Updating...' : 'Update Password'}
              </button>
            </form>

            {/* Log Out */}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 rounded-2xl text-xs font-extrabold text-rose-500 bg-rose-500/10 border border-rose-500/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Log Out
            </button>
          </div>
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <div
        className="absolute bottom-0 inset-x-0 px-4 pt-2 pb-4 flex items-center justify-around backdrop-blur-md"
        style={{ background: theme.navBg, borderTop: `1px solid ${theme.navBorder}` }}
      >
        {[
          { id: 'home' as const, label: 'Home', Icon: Home },
          { id: 'savings' as const, label: 'Savings', Icon: PiggyBank },
          { id: 'settings' as const, label: 'Settings', Icon: SettingsIcon },
        ].map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className="flex flex-col items-center gap-0.5 px-4 py-1 cursor-pointer transition"
              style={{ color: active ? theme.textPrimary : theme.textSecondary }}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 1.9} />
              <span className="text-[10px] font-bold">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="absolute top-12 inset-x-5 z-[110] px-4 py-2.5 rounded-2xl text-[11px] font-bold text-center shadow-lg"
            style={{ background: theme.accentBg, color: theme.accentText }}
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* PROFILE & ACCOUNT NUMBERS SHEET */}
      <AnimatePresence>
        {showProfileSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[90] bg-black/55 backdrop-blur-xs flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full max-h-[88%] overflow-y-auto rounded-t-[28px] p-5 space-y-4"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black">Profile & Accounts</h3>
                <button
                  type="button"
                  onClick={() => setShowProfileSheet(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.surfaceMuted }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col items-center gap-2 py-2">
                <AvatarBubble name={profile.fullName} src={profile.avatarDataUrl} size={76} theme={theme} />
                <button
                  type="button"
                  onClick={() => avatarFileRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{ background: theme.accentSoft, color: theme.textPrimary }}
                >
                  <Upload className="w-3.5 h-3.5" /> Change Photo
                </button>
                <div className="text-center">
                  <p className="text-base font-black">{profile.fullName}</p>
                  <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                    @{profile.username} · DOB {profile.dob}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {[
                  { label: 'Naira (NGN) Account Number', value: profile.accountNumber, note: 'Use in MoniPay' },
                  { label: 'International (USD / EUR / GBP)', value: profile.email, note: 'Use in Polynational' },
                  { label: 'Bitcoin (BTC) Address', value: profile.btcAddress, note: '62-char Taproot · Use in BTCgo' },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl p-3 flex items-center justify-between gap-2"
                    style={{ background: theme.surfaceMuted }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[9.5px] font-bold uppercase tracking-wider" style={{ color: theme.textSecondary }}>
                        {item.label}
                      </p>
                      <p className="text-[11.5px] font-mono font-bold break-all mt-0.5">{item.value}</p>
                      <p className="text-[9px] mt-0.5" style={{ color: theme.textSecondary }}>{item.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.label, item.value)}
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                      style={{ background: theme.accentBg, color: theme.accentText }}
                    >
                      {copiedField === item.label ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ALL BENEFICIARIES MODAL */}
      <AnimatePresence>
        {showAllBeneficiaries && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[90] bg-black/55 flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="w-full max-h-[82%] overflow-y-auto rounded-t-[28px] p-5 space-y-4"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black">All Beneficiaries</h3>
                <button
                  type="button"
                  onClick={() => setShowAllBeneficiaries(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.surfaceMuted }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {beneficiaries.length === 0 ? (
                <p className="text-xs text-center py-6" style={{ color: theme.textSecondary }}>
                  No beneficiaries yet. Send money to someone on KASH to save them here.
                </p>
              ) : (
                <div className="space-y-2">
                  {beneficiaries.map((b) => (
                    <button
                      key={b.username}
                      type="button"
                      onClick={() => {
                        setShowAllBeneficiaries(false);
                        openSendFlowWithBeneficiary(b.username, b.fullName, b.avatarDataUrl);
                      }}
                      className="w-full p-3 rounded-2xl flex items-center gap-3 text-left cursor-pointer"
                      style={{ background: theme.surfaceMuted }}
                    >
                      <AvatarBubble name={b.fullName} src={b.avatarDataUrl} size={42} theme={theme} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold truncate">{b.fullName}</p>
                        <p className="text-[10px]" style={{ color: theme.textSecondary }}>
                          @{b.username}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 opacity-50" />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WITHDRAW MODAL (MoniPay / Polynational / BTCgo) */}
      <AnimatePresence>
        {showWithdrawModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="w-full rounded-t-[28px] p-5 space-y-4"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {withdrawDest && (
                    <button
                      type="button"
                      onClick={() => {
                        setWithdrawDest(null);
                        setWithdrawError(null);
                        setWithdrawAmount('');
                      }}
                      className="cursor-pointer"
                    >
                      <ArrowLeft className="w-4.5 h-4.5" />
                    </button>
                  )}
                  <h3 className="text-base font-black">
                    {!withdrawDest
                      ? 'Withdraw Funds'
                      : withdrawDest === 'monipay'
                        ? 'Withdraw to MoniPay'
                        : withdrawDest === 'polynational'
                          ? 'Withdraw to Polynational'
                          : 'Withdraw to BTCgo'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.surfaceMuted }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!withdrawDest ? (
                <div className="space-y-2.5 pb-2">
                  {[
                    {
                      id: 'monipay' as const,
                      title: 'MoniPay',
                      sub: `Naira wallet · Avail: ${formatKashMoney(profile.balances.ngn, 'ngn')}`,
                      badge: '₦',
                    },
                    {
                      id: 'polynational' as const,
                      title: 'Polynational',
                      sub: 'USD, EUR, GBP & NGN accounts',
                      badge: '$',
                    },
                    {
                      id: 'btcgo' as const,
                      title: 'BTCgo',
                      sub: `Bitcoin wallet · Avail: ${(profile.balances.btc || 0).toFixed(6)} BTC`,
                      badge: '₿',
                    },
                  ].map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setWithdrawDest(d.id);
                        setWithdrawError(null);
                        setWithdrawAmount('');
                      }}
                      className="w-full p-3.5 rounded-2xl flex items-center gap-3 text-left transition active:scale-[0.98] cursor-pointer"
                      style={{ background: theme.surfaceMuted, border: `1px solid ${theme.cardBorder}` }}
                    >
                      <div
                        className="w-10 h-10 rounded-xl font-black text-base flex items-center justify-center shrink-0"
                        style={{ background: theme.accentBg, color: theme.accentText }}
                      >
                        {d.badge}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-extrabold">{d.title}</p>
                        <p className="text-[10px] truncate" style={{ color: theme.textSecondary }}>
                          {d.sub}
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 opacity-50" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3.5 pb-2">
                  {withdrawDest === 'polynational' && (
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['usd', 'eur', 'gbp', 'ngn'] as const).map((cur) => (
                        <button
                          key={cur}
                          type="button"
                          onClick={() => setWithdrawPolyCurrency(cur)}
                          className="py-2 rounded-xl text-[11px] font-bold uppercase cursor-pointer"
                          style={{
                            background: withdrawPolyCurrency === cur ? theme.pillActiveBg : theme.surfaceMuted,
                            color: withdrawPolyCurrency === cur ? theme.pillActiveText : theme.textPrimary,
                          }}
                        >
                          {cur}
                        </button>
                      ))}
                    </div>
                  )}

                  {withdrawDest === 'btcgo' && (
                    <div className="flex gap-1.5">
                      {(['USD', 'BTC'] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setWithdrawBtcUnit(u)}
                          className="flex-1 py-2 rounded-xl text-[11px] font-bold cursor-pointer"
                          style={{
                            background: withdrawBtcUnit === u ? theme.pillActiveBg : theme.surfaceMuted,
                            color: withdrawBtcUnit === u ? theme.pillActiveText : theme.textPrimary,
                          }}
                        >
                          Enter in {u}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px]">
                    <span style={{ color: theme.textSecondary }}>Available</span>
                    <span className="font-extrabold tabular-nums">
                      {withdrawDest === 'monipay'
                        ? formatKashMoney(profile.balances.ngn, 'ngn')
                        : withdrawDest === 'polynational'
                          ? formatKashMoney(profile.balances[withdrawPolyCurrency], withdrawPolyCurrency)
                          : `${(profile.balances.btc || 0).toFixed(8)} BTC ($${((profile.balances.btc || 0) * liveBtcPrice).toFixed(2)})`}
                    </span>
                  </div>

                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={withdrawAmount}
                    onChange={(e) => {
                      setWithdrawAmount(e.target.value);
                      setWithdrawError(null);
                    }}
                    placeholder="0.00"
                    className="w-full px-4 py-3 rounded-2xl text-lg font-black tabular-nums outline-none"
                    style={{
                      background: theme.inputBg,
                      border: `1px solid ${theme.inputBorder}`,
                      color: theme.textPrimary,
                    }}
                  />

                  {withdrawDest === 'btcgo' && parseFloat(withdrawAmount) > 0 && (
                    <p className="text-[10.5px] font-mono" style={{ color: theme.textSecondary }}>
                      {withdrawBtcUnit === 'USD'
                        ? `≈ ${(parseFloat(withdrawAmount) / liveBtcPrice).toFixed(8)} BTC`
                        : `≈ $${(parseFloat(withdrawAmount) * liveBtcPrice).toFixed(2)} USD`}{' '}
                      (Rate: ${liveBtcPrice.toLocaleString('en-US', { maximumFractionDigits: 2 })})
                    </p>
                  )}

                  {withdrawError && (
                    <p className="text-[11px] font-bold text-rose-500">{withdrawError}</p>
                  )}

                  <button
                    type="button"
                    disabled={withdrawBusy}
                    onClick={handleExecuteWithdraw}
                    className="w-full py-3.5 rounded-2xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    style={{ background: theme.accentBg, color: theme.accentText }}
                  >
                    {withdrawBusy ? 'Processing...' : 'Withdraw'}
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SEND MONEY FLOW (DRAFT PERSISTED ACROSS APP EXIT) */}
      <AnimatePresence>
        {showSendFlow && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="absolute inset-0 z-[92] flex flex-col"
            style={{ background: theme.appBg, color: theme.textPrimary }}
          >
            <div
              className={`px-4 ${requireFreshLogin ? 'pt-4' : 'pt-12'} pb-3 flex items-center justify-between shrink-0`}
              style={{ borderBottom: `1px solid ${theme.cardBorder}` }}
            >
              <button
                type="button"
                onClick={() => {
                  if (sendDraft.step > 1) {
                    setSendDraft((prev) => ({ ...prev, step: (prev.step - 1) as 1 | 2 | 3 }));
                  } else {
                    setShowSendFlow(false);
                  }
                }}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: theme.surfaceMuted }}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h3 className="text-sm font-black">Send Money · Step {sendDraft.step}/3</h3>
              <button
                type="button"
                onClick={() => {
                  clearKashSendDraft();
                  setSendDraft({
                    step: 1,
                    recipientUsername: '',
                    recipientProfile: null,
                    currencyCategory: 'ngn',
                    selectedCurrency: 'ngn',
                    amountInput: '',
                    cryptoUnit: 'USD',
                  });
                  setShowSendFlow(false);
                }}
                className="text-[11px] font-bold text-rose-500 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {sendDraft.step === 1 && (
                <>
                  <div className="space-y-1">
                    <h4 className="text-lg font-black">Who are you sending to?</h4>
                    <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                      Enter the recipient’s KASH username. Your progress stays saved even if you exit.
                    </p>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      autoCapitalize="none"
                      value={sendDraft.recipientUsername}
                      onChange={(e) => {
                        setSendError(null);
                        setSendDraft((prev) => ({
                          ...prev,
                          recipientUsername: e.target.value.replace(/\s+/g, ''),
                        }));
                      }}
                      placeholder="Enter username"
                      className="w-full pl-4 pr-11 py-3.5 rounded-2xl text-sm font-bold outline-none"
                      style={{
                        background: theme.inputBg,
                        border: `1.5px solid ${
                          usernameCheckState === 'exists'
                            ? '#10B981'
                            : usernameCheckState === 'missing' || usernameCheckState === 'self'
                              ? '#EF4444'
                              : theme.inputBorder
                        }`,
                        color: theme.textPrimary,
                      }}
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                      {usernameCheckState === 'exists' && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      )}
                      {(usernameCheckState === 'missing' || usernameCheckState === 'self') && (
                        <XCircle className="w-5 h-5 text-rose-500" />
                      )}
                    </div>
                  </div>

                  {usernameCheckState === 'missing' && (
                    <p className="text-xs font-bold text-rose-500">username doesn&apos;t exist</p>
                  )}
                  {usernameCheckState === 'self' && (
                    <p className="text-xs font-bold text-rose-500">You cannot send money to yourself.</p>
                  )}
                  {usernameCheckState === 'exists' && sendDraft.recipientProfile && (
                    <p className="text-xs font-bold text-emerald-500">
                      Found: {sendDraft.recipientProfile.fullName}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={usernameCheckState !== 'exists' || !sendDraft.recipientProfile}
                    onClick={() => setSendDraft((prev) => ({ ...prev, step: 2 }))}
                    className="w-full py-3.5 rounded-2xl text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                    style={{ background: theme.accentBg, color: theme.accentText }}
                  >
                    Next
                  </button>
                </>
              )}

              {sendDraft.step === 2 && sendDraft.recipientProfile && (
                <div className="space-y-6 text-center pt-4">
                  <div className="flex flex-col items-center gap-3">
                    <AvatarBubble
                      name={sendDraft.recipientProfile.fullName}
                      src={sendDraft.recipientProfile.avatarDataUrl}
                      size={88}
                      theme={theme}
                    />
                    <div>
                      <h4 className="text-xl font-black">{sendDraft.recipientProfile.fullName}</h4>
                      <p className="text-xs font-semibold mt-0.5" style={{ color: theme.textSecondary }}>
                        @{sendDraft.recipientProfile.username}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-500">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified KASH User
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSendDraft((prev) => ({ ...prev, step: 3 }))}
                    className="w-full py-3.5 rounded-2xl text-xs font-extrabold cursor-pointer"
                    style={{ background: theme.accentBg, color: theme.accentText }}
                  >
                    Next
                  </button>
                </div>
              )}

              {sendDraft.step === 3 && sendDraft.recipientProfile && (
                <div className="space-y-4">
                  <div
                    className="p-3 rounded-2xl flex items-center gap-2.5"
                    style={{ background: theme.surfaceMuted }}
                  >
                    <AvatarBubble
                      name={sendDraft.recipientProfile.fullName}
                      src={sendDraft.recipientProfile.avatarDataUrl}
                      size={36}
                      theme={theme}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate">{sendDraft.recipientProfile.fullName}</p>
                      <p className="text-[10px]" style={{ color: theme.textSecondary }}>
                        @{sendDraft.recipientProfile.username}
                      </p>
                    </div>
                  </div>

                  {/* Category Select: Naira / International Currencies / Crypto */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'ngn' as const, label: 'Naira' },
                      { id: 'intl' as const, label: 'International' },
                      { id: 'btc' as const, label: 'Crypto' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setSendDraft((prev) => ({
                            ...prev,
                            currencyCategory: cat.id,
                            selectedCurrency: cat.id === 'ngn' ? 'ngn' : cat.id === 'btc' ? 'btc' : 'usd',
                          }))
                        }
                        className="py-2.5 rounded-xl text-[11px] font-bold cursor-pointer"
                        style={{
                          background: sendDraft.currencyCategory === cat.id ? theme.pillActiveBg : theme.surfaceMuted,
                          color: sendDraft.currencyCategory === cat.id ? theme.pillActiveText : theme.textPrimary,
                        }}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {sendDraft.currencyCategory === 'intl' && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['usd', 'eur', 'gbp'] as const).map((cur) => (
                        <button
                          key={cur}
                          type="button"
                          onClick={() => setSendDraft((prev) => ({ ...prev, selectedCurrency: cur }))}
                          className="py-2 rounded-xl text-[11px] font-bold uppercase cursor-pointer"
                          style={{
                            background: sendDraft.selectedCurrency === cur ? theme.accentSoft : 'transparent',
                            border: `1px solid ${theme.cardBorder}`,
                            color: theme.textPrimary,
                          }}
                        >
                          {cur}
                        </button>
                      ))}
                    </div>
                  )}

                  {sendDraft.currencyCategory === 'btc' && (
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['USD', 'BTC'] as const).map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setSendDraft((prev) => ({ ...prev, cryptoUnit: unit }))}
                          className="py-2 rounded-xl text-[11px] font-bold cursor-pointer"
                          style={{
                            background: sendDraft.cryptoUnit === unit ? theme.accentSoft : 'transparent',
                            border: `1px solid ${theme.cardBorder}`,
                            color: theme.textPrimary,
                          }}
                        >
                          Amount in {unit}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px]">
                    <span style={{ color: theme.textSecondary }}>Available</span>
                    <span className="font-bold tabular-nums">
                      {formatKashMoney(profile.balances[sendDraft.selectedCurrency] || 0, sendDraft.selectedCurrency)}
                    </span>
                  </div>

                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={sendDraft.amountInput}
                    onChange={(e) => {
                      setSendError(null);
                      setSendDraft((prev) => ({ ...prev, amountInput: e.target.value }));
                    }}
                    placeholder="0.00"
                    className="w-full px-4 py-3.5 rounded-2xl text-2xl font-black tabular-nums outline-none"
                    style={{
                      background: theme.inputBg,
                      border: `1px solid ${theme.inputBorder}`,
                      color: theme.textPrimary,
                    }}
                  />

                  {sendDraft.currencyCategory === 'btc' && parseFloat(sendDraft.amountInput) > 0 && (
                    <p className="text-[11px] font-mono" style={{ color: theme.textSecondary }}>
                      {sendDraft.cryptoUnit === 'USD'
                        ? `≈ ${(parseFloat(sendDraft.amountInput) / liveBtcPrice).toFixed(8)} BTC`
                        : `≈ $${(parseFloat(sendDraft.amountInput) * liveBtcPrice).toFixed(2)} USD`}{' '}
                      (BTCgo rate: ${liveBtcPrice.toLocaleString('en-US', { maximumFractionDigits: 2 })})
                    </p>
                  )}

                  {sendError && (
                    <p className="text-[11px] font-bold text-rose-500">{sendError}</p>
                  )}

                  <button
                    type="button"
                    disabled={sendBusy}
                    onClick={handleConfirmSend}
                    className="w-full py-3.5 rounded-2xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    style={{ background: theme.accentBg, color: theme.accentText }}
                  >
                    {sendBusy ? 'Sending...' : 'Next'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NEW SAVINGS MODAL */}
      <AnimatePresence>
        {showNewSavingsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[95] bg-black/60 flex items-end"
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="w-full rounded-t-[28px] p-5 space-y-3.5"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black">New Savings</h3>
                <button
                  type="button"
                  onClick={() => setShowNewSavingsModal(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.surfaceMuted }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-1.5 overflow-x-auto">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSavCurrency(c.id)}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase shrink-0 cursor-pointer"
                    style={{
                      background: savCurrency === c.id ? theme.pillActiveBg : theme.surfaceMuted,
                      color: savCurrency === c.id ? theme.pillActiveText : theme.textPrimary,
                    }}
                  >
                    {c.id}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={savLabel}
                onChange={(e) => setSavLabel(e.target.value)}
                placeholder="Goal name (optional, e.g. Rent)"
                className="w-full px-3.5 py-2.5 rounded-xl text-xs outline-none"
                style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
              />

              <div>
                <div className="flex justify-between text-[10.5px] mb-1">
                  <span style={{ color: theme.textSecondary }}>Amount to Save</span>
                  <span className="font-bold">Avail: {formatKashMoney(profile.balances[savCurrency] || 0, savCurrency)}</span>
                </div>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={savAmount}
                  onChange={(e) => setSavAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-black outline-none"
                  style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                />
              </div>

              <div>
                <label className="text-[10.5px] block mb-1" style={{ color: theme.textSecondary }}>
                  Release Date & Time (min. +1 hour from now)
                </label>
                <input
                  type="datetime-local"
                  value={savReleaseStr}
                  onChange={(e) => setSavReleaseStr(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs outline-none"
                  style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
                />
              </div>

              {savError && <p className="text-[11px] font-bold text-rose-500">{savError}</p>}

              <button
                type="button"
                disabled={savBusy}
                onClick={handleCreateSavings}
                className="w-full py-3 rounded-2xl text-xs font-extrabold cursor-pointer disabled:opacity-60"
                style={{ background: theme.accentBg, color: theme.accentText }}
              >
                {savBusy ? 'Saving...' : 'Next'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD MORE TO SAVINGS MODAL */}
      <AnimatePresence>
        {addMorePot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[96] bg-black/60 flex items-center justify-center p-5"
          >
            <div
              className="w-full rounded-3xl p-5 space-y-3"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <h4 className="text-base font-black">Add to {addMorePot.label}</h4>
              <p className="text-[11px]" style={{ color: theme.textSecondary }}>
                Available: {formatKashMoney(profile.balances[addMorePot.currency] || 0, addMorePot.currency)}
              </p>
              <input
                type="number"
                step="any"
                value={addMoreAmount}
                onChange={(e) => setAddMoreAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-black outline-none"
                style={{ background: theme.inputBg, border: `1px solid ${theme.inputBorder}`, color: theme.textPrimary }}
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAddMorePot(null)}
                  className="py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  style={{ background: theme.surfaceMuted }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddMoreSavings}
                  className="py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
                  style={{ background: theme.accentBg, color: theme.accentText }}
                >
                  Add Funds
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EARLY WITHDRAWAL 15% CHARGE CONFIRMATION */}
      <AnimatePresence>
        {earlyWithdrawPot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[98] bg-black/65 flex items-center justify-center p-5"
          >
            <div
              className="w-full rounded-3xl p-5 space-y-3.5"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <div className="flex items-center gap-2 text-amber-500">
                <AlertTriangle className="w-5 h-5" />
                <h4 className="text-base font-black">Early Withdrawal Charge</h4>
              </div>
              <p className="text-[11.5px] leading-relaxed" style={{ color: theme.textSecondary }}>
                This savings plan hasn&apos;t reached its release date yet. Withdrawing early deducts a{' '}
                <strong className="text-rose-500">15% charge</strong>.
              </p>
              <div className="rounded-2xl p-3 space-y-1.5 text-[11.5px]" style={{ background: theme.surfaceMuted }}>
                <div className="flex justify-between">
                  <span>Saved Amount</span>
                  <span className="font-bold">{formatKashMoney(earlyWithdrawPot.amount, earlyWithdrawPot.currency)}</span>
                </div>
                <div className="flex justify-between text-rose-500">
                  <span>15% Charge</span>
                  <span className="font-bold">
                    -{formatKashMoney(earlyWithdrawPot.amount * 0.15, earlyWithdrawPot.currency)}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-black/10 font-black">
                  <span>You Receive</span>
                  <span>{formatKashMoney(earlyWithdrawPot.amount * 0.85, earlyWithdrawPot.currency)}</span>
                </div>
              </div>
              <p className="text-[11px] font-semibold">Are you willing to continue?</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEarlyWithdrawPot(null)}
                  className="py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  style={{ background: theme.surfaceMuted }}
                >
                  Keep Saved
                </button>
                <button
                  type="button"
                  disabled={earlyWithdrawBusy}
                  onClick={confirmEarlyWithdrawSavings}
                  className="py-2.5 rounded-xl text-xs font-extrabold bg-rose-500 text-white cursor-pointer disabled:opacity-60"
                >
                  {earlyWithdrawBusy ? 'Processing...' : 'Yes, Withdraw'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TRANSACTION RECEIPT MODAL */}
      <AnimatePresence>
        {selectedTx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[96] bg-black/60 flex items-center justify-center p-5"
          >
            <div
              className="w-full rounded-3xl p-5 space-y-3"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <div className="flex items-center justify-between">
                <h4 className="text-base font-black">Transaction Receipt</h4>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ background: theme.surfaceMuted }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p
                className="text-2xl font-black text-center tabular-nums py-2"
                style={{ color: selectedTx.direction === 'in' ? '#10B981' : theme.textPrimary }}
              >
                {selectedTx.direction === 'in' ? '+' : '-'}
                {formatKashMoney(selectedTx.amount, selectedTx.currency)}
              </p>
              <div className="rounded-2xl p-3 space-y-2 text-[11px]" style={{ background: theme.surfaceMuted }}>
                <div className="flex justify-between">
                  <span style={{ color: theme.textSecondary }}>Party</span>
                  <span className="font-bold">{selectedTx.counterpartyName}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: theme.textSecondary }}>Channel</span>
                  <span className="font-bold">{selectedTx.channel}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: theme.textSecondary }}>Reference</span>
                  <span className="font-mono font-bold">{selectedTx.refId}</span>
                </div>
                {selectedTx.fee ? (
                  <div className="flex justify-between">
                    <span style={{ color: theme.textSecondary }}>Fee</span>
                    <span className="font-bold text-rose-500">
                      -{formatKashMoney(selectedTx.fee, selectedTx.currency)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span style={{ color: theme.textSecondary }}>Date</span>
                  <span className="font-bold">{new Date(selectedTx.createdAt).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SMOOTH CIRCLING -> BOUNCING THUMBS-UP ANIMATION */}
      <AnimatePresence>
        {successAnim && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-[130] bg-black/70 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-[290px] rounded-[28px] p-6 text-center space-y-4 shadow-2xl"
              style={{ background: theme.cardBg, color: theme.textPrimary }}
            >
              <div className="w-20 h-20 mx-auto relative flex items-center justify-center">
                {successAnim.phase === 'spinner' ? (
                  <motion.div
                    className="w-16 h-16 rounded-full border-4 border-emerald-500/20 border-t-emerald-500"
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 0.75, ease: 'linear' }}
                  />
                ) : (
                  <motion.div
                    initial={{ scale: 0.3, rotate: -18 }}
                    animate={{ scale: [0.3, 1.25, 0.94, 1.08, 1], rotate: [ -18, 8, -4, 0 ] }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    className="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/35"
                  >
                    <ThumbsUp className="w-10 h-10" strokeWidth={2.3} />
                  </motion.div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-sm font-black leading-snug">
                  {successAnim.phase === 'spinner' ? 'Processing...' : successAnim.title}
                </p>
                {successAnim.phase === 'done' && (
                  <p className="text-[11px] font-semibold" style={{ color: theme.textSecondary }}>
                    {successAnim.subtitle}
                  </p>
                )}
              </div>

              {successAnim.phase === 'done' && (
                <button
                  type="button"
                  onClick={() => setSuccessAnim(null)}
                  className="w-full py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer"
                  style={{ background: theme.accentBg, color: theme.accentText }}
                >
                  Done
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
