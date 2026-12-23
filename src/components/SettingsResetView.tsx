import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  ALWAYS_KEPT_APP_IDS,
  RESETTABLE_APP_GROUPS,
  isAlwaysKeptAppGroup,
  withAlwaysKeptAppIds,
} from '../lib/icloudSystem';
import { DEFAULT_WALLPAPER, getWallpaperStyle } from '../lib/wallpaper';
import { getHeavyItem } from '../lib/db';
import { readAndroidPhoneName, readDeviceModel } from '../lib/hardware';

interface SettingsResetViewProps {
  onBack: () => void;
  onStartReset: (keptAppIds: string[]) => void;
}

const APP_ONLY_GROUPS = RESETTABLE_APP_GROUPS.filter((g) => g.id !== 'wallpaper');

export const SettingsResetView: React.FC<SettingsResetViewProps> = ({
  onBack,
  onStartReset,
}) => {
  const [keptAppIds, setKeptAppIds] = useState<string[]>(() => [...ALWAYS_KEPT_APP_IDS]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [activeWallpaper, setActiveWallpaper] = useState<string>(
    () =>
      localStorage.getItem('systemWallpaper') ||
      localStorage.getItem('ios_wallpaper') ||
      DEFAULT_WALLPAPER
  );

  useEffect(() => {
    if (activeWallpaper === DEFAULT_WALLPAPER) {
      void getHeavyItem<string>('systemWallpaper').then((saved) => {
        if (saved && typeof saved === 'string' && saved.length > 0) {
          setActiveWallpaper(saved);
        }
      });
    }
  }, [activeWallpaper]);

  const toggleItem = (id: string) => {
    if (isAlwaysKeptAppGroup(id)) return;
    setKeptAppIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isAndroid = readDeviceModel() === 'android';
  const deviceLabel = isAndroid ? readAndroidPhoneName() : 'iPhone';
  const keepWallpaper = keptAppIds.includes('wallpaper');
  const keptAppsCount = keptAppIds.filter((id) => id !== 'wallpaper').length;
  const resetAppsCount = APP_ONLY_GROUPS.length - keptAppsCount;

  return (
    <div className="flex flex-col h-full bg-zinc-100 text-zinc-900 font-sans relative">
      {/* Header */}
      <div className="px-3 pb-3.5 pt-12 bg-white/95 backdrop-blur-md border-b border-zinc-200 shrink-0 flex items-center justify-between select-none">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-0.5 text-sky-600 font-semibold text-xs min-h-[44px] px-1 cursor-pointer active:opacity-70"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Settings</span>
        </button>
        <h2 className="text-sm font-bold tracking-tight text-zinc-900">Reset {deviceLabel}</h2>
        <div className="w-14" />
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 pb-24">
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-2 shadow-2xs">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-[13px] font-bold text-zinc-900">
                Choose What to Keep Before Reset
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
                Keep your active wallpaper or select any apps to preserve. Everything else resets, then your {deviceLabel} starts fresh{' '}
                {isAndroid ? 'Google Account (@gmail.com)' : 'iCloud & Email'} setup.
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-zinc-600">
              Keeping <span className="text-emerald-600">{keptAppsCount}</span>
              {keepWallpaper ? ' + Wallpaper' : ''} · Resetting{' '}
              <span className="text-rose-600">{resetAppsCount}</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setKeptAppIds(withAlwaysKeptAppIds(RESETTABLE_APP_GROUPS.map((g) => g.id)))
                }
                className="text-[10.5px] font-bold text-sky-600 cursor-pointer"
              >
                Keep All
              </button>
              <span className="text-zinc-300">|</span>
              <button
                type="button"
                onClick={() => setKeptAppIds([...ALWAYS_KEPT_APP_IDS])}
                className="text-[10.5px] font-bold text-rose-600 cursor-pointer"
              >
                Reset All
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Active Wallpaper Preservation Toggle Card */}
        <button
          id="reset_keep_wallpaper_btn"
          type="button"
          onClick={() => toggleItem('wallpaper')}
          className={`w-full rounded-2xl border p-3 flex items-center justify-between gap-3 text-left transition cursor-pointer shadow-2xs ${
            keepWallpaper
              ? 'bg-emerald-50/70 border-emerald-300/80'
              : 'bg-white border-zinc-200/80 hover:bg-zinc-50'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-14 rounded-xl border border-black/15 shadow-sm shrink-0 overflow-hidden relative flex items-center justify-center"
              style={getWallpaperStyle(activeWallpaper)}
            >
              <div className="absolute inset-0 bg-black/10" />
              <ImageIcon className="w-3.5 h-3.5 text-white drop-shadow relative z-10" />
            </div>
            <div className="min-w-0">
              <p className="text-[12.5px] font-bold text-zinc-900">Keep Active Wallpaper</p>
              <p className="text-[10.5px] text-zinc-500 mt-0.5 leading-snug">
                {keepWallpaper
                  ? 'Your current Home & Lock Screen wallpaper will stay after reset.'
                  : 'Wallpaper will reset back to the default system backdrop.'}
              </p>
            </div>
          </div>

          <div
            className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
              keepWallpaper ? 'bg-emerald-500 justify-end' : 'bg-zinc-300 justify-start'
            }`}
          >
            <div className="w-5 h-5 rounded-full bg-white shadow-sm" />
          </div>
        </button>

        {/* Selectable Apps List */}
        <div className="space-y-1.5">
          <p className="text-[10px] font-semibold text-zinc-500 px-1">
            Apps to Keep ({keptAppsCount} of {APP_ONLY_GROUPS.length})
          </p>
          <div className="bg-white rounded-2xl border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden shadow-2xs">
            {APP_ONLY_GROUPS.map((group) => {
              const isLocked = isAlwaysKeptAppGroup(group.id);
              const isKept = isLocked || keptAppIds.includes(group.id);
              return (
                <button
                  key={group.id}
                  type="button"
                  disabled={isLocked}
                  aria-disabled={isLocked}
                  onClick={() => toggleItem(group.id)}
                  className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition ${
                    isLocked
                      ? 'bg-emerald-50/60 cursor-default'
                      : isKept
                        ? 'bg-emerald-50/45 cursor-pointer'
                        : 'hover:bg-zinc-50 cursor-pointer'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-bold text-zinc-900 truncate">
                        {group.name}
                      </span>
                      <span className="text-[10px] font-medium text-zinc-400">
                        · {group.category}
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-500 truncate mt-0.5">
                      {isLocked
                        ? `${group.description} · Synced across all devices`
                        : group.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[9.5px] font-bold uppercase flex items-center gap-1 ${
                        isKept ? 'text-emerald-600' : 'text-rose-500'
                      }`}
                    >
                      {isLocked && <Lock className="w-2.5 h-2.5" />}
                      {isLocked ? 'Always Kept' : isKept ? 'Keep' : 'Reset'}
                    </span>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                        isKept
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {isKept && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-start gap-2 px-1 text-[10px] text-zinc-500">
          <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
          <p className="leading-snug">
            Your current {isAndroid ? 'Google' : 'iCloud'} account is automatically backed up before resetting so you can switch back anytime or load its Shopit &amp; Polanco Motors items from {isAndroid ? 'Play Store' : 'App Store'} Updates.
          </p>
        </div>
      </div>

      {/* Bottom Sticky Reset Button */}
      <div className="absolute bottom-0 inset-x-0 p-3.5 pb-6 bg-white/95 backdrop-blur-md border-t border-zinc-200">
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="w-full py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-bold active:scale-[0.99] transition cursor-pointer shadow-sm"
        >
          Reset {deviceLabel} ({resetAppsCount} {resetAppsCount === 1 ? 'App' : 'Apps'} Reset)
        </button>
      </div>

      {/* Confirmation Sheet */}
      {confirmOpen && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center p-3">
          <div className="w-full bg-white rounded-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-[14px] font-bold text-zinc-900">Confirm {deviceLabel} Reset</h4>
                <p className="text-[11px] text-zinc-500">
                  {keepWallpaper && keptAppsCount > 0
                    ? `Keeping Active Wallpaper + ${keptAppsCount} apps and resetting ${resetAppsCount} apps.`
                    : keepWallpaper
                      ? `Keeping Active Wallpaper and resetting all ${resetAppsCount} apps.`
                      : keptAppsCount > 0
                        ? `Keeping ${keptAppsCount} selected apps and resetting ${resetAppsCount} apps (plus wallpaper).`
                        : 'All apps and wallpaper will be erased and reset to fresh setup.'}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  onStartReset(withAlwaysKeptAppIds(keptAppIds));
                }}
                className="w-full py-2.5 rounded-xl bg-rose-600 text-white text-[12px] font-bold active:scale-[0.99] transition cursor-pointer"
              >
                Erase &amp; Reset {deviceLabel}
              </button>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-[12px] font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
