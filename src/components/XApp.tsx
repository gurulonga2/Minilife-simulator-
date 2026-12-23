import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Home,
  Search,
  Sparkles,
  Bell,
  Mail,
  User as UserIcon,
  BadgeCheck,
  Bookmark,
  ListChecks,
  Users,
  Clock,
  BarChart3,
  Megaphone,
  Settings,
  LogOut,
  MapPin,
  Link2,
  Calendar,
  ArrowLeft,
  Plus,
  Heart,
  Repeat2,
  MessageCircle,
  Eye,
  Share,
  Camera,
  X as CloseIcon,
  Copy,
  Check,
  CreditCard,
  Shield,
  Cake,
  ChevronRight,
  Moon,
  Sun,
  Image as ImageIcon,
  Rocket,
  Send,
  TrendingUp,
  Lock,
} from 'lucide-react';
import {
  XUser,
  XPost,
  XActiveAdCampaign,
  XPostComment,
  XChatThread,
  XNotificationItem,
  XThemeMode,
  XPremiumTierId,
  XPremiumTierConfig,
  XBillingCycle,
  XAdObjective,
  XCheckoutSession,
  X_PREMIUM_TIERS,
  NIGERIAN_STATES,
  DEFAULT_X_LOCATION,
  X_STATE_EVENT,
  readXUser,
  readXTheme,
  writeXTheme,
  readXTimeline,
  readXForYouFeed,
  readXFollowingFeed,
  readXFollowingList,
  readXUserPosts,
  ensureForYouFeed,
  toggleFollowXAccount,
  readXActiveAds,
  readXPostComments,
  addUserCommentToXPost,
  readXChats,
  sendXChatMessage,
  markXChatRead,
  readXNotifications,
  markAllXNotificationsRead,
  readXCheckoutSession,
  registerXAccount,
  loginXAccount,
  updateXUserProfile,
  logoutXUser,
  createXPost,
  toggleXPostInteraction,
  createXPremiumCheckoutSession,
  createXAdsCheckoutSession,
  clearXCheckoutSession,
  findMatchingXMoniPayTransfer,
  completeXCheckoutPayment,
  processActiveXAdsTick,
  processPendingWaHandoffs,
  readActiveWhatsAppPhone,
  buildWaHandoffMessage,
  WHATSAPP_PROFILE_EVENT,
  formatAdRemaining,
  resolveDisplayedLocation,
  formatNGN,
  formatRelativeXTime,
  formatJoinDate,
  formatCompactCount,
  getGeneratedXAvatarUrl,
  getFallbackXAvatarUrl,
} from '../lib/x';
import {
  WORLD_COUNTRIES,
  DEFAULT_AD_COUNTRY,
  findWorldCountry,
} from '../lib/worldLocations';
import { saveXMedia, getXMediaUrl } from '../lib/xMediaDb';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';

interface XAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  setActiveApp?: (appId: string | null) => void;
}

type XTab = 'home' | 'search' | 'grok' | 'notifications' | 'chats';
type XOverlay =
  | null
  | 'profile'
  | 'editProfile'
  | 'premium'
  | 'ads'
  | 'settings'
  | 'compose'
  | 'postDetail'
  | 'chatThread'
  | 'lists'
  | 'communities'
  | 'history'
  | 'creatorStudio';

const XBrandGlyph: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const XVerifiedBadge: React.FC<{ tier?: XPremiumTierId | null; className?: string }> = ({
  tier,
  className = 'w-4 h-4',
}) => {
  if (!tier) return null;
  const isYellow = tier === 'ultra';
  return (
    <BadgeCheck
      className={`${className} shrink-0 ${
        isYellow
          ? 'text-yellow-400 fill-yellow-400/20'
          : 'text-[#1D9BF0] fill-[#1D9BF0]/20'
      }`}
    />
  );
};

const XMediaAvatar: React.FC<{
  mediaId?: string | null;
  avatarUrl?: string | null;
  handle?: string | null;
  autoGeneratePhoto?: boolean;
  fallbackColor?: string;
  sizeClass?: string;
  isDark: boolean;
}> = ({
  mediaId,
  avatarUrl,
  handle,
  autoGeneratePhoto = false,
  fallbackColor,
  sizeClass = 'w-9 h-9',
  isDark,
}) => {
  const [idbUrl, setIdbUrl] = useState<string | null>(null);
  const [imgStage, setImgStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    let active = true;
    if (!mediaId) {
      setIdbUrl(null);
      return;
    }
    getXMediaUrl(mediaId).then((resolved) => {
      if (active) setIdbUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [mediaId]);

  useEffect(() => {
    setImgStage(0);
  }, [avatarUrl, handle, autoGeneratePhoto]);

  const primaryRemoteUrl =
    avatarUrl || (autoGeneratePhoto && handle ? getGeneratedXAvatarUrl(handle) : null);
  const fallbackRemoteUrl = handle ? getFallbackXAvatarUrl(handle) : null;
  const resolvedSrc =
    idbUrl ||
    (imgStage === 0 ? primaryRemoteUrl : imgStage === 1 ? fallbackRemoteUrl : null);

  if (resolvedSrc) {
    return (
      <img
        src={resolvedSrc}
        alt={handle ? `@${handle}` : 'Profile avatar'}
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        onError={() => {
          if (!idbUrl) {
            setImgStage((prev) => (prev === 0 && fallbackRemoteUrl ? 1 : 2));
          }
        }}
        className={`${sizeClass} rounded-full object-cover shrink-0 border ${
          isDark ? 'border-zinc-800' : 'border-zinc-200'
        }`}
      />
    );
  }

  return (
    <div
      style={fallbackColor ? { backgroundColor: fallbackColor } : undefined}
      className={`${sizeClass} rounded-full flex items-center justify-center shrink-0 border font-bold text-xs ${
        fallbackColor
          ? 'text-white border-transparent'
          : isDark
          ? 'bg-zinc-800 text-zinc-400 border-zinc-700'
          : 'bg-zinc-200 text-zinc-500 border-zinc-300'
      }`}
    >
      {handle ? handle.slice(0, 2).toUpperCase() : <UserIcon className="w-[52%] h-[52%]" />}
    </div>
  );
};

const XMediaImage: React.FC<{
  mediaId?: string | null;
  alt: string;
  className?: string;
}> = ({ mediaId, alt, className = 'w-full h-full object-cover' }) => {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!mediaId) {
      setUrl(null);
      return;
    }
    getXMediaUrl(mediaId).then((resolved) => {
      if (active) setUrl(resolved);
    });
    return () => {
      active = false;
    };
  }, [mediaId]);

  if (!url) return null;
  return <img src={url} alt={alt} loading="lazy" decoding="async" className={className} />;
};

export const XApp: React.FC<XAppProps> = ({
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [user, setUser] = useState<XUser | null>(() => readXUser());
  const [theme, setTheme] = useState<XThemeMode>(() => readXTheme());
  const [timeline, setTimeline] = useState<XPost[]>(() => readXTimeline());
  const [forYouFeed, setForYouFeed] = useState<XPost[]>(() => readXForYouFeed());
  const [followingFeed, setFollowingFeed] = useState<XPost[]>(() => readXFollowingFeed());
  const [followingList, setFollowingList] = useState<string[]>(() => readXFollowingList());
  const [userOwnedPosts, setUserOwnedPosts] = useState<XPost[]>(() => readXUserPosts());
  const [activeAds, setActiveAds] = useState<XActiveAdCampaign[]>(() => readXActiveAds());
  const [allComments, setAllComments] = useState<XPostComment[]>(() => readXPostComments());
  const [chats, setChats] = useState<XChatThread[]>(() => readXChats());
  const [xNotifications, setXNotifications] = useState<XNotificationItem[]>(() => readXNotifications());
  const [checkoutSession, setCheckoutSession] = useState<XCheckoutSession | null>(() =>
    readXCheckoutSession()
  );

  const [activeTab, setActiveTab] = useState<XTab>('home');
  const [homeSubTab, setHomeSubTab] = useState<'forYou' | 'following'>('forYou');
  const [profileSubTab, setProfileSubTab] = useState<'posts' | 'boosted' | 'likes'>('posts');
  const [adsSubTab, setAdsSubTab] = useState<'campaigns' | 'create'>('campaigns');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<XOverlay>(null);

  // Interactive post detail & chat thread states
  const [detailPostId, setDetailPostId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatDraft, setChatDraft] = useState('');

  // Live VPN + simulated time state
  const [simNowMs, setSimNowMs] = useState<number>(() => getSimulatedTime());
  const [locationTick, setLocationTick] = useState(0);

  // Auth form state
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [authFullName, setAuthFullName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authAccountName, setAuthAccountName] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Compose post state
  const [composeText, setComposeText] = useState('');
  const [composeImageId, setComposeImageId] = useState<string | null>(null);
  const composeFileRef = useRef<HTMLInputElement | null>(null);

  // Edit profile modal state
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editLocation, setEditLocation] = useState(DEFAULT_X_LOCATION);
  const [editWebsite, setEditWebsite] = useState('');
  const [editBirthDate, setEditBirthDate] = useState('');
  const [editProfileImgId, setEditProfileImgId] = useState<string | null>(null);
  const [editCoverImgId, setEditCoverImgId] = useState<string | null>(null);
  const profileFileRef = useRef<HTMLInputElement | null>(null);
  const coverFileRef = useRef<HTMLInputElement | null>(null);

  // Premium modal state
  const [billingCycle, setBillingCycle] = useState<XBillingCycle>('monthly');

  // Ads modal state
  const [selectedAdPostId, setSelectedAdPostId] = useState<string>('');
  const [adBudgetInput, setAdBudgetInput] = useState<string>('1000');
  const [adDurationInput, setAdDurationInput] = useState<string>('3');
  const [adObjective, setAdObjective] = useState<XAdObjective>('Views');
  const [adTargetCountry, setAdTargetCountry] = useState<string>(DEFAULT_AD_COUNTRY.name);
  const [adCountrySearch, setAdCountrySearch] = useState<string>('');
  const [adFormError, setAdFormError] = useState<string | null>(null);

  // Dynamically synced WhatsApp phone number for X Chat handoff quick-reply
  const [waPhone, setWaPhone] = useState<string>(() => readActiveWhatsAppPhone());

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Checkout UI feedback
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [checkoutStatusMsg, setCheckoutStatusMsg] = useState<string | null>(null);
  const [toastBanner, setToastBanner] = useState<string | null>(null);

  const filteredCountries = useMemo(() => {
    const q = adCountrySearch.trim().toLowerCase();
    if (!q) return WORLD_COUNTRIES;
    return WORLD_COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.dialCode.includes(q)
    );
  }, [adCountrySearch]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = (msg: string) => {
    setToastBanner(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastBanner(null);
      toastTimerRef.current = null;
    }, 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const refreshAllAccountState = (nowMs: number = getSimulatedTime()) => {
    ensureForYouFeed(nowMs);
    setUser(readXUser());
    setTheme(readXTheme());
    setTimeline(readXTimeline(nowMs));
    setForYouFeed(readXForYouFeed(nowMs));
    setFollowingFeed(readXFollowingFeed(nowMs));
    setFollowingList(readXFollowingList());
    setUserOwnedPosts(readXUserPosts());
    setActiveAds(readXActiveAds());
    setAllComments(readXPostComments());
    setChats(readXChats());
    setXNotifications(readXNotifications());
    setCheckoutSession(readXCheckoutSession());
    setWaPhone(readActiveWhatsAppPhone());
  };

  // Sync global X state, simulated time, VPN updates, WhatsApp phone, For You 10-min regen, and active ad catch-up
  // Background ticks are driven by the single consolidated OS scheduler (fires X_STATE_EVENT on change).
  useEffect(() => {
    const syncState = () => {
      const nowMs = getSimulatedTime();
      setSimNowMs(nowMs);
      refreshAllAccountState(nowMs);
    };
    const syncWaProfile = () => {
      setWaPhone(readActiveWhatsAppPhone());
    };
    const syncTimeAndGrow = () => {
      const nowMs = getSimulatedTime();
      setSimNowMs(nowMs);
      setWaPhone(readActiveWhatsAppPhone());
      const { regenerated } = ensureForYouFeed(nowMs);
      const summary = processActiveXAdsTick(nowMs);
      const converted = processPendingWaHandoffs(nowMs);
      if (converted.length > 0) {
        converted.forEach((lead) => {
          onTriggerNotification('WhatsApp', `${lead.peerName}: ${lead.waOpeningMessage}`);
        });
      }
      if (regenerated || summary.changed || converted.length > 0) {
        refreshAllAccountState(nowMs);
      }
    };
    const syncVpn = () => setLocationTick((t) => t + 1);

    syncTimeAndGrow();
    window.addEventListener(X_STATE_EVENT, syncState);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, syncTimeAndGrow);
    window.addEventListener('vpn_status_changed', syncVpn);
    window.addEventListener(WHATSAPP_PROFILE_EVENT, syncWaProfile);
    window.addEventListener('storage', syncState);
    window.addEventListener('storage', syncVpn);

    return () => {
      window.removeEventListener(X_STATE_EVENT, syncState);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, syncTimeAndGrow);
      window.removeEventListener('vpn_status_changed', syncVpn);
      window.removeEventListener(WHATSAPP_PROFILE_EVENT, syncWaProfile);
      window.removeEventListener('storage', syncState);
      window.removeEventListener('storage', syncVpn);
    };
  }, []);

  // Poll MoniPay transactions when an X checkout session is open
  useEffect(() => {
    if (!checkoutSession) return;

    const checkPayment = () => {
      const matchedTxId = findMatchingXMoniPayTransfer(checkoutSession);
      if (!matchedTxId) return;

      const result = completeXCheckoutPayment(checkoutSession, matchedTxId);
      setCheckoutSession(null);
      setCheckoutStatusMsg(null);
      refreshAllAccountState(getSimulatedTime());

      if (result.kind === 'premium' && result.user) {
        const tierObj = X_PREMIUM_TIERS.find((t) => t.id === result.user?.premiumTier);
        const badgeLabel = tierObj?.checkmarkColor === 'yellow' ? 'Yellow Checkmark' : 'Blue Checkmark';
        const msg = `X ${tierObj?.name || 'Premium'} activated! ${badgeLabel} unlocked.`;
        onTriggerNotification('X Subscriptions', msg);
        addLog(`X: Subscribed to ${tierObj?.name || 'Premium'}`);
        showToast(msg);
        setActiveOverlay('profile');
      } else if (result.kind === 'ads') {
        const msg = `Ad campaign live (${checkoutSession.adObjective}) for ${formatNGN(
          checkoutSession.amountNGN
        )}. Organic promotion has started!`;
        onTriggerNotification('X Ads', msg);
        addLog(`X Ads: Started campaign (${checkoutSession.adObjective})`);
        showToast('Ad campaign is now live & promoting!');
        setAdsSubTab('campaigns');
        setActiveOverlay('ads');
      }
    };

    checkPayment();
    const interval = setInterval(checkPayment, 1200);
    window.addEventListener('monipay_external_update', checkPayment);
    window.addEventListener('storage', checkPayment);

    return () => {
      clearInterval(interval);
      window.removeEventListener('monipay_external_update', checkPayment);
      window.removeEventListener('storage', checkPayment);
    };
  }, [checkoutSession, onTriggerNotification, addLog]);

  const effectiveLocation = useMemo(() => {
    void locationTick;
    return resolveDisplayedLocation(user?.location, user?.isNativeLocation);
  }, [user?.location, user?.isNativeLocation, locationTick]);

  const forYouDisplayPosts = useMemo(() => {
    const seen = new Set<string>();
    const combined: XPost[] = [];
    for (const p of userOwnedPosts) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    for (const p of forYouFeed) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
    }
    return combined;
  }, [userOwnedPosts, forYouFeed]);

  const isDark = theme === 'black';
  const bgMain = isDark ? 'bg-black text-white' : 'bg-white text-zinc-950';
  const borderHair = isDark ? 'border-zinc-800' : 'border-zinc-200';
  const textMuted = isDark ? 'text-zinc-500' : 'text-zinc-500';
  const surfaceCard = isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200';
  const inputSurface = isDark
    ? 'bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500'
    : 'bg-zinc-100 border-zinc-200 text-zinc-950 placeholder:text-zinc-400';

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = registerXAccount({
      fullName: authFullName,
      email: authEmail,
      username: authUsername,
      password: authPassword,
      accountName: authAccountName,
    });
    if ('error' in res) {
      setAuthError(res.error);
      return;
    }
    setActiveOverlay(null);
    setActiveTab('home');
    setHomeSubTab('forYou');
    setActiveChatId(null);
    setDetailPostId(null);
    setSelectedAdPostId('');
    setAuthFullName('');
    setAuthEmail('');
    setAuthUsername('');
    setAuthPassword('');
    setAuthAccountName('');
    refreshAllAccountState(getSimulatedTime());
    addLog(`X: Signed up as @${res.user.username}`);
    onTriggerNotification('Welcome to X', `Signed in as ${res.user.accountName} (@${res.user.username})`);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = loginXAccount(loginIdentifier, loginPassword);
    if ('error' in res) {
      setAuthError(res.error);
      return;
    }
    setActiveOverlay(null);
    setActiveTab('home');
    setHomeSubTab('forYou');
    setActiveChatId(null);
    setDetailPostId(null);
    setSelectedAdPostId('');
    setLoginIdentifier('');
    setLoginPassword('');
    refreshAllAccountState(getSimulatedTime());
    addLog(`X: Logged in as @${res.user.username}`);
  };

  const openEditProfile = () => {
    if (!user) return;
    setEditName(user.accountName || user.fullName);
    setEditBio(user.bio || '');
    setEditLocation(
      user.isNativeLocation
        ? user.location || 'United States'
        : NIGERIAN_STATES.includes(user.location)
          ? user.location
          : DEFAULT_X_LOCATION
    );
    setEditWebsite(user.website || '');
    setEditBirthDate(user.birthDate || '');
    setEditProfileImgId(user.profileImageId || null);
    setEditCoverImgId(user.coverImageId || null);
    setActiveOverlay('editProfile');
  };

  const handleUploadMediaToIDB = async (
    file: File | undefined,
    prefix: string,
    onSaved: (mediaId: string) => void
  ) => {
    if (!file) return;
    const id = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    await saveXMedia(id, file);
    onSaved(id);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateXUserProfile({
      accountName: editName.trim() || user?.accountName || user?.fullName || 'User',
      bio: editBio.trim(),
      location: user?.isNativeLocation
        ? user.location
        : editLocation || DEFAULT_X_LOCATION,
      website: editWebsite.trim(),
      birthDate: editBirthDate.trim(),
      profileImageId: editProfileImgId,
      coverImageId: editCoverImgId,
    });
    if (updated) {
      refreshAllAccountState(getSimulatedTime());
      showToast('Profile updated');
      setActiveOverlay('profile');
    }
  };

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createXPost(composeText, composeImageId);
    if (!created) return;
    setComposeText('');
    setComposeImageId(null);
    refreshAllAccountState(getSimulatedTime());
    setActiveOverlay(null);
    setActiveTab('home');
    showToast('Your post was sent');
  };

  const handleOpenAdsModal = (preselectPostId?: string) => {
    refreshAllAccountState(getSimulatedTime());
    const currentU = readXUser();
    const currentHandle = currentU?.username.toLowerCase() || '';
    const owned = readXUserPosts().filter(
      (p) => p.authorUsername.toLowerCase() === currentHandle
    );
    const campaigns = readXActiveAds();
    const validPreselect =
      preselectPostId && owned.some((p) => p.id === preselectPostId)
        ? preselectPostId
        : owned[0]?.id || '';
    setSelectedAdPostId(validPreselect);
    setAdBudgetInput('1000');
    setAdDurationInput('3');
    setAdObjective('Views');
    setAdFormError(null);
    setAdsSubTab(preselectPostId ? 'create' : campaigns.length > 0 ? 'campaigns' : 'create');
    setIsDrawerOpen(false);
    setActiveOverlay('ads');
  };

  const handleOpenPostDetail = (postId: string) => {
    setDetailPostId(postId);
    setReplyDraft('');
    setAllComments(readXPostComments());
    setActiveOverlay('postDetail');
  };

  const handleOpenChatThread = (threadId: string) => {
    setChats(markXChatRead(threadId));
    setActiveChatId(threadId);
    setChatDraft('');
    setActiveOverlay('chatThread');
  };

  const handleLaunchAdCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setAdFormError(null);

    if (!selectedAdPostId) {
      setAdFormError('Select a post from your timeline to promote.');
      return;
    }
    const budget = Number(adBudgetInput);
    if (!Number.isFinite(budget) || budget < 1000) {
      setAdFormError('Minimum daily budget is ₦1,000 per day.');
      return;
    }
    const days = Math.floor(Number(adDurationInput));
    if (!Number.isFinite(days) || days < 1) {
      setAdFormError('Duration must be at least 1 day.');
      return;
    }

    const session = createXAdsCheckoutSession({
      postId: selectedAdPostId,
      budgetPerDay: budget,
      durationDays: days,
      objective: adObjective,
      targetCountry: adTargetCountry,
    });
    setCheckoutSession(session);
    setCheckoutStatusMsg(null);
  };

  const handleStartPremiumCheckout = (tier: XPremiumTierConfig) => {
    const session = createXPremiumCheckoutSession(tier, billingCycle);
    setCheckoutSession(session);
    setCheckoutStatusMsg(null);
  };

  const handleLogout = () => {
    logoutXUser();
    setUser(null);
    setChats([]);
    setXNotifications([]);
    setActiveAds([]);
    setAllComments([]);
    setFollowingList([]);
    setFollowingFeed([]);
    setUserOwnedPosts([]);
    setCheckoutSession(null);
    setActiveChatId(null);
    setDetailPostId(null);
    setIsDrawerOpen(false);
    setActiveOverlay(null);
    setAuthMode('login');
    setAuthError(null);
  };

  const handleManualVerifyCheckout = () => {
    if (!checkoutSession) return;
    const matched = findMatchingXMoniPayTransfer(checkoutSession);
    if (!matched) {
      setCheckoutStatusMsg(
        `No matching ₦${checkoutSession.amountNGN.toLocaleString()} MoniPay transfer to ${checkoutSession.accountNumber} found yet.`
      );
      return;
    }
    const result = completeXCheckoutPayment(checkoutSession, matched);
    setCheckoutSession(null);
    setCheckoutStatusMsg(null);
    refreshAllAccountState(getSimulatedTime());
    if (result.kind === 'premium') {
      showToast('Subscription activated!');
      setActiveOverlay('profile');
    } else {
      showToast('Post promoted cleanly!');
      setAdsSubTab('campaigns');
      setActiveOverlay('ads');
    }
  };

  // =========================================================================
  // AUTH GATE SCREEN (Unauthenticated)
  // =========================================================================
  if (!user) {
    return (
      <div className={`h-full flex flex-col ${bgMain} pt-12 px-5 pb-6 overflow-y-auto scrollbar-none relative`}>
        <div className="flex items-center justify-between mb-6">
          <div className="w-8" />
          <XBrandGlyph className="w-7 h-7" />
          <button
            type="button"
            onClick={() => writeXTheme(isDark ? 'white' : 'black')}
            aria-label="Toggle X theme"
            className={`w-9 h-9 rounded-full flex items-center justify-center border ${borderHair}`}
          >
            {isDark ? <Sun className="w-4 h-4 text-zinc-300" /> : <Moon className="w-4 h-4 text-zinc-700" />}
          </button>
        </div>

        <div className="mb-5">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {authMode === 'signup' ? 'Create your account' : 'Sign in to X'}
          </h1>
          <p className={`text-xs mt-1 ${textMuted}`}>
            {authMode === 'signup'
              ? 'Join conversations across Nigeria and globally.'
              : 'Enter your username or email and password.'}
          </p>
        </div>

        {/* Auth Mode Switcher */}
        <div className={`grid grid-cols-2 p-1 rounded-full border mb-5 ${borderHair} ${isDark ? 'bg-zinc-950' : 'bg-zinc-100'}`}>
          <button
            type="button"
            onClick={() => {
              setAuthMode('signup');
              setAuthError(null);
            }}
            className={`min-h-[38px] rounded-full text-xs font-bold transition ${
              authMode === 'signup'
                ? isDark
                  ? 'bg-white text-black'
                  : 'bg-black text-white'
                : textMuted
            }`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode('login');
              setAuthError(null);
            }}
            className={`min-h-[38px] rounded-full text-xs font-bold transition ${
              authMode === 'login'
                ? isDark
                  ? 'bg-white text-black'
                  : 'bg-black text-white'
                : textMuted
            }`}
          >
            Log In
          </button>
        </div>

        {authError && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-medium">
            {authError}
          </div>
        )}

        {authMode === 'signup' ? (
          <form onSubmit={handleSignUpSubmit} className="space-y-3 flex-1">
            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Full Name</label>
              <input
                type="text"
                required
                value={authFullName}
                onChange={(e) => setAuthFullName(e.target.value)}
                placeholder="e.g. Chinedu Okafor"
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Account Name (Display Name)</label>
              <input
                type="text"
                required
                value={authAccountName}
                onChange={(e) => setAuthAccountName(e.target.value)}
                placeholder="e.g. Ned Studio"
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Username</label>
              <input
                type="text"
                required
                value={authUsername}
                onChange={(e) => setAuthUsername(e.target.value)}
                placeholder="@nedstudio"
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Email Address</label>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Password</label>
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] mt-2 rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] text-white font-bold text-sm transition active:scale-[0.98]"
            >
              Create account
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-3.5 flex-1">
            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>
                Username or Email
              </label>
              <input
                type="text"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="@username or email"
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
            </div>

            <button
              type="submit"
              className={`w-full min-h-[46px] mt-2 rounded-full font-bold text-sm transition active:scale-[0.98] ${
                isDark ? 'bg-white text-black' : 'bg-black text-white'
              }`}
            >
              Log in
            </button>
          </form>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER TIMELINE POST CARD
  // =========================================================================
  const renderPostCard = (post: XPost) => {
    const isOwnPost =
      post.authorId === user.id ||
      post.authorUsername.toLowerCase() === user.username.toLowerCase();
    const isFollowingAuthor = followingList.includes(post.authorUsername.toLowerCase());

    return (
      <article
        key={post.id}
        className={`feed-card-opt px-4 py-3 border-b ${borderHair} flex gap-3 transition-colors`}
      >
        <XMediaAvatar
          mediaId={isOwnPost ? (post.authorAvatarId || user.profileImageId) : post.authorAvatarId}
          avatarUrl={isOwnPost ? (post.authorAvatarUrl || user.profileAvatarUrl) : post.authorAvatarUrl}
          handle={post.authorUsername}
          autoGeneratePhoto={!isOwnPost}
          fallbackColor={post.authorAvatarColor}
          sizeClass="w-10 h-10"
          isDark={isDark}
        />

        <div className="flex-1 min-w-0">
          {post.isBoosted && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1D9BF0] mb-1">
              <Megaphone className="w-3.5 h-3.5" />
              <span>
                Promoted • {post.boostObjective || 'Views'}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-[13px] leading-tight min-w-0">
              <span className="font-bold truncate">{post.authorName}</span>
              <XVerifiedBadge tier={post.authorPremiumTier} className="w-3.5 h-3.5" />
              <span className={`truncate ${textMuted}`}>@{post.authorUsername}</span>
              <span className={textMuted}>·</span>
              <span className={`shrink-0 tabular-nums ${textMuted}`}>
                {formatRelativeXTime(post.createdAt, simNowMs)}
              </span>
            </div>

            {!isOwnPost && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFollowXAccount(post.authorUsername, post);
                  refreshAllAccountState(simNowMs);
                }}
                className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-bold transition ${
                  isFollowingAuthor
                    ? isDark
                      ? 'border border-zinc-700 text-zinc-300 hover:border-rose-500/50 hover:text-rose-400'
                      : 'border border-zinc-300 text-zinc-700 hover:border-rose-400 hover:text-rose-500'
                    : isDark
                    ? 'bg-white text-black hover:bg-zinc-200'
                    : 'bg-black text-white hover:bg-zinc-800'
                }`}
              >
                {isFollowingAuthor ? 'Following' : 'Follow'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleOpenPostDetail(post.id)}
            className="block w-full text-left"
          >
            <p className="text-[13.5px] leading-[1.4] mt-1 whitespace-pre-wrap break-words">
              {post.content}
            </p>
          </button>

          {post.mediaId && (
            <div className={`mt-2.5 rounded-2xl overflow-hidden border ${borderHair} max-h-56`}>
              <XMediaImage mediaId={post.mediaId} alt="Post attachment" className="w-full max-h-56 object-cover" />
            </div>
          )}

          {/* Action Bar */}
          <div className={`flex items-center justify-between mt-2.5 pr-1 ${textMuted} text-[12px] tabular-nums`}>
            <button
              type="button"
              onClick={() => handleOpenPostDetail(post.id)}
              className="flex items-center gap-1 min-h-[34px] px-1 hover:text-[#1D9BF0] transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{formatCompactCount(post.repliesCount)}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleXPostInteraction(post.id, 'repost');
                refreshAllAccountState(simNowMs);
              }}
              className={`flex items-center gap-1 min-h-[34px] px-1 transition ${
                post.repostedByUser ? 'text-emerald-500 font-semibold' : 'hover:text-emerald-500'
              }`}
            >
              <Repeat2 className="w-4 h-4" />
              <span>{formatCompactCount(post.repostsCount)}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleXPostInteraction(post.id, 'like');
                refreshAllAccountState(simNowMs);
              }}
              className={`flex items-center gap-1 min-h-[34px] px-1 transition ${
                post.likedByUser ? 'text-rose-500 font-semibold' : 'hover:text-rose-500'
              }`}
            >
              <Heart className={`w-4 h-4 ${post.likedByUser ? 'fill-rose-500' : ''}`} />
              <span>{formatCompactCount(post.likesCount)}</span>
            </button>

            <div className="flex items-center gap-1 px-1">
              <Eye className="w-4 h-4" />
              <span>{formatCompactCount(post.viewsCount)}</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  toggleXPostInteraction(post.id, 'bookmark');
                  refreshAllAccountState(simNowMs);
                }}
                className={`flex items-center gap-0.5 min-h-[34px] px-1 transition ${
                  post.bookmarkedByUser ? 'text-[#1D9BF0]' : 'hover:text-[#1D9BF0]'
                }`}
                aria-label="Bookmark post"
              >
                <Bookmark className={`w-4 h-4 ${post.bookmarkedByUser ? 'fill-[#1D9BF0]' : ''}`} />
                {(post.bookmarksCount || 0) > 0 && (
                  <span className="text-[11px]">{formatCompactCount(post.bookmarksCount || 0)}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleOpenAdsModal(post.id)}
                className="min-h-[34px] px-1 hover:text-[#1D9BF0] transition"
                title="Promote post with X Ads"
                aria-label="Promote post"
              >
                <Share className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  };

  const displayName = user.accountName || user.fullName;
  const userPosts = userOwnedPosts.filter((p) => p.authorId === user.id || p.isUserPost);
  const boostedPosts = userOwnedPosts.filter((p) => p.isBoosted);
  const likedPosts = timeline.filter((p) => p.likedByUser);

  const searchResults = searchQuery.trim()
    ? timeline.filter(
        (p) =>
          p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.authorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.authorUsername.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  return (
    <div className={`h-full flex flex-col ${bgMain} relative overflow-hidden select-none`}>
      {/* Toast Feedback Banner */}
      {toastBanner && (
        <div className="absolute top-14 inset-x-4 z-[90] flex justify-center pointer-events-none">
          <div className="bg-[#1D9BF0] text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg">
            {toastBanner}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TOP HEADER (Main Shell)                                               */}
      {/* ===================================================================== */}
      {!activeOverlay && (
        <header className={`pt-12 pb-2.5 px-4 border-b ${borderHair} shrink-0`}>
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open X navigation drawer"
              className="min-w-[44px] min-h-[44px] flex items-center justify-start"
            >
              <XMediaAvatar
                mediaId={user.profileImageId}
                avatarUrl={user.profileAvatarUrl}
                sizeClass="w-8 h-8"
                isDark={isDark}
              />
            </button>

            <div className="flex items-center justify-center">
              {activeTab === 'home' ? (
                <XBrandGlyph className="w-6 h-6" />
              ) : (
                <span className="text-sm font-extrabold capitalize tracking-tight">{activeTab}</span>
              )}
            </div>

            <div className="min-w-[44px] min-h-[44px] flex items-center justify-end">
              <button
                type="button"
                onClick={() => setActiveOverlay('settings')}
                aria-label="X Settings"
                className={`w-9 h-9 rounded-full flex items-center justify-center ${
                  isDark ? 'hover:bg-zinc-900' : 'hover:bg-zinc-100'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeTab === 'home' && (
            <div className="grid grid-cols-2 mt-1 -mb-2.5">
              <button
                type="button"
                onClick={() => setHomeSubTab('forYou')}
                className="min-h-[40px] flex flex-col items-center justify-center relative text-xs font-bold"
              >
                <span className={homeSubTab === 'forYou' ? '' : textMuted}>For you</span>
                {homeSubTab === 'forYou' && (
                  <span className="absolute bottom-0 w-14 h-[3px] rounded-full bg-[#1D9BF0]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setHomeSubTab('following')}
                className="min-h-[40px] flex flex-col items-center justify-center relative text-xs font-bold"
              >
                <span className={homeSubTab === 'following' ? '' : textMuted}>Following</span>
                {homeSubTab === 'following' && (
                  <span className="absolute bottom-0 w-16 h-[3px] rounded-full bg-[#1D9BF0]" />
                )}
              </button>
            </div>
          )}
        </header>
      )}

      {/* ===================================================================== */}
      {/* MAIN SCROLLABLE CONTENT BY BOTTOM TAB                                 */}
      {/* ===================================================================== */}
      {!activeOverlay && (
        <main className="flex-1 overflow-y-auto scrollbar-none pb-20">
          {activeTab === 'home' && (
            <div>
              {homeSubTab === 'forYou' ? (
                forYouDisplayPosts.length === 0 ? (
                  <div className="py-16 px-6 text-center">
                    <p className="text-sm font-bold">Welcome to your timeline</p>
                    <p className={`text-xs mt-1 ${textMuted}`}>
                      Tap the + button below to publish your first post.
                    </p>
                  </div>
                ) : (
                  forYouDisplayPosts.map(renderPostCard)
                )
              ) : followingFeed.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-3">
                  <Users className={`w-8 h-8 mx-auto ${textMuted}`} />
                  <div>
                    <p className="text-sm font-extrabold">You aren't following anyone yet</p>
                    <p className={`text-xs mt-1 max-w-[240px] mx-auto leading-relaxed ${textMuted}`}>
                      Follow accounts in your For you feed and their posts will appear right here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHomeSubTab('forYou')}
                    className="min-h-[40px] px-5 rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] text-white text-xs font-bold transition"
                  >
                    Explore For you
                  </button>
                </div>
              ) : (
                followingFeed.map(renderPostCard)
              )}
            </div>
          )}

          {activeTab === 'search' && (
            <div className="p-4 space-y-4">
              <div className={`flex items-center gap-2.5 px-3.5 min-h-[44px] rounded-full border ${inputSurface}`}>
                <Search className={`w-4 h-4 shrink-0 ${textMuted}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search X posts & accounts"
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery('')} className="p-1">
                    <CloseIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {searchQuery.trim() ? (
                <div className={`-mx-4 border-t ${borderHair}`}>
                  {searchResults.length === 0 ? (
                    <p className={`text-xs text-center py-10 ${textMuted}`}>
                      No posts matched "{searchQuery}"
                    </p>
                  ) : (
                    searchResults.map(renderPostCard)
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <h2 className="text-sm font-extrabold px-1">Trends for you</h2>
                  {[
                    { cat: 'Trending in Nigeria', tag: 'Port Harcourt', posts: '28.4K posts' },
                    { cat: 'Business & Auto', tag: 'Polanco Motors', posts: '14.1K posts' },
                    { cat: 'Creators', tag: 'X Ads Nigeria', posts: '9,820 posts' },
                    { cat: 'Technology', tag: 'Fintech Lagos', posts: '41.2K posts' },
                  ].map((trend) => (
                    <button
                      key={trend.tag}
                      type="button"
                      onClick={() => setSearchQuery(trend.tag)}
                      className={`w-full text-left p-3 rounded-2xl border ${surfaceCard} flex items-center justify-between min-h-[56px]`}
                    >
                      <div>
                        <p className={`text-[11px] ${textMuted}`}>{trend.cat}</p>
                        <p className="text-sm font-bold mt-0.5">{trend.tag}</p>
                        <p className={`text-[11px] tabular-nums mt-0.5 ${textMuted}`}>{trend.posts}</p>
                      </div>
                      <ChevronRight className={`w-4 h-4 ${textMuted}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'grok' && (
            <div className="p-6 flex flex-col items-center justify-center text-center min-h-[380px]">
              <div className={`w-14 h-14 rounded-2xl border ${borderHair} flex items-center justify-center mb-4 ${isDark ? 'bg-zinc-900' : 'bg-zinc-100'}`}>
                <Sparkles className="w-7 h-7 text-[#1D9BF0]" />
              </div>
              <h2 className="text-lg font-extrabold tracking-tight">Grok Workspace</h2>
              <p className={`text-xs mt-2 max-w-[260px] leading-relaxed ${textMuted}`}>
                Grok real-time trend synthesis and post intelligence is queued for the next X update.
              </p>
              <div className={`mt-5 px-3.5 py-2 rounded-full border ${borderHair} text-[11px] font-semibold ${textMuted}`}>
                Connected as @{user.username}
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div>
              {xNotifications.some((n) => !n.read) && (
                <div className={`px-4 py-2 border-b ${borderHair} flex items-center justify-between`}>
                  <span className={`text-[11px] font-semibold ${textMuted}`}>Recent Activity</span>
                  <button
                    type="button"
                    onClick={() => setXNotifications(markAllXNotificationsRead())}
                    className="text-[11px] font-bold text-[#1D9BF0]"
                  >
                    Mark all read
                  </button>
                </div>
              )}

              {user.premiumTier && (
                <div className={`px-4 py-3.5 border-b ${borderHair} flex items-start gap-3`}>
                  <BadgeCheck
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      user.premiumTier === 'ultra' ? 'text-yellow-400' : 'text-[#1D9BF0]'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-bold">
                      Verification Active ({user.premiumTier.toUpperCase()})
                    </p>
                    <p className={`text-xs mt-0.5 ${textMuted}`}>
                      Your {user.premiumTier === 'ultra' ? 'Yellow' : 'Blue'} checkmark is live across posts and profile.
                    </p>
                  </div>
                </div>
              )}

              {xNotifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => {
                    if (notif.threadId) {
                      handleOpenChatThread(notif.threadId);
                    } else if (notif.postId) {
                      handleOpenPostDetail(notif.postId);
                    }
                  }}
                  className={`w-full text-left px-4 py-3.5 border-b ${borderHair} flex items-start gap-3 transition ${
                    !notif.read ? (isDark ? 'bg-[#1D9BF0]/5' : 'bg-sky-50/70') : ''
                  }`}
                >
                  {notif.type === 'comment' ? (
                    <MessageCircle className="w-5 h-5 text-[#1D9BF0] shrink-0 mt-0.5" />
                  ) : notif.type === 'chat' ? (
                    <Mail className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  ) : notif.type === 'follower' ? (
                    <Users className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                  ) : (
                    <Megaphone className="w-5 h-5 text-[#1D9BF0] shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold truncate">{notif.title}</p>
                      <span className={`text-[10.5px] shrink-0 tabular-nums ${textMuted}`}>
                        {formatRelativeXTime(notif.createdAt, simNowMs)}
                      </span>
                    </div>
                    <p className={`text-xs mt-0.5 ${textMuted} line-clamp-2`}>{notif.body}</p>
                  </div>
                </button>
              ))}

              {xNotifications.length === 0 && (
                <div className={`px-4 py-6 text-center ${textMuted} text-xs`}>
                  No new alerts yet. Organic replies, incoming DMs, and ad milestones appear here.
                </div>
              )}
            </div>
          )}

          {activeTab === 'chats' && (
            <div>
              {chats.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => handleOpenChatThread(thread.id)}
                  className={`w-full text-left px-4 py-3.5 border-b ${borderHair} flex items-center gap-3 transition ${
                    thread.unread ? (isDark ? 'bg-[#1D9BF0]/5' : 'bg-sky-50/60') : ''
                  }`}
                >
                  <div
                    style={{ backgroundColor: thread.peerColor }}
                    className="w-10 h-10 rounded-full text-white flex items-center justify-center font-extrabold text-xs shrink-0"
                  >
                    {thread.peerName
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-xs font-bold truncate">{thread.peerName}</span>
                        <XVerifiedBadge tier={thread.peerPremiumTier} className="w-3.5 h-3.5" />
                        <span className={`text-[11px] truncate ${textMuted}`}>@{thread.peerUsername}</span>
                      </div>
                      <span className={`text-[10.5px] shrink-0 tabular-nums ${textMuted}`}>
                        {formatRelativeXTime(thread.lastTimestamp, simNowMs)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p
                        className={`text-xs truncate ${
                          thread.unread ? (isDark ? 'text-white font-semibold' : 'text-zinc-900 font-semibold') : textMuted
                        }`}
                      >
                        {thread.lastMessage}
                      </p>
                      {thread.unread && (
                        <span className="w-2 h-2 rounded-full bg-[#1D9BF0] shrink-0" />
                      )}
                    </div>
                  </div>
                </button>
              ))}

              {chats.length === 0 && (
                <div className="text-center py-12 px-4">
                  <Mail className={`w-7 h-7 mx-auto mb-2 ${textMuted}`} />
                  <p className="text-xs font-bold">No Direct Messages yet</p>
                  <p className={`text-xs mt-1 ${textMuted}`}>
                    Run an X Ad targeting the "Chats" objective to receive organic inbound DMs.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      )}

      {/* Floating Compose Button on Home */}
      {!activeOverlay && activeTab === 'home' && (
        <button
          type="button"
          onClick={() => setActiveOverlay('compose')}
          aria-label="Create new X post"
          className="absolute right-4 bottom-20 z-20 w-12 h-12 rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] text-white shadow-lg flex items-center justify-center transition active:scale-95"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM 5-TAB NAVIGATION BAR                                           */}
      {/* ===================================================================== */}
      {!activeOverlay && (() => {
        const unreadNotifCount = xNotifications.filter((n) => !n.read).length;
        const unreadChatCount = chats.filter((c) => c.unread).length;
        return (
          <nav
            className={`absolute bottom-0 inset-x-0 z-20 border-t ${borderHair} ${
              isDark ? 'bg-black' : 'bg-white'
            } grid grid-cols-5 px-1 pb-4 pt-1`}
          >
            {(
              [
                { id: 'home', label: 'Home', Icon: Home, badge: 0 },
                { id: 'search', label: 'Search', Icon: Search, badge: 0 },
                { id: 'grok', label: 'Grok', Icon: Sparkles, badge: 0 },
                { id: 'notifications', label: 'Alerts', Icon: Bell, badge: unreadNotifCount },
                { id: 'chats', label: 'Chats', Icon: Mail, badge: unreadChatCount },
              ] as const
            ).map(({ id, label, Icon, badge }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-label={label}
                  className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition relative"
                >
                  <div className="relative">
                    <Icon
                      className={`w-5 h-5 ${
                        active ? (isDark ? 'text-white' : 'text-black') : textMuted
                      }`}
                      strokeWidth={active ? 2.5 : 1.8}
                    />
                    {badge > 0 && (
                      <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#1D9BF0] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-[9.5px] font-semibold ${
                      active ? (isDark ? 'text-white' : 'text-black') : textMuted
                    }`}
                  >
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        );
      })()}

      {/* ===================================================================== */}
      {/* SIDE DRAWER                                                           */}
      {/* ===================================================================== */}
      {isDrawerOpen && (
        <div className="absolute inset-0 z-40 flex">
          <div
            onClick={() => setIsDrawerOpen(false)}
            className="absolute inset-0 bg-black/60 animate-fadeIn"
          />
          <aside
            className={`relative z-10 w-[80%] max-w-[300px] h-full animate-drawerInLeft ios-gpu-layer ${
              isDark ? 'bg-black text-white border-r border-zinc-800' : 'bg-white text-zinc-950 border-r border-zinc-200'
            } flex flex-col pt-12 pb-6 overflow-y-auto scrollbar-none shadow-2xl`}
          >
            {/* Drawer Top User Summary */}
            <div className={`px-5 pb-4 border-b ${borderHair}`}>
              <div className="flex items-start justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setIsDrawerOpen(false);
                    setActiveOverlay('profile');
                  }}
                >
                  <XMediaAvatar
                    mediaId={user.profileImageId}
                    avatarUrl={user.profileAvatarUrl}
                    sizeClass="w-11 h-11"
                    isDark={isDark}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-end"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-1">
                <span className="text-[15px] font-extrabold truncate">{displayName}</span>
                <XVerifiedBadge tier={user.premiumTier} className="w-4 h-4" />
              </div>
              <p className={`text-xs ${textMuted}`}>@{user.username}</p>

              <div className="flex items-center gap-4 mt-3 text-xs tabular-nums">
                <span>
                  <strong className="font-bold">{user.followingCount.toLocaleString()}</strong>{' '}
                  <span className={textMuted}>Following</span>
                </span>
                <span>
                  <strong className="font-bold">{user.followersCount.toLocaleString()}</strong>{' '}
                  <span className={textMuted}>Followers</span>
                </span>
              </div>
            </div>

            {/* Drawer Menu Items */}
            <div className="py-2 flex-1">
              {(
                [
                  { label: 'Profile', Icon: UserIcon, onClick: () => setActiveOverlay('profile') },
                  { label: 'Premium', Icon: BadgeCheck, onClick: () => setActiveOverlay('premium') },
                  { label: 'Lists', Icon: ListChecks, onClick: () => setActiveOverlay('lists') },
                  { label: 'Communities', Icon: Users, onClick: () => setActiveOverlay('communities') },
                  { label: 'History', Icon: Clock, onClick: () => setActiveOverlay('history') },
                  { label: 'Creator Studio', Icon: BarChart3, onClick: () => setActiveOverlay('creatorStudio') },
                  { label: 'Ads', Icon: Megaphone, onClick: () => handleOpenAdsModal() },
                  { label: 'Settings and privacy', Icon: Settings, onClick: () => setActiveOverlay('settings') },
                ] as const
              ).map(({ label, Icon, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setIsDrawerOpen(false);
                    onClick();
                  }}
                  className={`w-full min-h-[46px] px-5 flex items-center gap-4 text-[14.5px] font-bold transition ${
                    isDark ? 'hover:bg-zinc-900' : 'hover:bg-zinc-100'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className={`px-3 pt-2 border-t ${borderHair}`}>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-bold text-rose-500 hover:bg-rose-500/10 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PROFILE OVERLAY VIEW                                                  */}
      {/* ===================================================================== */}
      {activeOverlay === 'profile' && (
        <div className={`absolute inset-0 z-30 flex flex-col ${bgMain} overflow-y-auto scrollbar-none pb-8`}>
          {/* Sticky Profile Top Bar */}
          <div className={`sticky top-0 z-20 pt-11 pb-2 px-3 flex items-center gap-3 ${isDark ? 'bg-black/95' : 'bg-white/95'}`}>
            <button
              type="button"
              onClick={() => setActiveOverlay(null)}
              className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center"
              aria-label="Back to timeline"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h2 className="text-sm font-extrabold truncate">{displayName}</h2>
                <XVerifiedBadge tier={user.premiumTier} className="w-4 h-4" />
              </div>
              <p className={`text-[11px] tabular-nums ${textMuted}`}>{userPosts.length} posts</p>
            </div>
          </div>

          {/* Cover Photo Banner — explicit lower z-index & overflow clipping */}
          <div className={`relative z-[1] overflow-hidden h-32 w-full shrink-0 ${isDark ? 'bg-zinc-900' : 'bg-zinc-200'}`}>
            {user.coverImageId ? (
              <XMediaImage mediaId={user.coverImageId} alt="Cover photo" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-zinc-800 via-zinc-900 to-slate-900" />
            )}
          </div>

          {/* Overlapping Avatar & Edit Profile Button — elevated z-10 in front of cover */}
          <div className="px-4 relative z-10">
            <div className="flex items-end justify-between -mt-[40px] mb-3 relative z-10">
              <div
                className={`relative z-10 rounded-full border-4 overflow-hidden shrink-0 ${
                  isDark ? 'border-black bg-black' : 'border-white bg-white'
                }`}
              >
                <XMediaAvatar
                  mediaId={user.profileImageId}
                  avatarUrl={user.profileAvatarUrl}
                  sizeClass="w-[76px] h-[76px]"
                  isDark={isDark}
                />
              </div>
              <button
                type="button"
                onClick={openEditProfile}
                className={`min-h-[36px] px-4 rounded-full border text-xs font-bold transition ${
                  isDark
                    ? 'border-zinc-700 text-white hover:bg-zinc-900'
                    : 'border-zinc-300 text-zinc-950 hover:bg-zinc-100'
                }`}
              >
                Edit profile
              </button>
            </div>

            {/* Name & Handle */}
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-extrabold tracking-tight">{displayName}</h1>
              <XVerifiedBadge tier={user.premiumTier} className="w-4 h-4" />
            </div>
            <p className={`text-xs ${textMuted}`}>@{user.username}</p>

            {/* Bio */}
            {user.bio && <p className="text-[13px] leading-snug mt-2.5 whitespace-pre-wrap">{user.bio}</p>}

            {/* Metadata: Location (Native country or VPN Override), Website, Birth Date, Join Date */}
            <div className={`flex flex-wrap items-center gap-x-3.5 gap-y-1.5 mt-3 text-xs ${textMuted}`}>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{effectiveLocation.label}</span>
                {!user.isNativeLocation && effectiveLocation.isVpnOverridden && (
                  <span className="text-[10px] font-bold text-indigo-400">(VPN)</span>
                )}
              </span>

              {user.website && (
                <span className="inline-flex items-center gap-1 text-[#1D9BF0]">
                  <Link2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[160px]">{user.website}</span>
                </span>
              )}

              {user.birthDate && (
                <span className="inline-flex items-center gap-1">
                  <Cake className="w-3.5 h-3.5 shrink-0" />
                  <span>Born {user.birthDate}</span>
                </span>
              )}

              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>Joined {formatJoinDate(user.joinTimestamp)}</span>
              </span>
            </div>

            {/* Following / Followers (Compact Format on Profile Page) */}
            <div className="flex items-center gap-4 mt-3 text-xs tabular-nums">
              <span>
                <strong className="font-bold">{formatCompactCount(user.followingCount)}</strong>{' '}
                <span className={textMuted}>Following</span>
              </span>
              <span>
                <strong className="font-bold">{formatCompactCount(user.followersCount)}</strong>{' '}
                <span className={textMuted}>Followers</span>
              </span>
            </div>
          </div>

          {/* Profile Sub-Tabs */}
          <div className={`grid grid-cols-3 border-b ${borderHair} mt-4`}>
            {(
              [
                { id: 'posts', label: 'Posts' },
                { id: 'boosted', label: 'Boosted' },
                { id: 'likes', label: 'Likes' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setProfileSubTab(t.id)}
                className="min-h-[42px] relative flex items-center justify-center text-xs font-bold"
              >
                <span className={profileSubTab === t.id ? '' : textMuted}>{t.label}</span>
                {profileSubTab === t.id && (
                  <span className="absolute bottom-0 w-12 h-[3px] rounded-full bg-[#1D9BF0]" />
                )}
              </button>
            ))}
          </div>

          <div>
            {(profileSubTab === 'posts'
              ? userPosts
              : profileSubTab === 'boosted'
              ? boostedPosts
              : likedPosts
            ).length === 0 ? (
              <p className={`text-xs text-center py-12 ${textMuted}`}>
                Nothing here yet.
              </p>
            ) : (
              (profileSubTab === 'posts'
                ? userPosts
                : profileSubTab === 'boosted'
                ? boostedPosts
                : likedPosts
              ).map(renderPostCard)
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* EDIT PROFILE MODAL (No "Switch to professional" button!)              */}
      {/* ===================================================================== */}
      {activeOverlay === 'editProfile' && (
        <div className={`absolute inset-0 z-40 flex flex-col ${bgMain} overflow-y-auto scrollbar-none pb-8`}>
          <form onSubmit={handleSaveProfile} className="flex flex-col flex-1">
            <div className={`sticky top-0 z-20 pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center justify-between ${isDark ? 'bg-black' : 'bg-white'}`}>
              <button
                type="button"
                onClick={() => setActiveOverlay('profile')}
                className="min-h-[40px] text-xs font-semibold"
              >
                Cancel
              </button>
              <h2 className="text-sm font-extrabold">Edit profile</h2>
              <button
                type="submit"
                className={`min-h-[34px] px-4 rounded-full text-xs font-bold ${
                  isDark ? 'bg-white text-black' : 'bg-black text-white'
                }`}
              >
                Save
              </button>
            </div>

            {/* Cover Upload */}
            <div className={`relative z-[1] overflow-hidden h-32 w-full shrink-0 ${isDark ? 'bg-zinc-900' : 'bg-zinc-200'}`}>
              {editCoverImgId ? (
                <XMediaImage mediaId={editCoverImgId} alt="Edit cover" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-zinc-800 via-zinc-900 to-slate-900" />
              )}
              <button
                type="button"
                onClick={() => coverFileRef.current?.click()}
                className="absolute inset-0 bg-black/35 flex items-center justify-center text-white"
                aria-label="Upload cover photo"
              >
                <span className="w-10 h-10 rounded-full bg-black/60 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </span>
              </button>
              <input
                ref={coverFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleUploadMediaToIDB(e.target.files?.[0], 'x_cover', setEditCoverImgId);
                }}
              />
            </div>

            {/* Profile Photo Upload */}
            <div className="px-4 -mt-[40px] mb-4 relative z-10 w-fit">
              <div
                className={`relative z-10 rounded-full border-4 overflow-hidden ${
                  isDark ? 'border-black bg-black' : 'border-white bg-white'
                }`}
              >
                <XMediaAvatar
                  mediaId={editProfileImgId}
                  avatarUrl={user.profileAvatarUrl}
                  sizeClass="w-[72px] h-[72px]"
                  isDark={isDark}
                />
                <button
                  type="button"
                  onClick={() => profileFileRef.current?.click()}
                  aria-label="Upload profile photo"
                  className="absolute inset-0 rounded-full bg-black/45 flex items-center justify-center text-white"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              <input
                ref={profileFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  void handleUploadMediaToIDB(e.target.files?.[0], 'x_avatar', setEditProfileImgId);
                }}
              />
            </div>

            {/* Form Inputs */}
            <div className="px-4 space-y-4">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Bio</label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Tell the timeline about yourself..."
                  className={`w-full p-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>
                  {user.isNativeLocation
                    ? 'Location (Locked to Account Region)'
                    : 'Location (36 States of Nigeria)'}
                </label>
                {user.isNativeLocation ? (
                  <div className="relative flex items-center">
                    <input
                      id="x_edit_location_locked"
                      type="text"
                      value={user.location || editLocation}
                      disabled
                      readOnly
                      aria-readonly="true"
                      className={`w-full min-h-[44px] pl-3.5 pr-9 rounded-xl border text-sm opacity-55 cursor-not-allowed select-none ${
                        isDark
                          ? 'bg-zinc-900/70 border-zinc-800 text-zinc-400'
                          : 'bg-zinc-100 border-zinc-200 text-zinc-500'
                      }`}
                    />
                    <Lock className={`w-3.5 h-3.5 absolute right-3.5 pointer-events-none ${textMuted}`} />
                  </div>
                ) : (
                  <select
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                  >
                    {NIGERIAN_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                )}
                {user.isNativeLocation ? (
                  <p className={`text-[11px] mt-1 ${textMuted}`}>
                    This account&apos;s location is permanently set to {user.location} and cannot be edited.
                  </p>
                ) : (
                  effectiveLocation.isVpnOverridden && (
                    <p className="text-[11px] text-indigo-400 mt-1 font-medium">
                      VPN Active: Profile publicly shows &quot;{effectiveLocation.label}&quot; until disconnected.
                    </p>
                  )
                )}
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Website</label>
                <input
                  type="text"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                />
              </div>

              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${textMuted}`}>Birth date</label>
                <input
                  type="text"
                  value={editBirthDate}
                  onChange={(e) => setEditBirthDate(e.target.value)}
                  placeholder="e.g. October 14, 1998"
                  className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                />
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* COMPOSE POST MODAL                                                    */}
      {/* ===================================================================== */}
      {activeOverlay === 'compose' && (
        <div className={`absolute inset-0 z-40 flex flex-col ${bgMain}`}>
          <form onSubmit={handleComposeSubmit} className="flex flex-col h-full">
            <div className={`pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center justify-between`}>
              <button
                type="button"
                onClick={() => setActiveOverlay(null)}
                className="min-h-[40px] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!composeText.trim() && !composeImageId}
                className="min-h-[34px] px-4 rounded-full bg-[#1D9BF0] disabled:opacity-40 text-white text-xs font-bold"
              >
                Post
              </button>
            </div>

            <div className="p-4 flex gap-3 flex-1 overflow-y-auto">
              <XMediaAvatar
                mediaId={user.profileImageId}
                avatarUrl={user.profileAvatarUrl}
                sizeClass="w-10 h-10"
                isDark={isDark}
              />
              <div className="flex-1 flex flex-col">
                <textarea
                  autoFocus
                  rows={5}
                  value={composeText}
                  onChange={(e) => setComposeText(e.target.value)}
                  placeholder="What is happening?!"
                  className="w-full bg-transparent text-[15px] leading-relaxed focus:outline-none resize-none"
                />

                {composeImageId && (
                  <div className="relative mt-2 rounded-2xl overflow-hidden border border-zinc-800 max-h-52">
                    <XMediaImage mediaId={composeImageId} alt="Upload preview" className="w-full max-h-52 object-cover" />
                    <button
                      type="button"
                      onClick={() => setComposeImageId(null)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/75 text-white flex items-center justify-center"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className={`mt-auto pt-3 border-t ${borderHair} flex items-center justify-between`}>
                  <button
                    type="button"
                    onClick={() => composeFileRef.current?.click()}
                    className="min-h-[40px] px-2 flex items-center gap-1.5 text-xs font-semibold text-[#1D9BF0]"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>Add image</span>
                  </button>
                  <input
                    ref={composeFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadMediaToIDB(e.target.files?.[0], 'x_post_img', setComposeImageId);
                    }}
                  />
                  <span className={`text-[11px] tabular-nums ${textMuted}`}>
                    {composeText.length} chars
                  </span>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PREMIUM SUBSCRIPTION MODAL                                            */}
      {/* ===================================================================== */}
      {activeOverlay === 'premium' && (
        <div className={`absolute inset-0 z-30 flex flex-col ${bgMain} overflow-y-auto scrollbar-none pb-8`}>
          <div className={`sticky top-0 z-20 pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center justify-between ${isDark ? 'bg-black' : 'bg-white'}`}>
            <button
              type="button"
              onClick={() => setActiveOverlay(null)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-start"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-extrabold">Subscribe to Premium</h2>
            <div className="w-10" />
          </div>

          <div className="p-4 space-y-4">
            <div className="text-center">
              <p className="text-lg font-extrabold tracking-tight">Unlock Verification & Boost</p>
              <p className={`text-xs mt-1 ${textMuted}`}>
                Choose monthly or annual billing paid directly via MoniPay (NGN).
              </p>
            </div>

            {/* Billing Cycle Switch */}
            <div className={`grid grid-cols-2 p-1 rounded-full border ${borderHair} ${isDark ? 'bg-zinc-950' : 'bg-zinc-100'}`}>
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`min-h-[38px] rounded-full text-xs font-bold transition ${
                  billingCycle === 'monthly'
                    ? isDark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
                    : textMuted
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`min-h-[38px] rounded-full text-xs font-bold transition ${
                  billingCycle === 'annual'
                    ? isDark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
                    : textMuted
                }`}
              >
                Annual (Save)
              </button>
            </div>

            {/* 4 Tier Cards */}
            <div className="space-y-3">
              {X_PREMIUM_TIERS.map((tier) => {
                const price = billingCycle === 'annual' ? tier.annualNGN : tier.monthlyNGN;
                const isCurrent = user.premiumTier === tier.id;
                const isUltra = tier.id === 'ultra';

                return (
                  <div
                    key={tier.id}
                    className={`p-4 rounded-2xl border transition ${
                      isUltra
                        ? 'border-yellow-500/60 bg-yellow-500/5'
                        : isCurrent
                        ? 'border-[#1D9BF0] bg-[#1D9BF0]/10'
                        : surfaceCard
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-base font-extrabold">{tier.name}</h3>
                          <BadgeCheck
                            className={`w-4 h-4 ${
                              tier.checkmarkColor === 'yellow' ? 'text-yellow-400' : 'text-[#1D9BF0]'
                            }`}
                          />
                          {isCurrent && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                              Active
                            </span>
                          )}
                        </div>
                        <p className={`text-[11px] mt-0.5 ${textMuted}`}>{tier.tagline}</p>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-base font-extrabold">{formatNGN(price)}</p>
                        <p className={`text-[10px] ${textMuted}`}>
                          /{billingCycle === 'annual' ? 'year' : 'month'}
                        </p>
                      </div>
                    </div>

                    <ul className="mt-3 space-y-1.5">
                      {tier.perks.map((perk) => (
                        <li key={perk} className="flex items-center gap-2 text-xs">
                          <Check
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isUltra ? 'text-yellow-400' : 'text-[#1D9BF0]'
                            }`}
                          />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => handleStartPremiumCheckout(tier)}
                      className={`w-full min-h-[44px] mt-3.5 rounded-full text-xs font-extrabold transition active:scale-[0.98] ${
                        isUltra
                          ? 'bg-yellow-400 text-black hover:bg-yellow-300'
                          : 'bg-[#1D9BF0] text-white hover:bg-[#1A8CD8]'
                      }`}
                    >
                      {isCurrent ? `Switch / Renew ${tier.name}` : `Subscribe to ${tier.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* AD CAMPAIGN ENGINE MODAL & LIVE CAMPAIGNS DASHBOARD                   */}
      {/* ===================================================================== */}
      {activeOverlay === 'ads' && (
        <div className={`absolute inset-0 z-30 flex flex-col ${bgMain} overflow-y-auto scrollbar-none pb-8`}>
          <div className={`sticky top-0 z-20 pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center justify-between ${isDark ? 'bg-black' : 'bg-white'}`}>
            <button
              type="button"
              onClick={() => setActiveOverlay(null)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-start"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-extrabold">X Ads Dashboard</h2>
            <div className="w-10" />
          </div>

          {/* Segmented Tabs: Active Campaigns vs Create Ad */}
          <div className="px-4 pt-3">
            <div className={`grid grid-cols-2 p-1 rounded-full border ${borderHair} ${isDark ? 'bg-zinc-950' : 'bg-zinc-100'}`}>
              <button
                type="button"
                onClick={() => setAdsSubTab('campaigns')}
                className={`min-h-[38px] rounded-full text-xs font-bold transition ${
                  adsSubTab === 'campaigns'
                    ? isDark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
                    : textMuted
                }`}
              >
                Campaigns ({activeAds.length})
              </button>
              <button
                type="button"
                onClick={() => setAdsSubTab('create')}
                className={`min-h-[38px] rounded-full text-xs font-bold transition ${
                  adsSubTab === 'create'
                    ? isDark
                      ? 'bg-white text-black'
                      : 'bg-black text-white'
                    : textMuted
                }`}
              >
                New Campaign
              </button>
            </div>
          </div>

          {adsSubTab === 'campaigns' ? (
            <div className="p-4 space-y-3">
              {activeAds.length === 0 ? (
                <div className={`p-6 rounded-2xl border ${surfaceCard} text-center space-y-3`}>
                  <TrendingUp className="w-7 h-7 text-[#1D9BF0] mx-auto" />
                  <div>
                    <p className="text-sm font-bold">No ad campaigns yet</p>
                    <p className={`text-xs mt-1 ${textMuted}`}>
                      Launch a campaign to organically grow views, replies, followers, and direct chats.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdsSubTab('create')}
                    className="min-h-[42px] px-5 rounded-full bg-[#1D9BF0] text-white text-xs font-bold"
                  >
                    Create First Campaign
                  </button>
                </div>
              ) : (
                <>
                  {/* Aggregate Reach Summary */}
                  <div className={`p-3.5 rounded-2xl border ${surfaceCard} grid grid-cols-3 gap-2 text-center tabular-nums`}>
                    <div>
                      <p className={`text-[10.5px] ${textMuted}`}>Total Reach</p>
                      <p className="text-base font-extrabold text-[#1D9BF0]">
                        +{formatCompactCount(activeAds.reduce((acc, a) => acc + a.reachGained, 0))}
                      </p>
                    </div>
                    <div>
                      <p className={`text-[10.5px] ${textMuted}`}>Active Ads</p>
                      <p className="text-base font-extrabold">
                        {activeAds.filter((a) => a.status === 'active').length}
                      </p>
                    </div>
                    <div>
                      <p className={`text-[10.5px] ${textMuted}`}>Followers</p>
                      <p className="text-base font-extrabold text-emerald-500">
                        +{formatCompactCount(activeAds.reduce((acc, a) => acc + a.followersGained, 0))}
                      </p>
                    </div>
                  </div>

                  {activeAds.map((camp) => {
                    const post = timeline.find((p) => p.id === camp.postId);
                    const totalSpan = Math.max(1, camp.endTime - camp.startTime);
                    const elapsedSpan = Math.min(totalSpan, Math.max(0, simNowMs - camp.startTime));
                    const progressPct = Math.round((elapsedSpan / totalSpan) * 100);
                    const isExpired =
                      camp.status === 'expired' ||
                      camp.status === 'completed' ||
                      simNowMs >= camp.endTime;
                    const isActive = !isExpired;
                    const remainingText = formatAdRemaining(camp.endTime, simNowMs);

                    return (
                      <div
                        key={camp.id}
                        className={`p-4 rounded-2xl border ${surfaceCard} space-y-3`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p
                              className={`text-[11px] font-bold ${
                                isActive ? 'text-emerald-500' : 'text-rose-400'
                              }`}
                            >
                              {isActive ? `Active · ${remainingText}` : 'Expired'}
                            </p>
                            <p className="text-xs font-extrabold mt-0.5">
                              {camp.objective} Campaign · {formatNGN(camp.dailyBudget)}/day
                            </p>
                            <p className={`text-[10.5px] mt-0.5 flex items-center gap-1 ${textMuted}`}>
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {camp.targetCountry} ({camp.targetCountryCode})
                              </span>
                            </p>
                          </div>
                          <span className={`text-[11px] font-bold tabular-nums shrink-0 ${textMuted}`}>
                            {progressPct}%
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className={`h-1.5 w-full rounded-full overflow-hidden ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
                          <div
                            style={{ width: `${Math.max(4, progressPct)}%` }}
                            className={`h-full rounded-full transition-all duration-300 ${
                              isActive ? 'bg-[#1D9BF0]' : 'bg-zinc-500'
                            }`}
                          />
                        </div>

                        {post && (
                          <button
                            type="button"
                            onClick={() => handleOpenPostDetail(post.id)}
                            className={`w-full text-left text-xs ${textMuted} line-clamp-2 hover:underline`}
                          >
                            "{post.content}"
                          </button>
                        )}

                        <div className={`pt-2 border-t ${borderHair} grid grid-cols-3 gap-2 text-[11px] tabular-nums`}>
                          <div>
                            <span className={textMuted}>Reach</span>
                            <p className="font-bold">+{camp.reachGained.toLocaleString()}</p>
                          </div>
                          <div>
                            <span className={textMuted}>Likes / Reposts</span>
                            <p className="font-bold">
                              +{camp.likesGained} / +{camp.repostsGained}
                            </p>
                          </div>
                          <div>
                            <span className={textMuted}>
                              {camp.objective === 'Comments'
                                ? 'Replies'
                                : camp.objective === 'Chats'
                                ? 'Inbound DMs'
                                : 'Followers'}
                            </span>
                            <p className="font-bold text-[#1D9BF0]">
                              +
                              {camp.objective === 'Comments'
                                ? camp.commentsGained
                                : camp.objective === 'Chats'
                                ? camp.chatsGained
                                : camp.followersGained}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          ) : (
            <form onSubmit={handleLaunchAdCheckout} className="p-4 space-y-4">
              <div className={`p-3.5 rounded-2xl border ${surfaceCard}`}>
                <div className="flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-[#1D9BF0]" />
                  <span className="text-xs font-extrabold">Boost Organic Post Reach</span>
                </div>
                <p className={`text-[11px] mt-1 ${textMuted}`}>
                  Promote any post from your timeline with daily NGN budget & target objective.
                </p>
              </div>

              {adFormError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-400 text-xs font-medium">
                  {adFormError}
                </div>
              )}

              {/* Step 1: Select Post (Strictly Current User's Posts Only) */}
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${textMuted}`}>
                  1. Select Post from Timeline
                </label>
                {(() => {
                  const ownPromotablePosts = userOwnedPosts.filter(
                    (p) => p.authorUsername.toLowerCase() === user.username.toLowerCase()
                  );
                  if (ownPromotablePosts.length === 0) {
                    return (
                      <div className={`p-4 rounded-xl border text-center space-y-2.5 ${surfaceCard}`}>
                        <p className="text-xs font-bold">Create a post first to promote it</p>
                        <p className={`text-[11px] ${textMuted}`}>
                          Only posts published by @{user.username} can be boosted with X Ads.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveOverlay('compose')}
                          className="min-h-[38px] px-4 rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] text-white text-xs font-bold transition"
                        >
                          Create Post
                        </button>
                      </div>
                    );
                  }
                  return (
                    <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                      {ownPromotablePosts.map((p) => {
                        const selected = selectedAdPostId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedAdPostId(p.id)}
                            className={`w-full text-left p-3 rounded-xl border transition ${
                              selected
                                ? 'border-[#1D9BF0] bg-[#1D9BF0]/10'
                                : `${surfaceCard}`
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="font-bold truncate">
                                {p.authorName} (@{p.authorUsername})
                              </span>
                              {p.isBoosted && (
                                <span className="text-[10.5px] text-emerald-500 font-bold shrink-0">
                                  Promoted
                                </span>
                              )}
                            </div>
                            <p className={`text-xs mt-1 line-clamp-2 ${textMuted}`}>{p.content}</p>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Step 2 & 3: Budget & Duration */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${textMuted}`}>
                    2. Budget / Day (₦)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    required
                    value={adBudgetInput}
                    onChange={(e) => setAdBudgetInput(e.target.value)}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm tabular-nums focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                  />
                  <p className={`text-[10px] mt-1 ${textMuted}`}>Min ₦1,000/day</p>
                </div>

                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${textMuted}`}>
                    3. Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    required
                    value={adDurationInput}
                    onChange={(e) => setAdDurationInput(e.target.value)}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl border text-sm tabular-nums focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                  />
                  <p className={`text-[10px] mt-1 ${textMuted}`}>1 - 90 days</p>
                </div>
              </div>

              {/* Step 4: Objective */}
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${textMuted}`}>
                  4. Campaign Objective
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Views', 'Comments', 'Chats'] as XAdObjective[]).map((obj) => {
                    const active = adObjective === obj;
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => setAdObjective(obj)}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                          active
                            ? 'border-[#1D9BF0] bg-[#1D9BF0]/15 text-[#1D9BF0]'
                            : `${surfaceCard}`
                        }`}
                      >
                        {obj}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 5: Worldwide Target Location */}
              <div>
                <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${textMuted}`}>
                  5. Target Location ({findWorldCountry(adTargetCountry).dialCode})
                </label>
                <input
                  type="text"
                  value={adCountrySearch}
                  onChange={(e) => setAdCountrySearch(e.target.value)}
                  placeholder="Filter countries (e.g. United States, India, Nigeria...)"
                  className={`w-full min-h-[40px] px-3.5 mb-2 rounded-xl border text-xs focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                />
                <select
                  value={adTargetCountry}
                  onChange={(e) => setAdTargetCountry(e.target.value)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl border text-xs font-semibold focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                >
                  {!filteredCountries.some((c) => c.name === adTargetCountry) && (
                    <option value={adTargetCountry}>
                      {adTargetCountry} ({findWorldCountry(adTargetCountry).dialCode})
                    </option>
                  )}
                  {filteredCountries.map((country) => (
                    <option key={country.name} value={country.name}>
                      {country.name} ({country.dialCode})
                    </option>
                  ))}
                </select>
                <p className={`text-[10px] mt-1 ${textMuted}`}>
                  Leads & comments match local names and dialing code ({findWorldCountry(adTargetCountry).dialCode}).
                </p>
              </div>

              {/* Total Calculation */}
              <div className={`p-3.5 rounded-2xl border ${surfaceCard} flex items-center justify-between tabular-nums`}>
                <div>
                  <p className={`text-[11px] ${textMuted}`}>Total Campaign Spend</p>
                  <p className="text-xs font-semibold mt-0.5">
                    {formatNGN(Math.max(0, Number(adBudgetInput) || 0))} ×{' '}
                    {Math.max(1, Math.floor(Number(adDurationInput) || 1))} day(s)
                  </p>
                </div>
                <p className="text-lg font-extrabold text-[#1D9BF0]">
                  {formatNGN(
                    Math.max(0, Number(adBudgetInput) || 0) *
                      Math.max(1, Math.floor(Number(adDurationInput) || 1))
                  )}
                </p>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-full bg-[#1D9BF0] hover:bg-[#1A8CD8] text-white font-extrabold text-sm transition active:scale-[0.98]"
              >
                Pay & Launch Ad Campaign
              </button>
            </form>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* POST DETAIL & ORGANIC REPLIES THREAD OVERLAY                          */}
      {/* ===================================================================== */}
      {activeOverlay === 'postDetail' && detailPostId && (() => {
        const post = timeline.find((p) => p.id === detailPostId);
        if (!post) return null;
        const postReplies = allComments.filter((c) => c.postId === post.id);
        return (
          <div className={`absolute inset-0 z-30 flex flex-col ${bgMain}`}>
            <div className={`pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center justify-between shrink-0`}>
              <button
                type="button"
                onClick={() => setActiveOverlay(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-start"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h2 className="text-sm font-extrabold">Post</h2>
              <div className="w-10" />
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-none pb-20">
              {renderPostCard(post)}

              <div className={`px-4 py-2 border-b ${borderHair} text-[11px] font-bold ${textMuted}`}>
                Replies ({postReplies.length})
              </div>

              {postReplies.length === 0 ? (
                <p className={`text-xs text-center py-10 px-4 ${textMuted}`}>
                  No replies yet. Start the conversation below or boost with the Comments objective!
                </p>
              ) : (
                postReplies.map((cmt) => (
                  <div key={cmt.id} className={`px-4 py-3 border-b ${borderHair} flex gap-3`}>
                    <div
                      style={{ backgroundColor: cmt.authorColor }}
                      className="w-9 h-9 rounded-full text-white flex items-center justify-center font-bold text-xs shrink-0"
                    >
                      {cmt.authorName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 text-xs">
                        <span className="font-bold truncate">{cmt.authorName}</span>
                        <XVerifiedBadge tier={cmt.authorPremiumTier} className="w-3.5 h-3.5" />
                        <span className={`truncate ${textMuted}`}>@{cmt.authorUsername}</span>
                        <span className={textMuted}>·</span>
                        <span className={`shrink-0 tabular-nums ${textMuted}`}>
                          {formatRelativeXTime(cmt.createdAt, simNowMs)}
                        </span>
                      </div>
                      <p className="text-[13px] leading-snug mt-1 break-words">{cmt.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Reply Composer Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!replyDraft.trim()) return;
                addUserCommentToXPost(post.id, replyDraft);
                setReplyDraft('');
                refreshAllAccountState(getSimulatedTime());
              }}
              className={`absolute bottom-0 inset-x-0 p-3 pb-5 border-t ${borderHair} ${
                isDark ? 'bg-black' : 'bg-white'
              } flex items-center gap-2`}
            >
              <input
                type="text"
                value={replyDraft}
                onChange={(e) => setReplyDraft(e.target.value)}
                placeholder="Post your reply"
                className={`flex-1 min-h-[42px] px-3.5 rounded-full border text-xs focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
              />
              <button
                type="submit"
                disabled={!replyDraft.trim()}
                className="min-h-[42px] px-4 rounded-full bg-[#1D9BF0] disabled:opacity-40 text-white text-xs font-bold"
              >
                Reply
              </button>
            </form>
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* INTERACTIVE X CHAT THREAD OVERLAY                                     */}
      {/* ===================================================================== */}
      {activeOverlay === 'chatThread' && activeChatId && (() => {
        const thread = chats.find((c) => c.id === activeChatId);
        if (!thread) return null;
        const suggestionText = buildWaHandoffMessage(waPhone);
        return (
          <div className={`absolute inset-0 z-30 flex flex-col ${bgMain}`}>
            <div className={`pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center gap-3 shrink-0`}>
              <button
                type="button"
                onClick={() => setActiveOverlay(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-start"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div
                style={{ backgroundColor: thread.peerColor }}
                className="w-8 h-8 rounded-full text-white flex items-center justify-center font-bold text-[11px] shrink-0"
              >
                {thread.peerName.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-xs font-extrabold truncate">{thread.peerName}</p>
                  <XVerifiedBadge tier={thread.peerPremiumTier} className="w-3.5 h-3.5" />
                </div>
                <p className={`text-[10.5px] truncate ${textMuted}`}>
                  @{thread.peerUsername}
                  {thread.country ? ` · ${thread.country}` : ''}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 pb-36 scrollbar-none">
              {thread.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed break-words ${
                      m.sender === 'me'
                        ? 'bg-[#1D9BF0] text-white rounded-br-sm'
                        : isDark
                        ? 'bg-zinc-900 text-white rounded-bl-sm'
                        : 'bg-zinc-100 text-zinc-900 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className={`text-[9.5px] mt-1 px-1 tabular-nums ${textMuted}`}>
                    {formatRelativeXTime(m.timestamp, simNowMs)}
                  </span>
                </div>
              ))}
            </div>

            <div
              className={`absolute bottom-0 inset-x-0 border-t ${borderHair} ${
                isDark ? 'bg-black' : 'bg-white'
              }`}
            >
              {/* Dynamic WhatsApp Handoff Quick-Reply Suggestion Pill */}
              <div className="px-3 pt-2.5 pb-1">
                <button
                  type="button"
                  onClick={() => {
                    const updated = sendXChatMessage(thread.id, suggestionText, {
                      triggerWaHandoff: true,
                    });
                    setChats(updated);
                    showToast('WhatsApp number shared! Watch for their reply & WhatsApp message.');
                  }}
                  className={`w-full text-left px-3.5 py-2 rounded-2xl border text-[11px] leading-snug font-medium transition active:scale-[0.98] flex items-center gap-2 ${
                    isDark
                      ? 'bg-[#25D366]/12 border-[#25D366]/40 text-emerald-300 hover:bg-[#25D366]/20'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-[#25D366] text-white font-extrabold text-[9px] flex items-center justify-center shrink-0">
                    WA
                  </span>
                  <span className="line-clamp-2 flex-1">{suggestionText}</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!chatDraft.trim()) return;
                  setChats(sendXChatMessage(thread.id, chatDraft));
                  setChatDraft('');
                }}
                className="px-3 pt-1.5 pb-5 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Start a new message"
                  className={`flex-1 min-h-[42px] px-3.5 rounded-full border text-xs focus:outline-none focus:border-[#1D9BF0] ${inputSurface}`}
                />
                <button
                  type="submit"
                  disabled={!chatDraft.trim()}
                  aria-label="Send message"
                  className="w-10 h-10 rounded-full bg-[#1D9BF0] disabled:opacity-40 text-white flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* SETTINGS AND PRIVACY MODAL                                            */}
      {/* ===================================================================== */}
      {activeOverlay === 'settings' && (
        <div className={`absolute inset-0 z-30 flex flex-col ${bgMain} overflow-y-auto scrollbar-none pb-8`}>
          <div className={`sticky top-0 z-20 pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center justify-between`}>
            <button
              type="button"
              onClick={() => setActiveOverlay(null)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-start"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-extrabold">Settings and privacy</h2>
            <div className="w-10" />
          </div>

          <div className="p-4 space-y-5">
            <div>
              <p className={`text-[11px] font-bold uppercase tracking-wider mb-2 ${textMuted}`}>
                Display & Theme
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => writeXTheme('black')}
                  className={`min-h-[54px] p-3 rounded-2xl border flex items-center justify-between transition ${
                    theme === 'black'
                      ? 'border-[#1D9BF0] bg-[#1D9BF0]/10'
                      : `${surfaceCard}`
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Moon className="w-4 h-4" />
                    <span className="text-xs font-bold">Black Mode</span>
                  </div>
                  {theme === 'black' && <Check className="w-4 h-4 text-[#1D9BF0]" />}
                </button>

                <button
                  type="button"
                  onClick={() => writeXTheme('white')}
                  className={`min-h-[54px] p-3 rounded-2xl border flex items-center justify-between transition ${
                    theme === 'white'
                      ? 'border-[#1D9BF0] bg-[#1D9BF0]/10'
                      : `${surfaceCard}`
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sun className="w-4 h-4" />
                    <span className="text-xs font-bold">White Mode</span>
                  </div>
                  {theme === 'white' && <Check className="w-4 h-4 text-[#1D9BF0]" />}
                </button>
              </div>
            </div>

            <div className={`p-4 rounded-2xl border ${surfaceCard} space-y-2 text-xs`}>
              <div className="flex items-center justify-between">
                <span className={textMuted}>Signed in handle</span>
                <span className="font-bold">@{user.username}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={textMuted}>Home Location</span>
                <span className="font-bold">{user.location || DEFAULT_X_LOCATION}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={textMuted}>Effective Display Location</span>
                <span className="font-bold">
                  {effectiveLocation.label}
                  {!user.isNativeLocation && effectiveLocation.isVpnOverridden ? ' (VPN)' : ''}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full min-h-[46px] rounded-full border border-rose-500/40 bg-rose-500/10 text-rose-500 font-extrabold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98]"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SECONDARY DRAWER DESTINATIONS (Lists, Communities, History, Studio)   */}
      {/* ===================================================================== */}
      {(activeOverlay === 'lists' ||
        activeOverlay === 'communities' ||
        activeOverlay === 'history' ||
        activeOverlay === 'creatorStudio') && (
        <div className={`absolute inset-0 z-30 flex flex-col ${bgMain} overflow-y-auto scrollbar-none pb-8`}>
          <div className={`sticky top-0 z-20 pt-11 pb-2.5 px-4 border-b ${borderHair} flex items-center justify-between`}>
            <button
              type="button"
              onClick={() => setActiveOverlay(null)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-start"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-extrabold">
              {activeOverlay === 'lists'
                ? 'Lists'
                : activeOverlay === 'communities'
                ? 'Communities'
                : activeOverlay === 'history'
                ? 'History'
                : 'Creator Studio'}
            </h2>
            <div className="w-10" />
          </div>

          <div className="p-4 space-y-3">
            {activeOverlay === 'creatorStudio' ? (
              <div className="space-y-3">
                <div className={`p-4 rounded-2xl border ${surfaceCard} grid grid-cols-2 gap-3 tabular-nums`}>
                  <div>
                    <p className={`text-[11px] ${textMuted}`}>Total Posts</p>
                    <p className="text-xl font-extrabold mt-0.5">{userPosts.length}</p>
                  </div>
                  <div>
                    <p className={`text-[11px] ${textMuted}`}>Boosted Campaigns</p>
                    <p className="text-xl font-extrabold text-[#1D9BF0] mt-0.5">{boostedPosts.length}</p>
                  </div>
                  <div>
                    <p className={`text-[11px] ${textMuted}`}>Followers</p>
                    <p className="text-xl font-extrabold mt-0.5">{user.followersCount}</p>
                  </div>
                  <div>
                    <p className={`text-[11px] ${textMuted}`}>Premium Tier</p>
                    <p className="text-sm font-extrabold capitalize mt-1">
                      {user.premiumTier || 'Standard'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenAdsModal()}
                  className="w-full min-h-[44px] rounded-full bg-[#1D9BF0] text-white text-xs font-bold"
                >
                  Open X Ads Manager
                </button>
              </div>
            ) : (
              <div className={`p-6 rounded-2xl border ${surfaceCard} text-center`}>
                <Shield className="w-7 h-7 mx-auto mb-2 text-[#1D9BF0]" />
                <p className="text-sm font-bold capitalize">{activeOverlay}</p>
                <p className={`text-xs mt-1 ${textMuted}`}>
                  Synced with @{user.username} ({effectiveLocation.label}).
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PERSISTENT 10-DIGIT MONIPAY CHECKOUT MODAL                            */}
      {/* ===================================================================== */}
      {checkoutSession && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div
            className={`w-full rounded-3xl border p-5 shadow-2xl space-y-4 ${
              isDark ? 'bg-zinc-950 border-zinc-800 text-white' : 'bg-white border-zinc-200 text-zinc-950'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">MoniPay Checkout</h3>
                  <p className={`text-[11px] ${textMuted}`}>
                    {checkoutSession.kind === 'premium'
                      ? 'X Premium Subscription'
                      : `X Ads (${checkoutSession.adObjective})`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearXCheckoutSession();
                  setCheckoutSession(null);
                  setCheckoutStatusMsg(null);
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center"
                aria-label="Cancel checkout"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-3.5 rounded-2xl border space-y-2.5 text-xs ${surfaceCard}`}>
              <div className="flex items-center justify-between">
                <span className={textMuted}>Account Name</span>
                <span className="font-extrabold">{checkoutSession.accountName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={textMuted}>Bank</span>
                <span className="font-bold">MoniPay MFB</span>
              </div>
              <div className="flex items-center justify-between">
                <span className={textMuted}>10-Digit Account No.</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(checkoutSession.accountNumber);
                    setCopiedAccount(true);
                    setTimeout(() => setCopiedAccount(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 font-mono font-extrabold text-[#1D9BF0] tabular-nums"
                >
                  <span>{checkoutSession.accountNumber}</span>
                  {copiedAccount ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
              <div className={`pt-2 border-t ${borderHair} flex items-center justify-between tabular-nums`}>
                <span className={textMuted}>Exact Amount</span>
                <span className="text-base font-extrabold text-emerald-400">
                  {formatNGN(checkoutSession.amountNGN)}
                </span>
              </div>
            </div>

            {checkoutStatusMsg && (
              <p className="text-[11px] text-amber-400 font-medium text-center leading-snug">
                {checkoutStatusMsg}
              </p>
            )}

            <p className={`text-[11px] text-center leading-relaxed ${textMuted}`}>
              Transfer exact amount in MoniPay to verify automatically. Listening for transfer...
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {setActiveApp && (
                <button
                  type="button"
                  onClick={() => setActiveApp('monipay')}
                  className="min-h-[44px] rounded-full bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold transition"
                >
                  Open MoniPay
                </button>
              )}
              <button
                type="button"
                onClick={handleManualVerifyCheckout}
                className={`min-h-[44px] rounded-full text-xs font-extrabold transition ${
                  setActiveApp ? '' : 'col-span-2'
                } bg-[#1D9BF0] hover:bg-[#1A8CD8] text-white`}
              >
                I Have Paid
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
