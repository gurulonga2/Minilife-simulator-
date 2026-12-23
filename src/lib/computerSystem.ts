import type React from 'react';
import { useState, useEffect, useCallback } from 'react';
import wpLondonBridge from '../assets/images/wp_london_bridge_1798022684698.jpg';
import wpWaterfall from '../assets/images/wp_waterfall_1798022684427.jpg';
import wpFountain from '../assets/images/wp_fountain_1798022684600.jpg';
import wpOutskirts from '../assets/images/wp_outskirts_1798022684104.jpg';
import wpTraffic from '../assets/images/wp_traffic_1798022702971.jpg';
import wpMountainLake from '../assets/images/wp_mountain_lake_1798022703043.jpg';
import wpNeonSkyline from '../assets/images/wp_neon_skyline_1798022703389.jpg';
import wpDesertDunes from '../assets/images/wp_desert_dunes_1798022704041.jpg';
import wpCoastalSunset from '../assets/images/wp_coastal_sunset_1798022704980.jpg';

export type SystemBrand = 'iMac' | 'Samsung' | 'Lenovo';
export type WindowsVersion =
  | 'Windows 7'
  | 'Windows 8'
  | 'Windows 9'
  | 'Windows 10'
  | 'Windows 11';
export type SystemStorageCapacity = '256GB' | '512GB' | '1TB' | '2TB';
export type SystemColor =
  | 'red'
  | 'black'
  | 'silver'
  | 'white'
  | 'darkblue'
  | 'grey'
  | 'gold';
export type SystemInputMode = 'touch-and-mouse' | 'mouse-only';
export type SystemBiometrics = 'none' | 'faceid' | 'fingerprint' | 'both';
export type SystemProcessor =
  | 'Intel Core i3'
  | 'Intel Core i5'
  | 'Intel Core i7'
  | 'Intel Core i9'
  | 'Intel Core Ultra 5'
  | 'Intel Core Ultra 7'
  | 'Intel Core Ultra 9';

export interface ComputerSystemSpec {
  id?: string;
  brand: SystemBrand;
  osName: 'macOS' | WindowsVersion;
  storage: SystemStorageCapacity;
  color: SystemColor;
  inputMode: SystemInputMode;
  biometrics: SystemBiometrics;
  processor: SystemProcessor;
  profileSetupComplete?: boolean;
  profileMode?: 'phone' | 'new';
  profileName?: string;
  profileEmail?: string;
  profileIcloudEmail?: string;
}

export const SYSTEM_BRAND_OPTIONS: SystemBrand[] = ['iMac', 'Samsung', 'Lenovo'];

export const WINDOWS_VERSION_OPTIONS: WindowsVersion[] = [
  'Windows 7',
  'Windows 8',
  'Windows 9',
  'Windows 10',
  'Windows 11',
];

export const SYSTEM_STORAGE_OPTIONS: SystemStorageCapacity[] = [
  '256GB',
  '512GB',
  '1TB',
  '2TB',
];

export const SYSTEM_COLOR_OPTIONS: {
  id: SystemColor;
  label: string;
  swatch: string;
  frameBg: string;
  frameBorder: string;
  chinBg: string;
}[] = [
  {
    id: 'silver',
    label: 'Silver',
    swatch: '#d4d7dc',
    frameBg: 'linear-gradient(145deg, #e5e7eb 0%, #9ca3af 100%)',
    frameBorder: 'border-slate-300',
    chinBg: '#e2e5ea',
  },
  {
    id: 'black',
    label: 'Black',
    swatch: '#18181b',
    frameBg: 'linear-gradient(145deg, #27272a 0%, #09090b 100%)',
    frameBorder: 'border-zinc-700',
    chinBg: '#18181b',
  },
  {
    id: 'white',
    label: 'White',
    swatch: '#f4f4f5',
    frameBg: 'linear-gradient(145deg, #ffffff 0%, #e4e4e7 100%)',
    frameBorder: 'border-zinc-300',
    chinBg: '#f4f4f5',
  },
  {
    id: 'red',
    label: 'Red',
    swatch: '#dc2626',
    frameBg: 'linear-gradient(145deg, #ef4444 0%, #991b1b 100%)',
    frameBorder: 'border-red-400/70',
    chinBg: '#b91c1c',
  },
  {
    id: 'darkblue',
    label: 'Dark Blue',
    swatch: '#1e3a8a',
    frameBg: 'linear-gradient(145deg, #1d4ed8 0%, #172554 100%)',
    frameBorder: 'border-blue-500/60',
    chinBg: '#1e3a8a',
  },
  {
    id: 'grey',
    label: 'Grey',
    swatch: '#6b7280',
    frameBg: 'linear-gradient(145deg, #9ca3af 0%, #4b5563 100%)',
    frameBorder: 'border-zinc-400/70',
    chinBg: '#6b7280',
  },
  {
    id: 'gold',
    label: 'Gold',
    swatch: '#d4af37',
    frameBg: 'linear-gradient(145deg, #f3d27a 0%, #a67c22 100%)',
    frameBorder: 'border-amber-300/70',
    chinBg: '#c9a13b',
  },
];

export const SYSTEM_PROCESSOR_OPTIONS: {
  id: SystemProcessor;
  launchMs: number;
  speedLabel: string;
  tierRank: number;
}[] = [
  { id: 'Intel Core i3', launchMs: 1550, speedLabel: 'Standard', tierRank: 1 },
  { id: 'Intel Core i5', launchMs: 1150, speedLabel: 'Smooth', tierRank: 2 },
  { id: 'Intel Core i7', launchMs: 800, speedLabel: 'Fast', tierRank: 3 },
  { id: 'Intel Core i9', launchMs: 520, speedLabel: 'Very Fast', tierRank: 4 },
  { id: 'Intel Core Ultra 5', launchMs: 360, speedLabel: 'Rapid', tierRank: 5 },
  { id: 'Intel Core Ultra 7', launchMs: 210, speedLabel: 'Blazing', tierRank: 6 },
  { id: 'Intel Core Ultra 9', launchMs: 80, speedLabel: 'Instant', tierRank: 7 },
];

export const SYSTEM_BIOMETRICS_OPTIONS: {
  id: SystemBiometrics;
  label: string;
  desc: string;
}[] = [
  { id: 'none', label: 'None', desc: 'Password only' },
  { id: 'faceid', label: 'Face ID', desc: 'Camera face unlock' },
  { id: 'fingerprint', label: 'Fingerprint', desc: 'Instant touch unlock' },
  { id: 'both', label: 'Both', desc: 'Face ID & Fingerprint' },
];

export const COMPUTER_WALLPAPERS: {
  id: string;
  name: string;
  style: string;
  isImage?: boolean;
}[] = [
  { id: 'wp_comp_london', name: 'London Bridge', style: wpLondonBridge, isImage: true },
  { id: 'wp_comp_waterfall', name: 'Waterfall', style: wpWaterfall, isImage: true },
  { id: 'wp_comp_fountain', name: 'Grand Fountain', style: wpFountain, isImage: true },
  { id: 'wp_comp_outskirts', name: 'Outskirts', style: wpOutskirts, isImage: true },
  { id: 'wp_comp_traffic', name: 'Night Traffic', style: wpTraffic, isImage: true },
  { id: 'wp_comp_lake', name: 'Mountain Lake', style: wpMountainLake, isImage: true },
  { id: 'wp_comp_skyline', name: 'Neon Skyline', style: wpNeonSkyline, isImage: true },
  { id: 'wp_comp_dunes', name: 'Desert Dunes', style: wpDesertDunes, isImage: true },
  { id: 'wp_comp_coast', name: 'Coastal Sunset', style: wpCoastalSunset, isImage: true },
];

export function getComputerWallpaperStyle(wp: string): React.CSSProperties {
  const val = wp || COMPUTER_WALLPAPERS[0].style;
  const isImg =
    val.startsWith('data:image/') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('blob:') ||
    val.startsWith('/') ||
    /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i.test(val);
  if (isImg) {
    return {
      backgroundImage: `url("${val}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
    };
  }
  return {
    backgroundImage: val,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

export const ACTIVE_SYSTEM_STORAGE_KEY = 'active_computer_system_v1';
export const SYSTEM_TASKBAR_APPS_KEY = 'computer_system_taskbar_apps_v1';
export const SYSTEM_WALLPAPER_KEY = 'computer_system_wallpaper_v1';
export const SYSTEM_FACEID_ENABLED_KEY = 'computer_system_faceid_enabled_v1';
export const SYSTEM_FINGERPRINT_ENABLED_KEY = 'computer_system_fingerprint_enabled_v1';
export const SYSTEM_UPDATED_EVENT = 'computer_system_updated';

export const DEFAULT_TASKBAR_APPS: string[] = [
  'word',
  'powerpoint',
  'paint',
  'coreldraw',
  'shopit',
  'polanco',
  'settings',
];

export interface DesktopAppMeta {
  id: string;
  name: string;
  shortName?: string;
  category: 'system' | 'app';
  accent: string;
}

export const ALL_DESKTOP_APPS: DesktopAppMeta[] = [
  { id: 'word', name: 'Word', category: 'system', accent: 'from-blue-600 to-blue-800' },
  { id: 'powerpoint', name: 'PowerPoint', shortName: 'PPT', category: 'system', accent: 'from-orange-500 to-red-600' },
  { id: 'paint', name: 'Paint', category: 'system', accent: 'from-pink-500 to-violet-600' },
  { id: 'coreldraw', name: 'CorelDRAW', shortName: 'Corel', category: 'system', accent: 'from-emerald-500 to-green-700' },
  { id: 'shopit', name: 'Shopit', category: 'app', accent: 'from-amber-500 to-orange-600' },
  { id: 'polanco', name: 'Polanco Motors', shortName: 'Polanco', category: 'app', accent: 'from-slate-700 to-zinc-900' },
  { id: 'mail', name: 'Mail', category: 'app', accent: 'from-sky-500 to-blue-600' },
  { id: 'whatsapp', name: 'WhatsApp', category: 'app', accent: 'from-emerald-400 to-green-600' },
  { id: 'safari', name: 'Browser', category: 'app', accent: 'from-cyan-500 to-blue-600' },
  { id: 'notes', name: 'Notes', category: 'app', accent: 'from-yellow-400 to-amber-500' },
  { id: 'calculator', name: 'Calculator', category: 'app', accent: 'from-zinc-700 to-zinc-900' },
  { id: 'photos', name: 'Photos', category: 'app', accent: 'from-rose-400 to-indigo-500' },
  { id: 'music', name: 'Music', category: 'app', accent: 'from-rose-500 to-pink-600' },
  { id: 'files', name: 'Files', category: 'app', accent: 'from-blue-400 to-sky-600' },
  { id: 'storage', name: 'Storage', category: 'app', accent: 'from-slate-600 to-slate-800' },
  { id: 'monipay', name: 'MoniPay', category: 'app', accent: 'from-indigo-500 to-purple-600' },
  { id: 'polynational', name: 'Polynational', shortName: 'PolyBank', category: 'app', accent: 'from-teal-600 to-slate-800' },
  { id: 'btcgo', name: 'BTCgo', category: 'app', accent: 'from-amber-500 to-yellow-600' },
  { id: 'gobet', name: 'Gobet', category: 'app', accent: 'from-rose-600 to-red-800' },
  { id: 'netflix', name: 'Netflix', category: 'app', accent: 'from-red-600 to-zinc-900' },
  { id: 'x', name: 'X', category: 'app', accent: 'from-zinc-800 to-black' },
  { id: 'facebook', name: 'Facebook', category: 'app', accent: 'from-blue-600 to-blue-700' },
  { id: 'metabusiness', name: 'Meta Business', shortName: 'Meta Biz', category: 'app', accent: 'from-indigo-600 to-blue-700' },
  { id: 'garage', name: 'The Garage', shortName: 'Garage', category: 'app', accent: 'from-zinc-600 to-zinc-800' },
  { id: 'calendar', name: 'Calendar', category: 'app', accent: 'from-red-500 to-rose-600' },
  { id: 'clock', name: 'Clock', category: 'app', accent: 'from-zinc-800 to-black' },
  { id: 'maps', name: 'Maps', category: 'app', accent: 'from-emerald-500 to-sky-500' },
  { id: 'screenshot', name: 'Screenshot', shortName: 'Snap', category: 'system', accent: 'from-sky-500 to-indigo-600' },
  { id: 'screenrecord', name: 'Screen Record', shortName: 'Record', category: 'system', accent: 'from-rose-500 to-red-700' },
  { id: 'settings', name: 'Settings', category: 'system', accent: 'from-zinc-500 to-zinc-700' },
];

export function getProcessorLaunchMs(processor?: SystemProcessor): number {
  const match = SYSTEM_PROCESSOR_OPTIONS.find((p) => p.id === processor);
  return match ? match.launchMs : 800;
}

export function getProcessorSpeedLabel(processor?: SystemProcessor): string {
  const match = SYSTEM_PROCESSOR_OPTIONS.find((p) => p.id === processor);
  return match ? match.speedLabel : 'Fast';
}

export function canSystemCapture(spec: ComputerSystemSpec | null | undefined): boolean {
  if (!spec) return false;
  if (spec.brand === 'iMac' || spec.osName === 'macOS') return true;
  const match = SYSTEM_PROCESSOR_OPTIONS.find((p) => p.id === spec.processor);
  return (match?.tierRank ?? 0) >= 3; // Intel Core i7 and above
}

export function getSystemBezelClass(spec: ComputerSystemSpec): string {
  if (spec.brand === 'iMac') return 'p-[7px] pb-3 rounded-t-[16px] rounded-b-[4px]';
  switch (spec.osName) {
    case 'Windows 7':
      return 'px-9 pt-7 pb-8 rounded-t-[18px] rounded-b-[6px]';
    case 'Windows 8':
      return 'px-7 pt-6 pb-7 rounded-t-[16px] rounded-b-[5px]';
    case 'Windows 9':
      return 'px-5 pt-5 pb-6 rounded-t-[14px] rounded-b-[5px]';
    case 'Windows 10':
      return 'px-2.5 pt-3 pb-4 rounded-t-[12px] rounded-b-[3px]';
    case 'Windows 11':
      return 'px-[6px] pt-[7px] pb-[16px] rounded-t-[11px] rounded-b-[2px]';
    default:
      return 'px-2.5 pt-3 pb-4 rounded-t-[12px] rounded-b-[3px]';
  }
}

export function getSystemColorMeta(color: SystemColor) {
  return (
    SYSTEM_COLOR_OPTIONS.find((c) => c.id === color) || SYSTEM_COLOR_OPTIONS[0]
  );
}

export function normalizeComputerSystemSpec(raw: any): ComputerSystemSpec | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const brand: SystemBrand =
    raw.brand === 'iMac' || raw.brand === 'Samsung' || raw.brand === 'Lenovo'
      ? raw.brand
      : 'Samsung';
  const osName: 'macOS' | WindowsVersion =
    brand === 'iMac'
      ? 'macOS'
      : WINDOWS_VERSION_OPTIONS.includes(raw.osName)
        ? raw.osName
        : 'Windows 11';
  const storage: SystemStorageCapacity = SYSTEM_STORAGE_OPTIONS.includes(raw.storage)
    ? raw.storage
    : '512GB';
  const color: SystemColor = SYSTEM_COLOR_OPTIONS.some((c) => c.id === raw.color)
    ? raw.color
    : 'silver';
  const inputMode: SystemInputMode =
    raw.inputMode === 'mouse-only' ? 'mouse-only' : 'touch-and-mouse';
  const biometrics: SystemBiometrics =
    raw.biometrics === 'faceid' ||
    raw.biometrics === 'fingerprint' ||
    raw.biometrics === 'both'
      ? raw.biometrics
      : 'none';
  const processor: SystemProcessor = SYSTEM_PROCESSOR_OPTIONS.some(
    (p) => p.id === raw.processor
  )
    ? raw.processor
    : 'Intel Core i7';
  return {
    id: typeof raw.id === 'string' ? raw.id : undefined,
    brand,
    osName,
    storage,
    color,
    inputMode,
    biometrics,
    processor,
    profileSetupComplete: Boolean(raw.profileSetupComplete),
    profileMode: raw.profileMode === 'new' ? 'new' : raw.profileMode === 'phone' ? 'phone' : undefined,
    profileName: typeof raw.profileName === 'string' ? raw.profileName : undefined,
    profileEmail: typeof raw.profileEmail === 'string' ? raw.profileEmail : undefined,
    profileIcloudEmail: typeof raw.profileIcloudEmail === 'string' ? raw.profileIcloudEmail : undefined,
  };
}

export function readActiveSystemSpec(): ComputerSystemSpec | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SYSTEM_STORAGE_KEY);
    if (!raw) return null;
    return normalizeComputerSystemSpec(JSON.parse(raw)) || null;
  } catch {
    return null;
  }
}

export function setActiveSystemSpec(spec: ComputerSystemSpec | null): void {
  if (!spec) {
    localStorage.removeItem(ACTIVE_SYSTEM_STORAGE_KEY);
  } else {
    localStorage.setItem(ACTIVE_SYSTEM_STORAGE_KEY, JSON.stringify(spec));
  }
  window.dispatchEvent(new Event(SYSTEM_UPDATED_EVENT));
}

export function readTaskbarApps(): string[] {
  try {
    const raw = localStorage.getItem(SYSTEM_TASKBAR_APPS_KEY);
    if (!raw) return DEFAULT_TASKBAR_APPS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((x) => typeof x === 'string');
    }
  } catch {}
  return DEFAULT_TASKBAR_APPS;
}

export function setTaskbarApps(apps: string[]): void {
  localStorage.setItem(SYSTEM_TASKBAR_APPS_KEY, JSON.stringify(apps));
  window.dispatchEvent(new Event(SYSTEM_UPDATED_EVENT));
}

export function readSystemWallpaper(sysId?: string): string {
  const suffix = activeSysSuffix(sysId);
  const perSys = localStorage.getItem(`${SYSTEM_WALLPAPER_KEY}_${suffix}`);
  if (perSys) return perSys;
  // Deterministic distinct scenic wallpaper fallback per system ID (never mirrors another system)
  let hash = 0;
  for (let i = 0; i < suffix.length; i += 1) {
    hash = (hash * 31 + suffix.charCodeAt(i)) >>> 0;
  }
  return COMPUTER_WALLPAPERS[hash % COMPUTER_WALLPAPERS.length].style;
}

export function setSystemWallpaper(style: string, sysId?: string): void {
  const suffix = activeSysSuffix(sysId);
  localStorage.setItem(`${SYSTEM_WALLPAPER_KEY}_${suffix}`, style);
  window.dispatchEvent(new Event(SYSTEM_UPDATED_EVENT));
}

export const SYSTEM_PASSWORD_KEY_PREFIX = 'computer_system_password_v1_';
export const SYSTEM_WINDOWS_STATE_PREFIX = 'computer_system_windows_v1_';

function activeSysSuffix(sysId?: string): string {
  if (sysId) return sysId;
  return readActiveSystemSpec()?.id || 'default';
}

export function readSystemPassword(sysId?: string): string {
  const key = `${SYSTEM_PASSWORD_KEY_PREFIX}${activeSysSuffix(sysId)}`;
  return localStorage.getItem(key) || '';
}

export function setSystemPassword(password: string, sysId?: string): void {
  const key = `${SYSTEM_PASSWORD_KEY_PREFIX}${activeSysSuffix(sysId)}`;
  if (!password) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, password);
  }
  window.dispatchEvent(new Event(SYSTEM_UPDATED_EVENT));
}

export function readSystemFaceIdEnabled(sysId?: string): boolean {
  const perSys = localStorage.getItem(`${SYSTEM_FACEID_ENABLED_KEY}_${activeSysSuffix(sysId)}`);
  if (perSys !== null) return perSys === 'true';
  return localStorage.getItem(SYSTEM_FACEID_ENABLED_KEY) === 'true';
}

export function setSystemFaceIdEnabled(enabled: boolean, sysId?: string): void {
  localStorage.setItem(`${SYSTEM_FACEID_ENABLED_KEY}_${activeSysSuffix(sysId)}`, String(enabled));
  localStorage.setItem(SYSTEM_FACEID_ENABLED_KEY, String(enabled));
  window.dispatchEvent(new Event(SYSTEM_UPDATED_EVENT));
}

export function readSystemFingerprintEnabled(sysId?: string): boolean {
  const perSys = localStorage.getItem(`${SYSTEM_FINGERPRINT_ENABLED_KEY}_${activeSysSuffix(sysId)}`);
  if (perSys !== null) return perSys === 'true';
  return localStorage.getItem(SYSTEM_FINGERPRINT_ENABLED_KEY) === 'true';
}

export function setSystemFingerprintEnabled(enabled: boolean, sysId?: string): void {
  localStorage.setItem(`${SYSTEM_FINGERPRINT_ENABLED_KEY}_${activeSysSuffix(sysId)}`, String(enabled));
  localStorage.setItem(SYSTEM_FINGERPRINT_ENABLED_KEY, String(enabled));
  window.dispatchEvent(new Event(SYSTEM_UPDATED_EVENT));
}

export function readSystemSavedWindows(sysId?: string): { openIds: string[]; activeId: string | null } {
  try {
    const raw = localStorage.getItem(`${SYSTEM_WINDOWS_STATE_PREFIX}${activeSysSuffix(sysId)}`);
    if (!raw) return { openIds: [], activeId: null };
    const parsed = JSON.parse(raw);
    const openIds = Array.isArray(parsed?.openIds)
      ? parsed.openIds.filter((x: unknown): x is string => typeof x === 'string')
      : [];
    const activeId = typeof parsed?.activeId === 'string' && openIds.includes(parsed.activeId)
      ? parsed.activeId
      : openIds.length > 0
        ? openIds[openIds.length - 1]
        : null;
    return { openIds, activeId };
  } catch {
    return { openIds: [], activeId: null };
  }
}

export function saveSystemWindowsState(
  openIds: string[],
  activeId: string | null,
  sysId?: string
): void {
  try {
    localStorage.setItem(
      `${SYSTEM_WINDOWS_STATE_PREFIX}${activeSysSuffix(sysId)}`,
      JSON.stringify({ openIds, activeId })
    );
  } catch {}
}

export function useComputerSystemState() {
  const [activeSystem, setActive] = useState<ComputerSystemSpec | null>(readActiveSystemSpec);
  const [taskbarApps, setTaskbar] = useState<string[]>(readTaskbarApps);
  const [systemWallpaper, setWallpaper] = useState<string>(() =>
    readSystemWallpaper(readActiveSystemSpec()?.id)
  );
  const [faceIdEnabled, setFaceId] = useState<boolean>(() =>
    readSystemFaceIdEnabled(readActiveSystemSpec()?.id)
  );
  const [fingerprintEnabled, setFingerprint] = useState<boolean>(() =>
    readSystemFingerprintEnabled(readActiveSystemSpec()?.id)
  );

  const sync = useCallback(() => {
    const sys = readActiveSystemSpec();
    setActive(sys);
    setTaskbar(readTaskbarApps());
    setWallpaper(readSystemWallpaper(sys?.id));
    setFaceId(readSystemFaceIdEnabled(sys?.id));
    setFingerprint(readSystemFingerprintEnabled(sys?.id));
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener(SYSTEM_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYSTEM_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [sync]);

  const toggleTaskbarApp = useCallback((appId: string) => {
    const current = readTaskbarApps();
    const next = current.includes(appId)
      ? current.filter((id) => id !== appId)
      : [...current, appId];
    setTaskbarApps(next);
  }, []);

  return {
    activeSystem,
    isSystemActive: Boolean(activeSystem),
    taskbarApps,
    toggleTaskbarApp,
    setTaskbarApps,
    systemWallpaper,
    setSystemWallpaper,
    faceIdEnabled,
    setSystemFaceIdEnabled,
    fingerprintEnabled,
    setSystemFingerprintEnabled,
  };
}
