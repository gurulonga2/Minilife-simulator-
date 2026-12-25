import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  HeartPulse,
  Flame,
  AlertTriangle,
  ShieldCheck,
  Refrigerator,
  ShoppingBag,
  Pill,
  Mail,
  Calendar,
  LogOut,
  UserPlus,
  RefreshCw,
  Clock,
  CheckCircle2,
  Bug,
  Thermometer,
} from 'lucide-react';
import { useHardwareState } from '../lib/hardware';
import {
  LIFE_AUTH_GATE_OPEN_EVENT,
  LIFE_PROFILE_UPDATED_EVENT,
  LifeProfileData,
  computeAgeFromDob,
  formatRemainingDuration,
  listSavedLocalAccounts,
  loadProfileAvatar,
  readActiveLifeProfile,
  saveProfileAvatar,
  signOutLifeAccount,
  syncActiveProfileToFirebaseNow,
  takeMedicineFromCabinet,
} from '../lib/lifeProfile';
import {
  FOODORA_STATE_EVENT,
  FoodoraMedicineItem,
  readFoodoraFridge,
  readFoodoraMedicines,
} from '../lib/foodora';
import { getSimulatedTime } from '../lib/time';
import { PhoneNumbersPanel } from './PhoneNumbersPanel';
import {
  subscribeToMyHavenstoneResidenceByEmail,
} from '../lib/havenstone';
import {
  SharedResidenceEntry,
  setProfileHotelLodging,
  setProfileSharedResidences,
} from '../lib/lifeProfile';

interface ProfileAppProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  setActiveApp: (appId: string | null) => void;
}

export const ProfileApp: React.FC<ProfileAppProps> = ({
  systemTime,
  onTriggerNotification,
  setActiveApp,
}) => {
  const { isAndroid } = useHardwareState();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<LifeProfileData | null>(() => readActiveLifeProfile());
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [medicines, setMedicines] = useState<FoodoraMedicineItem[]>(() => readFoodoraMedicines());
  const [fridgeCount, setFridgeCount] = useState<number>(() =>
    readFoodoraFridge().reduce((sum, i) => sum + i.quantity, 0)
  );
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const refreshLocal = () => {
    setProfile(readActiveLifeProfile());
    setMedicines(readFoodoraMedicines());
    setFridgeCount(readFoodoraFridge().reduce((sum, i) => sum + i.quantity, 0));
  };

  useEffect(() => {
    refreshLocal();
    const onProfile = () => refreshLocal();
    const onFoodora = () => refreshLocal();
    window.addEventListener(LIFE_PROFILE_UPDATED_EVENT, onProfile);
    window.addEventListener(FOODORA_STATE_EVENT, onFoodora);
    return () => {
      window.removeEventListener(LIFE_PROFILE_UPDATED_EVENT, onProfile);
      window.removeEventListener(FOODORA_STATE_EVENT, onFoodora);
    };
  }, []);

  const [sharedResidences, setSharedResidences] = useState<SharedResidenceEntry[]>(
    () => readActiveLifeProfile()?.sharedResidences || []
  );

  useEffect(() => {
    let active = true;
    if (!profile?.email) {
      setAvatarUrl(null);
      setSharedResidences([]);
      return;
    }
    void loadProfileAvatar(profile.email).then((url) => {
      if (active) setAvatarUrl(url);
    });
    const unsubRes = subscribeToMyHavenstoneResidenceByEmail(profile.email, ({ currentHotelLodging, sharedResidences: nextShared }) => {
      if (!active) return;
      setSharedResidences(nextShared);
      const curr = readActiveLifeProfile();
      if (curr) {
        if ((curr.currentHotelLodging || null) !== currentHotelLodging) {
          setProfileHotelLodging(currentHotelLodging);
        }
        if (JSON.stringify(curr.sharedResidences || []) !== JSON.stringify(nextShared)) {
          setProfileSharedResidences(nextShared);
        }
      }
    });
    return () => {
      active = false;
      unsubRes();
    };
  }, [profile?.email]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile?.email) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      // Resize to compact 320px avatar for smooth local + IDB storage
      const img = new Image();
      img.onload = () => {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minDim = Math.min(img.width, img.height);
          const sx = (img.width - minDim) / 2;
          const sy = (img.height - minDim) / 2;
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setAvatarUrl(compressed);
          void saveProfileAvatar(profile.email, compressed);
          onTriggerNotification('Profile Updated', 'Your profile photo has been updated.');
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleTakeMedicine = (med: FoodoraMedicineItem) => {
    const res = takeMedicineFromCabinet(med.id);
    if (!res.ok) {
      setStatusMsg(res.error || 'Cannot take medicine right now.');
      setTimeout(() => setStatusMsg(null), 3500);
      return;
    }
    refreshLocal();
    setStatusMsg(`Started ${med.brand}! Recovery timer active.`);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleManualSync = async () => {
    setSyncing(true);
    const ok = await syncActiveProfileToFirebaseNow();
    setSyncing(false);
    setStatusMsg(ok ? 'Profile synced to cloud.' : 'Saved locally (offline mode).');
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleOpenSwitchOrCreate = (mode: 'login' | 'register') => {
    window.dispatchEvent(new CustomEvent(LIFE_AUTH_GATE_OPEN_EVENT, { detail: { mode, allowCancel: true } }));
  };

  if (!profile) {
    return (
      <div className="h-full w-full bg-zinc-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <HeartPulse className="w-10 h-10 text-emerald-400 mb-3" />
        <h2 className="text-base font-extrabold">No Active Profile</h2>
        <p className="text-xs text-zinc-400 mt-1 mb-4">
          Sign in or create a {isAndroid ? 'Gmail' : 'iCloud'} account to view your profile and health status.
        </p>
        <button
          type="button"
          onClick={() => handleOpenSwitchOrCreate('register')}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
        >
          Set Up Profile
        </button>
      </div>
    );
  }

  const nowSim = systemTime ? systemTime.getTime() : getSimulatedTime();
  const hunger = Math.max(0, Math.min(100, Math.round(profile.hunger ?? 100)));
  const age = computeAgeFromDob(profile.dob);
  const hungryHours =
    hunger <= 0 && profile.hungrySinceMs
      ? Math.max(0, (nowSim - profile.hungrySinceMs) / 3_600_000)
      : 0;
  const treatment = profile.activeTreatment;
  const treatmentRemainingMs = treatment ? Math.max(0, treatment.endsAtMs - nowSim) : 0;
  const treatmentProgress = treatment
    ? Math.min(
        100,
        Math.max(
          0,
          ((nowSim - treatment.startedAtMs) / Math.max(1, treatment.endsAtMs - treatment.startedAtMs)) * 100
        )
      )
    : 0;

  const savedAccountsCount = listSavedLocalAccounts().length;

  const hungerBarColor =
    hunger > 60
      ? 'bg-emerald-500'
      : hunger > 25
      ? 'bg-amber-400'
      : 'bg-rose-500';

  const initials = `${profile.firstName?.[0] || ''}${profile.lastName?.[0] || ''}`.toUpperCase() || 'U';

  return (
    <div className="h-full w-full bg-zinc-950 text-white flex flex-col overflow-hidden">
      {/* Header */}
      <div className="pt-11 pb-4 px-4 bg-gradient-to-br from-slate-900 via-zinc-900 to-zinc-950 border-b border-white/10 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-extrabold tracking-tight">Profile</h1>
          <button
            type="button"
            onClick={handleManualSync}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-bold text-zinc-200 transition cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing' : 'Sync'}</span>
          </button>
        </div>

        {/* User identity card */}
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-br from-emerald-500 to-teal-700 border-2 border-white/20 flex items-center justify-center shadow-lg">
              {avatarUrl ? (
                <img src={avatarUrl} alt={profile.fullName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xl font-black text-white">{initials}</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 hover:bg-emerald-400 border-2 border-zinc-950 flex items-center justify-center shadow-md cursor-pointer"
              aria-label="Upload profile picture"
            >
              <Camera className="w-3.5 h-3.5 text-zinc-950" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold leading-tight truncate">{profile.fullName}</h2>
            <p className="text-[11px] text-zinc-300 flex items-center gap-1 mt-0.5 truncate">
              <Mail className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">{profile.email}</span>
            </p>
            <div className="flex items-center gap-2 mt-1.5 text-[10px] text-zinc-400 font-semibold">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3 text-sky-400" />
                {profile.dob}
              </span>
              <span className="text-zinc-600">•</span>
              <span className="text-emerald-400 font-bold">{age} yrs</span>
            </div>
            {profile.currentHotelLodging && (
              <p className="text-[10.5px] text-[#d5c392] font-semibold mt-1 truncate">
                {profile.currentHotelLodging}
              </p>
            )}
            {sharedResidences.map((r) => (
              <p key={r.id} className="text-[10.5px] text-[#d5c392] font-semibold mt-0.5 truncate">
                {r.text}
              </p>
            ))}
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 pb-12">
        {statusMsg && (
          <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-[11px] text-emerald-200 font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Hunger Bar Card */}
        <div className="rounded-2xl bg-zinc-900 border border-white/10 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                hunger === 0 ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
              }`}>
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold leading-none">Hunger & Energy</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  {hunger === 0
                    ? `Hungry for ${hungryHours.toFixed(1)}h / 4h risk`
                    : hunger <= 25
                    ? 'Running low — grab a meal soon'
                    : 'Decreases gradually over time'}
                </p>
              </div>
            </div>
            <span className={`text-sm font-black tabular-nums ${
              hunger === 0 ? 'text-rose-400' : hunger <= 25 ? 'text-amber-400' : 'text-emerald-400'
            }`}>
              {hunger}%
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${hungerBarColor}`}
              style={{ width: `${hunger}%` }}
            />
          </div>

          {hunger === 0 && (
            <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-rose-500/15 border border-rose-500/30 p-2.5 text-[10.5px] text-rose-200">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <span>
                You are hungry! Staying at 0% for up to 4 hours may make you sick and require Antibiotics.
              </span>
            </div>
          )}
        </div>

        {/* Health Status Card */}
        <div
          className={`rounded-2xl border p-3.5 ${
            profile.healthStatus === 'healthy'
              ? 'bg-emerald-950/35 border-emerald-500/25'
              : profile.healthStatus === 'malaria'
              ? 'bg-amber-950/45 border-amber-500/35'
              : 'bg-rose-950/45 border-rose-500/35'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  profile.healthStatus === 'healthy'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : profile.healthStatus === 'malaria'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                {profile.healthStatus === 'healthy' ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : profile.healthStatus === 'malaria' ? (
                  <Bug className="w-5 h-5" />
                ) : (
                  <Thermometer className="w-5 h-5" />
                )}
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Health Status
                </p>
                <p className="text-sm font-extrabold">
                  {profile.healthStatus === 'healthy'
                    ? 'Healthy'
                    : profile.healthStatus === 'malaria'
                    ? 'Down with Malaria'
                    : 'Sick (Poor Feeding)'}
                </p>
                {profile.sickReason && (
                  <p className="text-[10px] text-zinc-300 mt-0.5">{profile.sickReason}</p>
                )}
              </div>
            </div>
          </div>

          {treatment && (
            <div className="mt-3 p-2.5 rounded-xl bg-black/35 border border-white/10">
              <div className="flex items-center justify-between text-[10.5px] mb-1.5">
                <span className="font-bold text-white flex items-center gap-1">
                  <Clock className="w-3 h-3 text-sky-400" />
                  {treatment.brand} active
                </span>
                <span className="font-extrabold text-sky-400 tabular-nums">
                  {formatRemainingDuration(treatmentRemainingMs)} left
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-500"
                  style={{ width: `${treatmentProgress}%` }}
                />
              </div>
            </div>
          )}

          {profile.healthStatus !== 'healthy' && !treatment && (
            <button
              type="button"
              onClick={() => setActiveApp('foodora')}
              className="mt-3 w-full py-2 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white transition cursor-pointer"
            >
              {profile.healthStatus === 'malaria'
                ? 'Buy Malaria Drugs on Foodora Health'
                : 'Buy Antibiotics on Foodora Health'}
            </button>
          )}
        </div>

        {/* Device Phone Numbers (Primary Nigerian + Optional Vnumbers Secondary) */}
        <div className="rounded-2xl bg-zinc-900 border border-white/10 p-3.5">
          <PhoneNumbersPanel setActiveApp={setActiveApp} title="Phone Numbers" />
        </div>

        {/* Quick App Links */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveApp('foodora')}
            className="p-3 rounded-2xl bg-gradient-to-br from-rose-600 to-pink-600 hover:brightness-110 transition text-left shadow-md cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5 text-white mb-1.5" />
            <p className="text-xs font-extrabold text-white">Foodora Health</p>
            <p className="text-[10px] text-white/80">Order food & drugs</p>
          </button>
          <button
            type="button"
            onClick={() => setActiveApp('refrigerator')}
            className="p-3 rounded-2xl bg-gradient-to-br from-sky-600 to-cyan-700 hover:brightness-110 transition text-left shadow-md cursor-pointer"
          >
            <Refrigerator className="w-5 h-5 text-white mb-1.5" />
            <p className="text-xs font-extrabold text-white">Refrigerator</p>
            <p className="text-[10px] text-white/80">
              {fridgeCount} {fridgeCount === 1 ? 'meal' : 'meals'} stored
            </p>
          </button>
        </div>

        {/* Medicine Cabinet */}
        {medicines.length > 0 && (
          <div className="rounded-2xl bg-zinc-900 border border-white/10 p-3.5">
            <div className="flex items-center gap-2 mb-2.5">
              <Pill className="w-4 h-4 text-sky-400" />
              <p className="text-xs font-extrabold">Medicine Cabinet</p>
            </div>
            <div className="space-y-2">
              {medicines.map((med) => (
                <div
                  key={med.id}
                  className="p-2.5 rounded-xl bg-zinc-950 border border-white/5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">
                      {med.name} <span className="text-zinc-500">×{med.quantity}</span>
                    </p>
                    <p className="text-[10px] text-zinc-400">
                      {med.brand} • {med.cureLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleTakeMedicine(med)}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-zinc-950 text-[10px] font-extrabold shrink-0 cursor-pointer"
                  >
                    Take
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Account Controls */}
        <div className="rounded-2xl bg-zinc-900 border border-white/10 p-3.5 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 mb-1">
            Account ({isAndroid ? 'Gmail' : 'iCloud'})
          </p>
          <button
            type="button"
            onClick={() => handleOpenSwitchOrCreate('register')}
            className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-left flex items-center gap-2.5 text-xs font-bold transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-emerald-400" />
            <span>Create Another {isAndroid ? 'Gmail' : 'iCloud'} Account</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenSwitchOrCreate('login')}
            className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-left flex items-center justify-between text-xs font-bold transition cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <RefreshCw className="w-4 h-4 text-sky-400" />
              <span>Switch Account</span>
            </span>
            <span className="text-[10px] text-zinc-400">{savedAccountsCount} saved</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutLifeAccount()}
            className="w-full py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/25 text-left flex items-center gap-2.5 text-xs font-bold text-rose-300 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-rose-400" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
