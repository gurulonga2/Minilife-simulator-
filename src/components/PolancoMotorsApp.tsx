import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Settings,
  ChevronLeft,
  Car,
  Copy,
  Check,
  Sun,
  Moon,
  ShieldCheck,
  Sparkles,
  Image as ImageIcon,
  User,
  Clock,
  Globe,
  MapPin,
  ArrowRight,
  X,
} from 'lucide-react';
import {
  PolancoVehicle,
  PolancoCheckoutSession,
  GarageVehicle,
  POLANCO_INVENTORY_EVENT,
  POLANCO_CHECKOUT_EVENT,
  readPolancoInventory,
  readPolancoCheckoutSession,
  writePolancoCheckoutSession,
  readPolancoUserName,
  writePolancoUserName,
  readPolancoTheme,
  writePolancoTheme,
  loadVehicleImagesFromDB,
  calculatePolancoBreakdown,
  generateTenDigitAccountNumber,
  formatPolancoPrice,
  getVehicleCurrency,
  findMatchingPolancoTransfer,
  completePolancoCheckoutPurchase,
} from '../lib/polanco';

interface PolancoMotorsAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  setActiveApp?: (appId: string | null) => void;
}

const CONFETTI_PIECES = Array.from({ length: 48 }).map((_, i) => ({
  id: i,
  left: ((i * 19) % 96) + 2,
  delay: (i % 8) * 0.08,
  duration: 1.8 + (i % 5) * 0.25,
  color: ['#FBBF24', '#34D399', '#38BDF8', '#FB7185', '#A78BFA', '#FFFFFF'][i % 6],
  size: 6 + (i % 4) * 2,
  rotate: (i * 47) % 360,
}));

export const PolancoMotorsApp: React.FC<PolancoMotorsAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [activeTab, setActiveTab] = useState<'home' | 'settings'>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>(readPolancoTheme);
  const [userName, setUserName] = useState<string>(readPolancoUserName);

  const [inventory, setInventory] = useState<PolancoVehicle[]>(readPolancoInventory);
  const [imageMap, setImageMap] = useState<Record<string, string[]>>({});
  const [countryFilter, setCountryFilter] = useState<'all' | 'Abroad' | 'Nigeria'>('all');
  const [selectedVehicle, setSelectedVehicle] = useState<PolancoVehicle | null>(null);
  const [carouselIdx, setCarouselIdx] = useState(0);

  // Persistent Checkout Payment Modal state
  const [checkoutSession, setCheckoutSession] = useState<PolancoCheckoutSession | null>(
    readPolancoCheckoutSession
  );
  const [copiedField, setCopiedField] = useState<'acct' | 'amt' | null>(null);

  // Post-Purchase Confetti & Banner
  const [showConfetti, setShowConfetti] = useState(false);
  const [purchasedSuccessCar, setPurchasedSuccessCar] = useState<GarageVehicle | null>(null);
  const confettiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Keep inventory synced
  useEffect(() => {
    const syncInventory = () => {
      setInventory(readPolancoInventory());
    };
    syncInventory();
    window.addEventListener(POLANCO_INVENTORY_EVENT, syncInventory);
    window.addEventListener('storage', syncInventory);
    return () => {
      window.removeEventListener(POLANCO_INVENTORY_EVENT, syncInventory);
      window.removeEventListener('storage', syncInventory);
    };
  }, []);

  // Keep checkout session synced with localStorage
  useEffect(() => {
    const syncSession = () => {
      setCheckoutSession(readPolancoCheckoutSession());
    };
    syncSession();
    window.addEventListener(POLANCO_CHECKOUT_EVENT, syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener(POLANCO_CHECKOUT_EVENT, syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, []);

  // Load IndexedDB photos for all inventory vehicles (and active checkout vehicle)
  useEffect(() => {
    let active = true;
    (async () => {
      const idsToLoad = new Map<string, string[] | undefined>();
      inventory.forEach((v) => idsToLoad.set(v.id, v.imageIds));
      if (checkoutSession?.vehicle) {
        idsToLoad.set(checkoutSession.vehicle.id, checkoutSession.vehicle.imageIds);
      }

      const nextMap: Record<string, string[]> = {};
      for (const [id, imgIds] of idsToLoad.entries()) {
        nextMap[id] = await loadVehicleImagesFromDB(id, imgIds);
      }
      if (active) setImageMap(nextMap);
    })();
    return () => {
      active = false;
    };
  }, [inventory, checkoutSession]);

  // Inter-App Transaction Listener (polls MoniPay or Polynational localStorage every 1s while modal is open)
  useEffect(() => {
    if (!checkoutSession) return;

    const checkTransfer = () => {
      const liveSession = readPolancoCheckoutSession();
      if (!liveSession) return;
      const matchedTxId = findMatchingPolancoTransfer(liveSession);
      if (matchedTxId) {
        const garageItem = completePolancoCheckoutPurchase(liveSession, matchedTxId, systemTime);
        setCheckoutSession(null);
        setSelectedVehicle(null);
        setShowConfetti(true);
        setPurchasedSuccessCar(garageItem);
        onTriggerNotification(
          'Polanco Motors',
          `Purchase complete! ${garageItem.name} dispatched to The Garage.`
        );
        addLog(
          `Polanco Motors: Payment of ${formatPolancoPrice(
            garageItem.breakdown.totalAmount,
            garageItem.breakdown.currency
          )} matched (#${garageItem.accountNumber}). Sent to Garage & Gmail.`
        );
        if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current);
        confettiTimerRef.current = setTimeout(() => {
          setShowConfetti(false);
          confettiTimerRef.current = null;
        }, 4200);
      }
    };

    checkTransfer();
    const timer = setInterval(checkTransfer, 1000);
    return () => clearInterval(timer);
  }, [checkoutSession?.sessionId, systemTime]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    writePolancoTheme(next);
  };

  const handleUserNameChange = (val: string) => {
    setUserName(val);
    writePolancoUserName(val);
  };

  const handleBuyVehicle = (vehicle: PolancoVehicle) => {
    const breakdown = calculatePolancoBreakdown(vehicle);
    const accountNumber = generateTenDigitAccountNumber();
    const session: PolancoCheckoutSession = {
      sessionId: `polanco_sess_${Date.now()}`,
      vehicle,
      accountNumber,
      accountName: 'Polanco Motors',
      bankHint: breakdown.currency === 'NGN' ? 'MoniPay (NGN)' : 'Polynational (USD Wire)',
      swiftCode: 'POLAUS33',
      breakdown,
      createdAt: Date.now(),
    };
    writePolancoCheckoutSession(session);
    setCheckoutSession(session);
    addLog(
      `Polanco Motors: Opened persistent checkout for ${vehicle.name} (${formatPolancoPrice(
        breakdown.totalAmount,
        breakdown.currency
      )} -> #${accountNumber}).`
    );
  };

  const handleCopyText = (val: string, field: 'acct' | 'amt') => {
    navigator.clipboard.writeText(val);
    setCopiedField(field);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedField(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const filteredCars = inventory.filter((car) =>
    countryFilter === 'all' ? true : car.country === countryFilter
  );

  const isDark = theme === 'dark';
  const bgPage = isDark ? 'bg-[#09090B] text-zinc-100' : 'bg-[#F8FAFC] text-zinc-900';
  const bgCard = isDark
    ? 'bg-zinc-900/90 border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200/80 text-zinc-900 shadow-xs';
  const subText = isDark ? 'text-zinc-400' : 'text-zinc-500';

  const selectedImages = selectedVehicle ? imageMap[selectedVehicle.id] || [] : [];

  return (
    <div id="polanco_motors_app" className={`flex flex-col h-full ${bgPage} font-sans relative overflow-hidden select-none`}>
      {/* Confetti Overlay Animation */}
      {showConfetti && (
        <div
          id="polanco_confetti_overlay"
          className="absolute inset-0 z-[90] pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <style>{`
            @keyframes polancoConfettiFall {
              0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
              85% { opacity: 1; }
              100% { transform: translateY(860px) rotate(540deg); opacity: 0; }
            }
          `}</style>
          {CONFETTI_PIECES.map((piece) => (
            <span
              key={piece.id}
              style={{
                position: 'absolute',
                top: '-12px',
                left: `${piece.left}%`,
                width: `${piece.size}px`,
                height: `${piece.size * 0.6}px`,
                backgroundColor: piece.color,
                borderRadius: '2px',
                transform: `rotate(${piece.rotate}deg)`,
                animation: `polancoConfettiFall ${piece.duration}s ease-in ${piece.delay}s forwards`,
              }}
            />
          ))}
        </div>
      )}

      {/* Top Header */}
      <div
        className={`pt-12 pb-3 px-4 border-b shrink-0 flex items-center justify-between ${
          isDark ? 'bg-zinc-950 border-zinc-800/80' : 'bg-white border-zinc-200/80'
        } z-10`}
      >
        {selectedVehicle && activeTab === 'home' ? (
          <button
            id="polanco_detail_back_btn"
            type="button"
            onClick={() => {
              setSelectedVehicle(null);
              setCarouselIdx(0);
            }}
            className="flex items-center gap-1 text-amber-500 font-semibold text-xs min-h-[36px] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Showroom</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-zinc-950 flex items-center justify-center shadow-sm">
              <Car className="w-4.5 h-4.5 stroke-[2.2]" />
            </div>
            <div className="text-left">
              <h1 className="text-sm font-black tracking-tight leading-none">Polanco Motors</h1>
              <p className={`text-[9.5px] font-medium mt-0.5 ${subText}`}>
                {activeTab === 'home' ? 'Luxury & Import Dealership' : 'Preferences & Profile'}
              </p>
            </div>
          </div>
        )}

        {selectedVehicle && activeTab === 'home' && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
            {selectedVehicle.carType}
          </span>
        )}
      </div>

      {/* Purchase Confirmed Toast Card */}
      {purchasedSuccessCar && !checkoutSession && (
        <div
          id="polanco_purchase_success_banner"
          className="mx-3.5 mt-3 p-3.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 text-left space-y-2 shrink-0"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
              <p className="text-xs font-bold text-emerald-500">
                Order Confirmed: {purchasedSuccessCar.name}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPurchasedSuccessCar(null)}
              className="text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className={`text-[10.5px] leading-relaxed ${subText}`}>
            Dispatched to <strong>The Garage</strong> ({purchasedSuccessCar.deliveryDays === 1 ? '24h Local' : '72h Import'} delivery) and receipt sent to Gmail.
          </p>
          {setActiveApp && (
            <div className="flex gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setActiveApp('garage')}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Open The Garage</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveApp('mail')}
                className={`py-2 px-3 rounded-xl border font-semibold text-[11px] cursor-pointer ${
                  isDark ? 'border-zinc-700 text-zinc-200' : 'border-zinc-300 text-zinc-800'
                }`}
              >
                View Receipt
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content Body */}
      <div className="flex-1 overflow-y-auto relative">
        {activeTab === 'home' ? (
          selectedVehicle ? (
            /* VEHICLE DETAIL VIEW */
            <div id="polanco_vehicle_detail_view" className="pb-24 flex flex-col">
              {/* Horizontal Scrollable Image Carousel */}
              <div className="relative bg-zinc-950">
                {selectedImages.length > 0 ? (
                  <div
                    className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none"
                    onScroll={(e) => {
                      const el = e.currentTarget;
                      if (el.clientWidth > 0) {
                        setCarouselIdx(Math.round(el.scrollLeft / el.clientWidth));
                      }
                    }}
                  >
                    {selectedImages.map((img, i) => (
                      <div key={i} className="w-full h-56 shrink-0 snap-center">
                        <img
                          src={img}
                          alt={`${selectedVehicle.name} view ${i + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="w-full h-56 flex flex-col items-center justify-center text-zinc-500">
                    <ImageIcon className="w-8 h-8 mb-1 opacity-50" />
                    <span className="text-[11px]">No images uploaded</span>
                  </div>
                )}

                {selectedImages.length > 1 && (
                  <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 pointer-events-none">
                    {selectedImages.map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 rounded-full transition-all ${
                          carouselIdx === idx ? 'w-4 bg-amber-400' : 'w-1.5 bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                )}

                <span className="absolute top-2.5 right-3 px-2 py-0.5 rounded-full bg-black/75 text-[10px] font-semibold text-white tabular-nums">
                  {selectedImages.length > 0 ? `${carouselIdx + 1} / ${selectedImages.length}` : '0 / 0'}
                </span>
              </div>

              {/* Detail Metadata */}
              <div className="p-4 space-y-4 text-left">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                      {selectedVehicle.condition} • {selectedVehicle.carType}
                    </span>
                    <span className={`text-[10.5px] font-semibold flex items-center gap-1 ${subText}`}>
                      {selectedVehicle.country === 'Abroad' ? (
                        <Globe className="w-3 h-3 text-sky-400" />
                      ) : (
                        <MapPin className="w-3 h-3 text-emerald-500" />
                      )}
                      {selectedVehicle.country === 'Abroad' ? 'Foreign Import' : 'Nigeria (Local)'}
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold tracking-tight mt-1 leading-snug">
                    {selectedVehicle.name}
                  </h2>
                  <p className="text-xl font-black text-amber-500 tabular-nums mt-1">
                    {formatPolancoPrice(
                      selectedVehicle.price,
                      getVehicleCurrency(selectedVehicle.country)
                    )}
                  </p>
                  {selectedVehicle.country === 'Abroad' && (
                    <p className={`text-[10.5px] mt-1 ${subText}`}>
                      Base price shown. International import fees (+40% total) apply at checkout.
                    </p>
                  )}
                </div>

                <div className={`p-3.5 rounded-2xl border ${bgCard} space-y-1.5`}>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Vehicle Overview
                  </p>
                  <p className={`text-xs leading-relaxed whitespace-pre-line ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                    {selectedVehicle.description}
                  </p>
                </div>

                <div className={`p-3 rounded-2xl border ${bgCard} flex items-center justify-between text-xs`}>
                  <span className={subText}>Estimated Delivery Time</span>
                  <span className="font-bold flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    {selectedVehicle.country === 'Abroad' ? '72 Hours (3 Days)' : '24 Hours (1 Day)'}
                  </span>
                </div>
              </div>

              {/* Sticky Buy Button */}
              <div
                className={`sticky bottom-0 mt-auto px-4 py-3 border-t ${
                  isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-zinc-200'
                }`}
              >
                <button
                  id="polanco_detail_buy_btn"
                  type="button"
                  onClick={() => handleBuyVehicle(selectedVehicle)}
                  className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 font-black text-xs uppercase tracking-wider shadow-lg active:scale-[0.98] transition cursor-pointer"
                >
                  Buy Now • {formatPolancoPrice(selectedVehicle.price, getVehicleCurrency(selectedVehicle.country))}
                </button>
              </div>
            </div>
          ) : (
            /* HOME SHOWROOM GRID */
            <div className="p-3.5 space-y-3.5">
              {/* Top Country Filters: All / Foreign Cars / Local Cars */}
              <div
                id="polanco_country_filters"
                className={`grid grid-cols-3 gap-1.5 p-1 rounded-2xl border ${
                  isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-200/70 border-zinc-200'
                }`}
              >
                {[
                  { id: 'all' as const, label: 'All Cars' },
                  { id: 'Abroad' as const, label: 'Foreign Cars' },
                  { id: 'Nigeria' as const, label: 'Local Cars' },
                ].map((f) => {
                  const active = countryFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      id={`polanco_filter_${f.id.toLowerCase()}`}
                      type="button"
                      onClick={() => setCountryFilter(f.id)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-zinc-950 shadow-sm'
                          : isDark
                            ? 'text-zinc-400 hover:text-white'
                            : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Grid of Cars */}
              {filteredCars.length === 0 ? (
                <div className={`p-8 rounded-3xl border ${bgCard} text-center space-y-2 mt-4`}>
                  <Car className="w-10 h-10 mx-auto text-amber-500/60" />
                  <h3 className="text-sm font-bold">No Vehicles Available</h3>
                  <p className={`text-xs leading-relaxed ${subText}`}>
                    Open <strong>Settings → Polanco Admin</strong> to upload cars to{' '}
                    {countryFilter === 'all'
                      ? 'the showroom'
                      : countryFilter === 'Abroad'
                        ? 'Foreign Cars'
                        : 'Local Cars'}
                    .
                  </p>
                </div>
              ) : (
                <div id="polanco_cars_grid" className="grid grid-cols-2 gap-3 pb-4">
                  {filteredCars.map((car) => {
                    const thumb = imageMap[car.id]?.[0];
                    const currency = getVehicleCurrency(car.country);
                    return (
                      <button
                        key={car.id}
                        id={`polanco_car_card_${car.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedVehicle(car);
                          setCarouselIdx(0);
                        }}
                        className={`feed-card-opt rounded-2xl border overflow-hidden flex flex-col text-left transition active:scale-[0.98] cursor-pointer ${bgCard}`}
                      >
                        <div className="relative w-full h-28 bg-zinc-800/40 overflow-hidden">
                          {thumb ? (
                            <img src={thumb} alt={car.name} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-500">
                              <ImageIcon className="w-6 h-6 opacity-50" />
                            </div>
                          )}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-[9px] font-bold text-white">
                            {car.condition}
                          </span>
                        </div>
                        <div className="p-2.5 space-y-1 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-xs font-bold leading-snug line-clamp-2">{car.name}</p>
                            <p className={`text-[9.5px] mt-0.5 ${subText}`}>
                              {car.country === 'Abroad' ? 'Foreign (USD)' : 'Local (NGN)'}
                            </p>
                          </div>
                          <p className="text-xs font-black text-amber-500 tabular-nums pt-1">
                            {formatPolancoPrice(car.price, currency)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )
        ) : (
          /* SETTINGS TAB */
          <div id="polanco_settings_tab" className="p-4 space-y-4 text-left">
            {/* Appearance Card */}
            <div className={`p-4 rounded-2xl border ${bgCard} flex items-center justify-between`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                  {isDark ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5" />}
                </div>
                <div>
                  <p className="text-xs font-bold">Dark Mode</p>
                  <p className={`text-[10.5px] ${subText}`}>
                    {isDark ? 'Midnight showroom theme' : 'Bright daylight theme'}
                  </p>
                </div>
              </div>
              <button
                id="polanco_theme_toggle_btn"
                type="button"
                role="switch"
                aria-checked={isDark}
                onClick={handleToggleTheme}
                className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer ${
                  isDark ? 'bg-amber-500' : 'bg-zinc-300'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    isDark ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* User Name Field */}
            <div className={`p-4 rounded-2xl border ${bgCard} space-y-2.5`}>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-amber-500" />
                <label htmlFor="polanco_username_input" className="text-xs font-bold">
                  User Name (for Invoices &amp; Emails)
                </label>
              </div>
              <input
                id="polanco_username_input"
                type="text"
                value={userName}
                onChange={(e) => handleUserNameChange(e.target.value)}
                placeholder="Enter your full name"
                className={`w-full rounded-xl px-3 py-2.5 text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDark
                    ? 'bg-zinc-950 border-zinc-800 text-white'
                    : 'bg-zinc-50 border-zinc-200 text-zinc-900'
                }`}
              />
              <p className={`text-[10px] ${subText}`}>
                Saved automatically to <code>localStorage.polancoUserName</code> and used on your official Polanco Motors Gmail purchase agreements.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation: [Home, Settings] */}
      <div
        className={`shrink-0 border-t px-6 py-2 pb-5 flex items-center justify-around ${
          isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-zinc-200'
        }`}
      >
        <button
          id="polanco_nav_home"
          type="button"
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 min-w-[64px] py-1 cursor-pointer transition ${
            activeTab === 'home' ? 'text-amber-500' : subText
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-bold">Home</span>
        </button>
        <button
          id="polanco_nav_settings"
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`flex flex-col items-center gap-1 min-w-[64px] py-1 cursor-pointer transition ${
            activeTab === 'settings' ? 'text-amber-500' : subText
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[10px] font-bold">Settings</span>
        </button>
      </div>

      {/* PERSISTENT PURCHASE & PAYMENT MODAL */}
      {checkoutSession && (
        <div
          id="polanco_persistent_checkout_modal"
          className={`absolute inset-0 z-50 flex flex-col pt-11 ${
            isDark ? 'bg-zinc-950 text-zinc-100' : 'bg-zinc-100 text-zinc-900'
          }`}
        >
          {/* Modal Top Bar */}
          <div
            className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'
            }`}
          >
            <div className="text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-amber-500">
                Polanco Escrow Checkout
              </p>
              <h2 className="text-xs font-bold truncate max-w-[230px]">
                {checkoutSession.vehicle.name}
              </h2>
            </div>
            <button
              id="polanco_cancel_checkout_btn"
              type="button"
              onClick={() => {
                writePolancoCheckoutSession(null);
                setCheckoutSession(null);
              }}
              className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                isDark
                  ? 'border-zinc-700 text-zinc-400 hover:text-white'
                  : 'border-zinc-300 text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Cancel
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-left">
            {/* Price & Fee Breakdown Card */}
            <div className={`p-3.5 rounded-2xl border ${bgCard} space-y-2`}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Pricing Breakdown ({checkoutSession.breakdown.currency})
              </p>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className={subText}>Base Price</span>
                  <span className="font-semibold tabular-nums">
                    {formatPolancoPrice(
                      checkoutSession.breakdown.basePrice,
                      checkoutSession.breakdown.currency
                    )}
                  </span>
                </div>

                {checkoutSession.breakdown.isForeign && (
                  <>
                    <div className="flex justify-between">
                      <span className={subText}>Shipping (15%)</span>
                      <span className="font-semibold tabular-nums">
                        {formatPolancoPrice(checkoutSession.breakdown.shippingFee, 'USD')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={subText}>Clearing (5%)</span>
                      <span className="font-semibold tabular-nums">
                        {formatPolancoPrice(checkoutSession.breakdown.clearingFee, 'USD')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={subText}>Border (7%)</span>
                      <span className="font-semibold tabular-nums">
                        {formatPolancoPrice(checkoutSession.breakdown.borderFee, 'USD')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={subText}>Port (9%)</span>
                      <span className="font-semibold tabular-nums">
                        {formatPolancoPrice(checkoutSession.breakdown.portFee, 'USD')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className={subText}>Custom Duty (4%)</span>
                      <span className="font-semibold tabular-nums">
                        {formatPolancoPrice(checkoutSession.breakdown.customDutyFee, 'USD')}
                      </span>
                    </div>
                  </>
                )}

                <div className="pt-2 border-t border-zinc-500/20 flex justify-between items-center">
                  <span className="font-bold">Total Required</span>
                  <span className="text-base font-black text-amber-500 tabular-nums">
                    {formatPolancoPrice(
                      checkoutSession.breakdown.totalAmount,
                      checkoutSession.breakdown.currency
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Generated Transfer Details Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-amber-500/35 text-white space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                  Transfer Instructions
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  {checkoutSession.bankHint}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-[9.5px] text-zinc-400">Account Name</p>
                    <p className="font-bold text-white">{checkoutSession.accountName}</p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>

                <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-[9.5px] text-zinc-400">10-Digit Account Number</p>
                    <p id="polanco_checkout_acct_num" className="text-base font-mono font-black tracking-widest text-amber-400">
                      {checkoutSession.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(checkoutSession.accountNumber, 'acct')}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedField === 'acct' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'acct' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-[9.5px] text-zinc-400">Exact Amount to Send</p>
                    <p id="polanco_checkout_total_amt" className="text-sm font-mono font-black text-emerald-400">
                      {formatPolancoPrice(
                        checkoutSession.breakdown.totalAmount,
                        checkoutSession.breakdown.currency
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(String(checkoutSession.breakdown.totalAmount), 'amt')}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedField === 'amt' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedField === 'amt' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {checkoutSession.breakdown.currency === 'USD' && (
                  <p className="text-[10px] text-zinc-400 font-mono">
                    SWIFT/BIC Reference: {checkoutSession.swiftCode}
                  </p>
                )}
              </div>

              {/* Awaiting payment indicator */}
              <div className="flex items-center gap-2 pt-1 text-[11px] text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <span>
                  Listening for exact {checkoutSession.breakdown.currency} transfer in{' '}
                  <strong>
                    {checkoutSession.breakdown.currency === 'NGN' ? 'MoniPay' : 'Polynational'}
                  </strong>
                  ...
                </span>
              </div>
            </div>

            {/* Quick App Switch Helpers */}
            {setActiveApp && (
              <button
                id="polanco_open_bank_btn"
                type="button"
                onClick={() =>
                  setActiveApp(checkoutSession.breakdown.currency === 'NGN' ? 'monipay' : 'polynational')
                }
                className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <span>
                  Open {checkoutSession.breakdown.currency === 'NGN' ? 'MoniPay' : 'Polynational'} to Pay
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
