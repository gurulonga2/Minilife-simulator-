import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  Layers,
  MessageCircle,
  Menu,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Wallet,
  CreditCard,
  Building2,
  Check,
  CheckCircle2,
  Search,
  Globe,
  Users,
  ThumbsUp,
  Share2,
  Pencil,
  Trash2,
  Send,
  X,
  Image as ImageIcon,
  Music,
  Sparkles,
  Pause,
  Play,
  LogOut,
  Copy,
  RefreshCw,
  ArrowUpRight,
  Clock,
  Info,
  ShieldCheck,
  AlertCircle,
  UserPlus,
  BarChart3,
  Paperclip,
  FileText,
} from 'lucide-react';
import { useHardwareState } from '../lib/hardware';
import {
  registerSessionFile,
  openFileInFilesApp,
  formatFileSize,
} from '../lib/filesSession';
import {
  FacebookAccount,
  FacebookPage,
  FacebookPostMusicTrack,
  FacebookUserPost,
  FB_STATE_EVENT,
  getPostMediaKeys,
  readFacebookAccounts,
  saveFacebookUserPost,
  updateFacebookAccount,
} from '../lib/facebook';
import {
  getFacebookPageAvatar,
  getFacebookPostMedia,
  getFacebookProfilePicture,
  saveFacebookChatMedia,
  saveFacebookPostMedia,
} from '../lib/facebookDb';
import { FbMultiPhotoGrid } from './FbMultiPhotoGrid';
import {
  META_AUDIENCE_COUNTRIES,
  computeEstimatedAudienceRange,
  formatCompactAudience,
} from '../lib/metaAudienceCountries';
import {
  LinkedMoniPayCard,
  META_CLIENT_NICHES,
  META_SUITE_STATE_EVENT,
  META_VAT_RATE,
  MIN_META_DAILY_BUDGET_NGN,
  MetaAdGoal,
  MetaBankTransferSession,
  MetaBoostedAd,
  MetaClientNiche,
  MetaDurationMode,
  MetaGenderTarget,
  MetaInboxThread,
  MetaMessageMode,
  addMetaInboxMessage,
  chargeLinkedMoniPayCard,
  checkAndCompletePendingMetaTransfer,
  clearMetaBankTransferSession,
  createMetaBankTransferSession,
  createMetaBoostedAd,
  deleteMetaAd,
  deleteMetaInboxMessage,
  editMetaInboxMessage,
  estimateDailyImpressions,
  flushPendingTattooReplies,
  getMetaSuiteActiveAccount,
  getPostsForMetaAccount,
  getThreadPresenceLabel,
  isThreadInActiveBurst,
  markMetaInboxThreadRead,
  readLinkedMoniPayCard,
  readMetaAdBalance,
  readMetaAdsForAccount,
  readMetaBankTransferSession,
  readMetaInboxForAccount,
  setMetaSuiteAccountId,
  syncCloudThreadsIntoMetaInbox,
  unlinkMoniPayCard,
  updateMetaAdStatus,
  verifyAndLinkMoniPayCard,
} from '../lib/metaBusinessSuite';
import { subscribeCloudThreadsForAdvertiser } from '../lib/metaCloudAds';
import { INITIAL_SONGS } from '../data';
import { getSimulatedTime } from '../lib/time';
import {
  TOOLS_STATE_EVENT,
  ToolsChatAttachment,
  ToolsPendingDispatch,
  clearPendingToolDispatch,
  consumeToolUsageAfterDispatch,
  matchToolsWebsiteInText,
  readPendingToolDispatch,
} from '../lib/toolsCom';
import {
  ToolsMessengerAudioBubble,
  ToolsVideoEditBubble,
  ToolsWebsiteLinkPreviewBubble,
  ToolsWhatsAppVideoCallBubble,
} from './ToolsMessageBubbles';

interface MetaBusinessSuiteAppProps {
  systemTime: Date;
  onTriggerNotification?: (title: string, body: string, app?: string) => void;
  addLog?: (msg: string) => void;
  setActiveApp?: (id: string | null) => void;
}

type SuiteTab = 'home' | 'content' | 'inbox' | 'more';

const POST_BG_PRESETS: Array<{ id: string; label: string; gradient?: string }> = [
  { id: 'none', label: 'Plain' },
  { id: 'meta_blue', label: 'Meta Blue', gradient: 'linear-gradient(135deg, #1877F2 0%, #0A58CA 100%)' },
  { id: 'sunset', label: 'Sunset', gradient: 'linear-gradient(135deg, #F97316 0%, #EC4899 100%)' },
  { id: 'emerald', label: 'Emerald', gradient: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)' },
  { id: 'midnight', label: 'Midnight', gradient: 'linear-gradient(135deg, #1E1B4B 0%, #312E81 100%)' },
  { id: 'gold', label: 'Gold', gradient: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)' },
];

const CURATED_MUSIC_TRACKS: FacebookPostMusicTrack[] = [
  { id: 'mb_t1', title: 'Calm Down', artist: 'Rema', album: 'Rave & Roses', coverGradient: 'from-amber-500 to-rose-600', duration: 239 },
  { id: 'mb_t2', title: 'Essence', artist: 'Wizkid ft. Tems', album: 'Made in Lagos', coverGradient: 'from-emerald-500 to-teal-700', duration: 248 },
  { id: 'mb_t3', title: 'Last Last', artist: 'Burna Boy', album: 'Love, Damini', coverGradient: 'from-indigo-500 to-purple-700', duration: 172 },
  { id: 'mb_t4', title: 'Unavailable', artist: 'Davido ft. Musa Keys', album: 'Timeless', coverGradient: 'from-blue-500 to-cyan-600', duration: 169 },
  { id: 'mb_t5', title: 'Lonely At The Top', artist: 'Asake', album: 'Work of Art', coverGradient: 'from-zinc-700 to-zinc-900', duration: 157 },
];

function formatNgn(amount: number, decimals = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `NGN${safe.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function formatShortTime(ts: number, nowMs: number): string {
  const diffMin = Math.max(0, Math.floor((nowMs - ts) / 60_000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function loadPhoneMusicTracks(): FacebookPostMusicTrack[] {
  const tracks: FacebookPostMusicTrack[] = [];
  try {
    const raw = localStorage.getItem('ios_songs');
    const parsed = raw ? JSON.parse(raw) : INITIAL_SONGS;
    if (Array.isArray(parsed)) {
      for (const s of parsed) {
        if (!s || !s.title) continue;
        tracks.push({
          id: `ios_${s.id || s.title}`,
          title: String(s.title),
          artist: String(s.artist || 'Unknown Artist'),
          album: s.album ? String(s.album) : 'Music Library',
          coverGradient: String(s.coverColor || 'from-blue-500 to-indigo-600'),
          duration: Number(s.duration) || 210,
        });
      }
    }
  } catch {
    // ignore
  }
  const seen = new Set(tracks.map((t) => `${t.title.toLowerCase()}|${t.artist.toLowerCase()}`));
  for (const c of CURATED_MUSIC_TRACKS) {
    const key = `${c.title.toLowerCase()}|${c.artist.toLowerCase()}`;
    if (!seen.has(key)) {
      tracks.push(c);
      seen.add(key);
    }
  }
  return tracks;
}

const MetaLogoMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 28" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="metaSuiteGrad" x1="2" y1="14" x2="38" y2="14" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0082FB" />
        <stop offset="55%" stopColor="#0064E0" />
        <stop offset="100%" stopColor="#00A3FF" />
      </linearGradient>
    </defs>
    <path
      d="M11.6 4.5C7.1 4.5 3.5 9.1 3.5 14.7C3.5 19.7 6.5 23.5 10.6 23.5C14.1 23.5 16.7 20.6 19.9 15.2C23.1 9.8 25.5 7.4 28.4 7.4C31.2 7.4 33.4 10.1 33.4 14.3C33.4 18.2 31.3 20.8 28.6 20.8C26.2 20.8 24.4 18.8 22.3 15.2L20.1 18.7C22.6 22.1 25.3 23.8 28.9 23.8C33.5 23.8 36.8 19.7 36.8 14.3C36.8 8.6 33.1 4.5 28.5 4.5C24.8 4.5 22.1 7.3 19.1 12.2C16.3 7.5 14.4 4.5 11.6 4.5ZM10.8 20.5C8.3 20.5 6.6 18.1 6.6 14.6C6.6 10.6 8.8 7.5 11.5 7.5C13.6 7.5 15.3 9.7 17.5 13.7C14.8 18.3 13 20.5 10.8 20.5Z"
      fill="url(#metaSuiteGrad)"
    />
  </svg>
);

export const MetaBusinessSuiteApp: React.FC<MetaBusinessSuiteAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [refreshTick, setRefreshTick] = useState(0);
  const [activeTab, setActiveTab] = useState<SuiteTab>('home');

  // Account & Identity state
  const [allAccounts, setAllAccounts] = useState<FacebookAccount[]>(() => readFacebookAccounts());
  const [activeAccount, setActiveAccount] = useState<FacebookAccount | null>(() =>
    getMetaSuiteActiveAccount()
  );

  // Avatars & Post Media cache
  const [identityAvatarUrl, setIdentityAvatarUrl] = useState<string | null>(null);
  const [postMediaMap, setPostMediaMap] = useState<Record<string, string>>({});

  // Data derived from activeAccount
  const [adBalance, setAdBalance] = useState(0);
  const [ads, setAds] = useState<MetaBoostedAd[]>([]);
  const [posts, setPosts] = useState<FacebookUserPost[]>([]);
  const [inboxThreads, setInboxThreads] = useState<MetaInboxThread[]>([]);
  const [linkedCard, setLinkedCard] = useState<LinkedMoniPayCard | null>(() => readLinkedMoniPayCard());

  // Modals & Flows
  const [showIdentityPicker, setShowIdentityPicker] = useState(false);
  const [showAddBalance, setShowAddBalance] = useState(false);
  const [showComposer, setShowComposer] = useState(false);
  const [boostingPost, setBoostingPost] = useState<FacebookUserPost | null>(null);
  const [createdAdConfirmation, setCreatedAdConfirmation] = useState<MetaBoostedAd | null>(null);
  const [stayConnectedOnChat, setStayConnectedOnChat] = useState(true);
  const [viewingAdInsights, setViewingAdInsights] = useState<MetaBoostedAd | null>(null);

  // Add Balance Modal State
  const [balanceTab, setBalanceTab] = useState<'card' | 'transfer'>('card');
  const [topUpAmountStr, setTopUpAmountStr] = useState('15000');
  const [cardNumberInput, setCardNumberInput] = useState('');
  const [cardExpiryInput, setCardExpiryInput] = useState('');
  const [cardCvvInput, setCardCvvInput] = useState('');
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [balanceSuccess, setBalanceSuccess] = useState<string | null>(null);
  const [isChargingCard, setIsChargingCard] = useState(false);
  const [chargeSecondsLeft, setChargeSecondsLeft] = useState(0);
  const [bankSession, setBankSession] = useState<MetaBankTransferSession | null>(() =>
    readMetaBankTransferSession()
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Composer Modal State
  const [composerText, setComposerText] = useState('');
  const [composerBgId, setComposerBgId] = useState('none');
  const [composerPhotos, setComposerPhotos] = useState<
    Array<{ id: string; file: File; previewUrl: string }>
  >([]);
  const [composerMusic, setComposerMusic] = useState<FacebookPostMusicTrack | null>(null);
  const [showMusicPicker, setShowMusicPicker] = useState(false);
  const [musicSearch, setMusicSearch] = useState('');
  const [isPublishingPost, setIsPublishingPost] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Boost Post Wizard State
  const [boostGoal, setBoostGoal] = useState<MetaAdGoal>('followers');
  const [boostMessageMode, setBoostMessageMode] = useState<MetaMessageMode | null>(null);
  const [boostClientNiche, setBoostClientNiche] = useState<MetaClientNiche | null>(null);
  const [audienceName, setAudienceName] = useState('Advantage+ audience');
  const [presenceNow, setPresenceNow] = useState(() => Date.now());
  const [audienceCountry, setAudienceCountry] = useState('Nigeria');
  const [audienceMinAge, setAudienceMinAge] = useState(18);
  const [audienceMaxAge, setAudienceMaxAge] = useState(65);
  const [audienceGender, setAudienceGender] = useState<MetaGenderTarget>('all');
  const [showEditAudience, setShowEditAudience] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [dailyBudgetNGN, setDailyBudgetNGN] = useState(15000);
  const [editingBudgetInline, setEditingBudgetInline] = useState(false);
  const [budgetInputStr, setBudgetInputStr] = useState('15000');
  const [durationMode, setDurationMode] = useState<MetaDurationMode>('continuous');
  const [durationDays, setDurationDays] = useState(5);
  const [businessHoursOnly, setBusinessHoursOnly] = useState(false);
  const [boostError, setBoostError] = useState<string | null>(null);

  // Inbox Chat State
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatStagedPhotos, setChatStagedPhotos] = useState<
    Array<{ id: string; file: File; previewUrl: string }>
  >([]);
  const [isSendingChatMedia, setIsSendingChatMedia] = useState(false);
  const chatPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const chatFileInputRef = useRef<HTMLInputElement | null>(null);
  const { canShareRealFiles } = useHardwareState();
  const [activeMsgActionId, setActiveMsgActionId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [pendingToolDispatch, setPendingToolDispatchState] = useState<ToolsPendingDispatch | null>(() => {
    const p = readPendingToolDispatch();
    return p && (p.platform === 'Inbox' || p.platform === 'Messenger') ? p : null;
  });
  const [toolSelectedThreadIds, setToolSelectedThreadIds] = useState<string[]>([]);

  useEffect(() => {
    const syncTool = () => {
      const p = readPendingToolDispatch();
      if (p && (p.platform === 'Inbox' || p.platform === 'Messenger')) {
        setPendingToolDispatchState(p);
        setToolSelectedThreadIds([]);
        setActiveTab('inbox');
        setSelectedThreadId(null);
      } else {
        setPendingToolDispatchState(null);
      }
    };
    syncTool();
    window.addEventListener(TOOLS_STATE_EVENT, syncTool);
    return () => window.removeEventListener(TOOLS_STATE_EVENT, syncTool);
  }, []);

  // Sync state from localStorage events
  const reloadSuiteData = () => {
    const accounts = readFacebookAccounts();
    setAllAccounts(accounts);
    const active = getMetaSuiteActiveAccount();
    setActiveAccount(active);
    setLinkedCard(readLinkedMoniPayCard());
    setBankSession(readMetaBankTransferSession());
    if (active) {
      setAdBalance(readMetaAdBalance(active.id));
      setAds(readMetaAdsForAccount(active.id));
      setPosts(getPostsForMetaAccount(active));
      setInboxThreads(readMetaInboxForAccount(active.id));
    } else {
      setAdBalance(0);
      setAds([]);
      setPosts([]);
      setInboxThreads([]);
    }
  };

  useEffect(() => {
    reloadSuiteData();
  }, [refreshTick]);

  useEffect(() => {
    const handler = () => setRefreshTick((t) => t + 1);
    window.addEventListener(META_SUITE_STATE_EVENT, handler);
    window.addEventListener(FB_STATE_EVENT, handler);
    window.addEventListener('monipay_external_update', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener(META_SUITE_STATE_EVENT, handler);
      window.removeEventListener(FB_STATE_EVENT, handler);
      window.removeEventListener('monipay_external_update', handler);
      window.removeEventListener('storage', handler);
    };
  }, []);

  // Poll pending Tattoo client delayed replies every 1s so instant burst replies & typing indicators feel live
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setPresenceNow(now);
      flushPendingTattooReplies(now, getSimulatedTime());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to real-time Purely business cloud ad inquiries from other Facebook users
  useEffect(() => {
    if (!activeAccount?.id) return;
    const unsub = subscribeCloudThreadsForAdvertiser(activeAccount.id, (cloudThreads) => {
      syncCloudThreadsIntoMetaInbox(activeAccount.id, cloudThreads);
    });
    return () => unsub();
  }, [activeAccount?.id]);

  // Auto-poll pending MoniPay bank transfer ("Facebookads")
  useEffect(() => {
    if (!bankSession) return;
    const poll = () => {
      const done = checkAndCompletePendingMetaTransfer();
      if (done) {
        setBankSession(null);
        setBalanceSuccess(
          `Bank transfer received! ₦${done.creditedNGN.toLocaleString()} added to your Ad Balance.`
        );
        onTriggerNotification?.(
          'Meta Business Suite',
          `₦${done.creditedNGN.toLocaleString()} ad funds received via Facebookads transfer.`,
          'Meta Business'
        );
        addLog?.(`Meta Business Suite: Bank transfer ₦${done.creditedNGN.toLocaleString()} credited.`);
        reloadSuiteData();
      }
    };
    poll();
    const timer = window.setInterval(poll, 1200);
    return () => window.clearInterval(timer);
  }, [bankSession]);

  // Active Page derived
  const activePage: FacebookPage | null = useMemo(() => {
    if (!activeAccount || !activeAccount.activePageId) return null;
    return activeAccount.pages.find((p) => p.id === activeAccount.activePageId) || null;
  }, [activeAccount]);

  const identityName = activePage ? activePage.name : activeAccount?.fullName || 'Business Profile';
  const identityInitial = (identityName[0] || 'M').toUpperCase();

  // Load avatar for active Page or Profile
  useEffect(() => {
    let cancelled = false;
    async function loadAvatar() {
      if (!activeAccount) {
        setIdentityAvatarUrl(null);
        return;
      }
      const url = activePage
        ? await getFacebookPageAvatar(activePage.id)
        : await getFacebookProfilePicture(activeAccount.id);
      if (!cancelled) setIdentityAvatarUrl(url);
    }
    void loadAvatar();
    return () => {
      cancelled = true;
    };
  }, [activeAccount?.id, activePage?.id, refreshTick]);

  // Load post photos permanently stored in IndexedDB
  useEffect(() => {
    let cancelled = false;
    const keys = new Set<string>();
    posts.forEach((p) => {
      getPostMediaKeys(p).forEach((k) => keys.add(k));
    });
    ads.forEach((a) => {
      if (a.postMediaKey) keys.add(a.postMediaKey);
    });

    async function hydrate() {
      const missing = Array.from(keys).filter((k) => !postMediaMap[k]);
      if (missing.length === 0) return;
      const entries: Record<string, string> = {};
      for (const k of missing) {
        const data = await getFacebookPostMedia(k);
        if (data) entries[k] = data;
      }
      if (!cancelled && Object.keys(entries).length > 0) {
        setPostMediaMap((prev) => ({ ...prev, ...entries }));
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [posts, ads]);

  const unreadInboxTotal = useMemo(
    () => inboxThreads.reduce((acc, t) => acc + (t.unreadCount || 0), 0),
    [inboxThreads]
  );

  const selectedThread = useMemo(
    () => inboxThreads.find((t) => t.id === selectedThreadId) || null,
    [inboxThreads, selectedThreadId]
  );

  useEffect(() => {
    if (selectedThread && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedThread?.messages.length, selectedThreadId]);

  // Live audience estimation
  const liveAudienceEstimate = useMemo(
    () =>
      computeEstimatedAudienceRange({
        countryName: audienceCountry,
        minAge: audienceMinAge,
        maxAge: audienceMaxAge,
        gender: audienceGender,
      }),
    [audienceCountry, audienceMinAge, audienceMaxAge, audienceGender]
  );

  const liveDailyImpressions = useMemo(
    () => estimateDailyImpressions(dailyBudgetNGN, liveAudienceEstimate.baseSize),
    [dailyBudgetNGN, liveAudienceEstimate.baseSize]
  );

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return META_AUDIENCE_COUNTRIES;
    return META_AUDIENCE_COUNTRIES.filter((c) => c.name.toLowerCase().includes(q));
  }, [countrySearch]);

  const phoneTracks = useMemo(() => loadPhoneMusicTracks(), [showMusicPicker]);
  const filteredTracks = useMemo(() => {
    const q = musicSearch.trim().toLowerCase();
    if (!q) return phoneTracks;
    return phoneTracks.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    );
  }, [phoneTracks, musicSearch]);

  const copyText = (label: string, val: string) => {
    try {
      navigator.clipboard?.writeText(val);
    } catch {
      // ignore
    }
    setCopiedField(label);
    window.setTimeout(() => setCopiedField((prev) => (prev === label ? null : prev)), 1800);
  };

  // =========================================================================
  // HANDLERS
  // =========================================================================

  const handleSelectAccountLogin = (acc: FacebookAccount) => {
    if (acc.disabled) return;
    setMetaSuiteAccountId(acc.id);
    setActiveAccount(acc);
    setActiveTab('home');
    setRefreshTick((t) => t + 1);
    addLog?.(`Meta Business Suite: Signed in as ${acc.fullName}`);
  };

  const handleSwitchIdentityPage = (pageId: string | null) => {
    if (!activeAccount) return;
    updateFacebookAccount(activeAccount.id, (acc) => ({
      ...acc,
      activePageId: pageId,
    }));
    setShowIdentityPicker(false);
    setRefreshTick((t) => t + 1);
  };

  const handleOpenAddBalance = () => {
    setBalanceError(null);
    setBalanceSuccess(null);
    setShowAddBalance(true);
  };

  const handleLinkMoniPayCard = () => {
    setBalanceError(null);
    setBalanceSuccess(null);
    const res = verifyAndLinkMoniPayCard({
      cardNumber: cardNumberInput,
      expiry: cardExpiryInput,
      cvv: cardCvvInput,
    });
    if (!res.ok) {
      setBalanceError('error' in res ? res.error : 'Could not verify card.');
      return;
    }
    setLinkedCard(res.card);
    setCardNumberInput('');
    setCardExpiryInput('');
    setCardCvvInput('');
    setBalanceSuccess(`MoniPay card •••• ${res.card.last4} linked successfully!`);
    addLog?.(`Meta Business Suite: Linked MoniPay card •••• ${res.card.last4}`);
  };

  const handleChargeMoniPayCard = () => {
    if (!activeAccount || isChargingCard) return;
    setBalanceError(null);
    setBalanceSuccess(null);
    const amount = Number(topUpAmountStr.replace(/[^\d.]/g, ''));
    if (!Number.isFinite(amount) || amount < 500) {
      setBalanceError('Enter a valid amount (minimum ₦500).');
      return;
    }

    // 10-second processing spinner as requested
    setIsChargingCard(true);
    setChargeSecondsLeft(10);
    const countdown = window.setInterval(() => {
      setChargeSecondsLeft((s) => (s > 1 ? s - 1 : 0));
    }, 1000);

    window.setTimeout(() => {
      window.clearInterval(countdown);
      const res = chargeLinkedMoniPayCard(activeAccount.id, amount);
      setIsChargingCard(false);
      setChargeSecondsLeft(0);
      if (!res.ok) {
        setBalanceError('error' in res ? res.error : 'Card payment declined.');
        return;
      }
      setAdBalance(res.newAdBalance);
      setBalanceSuccess(
        `₦${Math.round(amount).toLocaleString()} added from MoniPay! New Ad Balance: ${formatNgn(res.newAdBalance)}`
      );
      onTriggerNotification?.(
        'MoniPay Debit',
        `₦${Math.round(amount).toLocaleString()} paid to Facebookads via MoniPay card.`,
        'MoniPay'
      );
      addLog?.(`Meta Business Suite: Funded ₦${Math.round(amount).toLocaleString()} via linked MoniPay card.`);
      reloadSuiteData();
    }, 10000);
  };

  const handleCreateBankTransfer = () => {
    if (!activeAccount) return;
    setBalanceError(null);
    setBalanceSuccess(null);
    const amount = Number(topUpAmountStr.replace(/[^\d.]/g, ''));
    if (!Number.isFinite(amount) || amount < 500) {
      setBalanceError('Enter a valid transfer amount (minimum ₦500).');
      return;
    }
    const sess = createMetaBankTransferSession(activeAccount.id, amount);
    setBankSession(sess);
  };

  const handleManualVerifyTransfer = () => {
    setBalanceError(null);
    const done = checkAndCompletePendingMetaTransfer();
    if (!done) {
      setBalanceError(
        'Transfer not detected yet. Open MoniPay, send the exact amount to the account number shown (verifies as Facebookads), then tap Verify again.'
      );
      return;
    }
    setBankSession(null);
    setBalanceSuccess(`Verified! ₦${done.creditedNGN.toLocaleString()} credited to your Ad Balance.`);
    onTriggerNotification?.(
      'Meta Business Suite',
      `₦${done.creditedNGN.toLocaleString()} ad balance added via Facebookads.`,
      'Meta Business'
    );
    reloadSuiteData();
  };

  const readFilesToPhotoItems = (
    files: FileList | null
  ): Promise<Array<{ id: string; file: File; previewUrl: string }>> => {
    if (!files || files.length === 0) return Promise.resolve([]);
    const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 12);
    return Promise.all(
      list.map(
        (file) =>
          new Promise<{ id: string; file: File; previewUrl: string }>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => {
              resolve({
                id: `mphoto_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                file,
                previewUrl: typeof reader.result === 'string' ? reader.result : '',
              });
            };
            reader.onerror = () => {
              resolve({
                id: `mphoto_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                file,
                previewUrl: '',
              });
            };
            reader.readAsDataURL(file);
          })
      )
    ).then((items) => items.filter((i) => Boolean(i.previewUrl)));
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const items = await readFilesToPhotoItems(e.target.files);
    e.target.value = '';
    if (items.length === 0) return;
    setComposerPhotos((prev) => [...prev, ...items].slice(0, 12));
    setComposerBgId('none');
  };

  const handleChatPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const items = await readFilesToPhotoItems(e.target.files);
    e.target.value = '';
    if (items.length === 0) return;
    setChatStagedPhotos((prev) => [...prev, ...items].slice(0, 12));
  };

  const handlePublishPost = async () => {
    if (!activeAccount || isPublishingPost) return;
    const text = composerText.trim();
    if (!text && composerPhotos.length === 0 && !composerMusic) return;

    setIsPublishingPost(true);
    try {
      const mediaKeys: string[] = [];
      const newlySavedMap: Record<string, string> = {};
      for (let i = 0; i < composerPhotos.length; i++) {
        const key = `${activeAccount.id}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
        const savedDataUrl = await saveFacebookPostMedia(key, composerPhotos[i].file);
        mediaKeys.push(key);
        newlySavedMap[key] = savedDataUrl;
      }
      if (Object.keys(newlySavedMap).length > 0) {
        setPostMediaMap((prev) => ({ ...prev, ...newlySavedMap }));
      }
      const mediaKey = mediaKeys[0];
      const preset = POST_BG_PRESETS.find((p) => p.id === composerBgId);
      const newPost: FacebookUserPost = {
        id: `fb_upost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        accountId: activeAccount.id,
        authorName: identityName,
        pageId: activePage?.id,
        text,
        bgGradient: mediaKeys.length === 0 ? preset?.gradient : undefined,
        mediaKey,
        ...(mediaKeys.length > 0 ? { mediaKeys } : {}),
        musicTrack: composerMusic || undefined,
        createdAt: getSimulatedTime(),
        likes: 0,
        likedByMe: false,
        comments: [],
        shares: 0,
      };
      saveFacebookUserPost(newPost);
      setComposerText('');
      setComposerBgId('none');
      setComposerPhotos([]);
      setComposerMusic(null);
      setShowComposer(false);
      setActiveTab('content');
      reloadSuiteData();
      onTriggerNotification?.(
        'Meta Business Suite',
        `Your post was published to ${identityName} on Facebook.`,
        'Meta Business'
      );
      addLog?.(`Meta Business Suite: Published post to ${identityName}`);
    } finally {
      setIsPublishingPost(false);
    }
  };

  const handleStartBoostPost = (post: FacebookUserPost) => {
    setBoostingPost(post);
    setBoostGoal('followers');
    setBoostMessageMode(null);
    setBoostClientNiche(null);
    setAudienceName('Advantage+ audience');
    setAudienceCountry(activeAccount?.accountCountry || 'Nigeria');
    setAudienceMinAge(18);
    setAudienceMaxAge(65);
    setAudienceGender('all');
    setDailyBudgetNGN(15000);
    setBudgetInputStr('15000');
    setEditingBudgetInline(false);
    setDurationMode('continuous');
    setDurationDays(5);
    setBusinessHoursOnly(false);
    setBoostError(null);
  };

  const handleConfirmBoostNow = () => {
    if (!activeAccount || !boostingPost) return;
    if (boostGoal === 'messages' && !boostMessageMode) {
      setBoostError('Select Purely business or Purely clients first.');
      return;
    }
    if (boostGoal === 'messages' && boostMessageMode === 'purely_clients' && !boostClientNiche) {
      setBoostError('Select a client update niche first.');
      return;
    }
    setBoostError(null);
    const res = createMetaBoostedAd({
      account: activeAccount,
      post: boostingPost,
      goal: boostGoal,
      messageMode: boostGoal === 'messages' ? (boostMessageMode ?? undefined) : undefined,
      clientNiche:
        boostGoal === 'messages' && boostMessageMode === 'purely_clients'
          ? (boostClientNiche ?? undefined)
          : undefined,
      audienceName,
      country: audienceCountry,
      minAge: audienceMinAge,
      maxAge: audienceMaxAge,
      gender: audienceGender,
      dailyBudgetNGN,
      durationMode,
      durationDays,
      businessHoursOnly,
    });
    if (!res.ok) {
      setBoostError('error' in res ? res.error : 'Unable to boost post.');
      return;
    }
    setBoostingPost(null);
    setCreatedAdConfirmation(res.ad);
    reloadSuiteData();
    onTriggerNotification?.(
      'Meta Business Suite',
      boostGoal === 'messages' && boostMessageMode === 'purely_business'
        ? `Cloud-connected ad for "${res.ad.authorName}" is now live!`
        : `Your boosted ad for "${res.ad.authorName}" is now active!`,
      'Meta Business'
    );
    addLog?.(
      `Meta Business Suite: Boosted post (${boostGoal}${boostGoal === 'messages' ? `/${boostMessageMode}` : ''}, ${audienceCountry}, ₦${res.ad.dailyBudgetNGN.toLocaleString()}/day)`
    );
  };

  const handleSendChatMessage = async () => {
    if (!selectedThread || isSendingChatMedia) return;
    const text = chatInput.trim();
    if (!text && chatStagedPhotos.length === 0) return;

    setIsSendingChatMedia(true);
    try {
      const mediaKeys: string[] = [];
      for (let i = 0; i < chatStagedPhotos.length; i++) {
        const key = `mbs_chat_${selectedThread.id}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
        await saveFacebookChatMedia(key, chatStagedPhotos[i].file);
        mediaKeys.push(key);
      }
      addMetaInboxMessage(
        selectedThread.id,
        'page',
        text,
        mediaKeys.length > 0 ? mediaKeys : undefined
      );
      setChatInput('');
      setChatStagedPhotos([]);
      reloadSuiteData();
    } finally {
      setIsSendingChatMedia(false);
    }
  };

  const handleSaveEditedMsg = (threadId: string, msgId: string) => {
    if (!editingMsgText.trim()) return;
    editMetaInboxMessage(threadId, msgId, editingMsgText);
    setEditingMsgId(null);
    setEditingMsgText('');
    setActiveMsgActionId(null);
    reloadSuiteData();
  };

  // =========================================================================
  // 1. LOGIN SCREEN (SELECT ANY SAVED FACEBOOK PROFILE)
  // =========================================================================
  if (!activeAccount) {
    return (
      <div className="h-full w-full bg-[#F5F7FA] text-slate-900 flex flex-col overflow-hidden">
        <div className="pt-12 pb-5 px-5 bg-white border-b border-slate-200/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center">
              <MetaLogoMark className="w-7 h-5" />
            </div>
            <div>
              <h1 className="text-[17px] font-bold tracking-tight text-slate-900 leading-tight">
                Meta Business Suite
              </h1>
              <p className="text-[11px] text-slate-500">Manage pages, ads, content & inbox</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
            <h2 className="text-[13px] font-bold text-slate-800">Continue with Facebook</h2>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Choose any saved Facebook profile on this device to manage its Page, boost posts, and reply to ad messages.
            </p>
          </div>

          {allAccounts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1877F2] flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-slate-800">No Facebook profiles found</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Create or log in to an account in the Facebook app first, then return here to manage your business.
                </p>
              </div>
              {setActiveApp && (
                <button
                  onClick={() => setActiveApp('facebook')}
                  className="w-full py-2.5 rounded-xl bg-[#1877F2] text-white text-[12px] font-semibold active:scale-[0.98] transition cursor-pointer"
                >
                  Open Facebook App
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {allAccounts.map((acc) => {
                const activePg = acc.pages.find((p) => p.id === acc.activePageId);
                return (
                  <button
                    key={acc.id}
                    disabled={!!acc.disabled}
                    onClick={() => handleSelectAccountLogin(acc)}
                    className={`w-full text-left bg-white rounded-2xl border p-3.5 flex items-center gap-3 transition ${
                      acc.disabled
                        ? 'border-slate-200 opacity-55 cursor-not-allowed'
                        : 'border-slate-200/90 hover:border-[#1877F2]/50 active:scale-[0.99] cursor-pointer shadow-xs'
                    }`}
                  >
                    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#1877F2] to-[#0052CC] text-white font-bold text-sm flex items-center justify-center shrink-0">
                      {(acc.fullName[0] || 'F').toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-[13px] font-bold text-slate-900 truncate">{acc.fullName}</p>
                        {acc.disabled && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                            Disabled
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {acc.email || acc.mobile || 'Facebook Account'}
                      </p>
                      <p className="text-[10px] text-[#1877F2] font-medium mt-0.5 truncate">
                        {activePg
                          ? `Active Page: ${activePg.name}`
                          : acc.pages.length > 0
                            ? `${acc.pages.length} Page${acc.pages.length > 1 ? 's' : ''} connected`
                            : 'Personal Creator Profile'}
                      </p>
                    </div>
                    {!acc.disabled && <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. POST-BOOST CONFIRMATION SCREEN ("Congrats! Your ad is being created")
  // =========================================================================
  if (createdAdConfirmation) {
    return (
      <div className="h-full w-full bg-white text-slate-900 flex flex-col overflow-hidden">
        <div className="pt-12 pb-3 px-4 flex items-center justify-end shrink-0">
          <button
            onClick={() => {
              setCreatedAdConfirmation(null);
              setActiveTab('home');
            }}
            className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-6 flex flex-col items-center">
          {/* Paper-plane confirmation emblem */}
          <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mt-2 mb-4 relative">
            <svg viewBox="0 0 48 48" className="w-11 h-11" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M42 7L6 21.5L19.5 27.5L35 14L23.5 29.5L29 41L42 7Z"
                fill="#10B981"
                stroke="#047857"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center border-2 border-white">
              <Check className="w-3.5 h-3.5" />
            </span>
          </div>

          <h2 className="text-[20px] font-bold text-slate-900 text-center leading-snug">
            Congrats! Your ad is being created
          </h2>
          <p className="text-[12px] text-slate-600 text-center mt-2 leading-relaxed max-w-[300px]">
            We&apos;ll let you know if it meets our Advertising Policies within 24 hours or less. You can track live Reach, Results, and Spend from your Home dashboard.
          </p>

          <div className="w-full mt-6 bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-slate-900">Stay connected on chat</p>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Get instant notifications in Meta Business Suite Inbox when people reply to your ad.
              </p>
            </div>
            <button
              onClick={() => setStayConnectedOnChat((v) => !v)}
              className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                stayConnectedOnChat ? 'bg-[#1877F2]' : 'bg-slate-300'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  stayConnectedOnChat ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="w-full mt-3.5 bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Recommended next step
            </p>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1877F2] flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-slate-900">Monitor ad delivery & inbox</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Daily budget: {formatNgn(createdAdConfirmation.dailyBudgetNGN, 0)} · Targeting{' '}
                  {createdAdConfirmation.country} ({createdAdConfirmation.minAge}–{createdAdConfirmation.maxAge})
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-white border-t border-slate-200 shrink-0">
          <button
            onClick={() => {
              setCreatedAdConfirmation(null);
              setActiveTab('home');
            }}
            className="w-full py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[13px] font-bold active:scale-[0.99] transition cursor-pointer"
          >
            View ad
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. BOOST POST FULL-SCREEN FLOW (AND EDIT ADVANTAGE+ AUDIENCE SUBSCREEN)
  // =========================================================================
  if (boostingPost) {
    const budgetForSummary =
      durationMode === 'end_date'
        ? Math.min(adBalance || dailyBudgetNGN, dailyBudgetNGN * durationDays)
        : dailyBudgetNGN;
    const estVat = Math.round(budgetForSummary * META_VAT_RATE * 100) / 100;
    const totalWithVat = Math.round((budgetForSummary + estVat) * 100) / 100;
    const endDateObj = new Date(systemTime.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const dividedDailyFromFunds =
      adBalance > 0
        ? Math.max(MIN_META_DAILY_BUDGET_NGN, Math.min(dailyBudgetNGN, Math.round(adBalance / Math.max(1, durationDays))))
        : dailyBudgetNGN;

    // 3B. Country Picker Overlay inside Edit Audience
    if (showCountryPicker) {
      return (
        <div className="h-full w-full bg-white text-slate-900 flex flex-col overflow-hidden">
          <div className="pt-12 pb-3 px-4 border-b border-slate-200 flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowCountryPicker(false)}
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 text-slate-700" />
            </button>
            <h2 className="text-[15px] font-bold text-slate-900 flex-1">Select location (195 countries)</h2>
          </div>

          <div className="px-4 py-2.5 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="Search any of 195 countries..."
                className="bg-transparent text-[12px] text-slate-900 placeholder:text-slate-400 w-full outline-none"
              />
              {countrySearch && (
                <button onClick={() => setCountrySearch('')} className="text-slate-400 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredCountries.map((c) => {
              const selected = c.name === audienceCountry;
              return (
                <button
                  key={c.name}
                  onClick={() => {
                    setAudienceCountry(c.name);
                    setShowCountryPicker(false);
                    setCountrySearch('');
                  }}
                  className={`w-full px-4 py-3 flex items-center justify-between text-left transition cursor-pointer ${
                    selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="text-[13px] font-semibold text-slate-900">{c.name}</p>
                    <p className="text-[10px] text-slate-500">
                      Population: {(Number(c.audienceSize) || 0).toLocaleString()} ({formatCompactAudience(Number(c.audienceSize) || 0)})
                    </p>
                  </div>
                  {selected && (
                    <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    // 3A. Edit Advantage+ Audience Full Screen
    if (showEditAudience) {
      return (
        <div className="h-full w-full bg-[#F5F7FA] text-slate-900 flex flex-col overflow-hidden">
          <div className="pt-12 pb-3 px-4 bg-white border-b border-slate-200 flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowEditAudience(false)}
              className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5 text-slate-700" />
            </button>
            <h2 className="text-[15px] font-bold text-slate-900">Edit Advantage+ audience</h2>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {/* Estimated Audience Size Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center space-y-1.5">
              <p className="text-[11px] font-medium text-slate-500">Estimated audience size</p>
              <p className="text-[22px] font-extrabold text-slate-900 tracking-tight">
                {liveAudienceEstimate.label}
              </p>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Your audience size is in the recommended range.</span>
              </div>
            </div>

            {/* Audience Name */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Audience name</label>
                <input
                  type="text"
                  value={audienceName}
                  onChange={(e) => setAudienceName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] text-slate-900 outline-none focus:border-[#1877F2]"
                />
              </div>

              {/* Location Selector */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Locations</label>
                <button
                  onClick={() => setShowCountryPicker(true)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 flex items-center justify-between text-left hover:border-[#1877F2] transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Globe className="w-4 h-4 text-[#1877F2] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-slate-900 truncate">{audienceCountry}</p>
                      <p className="text-[10px] text-slate-500">
                        Total pop: {(Number(liveAudienceEstimate.countryPopulation ?? liveAudienceEstimate.baseSize) || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </div>

              {/* Age Range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Min age</label>
                  <input
                    type="number"
                    min={18}
                    max={audienceMaxAge}
                    value={audienceMinAge}
                    onChange={(e) => {
                      const v = Math.max(18, Math.min(audienceMaxAge, Number(e.target.value) || 18));
                      setAudienceMinAge(v);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] font-semibold text-slate-900 outline-none focus:border-[#1877F2]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Max age</label>
                  <input
                    type="number"
                    min={audienceMinAge}
                    max={65}
                    value={audienceMaxAge}
                    onChange={(e) => {
                      const v = Math.min(65, Math.max(audienceMinAge, Number(e.target.value) || 65));
                      setAudienceMaxAge(v);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] font-semibold text-slate-900 outline-none focus:border-[#1877F2]"
                  />
                </div>
              </div>

              {/* Gender */}
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1.5">Gender</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'male', label: 'Male' },
                      { id: 'female', label: 'Female' },
                    ] as const
                  ).map((g) => (
                    <button
                      key={g.id}
                      onClick={() => setAudienceGender(g.id)}
                      className={`py-2 rounded-xl text-[12px] font-bold border transition cursor-pointer ${
                        audienceGender === g.id
                          ? 'bg-[#1877F2] text-white border-[#1877F2]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
                {audienceGender !== 'all' && (
                  <p className="text-[10px] text-slate-500 mt-1.5">
                    Advantage+ prioritizes 80% {audienceGender === 'male' ? 'Men' : 'Women'} while allowing broad high-intent discovery.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 bg-white border-t border-slate-200 shrink-0">
            <button
              onClick={() => setShowEditAudience(false)}
              className="w-full py-3 rounded-xl bg-[#1877F2] text-white text-[13px] font-bold active:scale-[0.99] transition cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      );
    }

    // 3C. Main Boost Post Screen
    const boostPhoto = boostingPost.mediaKey ? postMediaMap[boostingPost.mediaKey] : null;
    return (
      <div className="h-full w-full bg-[#F5F7FA] text-slate-900 flex flex-col overflow-hidden relative">
        <div className="pt-12 pb-3 px-4 bg-white border-b border-slate-200 flex items-center gap-2 shrink-0">
          <button
            onClick={() => setBoostingPost(null)}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 text-slate-700" />
          </button>
          <h2 className="text-[15px] font-bold text-slate-900">Boost post</h2>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5 pb-24">
          {/* 1. What people will see */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-2.5">
            <p className="text-[13px] font-bold text-slate-900">What people will see</p>
            <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
              <div className="p-2.5 flex items-center gap-2">
                {identityAvatarUrl ? (
                  <img src={identityAvatarUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#1877F2] text-white text-xs font-bold flex items-center justify-center">
                    {identityInitial}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-slate-900 truncate">{boostingPost.authorName}</p>
                  <p className="text-[10px] text-slate-500 flex items-center gap-1">
                    Sponsored · <Globe className="w-2.5 h-2.5" />
                  </p>
                </div>
              </div>

              {boostingPost.bgGradient && !boostPhoto ? (
                <div
                  className="px-4 py-8 text-center text-white font-bold text-[14px]"
                  style={{ background: boostingPost.bgGradient }}
                >
                  {boostingPost.text}
                </div>
              ) : (
                <>
                  {boostingPost.text && (
                    <p className="px-2.5 pb-2 text-[12px] text-slate-800 whitespace-pre-wrap">
                      {boostingPost.text}
                    </p>
                  )}
                  {boostPhoto && (
                    <img src={boostPhoto} alt="" className="w-full max-h-48 object-cover bg-slate-100" />
                  )}
                </>
              )}

              {boostGoal === 'messages' && (
                <div className="px-2.5 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-slate-500">Messenger</p>
                    <p className="text-[11px] font-bold text-slate-900 truncate">
                      Chat with {boostingPost.authorName}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-800 text-[10px] font-bold shrink-0">
                    Send message
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 2. Goal (3 options only: Get Followers, Get messages, Get engagement) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-2.5">
            <p className="text-[13px] font-bold text-slate-900">Goal</p>
            <p className="text-[11px] text-slate-500">What results would you like from this ad?</p>
            <div className="space-y-2">
              {(
                [
                  {
                    id: 'followers',
                    title: 'Get Followers',
                    desc: 'Grow your audience and gain new followers on your Page or profile.',
                  },
                  {
                    id: 'messages',
                    title: 'Get messages',
                    desc: 'Show your ad to people who are likely to send you a message in Inbox.',
                  },
                  {
                    id: 'engagement',
                    title: 'Get engagement',
                    desc: 'Show your ad to people who are likely to react, comment and share.',
                  },
                ] as const
              ).map((g) => {
                const selected = boostGoal === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      setBoostGoal(g.id);
                      if (g.id === 'messages') {
                        setBoostMessageMode(null);
                        setBoostClientNiche(null);
                      }
                      setBoostError(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl border flex items-start justify-between gap-3 transition cursor-pointer ${
                      selected ? 'border-[#1877F2] bg-blue-50/40' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-bold text-slate-900">{g.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{g.desc}</p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        selected ? 'border-[#1877F2]' : 'border-slate-300'
                      }`}
                    >
                      {selected && <div className="w-2.5 h-2.5 rounded-full bg-[#1877F2]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2B. Message Ad Mode (Only for Get messages — before Choose audience) */}
          {boostGoal === 'messages' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-3">
              <div>
                <p className="text-[13px] font-bold text-slate-900">Message source</p>
                <p className="text-[11px] text-slate-500">Choose who receives and replies to this ad.</p>
              </div>
              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'purely_business' as const,
                      title: 'Purely business',
                      desc: 'Cloud-connected ad shown slowly on other users’ Facebook timelines. Messenger connects to cloud automatically.',
                    },
                    {
                      id: 'purely_clients' as const,
                      title: 'Purely clients',
                      desc: 'Prepared client replies tailored by country and update niche.',
                    },
                  ] as const
                ).map((mode) => {
                  const selected = boostMessageMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setBoostMessageMode(mode.id);
                        setBoostError(null);
                      }}
                      className={`w-full text-left p-3 rounded-xl border flex items-start justify-between gap-3 transition cursor-pointer ${
                        selected ? 'border-[#1877F2] bg-blue-50/40' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold text-slate-900">{mode.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{mode.desc}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                          selected ? 'border-[#1877F2]' : 'border-slate-300'
                        }`}
                      >
                        {selected && <div className="w-2.5 h-2.5 rounded-full bg-[#1877F2]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {boostMessageMode === 'purely_clients' && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <p className="text-[12px] font-bold text-slate-900">Select client update</p>
                  <div className="grid grid-cols-2 gap-2">
                    {META_CLIENT_NICHES.map((niche) => {
                      const active = boostClientNiche === niche.id;
                      return (
                        <button
                          key={niche.id}
                          type="button"
                          onClick={() => {
                            setBoostClientNiche(niche.id);
                            setBoostError(null);
                          }}
                          className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                            active
                              ? 'border-[#1877F2] bg-blue-50/50'
                              : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
                          }`}
                        >
                          <p className="text-[11px] font-bold text-slate-900 leading-tight">{niche.label}</p>
                          <p className="text-[9.5px] text-slate-500 mt-0.5 leading-snug">
                            {niche.ready ? 'Active engine' : 'Coming soon'}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  {boostClientNiche === 'tattoo' &&
                    !boostingPost?.mediaKey &&
                    !(boostingPost?.mediaKeys && boostingPost.mediaKeys.length > 0) && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[10.5px] flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>Tattoo update requires at least 1 image on this post before boosting.</span>
                      </div>
                    )}
                </div>
              )}
            </div>
          )}

          {/* Gate Audience, Budget, Payment & Boost Button when Get messages needs Message source selection */}
          {(boostGoal !== 'messages' ||
            (boostMessageMode !== null &&
              (boostMessageMode !== 'purely_clients' || boostClientNiche !== null))) && (
          <>
          {/* 3. Choose audience */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-bold text-slate-900">Choose audience</p>
              <button
                onClick={() => setShowEditAudience(true)}
                className="text-[12px] font-bold text-[#1877F2] px-2.5 py-1 rounded-lg hover:bg-blue-50 cursor-pointer"
              >
                Edit
              </button>
            </div>
            <div className="rounded-xl border border-[#1877F2]/60 bg-blue-50/30 p-3 space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-bold text-slate-900">{audienceName}</p>
                <span className="text-[10px] font-bold text-[#1877F2] bg-blue-100/80 px-2 py-0.5 rounded-full">
                  Advantage+ On
                </span>
              </div>
              <p className="text-[11px] text-slate-600">Location: {audienceCountry}</p>
              <p className="text-[11px] text-slate-600">
                Age: {audienceMinAge} – {audienceMaxAge}+ · Gender:{' '}
                {audienceGender === 'all' ? 'All' : audienceGender === 'male' ? 'Male (80%)' : 'Female (80%)'}
              </p>
              <p className="text-[11px] font-semibold text-emerald-700 pt-0.5">
                Estimated audience: {liveAudienceEstimate.label}
              </p>
            </div>
          </div>

          {/* 4. Budget and duration */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-3">
            <p className="text-[13px] font-bold text-slate-900">Budget and duration</p>

            <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-2.5 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#1877F2] shrink-0 mt-0.5" />
              <div className="text-[11px] text-slate-700 leading-snug">
                <span className="font-bold text-slate-900">Introducing daily budget for boosting.</span>{' '}
                Set a daily spend (minimum ₦1,800/day) and pause anytime.
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Estimated daily results
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">Estimated impressions</p>
              </div>
              <p className="text-[14px] font-extrabold text-slate-900">{liveDailyImpressions.label}</p>
            </div>

            {/* Daily Budget Value + Pencil Edit + Slider */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-600">Daily budget</span>
                {editingBudgetInline ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-bold text-[#1877F2]">₦</span>
                    <input
                      type="number"
                      min={MIN_META_DAILY_BUDGET_NGN}
                      value={budgetInputStr}
                      onChange={(e) => setBudgetInputStr(e.target.value)}
                      onBlur={() => {
                        const parsed = Math.max(
                          MIN_META_DAILY_BUDGET_NGN,
                          Math.round(Number(budgetInputStr) || MIN_META_DAILY_BUDGET_NGN)
                        );
                        setDailyBudgetNGN(parsed);
                        setBudgetInputStr(String(parsed));
                        setEditingBudgetInline(false);
                      }}
                      className="w-24 rounded-lg border border-[#1877F2] px-2 py-1 text-[13px] font-bold text-slate-900 outline-none"
                      autoFocus
                    />
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setBudgetInputStr(String(dailyBudgetNGN));
                      setEditingBudgetInline(true);
                    }}
                    className="flex items-center gap-1.5 text-[22px] font-extrabold text-[#1877F2] cursor-pointer"
                  >
                    <span>₦{(Number(dailyBudgetNGN) || 0).toLocaleString()}</span>
                    <Pencil className="w-4 h-4" />
                  </button>
                )}
              </div>

              <input
                type="range"
                min={MIN_META_DAILY_BUDGET_NGN}
                max={100000}
                step={100}
                value={Math.min(100000, dailyBudgetNGN)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDailyBudgetNGN(v);
                  setBudgetInputStr(String(v));
                }}
                className="w-full accent-[#1877F2] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                <span>₦1,800 min</span>
                <span>₦50,000</span>
                <span>₦100,000+</span>
              </div>
            </div>

            {/* Duration Radio */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setDurationMode('continuous')}
                className={`w-full text-left p-2.5 rounded-xl border flex items-start justify-between gap-2 cursor-pointer ${
                  durationMode === 'continuous'
                    ? 'border-[#1877F2] bg-blue-50/40'
                    : 'border-slate-200'
                }`}
              >
                <div>
                  <p className="text-[12px] font-bold text-slate-900">Run this ad continuously</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Your ad will continue to run on a daily budget unless you pause it or your balance runs out.
                  </p>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                    durationMode === 'continuous' ? 'border-[#1877F2]' : 'border-slate-300'
                  }`}
                >
                  {durationMode === 'continuous' && (
                    <div className="w-2 h-2 rounded-full bg-[#1877F2]" />
                  )}
                </div>
              </button>

              <button
                onClick={() => setDurationMode('end_date')}
                className={`w-full text-left p-2.5 rounded-xl border flex items-start justify-between gap-2 cursor-pointer ${
                  durationMode === 'end_date'
                    ? 'border-[#1877F2] bg-blue-50/40'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex-1">
                  <p className="text-[12px] font-bold text-slate-900">Choose when this ad will end</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Distributes your available ad balance smoothly across the selected days.
                  </p>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                    durationMode === 'end_date' ? 'border-[#1877F2]' : 'border-slate-300'
                  }`}
                >
                  {durationMode === 'end_date' && <div className="w-2 h-2 rounded-full bg-[#1877F2]" />}
                </div>
              </button>

              {durationMode === 'end_date' && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-slate-800">Days</span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setDurationDays((d) => Math.max(1, d - 1))}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 font-bold text-slate-800 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="text-[13px] font-bold text-slate-900 w-6 text-center">
                        {durationDays}
                      </span>
                      <button
                        onClick={() => setDurationDays((d) => Math.min(30, d + 1))}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 font-bold text-slate-800 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Run this ad until{' '}
                    <span className="font-bold text-slate-900">
                      {endDateObj.toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    . Effective pace: ₦{(Number(dividedDailyFromFunds) || 0).toLocaleString()}/day.
                  </p>
                </div>
              )}

              {/* Business hours toggle */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-[12px] font-semibold text-slate-800">
                  Run this ad during business hours
                </span>
                <button
                  onClick={() => setBusinessHoursOnly((v) => !v)}
                  className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer ${
                    businessHoursOnly ? 'bg-[#1877F2]' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-4.5 h-4.5 rounded-full bg-white shadow transition-transform ${
                      businessHoursOnly ? 'translate-x-4.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* 5. Payment details & summary */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-3">
            <p className="text-[13px] font-bold text-slate-900">Payment details</p>
            <button
              onClick={handleOpenAddBalance}
              className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between text-left hover:border-[#1877F2] transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#1877F2] flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Funds available</p>
                  <p className="text-[13px] font-extrabold text-slate-900">{formatNgn(adBalance)}</p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#1877F2]">Add Balance</span>
            </button>

            <div className="pt-2 border-t border-slate-100 space-y-1.5 text-[12px]">
              <p className="text-[12px] font-bold text-slate-900 mb-1">Payment summary</p>
              <div className="flex justify-between text-slate-600">
                <span>{durationMode === 'continuous' ? 'Daily budget' : `Total budget (${durationDays}d)`}</span>
                <span className="font-semibold text-slate-900">{formatNgn(budgetForSummary)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Estimated VAT (7.5%)</span>
                <span className="font-semibold text-slate-900">{formatNgn(estVat)}</span>
              </div>
              <div className="flex justify-between text-[13px] font-extrabold text-slate-900 pt-1.5 border-t border-slate-100">
                <span>Total</span>
                <span>{formatNgn(totalWithVat)}</span>
              </div>
            </div>

            {boostError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{boostError}</span>
              </div>
            )}
          </div>
          </>
          )}
        </div>

        {(boostGoal !== 'messages' ||
          (boostMessageMode !== null &&
            (boostMessageMode !== 'purely_clients' || boostClientNiche !== null))) && (
          <div className="absolute bottom-0 inset-x-0 p-3.5 bg-white border-t border-slate-200 shadow-lg">
            <button
              onClick={handleConfirmBoostNow}
              className="w-full py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[13px] font-bold active:scale-[0.99] transition cursor-pointer"
            >
              Boost post now
            </button>
          </div>
        )}

        {/* Allow Add Balance modal to open right over Boost Post screen */}
        {showAddBalance && renderAddBalanceModal()}
      </div>
    );
  }

  // =========================================================================
  // ADD BALANCE MODAL RENDERER (MoniPay Card 10s + Bank Transfer "Facebookads")
  // =========================================================================
  function renderAddBalanceModal() {
    return (
      <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center">
        <div className="w-full max-w-md bg-white rounded-t-3xl max-h-[86%] flex flex-col overflow-hidden shadow-2xl">
          <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900">Add Ad Balance</h3>
              <p className="text-[11px] text-slate-500">Current funds: {formatNgn(adBalance)}</p>
            </div>
            <button
              onClick={() => {
                if (!isChargingCard) setShowAddBalance(false);
              }}
              className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Amount Selector */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-slate-700 block">Amount (NGN)</label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 focus-within:border-[#1877F2]">
                <span className="text-[15px] font-extrabold text-slate-500">₦</span>
                <input
                  type="number"
                  min={500}
                  value={topUpAmountStr}
                  onChange={(e) => setTopUpAmountStr(e.target.value)}
                  disabled={isChargingCard}
                  className="w-full text-[16px] font-extrabold text-slate-900 outline-none bg-transparent"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[2000, 5000, 15000, 30000, 50000, 100000].map((amt) => (
                  <button
                    key={amt}
                    disabled={isChargingCard}
                    onClick={() => setTopUpAmountStr(String(amt))}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      Number(topUpAmountStr) === amt
                        ? 'bg-[#1877F2] text-white border-[#1877F2]'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    ₦{amt.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Method Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                disabled={isChargingCard}
                onClick={() => {
                  setBalanceTab('card');
                  setBalanceError(null);
                }}
                className={`py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  balanceTab === 'card' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-slate-600'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                MoniPay Card
              </button>
              <button
                disabled={isChargingCard}
                onClick={() => {
                  setBalanceTab('transfer');
                  setBalanceError(null);
                }}
                className={`py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  balanceTab === 'transfer' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-slate-600'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Bank Transfer
              </button>
            </div>

            {balanceError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{balanceError}</span>
              </div>
            )}

            {balanceSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{balanceSuccess}</span>
              </div>
            )}

            {balanceTab === 'card' ? (
              linkedCard ? (
                <div className="space-y-3">
                  <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                        Linked MoniPay Card
                      </span>
                      <button
                        disabled={isChargingCard}
                        onClick={() => {
                          unlinkMoniPayCard();
                          setLinkedCard(null);
                          setBalanceSuccess(null);
                        }}
                        className="text-[10px] text-rose-300 underline cursor-pointer"
                      >
                        Unlink
                      </button>
                    </div>
                    <p className="text-[15px] font-mono font-bold tracking-widest">
                      •••• •••• •••• {linkedCard.last4}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-slate-300">
                      <span>{linkedCard.holderName}</span>
                      <span>EXP {linkedCard.expiry}</span>
                    </div>
                  </div>

                  {isChargingCard ? (
                    <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col items-center gap-2 text-center">
                      <RefreshCw className="w-6 h-6 text-[#1877F2] animate-spin" />
                      <p className="text-[12px] font-bold text-slate-900">
                        Authorizing payment with MoniPay...
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Please wait ({chargeSecondsLeft}s remaining)
                      </p>
                    </div>
                  ) : (
                    <button
                      onClick={handleChargeMoniPayCard}
                      className="w-full py-3 rounded-xl bg-[#1877F2] text-white text-[13px] font-bold active:scale-[0.99] transition cursor-pointer"
                    >
                      Pay ₦{(Number(topUpAmountStr) || 0).toLocaleString()} with MoniPay Card
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                  <p className="text-[12px] font-bold text-slate-900">Link your MoniPay App Card</p>
                  <p className="text-[11px] text-slate-500">
                    Enter your exact MoniPay card number, expiry date, and CVV once. Your card stays linked for fast top-ups.
                  </p>
                  <input
                    type="text"
                    value={cardNumberInput}
                    onChange={(e) => setCardNumberInput(e.target.value)}
                    placeholder="Card Number (from MoniPay Cards)"
                    className="w-full rounded-xl bg-white border border-slate-300 px-3 py-2 text-[12px] font-mono outline-none focus:border-[#1877F2]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cardExpiryInput}
                      onChange={(e) => setCardExpiryInput(e.target.value)}
                      placeholder="Expiry (MM/YY)"
                      className="w-full rounded-xl bg-white border border-slate-300 px-3 py-2 text-[12px] font-mono outline-none focus:border-[#1877F2]"
                    />
                    <input
                      type="password"
                      value={cardCvvInput}
                      onChange={(e) => setCardCvvInput(e.target.value)}
                      placeholder="CVV"
                      maxLength={4}
                      className="w-full rounded-xl bg-white border border-slate-300 px-3 py-2 text-[12px] font-mono outline-none focus:border-[#1877F2]"
                    />
                  </div>
                  <button
                    onClick={handleLinkMoniPayCard}
                    className="w-full py-2.5 rounded-xl bg-[#1877F2] text-white text-[12px] font-bold active:scale-[0.99] transition cursor-pointer"
                  >
                    Verify & Link MoniPay Card
                  </button>
                </div>
              )
            ) : bankSession ? (
              <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Awaiting MoniPay Transfer
                  </span>
                  <button
                    onClick={() => {
                      clearMetaBankTransferSession();
                      setBankSession(null);
                    }}
                    className="text-[10px] text-slate-500 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="space-y-2 text-[12px]">
                  <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-500">Account Number</p>
                      <p className="text-[15px] font-mono font-extrabold text-slate-900">
                        {bankSession.accountNumber}
                      </p>
                    </div>
                    <button
                      onClick={() => copyText('acct', bankSession.accountNumber)}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1877F2] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedField === 'acct' ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-500">Verified Recipient Name</p>
                      <p className="text-[13px] font-extrabold text-[#1877F2]">Facebookads</p>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {bankSession.bankName}
                    </span>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-slate-500">Exact Amount to Send</p>
                      <p className="text-[14px] font-extrabold text-slate-900">
                        ₦{bankSession.amountNGN.toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => copyText('amt', String(bankSession.amountNGN))}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1877F2] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedField === 'amt' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {setActiveApp && (
                    <button
                      onClick={() => setActiveApp('monipay')}
                      className="py-2.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Open MoniPay <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={handleManualVerifyTransfer}
                    className="py-2.5 rounded-xl bg-[#1877F2] text-white text-[11px] font-bold cursor-pointer"
                  >
                    I Have Paid
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <p className="text-[12px] font-bold text-slate-900">Pay by Bank Transfer</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Generate a dedicated one-time account number. Inside MoniPay, the account name automatically verifies as{' '}
                  <span className="font-bold text-slate-800">Facebookads</span>. Once transferred, your ad funds reflect automatically.
                </p>
                <button
                  onClick={handleCreateBankTransfer}
                  className="w-full py-2.5 rounded-xl bg-[#1877F2] text-white text-[12px] font-bold active:scale-[0.99] transition cursor-pointer"
                >
                  Generate Account Number
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. INBOX CHAT DETAIL VIEW (WITH SPOOF MODE + EDIT/DELETE MESSAGES)
  // =========================================================================
  if (activeTab === 'inbox' && selectedThread) {
    return (
      <div className="h-full w-full bg-white text-slate-900 flex flex-col overflow-hidden">
        {/* Chat Top Header */}
        <div className="pt-12 pb-2.5 px-3 border-b border-slate-200 flex items-center gap-2 shrink-0 bg-white">
          <button
            onClick={() => {
              setSelectedThreadId(null);
              setActiveMsgActionId(null);
              setEditingMsgId(null);
            }}
            className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 text-slate-700" />
          </button>
          <div className="relative shrink-0">
            <div
              className="w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center"
              style={{ background: selectedThread.avatarBg }}
            >
              {(selectedThread.leadName[0] || 'U').toUpperCase()}
            </div>
            {(selectedThread.tattooBot || selectedThread.elonBot) && (
              <span
                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                  isThreadInActiveBurst(selectedThread, presenceNow) ? 'bg-emerald-500' : 'bg-slate-300'
                }`}
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-[13px] font-bold text-slate-900 truncate">{selectedThread.leadName}</p>
              {selectedThread.isCloudThread && (
                <span className="text-[9px] font-bold text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded shrink-0">
                  Cloud
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-500 truncate">
              {selectedThread.tattooBot || selectedThread.elonBot
                ? getThreadPresenceLabel(selectedThread, presenceNow) || `${selectedThread.leadCountry}`
                : `${selectedThread.leadCountry} · ${selectedThread.leadGender === 'male' ? 'Male' : 'Female'} · ${selectedThread.isCloudThread ? 'Cloud inquiry' : 'Ad reply'}`}
            </p>
          </div>
        </div>

        {/* Sponsored Context Pill */}
        <div className="px-3.5 py-1.5 bg-slate-50 border-b border-slate-200/70 text-[10px] text-slate-500 flex items-center justify-between shrink-0">
          <span className="truncate">Replied to ad: &ldquo;{selectedThread.postSnippet}&rdquo;</span>
          <span className="text-[9px] text-slate-400 shrink-0 ml-2">Tap message to edit/delete</span>
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2.5 bg-[#F8FAFC]">
          {selectedThread.messages.map((m) => {
            const isPage = m.sender === 'page';
            const isEditing = editingMsgId === m.id;
            const showActions = activeMsgActionId === m.id;
            const hasMedia = Array.isArray(m.mediaKeys) && m.mediaKeys.length > 0;
            const matchedSite =
              m.text && !m.toolAttachment ? matchToolsWebsiteInText(m.text) : null;
            const timeLabel = new Date(m.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div key={m.id} className={`flex flex-col ${isPage ? 'items-end' : 'items-start'}`}>
                {isEditing ? (
                  <div className="w-[85%] bg-white border border-[#1877F2] rounded-2xl p-2 space-y-1.5 shadow-xs">
                    <textarea
                      value={editingMsgText}
                      onChange={(e) => setEditingMsgText(e.target.value)}
                      rows={2}
                      className="w-full text-[12px] text-slate-900 outline-none resize-none"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => {
                          setEditingMsgId(null);
                          setEditingMsgText('');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 text-[10px] font-bold text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveEditedMsg(selectedThread.id, m.id)}
                        className="px-2.5 py-1 rounded-lg bg-[#1877F2] text-[10px] font-bold text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : m.toolAttachment?.kind === 'audio' ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveMsgActionId((prev) => (prev === m.id ? null : m.id))}
                    className="cursor-pointer"
                  >
                    <ToolsMessengerAudioBubble
                      durationSec={m.toolAttachment.durationSec}
                      statusLabel="Sent"
                    />
                  </div>
                ) : m.toolAttachment?.kind === 'video_call' ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveMsgActionId((prev) => (prev === m.id ? null : m.id))}
                    className="px-3 py-2 rounded-2xl bg-[#1877F2] text-white rounded-br-sm cursor-pointer shadow-xs"
                  >
                    <ToolsWhatsAppVideoCallBubble
                      durationSec={m.toolAttachment.durationSec}
                      timeLabel={timeLabel}
                    />
                  </div>
                ) : m.toolAttachment?.kind === 'video_edit' ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveMsgActionId((prev) => (prev === m.id ? null : m.id))}
                    className="cursor-pointer"
                  >
                    <ToolsVideoEditBubble
                      pictureVaultKey={m.toolAttachment.pictureVaultKey}
                      durationSec={m.toolAttachment.durationSec}
                      timeLabel={timeLabel}
                    />
                  </div>
                ) : m.fileAttachment ? (
                  <button
                    type="button"
                    onClick={() => openFileInFilesApp(m.fileAttachment!)}
                    className={`max-w-[82%] p-2.5 rounded-2xl border flex items-center gap-2 text-left shadow-xs cursor-pointer transition ${
                      isPage
                        ? 'bg-[#1877F2] text-white border-[#1877F2] rounded-br-sm hover:bg-[#166FE5]'
                        : 'bg-white text-slate-900 border-slate-200 rounded-bl-sm hover:bg-slate-50'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isPage ? 'bg-white/20 text-white' : 'bg-sky-500/15 text-sky-600'}`}>
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold truncate">{m.fileAttachment.name}</p>
                      <p className={`text-[9px] ${isPage ? 'text-white/80' : 'text-slate-500'}`}>
                        {formatFileSize(m.fileAttachment.sizeBytes)} · Open in Files
                      </p>
                    </div>
                  </button>
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveMsgActionId((prev) => (prev === m.id ? null : m.id))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        setActiveMsgActionId((prev) => (prev === m.id ? null : m.id));
                      }
                    }}
                    className={`max-w-[82%] text-left rounded-2xl text-[12px] leading-snug shadow-xs cursor-pointer ${
                      hasMedia && !m.text
                        ? 'p-1.5'
                        : 'px-3 py-2'
                    } ${
                      isPage
                        ? 'bg-[#1877F2] text-white rounded-br-sm'
                        : 'bg-white text-slate-900 border border-slate-200/80 rounded-bl-sm'
                    }`}
                  >
                    {hasMedia && (
                      <div className={m.text ? 'mb-1.5' : ''}>
                        <FbMultiPhotoGrid mediaKeys={m.mediaKeys!} source="chat" variant="chat" />
                      </div>
                    )}
                    {matchedSite ? (
                      <ToolsWebsiteLinkPreviewBubble
                        matched={matchedSite}
                        timeLabel={timeLabel}
                        isOwn={isPage}
                        variant="inbox"
                      />
                    ) : (
                      <>
                        {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                        <p
                          className={`text-[9px] mt-1 ${hasMedia && !m.text ? 'px-1.5 pb-0.5' : ''} ${
                            isPage ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          {timeLabel}
                          {m.edited ? ' · edited' : ''}
                        </p>
                      </>
                    )}
                  </div>
                )}

                {showActions && !isEditing && (
                  <div className="flex items-center gap-1.5 mt-1">
                    <button
                      onClick={() => {
                        setEditingMsgId(m.id);
                        setEditingMsgText(m.text);
                      }}
                      className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-2.5 h-2.5" /> Edit
                    </button>
                    <button
                      onClick={() => {
                        deleteMetaInboxMessage(selectedThread.id, m.id);
                        setActiveMsgActionId(null);
                        reloadSuiteData();
                      }}
                      className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-[10px] font-semibold text-rose-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" /> Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>

        {/* Multi-Photo Preview + Input */}
        <div className="p-2.5 pb-6 bg-white border-t border-slate-200 space-y-2 shrink-0">

          {chatStagedPhotos.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[10.5px] font-semibold text-slate-500">
                  {chatStagedPhotos.length} photo{chatStagedPhotos.length > 1 ? 's' : ''} selected
                </span>
                <button
                  type="button"
                  onClick={() => setChatStagedPhotos([])}
                  className="text-[10.5px] font-semibold text-rose-500 cursor-pointer"
                >
                  Clear all
                </button>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {chatStagedPhotos.map((item) => (
                  <div
                    key={item.id}
                    className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 shrink-0"
                  >
                    <img src={item.previewUrl} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setChatStagedPhotos((prev) => prev.filter((p) => p.id !== item.id))
                      }
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Remove photo"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
                {chatStagedPhotos.length < 12 && (
                  <button
                    type="button"
                    onClick={() => chatPhotoInputRef.current?.click()}
                    className="w-12 h-12 rounded-xl border-2 border-dashed border-slate-300 text-slate-500 hover:bg-slate-50 flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Add more photos"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <input
              ref={chatPhotoInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleChatPhotoSelect}
              className="hidden"
            />
            {canShareRealFiles && (
              <>
                <input
                  ref={chatFileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []) as File[];
                    if (files.length === 0 || !selectedThread) return;
                    e.target.value = '';
                    for (const f of files) {
                      const { meta } = await registerSessionFile(f, 'meta');
                      addMetaInboxMessage(selectedThread.id, 'page', meta.name, undefined, undefined, meta);
                    }
                    reloadSuiteData();
                  }}
                />
                <button
                  type="button"
                  onClick={() => chatFileInputRef.current?.click()}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1877F2] flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Attach files"
                  title="Send file from device"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => chatPhotoInputRef.current?.click()}
              className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1877F2] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Attach photos"
              title="Send one or more photos"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSendChatMessage();
              }}
              placeholder={
                chatStagedPhotos.length > 0
                  ? 'Add a caption (optional)...'
                  : `Reply as ${identityName}...`
              }
              className="flex-1 min-w-0 bg-slate-100 rounded-full px-3.5 py-2 text-[12px] text-slate-900 placeholder:text-slate-400 outline-none"
            />
            <button
              onClick={() => void handleSendChatMessage()}
              disabled={isSendingChatMedia || (!chatInput.trim() && chatStagedPhotos.length === 0)}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-white shrink-0 transition cursor-pointer ${
                !isSendingChatMedia && (chatInput.trim() || chatStagedPhotos.length > 0)
                  ? 'bg-[#1877F2]'
                  : 'bg-slate-300 cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. MAIN 4-TAB META BUSINESS SUITE SHELL
  // =========================================================================
  const nowSimMs = systemTime.getTime();

  return (
    <div className="h-full w-full bg-[#F5F7FA] text-slate-900 flex flex-col overflow-hidden relative">
      {/* Top Bar */}
      <div className="pt-12 pb-3 px-4 bg-white border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0">
        <button
          onClick={() => setShowIdentityPicker(true)}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          {identityAvatarUrl ? (
            <img
              src={identityAvatarUrl}
              alt=""
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#1877F2] to-[#0052CC] text-white font-bold text-sm flex items-center justify-center shrink-0">
              {identityInitial}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p className="text-[14px] font-extrabold text-slate-900 truncate">{identityName}</p>
              <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
            </div>
            <p className="text-[10px] text-slate-500 truncate">
              {activePage ? `${activePage.category} · Page` : 'Facebook Profile'}
            </p>
          </div>
        </button>

        <button
          onClick={handleOpenAddBalance}
          className="px-2.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#1877F2] text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Wallet className="w-3.5 h-3.5" />
          <span>₦{Math.round(adBalance).toLocaleString()}</span>
        </button>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3.5 pb-24">
        {/* ======================== HOME TAB ======================== */}
        {activeTab === 'home' && (
          <>
            {/* Ad Funds Card */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Ad account balance</p>
                  <p className="text-[22px] font-extrabold text-slate-900 tracking-tight mt-0.5">
                    {formatNgn(adBalance)}
                  </p>
                </div>
                <button
                  onClick={handleOpenAddBalance}
                  className="px-3.5 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-[12px] font-bold active:scale-[0.98] transition cursor-pointer"
                >
                  Add Balance
                </button>
              </div>

              {/* Quick Actions */}
              <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setShowComposer(true)}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#1877F2]" />
                  <span className="text-[10px] font-semibold text-slate-700">Post</span>
                </button>
                <button
                  onClick={() => setActiveTab('content')}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#1877F2]" />
                  <span className="text-[10px] font-semibold text-slate-700">Boost</span>
                </button>
                <button
                  onClick={handleOpenAddBalance}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 transition cursor-pointer"
                >
                  <CreditCard className="w-4 h-4 text-[#1877F2]" />
                  <span className="text-[10px] font-semibold text-slate-700">Funds</span>
                </button>
                <button
                  onClick={() => setActiveTab('inbox')}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 transition cursor-pointer relative"
                >
                  <MessageCircle className="w-4 h-4 text-[#1877F2]" />
                  <span className="text-[10px] font-semibold text-slate-700">Inbox</span>
                  {unreadInboxTotal > 0 && (
                    <span className="absolute top-1 right-2.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                      {unreadInboxTotal > 9 ? '9+' : unreadInboxTotal}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Recent Ads Section (matching reference screenshot) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-[15px] font-extrabold text-slate-900">Recent ads</h2>
                <span className="text-[11px] font-semibold text-slate-500">
                  {ads.length} {ads.length === 1 ? 'ad' : 'ads'}
                </span>
              </div>

              {ads.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 text-center space-y-2.5">
                  <div className="w-11 h-11 rounded-full bg-blue-50 text-[#1877F2] flex items-center justify-center mx-auto">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <p className="text-[13px] font-bold text-slate-900">No boosted ads yet</p>
                  <p className="text-[11px] text-slate-500">
                    Create a post or open Content and tap Boost post to reach people in any of 195 countries.
                  </p>
                  <button
                    onClick={() => setActiveTab('content')}
                    className="px-4 py-2 rounded-xl bg-[#1877F2] text-white text-[12px] font-bold cursor-pointer"
                  >
                    Go to Content
                  </button>
                </div>
              ) : (
                ads.map((ad) => {
                  const thumb = ad.postMediaKey ? postMediaMap[ad.postMediaKey] : null;
                  const resultCount =
                    ad.goal === 'messages'
                      ? ad.conversationsStarted
                      : ad.goal === 'followers'
                        ? ad.followersGained
                        : ad.engagementsGained;
                  const resultLabel =
                    ad.goal === 'messages'
                      ? 'Messaging conversations started'
                      : ad.goal === 'followers'
                        ? 'New followers'
                        : 'Post engagements';
                  const costLabel =
                    ad.goal === 'messages'
                      ? 'Cost per Messaging Conversation Started'
                      : ad.goal === 'followers'
                        ? 'Cost per Follower'
                        : 'Cost per Engagement';
                  const costPerResult = resultCount > 0 ? ad.spentNGN / resultCount : 0;

                  return (
                    <div
                      key={ad.id}
                      className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3"
                    >
                      {/* Post header + Status */}
                      <div className="flex items-start gap-2.5">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-[#1877F2] font-bold text-xs flex items-center justify-center shrink-0">
                            AD
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-bold text-slate-900 line-clamp-2 leading-snug">
                            Post: &ldquo;{ad.postText}&rdquo;
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className={`text-[11px] font-bold flex items-center gap-1 ${
                                ad.status === 'active'
                                  ? 'text-emerald-600'
                                  : ad.status === 'paused'
                                    ? 'text-amber-600'
                                    : 'text-slate-500'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  ad.status === 'active'
                                    ? 'bg-emerald-500'
                                    : ad.status === 'paused'
                                      ? 'bg-amber-500'
                                      : 'bg-slate-400'
                                }`}
                              />
                              {ad.status === 'active'
                                ? 'Active'
                                : ad.status === 'paused'
                                  ? 'Paused'
                                  : 'Completed'}
                            </span>
                            {ad.isCloudConnected && (
                              <span className="text-[9.5px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-1.5 py-0.5 rounded">
                                Cloud
                              </span>
                            )}
                            {ad.clientNiche === 'tattoo' && (
                              <span className="text-[9.5px] font-bold text-violet-700 bg-violet-50 border border-violet-200 px-1.5 py-0.5 rounded">
                                Tattoo
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">· {ad.country}</span>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 space-y-2.5">
                        <p className="text-[11px] font-semibold text-slate-500">
                          Results for last 7 days
                        </p>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-[10px] text-slate-500 leading-tight">Reach</p>
                            <p className="text-[14px] font-extrabold text-slate-900 mt-0.5">
                              {(Number(ad.reach) || 0).toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-500 leading-tight">{resultLabel}</p>
                            <p className="text-[14px] font-extrabold text-slate-900 mt-0.5">
                              {(Number(resultCount) || 0).toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-500 leading-tight">{costLabel}</p>
                            <p className="text-[13px] font-extrabold text-slate-900 mt-0.5">
                              {formatNgn(costPerResult)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] text-slate-500 leading-tight">Spent</p>
                            <p className="text-[13px] font-extrabold text-slate-900 mt-0.5">
                              {formatNgn(ad.spentNGN)}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => setViewingAdInsights(ad)}
                          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-900 text-[12px] font-bold transition cursor-pointer"
                        >
                          View ad insights
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ======================== CONTENT TAB ======================== */}
        {activeTab === 'content' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <div>
                <h2 className="text-[15px] font-extrabold text-slate-900">Content</h2>
                <p className="text-[11px] text-slate-500">
                  Posts published by {identityName}
                </p>
              </div>
              <button
                onClick={() => setShowComposer(true)}
                className="px-3 py-1.5 rounded-xl bg-[#1877F2] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Create post
              </button>
            </div>

            {posts.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1877F2] flex items-center justify-center mx-auto">
                  <Layers className="w-6 h-6" />
                </div>
                <p className="text-[13px] font-bold text-slate-900">No posts yet</p>
                <p className="text-[11px] text-slate-500">
                  Tap the blue + button below to publish a post with text, photo, or music directly to Facebook.
                </p>
                <button
                  onClick={() => setShowComposer(true)}
                  className="px-4 py-2.5 rounded-xl bg-[#1877F2] text-white text-[12px] font-bold cursor-pointer"
                >
                  Create your first post
                </button>
              </div>
            ) : (
              posts.map((post) => {
                const postMediaKeys = getPostMediaKeys(post);
                const activeAdForPost = ads.find((a) => a.postId === post.id);
                return (
                  <div
                    key={post.id}
                    className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs"
                  >
                    {/* Author Header */}
                    <div className="p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {identityAvatarUrl ? (
                          <img
                            src={identityAvatarUrl}
                            alt=""
                            className="w-9 h-9 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {identityInitial}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-slate-900 truncate">
                            {post.authorName}
                          </p>
                          <p className="text-[10px] text-slate-500 flex items-center gap-1">
                            {formatShortTime(post.createdAt, nowSimMs)} · <Globe className="w-2.5 h-2.5" />
                          </p>
                        </div>
                      </div>
                      {activeAdForPost && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Boosted
                        </span>
                      )}
                    </div>

                    {/* Body */}
                    {post.bgGradient && postMediaKeys.length === 0 ? (
                      <div
                        className="px-5 py-10 text-center text-white font-bold text-[15px] leading-snug"
                        style={{ background: post.bgGradient }}
                      >
                        {post.text}
                      </div>
                    ) : (
                      <>
                        {post.text && (
                          <p className="px-3 pb-2.5 text-[13px] text-slate-800 whitespace-pre-wrap leading-relaxed">
                            {post.text}
                          </p>
                        )}
                        {postMediaKeys.length > 0 && (
                          <FbMultiPhotoGrid mediaKeys={postMediaKeys} source="post" variant="post" />
                        )}
                      </>
                    )}

                    {/* Attached Music */}
                    {post.musicTrack && (
                      <div className="mx-3 my-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-lg bg-gradient-to-br ${post.musicTrack.coverGradient} text-white flex items-center justify-center shrink-0`}
                        >
                          <Music className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-900 truncate">
                            {post.musicTrack.title}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {post.musicTrack.artist}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Messenger Bar */}
                    <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-500">Messenger</p>
                        <p className="text-[11px] font-bold text-slate-800 truncate">
                          Contact {post.authorName}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-slate-200/80 text-slate-700 text-[10px] font-bold">
                        Send message
                      </span>
                    </div>

                    {/* Boost Action Row */}
                    <div className="px-3 py-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          if (activeAdForPost) {
                            setViewingAdInsights(activeAdForPost);
                          } else {
                            handleStartBoostPost(post);
                          }
                        }}
                        className="text-[11px] font-semibold text-[#1877F2] cursor-pointer"
                      >
                        See insights and ads
                      </button>
                      <button
                        onClick={() => handleStartBoostPost(post)}
                        className="px-4 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-[12px] font-bold active:scale-[0.98] transition cursor-pointer"
                      >
                        Boost post
                      </button>
                    </div>

                    {/* Reactions Footer */}
                    <div className="px-3 py-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <ThumbsUp className="w-3.5 h-3.5" /> {post.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5" /> {post.comments?.length || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <Share2 className="w-3.5 h-3.5" /> {post.shares || 0}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ======================== INBOX TAB ======================== */}
        {activeTab === 'inbox' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-0.5">
              <div>
                <h2 className="text-[15px] font-extrabold text-slate-900">Inbox</h2>
                <p className="text-[11px] text-slate-500">
                  Ad replies & customer messages
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#1877F2]">
                {inboxThreads.length} chats
              </span>
            </div>

            {pendingToolDispatch && (() => {
              const maxSelectable =
                pendingToolDispatch.kind === 'video_call'
                  ? 1
                  : Math.max(1, pendingToolDispatch.maxContacts || 1);
              return (
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        {pendingToolDispatch.kind === 'video_call'
                          ? 'Start Video Call with Inbox Contact'
                          : pendingToolDispatch.kind === 'video_edit'
                            ? 'Send Video Edit to Inbox Contacts'
                            : 'Send Audio to Inbox Contacts'}
                      </p>
                      <p className="text-[10.5px] text-slate-600">
                        Select up to {maxSelectable} thread{maxSelectable > 1 ? 's' : ''} ({toolSelectedThreadIds.length}/{maxSelectable}).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        clearPendingToolDispatch();
                        setPendingToolDispatchState(null);
                        setToolSelectedThreadIds([]);
                      }}
                      className="text-[11px] font-bold text-rose-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  {inboxThreads.length === 0 ? (
                    <p className="text-[11px] text-slate-500">
                      No Inbox conversations yet. Boost a post with &ldquo;Get messages&rdquo; first so leads appear.
                    </p>
                  ) : (
                    <>
                      <div className="max-h-48 overflow-y-auto divide-y divide-blue-100 bg-white rounded-xl border border-blue-100">
                        {inboxThreads.map((t) => {
                          const checked = toolSelectedThreadIds.includes(t.id);
                          const atCap = !checked && toolSelectedThreadIds.length >= maxSelectable;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              disabled={atCap}
                              onClick={() =>
                                setToolSelectedThreadIds((prev) => {
                                  if (prev.includes(t.id)) {
                                    return prev.filter((id) => id !== t.id);
                                  }
                                  if (prev.length >= maxSelectable) return prev;
                                  return [...prev, t.id];
                                })
                              }
                              className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left ${
                                atCap ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer hover:bg-blue-50/50'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div
                                  className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                                  style={{ background: t.avatarBg }}
                                >
                                  {(t.leadName[0] || 'U').toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-slate-900 truncate">{t.leadName}</p>
                                  <p className="text-[10px] text-slate-500 truncate">{t.leadCountry}</p>
                                </div>
                              </div>
                              <div
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  checked ? 'bg-[#1877F2] border-[#1877F2] text-white' : 'border-slate-300'
                                }`}
                              >
                                {checked && <Check className="w-2.5 h-2.5" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={toolSelectedThreadIds.length === 0}
                        onClick={() => {
                          const toolAttachment: ToolsChatAttachment =
                            pendingToolDispatch.kind === 'video_call'
                              ? {
                                  kind: 'video_call',
                                  platform: 'Inbox',
                                  durationSec: pendingToolDispatch.durationSec,
                                  meName: pendingToolDispatch.meName,
                                  receiverName: pendingToolDispatch.receiverName,
                                  topic: pendingToolDispatch.topic,
                                  description: pendingToolDispatch.description,
                                }
                              : pendingToolDispatch.kind === 'video_edit'
                                ? {
                                    kind: 'video_edit',
                                    durationSec: pendingToolDispatch.durationSec,
                                    pictureVaultKey: pendingToolDispatch.pictureVaultKey,
                                    description: pendingToolDispatch.description,
                                  }
                                : {
                                    kind: 'audio',
                                    platform: 'Messenger',
                                    durationSec: pendingToolDispatch.durationSec,
                                    customVoice: pendingToolDispatch.customVoice,
                                    whatToSay: pendingToolDispatch.whatToSay,
                                  };

                          toolSelectedThreadIds.forEach((tid) => {
                            addMetaInboxMessage(tid, 'page', '', undefined, toolAttachment);
                          });
                          const sentCount = toolSelectedThreadIds.length;
                          consumeToolUsageAfterDispatch(pendingToolDispatch, sentCount);
                          const firstTid = toolSelectedThreadIds[0];
                          setPendingToolDispatchState(null);
                          setToolSelectedThreadIds([]);
                          reloadSuiteData();
                          if (firstTid) setSelectedThreadId(firstTid);
                          onTriggerNotification?.(
                            'Meta Business Suite',
                            `Sent to ${sentCount} Inbox thread(s). Script sent to Mail.`,
                            'Meta Business'
                          );
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#1877F2] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send ({toolSelectedThreadIds.length})</span>
                      </button>
                    </>
                  )}
                </div>
              );
            })()}

            {inboxThreads.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-[#1877F2] flex items-center justify-center mx-auto">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <p className="text-[13px] font-bold text-slate-900">No ad messages yet</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Boost a post with the &ldquo;Get messages&rdquo; goal. Leads from your target country will appear here naturally over time.
                </p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
                {inboxThreads.map((t) => {
                  const lastMsg = t.messages[t.messages.length - 1];
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        markMetaInboxThreadRead(t.id);
                        setSelectedThreadId(t.id);
                        reloadSuiteData();
                      }}
                      className="w-full p-3.5 flex items-center gap-3 text-left hover:bg-slate-50 transition cursor-pointer"
                    >
                      <div
                        className="w-11 h-11 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0 relative"
                        style={{ background: t.avatarBg }}
                      >
                        {(t.leadName[0] || 'U').toUpperCase()}
                        {t.unreadCount > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#1877F2] border-2 border-white" />
                        )}
                        {(t.tattooBot || t.elonBot) && (
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                              isThreadInActiveBurst(t, presenceNow) ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <p
                              className={`text-[13px] truncate ${
                                t.unreadCount > 0
                                  ? 'font-extrabold text-slate-900'
                                  : 'font-bold text-slate-800'
                              }`}
                            >
                              {t.leadName}
                            </p>
                            {t.isCloudThread && (
                              <span className="text-[8.5px] font-bold text-sky-700 bg-sky-100 px-1 py-0.5 rounded shrink-0">
                                Cloud
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatShortTime(t.updatedAt, nowSimMs)}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#1877F2] font-medium truncate">
                          {t.tattooBot || t.elonBot
                            ? `${getThreadPresenceLabel(t, presenceNow) || 'Away'} · ${t.leadCountry}`
                            : `${t.leadCountry} · ${t.leadGender === 'male' ? 'Male' : 'Female'}`}
                        </p>
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            t.unreadCount > 0 ? 'font-semibold text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {lastMsg
                            ? `${lastMsg.sender === 'page' ? 'You: ' : ''}${
                                lastMsg.toolAttachment?.kind === 'audio'
                                  ? '🎤 Voice message'
                                  : lastMsg.toolAttachment?.kind === 'video_call'
                                    ? '📹 Video call'
                                    : lastMsg.toolAttachment?.kind === 'video_edit'
                                      ? '🎬 Video'
                                      : lastMsg.text
                                        ? lastMsg.mediaKeys && lastMsg.mediaKeys.length > 0
                                          ? `📷 ${lastMsg.text}`
                                          : lastMsg.text
                                        : lastMsg.mediaKeys && lastMsg.mediaKeys.length > 1
                                          ? `Sent ${lastMsg.mediaKeys.length} photos`
                                          : 'Sent a photo'
                              }`
                            : 'No messages'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================== MORE TAB ======================== */}
        {activeTab === 'more' && (
          <div className="space-y-3">
            <h2 className="text-[15px] font-extrabold text-slate-900 px-0.5">Settings & More</h2>

            {/* Active Account & Billing */}
            <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 overflow-hidden">
              <button
                onClick={() => setShowIdentityPicker(true)}
                className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1877F2] flex items-center justify-center">
                    <UserPlus className="w-4.5 h-4.5" />
                  </div>
                  <div className="text-left">
                    <p className="text-[13px] font-bold text-slate-900">Switch Page / Profile</p>
                    <p className="text-[11px] text-slate-500">Active: {identityName}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={handleOpenAddBalance}
                className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Wallet className="w-4.5 h-4.5" />
                  </div>
                  <div className="text-left">
                    <p className="text-[13px] font-bold text-slate-900">Billing & Ad Balance</p>
                    <p className="text-[11px] text-slate-500">
                      {formatNgn(adBalance)}
                      {linkedCard ? ` · MoniPay •••• ${linkedCard.last4}` : ' · No card linked'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              {setActiveApp && (
                <button
                  onClick={() => setActiveApp('facebook')}
                  className="w-full p-3.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <ArrowUpRight className="w-4.5 h-4.5" />
                    </div>
                    <div className="text-left">
                      <p className="text-[13px] font-bold text-slate-900">Open Facebook App</p>
                      <p className="text-[11px] text-slate-500">View your Page & posts live on Facebook</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>
              )}
            </div>

            {/* Switch Saved Facebook Profile List */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 space-y-2.5">
              <p className="text-[12px] font-bold text-slate-800">Saved Facebook Profiles</p>
              <div className="space-y-1.5">
                {allAccounts
                  .filter((a) => !a.disabled)
                  .map((acc) => {
                    const isCurrent = acc.id === activeAccount.id;
                    return (
                      <button
                        key={acc.id}
                        onClick={() => handleSelectAccountLogin(acc)}
                        className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                          isCurrent
                            ? 'border-[#1877F2] bg-blue-50/50'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-[12px] font-bold text-slate-900 truncate">
                            {acc.fullName}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {acc.email || acc.mobile}
                          </p>
                        </div>
                        {isCurrent && (
                          <span className="text-[10px] font-bold text-[#1877F2]">Active</span>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Log out */}
            <button
              onClick={() => {
                setMetaSuiteAccountId(null);
                setActiveAccount(null);
              }}
              className="w-full py-3 rounded-2xl bg-white border border-rose-200 text-rose-600 text-[12px] font-bold flex items-center justify-center gap-2 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Log out of {activeAccount.fullName}
            </button>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* BOTTOM NAVIGATION BAR (4 ICONS + FLOATING CENTER BLUE + BUTTON)       */}
      {/* ===================================================================== */}
      <div className="absolute bottom-0 inset-x-0 bg-white border-t border-slate-200 px-2 pt-1.5 pb-5 flex items-end justify-around z-20">
        {/* 1. Home (Page Initial Avatar) */}
        <button
          onClick={() => {
            setSelectedThreadId(null);
            setActiveTab('home');
          }}
          className={`flex flex-col items-center gap-0.5 w-14 cursor-pointer ${
            activeTab === 'home' ? 'text-[#1877F2]' : 'text-slate-500'
          }`}
        >
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold border-2 ${
              activeTab === 'home'
                ? 'bg-[#1877F2] text-white border-blue-200'
                : 'bg-slate-200 text-slate-700 border-transparent'
            }`}
          >
            {identityInitial}
          </div>
          <span className="text-[10px] font-semibold">Home</span>
        </button>

        {/* 2. Content */}
        <button
          onClick={() => {
            setSelectedThreadId(null);
            setActiveTab('content');
          }}
          className={`flex flex-col items-center gap-0.5 w-14 cursor-pointer ${
            activeTab === 'content' ? 'text-[#1877F2]' : 'text-slate-500'
          }`}
        >
          <Layers className="w-5.5 h-5.5" />
          <span className="text-[10px] font-semibold">Content</span>
        </button>

        {/* Center Floating Blue + Button */}
        <button
          onClick={() => setShowComposer(true)}
          aria-label="Create post"
          className="-mt-4 w-11 h-11 rounded-2xl bg-[#1877F2] hover:bg-[#166FE5] text-white shadow-lg shadow-blue-500/35 flex items-center justify-center active:scale-95 transition cursor-pointer"
        >
          <Plus className="w-6 h-6 stroke-[2.6]" />
        </button>

        {/* 3. Inbox */}
        <button
          onClick={() => setActiveTab('inbox')}
          className={`flex flex-col items-center gap-0.5 w-14 relative cursor-pointer ${
            activeTab === 'inbox' ? 'text-[#1877F2]' : 'text-slate-500'
          }`}
        >
          <div className="relative">
            <MessageCircle className="w-5.5 h-5.5" />
            {unreadInboxTotal > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                {unreadInboxTotal > 9 ? '9+' : unreadInboxTotal}
              </span>
            )}
          </div>
          <span className="text-[10px] font-semibold">Inbox</span>
        </button>

        {/* 4. More */}
        <button
          onClick={() => {
            setSelectedThreadId(null);
            setActiveTab('more');
          }}
          className={`flex flex-col items-center gap-0.5 w-14 cursor-pointer ${
            activeTab === 'more' ? 'text-[#1877F2]' : 'text-slate-500'
          }`}
        >
          <Menu className="w-5.5 h-5.5" />
          <span className="text-[10px] font-semibold">More</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* MODALS & SHEETS                                                       */}
      {/* ===================================================================== */}

      {/* Add Balance Modal */}
      {showAddBalance && renderAddBalanceModal()}

      {/* Switch Page / Profile Sheet */}
      {showIdentityPicker && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-slate-900">Select Page or Profile</h3>
              <button
                onClick={() => setShowIdentityPicker(false)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => handleSwitchIdentityPage(null)}
                className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer ${
                  !activePage ? 'border-[#1877F2] bg-blue-50/50' : 'border-slate-200'
                }`}
              >
                <div className="text-left">
                  <p className="text-[13px] font-bold text-slate-900">{activeAccount.fullName}</p>
                  <p className="text-[11px] text-slate-500">Personal Facebook Profile</p>
                </div>
                {!activePage && <Check className="w-4 h-4 text-[#1877F2]" />}
              </button>

              {activeAccount.pages.map((pg) => {
                const selected = activePage?.id === pg.id;
                return (
                  <button
                    key={pg.id}
                    onClick={() => handleSwitchIdentityPage(pg.id)}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between cursor-pointer ${
                      selected ? 'border-[#1877F2] bg-blue-50/50' : 'border-slate-200'
                    }`}
                  >
                    <div className="text-left">
                      <p className="text-[13px] font-bold text-slate-900">{pg.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {pg.category} · {(Number(pg.followersCount) || 0).toLocaleString()} followers
                      </p>
                    </div>
                    {selected && <Check className="w-4 h-4 text-[#1877F2]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Ad Insights Sheet */}
      {viewingAdInsights && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-3xl p-4 space-y-3.5 max-h-[85%] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-slate-900">Ad Insights</h3>
              <button
                onClick={() => setViewingAdInsights(null)}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <p className="text-[12px] font-bold text-slate-900">
                &ldquo;{viewingAdInsights.postText}&rdquo;
              </p>
              <p className="text-[11px] text-slate-500">
                Goal:{' '}
                {viewingAdInsights.goal === 'messages'
                  ? 'Get messages'
                  : viewingAdInsights.goal === 'followers'
                    ? 'Get Followers'
                    : 'Get engagement'}{' '}
                · {viewingAdInsights.country} ({viewingAdInsights.minAge}–{viewingAdInsights.maxAge}) ·{' '}
                {viewingAdInsights.gender === 'all'
                  ? 'All genders'
                  : `${viewingAdInsights.gender} (80% target)`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-[10px] text-slate-500">Reach</p>
                <p className="text-[16px] font-extrabold text-slate-900">
                  {(Number(viewingAdInsights.reach) || 0).toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-[10px] text-slate-500">Total Spent</p>
                <p className="text-[16px] font-extrabold text-slate-900">
                  {formatNgn(viewingAdInsights.spentNGN)}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-[10px] text-slate-500">Daily Budget</p>
                <p className="text-[14px] font-extrabold text-[#1877F2]">
                  {formatNgn(viewingAdInsights.dailyBudgetNGN, 0)}/day
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200">
                <p className="text-[10px] text-slate-500">Schedule</p>
                <p className="text-[13px] font-bold text-slate-900 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {viewingAdInsights.durationMode === 'continuous'
                    ? 'Continuous'
                    : `${viewingAdInsights.durationDays} days`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {viewingAdInsights.status !== 'completed' && (
                <button
                  onClick={() => {
                    const nextStatus = viewingAdInsights.status === 'active' ? 'paused' : 'active';
                    updateMetaAdStatus(viewingAdInsights.id, nextStatus);
                    setViewingAdInsights({ ...viewingAdInsights, status: nextStatus });
                    reloadSuiteData();
                  }}
                  className="py-2.5 rounded-xl bg-slate-900 text-white text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {viewingAdInsights.status === 'active' ? (
                    <>
                      <Pause className="w-3.5 h-3.5" /> Pause Ad
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" /> Resume Ad
                    </>
                  )}
                </button>
              )}
              <button
                onClick={() => {
                  deleteMetaAd(viewingAdInsights.id);
                  setViewingAdInsights(null);
                  reloadSuiteData();
                }}
                className="py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Ad
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Post Composer Modal (+ Floating Button) */}
      {showComposer && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col overflow-hidden">
          <div className="pt-12 pb-3 px-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <button
              onClick={() => {
                setShowComposer(false);
                setShowMusicPicker(false);
              }}
              className="text-[13px] font-semibold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <h3 className="text-[14px] font-bold text-slate-900">Create Post</h3>
            <button
              onClick={handlePublishPost}
              disabled={
                isPublishingPost ||
                (!composerText.trim() && composerPhotos.length === 0 && !composerMusic)
              }
              className={`px-3.5 py-1.5 rounded-lg text-[12px] font-bold transition cursor-pointer ${
                composerText.trim() || composerPhotos.length > 0 || composerMusic
                  ? 'bg-[#1877F2] text-white'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isPublishingPost ? 'Posting...' : 'Publish'}
            </button>
          </div>

          {showMusicPicker ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-3 border-b border-slate-200 flex items-center gap-2">
                <button
                  onClick={() => setShowMusicPicker(false)}
                  className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex-1 flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-1.5">
                  <Search className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={musicSearch}
                    onChange={(e) => setMusicSearch(e.target.value)}
                    placeholder="Search Music app & tracks..."
                    className="bg-transparent text-[12px] w-full outline-none"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                {filteredTracks.map((track) => (
                  <button
                    key={track.id}
                    onClick={() => {
                      setComposerMusic(track);
                      setShowMusicPicker(false);
                    }}
                    className="w-full p-3 flex items-center gap-3 text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${track.coverGradient} text-white flex items-center justify-center shrink-0`}
                    >
                      <Music className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-bold text-slate-900 truncate">{track.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {track.artist} · {track.album || 'Music'}
                      </p>
                    </div>
                    {composerMusic?.id === track.id && <Check className="w-4 h-4 text-[#1877F2]" />}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center gap-2.5">
                {identityAvatarUrl ? (
                  <img src={identityAvatarUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white font-bold flex items-center justify-center">
                    {identityInitial}
                  </div>
                )}
                <div>
                  <p className="text-[13px] font-bold text-slate-900">{identityName}</p>
                  <p className="text-[10px] text-slate-500">Publishing to Facebook · Public</p>
                </div>
              </div>

              {/* Post Input */}
              {composerBgId !== 'none' && composerPhotos.length === 0 ? (
                <div
                  className="rounded-2xl p-6 min-h-[160px] flex items-center justify-center"
                  style={{
                    background: POST_BG_PRESETS.find((p) => p.id === composerBgId)?.gradient,
                  }}
                >
                  <textarea
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder="What's on your mind?"
                    rows={4}
                    className="w-full bg-transparent text-center text-white placeholder:text-white/75 font-bold text-[16px] outline-none resize-none"
                  />
                </div>
              ) : (
                <textarea
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  placeholder="Write something to publish to Facebook..."
                  rows={5}
                  className="w-full text-[14px] text-slate-900 placeholder:text-slate-400 outline-none resize-none"
                />
              )}

              {/* Multi-Photo Preview Grid */}
              {composerPhotos.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600">
                      {composerPhotos.length} photo{composerPhotos.length > 1 ? 's' : ''} attached
                    </span>
                    <div className="flex items-center gap-2">
                      {composerPhotos.length < 12 && (
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="text-[11px] font-bold text-[#1877F2] flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add more
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setComposerPhotos([])}
                        className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div
                    className={`grid gap-1.5 ${
                      composerPhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                    }`}
                  >
                    {composerPhotos.map((item) => (
                      <div
                        key={item.id}
                        className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                      >
                        <img
                          src={item.previewUrl}
                          alt=""
                          className={`w-full object-cover ${
                            composerPhotos.length === 1 ? 'max-h-60' : 'h-32'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setComposerPhotos((prev) => prev.filter((p) => p.id !== item.id))
                          }
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Music Preview */}
              {composerMusic && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg bg-gradient-to-br ${composerMusic.coverGradient} text-white flex items-center justify-center shrink-0`}
                    >
                      <Music className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[12px] font-bold text-slate-900 truncate">
                        {composerMusic.title}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">{composerMusic.artist}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setComposerMusic(null)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Background Color Strip */}
              {composerPhotos.length === 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {POST_BG_PRESETS.map((bg) => (
                    <button
                      key={bg.id}
                      onClick={() => setComposerBgId(bg.id)}
                      className={`w-8 h-8 rounded-lg shrink-0 border-2 cursor-pointer ${
                        composerBgId === bg.id ? 'border-[#1877F2] scale-105' : 'border-slate-200'
                      }`}
                      style={{
                        background: bg.gradient || '#F1F5F9',
                      }}
                      title={bg.label}
                    />
                  ))}
                </div>
              )}

              {/* Media Attachments */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  onClick={() => photoInputRef.current?.click()}
                  className="py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-[12px] font-bold flex items-center justify-center gap-2 hover:bg-slate-100 cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-emerald-600" />
                  {composerPhotos.length > 0 ? `Photos (${composerPhotos.length})` : 'Photos'}
                </button>
                <button
                  onClick={() => setShowMusicPicker(true)}
                  className="py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-[12px] font-bold flex items-center justify-center gap-2 hover:bg-slate-100 cursor-pointer"
                >
                  <Music className="w-4 h-4 text-rose-500" />
                  Music
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
