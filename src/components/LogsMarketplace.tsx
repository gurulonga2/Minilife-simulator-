import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Check,
  Copy,
  X as CloseIcon,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  Users,
  MapPin,
} from 'lucide-react';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';
import {
  LOGS_TIERS,
  LOGS_REGEN_INTERVAL_MS,
  LOGS_STATE_EVENT,
  LogsTierId,
  LogsProfileListing,
  LogsCheckoutSession,
  DeliveredLogsAccount,
  ensureLogsInventory,
  readLogsCheckoutSession,
  createLogsCatalogCheckout,
  createLogsCustomCheckout,
  clearLogsCheckoutSession,
  findMatchingLogsMoniPayTransfer,
  completeLogsCheckoutPayment,
  calculateCustomProfilePriceNGN,
} from '../lib/logsMarketplace';
import { getGeneratedXAvatarUrl, getFallbackXAvatarUrl, XPremiumTierId } from '../lib/x';
import { WORLD_COUNTRIES } from '../lib/worldLocations';

interface LogsMarketplaceProps {
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

const ProfilePhotoAvatar: React.FC<{
  avatarUrl: string;
  handle: string;
  sizeClass?: string;
}> = ({ avatarUrl, handle, sizeClass = 'w-11 h-11' }) => {
  const [stage, setStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setStage(0);
  }, [avatarUrl, handle]);

  const fallbackUrl = getFallbackXAvatarUrl(handle);
  const src = stage === 0 ? avatarUrl : stage === 1 ? fallbackUrl : null;

  if (!src) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-center font-bold text-xs shrink-0`}
      >
        {(handle || 'X').slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`@${handle}`}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setStage((prev) => (prev === 0 ? 1 : 2))}
      className={`${sizeClass} rounded-full object-cover shrink-0 border border-zinc-800 bg-zinc-900`}
    />
  );
};

const VerifiedDot: React.FC<{ tier: XPremiumTierId | null }> = ({ tier }) => {
  if (!tier) return null;
  const color = tier === 'ultra' ? '#EAB308' : '#1D9BF0';
  return (
    <svg viewBox="0 0 22 22" className="w-3.5 h-3.5 shrink-0 inline-block" aria-label="Verified">
      <path
        fill={color}
        d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.854-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.688-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.634.433 1.218.877 1.688.47.443 1.054.747 1.687.878.633.132 1.29.084 1.897-.136.274.586.705 1.084 1.246 1.439.54.354 1.17.551 1.816.569.647-.016 1.276-.213 1.817-.567s.972-.854 1.245-1.44c.604.239 1.266.296 1.903.164.636-.132 1.22-.447 1.68-.907.46-.46.776-1.044.908-1.681s.075-1.299-.165-1.903c.586-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z"
      />
    </svg>
  );
};

function formatNGN(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

function formatRefreshCountdown(lastRegenTime: number, nowMs: number): string {
  const remainingMs = Math.max(0, LOGS_REGEN_INTERVAL_MS - (nowMs - lastRegenTime));
  const mins = Math.ceil(remainingMs / 60_000);
  if (mins <= 1) return 'Refreshing soon';
  return `Next drop in ${mins}m`;
}

export const LogsMarketplace: React.FC<LogsMarketplaceProps> = ({
  onTriggerNotification,
  addLog,
}) => {
  const [simNowMs, setSimNowMs] = useState<number>(() => getSimulatedTime());
  const [inventory, setInventory] = useState(() => ensureLogsInventory(getSimulatedTime()));
  const [activeTab, setActiveTab] = useState<'catalog' | 'custom'>('catalog');
  const [tierFilter, setTierFilter] = useState<'all' | LogsTierId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected catalog profile for detail sheet
  const [selectedProfile, setSelectedProfile] = useState<LogsProfileListing | null>(null);

  // Custom profile builder state
  const [customName, setCustomName] = useState('');
  const [customUsername, setCustomUsername] = useState('');
  const [customBio, setCustomBio] = useState('');
  const [customLocation, setCustomLocation] = useState<string>('United States');
  const [customTierId, setCustomTierId] = useState<LogsTierId>('tier_10k');
  const [customError, setCustomError] = useState<string | null>(null);

  // Persistent MoniPay checkout session (survives app switches & reloads!)
  const [checkoutSession, setCheckoutSession] = useState<LogsCheckoutSession | null>(() =>
    readLogsCheckoutSession()
  );
  const [checkoutStatusMsg, setCheckoutStatusMsg] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Delivered order credentials sheet
  const [deliveredOrder, setDeliveredOrder] = useState<DeliveredLogsAccount | null>(null);

  const copyToClipboard = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(key);
    setTimeout(() => {
      setCopiedField((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  // Sync hourly inventory against getSimulatedTime() & Settings "Skip Time"
  useEffect(() => {
    const syncInventory = () => {
      const now = getSimulatedTime();
      setSimNowMs(now);
      setInventory(ensureLogsInventory(now));
      setCheckoutSession(readLogsCheckoutSession());
    };

    syncInventory();
    const timer = setInterval(syncInventory, 5000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, syncInventory);
    window.addEventListener(LOGS_STATE_EVENT, syncInventory);
    window.addEventListener('storage', syncInventory);

    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, syncInventory);
      window.removeEventListener(LOGS_STATE_EVENT, syncInventory);
      window.removeEventListener('storage', syncInventory);
    };
  }, []);

  // Live MoniPay payment listener for persistent checkout session
  useEffect(() => {
    if (!checkoutSession) return;

    const checkPayment = () => {
      const matchedTxId = findMatchingLogsMoniPayTransfer(checkoutSession);
      if (!matchedTxId) return;

      const delivered = completeLogsCheckoutPayment(checkoutSession, matchedTxId);
      setCheckoutSession(null);
      setCheckoutStatusMsg(null);
      setSelectedProfile(null);
      setDeliveredOrder(delivered);
      setInventory(ensureLogsInventory(getSimulatedTime()));

      onTriggerNotification(
        'Logs.com Order Delivered',
        `@${delivered.user.username} (${delivered.user.followersCount.toLocaleString()} followers) is ready in X & emailed to Gmail.`
      );
      addLog(
        `Logs.com: Purchased @${delivered.user.username} (${delivered.user.followersCount.toLocaleString()} followers) for ${formatNGN(delivered.amountNGN)}`
      );
    };

    checkPayment();
    const poll = setInterval(checkPayment, 1200);
    window.addEventListener('monipay_external_update', checkPayment);
    window.addEventListener('storage', checkPayment);

    return () => {
      clearInterval(poll);
      window.removeEventListener('monipay_external_update', checkPayment);
      window.removeEventListener('storage', checkPayment);
    };
  }, [checkoutSession, onTriggerNotification, addLog]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inventory.profiles.filter((p) => {
      if (tierFilter !== 'all' && p.tierId !== tierFilter) return false;
      if (!q) return true;
      return (
        p.accountName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.niche.toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q)
      );
    });
  }, [inventory.profiles, tierFilter, searchQuery]);

  const customPricing = useMemo(
    () => calculateCustomProfilePriceNGN(customTierId),
    [customTierId]
  );

  const normalizedCustomHandle = customUsername
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .toLowerCase();

  const handleStartCatalogPayment = (listing: LogsProfileListing) => {
    const session = createLogsCatalogCheckout(listing);
    setSelectedProfile(null);
    setCheckoutStatusMsg(null);
    setCheckoutSession(session);
  };

  const handleStartCustomPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);
    if (!customName.trim() || customName.trim().length < 2) {
      setCustomError('Enter an account display name (at least 2 characters).');
      return;
    }
    if (!normalizedCustomHandle || normalizedCustomHandle.length < 3) {
      setCustomError('Enter a valid username (letters, numbers, or underscores, min 3 chars).');
      return;
    }

    const session = createLogsCustomCheckout({
      accountName: customName.trim(),
      username: normalizedCustomHandle,
      tierId: customTierId,
      location: customLocation,
      bio: customBio.trim(),
    });
    setCheckoutStatusMsg(null);
    setCheckoutSession(session);
    setCustomName('');
    setCustomUsername('');
    setCustomBio('');
  };

  const handleManualVerify = () => {
    if (!checkoutSession) return;
    const matchedTxId = findMatchingLogsMoniPayTransfer(checkoutSession);
    if (!matchedTxId) {
      setCheckoutStatusMsg(
        `No matching ${formatNGN(checkoutSession.amountNGN)} transfer to ${checkoutSession.accountNumber} found in MoniPay yet.`
      );
      return;
    }
    const delivered = completeLogsCheckoutPayment(checkoutSession, matchedTxId);
    setCheckoutSession(null);
    setCheckoutStatusMsg(null);
    setSelectedProfile(null);
    setDeliveredOrder(delivered);
    setInventory(ensureLogsInventory(getSimulatedTime()));

    onTriggerNotification(
      'Logs.com Order Delivered',
      `@${delivered.user.username} (${delivered.user.followersCount.toLocaleString()} followers) is ready in X & emailed to Gmail.`
    );
    addLog(`Logs.com: Verified & provisioned @${delivered.user.username}`);
  };

  return (
    <div className="min-h-full bg-[#09090B] text-zinc-100 -m-3 p-3.5 pb-10">
      {/* Top Storefront Bar */}
      <header className="pb-3.5 border-b border-zinc-800/90 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-base font-extrabold tracking-tight text-white whitespace-nowrap">
              logs.com
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1.5">
            <span>Verified X Profiles</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-zinc-300">
              <Clock className="w-3 h-3 text-sky-400" />
              {formatRefreshCountdown(inventory.lastRegenTime, simNowMs)}
            </span>
          </p>
        </div>

        {/* Pending Checkout Quick Re-open if active */}
        {checkoutSession && (
          <button
            type="button"
            onClick={() => setCheckoutStatusMsg(null)}
            className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300 text-[10.5px] font-semibold whitespace-nowrap shrink-0"
          >
            Pending Order
          </button>
        )}
      </header>

      {/* Primary Navigation Segmented Tabs */}
      <div className="mt-3.5 grid grid-cols-2 p-1 rounded-xl bg-zinc-900 border border-zinc-800/80">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`min-h-[40px] rounded-lg text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'catalog'
              ? 'bg-zinc-100 text-zinc-950 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Inventory ({inventory.profiles.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('custom')}
          className={`min-h-[40px] rounded-lg text-xs font-semibold transition whitespace-nowrap flex items-center justify-center gap-1.5 ${
            activeTab === 'custom'
              ? 'bg-zinc-100 text-zinc-950 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Custom Profile (2x)</span>
        </button>
      </div>

      {activeTab === 'catalog' ? (
        <div className="mt-3.5 space-y-3">
          {/* Search Input */}
          <div className="flex items-center gap-2 px-3 min-h-[42px] rounded-xl bg-zinc-900 border border-zinc-800 focus-within:border-sky-500/70 transition">
            <Search className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search handle, name, country, or niche..."
              className="flex-1 bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-zinc-500 hover:text-zinc-300"
                aria-label="Clear search"
              >
                <CloseIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Interactive Tier Filter Controls */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className={`min-h-[34px] px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition border ${
                tierFilter === 'all'
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
              }`}
            >
              All ({inventory.profiles.length})
            </button>
            {LOGS_TIERS.map((tier) => (
              <button
                key={tier.id}
                type="button"
                onClick={() => setTierFilter(tier.id)}
                className={`min-h-[34px] px-3 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition border tabular-nums ${
                  tierFilter === tier.id
                    ? 'bg-sky-500 text-white border-sky-500'
                    : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                }`}
              >
                {tier.shortLabel}
              </button>
            ))}
          </div>

          {/* 50-Profile Storefront List */}
          {filteredProfiles.length === 0 ? (
            <div className="py-12 text-center border border-zinc-800/80 rounded-2xl bg-zinc-900/40">
              <p className="text-xs font-semibold text-zinc-300">No profiles match your filter</p>
              <p className="text-[11px] text-zinc-500 mt-1">
                Try clearing your search or selecting another follower tier.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/80 border border-zinc-800/90 rounded-2xl bg-[#111114] overflow-hidden">
              {filteredProfiles.map((profile) => (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => setSelectedProfile(profile)}
                  className="w-full text-left px-3.5 py-3 flex items-center gap-3 hover:bg-zinc-900/90 active:bg-zinc-900 transition"
                >
                  <ProfilePhotoAvatar
                    avatarUrl={profile.avatarUrl}
                    handle={profile.username}
                    sizeClass="w-11 h-11"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="text-[13px] font-semibold text-white truncate">
                        {profile.accountName}
                      </span>
                      <VerifiedDot tier={profile.premiumTier} />
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate">
                      @{profile.username}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums flex items-center gap-1.5 truncate">
                      <span className="text-zinc-200 font-semibold">
                        {profile.followersCount.toLocaleString()} followers
                      </span>
                      <span aria-hidden="true" className="text-zinc-600">·</span>
                      <span className="text-zinc-400 inline-flex items-center gap-0.5 truncate">
                        <MapPin className="w-2.5 h-2.5 text-zinc-500 shrink-0" />
                        <span className="truncate">{profile.location}</span>
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-[13px] font-bold text-white tabular-nums">
                      {formatNGN(profile.priceNGN)}
                    </p>
                    <span className="text-[10.5px] font-medium text-sky-400 inline-flex items-center gap-0.5 mt-0.5">
                      Inspect <ArrowUpRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* CUSTOM PROFILE BUILDER (2X PRICE) */
        <form onSubmit={handleStartCustomPayment} className="mt-4 space-y-4">
          <div className="p-3.5 rounded-2xl bg-[#111114] border border-zinc-800/90">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400 shrink-0" />
              <h2 className="text-xs font-bold text-white">Custom X Profile Builder</h2>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
              Order an instant custom X account with your exact display name, handle, and follower tier. Custom orders are billed at <span className="text-white font-semibold">2x standard tier pricing</span> and delivered straight to X &amp; Gmail.
            </p>
          </div>

          {/* Live Preview Card */}
          <div className="p-3.5 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2">
            <div className="flex items-center gap-3">
              <ProfilePhotoAvatar
                avatarUrl={getGeneratedXAvatarUrl(normalizedCustomHandle || 'custom_x')}
                handle={normalizedCustomHandle || 'custom_x'}
                sizeClass="w-12 h-12"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-white truncate">
                  {customName.trim() || 'Your Account Name'}
                </p>
                <p className="text-xs text-zinc-400 truncate">
                  @{normalizedCustomHandle || 'your_username'}
                </p>
                <p className="text-[11px] text-sky-400 mt-0.5 tabular-nums flex items-center gap-1.5 truncate">
                  <span className="truncate">{customPricing.tier.label}</span>
                  <span aria-hidden="true" className="text-zinc-600">·</span>
                  <span className="text-zinc-300 inline-flex items-center gap-0.5 truncate">
                    <MapPin className="w-3 h-3 text-zinc-400 shrink-0" />
                    <span className="truncate">{customLocation}</span>
                  </span>
                </p>
              </div>
            </div>
            {customBio.trim() && (
              <p className="text-[11.5px] text-zinc-300 leading-snug break-words pt-1.5 border-t border-zinc-800/80">
                {customBio.trim()}
              </p>
            )}
          </div>

          {customError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs">
              {customError}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-zinc-300 mb-1.5">
                Account Name
              </label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Lagos Tech Insider"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-300 mb-1.5">
                Desired Username
              </label>
              <div className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-zinc-900 border border-zinc-800 focus-within:border-sky-500">
                <span className="text-xs text-zinc-500 mr-1">@</span>
                <input
                  type="text"
                  required
                  value={customUsername}
                  onChange={(e) => setCustomUsername(e.target.value)}
                  placeholder="lagostechinsider"
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="logs_custom_bio_input"
                  className="block text-[11px] font-semibold text-zinc-300"
                >
                  Profile Bio
                </label>
                <span className="text-[10px] text-zinc-500 tabular-nums">
                  {customBio.length}/160
                </span>
              </div>
              <textarea
                id="logs_custom_bio_input"
                rows={3}
                maxLength={160}
                value={customBio}
                onChange={(e) => setCustomBio(e.target.value)}
                placeholder="Write a custom bio for this X profile (optional)..."
                className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500 resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="logs_custom_location_select"
                className="block text-[11px] font-semibold text-zinc-300 mb-1.5"
              >
                Location (Country)
              </label>
              <div className="relative flex items-center min-h-[44px] px-3.5 rounded-xl bg-zinc-900 border border-zinc-800 focus-within:border-sky-500">
                <MapPin className="w-3.5 h-3.5 text-zinc-400 mr-2 shrink-0" />
                <select
                  id="logs_custom_location_select"
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  className="flex-1 bg-zinc-900 text-xs text-white focus:outline-none cursor-pointer"
                >
                  {WORLD_COUNTRIES.map((country) => (
                    <option
                      key={country.name}
                      value={country.name}
                      className="bg-zinc-900 text-white"
                    >
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-300 mb-1.5">
                Select Follower Tier (2x Custom Rate)
              </label>
              <div className="space-y-2">
                {LOGS_TIERS.map((tier) => {
                  const selected = customTierId === tier.id;
                  const doubled = tier.customBasePriceNGN * 2;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setCustomTierId(tier.id)}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-2 ${
                        selected
                          ? 'border-sky-500 bg-sky-500/10'
                          : 'border-zinc-800 bg-[#111114] hover:border-zinc-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white">{tier.label}</p>
                        <p className="text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                          Base {formatNGN(tier.customBasePriceNGN)} × 2 custom build
                        </p>
                      </div>
                      <p className="text-xs font-bold text-white tabular-nums shrink-0">
                        {formatNGN(doubled)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Pricing Summary + Pay CTA */}
          <div className="p-3.5 rounded-2xl bg-[#111114] border border-zinc-800 flex items-center justify-between tabular-nums">
            <div>
              <p className="text-[11px] text-zinc-400">Custom Profile Total (2x)</p>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                {formatNGN(customPricing.basePriceNGN)} × 2
              </p>
            </div>
            <p className="text-lg font-extrabold text-white">
              {formatNGN(customPricing.customPriceNGN)}
            </p>
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-white font-bold text-xs transition"
          >
            Pay {formatNGN(customPricing.customPriceNGN)} via MoniPay
          </button>
        </form>
      )}

      {/* =================================================================== */}
      {/* PROFILE DETAIL MODAL                                                */}
      {/* =================================================================== */}
      {selectedProfile && !checkoutSession && (
        <div className="absolute inset-0 z-[70] bg-black/75 backdrop-blur-xs flex items-end justify-center p-3">
          <div className="w-full max-w-[340px] rounded-2xl bg-[#111114] border border-zinc-800 p-4 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <ProfilePhotoAvatar
                  avatarUrl={selectedProfile.avatarUrl}
                  handle={selectedProfile.username}
                  sizeClass="w-14 h-14"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h3 className="text-sm font-bold text-white truncate">
                      {selectedProfile.accountName}
                    </h3>
                    <VerifiedDot tier={selectedProfile.premiumTier} />
                  </div>
                  <p className="text-xs text-zinc-400 truncate">@{selectedProfile.username}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                    <span className="text-zinc-200 font-medium truncate">
                      {selectedProfile.location}
                    </span>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className="text-zinc-500 shrink-0">
                      {selectedProfile.accountAgeYears}y aged
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white shrink-0"
                aria-label="Close profile details"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed">{selectedProfile.bio}</p>

            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-zinc-950 border border-zinc-800/90 tabular-nums">
              <div>
                <p className="text-[10.5px] text-zinc-500">Exact Followers</p>
                <p className="text-sm font-bold text-white mt-0.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  {selectedProfile.followersCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] text-zinc-500">Following</p>
                <p className="text-sm font-bold text-zinc-200 mt-0.5">
                  {selectedProfile.followingCount.toLocaleString()}
                </p>
              </div>
              <div className="col-span-2 pt-2 border-t border-zinc-800/80 flex items-center justify-between text-[11px]">
                <span className="text-zinc-500">Registered Location</span>
                <span className="font-semibold text-zinc-200 inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-sky-400" />
                  {selectedProfile.location}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-3">
              <div className="tabular-nums">
                <p className="text-[10.5px] text-zinc-400">Instant Ownership Price</p>
                <p className="text-lg font-extrabold text-white">
                  {formatNGN(selectedProfile.priceNGN)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleStartCatalogPayment(selectedProfile)}
                className="min-h-[44px] px-5 rounded-xl bg-sky-500 hover:bg-sky-400 active:scale-[0.98] text-white text-xs font-bold transition whitespace-nowrap"
              >
                Pay {formatNGN(selectedProfile.priceNGN)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PERSISTENT 10-DIGIT MONIPAY CHECKOUT MODAL                          */}
      {/* =================================================================== */}
      {checkoutSession && (
        <div className="absolute inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-[336px] rounded-2xl bg-[#111114] border border-zinc-800 p-4 space-y-3.5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-sky-400">MoniPay Checkout</p>
                <h3 className="text-sm font-bold text-white mt-0.5">
                  Complete Bank Transfer
                </h3>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            </div>

            {/* Order Summary */}
            <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center gap-2.5">
              <ProfilePhotoAvatar
                avatarUrl={checkoutSession.avatarUrl}
                handle={checkoutSession.username}
                sizeClass="w-10 h-10"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  {checkoutSession.accountName} (@{checkoutSession.username})
                </p>
                <p className="text-[11px] text-zinc-400 tabular-nums truncate">
                  {checkoutSession.followersCount.toLocaleString()} followers ·{' '}
                  {checkoutSession.location || 'United States'} ·{' '}
                  {checkoutSession.kind === 'custom' ? 'Custom 2x' : 'Instant Drop'}
                </p>
              </div>
            </div>

            {/* Transfer Details */}
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-zinc-500">Account Name</p>
                  <p className="font-bold text-white truncate">{checkoutSession.beneficiaryName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('name', checkoutSession.beneficiaryName)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[10.5px] font-semibold text-zinc-200 flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'name' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'name' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-950 border border-sky-500/40 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-zinc-500">10-Digit MoniPay Account Number</p>
                  <p className="font-mono text-sm font-extrabold text-sky-400 tracking-wider tabular-nums">
                    {checkoutSession.accountNumber}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('acct', checkoutSession.accountNumber)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-[10.5px] font-semibold text-sky-300 flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'acct' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'acct' ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 tabular-nums">
                <div>
                  <p className="text-[10px] text-zinc-500">Exact Amount to Transfer</p>
                  <p className="text-base font-extrabold text-emerald-400">
                    {formatNGN(checkoutSession.amountNGN)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('amt', String(checkoutSession.amountNGN))}
                  className="min-h-[32px] px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[10.5px] font-semibold text-zinc-200 flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'amt' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'amt' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            <p className="text-[10.5px] text-zinc-400 leading-relaxed">
              Switch to the <span className="text-white font-semibold">MoniPay</span> app and transfer the exact amount to the 10-digit account above. This order stays active automatically while you switch apps.
            </p>

            {checkoutStatusMsg && (
              <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[11px]">
                {checkoutStatusMsg}
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleManualVerify}
                className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
              >
                I Have Paid — Verify Now
              </button>
              <button
                type="button"
                onClick={() => {
                  clearLogsCheckoutSession();
                  setCheckoutSession(null);
                  setCheckoutStatusMsg(null);
                }}
                className="w-full min-h-[38px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-semibold transition"
              >
                Cancel Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* POST-PAYMENT CREDENTIALS DELIVERED MODAL                            */}
      {/* =================================================================== */}
      {deliveredOrder && (
        <div className="absolute inset-0 z-[85] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-[336px] rounded-2xl bg-[#111114] border border-emerald-500/40 p-4 space-y-3.5 shadow-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-emerald-400">Account Provisioned</p>
                <p className="text-[11px] text-zinc-400 truncate">
                  Order {deliveredOrder.orderRef} · Sent to Gmail
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center gap-3">
              <ProfilePhotoAvatar
                avatarUrl={deliveredOrder.user.profileAvatarUrl || getGeneratedXAvatarUrl(deliveredOrder.user.username)}
                handle={deliveredOrder.user.username}
                sizeClass="w-11 h-11"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  {deliveredOrder.user.accountName}
                </p>
                <p className="text-[11px] text-zinc-400 truncate">
                  @{deliveredOrder.user.username} · {deliveredOrder.user.followersCount.toLocaleString()} followers
                </p>
                <p className="text-[10.5px] text-sky-400 inline-flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span>{deliveredOrder.user.location}</span>
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-zinc-500">Login Email</p>
                  <p className="font-mono text-xs font-bold text-amber-300 truncate">
                    {deliveredOrder.loginEmail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('del_email', deliveredOrder.loginEmail)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[10.5px] font-semibold text-zinc-200 flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'del_email' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'del_email' ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <div className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-zinc-500">Password</p>
                  <p className="font-mono text-xs font-bold text-amber-300 truncate">
                    {deliveredOrder.password}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard('del_pass', deliveredOrder.password)}
                  className="min-h-[32px] px-2.5 rounded-lg bg-zinc-900 border border-zinc-700 text-[10.5px] font-semibold text-zinc-200 flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'del_pass' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copiedField === 'del_pass' ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Your account is already registered in the <span className="text-white font-semibold">X</span> app and a receipt with copy buttons has been delivered to <span className="text-white font-semibold">Gmail</span> from <span className="font-mono text-zinc-300">orders@logs.com</span>.
            </p>

            <button
              type="button"
              onClick={() => setDeliveredOrder(null)}
              className="w-full min-h-[42px] rounded-xl bg-white text-zinc-950 font-bold text-xs transition active:scale-[0.98]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
