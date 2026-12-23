import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Home,
  Search,
  Settings,
  Play,
  Pause,
  Download,
  Lock,
  Check,
  Copy,
  X,
  Clock,
  Sparkles,
  Sun,
  Moon,
  Flame,
  CreditCard,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Volume2,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import {
  NETFLIX_CATEGORIES,
  NETFLIX_HOME_MOVIES,
  NETFLIX_STATE_EVENT,
  NETFLIX_SUBSCRIPTION_PRICE_NGN,
  NETFLIX_WARNING_THRESHOLD_MS,
  NetflixCategory,
  NetflixCheckoutSession,
  NetflixMovie,
  NetflixThemeMode,
  clearNetflixCheckoutSession,
  completeNetflixSubscriptionPayment,
  evaluateNetflixSubscriptionStatus,
  findMatchingNetflixMoniPayTransfer,
  formatCountdown,
  getOrCreateNetflixCheckoutSession,
  generateAndSaveNetflixPosterToPhotos,
  readNetflixCheckoutSession,
  readNetflixTheme,
  searchOrGenerateNetflixMovies,
  writeNetflixTheme,
} from '../lib/netflix';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';

interface NetflixAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  setActiveApp: (appId: string | null) => void;
}

type NetflixTab = 'home' | 'search' | 'settings';

/**
 * Isolated memoized countdown for Settings tab — prevents 1-second re-renders of the 50-movie catalog.
 */
const NetflixExpiryCountdown = React.memo(function NetflixExpiryCountdown({
  expiryMs,
  isActive,
  onExpired,
}: {
  expiryMs: number | null;
  isActive: boolean;
  onExpired: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    expiryMs && isActive ? Math.max(0, expiryMs - getSimulatedTime()) : 0
  );
  const onExpiredRef = useRef(onExpired);
  useEffect(() => {
    onExpiredRef.current = onExpired;
  }, [onExpired]);

  useEffect(() => {
    if (!expiryMs || !isActive) {
      setRemainingMs(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, expiryMs - getSimulatedTime());
      setRemainingMs(rem);
      if (rem <= 0) {
        onExpiredRef.current();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, tick);
    };
  }, [expiryMs, isActive]);

  return (
    <p
      id="netflix_subscription_countdown"
      className="text-2xl font-black font-mono tracking-tight mt-1"
    >
      {isActive ? formatCountdown(remainingMs) : '0d 00:00:00'}
    </p>
  );
});

export const NetflixApp: React.FC<NetflixAppProps> = ({
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [activeTab, setActiveTab] = useState<NetflixTab>('home');
  const [theme, setTheme] = useState<NetflixThemeMode>(() => readNetflixTheme());

  // Live subscription state synced with getSimulatedTime()
  const [subState, setSubState] = useState(() => evaluateNetflixSubscriptionStatus());

  // Checkout modal state
  const [checkoutSession, setCheckoutSession] = useState<NetflixCheckoutSession | null>(() =>
    readNetflixCheckoutSession()
  );
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [copiedAcct, setCopiedAcct] = useState(false);
  const [checkoutStatusMsg, setCheckoutStatusMsg] = useState<string | null>(null);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);

  // Search state
  const [searchInput, setSearchInput] = useState('');
  const [searchCategory, setSearchCategory] = useState<NetflixCategory>('Action');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  // Home category filter (optional quick filter across all 50 movies)
  const [homeCategoryFilter, setHomeCategoryFilter] = useState<'All' | NetflixCategory>('All');

  // Detail modal & playback / download states
  const [selectedMovie, setSelectedMovie] = useState<NetflixMovie | null>(null);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(true);
  const [playerSeconds, setPlayerSeconds] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadedIds, setDownloadedIds] = useState<Record<string, boolean>>({});
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const downloadIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Sync subscription state via consolidated scheduler & simulated time events (no 1s full-catalog re-render!)
  useEffect(() => {
    const syncStatus = () => {
      const next = evaluateNetflixSubscriptionStatus();
      setSubState((prev) =>
        prev.expiryMs === next.expiryMs && prev.isActive === next.isActive ? prev : next
      );
    };

    syncStatus();
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, syncStatus);
    window.addEventListener(NETFLIX_STATE_EVENT, syncStatus);
    window.addEventListener('storage', syncStatus);

    return () => {
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, syncStatus);
      window.removeEventListener(NETFLIX_STATE_EVENT, syncStatus);
      window.removeEventListener('storage', syncStatus);
    };
  }, []);

  // Poll MoniPay transactions whenever a Netflix checkout session exists
  useEffect(() => {
    if (!checkoutSession) return;

    const checkPayment = () => {
      const currentSession = readNetflixCheckoutSession();
      if (!currentSession) {
        setCheckoutSession(null);
        return;
      }
      const matchedTxId = findMatchingNetflixMoniPayTransfer(currentSession);
      if (matchedTxId) {
        completeNetflixSubscriptionPayment(currentSession, matchedTxId);
        setCheckoutSession(null);
        setIsCheckoutOpen(false);
        setCheckoutStatusMsg(null);
        setSubState(evaluateNetflixSubscriptionStatus());
        onTriggerNotification(
          'Netflix NG',
          '₦3,000 payment confirmed! 30-day subscription activated.'
        );
        addLog('Netflix NG: ₦3,000 subscription payment confirmed via MoniPay.');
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

  // Debounce search typing smoothly (or instant submit)
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 180);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Simulated player tick
  useEffect(() => {
    if (!isPlayerOpen || !isVideoPlaying) return;
    const interval = setInterval(() => {
      setPlayerSeconds((s) => (s >= 5400 ? 0 : s + 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlayerOpen, isVideoPlaying]);

  useEffect(() => {
    return () => {
      if (downloadIntervalRef.current) clearInterval(downloadIntervalRef.current);
    };
  }, []);

  const handleThemeSelect = (nextTheme: NetflixThemeMode) => {
    setTheme(nextTheme);
    writeNetflixTheme(nextTheme);
    addLog(`Netflix: Switched theme to ${nextTheme.toUpperCase()} mode.`);
  };

  const openSubscriptionCheckout = () => {
    const session = getOrCreateNetflixCheckoutSession();
    setCheckoutSession(session);
    setCheckoutStatusMsg(null);
    setIsCheckoutOpen(true);
    addLog(`Netflix Checkout: Generated 10-digit MoniPay account ${session.accountNumber} for ₦3,000.`);
  };

  const handleCopyAccount = () => {
    if (!checkoutSession) return;
    navigator.clipboard?.writeText(checkoutSession.accountNumber).catch(() => {});
    setCopiedAcct(true);
    setTimeout(() => setCopiedAcct(false), 1800);
  };

  const handleManualVerifyPayment = () => {
    if (!checkoutSession) return;
    setIsVerifyingPayment(true);
    const matchedTxId = findMatchingNetflixMoniPayTransfer(checkoutSession);
    if (matchedTxId) {
      completeNetflixSubscriptionPayment(checkoutSession, matchedTxId);
      setCheckoutSession(null);
      setIsCheckoutOpen(false);
      setCheckoutStatusMsg(null);
      setSubState(evaluateNetflixSubscriptionStatus());
      onTriggerNotification('Netflix NG', 'Subscription active for 30 days!');
    } else {
      setCheckoutStatusMsg(
        `No matching ₦3,000 MoniPay transfer to #${checkoutSession.accountNumber} detected yet.`
      );
    }
    setTimeout(() => setIsVerifyingPayment(false), 350);
  };

  const handleCancelCheckout = () => {
    clearNetflixCheckoutSession();
    setCheckoutSession(null);
    setIsCheckoutOpen(false);
    setCheckoutStatusMsg(null);
  };

  const handleDownloadPoster = (movie: NetflixMovie) => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadProgress(0);
    setDownloadToast(null);

    let progress = 0;
    if (downloadIntervalRef.current) clearInterval(downloadIntervalRef.current);

    downloadIntervalRef.current = setInterval(async () => {
      progress = Math.min(100, progress + 12);
      setDownloadProgress(progress);

      if (progress >= 100) {
        if (downloadIntervalRef.current) {
          clearInterval(downloadIntervalRef.current);
          downloadIntervalRef.current = null;
        }
        try {
          await generateAndSaveNetflixPosterToPhotos(movie);
          setDownloadedIds((prev) => ({ ...prev, [movie.id]: true }));
          setDownloadToast(`"${movie.title}" saved to Photos app!`);
          onTriggerNotification('Netflix Download', `"${movie.title}" saved to Photos.`);
          addLog(`Netflix: Downloaded canvas poster "${movie.title}" as Blob to IndexedDB Photos.`);
        } catch (err) {
          setDownloadToast('Download failed. Please try again.');
        } finally {
          setIsDownloading(false);
        }
      }
    }, 110);
  };

  const filteredHomeMovies = useMemo(() => {
    if (homeCategoryFilter === 'All') return NETFLIX_HOME_MOVIES;
    return NETFLIX_HOME_MOVIES.filter((m) => m.category === homeCategoryFilter);
  }, [homeCategoryFilter]);

  const searchResults = useMemo(() => {
    return searchOrGenerateNetflixMovies(debouncedQuery, searchCategory);
  }, [debouncedQuery, searchCategory]);

  const featuredHeroMovie = NETFLIX_HOME_MOVIES[0];

  // Theme classes
  const isLight = theme === 'light';
  const isRed = theme === 'red';

  const containerThemeClass = isLight
    ? 'bg-zinc-50 text-zinc-900'
    : isRed
    ? 'bg-gradient-to-b from-[#6d060b] via-[#990910] to-[#3a0306] text-white'
    : 'bg-[#0b0b0d] text-white';

  const headerThemeClass = isLight
    ? 'bg-white/95 border-zinc-200 text-zinc-900'
    : isRed
    ? 'bg-[#4f0407]/95 border-red-400/25 text-white'
    : 'bg-zinc-950/95 border-zinc-800/80 text-white';

  const cardSurfaceClass = isLight
    ? 'bg-white border-zinc-200 text-zinc-900 shadow-sm'
    : isRed
    ? 'bg-black/35 border-red-300/20 text-white'
    : 'bg-zinc-900/90 border-zinc-800 text-white';

  const mutedTextClass = isLight
    ? 'text-zinc-500'
    : isRed
    ? 'text-red-100/75'
    : 'text-zinc-400';

  const navThemeClass = isLight
    ? 'bg-white/95 border-zinc-200 text-zinc-500'
    : isRed
    ? 'bg-[#450306]/95 border-red-400/25 text-red-200/70'
    : 'bg-zinc-950/95 border-zinc-800 text-zinc-500';

  const isLocked = !subState.isActive;
  const isExpiringSoon =
    subState.isActive &&
    subState.remainingMs > 0 &&
    subState.remainingMs < NETFLIX_WARNING_THRESHOLD_MS;

  const renderPosterCard = (movie: NetflixMovie, idx: number, badgeOverride?: string) => {
    const [p1, p2, p3] = movie.palette;
    return (
      <button
        key={`${movie.id}_${idx}`}
        type="button"
        onClick={() => {
          setSelectedMovie(movie);
          setDownloadToast(null);
          setDownloadProgress(0);
          setIsDownloading(false);
        }}
        className={`group text-left rounded-xl overflow-hidden border transition-transform active:scale-[0.97] cursor-pointer flex flex-col poster-card-opt ${cardSurfaceClass}`}
      >
        <div
          className="relative aspect-[2/3] w-full p-2.5 flex flex-col justify-between overflow-hidden"
          style={{
            background: `linear-gradient(155deg, ${p1} 0%, ${p2} 60%, ${p3} 135%)`,
          }}
        >
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/45" />

          <div className="relative z-10 flex items-center justify-between gap-1">
            <span className="px-1.5 py-0.5 rounded bg-[#e50914] text-white text-[8px] font-black tracking-wider shadow">
              N
            </span>
            <span className="px-1.5 py-0.5 rounded bg-black/75 text-white text-[8px] font-bold uppercase tracking-wide">
              {badgeOverride || movie.accentTag || movie.category}
            </span>
          </div>

          <div className="relative z-10 my-auto flex items-center justify-center">
            <div className="w-9 h-9 rounded-full bg-black/45 border border-white/30 flex items-center justify-center group-hover:scale-110 transition">
              <Play className="w-4 h-4 text-white fill-white ml-0.5" />
            </div>
          </div>

          <div className="relative z-10 space-y-1">
            <p className="text-[11px] font-black leading-tight text-white line-clamp-2 drop-shadow">
              {movie.title}
            </p>
            <div className="flex items-center justify-between text-[8.5px] font-semibold text-white/85">
              <span>{movie.category}</span>
              <span className="font-mono">{movie.duration}</span>
            </div>
          </div>
        </div>
      </button>
    );
  };

  const renderPaywallOverlay = () => (
    <div
      id="netflix_paywall_overlay"
      className="absolute inset-0 z-30 flex items-center justify-center p-5 bg-black/65 backdrop-blur-md"
    >
      <div className="w-full max-w-[300px] rounded-3xl bg-zinc-950/95 border border-red-500/40 p-5 text-center shadow-2xl space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#e50914] to-red-900 flex items-center justify-center shadow-lg shadow-red-600/30">
          <Lock className="w-7 h-7 text-white" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-red-400">
            Netflix NG Membership
          </p>
          <h2 className="text-lg font-black text-white">Subscribe to Watch</h2>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            {subState.expiryMs
              ? 'Your 30-day Netflix NG subscription has expired. Renew to unlock Home streaming & Search.'
              : 'Unlock 50+ spoof blockbusters, dynamic movie generation, and offline Photos downloads.'}
          </p>
        </div>

        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between">
          <div className="text-left">
            <p className="text-[10px] text-zinc-400 font-semibold">Monthly Access</p>
            <p className="text-sm font-black text-white">₦3,000 / 30 days</p>
          </div>
          <span className="px-2 py-1 rounded-lg bg-red-500/15 text-red-300 border border-red-500/30 text-[9px] font-extrabold uppercase">
            MoniPay
          </span>
        </div>

        <button
          id="netflix_paywall_subscribe_btn"
          type="button"
          onClick={openSubscriptionCheckout}
          className="w-full py-3 rounded-2xl bg-[#e50914] hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-red-600/30 active:scale-95 transition cursor-pointer"
        >
          Subscribe
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className="text-[10.5px] font-semibold text-zinc-400 hover:text-white transition cursor-pointer"
        >
          View Settings &amp; Billing Timer →
        </button>
      </div>
    </div>
  );

  const circleRadius = 18;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset =
    circleCircumference - (downloadProgress / 100) * circleCircumference;

  return (
    <div
      id="netflix_app_container"
      className={`flex flex-col h-full relative select-none overflow-hidden transition-colors duration-300 ${containerThemeClass}`}
    >
      {/* Top Bar */}
      <header
        className={`px-4 pt-12 pb-3 border-b shrink-0 flex items-center justify-between gap-2 z-20 ${headerThemeClass}`}
      >
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#e50914] flex items-center justify-center font-black text-white text-sm shadow-sm">
            N
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight leading-none">
              NETFLIX <span className="text-[#e50914]">NG</span>
            </h1>
            <p className={`text-[9.5px] font-semibold mt-0.5 ${mutedTextClass}`}>
              {activeTab === 'home'
                ? `${NETFLIX_HOME_MOVIES.length} Spoof Titles`
                : activeTab === 'search'
                ? 'Dynamic Movie Engine'
                : 'Theme & Billing'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {subState.isActive ? (
            <span
              className={`px-2 py-1 rounded-full text-[9px] font-extrabold uppercase tracking-wider border ${
                isExpiringSoon
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/40 animate-pulse'
                  : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              }`}
            >
              {isExpiringSoon ? 'Expiring Soon' : 'Active'}
            </span>
          ) : (
            <button
              type="button"
              onClick={openSubscriptionCheckout}
              className="px-2.5 py-1 rounded-full bg-[#e50914] text-white text-[9px] font-black uppercase tracking-wider cursor-pointer active:scale-95"
            >
              Subscribe
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden">
        {/* HOME TAB */}
        {activeTab === 'home' && (
          <div className="h-full relative">
            <div
              className={`h-full overflow-y-auto px-3.5 py-3 space-y-4 ${
                isLocked ? 'blur-md pointer-events-none select-none opacity-45' : ''
              }`}
            >
              {/* Featured Hero Banner */}
              <div
                onClick={() => !isLocked && setSelectedMovie(featuredHeroMovie)}
                className="rounded-2xl p-4 relative overflow-hidden border border-white/15 cursor-pointer shadow-lg"
                style={{
                  background: `linear-gradient(135deg, ${featuredHeroMovie.palette[0]} 0%, ${featuredHeroMovie.palette[1]} 65%, #e50914 140%)`,
                }}
              >
                <img
                  src={featuredHeroMovie.posterUrl}
                  alt={featuredHeroMovie.title}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/35" />
                <div className="relative z-10">
                  <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-red-300">
                    <Sparkles className="w-3 h-3" />
                    <span>Featured Spoof Premiere</span>
                  </div>
                  <h2 className="text-base font-black text-white mt-1 leading-tight">
                    {featuredHeroMovie.title}
                  </h2>
                  <p className="text-[10.5px] text-white/80 mt-1 line-clamp-2">
                    {featuredHeroMovie.synopsis}
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <span className="px-3 py-1.5 rounded-xl bg-white text-black text-[10.5px] font-black inline-flex items-center gap-1">
                      <Play className="w-3 h-3 fill-black" />
                      Play Now
                    </span>
                    <span className="px-2.5 py-1.5 rounded-xl bg-black/55 text-white text-[10px] font-bold">
                      {featuredHeroMovie.category} · {featuredHeroMovie.duration}
                    </span>
                  </div>
                </div>
              </div>

              {/* Category Filter Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {(['All', ...NETFLIX_CATEGORIES] as const).map((cat) => {
                  const active = homeCategoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setHomeCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap border transition cursor-pointer ${
                        active
                          ? 'bg-[#e50914] text-white border-[#e50914]'
                          : isLight
                          ? 'bg-white text-zinc-700 border-zinc-200'
                          : 'bg-white/10 text-white/80 border-white/10'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* 50-Movie Grid */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-black uppercase tracking-wider">
                    Popular on Netflix ({filteredHomeMovies.length})
                  </h3>
                  <span className={`text-[10px] font-medium ${mutedTextClass}`}>
                    Tap poster for HD &amp; Download
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pb-4">
                  {filteredHomeMovies.map((movie, idx) => renderPosterCard(movie, idx))}
                </div>
              </div>
            </div>

            {isLocked && renderPaywallOverlay()}
          </div>
        )}

        {/* SEARCH TAB */}
        {activeTab === 'search' && (
          <div className="h-full relative">
            <div
              className={`h-full overflow-y-auto px-3.5 py-3 space-y-3.5 ${
                isLocked ? 'blur-md pointer-events-none select-none opacity-45' : ''
              }`}
            >
              {/* Search Bar + Category Dropdown */}
              <div className={`rounded-2xl p-3 border space-y-2.5 ${cardSurfaceClass}`}>
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="netflix_search_input"
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Search any movie (e.g. Fast and furious)..."
                    className={`w-full pl-9 pr-8 py-2.5 rounded-xl text-xs font-medium border outline-none transition ${
                      isLight
                        ? 'bg-zinc-100 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:border-[#e50914]'
                        : 'bg-black/45 border-white/15 text-white placeholder:text-zinc-400 focus:border-[#e50914]'
                    }`}
                  />
                  {searchInput && (
                    <button
                      type="button"
                      onClick={() => setSearchInput('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="netflix_category_select"
                    className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${mutedTextClass}`}
                  >
                    Category:
                  </label>
                  <select
                    id="netflix_category_select"
                    value={searchCategory}
                    onChange={(e) => setSearchCategory(e.target.value as NetflixCategory)}
                    className={`flex-1 px-2.5 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer ${
                      isLight
                        ? 'bg-zinc-100 border-zinc-200 text-zinc-900'
                        : 'bg-zinc-900 border-white/15 text-white'
                    }`}
                  >
                    {NETFLIX_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat} className="bg-zinc-900 text-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Search Results */}
              {debouncedQuery.trim() ? (
                <div className="space-y-3 pb-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-black uppercase tracking-wider">
                      Top Result &amp; Related ({searchResults.length})
                    </p>
                    <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-[#e50914]/20 text-red-400 border border-red-500/30">
                      {searchCategory}
                    </span>
                  </div>

                  {/* Exact Match Featured Card */}
                  {searchResults[0] && (
                    <div
                      onClick={() => setSelectedMovie(searchResults[0])}
                      className="rounded-2xl p-3.5 border border-red-500/40 cursor-pointer flex items-center gap-3 shadow-md transition active:scale-[0.98]"
                      style={{
                        background: `linear-gradient(135deg, ${searchResults[0].palette[0]} 0%, ${searchResults[0].palette[1]} 85%)`,
                      }}
                    >
                      <div className="w-16 h-24 rounded-xl bg-black/40 border border-white/20 overflow-hidden shrink-0 relative">
                        <img
                          src={searchResults[0].posterUrl}
                          alt={searchResults[0].title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 inset-x-1 text-center py-0.5 rounded bg-black/75 text-[7.5px] font-black text-white uppercase">
                          EXACT
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-[#e50914] text-white text-[8px] font-black uppercase tracking-wider">
                          Exact Match
                        </span>
                        <h3 className="text-sm font-black text-white mt-1 truncate">
                          {searchResults[0].title}
                        </h3>
                        <p className="text-[10px] text-white/75 mt-0.5">
                          {searchResults[0].category} · {searchResults[0].duration} · {searchResults[0].year}
                        </p>
                        <p className="text-[9.5px] text-white/60 line-clamp-2 mt-1">
                          {searchResults[0].synopsis}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Related Generated Titles (3 to 5) */}
                  <div className="space-y-2">
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedTextClass}`}>
                      Related Spoof Titles
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {searchResults.slice(1).map((movie, idx) =>
                        renderPosterCard(movie, idx, 'RELATED')
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 pb-4">
                  <p className={`text-[10.5px] font-bold uppercase tracking-wider ${mutedTextClass}`}>
                    {searchCategory} Catalog ({searchResults.length})
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {searchResults.map((movie, idx) => renderPosterCard(movie, idx))}
                  </div>
                </div>
              )}
            </div>

            {isLocked && renderPaywallOverlay()}
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === 'settings' && (
          <div className="h-full overflow-y-auto px-3.5 py-3.5 space-y-4">
            {/* Subscription Countdown Card */}
            <div className={`rounded-2xl p-4 border space-y-3 ${cardSurfaceClass}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#e50914]" />
                  <h3 className="text-xs font-black uppercase tracking-wider">
                    Subscription Status
                  </h3>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                    subState.isActive
                      ? isExpiringSoon
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-rose-500/20 text-rose-400'
                  }`}
                >
                  {subState.isActive
                    ? isExpiringSoon
                      ? 'Expiring < 3 Days'
                      : 'Active'
                    : 'Locked'}
                </span>
              </div>

              <div
                className={`rounded-xl p-3 border text-center ${
                  isLight ? 'bg-zinc-100 border-zinc-200' : 'bg-black/40 border-white/10'
                }`}
              >
                <p className={`text-[9.5px] font-bold uppercase tracking-widest ${mutedTextClass}`}>
                  Time Remaining (Simulated Sync)
                </p>
                <NetflixExpiryCountdown
                  expiryMs={subState.expiryMs}
                  isActive={subState.isActive}
                  onExpired={() => setSubState(evaluateNetflixSubscriptionStatus())}
                />
                <p className={`text-[10px] mt-1 ${mutedTextClass}`}>
                  {subState.expiryMs
                    ? subState.isActive
                      ? `Renews / Expires: ${new Date(subState.expiryMs).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}`
                      : 'Subscription expired. Renew below to unlock Home & Search.'
                    : 'No active plan yet. Subscribe for ₦3,000 / 30 days.'}
                </p>
              </div>

              {isExpiringSoon && (
                <div className="rounded-xl p-2.5 bg-amber-500/15 border border-amber-500/35 flex items-start gap-2 text-[10.5px] text-amber-300">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Under 3 days remaining! An urgent expiry notice has been sent to your Gmail inbox.
                  </span>
                </div>
              )}

              <button
                id="netflix_renew_subscription_btn"
                type="button"
                onClick={openSubscriptionCheckout}
                className="w-full py-3 rounded-xl bg-[#e50914] hover:bg-red-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-95 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Renew Subscription (₦3,000)</span>
              </button>
            </div>

            {/* Theme Selector: Light Mode, Dark Mode, Red Mode */}
            <div className={`rounded-2xl p-4 border space-y-3 ${cardSurfaceClass}`}>
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider">Appearance Theme</h3>
                <p className={`text-[10.5px] mt-0.5 ${mutedTextClass}`}>
                  Choose Light Mode, Dark Mode, or classic Netflix Red Mode.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'light', label: 'Light Mode', icon: Sun, preview: 'bg-zinc-100 text-zinc-900 border-zinc-300' },
                    { id: 'dark', label: 'Dark Mode', icon: Moon, preview: 'bg-zinc-950 text-white border-zinc-700' },
                    { id: 'red', label: 'Red Mode', icon: Flame, preview: 'bg-[#8b070d] text-white border-red-400' },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const selected = theme === item.id;
                  return (
                    <button
                      key={item.id}
                      id={`netflix_theme_${item.id}_btn`}
                      type="button"
                      onClick={() => handleThemeSelect(item.id)}
                      className={`p-2.5 rounded-xl border-2 flex flex-col items-center gap-1.5 transition cursor-pointer active:scale-95 ${
                        selected
                          ? 'border-[#e50914] ring-2 ring-[#e50914]/30'
                          : isLight
                          ? 'border-zinc-200 hover:border-zinc-300'
                          : 'border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center ${item.preview}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-bold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Account Info Card */}
            <div className={`rounded-2xl p-3.5 border text-[10.5px] space-y-1 ${cardSurfaceClass}`}>
              <p className="font-black uppercase tracking-wider text-[10px] text-[#e50914]">
                Billing &amp; Downloads Info
              </p>
              <p className={mutedTextClass}>
                • Payments settle via MoniPay (10-digit Netflix NG account, ₦3,000 / 30 days).
              </p>
              <p className={mutedTextClass}>
                • Downloaded movie posters save natively via IndexedDB to your Photos app.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tab Bar */}
      <nav
        className={`h-16 border-t shrink-0 grid grid-cols-3 items-center px-2 pb-1 z-20 ${navThemeClass}`}
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'search', label: 'Search', icon: Search },
            { id: 'settings', label: 'Settings', icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`netflix_tab_${tab.id}`}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition cursor-pointer ${
                isActive
                  ? isRed
                    ? 'text-white font-black'
                    : 'text-[#e50914] font-black'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* MOVIE DETAIL FULL-PAGE MODAL */}
      {selectedMovie && (
        <div
          id="netflix_movie_detail_modal"
          className={`absolute inset-0 z-40 flex flex-col overflow-y-auto ${containerThemeClass}`}
        >
          <div
            className="relative h-72 shrink-0 p-4 pt-12 flex flex-col justify-between overflow-hidden"
            style={{
              background: `linear-gradient(180deg, ${selectedMovie.palette[1]} 0%, ${selectedMovie.palette[0]} 85%, #09090b 100%)`,
            }}
          >
            <img
              src={selectedMovie.posterUrl}
              alt={selectedMovie.title}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/35 to-black/95" />

            <div className="relative z-10 flex items-center justify-between">
              <span className="px-2 py-0.5 rounded bg-[#e50914] text-white text-[9px] font-black tracking-widest uppercase">
                Netflix {selectedMovie.category}
              </span>
              <button
                id="netflix_detail_close_btn"
                type="button"
                onClick={() => {
                  setSelectedMovie(null);
                  setIsPlayerOpen(false);
                }}
                className="w-8 h-8 rounded-full bg-black/60 text-white border border-white/20 flex items-center justify-center cursor-pointer active:scale-90"
                aria-label="Close movie detail"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative z-10 space-y-1.5">
              <div className="flex items-center gap-2 text-[10px] font-bold text-white/85">
                <span>{selectedMovie.year}</span>
                <span>•</span>
                <span className="px-1.5 py-0.5 rounded bg-white/15 text-white">
                  {selectedMovie.rating}
                </span>
                <span>•</span>
                <span className="font-mono">{selectedMovie.duration}</span>
              </div>
              <h2 className="text-xl font-black text-white leading-tight drop-shadow">
                {selectedMovie.title}
              </h2>
            </div>
          </div>

          <div className="p-4 space-y-4 flex-1">
            {/* Play & Download Action Buttons */}
            <div className="space-y-2.5">
              <button
                id="netflix_detail_play_btn"
                type="button"
                onClick={() => {
                  setPlayerSeconds(0);
                  setIsVideoPlaying(true);
                  setIsPlayerOpen(true);
                }}
                className="w-full py-3 rounded-xl bg-white text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-95 transition cursor-pointer"
              >
                <Play className="w-4 h-4 fill-black" />
                <span>Play</span>
              </button>

              <button
                id="netflix_detail_download_btn"
                type="button"
                disabled={isDownloading}
                onClick={() => handleDownloadPoster(selectedMovie)}
                className={`w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 border transition cursor-pointer active:scale-95 ${
                  isLight
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-zinc-800/90 hover:bg-zinc-700 text-white border-white/15'
                }`}
              >
                {isDownloading ? (
                  <>
                    <div className="relative w-10 h-10 flex items-center justify-center">
                      <svg className="w-10 h-10 -rotate-90" viewBox="0 0 44 44">
                        <circle
                          cx="22"
                          cy="22"
                          r={circleRadius}
                          fill="none"
                          stroke="rgba(255,255,255,0.2)"
                          strokeWidth="3.5"
                        />
                        <circle
                          cx="22"
                          cy="22"
                          r={circleRadius}
                          fill="none"
                          stroke="#e50914"
                          strokeWidth="3.5"
                          strokeDasharray={circleCircumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-[9px] font-mono font-black">
                        {downloadProgress}%
                      </span>
                    </div>
                    <span>Downloading to Photos...</span>
                  </>
                ) : downloadedIds[selectedMovie.id] ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Downloaded to Photos (Tap to Re-save)</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download Poster to Photos</span>
                  </>
                )}
              </button>
            </div>

            {downloadToast && (
              <div
                id="netflix_download_toast"
                className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold flex items-center justify-between gap-2"
              >
                <span>{downloadToast}</span>
                <button
                  type="button"
                  onClick={() => setActiveApp('photos')}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 text-black text-[10px] font-black shrink-0 cursor-pointer"
                >
                  Open Photos
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <h3 className="text-xs font-black uppercase tracking-wider">Synopsis</h3>
              <p className={`text-xs leading-relaxed ${mutedTextClass}`}>
                {selectedMovie.synopsis}
              </p>
            </div>

            <div className={`rounded-2xl p-3 border grid grid-cols-3 gap-2 text-center ${cardSurfaceClass}`}>
              <div>
                <p className={`text-[9px] uppercase font-bold ${mutedTextClass}`}>Duration</p>
                <p className="text-xs font-black font-mono mt-0.5">{selectedMovie.duration}</p>
              </div>
              <div>
                <p className={`text-[9px] uppercase font-bold ${mutedTextClass}`}>Category</p>
                <p className="text-xs font-black mt-0.5">{selectedMovie.category}</p>
              </div>
              <div>
                <p className={`text-[9px] uppercase font-bold ${mutedTextClass}`}>Quality</p>
                <p className="text-xs font-black mt-0.5">4K Dolby</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SIMULATED VIDEO PLAYER OVERLAY */}
      {selectedMovie && isPlayerOpen && (
        <div
          id="netflix_video_player_modal"
          className="absolute inset-0 z-50 bg-black text-white flex flex-col justify-between p-4 pt-12"
        >
          <div className="flex items-center justify-between">
            <div className="min-w-0 pr-2">
              <p className="text-[9px] font-black uppercase tracking-widest text-[#e50914]">
                Now Streaming • {selectedMovie.category}
              </p>
              <h3 className="text-sm font-black truncate">{selectedMovie.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => setIsPlayerOpen(false)}
              className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className="flex-1 my-4 rounded-2xl border border-white/10 flex flex-col items-center justify-center relative overflow-hidden p-4 text-center"
            style={{
              background: `radial-gradient(circle at center, ${selectedMovie.palette[1]} 0%, #050507 85%)`,
            }}
          >
            <div className="w-16 h-16 rounded-full bg-black/50 border border-white/25 flex items-center justify-center mb-3">
              {isVideoPlaying ? (
                <Pause
                  onClick={() => setIsVideoPlaying(false)}
                  className="w-7 h-7 text-white cursor-pointer"
                />
              ) : (
                <Play
                  onClick={() => setIsVideoPlaying(true)}
                  className="w-7 h-7 text-white fill-white ml-0.5 cursor-pointer"
                />
              )}
            </div>
            <p className="text-xs font-bold">{selectedMovie.title}</p>
            <p className="text-[10px] text-white/60 mt-1 font-mono">
              {isVideoPlaying ? 'Simulated 4K Playback Active' : 'Paused'}
            </p>
          </div>

          <div className="space-y-3 pb-2">
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-[#e50914] transition-all duration-300"
                  style={{ width: `${Math.min(100, (playerSeconds / 5400) * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                <span>
                  {Math.floor(playerSeconds / 60)}:
                  {(playerSeconds % 60).toString().padStart(2, '0')}
                </span>
                <span>{selectedMovie.duration}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => setPlayerSeconds((s) => Math.max(0, s - 10))}
                className="p-2 rounded-full bg-zinc-900 border border-zinc-800 cursor-pointer"
                title="Rewind 10s"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsVideoPlaying((p) => !p)}
                className="w-12 h-12 rounded-full bg-[#e50914] text-white flex items-center justify-center cursor-pointer"
              >
                {isVideoPlaying ? (
                  <Pause className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 fill-white ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setPlayerSeconds((s) => Math.min(5400, s + 10))}
                className="p-2 rounded-full bg-zinc-900 border border-zinc-800 cursor-pointer"
                title="Forward 10s"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <Volume2 className="w-4 h-4 text-zinc-400" />
            </div>
          </div>
        </div>
      )}

      {/* MONIPAY 10-DIGIT CHECKOUT MODAL */}
      {isCheckoutOpen && checkoutSession && (
        <div
          id="netflix_checkout_modal"
          className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full rounded-3xl bg-zinc-950 border border-zinc-800 text-white p-4 space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#e50914] flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="text-xs font-black">Netflix NG Checkout</h3>
                  <p className="text-[9.5px] text-zinc-400">MoniPay 10-Digit Settlement</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelCheckout}
                className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-3 space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Account Name</span>
                <span className="font-black text-white">{checkoutSession.accountName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400">Amount Due</span>
                <span className="font-black text-emerald-400 font-mono">
                  ₦{NETFLIX_SUBSCRIPTION_PRICE_NGN.toLocaleString()}
                </span>
              </div>
              <div className="pt-2 border-t border-zinc-800">
                <span className="text-[10px] text-zinc-400 uppercase font-bold block mb-1">
                  10-Digit MoniPay Account Number
                </span>
                <div className="flex items-center justify-between bg-black/60 border border-zinc-700 rounded-xl px-3 py-2">
                  <span
                    id="netflix_checkout_account_number"
                    className="font-mono font-black text-sm tracking-wider text-amber-300 select-all"
                  >
                    {checkoutSession.accountNumber}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedAcct ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-zinc-400 leading-relaxed">
              Transfer exactly <strong className="text-white">₦3,000</strong> to{' '}
              <strong className="text-white">Netflix NG ({checkoutSession.accountNumber})</strong>{' '}
              using <strong className="text-emerald-400">MoniPay</strong>. Activation unlocks
              automatically on detection.
            </p>

            {checkoutStatusMsg && (
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-medium">
                {checkoutStatusMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveApp('monipay')}
                className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <span>Open MoniPay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={isVerifyingPayment}
                onClick={handleManualVerifyPayment}
                className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-black text-[11px] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isVerifyingPayment ? 'animate-spin' : ''}`} />
                <span>I Have Paid</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
