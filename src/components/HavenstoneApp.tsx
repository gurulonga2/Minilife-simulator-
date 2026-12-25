import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Home,
  Hotel,
  Briefcase,
  Settings,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Users,
  X,
  AlertTriangle,
  Plus,
  Trash2,
  BedDouble,
  Bath,
  Clock,
  CheckCircle2,
  Palette,
  RefreshCw,
} from 'lucide-react';
import {
  HAVENSTONE_ACCOUNT_NAME,
  HAVENSTONE_BANK_NAME,
  HAVENSTONE_OPEN_RENEW_EVENT,
  HAVENSTONE_THEMES,
  HavenstoneBooking,
  HavenstoneCategory,
  HavenstoneCheckoutSession,
  HavenstoneGuest,
  HavenstoneListing,
  HavenstonePortfolioItem,
  HavenstoneThemeId,
  HavenstoneUser,
  addSharedResidenceToUser,
  checkHavenstoneHotelLifecycle,
  ensureHavenstoneUserForActiveProfile,
  finalizeHavenstonePayment,
  findMatchingHavenstoneMoniPayTx,
  formatNaira,
  generateGtbAccountNumber,
  getHavenstoneTheme,
  getSavedHavenstoneThemeId,
  lookupHavenstoneUserByProfileNumber,
  readHavenstoneCheckoutSession,
  removeSharedResidenceFromUser,
  saveHavenstoneCheckoutSession,
  subscribeToHavenstoneListings,
  subscribeToMyHavenstoneBookings,
  subscribeToMyHavenstonePortfolio,
  terminateHavenstoneBooking,
  updateHavenstoneUserTheme,
  updatePortfolioOccupants,
} from '../lib/havenstone';
import { LIFE_PROFILE_UPDATED_EVENT } from '../lib/lifeProfile';
import { SIMULATED_TIME_OFFSET_EVENT, getSimulatedTime } from '../lib/time';

interface HavenstoneAppProps {
  onTriggerNotification?: (title: string, body: string) => void;
  setActiveApp?: (appId: string | null) => void;
}

type HsTab = 'explore' | 'booked' | 'rent' | 'portfolio' | 'settings';
type HsFilter = 'all' | HavenstoneCategory;

function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Ended';
  const totalMins = Math.ceil(ms / 60_000);
  if (totalMins < 60) return `${totalMins}m left`;
  const hrs = Math.floor(totalMins / 60);
  if (hrs < 24) return `${hrs}h ${totalMins % 60}m left`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h left`;
}

export const HavenstoneApp: React.FC<HavenstoneAppProps> = ({
  onTriggerNotification,
  setActiveApp,
}) => {
  const [tab, setTab] = useState<HsTab>('explore');
  const [filter, setFilter] = useState<HsFilter>('all');
  const [themeId, setThemeId] = useState<HavenstoneThemeId>(() => getSavedHavenstoneThemeId());
  const theme = useMemo(() => getHavenstoneTheme(themeId), [themeId]);

  const [user, setUser] = useState<HavenstoneUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [listings, setListings] = useState<HavenstoneListing[]>([]);
  const [bookings, setBookings] = useState<HavenstoneBooking[]>([]);
  const [portfolio, setPortfolio] = useState<HavenstonePortfolioItem[]>([]);
  const [nowMs, setNowMs] = useState(() => getSimulatedTime());

  // Detail modal & image index
  const [selectedListing, setSelectedListing] = useState<HavenstoneListing | null>(null);
  const [imgIndexMap, setImgIndexMap] = useState<Record<string, number>>({});

  // Persistent checkout modal
  const [checkout, setCheckout] = useState<HavenstoneCheckoutSession | null>(() =>
    readHavenstoneCheckoutSession()
  );
  const [lookupStates, setLookupStates] = useState<Record<number, { loading: boolean; user?: HavenstoneUser | null; error?: string }>>({});
  const [confirmingPay, setConfirmingPay] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Terminate confirmation (inline, no window.confirm)
  const [confirmTerminate, setConfirmTerminate] = useState<HavenstoneBooking | null>(null);
  const [terminating, setTerminating] = useState(false);

  // Portfolio add occupant state
  const [addingOccItemId, setAddingOccItemId] = useState<string | null>(null);
  const [occInput, setOccInput] = useState('');
  const [occFound, setOccFound] = useState<HavenstoneUser | null>(null);
  const [occErr, setOccErr] = useState<string | null>(null);
  const [occBusy, setOccBusy] = useState(false);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 4000);
  };

  const copyToClipboard = (val: string, label: string) => {
    void navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 1600);
  };

  // Init signed-in Havenstone cloud profile (permanent 9-digit number across all devices)
  useEffect(() => {
    let active = true;
    const loadUser = async () => {
      setLoadingUser(true);
      const u = await ensureHavenstoneUserForActiveProfile();
      if (!active) return;
      setUser(u);
      if (u?.theme) setThemeId(u.theme);
      setLoadingUser(false);
    };
    void loadUser();
    const onLife = () => void loadUser();
    window.addEventListener(LIFE_PROFILE_UPDATED_EVENT, onLife);
    return () => {
      active = false;
      window.removeEventListener(LIFE_PROFILE_UPDATED_EVENT, onLife);
    };
  }, []);

  // Subscribe to live listings uploaded from /admin
  useEffect(() => {
    const unsub = subscribeToHavenstoneListings(setListings);
    return unsub;
  }, []);

  // Subscribe to user bookings & portfolio
  useEffect(() => {
    if (!user?.profileNumber) return;
    const unsubB = subscribeToMyHavenstoneBookings(user.profileNumber, setBookings);
    const unsubP = subscribeToMyHavenstonePortfolio(user.profileNumber, setPortfolio);
    return () => {
      unsubB();
      unsubP();
    };
  }, [user?.profileNumber]);

  // Clock tick & hotel eviction lifecycle watcher
  useEffect(() => {
    const tick = () => {
      setNowMs(getSimulatedTime());
      void checkHavenstoneHotelLifecycle();
    };
    tick();
    const id = window.setInterval(tick, 20000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, tick);
    };
  }, [user?.profileNumber]);

  // Listen for renewal shortcut event
  useEffect(() => {
    const onRenew = (e: Event) => {
      const listingId = (e as CustomEvent)?.detail?.listingId;
      if (!listingId) return;
      const found = listings.find((l) => l.id === listingId);
      if (found) startCheckout(found, true);
    };
    window.addEventListener(HAVENSTONE_OPEN_RENEW_EVENT, onRenew);
    return () => window.removeEventListener(HAVENSTONE_OPEN_RENEW_EVENT, onRenew);
  }, [listings]);

  const updateCheckout = (next: HavenstoneCheckoutSession | null) => {
    setCheckout(next);
    saveHavenstoneCheckoutSession(next);
    setPayError(null);
  };

  const startCheckout = (listing: HavenstoneListing, isRenewal = false) => {
    if (listing.category === 'hotel' && (listing.roomsAvailable ?? 0) <= 0) {
      showNotice('err', 'No rooms currently available at this hotel.');
      return;
    }
    const gtb = generateGtbAccountNumber();
    const session: HavenstoneCheckoutSession = {
      listingId: listing.id,
      listingName: listing.name,
      category: listing.category,
      unitPriceNgn: listing.priceNgn,
      step: listing.category === 'hotel' ? 'days' : listing.category === 'apartment' ? 'people' : 'pay',
      days: 1,
      peopleCount: 1,
      extraProfileInputs: [],
      extraGuests: [],
      totalAmountNgn: listing.priceNgn,
      gtbAccountNumber: gtb,
      createdAt: getSimulatedTime(),
      isRenewal,
    };
    setLookupStates({});
    updateCheckout(session);
    setSelectedListing(null);
  };

  const handlePeopleCountChange = (count: number) => {
    if (!checkout) return;
    const clamped = Math.max(1, Math.min(8, count));
    const extrasNeeded = clamped - 1;
    const nextInputs = Array.from({ length: extrasNeeded }, (_, i) => checkout.extraProfileInputs[i] || '');
    const nextGuests = Array.from({ length: extrasNeeded }, (_, i) => checkout.extraGuests[i]).filter(Boolean) as HavenstoneGuest[];
    updateCheckout({
      ...checkout,
      peopleCount: clamped,
      extraProfileInputs: nextInputs,
      extraGuests: nextGuests,
    });
  };

  const handleExtraProfileInput = (idx: number, raw: string) => {
    if (!checkout) return;
    const digits = raw.replace(/\D/g, '').slice(0, 9);
    const nextInputs = [...checkout.extraProfileInputs];
    nextInputs[idx] = digits;
    const nextGuests = [...checkout.extraGuests];
    nextGuests[idx] = undefined as unknown as HavenstoneGuest;

    updateCheckout({
      ...checkout,
      extraProfileInputs: nextInputs,
      extraGuests: nextGuests.filter(Boolean),
    });

    if (digits.length === 9) {
      if (digits === user?.profileNumber) {
        setLookupStates((prev) => ({
          ...prev,
          [idx]: { loading: false, user: null, error: 'You are already included as the primary guest.' },
        }));
        return;
      }
      setLookupStates((prev) => ({ ...prev, [idx]: { loading: true } }));
      void lookupHavenstoneUserByProfileNumber(digits).then((found) => {
        if (!found) {
          setLookupStates((prev) => ({
            ...prev,
            [idx]: { loading: false, user: null, error: 'No Havenstone user found with this 9-digit number.' },
          }));
        } else {
          setLookupStates((prev) => ({ ...prev, [idx]: { loading: false, user: found } }));
          setCheckout((curr) => {
            if (!curr) return curr;
            const arr = [...(curr.extraGuests || [])];
            const cleaned = arr.filter((g) => g && g.profileNumber !== found.profileNumber);
            cleaned.push({ profileNumber: found.profileNumber, fullName: found.fullName });
            const updated = { ...curr, extraGuests: cleaned };
            saveHavenstoneCheckoutSession(updated);
            return updated;
          });
        }
      });
    } else {
      setLookupStates((prev) => ({ ...prev, [idx]: { loading: false, user: null } }));
    }
  };

  const proceedFromPeople = () => {
    if (!checkout) return;
    const needed = Math.max(0, checkout.peopleCount - 1);
    if (needed > 0) {
      const resolvedGuests: HavenstoneGuest[] = [];
      for (let i = 0; i < needed; i++) {
        const st = lookupStates[i];
        if (!st?.user) {
          setPayError(`Please enter a valid 9-digit Profile Number for guest #${i + 2}.`);
          return;
        }
        resolvedGuests.push({ profileNumber: st.user.profileNumber, fullName: st.user.fullName });
      }
      updateCheckout({
        ...checkout,
        extraGuests: resolvedGuests,
        step: 'pay',
        totalAmountNgn: checkout.category === 'hotel' ? checkout.unitPriceNgn * Math.max(1, checkout.days) : checkout.unitPriceNgn,
      });
      return;
    }
    updateCheckout({
      ...checkout,
      extraGuests: [],
      step: 'pay',
      totalAmountNgn: checkout.category === 'hotel' ? checkout.unitPriceNgn * Math.max(1, checkout.days) : checkout.unitPriceNgn,
    });
  };

  const handleConfirmPayment = async () => {
    if (!checkout || !user) return;
    setConfirmingPay(true);
    setPayError(null);
    const txId = findMatchingHavenstoneMoniPayTx(checkout);
    if (!txId) {
      setConfirmingPay(false);
      setPayError(
        `Payment not yet detected in MoniPay. Transfer ${formatNaira(checkout.totalAmountNgn)} to ${HAVENSTONE_BANK_NAME} · ${checkout.gtbAccountNumber} (${HAVENSTONE_ACCOUNT_NAME}) in MoniPay, then tap Confirm.`
      );
      return;
    }
    const listingObj = listings.find((l) => l.id === checkout.listingId) || null;
    const res = await finalizeHavenstonePayment(checkout, user, listingObj, txId);
    setConfirmingPay(false);
    if (!res.ok) {
      setPayError(res.error || 'Could not confirm booking.');
      return;
    }
    const doneCat = checkout.category;
    const doneName = checkout.listingName;
    if (doneCat === 'hotel') {
      setUser((prev) =>
        prev ? { ...prev, currentHotelLodging: `Currently lodged in a hotel (${doneName})` } : prev
      );
      setTab('booked');
      showNotice('ok', `Booked! Checked in at ${doneName}.`);
      onTriggerNotification?.('Havenstone & Hotels', `Check-in confirmed at ${doneName}`);
    } else if (doneCat === 'apartment') {
      setTab('rent');
      showNotice('ok', `Lease active for ${doneName}.`);
      onTriggerNotification?.('Havenstone & Hotels', `Apartment rented: ${doneName}`);
    } else {
      setTab('portfolio');
      showNotice('ok', `${doneName} added to your portfolio!`);
      onTriggerNotification?.('Havenstone & Hotels', `Property acquired: ${doneName}`);
    }
    updateCheckout(null);
  };

  const handleTerminateConfirm = async () => {
    if (!confirmTerminate) return;
    setTerminating(true);
    try {
      await terminateHavenstoneBooking(confirmTerminate);
      if (confirmTerminate.category === 'hotel') {
        setUser((prev) => (prev ? { ...prev, currentHotelLodging: null } : prev));
      }
      showNotice(
        'ok',
        confirmTerminate.category === 'hotel'
          ? 'Hotel stay terminated (no refund).'
          : 'Apartment lease terminated (no refund).'
      );
    } catch {
      showNotice('err', 'Could not terminate right now. Please try again.');
    } finally {
      setTerminating(false);
      setConfirmTerminate(null);
    }
  };

  const handleLookupPortfolioOccupant = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 9);
    setOccInput(digits);
    setOccFound(null);
    setOccErr(null);
    if (digits.length === 9) {
      void lookupHavenstoneUserByProfileNumber(digits).then((found) => {
        if (!found) setOccErr('No user found with this 9-digit Profile Number.');
        else setOccFound(found);
      });
    }
  };

  const handleAddPortfolioOccupant = async (item: HavenstonePortfolioItem) => {
    if (!occFound) return;
    if (item.occupants.some((o) => o.profileNumber === occFound.profileNumber)) {
      setOccErr('This person is already listed on this property.');
      return;
    }
    setOccBusy(true);
    try {
      const next = [
        ...item.occupants,
        { profileNumber: occFound.profileNumber, fullName: occFound.fullName },
      ];
      await updatePortfolioOccupants(item.id, next);
      await addSharedResidenceToUser(occFound.profileNumber, {
        id: item.id,
        type: 'house',
        text: `Living with ${item.ownerName}`,
        ownerProfileNumber: item.ownerProfileNumber,
        ownerName: item.ownerName,
      });
      setOccInput('');
      setOccFound(null);
      setAddingOccItemId(null);
      showNotice('ok', `Added ${occFound.fullName} to ${item.listingName}.`);
    } catch {
      setOccErr('Failed to add occupant.');
    } finally {
      setOccBusy(false);
    }
  };

  const handleRemovePortfolioOccupant = async (item: HavenstonePortfolioItem, profileNum: string) => {
    if (profileNum === item.ownerProfileNumber) return;
    try {
      const next = item.occupants.filter((o) => o.profileNumber !== profileNum);
      await updatePortfolioOccupants(item.id, next);
      await removeSharedResidenceFromUser(profileNum, item.id);
      showNotice('ok', 'Occupant removed.');
    } catch {
      showNotice('err', 'Failed to remove occupant.');
    }
  };

  const filteredListings = useMemo(() => {
    if (filter === 'all') return listings;
    return listings.filter((l) => l.category === filter);
  }, [listings, filter]);

  const hotelBookings = useMemo(() => bookings.filter((b) => b.category === 'hotel'), [bookings]);
  const apartmentRentals = useMemo(() => bookings.filter((b) => b.category === 'apartment'), [bookings]);

  const cycleImage = (listingId: string, total: number, delta: number) => {
    if (total <= 1) return;
    setImgIndexMap((prev) => ({
      ...prev,
      [listingId]: ((prev[listingId] || 0) + delta + total) % total,
    }));
  };

  if (loadingUser) {
    return (
      <div
        className="h-full w-full flex flex-col items-center justify-center p-6 text-center"
        style={{ background: theme.bg, color: theme.text }}
      >
        <div className="text-xl font-bold tracking-[0.18em]" style={{ color: theme.accent }}>
          HAVENSTONE
        </div>
        <p className="text-xs mt-2 opacity-70">Connecting to cloud...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div
        className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-3"
        style={{ background: theme.bg, color: theme.text }}
      >
        <Building2 className="w-10 h-10" style={{ color: theme.accent }} />
        <h2 className="text-lg font-bold tracking-tight">Havenstone & Hotels</h2>
        <p className="text-xs leading-relaxed max-w-[260px]" style={{ color: theme.muted }}>
          Please sign in to your main phone profile to receive your permanent 9-digit Havenstone Profile Number.
        </p>
      </div>
    );
  }

  return (
    <div
      id="havenstone_app_root"
      className="h-full w-full flex flex-col overflow-hidden font-sans relative"
      style={{ background: theme.bg, color: theme.text }}
    >
      {/* Top Bar */}
      <div
        className="px-4 pt-12 pb-3 shrink-0 flex items-end justify-between border-b"
        style={{ background: theme.surface, borderColor: theme.border }}
      >
        <div className="min-w-0">
          <div className="text-[18px] font-extrabold tracking-[0.14em] leading-none" style={{ color: theme.text }}>
            HAVENSTONE
          </div>
          <p className="text-[10.5px] font-semibold tracking-[0.2em] mt-1 uppercase" style={{ color: theme.accent }}>
            Realty &amp; Hotels
          </p>
        </div>
        <button
          type="button"
          onClick={() => setTab('settings')}
          className="text-right cursor-pointer focus:outline-none"
        >
          <p className="text-[9.5px] uppercase tracking-wider" style={{ color: theme.muted }}>
            Profile ID
          </p>
          <p className="text-xs font-mono font-bold tabular-nums" style={{ color: theme.accent }}>
            {user.profileNumber}
          </p>
        </button>
      </div>

      {/* Inline Notice Banner */}
      {banner && (
        <div
          className="mx-3 mt-2 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 shrink-0"
          style={{
            background: banner.type === 'ok' ? 'rgba(16,185,129,0.16)' : 'rgba(244,63,94,0.16)',
            color: banner.type === 'ok' ? '#34d399' : '#fb7185',
            border: `1px solid ${banner.type === 'ok' ? 'rgba(52,211,153,0.35)' : 'rgba(251,113,133,0.35)'}`,
          }}
        >
          {banner.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span className="truncate">{banner.text}</span>
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 pb-20 space-y-3.5">
        {/* ================= EXPLORE (ALL SALES) ================= */}
        {tab === 'explore' && (
          <>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl" style={{ background: theme.surfaceAlt }}>
              {([
                { id: 'all', label: 'All' },
                { id: 'hotel', label: 'Hotels' },
                { id: 'apartment', label: 'Apartments' },
                { id: 'house', label: 'Homes' },
              ] as { id: HsFilter; label: string }[]).map((f) => {
                const active = filter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className="py-1.5 rounded-lg text-[10.5px] font-semibold transition cursor-pointer whitespace-nowrap"
                    style={{
                      background: active ? theme.accent : 'transparent',
                      color: active ? theme.accentText : theme.muted,
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {filteredListings.length === 0 ? (
              <div
                className="rounded-2xl p-8 text-center space-y-2 border"
                style={{ background: theme.surface, borderColor: theme.border }}
              >
                <Building2 className="w-8 h-8 mx-auto opacity-50" style={{ color: theme.accent }} />
                <p className="text-sm font-semibold">No listings available yet</p>
                <p className="text-[11px]" style={{ color: theme.muted }}>
                  Properties uploaded from the Havenstone admin portal appear here live.
                </p>
              </div>
            ) : (
              filteredListings.map((item) => {
                const imgs = item.images || [];
                const idx = imgIndexMap[item.id] || 0;
                const activeImg = imgs[idx];
                const isHotel = item.category === 'hotel';
                const soldOut = isHotel && (item.roomsAvailable ?? 0) <= 0;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl overflow-hidden border"
                    style={{ background: theme.surface, borderColor: theme.border }}
                  >
                    {/* Image Carousel */}
                    <div
                      className="relative h-44 w-full flex items-center justify-center overflow-hidden"
                      style={{ background: theme.surfaceAlt }}
                    >
                      {activeImg ? (
                        <img
                          src={activeImg}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Building2 className="w-10 h-10 opacity-30" style={{ color: theme.accent }} />
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
                      {imgs.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => cycleImage(item.id, imgs.length, -1)}
                            className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                            aria-label="Previous photo"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => cycleImage(item.id, imgs.length, 1)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer"
                            aria-label="Next photo"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <span className="absolute bottom-2 right-2.5 text-[10px] font-mono text-white/90">
                            {idx + 1} / {imgs.length}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Details */}
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-bold leading-snug truncate">{item.name}</h3>
                          <p className="text-[11px] mt-0.5" style={{ color: theme.muted }}>
                            {isHotel
                              ? `Hotel · ${item.hotelType === 'suite' ? `Suite (${item.suiteRooms || 1} rooms)` : 'Standard'} · ${item.roomsAvailable ?? 0} available`
                              : `${item.category === 'apartment' ? 'Apartment' : 'House for Sale'} · ${item.bedrooms || 0} rooms · ${item.bathrooms || 0} baths`}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[14px] font-extrabold tabular-nums" style={{ color: theme.accent }}>
                            {formatNaira(item.priceNgn)}
                          </p>
                          <p className="text-[9.5px]" style={{ color: theme.muted }}>
                            {item.category === 'hotel' ? 'per day' : item.category === 'apartment' ? 'per month' : 'sale price'}
                          </p>
                        </div>
                      </div>

                      {item.description && (
                        <p className="text-[11.5px] leading-relaxed line-clamp-2" style={{ color: theme.muted }}>
                          {item.description}
                        </p>
                      )}

                      {!isHotel && item.amenities && item.amenities.length > 0 && (
                        <p className="text-[10.5px] leading-relaxed" style={{ color: theme.muted }}>
                          {item.amenities
                            .slice(0, 4)
                            .map((a) => (a.count > 1 ? `${a.name} (${a.count})` : a.name))
                            .join(' · ')}
                          {item.amenities.length > 4 ? ` · +${item.amenities.length - 4} more` : ''}
                        </p>
                      )}

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setSelectedListing(item)}
                          className="flex-1 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
                          style={{ borderColor: theme.border, color: theme.text }}
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={soldOut}
                          onClick={() => startCheckout(item)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-45"
                          style={{ background: theme.accent, color: theme.accentText }}
                        >
                          {soldOut
                            ? 'Sold Out'
                            : item.category === 'hotel'
                              ? 'Book'
                              : item.category === 'apartment'
                                ? 'Rent'
                                : 'Buy'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {/* ================= BOOKED (HOTELS) ================= */}
        {tab === 'booked' && (
          <div className="space-y-3">
            {user.currentHotelLodging && (
              <div
                className="p-3 rounded-xl border text-xs font-semibold flex items-center gap-2"
                style={{ background: theme.surfaceAlt, borderColor: theme.border, color: theme.accent }}
              >
                <Hotel className="w-4 h-4 shrink-0" />
                <span>{user.currentHotelLodging}</span>
              </div>
            )}
            {hotelBookings.length === 0 ? (
              <div
                className="rounded-2xl p-8 text-center space-y-2 border"
                style={{ background: theme.surface, borderColor: theme.border }}
              >
                <Hotel className="w-8 h-8 mx-auto opacity-50" style={{ color: theme.accent }} />
                <p className="text-sm font-semibold">No hotel bookings yet</p>
                <p className="text-[11px]" style={{ color: theme.muted }}>
                  Explore hotels and reserve your stay from the Explore tab.
                </p>
              </div>
            ) : (
              hotelBookings.map((b) => {
                const remaining = b.expiresAt ? b.expiresAt - nowMs : 0;
                const matchedListing = listings.find((l) => l.id === b.listingId);
                return (
                  <div
                    key={b.id}
                    className="rounded-2xl p-3.5 border space-y-2.5"
                    style={{ background: theme.surface, borderColor: theme.border }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold">{b.listingName}</h3>
                        <p className="text-[11px] mt-0.5" style={{ color: theme.muted }}>
                          {b.days || 1} day{(b.days || 1) > 1 ? 's' : ''} · {formatNaira(b.totalPaidNgn)} ·{' '}
                          {b.status === 'active'
                            ? 'Booked'
                            : b.status === 'evicted'
                              ? 'Checked Out'
                              : 'Terminated'}
                        </p>
                      </div>
                      {b.status === 'active' && (
                        <span className="text-[10.5px] font-mono font-semibold flex items-center gap-1" style={{ color: theme.accent }}>
                          <Clock className="w-3 h-3" />
                          {formatRemaining(remaining)}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] space-y-1" style={{ color: theme.muted }}>
                      <p className="font-semibold" style={{ color: theme.text }}>
                        Guests ({b.guests.length})
                      </p>
                      {b.guests.map((g) => (
                        <p key={g.profileNumber} className="font-mono text-[10.5px]">
                          {g.fullName} · {g.profileNumber}
                        </p>
                      ))}
                    </div>

                    <div className="flex gap-2 pt-1">
                      {matchedListing && (
                        <button
                          type="button"
                          onClick={() => startCheckout(matchedListing, true)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                          style={{ background: theme.accent, color: theme.accentText }}
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Renew Stay
                        </button>
                      )}
                      {b.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => setConfirmTerminate(b)}
                          className="flex-1 py-2 rounded-xl text-xs font-semibold border border-rose-500/40 text-rose-400 cursor-pointer"
                        >
                          Terminate
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ================= RENT (APARTMENTS) ================= */}
        {tab === 'rent' && (
          <div className="space-y-3">
            {apartmentRentals.length === 0 ? (
              <div
                className="rounded-2xl p-8 text-center space-y-2 border"
                style={{ background: theme.surface, borderColor: theme.border }}
              >
                <Home className="w-8 h-8 mx-auto opacity-50" style={{ color: theme.accent }} />
                <p className="text-sm font-semibold">No rented apartments yet</p>
                <p className="text-[11px]" style={{ color: theme.muted }}>
                  Apartments you rent appear here with occupants and lease options.
                </p>
              </div>
            ) : (
              apartmentRentals.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl p-3.5 border space-y-2.5"
                  style={{ background: theme.surface, borderColor: theme.border }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">{r.listingName}</h3>
                      <p className="text-[11px] mt-0.5" style={{ color: theme.muted }}>
                        {formatNaira(r.monthlyPriceNgn || r.totalPaidNgn)} / month ·{' '}
                        {r.status === 'active' ? 'Active Lease' : 'Terminated'}
                      </p>
                    </div>
                  </div>
                  <div className="text-[11px] space-y-1" style={{ color: theme.muted }}>
                    <p className="font-semibold" style={{ color: theme.text }}>
                      Occupants ({r.guests.length})
                    </p>
                    {r.guests.map((g) => (
                      <p key={g.profileNumber} className="font-mono text-[10.5px]">
                        {g.fullName} · {g.profileNumber}
                      </p>
                    ))}
                  </div>
                  {r.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => setConfirmTerminate(r)}
                      className="w-full py-2 rounded-xl text-xs font-semibold border border-rose-500/40 text-rose-400 cursor-pointer"
                    >
                      Terminate Lease
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* ================= MY PORTFOLIO (OWNED HOUSES) ================= */}
        {tab === 'portfolio' && (
          <div className="space-y-3">
            {portfolio.length === 0 ? (
              <div
                className="rounded-2xl p-8 text-center space-y-2 border"
                style={{ background: theme.surface, borderColor: theme.border }}
              >
                <Briefcase className="w-8 h-8 mx-auto opacity-50" style={{ color: theme.accent }} />
                <p className="text-sm font-semibold">Your portfolio is empty</p>
                <p className="text-[11px]" style={{ color: theme.muted }}>
                  Houses you purchase appear here. Add residents anytime after purchase using their 9-digit Profile Number.
                </p>
              </div>
            ) : (
              portfolio.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl overflow-hidden border"
                  style={{ background: theme.surface, borderColor: theme.border }}
                >
                  {p.image && (
                    <img
                      src={p.image}
                      alt={p.listingName}
                      referrerPolicy="no-referrer"
                      className="w-full h-36 object-cover"
                    />
                  )}
                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold">{p.listingName}</h3>
                        <p className="text-[11px]" style={{ color: theme.muted }}>
                          Owned · {p.bedrooms || 0} rooms · {p.bathrooms || 0} baths
                        </p>
                      </div>
                      <p className="text-xs font-bold tabular-nums" style={{ color: theme.accent }}>
                        {formatNaira(p.pricePaidNgn)}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold">Household ({p.occupants.length})</p>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingOccItemId(addingOccItemId === p.id ? null : p.id);
                            setOccInput('');
                            setOccFound(null);
                            setOccErr(null);
                          }}
                          className="text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          style={{ color: theme.accent }}
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Person
                        </button>
                      </div>

                      {p.occupants.map((o) => (
                        <div
                          key={o.profileNumber}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px]"
                          style={{ background: theme.surfaceAlt }}
                        >
                          <span>
                            {o.fullName}{' '}
                            <span className="font-mono opacity-70">({o.profileNumber})</span>
                          </span>
                          {o.profileNumber !== p.ownerProfileNumber ? (
                            <button
                              type="button"
                              onClick={() => void handleRemovePortfolioOccupant(p, o.profileNumber)}
                              className="text-rose-400 cursor-pointer"
                              aria-label="Remove occupant"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[10px]" style={{ color: theme.accent }}>Owner</span>
                          )}
                        </div>
                      ))}

                      {addingOccItemId === p.id && (
                        <div className="p-2.5 rounded-xl space-y-2 border" style={{ borderColor: theme.border, background: theme.surfaceAlt }}>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={9}
                            value={occInput}
                            onChange={(e) => handleLookupPortfolioOccupant(e.target.value)}
                            placeholder="Enter 9-digit Profile Number"
                            className="w-full px-3 py-2 rounded-lg text-xs font-mono focus:outline-none border"
                            style={{ background: theme.bg, color: theme.text, borderColor: theme.border }}
                          />
                          {occFound && (
                            <p className="text-[11px] font-semibold text-emerald-400">
                              Found: {occFound.fullName}
                            </p>
                          )}
                          {occErr && <p className="text-[11px] text-rose-400">{occErr}</p>}
                          <button
                            type="button"
                            disabled={!occFound || occBusy}
                            onClick={() => void handleAddPortfolioOccupant(p)}
                            className="w-full py-2 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-45"
                            style={{ background: theme.accent, color: theme.accentText }}
                          >
                            {occBusy ? 'Adding...' : 'Add to House'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ================= SETTINGS ================= */}
        {tab === 'settings' && (
          <div className="space-y-4">
            {/* Permanent 9-digit Profile Number */}
            <div
              className="rounded-2xl p-4 border space-y-2"
              style={{ background: theme.surface, borderColor: theme.border }}
            >
              <p className="text-[11px] uppercase tracking-wider" style={{ color: theme.muted }}>
                Your Permanent Profile Number
              </p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-2xl font-mono font-extrabold tracking-widest tabular-nums" style={{ color: theme.accent }}>
                  {user.profileNumber}
                </p>
                <button
                  type="button"
                  onClick={() => copyToClipboard(user.profileNumber, 'profile')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  style={{ background: theme.surfaceAlt, color: theme.text }}
                >
                  {copiedText === 'profile' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedText === 'profile' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: theme.muted }}>
                {user.fullName} · {user.email}. Share this 9-digit number so others can add you to hotels, apartments, or houses. It stays the same across all your devices.
              </p>
              {user.currentHotelLodging && (
                <p className="text-xs font-semibold pt-1" style={{ color: theme.accent }}>
                  {user.currentHotelLodging}
                </p>
              )}
              {(user.sharedResidences || []).map((r) => (
                <p key={r.id} className="text-xs font-semibold pt-0.5" style={{ color: theme.accent }}>
                  {r.text}
                </p>
              ))}
            </div>

            {/* Theme Picker */}
            <div
              className="rounded-2xl p-4 border space-y-3"
              style={{ background: theme.surface, borderColor: theme.border }}
            >
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" style={{ color: theme.accent }} />
                <p className="text-sm font-bold">App Theme</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {HAVENSTONE_THEMES.map((t) => {
                  const selected = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setThemeId(t.id);
                        void updateHavenstoneUserTheme(user.profileNumber, t.id);
                      }}
                      className="p-2.5 rounded-xl border text-left cursor-pointer space-y-2 transition"
                      style={{
                        background: t.bg,
                        borderColor: selected ? t.accent : t.border,
                        color: t.text,
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full" style={{ background: t.accent }} />
                        <span className="w-4 h-4 rounded-full border" style={{ background: t.surface, borderColor: t.border }} />
                      </div>
                      <p className="text-[11px] font-semibold truncate">{t.name}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tab Navigation */}
      <div
        className="absolute bottom-0 inset-x-0 px-2 pb-5 pt-2 border-t grid grid-cols-5 gap-1 z-20"
        style={{ background: theme.surface, borderColor: theme.border }}
      >
        {([
          { id: 'explore', label: 'Explore', icon: Building2 },
          { id: 'booked', label: 'Booked', icon: Hotel },
          { id: 'rent', label: 'Rent', icon: Home },
          { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
          { id: 'settings', label: 'Settings', icon: Settings },
        ] as const).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex flex-col items-center justify-center gap-0.5 py-1 cursor-pointer"
              style={{ color: active ? theme.accent : theme.muted }}
            >
              <Icon className="w-4.5 h-4.5" />
              <span className="text-[9.5px] font-semibold whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Property Details Modal */}
      {selectedListing && (
        <div className="absolute inset-0 z-40 bg-black/75 flex flex-col justify-end">
          <div
            className="max-h-[88%] rounded-t-3xl flex flex-col overflow-hidden border-t"
            style={{ background: theme.surface, borderColor: theme.border, color: theme.text }}
          >
            <div className="px-4 py-3 flex items-center justify-between border-b" style={{ borderColor: theme.border }}>
              <h3 className="text-sm font-bold truncate">{selectedListing.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedListing(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: theme.surfaceAlt }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-4 space-y-3">
              {selectedListing.images?.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {selectedListing.images.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt={`${selectedListing.name} ${i + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-40 w-56 object-cover rounded-xl shrink-0"
                    />
                  ))}
                </div>
              )}
              <p className="text-lg font-extrabold tabular-nums" style={{ color: theme.accent }}>
                {formatNaira(selectedListing.priceNgn)}
                <span className="text-xs font-normal ml-1" style={{ color: theme.muted }}>
                  {selectedListing.category === 'hotel' ? '/ day' : selectedListing.category === 'apartment' ? '/ month' : 'total'}
                </span>
              </p>
              <div className="flex flex-wrap gap-3 text-xs" style={{ color: theme.muted }}>
                {selectedListing.category === 'hotel' ? (
                  <>
                    <span>{selectedListing.hotelType === 'suite' ? `Suite · ${selectedListing.suiteRooms || 1} rooms` : 'Standard Room'}</span>
                    <span>{selectedListing.roomsAvailable ?? 0} available</span>
                  </>
                ) : (
                  <>
                    <span className="flex items-center gap-1"><BedDouble className="w-3.5 h-3.5" /> {selectedListing.bedrooms || 0} Rooms</span>
                    <span className="flex items-center gap-1"><Bath className="w-3.5 h-3.5" /> {selectedListing.bathrooms || 0} Baths</span>
                  </>
                )}
              </div>
              {selectedListing.description && (
                <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: theme.muted }}>
                  {selectedListing.description}
                </p>
              )}
              {selectedListing.category !== 'hotel' && selectedListing.amenities && selectedListing.amenities.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold">Special Amenities</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {selectedListing.amenities.map((a) => (
                      <div
                        key={a.name}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between"
                        style={{ background: theme.surfaceAlt }}
                      >
                        <span className="truncate">{a.name}</span>
                        <span className="font-mono font-bold ml-1" style={{ color: theme.accent }}>×{a.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t" style={{ borderColor: theme.border }}>
              <button
                type="button"
                disabled={selectedListing.category === 'hotel' && (selectedListing.roomsAvailable ?? 0) <= 0}
                onClick={() => startCheckout(selectedListing)}
                className="w-full py-3 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-45"
                style={{ background: theme.accent, color: theme.accentText }}
              >
                {selectedListing.category === 'hotel'
                  ? 'Book Stay'
                  : selectedListing.category === 'apartment'
                    ? 'Rent Apartment'
                    : 'Buy Property'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Checkout Modal (Remains Active Until Completed) */}
      {checkout && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div
            className="w-full max-w-[350px] max-h-[88%] rounded-3xl border flex flex-col overflow-hidden"
            style={{ background: theme.surface, borderColor: theme.border, color: theme.text }}
          >
            <div className="px-4 py-3.5 border-b flex items-center justify-between" style={{ borderColor: theme.border }}>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider" style={{ color: theme.accent }}>
                  {checkout.category === 'hotel' ? 'Hotel Booking' : checkout.category === 'apartment' ? 'Apartment Lease' : 'Property Purchase'}
                </p>
                <h3 className="text-sm font-bold truncate">{checkout.listingName}</h3>
              </div>
              <button
                type="button"
                onClick={() => updateCheckout(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: theme.surfaceAlt }}
                aria-label="Cancel checkout"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3.5">
              {/* STEP 1: DAYS (Hotel Only) */}
              {checkout.step === 'days' && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold">How many days are you staying?</p>
                  <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: theme.surfaceAlt }}>
                    <button
                      type="button"
                      onClick={() => {
                        const d = Math.max(1, checkout.days - 1);
                        updateCheckout({ ...checkout, days: d, totalAmountNgn: checkout.unitPriceNgn * d });
                      }}
                      className="w-9 h-9 rounded-lg font-bold text-lg cursor-pointer"
                      style={{ background: theme.bg }}
                    >
                      −
                    </button>
                    <div className="text-center">
                      <p className="text-2xl font-mono font-bold tabular-nums">{checkout.days}</p>
                      <p className="text-[10px]" style={{ color: theme.muted }}>day{checkout.days > 1 ? 's' : ''}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const d = Math.min(30, checkout.days + 1);
                        updateCheckout({ ...checkout, days: d, totalAmountNgn: checkout.unitPriceNgn * d });
                      }}
                      className="w-9 h-9 rounded-lg font-bold text-lg cursor-pointer"
                      style={{ background: theme.bg }}
                    >
                      +
                    </button>
                  </div>
                  <div className="flex justify-between text-xs pt-1">
                    <span style={{ color: theme.muted }}>Total ({checkout.days} × {formatNaira(checkout.unitPriceNgn)})</span>
                    <span className="font-bold tabular-nums" style={{ color: theme.accent }}>
                      {formatNaira(checkout.unitPriceNgn * checkout.days)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateCheckout({ ...checkout, step: 'people' })}
                    className="w-full py-3 rounded-xl text-xs font-bold cursor-pointer"
                    style={{ background: theme.accent, color: theme.accentText }}
                  >
                    Next: Select Guests
                  </button>
                </div>
              )}

              {/* STEP 2: PEOPLE (Hotel & Apartment Only) */}
              {checkout.step === 'people' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" style={{ color: theme.accent }} />
                    <p className="text-xs font-semibold">How many people are staying?</p>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: theme.surfaceAlt }}>
                    <button
                      type="button"
                      onClick={() => handlePeopleCountChange(checkout.peopleCount - 1)}
                      className="w-9 h-9 rounded-lg font-bold text-lg cursor-pointer"
                      style={{ background: theme.bg }}
                    >
                      −
                    </button>
                    <div className="text-center">
                      <p className="text-xl font-mono font-bold tabular-nums">{checkout.peopleCount}</p>
                      <p className="text-[10px]" style={{ color: theme.muted }}>
                        {checkout.peopleCount === 1 ? 'Just you' : `You + ${checkout.peopleCount - 1} extra`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePeopleCountChange(checkout.peopleCount + 1)}
                      className="w-9 h-9 rounded-lg font-bold text-lg cursor-pointer"
                      style={{ background: theme.bg }}
                    >
                      +
                    </button>
                  </div>

                  {checkout.peopleCount > 1 && (
                    <div className="space-y-2.5">
                      {Array.from({ length: checkout.peopleCount - 1 }).map((_, idx) => {
                        const st = lookupStates[idx];
                        return (
                          <div key={idx} className="space-y-1">
                            <label className="text-[10.5px] font-semibold" style={{ color: theme.muted }}>
                              Guest #{idx + 2} — 9-digit Profile Number
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={9}
                              value={checkout.extraProfileInputs[idx] || ''}
                              onChange={(e) => handleExtraProfileInput(idx, e.target.value)}
                              placeholder="e.g. 482910374"
                              className="w-full px-3 py-2 rounded-xl text-xs font-mono border focus:outline-none"
                              style={{ background: theme.bg, color: theme.text, borderColor: theme.border }}
                            />
                            {st?.loading && (
                              <p className="text-[10.5px]" style={{ color: theme.muted }}>Searching user...</p>
                            )}
                            {st?.user && (
                              <p className="text-[11px] font-semibold text-emerald-400">
                                {st.user.fullName}
                              </p>
                            )}
                            {st?.error && (
                              <p className="text-[10.5px] text-rose-400">{st.error}</p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {payError && <p className="text-[11px] text-rose-400">{payError}</p>}
                  <div className="flex gap-2">
                    {checkout.category === 'hotel' && (
                      <button
                        type="button"
                        onClick={() => updateCheckout({ ...checkout, step: 'days' })}
                        className="px-4 py-3 rounded-xl text-xs font-semibold border cursor-pointer"
                        style={{ borderColor: theme.border }}
                      >
                        Back
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={proceedFromPeople}
                      className="flex-1 py-3 rounded-xl text-xs font-bold cursor-pointer"
                      style={{ background: theme.accent, color: theme.accentText }}
                    >
                      Continue to Payment
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: PAYMENT (GTB Bank -> Havenstone PLC via MoniPay) */}
              {checkout.step === 'pay' && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl space-y-2.5 border" style={{ background: theme.surfaceAlt, borderColor: theme.border }}>
                    <div className="flex justify-between text-[11px]">
                      <span style={{ color: theme.muted }}>Bank</span>
                      <span className="font-bold">{HAVENSTONE_BANK_NAME}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span style={{ color: theme.muted }}>Account Name</span>
                      <span className="font-bold">{HAVENSTONE_ACCOUNT_NAME}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span style={{ color: theme.muted }}>Account Number</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(checkout.gtbAccountNumber, 'acct')}
                        className="font-mono font-extrabold text-sm flex items-center gap-1 cursor-pointer"
                        style={{ color: theme.accent }}
                      >
                        {checkout.gtbAccountNumber}
                        {copiedText === 'acct' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="flex justify-between text-[11px] pt-1 border-t" style={{ borderColor: theme.border }}>
                      <span style={{ color: theme.muted }}>Exact Amount</span>
                      <span className="font-extrabold text-sm tabular-nums" style={{ color: theme.accent }}>
                        {formatNaira(checkout.totalAmountNgn)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed" style={{ color: theme.muted }}>
                    Transfer the exact amount from MoniPay to the GTB Bank account above. This screen stays open until your payment is confirmed.
                  </p>

                  {payError && (
                    <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-300">
                      {payError}
                    </div>
                  )}

                  {setActiveApp && (
                    <button
                      type="button"
                      onClick={() => setActiveApp('monipay')}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold border cursor-pointer"
                      style={{ borderColor: theme.border, color: theme.text }}
                    >
                      Open MoniPay to Pay
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={confirmingPay}
                    onClick={() => void handleConfirmPayment()}
                    className="w-full py-3 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                    style={{ background: theme.accent, color: theme.accentText }}
                  >
                    {confirmingPay ? 'Verifying Transfer...' : "I've Paid — Confirm Transfer"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Terminate No-Refund Confirmation */}
      {confirmTerminate && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div
            className="w-full max-w-[310px] rounded-3xl p-5 border space-y-3"
            style={{ background: theme.surface, borderColor: theme.border, color: theme.text }}
          >
            <h3 className="text-base font-bold">
              Terminate {confirmTerminate.category === 'hotel' ? 'hotel stay' : 'lease'}?
            </h3>
            <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
              Are you sure you want to end <span className="font-semibold" style={{ color: theme.text }}>{confirmTerminate.listingName}</span>? Nothing will be refunded.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmTerminate(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer"
                style={{ borderColor: theme.border }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={terminating}
                onClick={() => void handleTerminateConfirm()}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white cursor-pointer"
              >
                {terminating ? 'Ending...' : 'Terminate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
