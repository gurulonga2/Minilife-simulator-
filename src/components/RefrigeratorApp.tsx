import React, { useEffect, useState } from 'react';
import {
  Refrigerator,
  Utensils,
  Zap,
  Flame,
  ShoppingBag,
  Pill,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  FOODORA_STATE_EVENT,
  FoodoraFridgeItem,
  FoodoraMedicineItem,
  readFoodoraFridge,
  readFoodoraMedicines,
} from '../lib/foodora';
import {
  LIFE_PROFILE_UPDATED_EVENT,
  LifeProfileData,
  eatFoodFromRefrigerator,
  readActiveLifeProfile,
  takeMedicineFromCabinet,
} from '../lib/lifeProfile';

interface RefrigeratorAppProps {
  onTriggerNotification: (title: string, body: string) => void;
  setActiveApp: (appId: string | null) => void;
}

const FridgeThumb: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="w-16 h-16 rounded-xl bg-sky-900/50 flex items-center justify-center shrink-0">
        <Utensils className="w-5 h-5 text-sky-300" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="w-16 h-16 rounded-xl object-cover shrink-0"
    />
  );
};

export const RefrigeratorApp: React.FC<RefrigeratorAppProps> = ({
  onTriggerNotification,
  setActiveApp,
}) => {
  const [fridgeItems, setFridgeItems] = useState<FoodoraFridgeItem[]>(() => readFoodoraFridge());
  const [medicines, setMedicines] = useState<FoodoraMedicineItem[]>(() => readFoodoraMedicines());
  const [profile, setProfile] = useState<LifeProfileData | null>(() => readActiveLifeProfile());
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const refresh = () => {
    setFridgeItems(readFoodoraFridge());
    setMedicines(readFoodoraMedicines());
    setProfile(readActiveLifeProfile());
  };

  useEffect(() => {
    refresh();
    window.addEventListener(FOODORA_STATE_EVENT, refresh);
    window.addEventListener(LIFE_PROFILE_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener(FOODORA_STATE_EVENT, refresh);
      window.removeEventListener(LIFE_PROFILE_UPDATED_EVENT, refresh);
    };
  }, []);

  const showFeedback = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 2600);
  };

  const handleEat = (item: FoodoraFridgeItem) => {
    const res = eatFoodFromRefrigerator(item.id);
    if (!res.ok) {
      showFeedback('err', res.error || 'Could not eat item.');
      return;
    }
    refresh();
    showFeedback('ok', `Ate ${item.name} (+${res.restored} energy → ${Math.round(res.hunger ?? 0)}%)`);
    onTriggerNotification(
      'Meal Enjoyed',
      `You ate ${item.name}. Hunger bar is now ${Math.round(res.hunger ?? 0)}%.`
    );
  };

  const handleTakeMed = (med: FoodoraMedicineItem) => {
    const res = takeMedicineFromCabinet(med.id);
    if (!res.ok) {
      showFeedback('err', res.error || 'Cannot take medicine right now.');
      return;
    }
    refresh();
    showFeedback('ok', `Took ${med.brand}! Recovery timer started.`);
  };

  const hunger = Math.max(0, Math.min(100, Math.round(profile?.hunger ?? 100)));
  const totalPortions = fridgeItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="h-full w-full bg-slate-950 text-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="pt-11 pb-4 px-4 bg-gradient-to-br from-sky-700 via-cyan-800 to-slate-900 border-b border-white/10 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
              <Refrigerator className="w-4 h-4 text-sky-200" />
            </div>
            <div>
              <h1 className="text-base font-black leading-none">Refrigerator</h1>
              <p className="text-[10px] text-sky-100/80 mt-0.5">
                {totalPortions} {totalPortions === 1 ? 'meal' : 'meals'} chilled & ready
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveApp('foodora')}
            className="px-2.5 py-1.5 rounded-xl bg-[#d70f64] hover:bg-[#e51a72] text-[10px] font-extrabold text-white flex items-center gap-1 cursor-pointer"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Order</span>
          </button>
        </div>

        {/* Live Hunger Bar */}
        <div className="rounded-xl bg-black/30 p-2.5">
          <div className="flex items-center justify-between text-[10.5px] mb-1.5">
            <span className="font-bold flex items-center gap-1 text-white">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              Current Hunger Bar
            </span>
            <span
              className={`font-black tabular-nums ${
                hunger === 0 ? 'text-rose-400' : hunger <= 25 ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {hunger}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                hunger > 60 ? 'bg-emerald-400' : hunger > 25 ? 'bg-amber-400' : 'bg-rose-500'
              }`}
              style={{ width: `${hunger}%` }}
            />
          </div>
        </div>
      </div>

      {/* Scrollable Shelves */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 pb-12">
        {feedback && (
          <div
            className={`px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {fridgeItems.length === 0 ? (
          <div className="py-14 px-4 text-center rounded-2xl bg-slate-900/70 border border-white/10">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-sky-500/15 flex items-center justify-center mb-3">
              <Refrigerator className="w-7 h-7 text-sky-400" />
            </div>
            <h2 className="text-sm font-extrabold">Your refrigerator is empty</h2>
            <p className="text-[11px] text-slate-400 mt-1 mb-4">
              Buy Nigerian meals on Foodora Health to stock up and keep your hunger bar full.
            </p>
            <button
              type="button"
              onClick={() => setActiveApp('foodora')}
              className="px-4 py-2.5 rounded-xl bg-[#d70f64] hover:bg-[#e51a72] text-xs font-extrabold text-white cursor-pointer"
            >
              Open Foodora Health
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
              Stored Food
            </p>
            {fridgeItems.map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-2xl bg-slate-900 border border-white/10 flex items-center gap-3"
              >
                <FridgeThumb src={item.image} alt={item.name} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-extrabold text-white leading-tight truncate">
                    {item.name}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-bold text-sky-300">Qty: {item.quantity}</span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 text-[9.5px] font-extrabold">
                      <Zap className="w-2.5 h-2.5" />+{item.energy} energy
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleEat(item)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-black shrink-0 transition active:scale-95 cursor-pointer"
                >
                  Eat
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Stored Medicines Shelf */}
        {medicines.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5 flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-sky-400" />
              Medicine Compartment
            </p>
            {medicines.map((med) => (
              <div
                key={med.id}
                className="p-3 rounded-2xl bg-slate-900 border border-sky-500/20 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[11.5px] font-extrabold text-white truncate">
                    {med.name} <span className="text-slate-400">×{med.quantity}</span>
                  </p>
                  <p className="text-[10px] text-sky-300">
                    {med.brand} • {med.cureLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleTakeMed(med)}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-[10.5px] font-black shrink-0 cursor-pointer"
                >
                  Take
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
