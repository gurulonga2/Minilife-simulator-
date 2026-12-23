import React, { useState, useEffect } from 'react';
import {
  Accessibility,
  BatteryCharging,
  BellOff,
  Bluetooth,
  Camera,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cpu,
  HardDrive,
  Info,
  Laptop,
  Link2,
  Lock,
  Mic,
  Moon,
  Plane,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings as SettingsGearIcon,
  ShieldCheck,
  Signal,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  Upload,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  DeviceModel,
  PHONE_CHASSIS_COLOR_OPTIONS,
  PhoneChassisColor,
  formatDefaultDeviceName,
  isDeviceNameCustomized,
  setDeviceName,
  ActionButtonConfig,
} from '../lib/hardware';
import { formatChassisColorLabel } from '../lib/shopitDb';
import { readPolancoInventory } from '../lib/polanco';
import { ICloudAccountProfile } from '../lib/icloudSystem';
import { addSimulatedTimeOffset } from '../lib/time';

export type AirDropMode = 'off' | 'contacts' | 'everyone';

const AIRDROP_MODE_KEY = 'ios_airdrop_mode';
const SETTINGS_THEME_KEY = 'ios_settings_theme';
const HOTSPOT_KEY = 'ios_personal_hotspot';
const SIRI_ENABLED_KEY = 'ios_siri_enabled';
const AIRDROP_BRING_KEY = 'ios_airdrop_bring_devices';
const AIRDROP_CELLULAR_KEY = 'ios_airdrop_cellular';

const AppleAccountDotRingIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    {Array.from({ length: 18 }).map((_, i) => {
      const angle = (i / 18) * Math.PI * 2;
      const x = 32 + Math.cos(angle) * 24;
      const y = 32 + Math.sin(angle) * 24;
      const opacity = 0.35 + (i % 3) * 0.28;
      return <circle key={i} cx={x} cy={y} r="2.2" fill="#0A84FF" opacity={opacity} />;
    })}
    {Array.from({ length: 12 }).map((_, i) => {
      const angle = (i / 12) * Math.PI * 2 + 0.14;
      const x = 32 + Math.cos(angle) * 18;
      const y = 32 + Math.sin(angle) * 18;
      return <circle key={`in_${i}`} cx={x} cy={y} r="1.7" fill="#38BDF8" opacity="0.6" />;
    })}
    <path
      d="M36.8 33.4c-.03-2.5 2.04-3.7 2.13-3.76-1.16-1.7-2.97-1.93-3.61-1.96-1.54-.16-3 .9-3.78.9-.78 0-1.98-.88-3.26-.85-1.68.02-3.23.98-4.09 2.48-1.74 3.02-.45 7.49 1.25 9.94.83 1.2 1.82 2.55 3.12 2.5 1.25-.05 1.72-.81 3.24-.81 1.51 0 1.94.81 3.26.78 1.35-.02 2.2-1.22 3.02-2.42.95-1.39 1.34-2.74 1.36-2.81-.03-.01-2.61-1-2.64-3.99zM34.3 25.9c.69-.84 1.16-2 1.03-3.16-1 .04-2.21.66-2.93 1.5-.64.74-1.2 1.92-1.05 3.06 1.12.09 2.26-.57 2.95-1.4z"
      fill="#0A84FF"
    />
  </svg>
);

const AirDropIconSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round">
    <path d="M12 18.5v0" strokeWidth="2.8" />
    <path d="M8.6 15.8a4.7 4.7 0 0 1 6.8 0" />
    <path d="M5.7 12.9a8.7 8.7 0 0 1 12.6 0" />
    <path d="M3 10a12.5 12.5 0 0 1 18 0" />
  </svg>
);

interface WallpaperOption {
  id: string;
  name: string;
  value: string;
  badge?: string;
}

export interface IPhoneSettingsViewProps {
  firstName: string;
  setFirstName: (v: string) => void;
  lastName: string;
  setLastName: (v: string) => void;
  activeICloudProfile: ICloudAccountProfile;
  activeICloudAvatar: string | null;
  deviceModel: DeviceModel;
  deviceDisplayName: string;
  deviceName: string;
  updateDeviceName: (v: string) => void;
  chassisColor: PhoneChassisColor;
  deviceStorage: string;
  isModernShell: boolean;
  isIPhone18Pro: boolean;
  connectivity: {
    airplaneMode: boolean;
    wifi: boolean;
    bluetooth: boolean;
    cellular: boolean;
  };
  toggleConnectivity: (key: 'airplaneMode' | 'wifi' | 'bluetooth' | 'cellular') => void;
  isDeviceMuted: boolean;
  toggleDeviceMute: () => void;
  faceIdEnabled: boolean;
  passcodeEnabled: boolean;
  passcodeType: string;
  formatPasscodeLabel: (t: any) => string;
  battery: {
    batteryLevel: number;
    isCharging: boolean;
    lowPowerMode: boolean;
  };
  actionButtonConfig: ActionButtonConfig;
  formatActionButtonSummary: (cfg: ActionButtonConfig) => string;
  wallpaper: string;
  applyWallpaperWithFoldPrompt: (value: string, name: string) => void;
  handleWallpaperFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isImageWallpaper: (v: string) => boolean;
  getWallpapersForDevice: (m: DeviceModel) => WallpaperOption[];
  getWallpaperStyle: (v: string) => React.CSSProperties;
  defaultWallpaper: string;
  systemTime: Date;
  setSystemTime: (d: Date) => void;
  onChangeTime: (unit: 'minute' | 'hour' | 'day' | 'week' | 'month', delta: number) => void;
  gcBrand: string;
  setGcBrand: (v: string) => void;
  gcAmount: string;
  setGcAmount: (v: string) => void;
  gcCustomBrand: string;
  setGcCustomBrand: (v: string) => void;
  gcECode: string;
  setGcECode: (v: string) => void;
  gcPin: string;
  setGcPin: (v: string) => void;
  gcVaultNotice: { type: 'success' | 'error'; msg: string } | null;
  gcVaultRefresh: number;
  setGcVaultRefresh: React.Dispatch<React.SetStateAction<number>>;
  handleSaveGiftCard: (e: React.FormEvent) => void;
  onOpenICloud: () => void;
  onOpenFaceIdPasscode: () => void;
  onOpenBattery: () => void;
  onOpenHardware: () => void;
  onOpenReset: () => void;
  onOpenActionButton: () => void;
  onOpenPolancoAdmin: () => void;
  onTriggerNotification: (title: string, msg: string) => void;
  addLog: (msg: string) => void;
}

export const IPhoneSettingsView: React.FC<IPhoneSettingsViewProps> = ({
  firstName,
  setFirstName,
  lastName,
  setLastName,
  activeICloudProfile,
  activeICloudAvatar,
  deviceModel,
  deviceDisplayName,
  deviceName,
  updateDeviceName,
  chassisColor,
  deviceStorage,
  isModernShell,
  isIPhone18Pro,
  connectivity,
  toggleConnectivity,
  isDeviceMuted,
  toggleDeviceMute,
  faceIdEnabled,
  passcodeEnabled,
  passcodeType,
  formatPasscodeLabel,
  battery,
  actionButtonConfig,
  formatActionButtonSummary,
  wallpaper,
  applyWallpaperWithFoldPrompt,
  handleWallpaperFileChange,
  isImageWallpaper,
  getWallpapersForDevice,
  getWallpaperStyle,
  defaultWallpaper,
  systemTime,
  setSystemTime,
  onChangeTime,
  gcBrand,
  setGcBrand,
  gcAmount,
  setGcAmount,
  gcCustomBrand,
  setGcCustomBrand,
  gcECode,
  setGcECode,
  gcPin,
  setGcPin,
  gcVaultNotice,
  gcVaultRefresh,
  setGcVaultRefresh,
  handleSaveGiftCard,
  onOpenICloud,
  onOpenFaceIdPasscode,
  onOpenBattery,
  onOpenHardware,
  onOpenReset,
  onOpenActionButton,
  onOpenPolancoAdmin,
  onTriggerNotification,
  addLog,
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem(SETTINGS_THEME_KEY) === 'dark' ? 'dark' : 'light'
  );
  const isDark = theme === 'dark';

  const [searchQuery, setSearchQuery] = useState('');
  const [subView, setSubView] = useState<'main' | 'airdrop' | 'siri' | 'accessibility'>('main');
  const [showNameEditor, setShowNameEditor] = useState(false);

  const [hotspotOn, setHotspotOn] = useState<boolean>(
    () => localStorage.getItem(HOTSPOT_KEY) === 'true'
  );
  const [siriEnabled, setSiriEnabled] = useState<boolean>(
    () => localStorage.getItem(SIRI_ENABLED_KEY) !== 'false'
  );

  // AirDrop State (iPhone-only, live synced with ControlCenter's cc_airdrop)
  const [airDropMode, setAirDropMode] = useState<AirDropMode>(() => {
    const saved = localStorage.getItem(AIRDROP_MODE_KEY);
    if (saved === 'off' || saved === 'contacts' || saved === 'everyone') return saved;
    return localStorage.getItem('cc_airdrop') === 'false' ? 'off' : 'contacts';
  });
  const [bringDevicesTogether, setBringDevicesTogether] = useState<boolean>(
    () => localStorage.getItem(AIRDROP_BRING_KEY) !== 'false'
  );
  const [useCellularAirDrop, setUseCellularAirDrop] = useState<boolean>(
    () => localStorage.getItem(AIRDROP_CELLULAR_KEY) !== 'false'
  );
  const [airDropSentTo, setAirDropSentTo] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(SETTINGS_THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(HOTSPOT_KEY, String(hotspotOn));
  }, [hotspotOn]);

  useEffect(() => {
    localStorage.setItem(SIRI_ENABLED_KEY, String(siriEnabled));
  }, [siriEnabled]);

  useEffect(() => {
    localStorage.setItem(AIRDROP_BRING_KEY, String(bringDevicesTogether));
  }, [bringDevicesTogether]);

  useEffect(() => {
    localStorage.setItem(AIRDROP_CELLULAR_KEY, String(useCellularAirDrop));
  }, [useCellularAirDrop]);

  useEffect(() => {
    const syncAirDrop = () => {
      const ccOn = localStorage.getItem('cc_airdrop') !== 'false';
      const savedMode = localStorage.getItem(AIRDROP_MODE_KEY);
      if (!ccOn) {
        setAirDropMode('off');
      } else if (savedMode === 'contacts' || savedMode === 'everyone') {
        setAirDropMode(savedMode);
      } else {
        setAirDropMode('contacts');
      }
    };
    window.addEventListener('ios_airdrop_updated', syncAirDrop);
    window.addEventListener('storage', syncAirDrop);
    return () => {
      window.removeEventListener('ios_airdrop_updated', syncAirDrop);
      window.removeEventListener('storage', syncAirDrop);
    };
  }, []);

  const applyAirDropMode = (mode: AirDropMode) => {
    setAirDropMode(mode);
    localStorage.setItem(AIRDROP_MODE_KEY, mode);
    localStorage.setItem('cc_airdrop', String(mode !== 'off'));
    window.dispatchEvent(new Event('ios_airdrop_updated'));
    const label =
      mode === 'off'
        ? 'Receiving Off'
        : mode === 'contacts'
          ? 'Contacts Only'
          : 'Everyone for 10 min';
    addLog(`AirDrop: Set to ${label}.`);
    onTriggerNotification('AirDrop', `AirDrop set to ${label}.`);
  };

  const airDropLabel =
    airDropMode === 'off'
      ? 'Receiving Off'
      : airDropMode === 'contacts'
        ? 'Contacts Only'
        : 'Everyone (10m)';

  // Shared Theme Tokens matching attached iOS screenshots (Light & Dark)
  const bgCls = isDark ? 'bg-black text-white' : 'bg-[#F2F2F7] text-zinc-950';
  const cardCls = isDark
    ? 'bg-[#1C1C1E] border border-white/[0.06] text-white'
    : 'bg-white border border-black/[0.03] text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.03)]';
  const dividerCls = isDark ? 'border-[#2C2C2E]' : 'border-[#ECECF0]';
  const divideYCls = isDark ? 'divide-[#2C2C2E]' : 'divide-[#ECECF0]';
  const subTextCls = isDark ? 'text-[#8E8E93]' : 'text-[#8E8E93]';
  const rowHoverCls = isDark ? 'active:bg-white/[0.06]' : 'active:bg-zinc-100/90';
  const inputCls = isDark
    ? 'bg-[#2C2C2E] border-white/10 text-white placeholder:text-zinc-500'
    : 'bg-[#F2F2F7] border-zinc-200 text-zinc-900 placeholder:text-zinc-400';

  const q = searchQuery.trim().toLowerCase();
  const matches = (keywords: string) => !q || keywords.toLowerCase().includes(q);

  const renderToggle = (
    id: string,
    checked: boolean,
    onToggle: () => void,
    disabled?: boolean,
    activeColor = 'bg-[#34C759]'
  ) => (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={onToggle}
      className={`w-[48px] h-[28px] rounded-full p-[2px] transition-colors shrink-0 ${
        disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
      } ${
        checked
          ? activeColor
          : isDark
            ? 'bg-[#39393D]'
            : 'bg-[#E5E5EA]'
      }`}
    >
      <div
        className={`w-[24px] h-[24px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)] transition-transform ${
          checked ? 'translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </button>
  );

  // =========================================================================
  // SUB-VIEW: AIRDROP (iPhone ONLY)
  // =========================================================================
  if (subView === 'airdrop') {
    const nearbyDevices = [
      { id: 'mac', name: `${firstName || 'Prince'}'s MacBook`, type: 'Mac', icon: Laptop },
      { id: 'iphone', name: "Sarah's iPhone 17 Pro", type: 'iPhone', icon: Smartphone },
      { id: 'ipad', name: "Alex's iPad Air", type: 'iPad', icon: Tablet },
    ];
    return (
      <div className={`flex flex-col h-full font-sans ${bgCls}`} id="settings_airdrop_view">
        <div
          className={`px-3 pt-12 pb-3 flex items-center justify-between shrink-0 border-b ${
            isDark ? 'bg-black/90 border-white/10' : 'bg-[#F2F2F7]/90 border-black/5'
          } backdrop-blur-xl`}
        >
          <button
            type="button"
            onClick={() => setSubView('main')}
            className="flex items-center gap-0.5 text-[#0A84FF] text-[15px] font-medium cursor-pointer active:opacity-70"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Settings</span>
          </button>
          <h2 className="text-[15px] font-semibold">AirDrop</h2>
          <div className="w-16" />
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 pb-10">
          {/* Radar Hero */}
          <div className={`rounded-[24px] p-5 flex flex-col items-center text-center ${cardCls}`}>
            <div className="relative w-20 h-20 flex items-center justify-center mb-3">
              {airDropMode !== 'off' && (
                <>
                  <span className="absolute inset-0 rounded-full bg-[#0A84FF]/15 animate-ping" />
                  <span className="absolute inset-2 rounded-full border border-[#0A84FF]/35" />
                </>
              )}
              <div
                className={`w-14 h-14 rounded-full flex items-center justify-center shadow-md ${
                  airDropMode !== 'off'
                    ? 'bg-gradient-to-tr from-[#007AFF] to-[#32ADE6] text-white'
                    : isDark
                      ? 'bg-zinc-800 text-zinc-500'
                      : 'bg-zinc-200 text-zinc-500'
                }`}
              >
                <AirDropIconSvg className="w-7 h-7" />
              </div>
            </div>
            <h3 className="text-[16px] font-bold">
              {airDropMode === 'off' ? 'AirDrop is Off' : airDropLabel}
            </h3>
            <p className={`text-[11.5px] mt-1 leading-relaxed max-w-[240px] ${subTextCls}`}>
              AirDrop lets you share and receive photos, documents, and contacts instantly with nearby iPhones, iPads, and Macs.
            </p>
          </div>

          {/* Receiving Mode Selection */}
          <div className={`rounded-[24px] overflow-hidden divide-y ${divideYCls} ${cardCls}`}>
            {[
              { id: 'off' as AirDropMode, title: 'Receiving Off', desc: "You won't receive AirDrop requests." },
              { id: 'contacts' as AirDropMode, title: 'Contacts Only', desc: 'Only your contacts can see your iPhone.' },
              { id: 'everyone' as AirDropMode, title: 'Everyone for 10 Minutes', desc: 'Anyone nearby can share with you.' },
            ].map((opt) => {
              const selected = airDropMode === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`settings_airdrop_mode_${opt.id}`}
                  type="button"
                  onClick={() => applyAirDropMode(opt.id)}
                  className={`w-full px-4 py-3.5 flex items-center justify-between text-left transition cursor-pointer ${rowHoverCls}`}
                >
                  <div>
                    <p className="text-[14px] font-medium">{opt.title}</p>
                    <p className={`text-[11px] mt-0.5 ${subTextCls}`}>{opt.desc}</p>
                  </div>
                  {selected && <Check className="w-5 h-5 text-[#0A84FF] shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Start Sharing By */}
          <div className="space-y-1.5">
            <p className={`text-[11px] font-semibold uppercase tracking-wider px-4 ${subTextCls}`}>
              Start Sharing By
            </p>
            <div className={`rounded-[24px] overflow-hidden divide-y ${divideYCls} ${cardCls}`}>
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13.5px] font-medium">Bringing Devices Together</p>
                  <p className={`text-[10.5px] ${subTextCls}`}>
                    Hold the top of your iPhone close to another iPhone.
                  </p>
                </div>
                {renderToggle(
                  'settings_airdrop_bring_toggle',
                  bringDevicesTogether,
                  () => setBringDevicesTogether((v) => !v)
                )}
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13.5px] font-medium">Use Cellular Data</p>
                  <p className={`text-[10.5px] ${subTextCls}`}>
                    Continue sending content over the internet when out of range.
                  </p>
                </div>
                {renderToggle(
                  'settings_airdrop_cellular_toggle',
                  useCellularAirDrop,
                  () => setUseCellularAirDrop((v) => !v)
                )}
              </div>
            </div>
          </div>

          {/* Nearby Apple Devices Discovery */}
          {airDropMode !== 'off' && (
            <div className="space-y-1.5">
              <p className={`text-[11px] font-semibold uppercase tracking-wider px-4 ${subTextCls}`}>
                Nearby Apple Devices
              </p>
              <div className={`rounded-[24px] overflow-hidden divide-y ${divideYCls} ${cardCls}`}>
                {nearbyDevices.map((dev) => {
                  const IconComp = dev.icon;
                  const sent = airDropSentTo === dev.id;
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => {
                        setAirDropSentTo(dev.id);
                        onTriggerNotification('AirDrop', `Sent ping to ${dev.name} successfully.`);
                        addLog(`AirDrop: Shared item with ${dev.name}.`);
                        window.setTimeout(() => setAirDropSentTo((prev) => (prev === dev.id ? null : prev)), 2500);
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between transition cursor-pointer ${rowHoverCls}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#0A84FF]/15 text-[#0A84FF] flex items-center justify-center">
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="text-left">
                          <p className="text-[13.5px] font-semibold">{dev.name}</p>
                          <p className={`text-[10.5px] ${subTextCls}`}>Tap to share via AirDrop</p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold ${
                          sent ? 'text-[#34C759]' : 'text-[#0A84FF]'
                        }`}
                      >
                        {sent ? 'Sent ✓' : 'Send'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUB-VIEW: APPLE INTELLIGENCE & SIRI
  // =========================================================================
  if (subView === 'siri') {
    return (
      <div className={`flex flex-col h-full font-sans ${bgCls}`}>
        <div
          className={`px-3 pt-12 pb-3 flex items-center justify-between shrink-0 border-b ${
            isDark ? 'bg-black/90 border-white/10' : 'bg-[#F2F2F7]/90 border-black/5'
          } backdrop-blur-xl`}
        >
          <button
            type="button"
            onClick={() => setSubView('main')}
            className="flex items-center gap-0.5 text-[#0A84FF] text-[15px] font-medium cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Settings</span>
          </button>
          <h2 className="text-[15px] font-semibold">Apple Intelligence &amp; Siri</h2>
          <div className="w-16" />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <div className={`rounded-[24px] p-4 flex items-center justify-between ${cardCls}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-fuchsia-500 to-amber-400 text-white flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[14px] font-semibold">Apple Intelligence</p>
                <p className={`text-[11px] ${subTextCls}`}>On-device assistance &amp; Siri glow</p>
              </div>
            </div>
            {renderToggle('settings_siri_toggle', siriEnabled, () => setSiriEnabled((v) => !v))}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUB-VIEW: ACCESSIBILITY
  // =========================================================================
  if (subView === 'accessibility') {
    return (
      <div className={`flex flex-col h-full font-sans ${bgCls}`}>
        <div
          className={`px-3 pt-12 pb-3 flex items-center justify-between shrink-0 border-b ${
            isDark ? 'bg-black/90 border-white/10' : 'bg-[#F2F2F7]/90 border-black/5'
          } backdrop-blur-xl`}
        >
          <button
            type="button"
            onClick={() => setSubView('main')}
            className="flex items-center gap-0.5 text-[#0A84FF] text-[15px] font-medium cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Settings</span>
          </button>
          <h2 className="text-[15px] font-semibold">Accessibility</h2>
          <div className="w-16" />
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <div className={`rounded-[24px] overflow-hidden divide-y ${divideYCls} ${cardCls}`}>
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="text-[14px] font-medium">Dark Mode Appearance</span>
              {renderToggle(
                'settings_a11y_dark_toggle',
                isDark,
                () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
              )}
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="text-[14px] font-medium">Silent Mode (Mute)</span>
              {renderToggle('settings_a11y_mute_toggle', isDeviceMuted, toggleDeviceMute, false, 'bg-rose-500')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN iPHONE SETTINGS VIEW (iOS 26 Soft Grouped Cards + Floating Search)
  // =========================================================================
  const biometricSummary = (() => {
    const parts: string[] = [];
    if (faceIdEnabled) parts.push('Face ID');
    if (passcodeEnabled) parts.push(parts.length > 0 ? 'PIN' : formatPasscodeLabel(passcodeType));
    return parts.length > 0 ? parts.join(' · ') : 'Off';
  })();

  const chassisAccentHex =
    chassisColor === 'burgundy'
      ? '#632340'
      : chassisColor === 'glacier'
        ? '#4e6c8b'
        : chassisColor === 'lavender'
          ? '#6b5b87'
          : chassisColor === 'pistachio'
            ? '#4d6b64'
            : chassisColor === 'graphite'
              ? '#374151'
              : chassisColor === 'orange'
                ? '#c2410c'
                : chassisColor === 'skyblue'
                  ? '#0284c7'
                  : chassisColor === 'ultramarine'
                    ? '#4338ca'
                    : chassisColor === 'teal'
                      ? '#0f766e'
                      : chassisColor === 'pink'
                        ? '#be185d'
                        : chassisColor === 'darkred'
                          ? '#8b1420'
                          : chassisColor === 'navyblue'
                            ? '#1b2f57'
                            : chassisColor === 'blue'
                              ? '#1d4ed8'
                              : chassisColor === 'deserttitanium'
                                ? '#8b6a4e'
                                : chassisColor === 'naturaltitanium'
                                  ? '#6b675d'
                                  : chassisColor === 'lightgold'
                                    ? '#a16207'
                                    : '#8E8E93';

  return (
    <div className={`relative flex flex-col h-full font-sans ${bgCls}`} id="settings_app_container">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 pt-12 pb-24 space-y-5">
        {/* Large Bold iOS Title + Quick Dark/Light Toggle */}
        <div className="flex items-center justify-between px-1 select-none">
          <h1 className="text-[32px] font-bold tracking-tight leading-none">Settings</h1>
          <button
            id="settings_theme_toggle_btn"
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition active:scale-90 cursor-pointer ${
              isDark
                ? 'bg-[#1C1C1E] border border-white/10 text-amber-300'
                : 'bg-white border border-black/5 text-zinc-700 shadow-xs'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        {/* CARD 1: APPLE ACCOUNT, iCLOUD & FAMILY */}
        {matches('apple account icloud name profile family email first last') && (
          <div className={`rounded-[26px] overflow-hidden ${cardCls}`}>
            <button
              id="settings_icloud_account_btn"
              type="button"
              onClick={onOpenICloud}
              className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${rowHoverCls}`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                {activeICloudAvatar ? (
                  <img
                    src={activeICloudAvatar}
                    alt=""
                    className="w-[54px] h-[54px] rounded-full object-cover border border-black/10 shrink-0"
                  />
                ) : (
                  <AppleAccountDotRingIcon className="w-[54px] h-[54px] shrink-0" />
                )}
                <div className="min-w-0">
                  <h4 className="text-[18px] font-semibold tracking-tight leading-tight truncate">
                    {activeICloudProfile.icloudName || `${firstName} ${lastName}`.trim() || 'Apple Account'}
                  </h4>
                  <p className={`text-[12px] mt-0.5 leading-snug truncate ${subTextCls}`}>
                    Apple Account, iCloud, and more
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
            </button>

            <div className={`border-t ${dividerCls} mx-4`} />

            <div className="flex items-center justify-between px-4 py-2.5">
              <button
                type="button"
                onClick={onOpenICloud}
                className="flex items-center gap-3 min-w-0 cursor-pointer active:opacity-75"
              >
                <div className="flex items-center -space-x-2 shrink-0">
                  {activeICloudAvatar ? (
                    <img
                      src={activeICloudAvatar}
                      alt=""
                      className="w-7 h-7 rounded-full object-cover ring-2 ring-white dark:ring-[#1C1C1E]"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#007AFF] to-sky-400 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#1C1C1E]">
                      {(firstName[0] || 'E').toUpperCase()}
                    </div>
                  )}
                  <div className="w-7 h-7 rounded-full bg-indigo-400/85 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#1C1C1E]">
                    {(lastName[0] || 'A').toUpperCase()}
                  </div>
                </div>
                <span className="text-[14.5px] font-medium">Family</span>
              </button>

              <button
                id="settings_edit_name_toggle_btn"
                type="button"
                onClick={() => setShowNameEditor((v) => !v)}
                className="text-[12px] font-semibold text-[#0A84FF] cursor-pointer active:opacity-70"
              >
                {showNameEditor ? 'Done' : 'Edit Name'}
              </button>
            </div>

            {showNameEditor && (
              <div className={`px-4 pb-3.5 pt-2 border-t ${dividerCls} flex gap-2`}>
                <div className="flex-1 space-y-0.5">
                  <label className={`text-[8.5px] font-bold uppercase tracking-wider pl-1 ${subTextCls}`}>
                    First Name
                  </label>
                  <input
                    id="profile_firstname_input"
                    type="text"
                    value={firstName}
                    onChange={(e) => {
                      const nextFirst = e.target.value;
                      setFirstName(nextFirst);
                      if (!isDeviceNameCustomized()) {
                        setDeviceName(formatDefaultDeviceName(nextFirst, deviceModel), false);
                      }
                      window.dispatchEvent(
                        new CustomEvent('monipay_profile_updated', {
                          detail: { firstName: nextFirst, lastName },
                        })
                      );
                    }}
                    placeholder="First Name"
                    className={`w-full border rounded-xl px-2.5 py-1.5 text-[12.5px] font-semibold focus:outline-none focus:ring-1 focus:ring-[#0A84FF] ${inputCls}`}
                  />
                </div>
                <div className="flex-1 space-y-0.5">
                  <label className={`text-[8.5px] font-bold uppercase tracking-wider pl-1 ${subTextCls}`}>
                    Last Name
                  </label>
                  <input
                    id="profile_lastname_input"
                    type="text"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      window.dispatchEvent(
                        new CustomEvent('monipay_profile_updated', {
                          detail: { firstName, lastName: e.target.value },
                        })
                      );
                    }}
                    placeholder="Last Name"
                    className={`w-full border rounded-xl px-2.5 py-1.5 text-[12.5px] font-semibold focus:outline-none focus:ring-1 focus:ring-[#0A84FF] ${inputCls}`}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* CARD 2: CONNECTIVITY (Airplane, Wi-Fi, Bluetooth, Cellular, AirDrop, Hotspot, Battery) */}
        {matches('airplane wifi wi-fi bluetooth cellular mobile airdrop hotspot battery') && (
          <div className={`rounded-[26px] overflow-hidden divide-y ${divideYCls} ${cardCls}`} id="settings_connectivity_card">
            {matches('airplane mode') && (
              <div className="px-4 py-2.5 flex items-center justify-between min-h-[48px]">
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#FF9F0A] text-white flex items-center justify-center shrink-0">
                    <Plane className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Airplane Mode</span>
                </div>
                {renderToggle('settings_toggle_airplane', connectivity.airplaneMode, () => toggleConnectivity('airplaneMode'))}
              </div>
            )}

            {matches('wi-fi wifi network') && (
              <div className="px-4 py-2.5 flex items-center justify-between min-h-[48px]">
                <button
                  type="button"
                  onClick={() => toggleConnectivity('wifi')}
                  className="flex items-center gap-3 flex-1 text-left cursor-pointer"
                >
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#007AFF] text-white flex items-center justify-center shrink-0">
                    <Wifi className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Wi-Fi</span>
                </button>
                <div className="flex items-center gap-2">
                  <span className={`text-[14px] ${subTextCls}`}>
                    {connectivity.wifi ? 'Connected' : 'Not Connected'}
                  </span>
                  {renderToggle('settings_toggle_wifi', connectivity.wifi, () => toggleConnectivity('wifi'))}
                </div>
              </div>
            )}

            {matches('bluetooth') && (
              <div className="px-4 py-2.5 flex items-center justify-between min-h-[48px]">
                <button
                  type="button"
                  onClick={() => toggleConnectivity('bluetooth')}
                  className="flex items-center gap-3 flex-1 text-left cursor-pointer"
                >
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#007AFF] text-white flex items-center justify-center shrink-0">
                    <Bluetooth className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Bluetooth</span>
                </button>
                <div className="flex items-center gap-2">
                  <span className={`text-[14px] ${subTextCls}`}>
                    {connectivity.bluetooth ? 'On' : 'Off'}
                  </span>
                  {renderToggle('settings_toggle_bluetooth', connectivity.bluetooth, () => toggleConnectivity('bluetooth'))}
                </div>
              </div>
            )}

            {matches('cellular mobile service 5g') && (
              <div className="px-4 py-2.5 flex items-center justify-between min-h-[48px]">
                <button
                  type="button"
                  onClick={() => toggleConnectivity('cellular')}
                  className="flex items-center gap-3 flex-1 text-left cursor-pointer"
                >
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#34C759] text-white flex items-center justify-center shrink-0">
                    <Signal className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Cellular</span>
                </button>
                <div className="flex items-center gap-2">
                  <span className={`text-[14px] ${subTextCls}`}>
                    {connectivity.cellular && !connectivity.airplaneMode ? 'Ferizon 5G' : 'Off'}
                  </span>
                  {renderToggle(
                    'settings_toggle_cellular',
                    connectivity.cellular && !connectivity.airplaneMode,
                    () => toggleConnectivity('cellular')
                  )}
                </div>
              </div>
            )}

            {/* AirDrop — iPhones ONLY */}
            {matches('airdrop share receiving') && (
              <button
                id="settings_airdrop_menu_btn"
                type="button"
                onClick={() => setSubView('airdrop')}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-gradient-to-tr from-[#007AFF] to-[#32ADE6] text-white flex items-center justify-center shrink-0">
                    <AirDropIconSvg className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">AirDrop</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[14px] ${airDropMode === 'off' ? subTextCls : 'text-[#0A84FF] font-medium'}`}>
                    {airDropLabel}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}

            {/* Personal Hotspot */}
            {matches('personal hotspot tether') && (
              <button
                id="settings_hotspot_btn"
                type="button"
                disabled={connectivity.airplaneMode}
                onClick={() => setHotspotOn((v) => !v)}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition ${
                  connectivity.airplaneMode ? 'opacity-45 cursor-not-allowed' : `cursor-pointer ${rowHoverCls}`
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#34C759] text-white flex items-center justify-center shrink-0">
                    <Link2 className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Personal Hotspot</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[14px] ${subTextCls}`}>
                    {hotspotOn && !connectivity.airplaneMode ? 'On' : 'Off'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}

            {/* Battery */}
            {matches('battery charging low power') && (
              <button
                id="settings_battery_menu_btn"
                type="button"
                onClick={onOpenBattery}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-[30px] h-[30px] rounded-[8px] flex items-center justify-center shrink-0 ${
                      battery.isCharging
                        ? 'bg-[#30D158] text-white'
                        : battery.lowPowerMode
                          ? 'bg-[#FFD60A] text-zinc-900'
                          : battery.batteryLevel <= 20
                            ? 'bg-[#FF3B30] text-white'
                            : 'bg-[#34C759] text-white'
                    }`}
                  >
                    <BatteryCharging className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Battery</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[14px] tabular-nums ${
                      battery.isCharging
                        ? 'text-[#34C759]'
                        : battery.lowPowerMode
                          ? 'text-amber-500'
                          : battery.batteryLevel <= 20
                            ? 'text-rose-500'
                            : subTextCls
                    }`}
                  >
                    {battery.isCharging
                      ? `${battery.batteryLevel}% · Charging`
                      : `${battery.batteryLevel}%`}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}
          </div>
        )}

        {/* CARD 3: GENERAL, ACCESSIBILITY, ACTION BUTTON, SIRI, CAMERA, SECURITY, APPEARANCE */}
        {matches('general accessibility action button siri apple intelligence camera face id passcode appearance dark light mute silent hardware') && (
          <div className={`rounded-[26px] overflow-hidden divide-y ${divideYCls} ${cardCls}`}>
            {matches('general device hardware about') && (
              <button
                id="settings_hardware_upgrade_menu_btn"
                type="button"
                onClick={onOpenHardware}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#8E8E93] text-white flex items-center justify-center shrink-0">
                    <SettingsGearIcon className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">General</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[13.5px] ${subTextCls}`}>{deviceDisplayName}</span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}

            {matches('accessibility') && (
              <button
                id="settings_accessibility_menu_btn"
                type="button"
                onClick={() => setSubView('accessibility')}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#007AFF] text-white flex items-center justify-center shrink-0">
                    <Accessibility className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Accessibility</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
              </button>
            )}

            {isModernShell && matches('action button') && (
              <button
                id="settings_action_button_menu_btn"
                type="button"
                onClick={onOpenActionButton}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#007AFF] text-white flex items-center justify-center shrink-0">
                    <Zap className="w-[17px] h-[17px]" />
                  </div>
                  <span className="text-[15px] font-normal">Action Button</span>
                </div>
                <div className="flex items-center gap-1.5 max-w-[140px]">
                  <span className={`text-[13px] truncate ${subTextCls}`}>
                    {formatActionButtonSummary(actionButtonConfig)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
                </div>
              </button>
            )}

            {matches('apple intelligence siri') && (
              <button
                id="settings_siri_menu_btn"
                type="button"
                onClick={() => setSubView('siri')}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-gradient-to-tr from-[#38BDF8] via-[#C084FC] to-[#FB7185] text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-[16px] h-[16px]" />
                  </div>
                  <span className="text-[15px] font-normal">Apple Intelligence &amp; Siri</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
              </button>
            )}

            {matches('camera') && (
              <div className="px-4 py-2.5 flex items-center justify-between min-h-[48px]">
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#8E8E93] text-white flex items-center justify-center shrink-0">
                    <Camera className="w-[16px] h-[16px]" />
                  </div>
                  <span className="text-[15px] font-normal">Camera</span>
                </div>
                <span className={`text-[13px] ${subTextCls}`}>48MP Fusion</span>
              </div>
            )}

            {matches('face id passcode lock security') && (
              <button
                id="settings_faceid_passcode_menu_btn"
                type="button"
                onClick={onOpenFaceIdPasscode}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#FF3B30] text-white flex items-center justify-center shrink-0">
                    <Lock className="w-[16px] h-[16px]" />
                  </div>
                  <span className="text-[15px] font-normal">Face ID &amp; Passcode</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[13.5px] ${subTextCls}`}>{biometricSummary}</span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}

            {matches('appearance dark light theme mode display') && (
              <div className="px-4 py-2.5 flex items-center justify-between min-h-[48px]">
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#5856D6] text-white flex items-center justify-center shrink-0">
                    {isDark ? <Moon className="w-[16px] h-[16px]" /> : <Sun className="w-[16px] h-[16px]" />}
                  </div>
                  <span className="text-[15px] font-normal">Appearance</span>
                </div>
                <div className={`flex items-center rounded-full p-0.5 text-[11px] font-semibold ${isDark ? 'bg-[#2C2C2E]' : 'bg-[#F2F2F7]'}`}>
                  <button
                    type="button"
                    onClick={() => setTheme('light')}
                    className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                      !isDark ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-400'
                    }`}
                  >
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme('dark')}
                    className={`px-2.5 py-1 rounded-full transition cursor-pointer ${
                      isDark ? 'bg-[#48484A] text-white shadow-xs' : 'text-zinc-500'
                    }`}
                  >
                    Dark
                  </button>
                </div>
              </div>
            )}

            {matches('silent mode mute sound ring') && (
              <div className="px-4 py-2.5 flex items-center justify-between min-h-[48px]">
                <div className="flex items-center gap-3">
                  <div className={`w-[30px] h-[30px] rounded-[8px] text-white flex items-center justify-center shrink-0 ${isDeviceMuted ? 'bg-[#FF3B30]' : 'bg-[#636366]'}`}>
                    <BellOff className="w-[16px] h-[16px]" />
                  </div>
                  <span className="text-[15px] font-normal">Silent Mode (Mute)</span>
                </div>
                {renderToggle('settings_toggle_mute', isDeviceMuted, toggleDeviceMute, false, 'bg-[#FF3B30]')}
              </div>
            )}
          </div>
        )}

        {/* CARD 4: DEVICE ACTIONS, BACK VIEW, RESET & POLANCO ADMIN */}
        {matches('back color flip phone reset polanco admin cars hardware') && (
          <div className={`rounded-[26px] overflow-hidden divide-y ${divideYCls} ${cardCls}`}>
            {matches('view back flip phone color') && (
              <button
                id="settings_view_phone_back_btn"
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('ios_toggle_phone_back', { detail: { showBack: true } })
                  );
                }}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-[30px] h-[30px] rounded-[8px] flex items-center justify-center shrink-0 border border-black/10"
                    style={{
                      background:
                        PHONE_CHASSIS_COLOR_OPTIONS.find((c) => c.id === chassisColor)?.swatchStyle ||
                        '#52525b',
                    }}
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${
                        [
                          'silver',
                          'cloudwhite',
                          'lightgold',
                          'white',
                          'whitetitanium',
                          'cream',
                          'lavender',
                          'pistachio',
                          'glacier',
                          'deserttitanium',
                        ].includes(chassisColor)
                          ? 'text-zinc-800'
                          : 'text-white'
                      }`}
                    />
                  </div>
                  <span className="text-[15px] font-normal">View Back of {deviceDisplayName}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[12.5px] font-medium" style={{ color: isDark ? '#A1A1AA' : chassisAccentHex }}>
                    {formatChassisColorLabel(chassisColor)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}

            {matches('reset iphone erase apps') && (
              <button
                id="settings_reset_iphone_menu_btn"
                type="button"
                onClick={onOpenReset}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-[#FF3B30] text-white flex items-center justify-center shrink-0">
                    <RotateCcw className="w-[16px] h-[16px]" />
                  </div>
                  <span className="text-[15px] font-normal">Reset iPhone</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[13px] ${subTextCls}`}>Keep Selected Apps</span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}

            {matches('polanco admin cars dealership') && (
              <button
                id="settings_polanco_admin_menu_btn"
                type="button"
                onClick={onOpenPolancoAdmin}
                className={`w-full px-4 py-2.5 flex items-center justify-between min-h-[48px] transition cursor-pointer ${rowHoverCls}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-[30px] h-[30px] rounded-[8px] bg-zinc-900 text-amber-400 flex items-center justify-center shrink-0 border border-white/10">
                    <Car className="w-[16px] h-[16px]" />
                  </div>
                  <span className="text-[15px] font-normal">Polanco Admin</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[13px] ${subTextCls}`}>
                    {readPolancoInventory().length} Cars
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
                </div>
              </button>
            )}
          </div>
        )}

        {/* GIFT CARD CHECKER & VAULT SECTION (Preserved verbatim, styled for Dark/Light) */}
        {matches('gift card checker vault e-code cardcosmic') && (
          <div className="space-y-1.5" id="settings_giftcard_checker_block">
            <p className={`text-[11px] font-semibold uppercase tracking-wider px-4 ${subTextCls}`}>
              External Gift Card Checker &amp; Vault
            </p>
            <div className={`rounded-[26px] p-4 space-y-3 ${cardCls}`}>
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center text-sm">
                  💳
                </div>
                <div>
                  <h4 className="text-[13.5px] font-bold leading-none">Gift Card Checker &amp; Manager</h4>
                  <p className={`text-[10px] mt-0.5 ${subTextCls}`}>Add, verify, and store external e-codes for CardCosmic</p>
                </div>
              </div>

              <div
                className={`p-2.5 rounded-2xl text-[9.5px] leading-relaxed ${
                  isDark
                    ? 'bg-amber-500/10 border border-amber-500/20 text-amber-200'
                    : 'bg-amber-50/90 border border-amber-200/70 text-amber-900'
                }`}
              >
                <strong>What it&apos;s used for:</strong> Save external gift card e-codes in local storage so they can be verified and sold on <strong>CardCosmic</strong> for instant Naira payouts. Sold codes automatically update to <em>USED</em>.
              </div>

              {gcVaultNotice && (
                <div
                  className={`p-2 rounded-xl text-[10px] font-bold ${
                    gcVaultNotice.type === 'success'
                      ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/25'
                      : 'bg-rose-500/15 text-rose-500 border border-rose-500/25'
                  }`}
                >
                  {gcVaultNotice.msg}
                </div>
              )}

              <form onSubmit={handleSaveGiftCard} className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`text-[8.5px] font-bold uppercase tracking-wider block mb-0.5 ${subTextCls}`}>Brand</label>
                    <select
                      value={gcBrand}
                      onChange={(e) => setGcBrand(e.target.value)}
                      className={`w-full border rounded-xl p-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#0A84FF] ${inputCls}`}
                    >
                      <option value="Amazon">Amazon</option>
                      <option value="Apple">Apple</option>
                      <option value="Google Play">Google Play</option>
                      <option value="Steam">Steam</option>
                      <option value="Xbox">Xbox</option>
                      <option value="PlayStation">PlayStation</option>
                      <option value="Roblox">Roblox</option>
                      <option value="Target">Target</option>
                      <option value="Walmart">Walmart</option>
                      <option value="Sephora">Sephora</option>
                      <option value="Nike">Nike</option>
                      <option value="eBay">eBay</option>
                      <option value="Nordstrom">Nordstrom</option>
                      <option value="Starbucks">Starbucks</option>
                      <option value="Other">Other (Custom Brand)</option>
                    </select>
                  </div>
                  <div>
                    <label className={`text-[8.5px] font-bold uppercase tracking-wider block mb-0.5 ${subTextCls}`}>Face Value ($ USD)</label>
                    <input
                      type="number"
                      step="any"
                      value={gcAmount}
                      onChange={(e) => setGcAmount(e.target.value)}
                      placeholder="e.g. 100"
                      className={`w-full border rounded-xl p-2 text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-[#0A84FF] ${inputCls}`}
                    />
                  </div>
                </div>

                {gcBrand === 'Other' && (
                  <div>
                    <label className={`text-[8.5px] font-bold uppercase tracking-wider block mb-0.5 ${subTextCls}`}>Custom Brand Name</label>
                    <input
                      type="text"
                      value={gcCustomBrand}
                      onChange={(e) => setGcCustomBrand(e.target.value)}
                      placeholder="e.g. Sephora Beauty"
                      className={`w-full border rounded-xl p-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[#0A84FF] ${inputCls}`}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={`text-[8.5px] font-bold uppercase tracking-wider block mb-0.5 ${subTextCls}`}>E-Code / Serial</label>
                    <input
                      type="text"
                      value={gcECode}
                      onChange={(e) => setGcECode(e.target.value)}
                      placeholder="AMZ-8891-2091"
                      className={`w-full border rounded-xl p-2 text-xs font-semibold font-mono uppercase focus:outline-none focus:ring-1 focus:ring-[#0A84FF] ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`text-[8.5px] font-bold uppercase tracking-wider block mb-0.5 ${subTextCls}`}>PIN (Optional)</label>
                    <input
                      type="text"
                      value={gcPin}
                      onChange={(e) => setGcPin(e.target.value)}
                      placeholder="1234"
                      className={`w-full border rounded-xl p-2 text-xs font-semibold font-mono focus:outline-none focus:ring-1 focus:ring-[#0A84FF] ${inputCls}`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-xs active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Save E-Code to Local Storage
                </button>
              </form>

              {(() => {
                const deliveredStr = localStorage.getItem('shopwithscrip_delivered_ecodes') || '[]';
                const usedStr = localStorage.getItem('cardcosmic_used_ecodes') || '[]';
                let delivered: any[] = [];
                let usedCodes: string[] = [];
                try { delivered = JSON.parse(deliveredStr); } catch {}
                try { usedCodes = JSON.parse(usedStr); } catch {}
                const cleanCompare = (s: string) => String(s || '').replace(/[\s-]/g, '').toUpperCase();
                const usedCleanList = usedCodes.map((c) => cleanCompare(c));

                return (
                  <div key={gcVaultRefresh} className={`pt-3 border-t ${dividerCls} space-y-2`}>
                    <div className="flex justify-between items-center">
                      <span className={`text-[9px] font-bold uppercase tracking-wider ${subTextCls}`}>
                        Saved E-Codes Vault ({delivered.length})
                      </span>
                      <span className="text-[9px] font-semibold text-[#0A84FF] font-mono">CardCosmic Sync</span>
                    </div>

                    {delivered.length === 0 ? (
                      <p className={`text-[10px] italic text-center py-2.5 rounded-xl border ${isDark ? 'bg-[#2C2C2E]/60 border-white/5 text-zinc-400' : 'bg-[#F2F2F7] border-zinc-200 text-zinc-500'}`}>
                        No gift cards stored in local storage vault yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-0.5">
                        {delivered.map((item: any) => {
                          const isRedeemed = usedCleanList.includes(cleanCompare(item.code));
                          return (
                            <div
                              key={item.id || item.code}
                              className={`p-2.5 rounded-xl border space-y-1.5 text-[10px] ${
                                isDark ? 'bg-[#2C2C2E] border-white/10' : 'bg-[#F2F2F7] border-zinc-200'
                              }`}
                            >
                              <div className="flex justify-between items-center font-bold">
                                <span className="flex items-center gap-1">
                                  {item.brand} Gift Card
                                  {item.isExternal && (
                                    <span className="text-[8px] px-1.5 py-0.5 bg-purple-500/20 text-purple-400 rounded font-mono font-normal">
                                      External
                                    </span>
                                  )}
                                </span>
                                <strong className="text-emerald-500 font-mono">${item.amount} USD</strong>
                              </div>
                              <div className="flex justify-between items-center font-mono">
                                <span>
                                  Code:{' '}
                                  <strong className={isRedeemed ? 'line-through opacity-50' : 'text-amber-500'}>
                                    {item.code}
                                  </strong>
                                </span>
                                {item.pin && <span>PIN: <strong>{item.pin}</strong></span>}
                              </div>
                              <div className={`flex justify-between items-center pt-1 border-t ${dividerCls} text-[8.5px]`}>
                                {isRedeemed ? (
                                  <span className="text-rose-500 font-bold uppercase">Used on CardCosmic</span>
                                ) : (
                                  <span className="text-emerald-500 font-bold uppercase">Valid · Ready to Sell</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = delivered.filter(
                                      (it: any) => (it.id || it.code) !== (item.id || item.code)
                                    );
                                    localStorage.setItem('shopwithscrip_delivered_ecodes', JSON.stringify(updated));
                                    setGcVaultRefresh((prev) => prev + 1);
                                  }}
                                  className="text-rose-500 font-bold uppercase cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* SIMULATED DEVICE & WALLPAPERS SECTION (Preserved verbatim, styled for Dark/Light) */}
        {matches('device name wallpaper photo chip storage color') && (
          <div className="space-y-1.5">
            <p className={`text-[11px] font-semibold uppercase tracking-wider px-4 ${subTextCls}`}>
              Simulated Settings Device &amp; Wallpaper
            </p>
            <div className={`rounded-[26px] overflow-hidden divide-y ${divideYCls} ${cardCls}`}>
              <div className="px-4 py-3 flex justify-between items-center text-[13px] gap-2">
                <span className="font-medium flex items-center gap-2 shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#34C759]" /> Device Name
                </span>
                <input
                  id="settings_device_name_input"
                  type="text"
                  value={deviceName}
                  onChange={(e) => updateDeviceName(e.target.value)}
                  className={`bg-transparent text-right font-semibold text-[13px] focus:outline-none focus:ring-1 focus:ring-[#0A84FF] px-2 py-0.5 rounded min-w-0 flex-1 ${subTextCls}`}
                />
              </div>

              <div className="p-4 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-medium flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-amber-500" /> Active Wallpapers
                  </span>
                  {isImageWallpaper(wallpaper) && (
                    <button
                      id="settings_reset_wallpaper_btn"
                      type="button"
                      onClick={() => applyWallpaperWithFoldPrompt(defaultWallpaper, 'Default Wallpaper')}
                      className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                    >
                      Reset Default
                    </button>
                  )}
                </div>

                <label
                  htmlFor="settings_wallpaper_upload_input"
                  className={`w-full py-2.5 px-3 min-h-[42px] rounded-xl border font-semibold text-[11.5px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition ${
                    isDark
                      ? 'bg-[#0A84FF]/15 border-[#0A84FF]/30 text-sky-300 hover:bg-[#0A84FF]/25'
                      : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo from Device</span>
                  <input
                    id="settings_wallpaper_upload_input"
                    type="file"
                    accept="image/*"
                    onChange={handleWallpaperFileChange}
                    className="hidden"
                  />
                </label>

                {isImageWallpaper(wallpaper) && (
                  <div className={`flex items-center gap-2.5 p-2 rounded-xl border ${isDark ? 'bg-[#2C2C2E] border-white/10' : 'bg-[#F2F2F7] border-zinc-200'}`}>
                    <div
                      className="w-9 h-12 rounded-lg border border-black/15 shrink-0"
                      style={{
                        backgroundImage: wallpaper.startsWith('url(') ? wallpaper : `url("${wallpaper}")`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-bold">Custom Image Active</p>
                      <p className={`text-[9.5px] ${subTextCls}`}>Saved locally for Home &amp; Lock Screen</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2" id="settings_wallpapers">
                  {getWallpapersForDevice(deviceModel).map((w) => {
                    const isActive = wallpaper === w.value;
                    return (
                      <button
                        id={`wp_toggle_btn_${w.id}`}
                        key={w.id}
                        type="button"
                        onClick={() => applyWallpaperWithFoldPrompt(w.value, w.name)}
                        className={`relative h-24 rounded-2xl overflow-hidden border-2 transition active:scale-[0.97] cursor-pointer text-left group ${
                          isActive
                            ? 'border-[#0A84FF] shadow-[0_0_0_2px_rgba(10,132,255,0.28)]'
                            : isDark
                              ? 'border-white/10 hover:border-white/25'
                              : 'border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <div
                          className="absolute inset-0 transition-transform duration-300 group-hover:scale-105"
                          style={getWallpaperStyle(w.value)}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                        {w.badge && (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[7px] font-bold text-white uppercase tracking-wider">
                            {w.badge}
                          </span>
                        )}
                        {isActive && (
                          <span className="absolute top-1.5 left-1.5 w-4 h-4 rounded-full bg-[#0A84FF] text-white flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                        <div className="absolute bottom-1.5 inset-x-2">
                          <p className="text-[9.5px] font-bold text-white truncate drop-shadow">{w.name}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 py-3 flex justify-between items-center text-[13px]">
                <span className="font-medium flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#0A84FF]" /> Chip Model
                </span>
                <span className={`font-mono text-[11px] ${subTextCls}`}>
                  {isIPhone18Pro ? 'Apple A19 chip' : 'Apple A19 Bionic SP'}
                </span>
              </div>

              <div className="px-4 py-3 flex justify-between items-center text-[13px]" id="settings_active_color_row">
                <span className="font-medium flex items-center gap-2">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block shrink-0"
                    style={{
                      background:
                        PHONE_CHASSIS_COLOR_OPTIONS.find((c) => c.id === chassisColor)?.swatchStyle ||
                        '#52525b',
                    }}
                  />
                  <span>Phone Color</span>
                </span>
                <span className={`font-mono text-[11px] font-semibold ${subTextCls}`}>
                  {formatChassisColorLabel(chassisColor)}
                </span>
              </div>

              <div className="px-4 py-3 flex justify-between items-center text-[13px]" id="settings_active_storage_row">
                <span className="font-medium flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-purple-500" /> Device Storage
                </span>
                <span className={`font-mono text-[11px] font-semibold ${subTextCls}`}>
                  {deviceStorage} Solid NVMe
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TIME & DATE OVERRIDE (Preserved verbatim, styled for Dark/Light) */}
        {matches('time date override clock time machine') && (
          <div className="space-y-1.5" id="settings_time_override_block">
            <p className={`text-[11px] font-semibold uppercase tracking-wider px-4 ${subTextCls}`}>
              Time &amp; Date Override (Time Machine)
            </p>
            <div className={`rounded-[26px] p-4 space-y-3 ${cardCls}`}>
              <div className="flex justify-between items-center text-[13px]">
                <span className="font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-500" /> Current System Time
                </span>
                <span
                  id="settings_current_system_time_display"
                  className="font-mono text-[10px] font-bold bg-indigo-500/15 text-indigo-500 py-0.5 px-2 rounded-lg"
                >
                  {systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' })} •{' '}
                  {systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <p className={`text-[10px] leading-normal ${subTextCls}`}>
                Adjust the central clock forward or backward. Timestamps across MoniPay and widgets reflect this immediately.
              </p>

              <div className="grid grid-cols-5 gap-1.5 text-center">
                {[
                  { label: '1 Min', unit: 'minute' },
                  { label: '1 Hr', unit: 'hour' },
                  { label: '1 Day', unit: 'day' },
                  { label: '1 Wk', unit: 'week' },
                  { label: '1 Mo', unit: 'month' },
                ].map((adj) => (
                  <div key={adj.unit} className="space-y-1">
                    <span className={`text-[9px] font-semibold block ${subTextCls}`}>{adj.label}</span>
                    <div className="flex gap-0.5 justify-center">
                      <button
                        id={`time_machine_minus_${adj.unit}`}
                        type="button"
                        onClick={() => onChangeTime(adj.unit as any, -1)}
                        className={`py-1 rounded text-[10px] font-extrabold active:scale-90 transition flex-1 cursor-pointer ${
                          isDark ? 'bg-[#2C2C2E] text-white hover:bg-rose-500/25' : 'bg-[#F2F2F7] text-zinc-700 hover:bg-rose-50 hover:text-rose-600'
                        }`}
                      >
                        -
                      </button>
                      <button
                        id={`time_machine_plus_${adj.unit}`}
                        type="button"
                        onClick={() => onChangeTime(adj.unit as any, 1)}
                        className={`py-1 rounded text-[10px] font-extrabold active:scale-90 transition flex-1 cursor-pointer ${
                          isDark ? 'bg-[#2C2C2E] text-emerald-400 hover:bg-emerald-500/25' : 'bg-[#F2F2F7] text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className={`pt-2 border-t ${dividerCls} flex gap-2`}>
                <div className="flex-1">
                  <span className={`text-[8.5px] font-bold block mb-0.5 uppercase ${subTextCls}`}>Set Date</span>
                  <input
                    id="precise_date_picker"
                    type="date"
                    value={systemTime.toISOString().substring(0, 10)}
                    onChange={(e) => {
                      if (e.target.value) {
                        const [year, month, day] = e.target.value.split('-').map(Number);
                        const newD = new Date(systemTime);
                        newD.setFullYear(year);
                        newD.setMonth(month - 1);
                        newD.setDate(day);
                        addSimulatedTimeOffset(newD.getTime() - systemTime.getTime());
                        setSystemTime(newD);
                      }
                    }}
                    className={`w-full p-2 text-xs font-semibold font-mono border rounded-xl focus:outline-none focus:ring-1 focus:ring-[#0A84FF] cursor-pointer ${inputCls}`}
                  />
                </div>
                <div className="flex-1">
                  <span className={`text-[8.5px] font-bold block mb-0.5 uppercase ${subTextCls}`}>Set Time</span>
                  <input
                    id="precise_time_picker"
                    type="time"
                    value={systemTime.toTimeString().substring(0, 5)}
                    onChange={(e) => {
                      if (e.target.value) {
                        const [hours, minutes] = e.target.value.split(':').map(Number);
                        const newD = new Date(systemTime);
                        newD.setHours(hours);
                        newD.setMinutes(minutes);
                        addSimulatedTimeOffset(newD.getTime() - systemTime.getTime());
                        setSystemTime(newD);
                      }
                    }}
                    className={`w-full p-2 text-xs font-semibold font-mono border rounded-xl focus:outline-none focus:ring-1 focus:ring-[#0A84FF] cursor-pointer ${inputCls}`}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SIMULATOR INFO FOOTER CARD */}
        {!q && (
          <div className={`rounded-[26px] p-4 text-center space-y-1 ${isDark ? 'bg-[#1C1C1E] border border-white/10' : 'bg-zinc-900 text-white'}`}>
            <Info className="w-5 h-5 text-[#0A84FF] mx-auto" />
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              {deviceDisplayName}
            </h4>
            <p className="text-[9px] text-zinc-400 leading-normal">
              Apple-inspired Settings with live Dark &amp; Light mode, AirDrop controls, and full system integration.
            </p>
          </div>
        )}
      </div>

      {/* Floating Bottom Liquid-Glass Search Pill (Matching Attached Screenshots) */}
      <div className="absolute bottom-5 inset-x-4 z-30 pointer-events-none">
        <div
          className={`pointer-events-auto flex items-center gap-2 px-4 h-[44px] rounded-full backdrop-blur-2xl border transition ${
            isDark
              ? 'bg-[#1C1C1E]/85 border-white/12 text-white shadow-[0_8px_28px_rgba(0,0,0,0.55)]'
              : 'bg-white/85 border-black/[0.06] text-zinc-900 shadow-[0_8px_28px_rgba(0,0,0,0.09)]'
          }`}
        >
          <Search className={`w-[17px] h-[17px] shrink-0 ${subTextCls}`} />
          <input
            id="settings_search_input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-[#8E8E93] min-w-0"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className={`w-5 h-5 rounded-full flex items-center justify-center cursor-pointer ${
                isDark ? 'bg-zinc-700 text-zinc-200' : 'bg-zinc-300 text-zinc-700'
              }`}
            >
              <X className="w-3 h-3" />
            </button>
          ) : (
            <Mic className={`w-[17px] h-[17px] shrink-0 ${subTextCls}`} />
          )}
        </div>
      </div>
    </div>
  );
};
