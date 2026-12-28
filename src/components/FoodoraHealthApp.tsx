import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Zap,
  Pill,
  Bug,
  Thermometer,
  Copy,
  Check,
  CheckCircle2,
  X,
  Clock,
  Utensils,
  HeartPulse,
  ArrowRight,
  Refrigerator,
  ShieldCheck,
} from 'lucide-react';
import {
  FOODORA_ACCOUNT_NAME,
  FOODORA_CATEGORIES,
  FOODORA_DRUGS,
  FOODORA_FOODS,
  FOODORA_STATE_EVENT,
  FoodCategory,
  FoodoraCartItem,
  FoodoraCheckoutSession,
  FoodoraDrugItem,
  FoodoraFoodItem,
  checkAndCompletePendingFoodoraCheckout,
  createFoodoraCheckoutSession,
  readFoodoraCart,
  readFoodoraCheckoutSession,
  writeFoodoraCart,
  writeFoodoraCheckoutSession,
} from '../lib/foodora';

interface FoodoraHealthAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  setActiveApp: (appId: string | null) => void;
}

const FoodThumb: React.FC<{ src: string; alt: string; className?: string }> = ({
  src,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-rose-900 to-zinc-900 text-rose-200 ${className}`}
      >
        <Utensils className="w-6 h-6 opacity-80" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};

export const FoodoraHealthApp: React.FC<FoodoraHealthAppProps> = ({
  onTriggerNotification,
  setActiveApp,
}) => {
  const [tab, setTab] = useState<'food' | 'health' | 'cart'>('food');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<'All' | FoodCategory>('All');
  const [cart, setCart] = useState<FoodoraCartItem[]>(() => readFoodoraCart());
  const [checkoutSession, setCheckoutSession] = useState<FoodoraCheckoutSession | null>(() =>
    readFoodoraCheckoutSession()
  );
  const [copiedField, setCopiedField] = useState<'account' | 'amount' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setCart(readFoodoraCart());
      setCheckoutSession(readFoodoraCheckoutSession());
    };
    window.addEventListener(FOODORA_STATE_EVENT, sync);
    const pollId = window.setInterval(() => {
      const done = checkAndCompletePendingFoodoraCheckout();
      if (done) sync();
    }, 2500);
    return () => {
      window.removeEventListener(FOODORA_STATE_EVENT, sync);
      window.clearInterval(pollId);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2000);
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceNGN * item.quantity, 0),
    [cart]
  );

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FOODORA_FOODS.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [category, searchQuery]);

  const malariaDrugs = useMemo(
    () => FOODORA_DRUGS.filter((d) => d.kind === 'malaria'),
    []
  );
  const antibioticDrugs = useMemo(
    () => FOODORA_DRUGS.filter((d) => d.kind === 'antibiotic'),
    []
  );

  const addFoodToCart = (food: FoodoraFoodItem) => {
    const next = [...cart];
    const idx = next.findIndex((i) => i.kind === 'food' && i.id === food.id);
    if (idx >= 0) {
      next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
    } else {
      next.push({
        kind: 'food',
        id: food.id,
        name: food.name,
        priceNGN: food.priceNGN,
        quantity: 1,
        energy: food.energy,
        image: food.image,
      });
    }
    setCart(next);
    writeFoodoraCart(next);
    showToast(`Added ${food.name}`);
  };

  const addDrugToCart = (drug: FoodoraDrugItem) => {
    const next = [...cart];
    const idx = next.findIndex((i) => i.kind === 'drug' && i.id === drug.id);
    if (idx >= 0) {
      next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
    } else {
      next.push({
        kind: 'drug',
        id: drug.id,
        name: `${drug.name} (${drug.brand})`,
        priceNGN: drug.priceNGN,
        quantity: 1,
        drugKind: drug.kind,
        cureDurationMs: drug.cureDurationMs,
        cureLabel: drug.cureLabel,
      });
    }
    setCart(next);
    writeFoodoraCart(next);
    showToast(`Added ${drug.brand}`);
  };

  const updateCartQty = (kind: 'food' | 'drug', id: string, delta: number) => {
    const next = cart
      .map((item) =>
        item.kind === kind && item.id === id
          ? { ...item, quantity: item.quantity + delta }
          : item
      )
      .filter((item) => item.quantity > 0);
    setCart(next);
    writeFoodoraCart(next);
  };

  const removeCartItem = (kind: 'food' | 'drug', id: string) => {
    const next = cart.filter((item) => !(item.kind === kind && item.id === id));
    setCart(next);
    writeFoodoraCart(next);
  };

  const startDirectBuyFood = (food: FoodoraFoodItem) => {
    const session = createFoodoraCheckoutSession([
      {
        kind: 'food',
        id: food.id,
        name: food.name,
        priceNGN: food.priceNGN,
        quantity: 1,
        energy: food.energy,
        image: food.image,
      },
    ]);
    setCheckoutSession(session);
    onTriggerNotification(
      'Foodora Checkout Ready',
      `Transfer ₦${session.totalNGN.toLocaleString()} to ${FOODORA_ACCOUNT_NAME} (${session.accountNumber}) in MoniPay.`
    );
  };

  const startDirectBuyDrug = (drug: FoodoraDrugItem) => {
    const session = createFoodoraCheckoutSession([
      {
        kind: 'drug',
        id: drug.id,
        name: `${drug.name} (${drug.brand})`,
        priceNGN: drug.priceNGN,
        quantity: 1,
        drugKind: drug.kind,
        cureDurationMs: drug.cureDurationMs,
        cureLabel: drug.cureLabel,
      },
    ]);
    setCheckoutSession(session);
    onTriggerNotification(
      'Foodora Checkout Ready',
      `Transfer ₦${session.totalNGN.toLocaleString()} to ${FOODORA_ACCOUNT_NAME} (${session.accountNumber}) in MoniPay.`
    );
  };

  const handleCheckoutCart = () => {
    if (cart.length === 0) return;
    const session = createFoodoraCheckoutSession(cart);
    setCheckoutSession(session);
    onTriggerNotification(
      'Foodora Checkout Ready',
      `Transfer ₦${session.totalNGN.toLocaleString()} to ${FOODORA_ACCOUNT_NAME} (${session.accountNumber}) in MoniPay.`
    );
  };

  const handleCopy = (field: 'account' | 'amount', text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const handleVerifyNow = () => {
    const res = checkAndCompletePendingFoodoraCheckout();
    if (res) {
      setCheckoutSession(readFoodoraCheckoutSession());
      setCart([]);
    } else {
      showToast('Payment not detected yet');
    }
  };

  const handleCancelCheckout = () => {
    writeFoodoraCheckoutSession(null);
    setCheckoutSession(null);
  };

  return (
    <div className="relative h-full w-full bg-zinc-950 text-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="pt-11 pb-3 px-4 bg-gradient-to-br from-[#d70f64] via-[#c20e59] to-[#880a40] shrink-0 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <Utensils className="w-4 h-4 text-white" />
              <h1 className="text-base font-black tracking-tight">Foodora Health</h1>
            </div>
            <p className="text-[10px] text-white/80 font-medium">
              Fresh Nigerian meals & pharmacy delivery
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTab('cart')}
            className="relative px-3 py-1.5 rounded-xl bg-black/25 hover:bg-black/35 flex items-center gap-1.5 text-xs font-extrabold cursor-pointer"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{cartCount}</span>
          </button>
        </div>

        {/* Active payment banner if modal is minimized? Keep modal always active! */}
        {tab === 'food' && (
          <div className="mt-3 relative">
            <Search className="w-3.5 h-3.5 text-white/70 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search 128 Nigerian dishes..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-black/25 text-xs text-white placeholder-white/65 outline-none focus:bg-black/35"
            />
          </div>
        )}
      </div>

      {/* Category strip for Food */}
      {tab === 'food' && (
        <div className="px-3 py-2 bg-zinc-950 border-b border-white/10 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {FOODORA_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-[10px] font-bold whitespace-nowrap transition cursor-pointer ${
                category === cat
                  ? 'bg-[#d70f64] text-white'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 pb-20">
        {tab === 'food' && (
          <>
            <p className="text-[10px] text-zinc-500 font-semibold px-0.5">
              Showing {filteredFoods.length} {filteredFoods.length === 1 ? 'dish' : 'dishes'}
            </p>
            {filteredFoods.map((food) => {
              const inCartQty = cart.find((i) => i.kind === 'food' && i.id === food.id)?.quantity || 0;
              return (
                <div
                  key={food.id}
                  className="p-2.5 rounded-2xl bg-zinc-900 border border-white/8 flex gap-3 items-center"
                >
                  <FoodThumb
                    src={food.image}
                    alt={food.name}
                    className="w-[74px] h-[74px] rounded-xl shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[12px] font-extrabold text-white leading-tight line-clamp-2">
                      {food.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[13px] font-black text-white tabular-nums">
                        ₦{food.priceNGN.toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[9.5px] font-extrabold">
                        <Zap className="w-2.5 h-2.5" />
                        {food.energy} energy
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => addFoodToCart(food)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-[#ff4d94]" />
                        <span>{inCartQty > 0 ? `Add (${inCartQty})` : 'Add'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startDirectBuyFood(food)}
                        className="px-3 py-1.5 rounded-lg bg-[#d70f64] hover:bg-[#e51a72] text-[10px] font-extrabold text-white cursor-pointer"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}

        {tab === 'health' && (
          <div className="space-y-4">
            {/* Malaria Drugs Section */}
            <div>
              <div className="flex items-center gap-2 mb-2 px-0.5">
                <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <Bug className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h2 className="text-xs font-extrabold text-white leading-none">Malaria Drugs</h2>
                  <p className="text-[10px] text-zinc-400 mt-0.5">
                    ₦1,500 – ₦6,500 • Higher price cures faster
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                {malariaDrugs.map((drug) => {
                  const inCartQty = cart.find((i) => i.kind === 'drug' && i.id === drug.id)?.quantity || 0;
                  return (
                    <div
                      key={drug.id}
                      className="p-3 rounded-2xl bg-zinc-900 border border-white/10"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`w-10 h-10 rounded-xl bg-gradient-to-br ${drug.colorClass} flex items-center justify-center shrink-0 shadow-sm`}
                          >
                            <Pill className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="text-[12px] font-extrabold text-white leading-tight">
                              {drug.name}
                            </p>
                            <p className="text-[10px] text-zinc-400 font-semibold">{drug.brand}</p>
                            <p className="text-[10px] text-zinc-300 mt-1 leading-snug">
                              {drug.dosageNote}
                            </p>
                          </div>
                        </div>
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-zinc-200 whitespace-nowrap shrink-0">
                          {drug.tierLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/8">
                        <div>
                          <p className="text-[13px] font-black text-white tabular-nums">
                            ₦{drug.priceNGN.toLocaleString()}
                          </p>
                          <p className="text-[9.5px] font-bold text-emerald-400 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {drug.cureLabel}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => addDrugToCart(drug)}
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-white cursor-pointer"
                          >
                            {inCartQty > 0 ? `+ Cart (${inCartQty})` : '+ Cart'}
                          </button>
                          <button
                            type="button"
                            onClick={() => startDirectBuyDrug(drug)}
                            className="px-3 py-1.5 rounded-lg bg-[#d70f64] hover:bg-[#e51a72] text-[10px] font-extrabold text-white cursor-pointer"
                          >
                            Buy
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Antibiotics Section */}
            <div>
              <div className="flex items-center gap-2 mb-2 px-0.5">
                <div className="w-6 h-6 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
                  <Thermometer className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h2 className="text-xs font-extrabold text-white leading-none">Antibiotics</h2>
                  <p className="text-[10px] text-zinc-400 mt-0.5">
                    Over ₦8,500 • For sickness from not feeding properly
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                {antibioticDrugs.map((drug) => {
                  const inCartQty = cart.find((i) => i.kind === 'drug' && i.id === drug.id)?.quantity || 0;
                  return (
                    <div
                      key={drug.id}
                      className="p-3 rounded-2xl bg-zinc-900 border border-white/10"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`w-10 h-10 rounded-xl bg-gradient-to-br ${drug.colorClass} flex items-center justify-center shrink-0 shadow-sm`}
                          >
                            <ShieldCheck className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="text-[12px] font-extrabold text-white leading-tight">
                              {drug.name}
                            </p>
                            <p className="text-[10px] text-zinc-400 font-semibold">{drug.brand}</p>
                            <p className="text-[10px] text-zinc-300 mt-1 leading-snug">
                              {drug.dosageNote}
                            </p>
                          </div>
                        </div>
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-zinc-200 whitespace-nowrap shrink-0">
                          {drug.tierLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/8">
                        <div>
                          <p className="text-[13px] font-black text-white tabular-nums">
                            ₦{drug.priceNGN.toLocaleString()}
                          </p>
                          <p className="text-[9.5px] font-bold text-sky-400 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {drug.cureLabel}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => addDrugToCart(drug)}
                            className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-white cursor-pointer"
                          >
                            {inCartQty > 0 ? `+ Cart (${inCartQty})` : '+ Cart'}
                          </button>
                          <button
                            type="button"
                            onClick={() => startDirectBuyDrug(drug)}
                            className="px-3 py-1.5 rounded-lg bg-[#d70f64] hover:bg-[#e51a72] text-[10px] font-extrabold text-white cursor-pointer"
                          >
                            Buy
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {tab === 'cart' && (
          <div>
            {cart.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center">
                <div className="w-14 h-14 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center mb-3">
                  <ShoppingCart className="w-6 h-6 text-zinc-500" />
                </div>
                <p className="text-sm font-extrabold text-white">Your cart is empty</p>
                <p className="text-[11px] text-zinc-400 mt-1 mb-4">
                  Add meals or medicines to checkout via MoniPay.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('food')}
                  className="px-4 py-2 rounded-xl bg-[#d70f64] text-xs font-extrabold text-white cursor-pointer"
                >
                  Browse Food
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={`${item.kind}_${item.id}`}
                    className="p-2.5 rounded-2xl bg-zinc-900 border border-white/10 flex items-center gap-3"
                  >
                    {item.kind === 'food' && item.image ? (
                      <FoodThumb
                        src={item.image}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-sky-600 to-indigo-700 flex items-center justify-center shrink-0">
                        <Pill className="w-6 h-6 text-white" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-extrabold text-white truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-bold text-[#ff4d94] tabular-nums">
                        ₦{(item.priceNGN * item.quantity).toLocaleString()}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.kind, item.id, -1)}
                          className="w-6 h-6 rounded-md bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-[11px] font-extrabold tabular-nums w-5 text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.kind, item.id, 1)}
                          className="w-6 h-6 rounded-md bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCartItem(item.kind, item.id)}
                          className="ml-auto text-zinc-500 hover:text-rose-400 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Checkout summary */}
                <div className="mt-3 p-3.5 rounded-2xl bg-zinc-900 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Items ({cartCount})</span>
                    <span className="font-bold text-white tabular-nums">
                      ₦{cartTotal.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Delivery</span>
                    <span className="font-bold text-emerald-400">Free</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                    <span className="text-xs font-extrabold">Total</span>
                    <span className="text-base font-black text-white tabular-nums">
                      ₦{cartTotal.toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCheckoutCart}
                    className="w-full py-3 mt-1 rounded-xl bg-[#d70f64] hover:bg-[#e51a72] text-white text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <span>Checkout & Generate Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add-to-cart Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="absolute bottom-16 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-lg whitespace-nowrap z-30"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Tab Navigation */}
      <div className="shrink-0 bg-zinc-900/95 border-t border-white/10 px-4 py-2 pb-5 flex items-center justify-around">
        {[
          { id: 'food' as const, label: 'Food', icon: Utensils },
          { id: 'health' as const, label: 'Health', icon: HeartPulse },
          { id: 'cart' as const, label: `Cart${cartCount ? ` (${cartCount})` : ''}`, icon: ShoppingCart },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl transition cursor-pointer ${
                active ? 'text-[#ff4d94]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-bold">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Persistent Active Payment Modal (stays active across exiting app to MoniPay) */}
      <AnimatePresence>
        {checkoutSession && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end justify-center p-3"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="w-full rounded-3xl bg-zinc-900 border border-white/15 p-4 text-white shadow-2xl max-h-[86%] overflow-y-auto"
            >
              {checkoutSession.status === 'paid' ? (
                <div className="text-center py-4 space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white">Order Confirmed!</h3>
                    <p className="text-[11px] text-zinc-300 mt-1 leading-relaxed">
                      Your MoniPay payment of{' '}
                      <span className="font-bold text-white">
                        ₦{checkoutSession.totalNGN.toLocaleString()}
                      </span>{' '}
                      to <span className="font-bold text-emerald-400">Foodora</span> is verified.
                      Your receipt has been emailed and items delivered!
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleCancelCheckout();
                        setActiveApp('refrigerator');
                      }}
                      className="py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Refrigerator className="w-4 h-4" />
                      <span>Open Fridge</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelCheckout}
                      className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#ff4d94]">
                        Active Payment Session
                      </p>
                      <h3 className="text-base font-black leading-tight">Pay via MoniPay</h3>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelCheckout}
                      className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                      aria-label="Cancel payment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[10.5px] text-zinc-300 leading-relaxed mb-3">
                    Exit to <span className="font-bold text-white">MoniPay</span> and transfer the exact amount below. Typing the account number automatically resolves to{' '}
                    <span className="font-bold text-emerald-400">Foodora</span>. This session stays active while you pay.
                  </p>

                  {/* Account Details Box */}
                  <div className="rounded-2xl bg-zinc-950 border border-white/10 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[9.5px] text-zinc-500 uppercase font-bold">
                          Account Name
                        </p>
                        <p className="text-xs font-extrabold text-emerald-400">
                          {FOODORA_ACCOUNT_NAME}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[9.5px] text-zinc-500 uppercase font-bold">Bank</p>
                        <p className="text-[11px] font-bold text-zinc-200">
                          {checkoutSession.bankName}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[9.5px] text-zinc-500 uppercase font-bold">
                          Account Number
                        </p>
                        <p className="text-lg font-black tracking-widest text-white tabular-nums">
                          {checkoutSession.accountNumber}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('account', checkoutSession.accountNumber)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'account' ? (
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

                    <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[9.5px] text-zinc-500 uppercase font-bold">
                          Amount to Pay
                        </p>
                        <p className="text-base font-black text-white tabular-nums">
                          ₦{checkoutSession.totalNGN.toLocaleString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy('amount', String(checkoutSession.totalNGN))}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'amount' ? (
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

                  {/* Order items preview */}
                  <div className="mt-2.5 px-2.5 py-2 rounded-xl bg-white/5 text-[10px] text-zinc-300 max-h-20 overflow-y-auto">
                    {checkoutSession.items.map((item) => (
                      <div key={`${item.kind}_${item.id}`} className="flex justify-between gap-2">
                        <span className="truncate">
                          {item.name} ×{item.quantity}
                        </span>
                        <span className="font-bold tabular-nums shrink-0">
                          ₦{(item.priceNGN * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-center gap-2 text-[10.5px] text-amber-300 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span>Awaiting MoniPay transfer verification...</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => setActiveApp('monipay')}
                      className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold cursor-pointer"
                    >
                      Open MoniPay
                    </button>
                    <button
                      type="button"
                      onClick={handleVerifyNow}
                      className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      I&apos;ve Paid
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
