import { getHeavyItem, removeHeavyItem, setHeavyItem } from './db';
import {
  POLANCO_INVENTORY_EVENT,
  POLANCO_INVENTORY_KEY,
  PolancoVehicle,
  USER_GARAGE_KEY,
  loadVehicleImagesFromDB,
  readPolancoInventory,
  readUserGarage,
  saveVehicleImagesToDB,
  writePolancoInventory,
} from './polanco';
import {
  SHOPIT_PENDING_TX_IDB_KEY,
  SHOPIT_PRODUCTS_IDB_KEY,
  SHOPIT_PRODUCTS_UPDATED_EVENT,
  ShopitProduct,
  ensureBaseDeviceInStorage,
  readShopitProductsFromIDB,
  saveShopitProductsToIDB,
} from './shopitDb';
import {
  ANDROID_SPECS_UPDATED_EVENT,
  AndroidCameraType,
  AndroidInterfaceType,
  DEFAULT_ANDROID_BATTERY_MAH,
  DEFAULT_ANDROID_CAMERA_TYPE,
  DEFAULT_ANDROID_INTERFACE_TYPE,
  DEFAULT_ANDROID_PHONE_NAME,
  DEVICE_MODEL_UPDATED_EVENT,
  DEVICE_NAME_CUSTOM_KEY,
  DEVICE_NAME_STORAGE_KEY,
  DEVICE_NAME_UPDATED_EVENT,
  DEVICE_STORAGE_UPDATED_EVENT,
  DeviceModel,
  DeviceStorageCapacity,
  PHONE_CHASSIS_COLOR_UPDATED_EVENT,
  PhoneChassisColor,
  formatDefaultDeviceName,
  formatDeviceModelLabel,
  getColorsForDeviceModel,
  isDeviceNameCustomized,
  isValidAndroidCameraType,
  isValidAndroidInterfaceType,
  readAndroidPhoneName,
  readDeviceModel,
  readDeviceStorage,
  readPhoneChassisColor,
  setAndroidBatteryMah,
  setAndroidCameraType,
  setAndroidHasSideFingerprint,
  setAndroidInterfaceType,
  setAndroidPhoneName,
  setDeviceModel,
  setDeviceName,
  setDeviceStorage,
  setFingerprintEnabled,
  setPhoneChassisColor,
  toDeviceModel,
} from './hardware';
import { pickNewDistinctWallpaper } from './wallpaper';

export const ICLOUD_ACCOUNTS_KEY = 'ios_icloud_accounts_v1';
export const ICLOUD_ACTIVE_ID_KEY = 'ios_icloud_active_id_v1';
export const ICLOUD_UPDATED_EVENT = 'ios_icloud_updated';

export const GLOBAL_SHOPIT_CATALOG_IDB_KEY = 'global_shared_shopit_catalog_v1';
export const GLOBAL_POLANCO_CATALOG_IDB_KEY = 'global_shared_polanco_catalog_v1';
export const GLOBAL_DEVICE_REGISTRY_KEY = 'global_physical_devices_v1';
export const DEVICE_ACCOUNTS_MAP_KEY = 'device_signed_in_accounts_v1';

export interface ICloudAccountProfile {
  id: string;
  icloudName: string;
  icloudEmail: string;
  mailEmail: string;
  mailName: string;
  hasAvatar: boolean;
  createdAt: number;
  lastActiveAt: number;
}

export interface ICloudDeviceSnapshot {
  accountId: string;
  savedAt: number;
  localStorageData: Record<string, string>;
  shopitProducts: ShopitProduct[];
  polancoVehicleImages: Record<string, string[]>;
  uploadedPhotos?: { id: string; name: string; dataUrl: string; addedAt: string }[];
  iosPhotos?: any;
  systemWallpaper?: string | null;
}

export interface SharedShopitCatalogEntry {
  product: ShopitProduct;
  sourceAccountId: string;
  sourceAccountName: string;
  archivedAt: number;
}

export interface SharedPolancoCatalogEntry {
  vehicle: PolancoVehicle;
  images: string[];
  sourceAccountId: string;
  sourceAccountName: string;
  archivedAt: number;
}

export interface ResettableAppGroup {
  id: string;
  name: string;
  category: string;
  description: string;
  prefixes: string[];
  exactKeys: string[];
}

// Keys that belong to the global iCloud manager itself and must NEVER be wiped by reset/switch
const SELECTIVE_RESET_LOCK_KEY = '__ios_selective_reset_in_progress';
const GLOBAL_RESERVED_LS_KEYS = new Set<string>([
  ICLOUD_ACCOUNTS_KEY,
  ICLOUD_ACTIVE_ID_KEY,
  GLOBAL_DEVICE_REGISTRY_KEY,
  DEVICE_ACCOUNTS_MAP_KEY,
  SELECTIVE_RESET_LOCK_KEY,
  'simulatedTimeOffset',
]);

// Core finance apps that stay permanently ticked, cannot be unticked during reset/activation,
// and stay live and consistent across ALL devices.
export const ALWAYS_KEPT_APP_IDS = ['monipay', 'polynational', 'btcgo', 'gobet'] as const;
export const ALWAYS_KEPT_APP_ID_SET = new Set<string>(ALWAYS_KEPT_APP_IDS);

export function isAlwaysKeptAppGroup(groupId: string): boolean {
  return ALWAYS_KEPT_APP_ID_SET.has(groupId);
}

export function withAlwaysKeptAppIds(ids: string[]): string[] {
  return Array.from(new Set([...ALWAYS_KEPT_APP_IDS, ...ids]));
}

export function isAlwaysKeptFinanceKey(k: string): boolean {
  if (k === 'polynationalBalance') return true;
  if (k === 'storage_inventory' || k.startsWith('storage_')) return true;
  return RESETTABLE_APP_GROUPS.some(
    (g) => ALWAYS_KEPT_APP_ID_SET.has(g.id) && keyMatchesAppGroup(k, g)
  );
}

// Core finance/store/inventory apps that stay anchored to the active phone's registration
// when signing into or switching between iCloud / Gmail accounts on the same phone.
export const PROTECTED_ON_CLOUD_SWITCH_GROUP_IDS = new Set<string>([
  'storage',
  'polanco',
  'shopit',
  'btcgo',
  'gobet',
  'polynational',
  'garage',
  'monipay',
  'wallpaper',
]);

const HARDWARE_PROTECTED_LS_KEYS = new Set<string>([
  'deviceModel',
  'actionButtonConfig',
  'cc_flashlight',
  'ios_phone_chassis_color',
  'ios_device_storage',
  'ios_device_name',
  'ios_device_name_custom',
  'ios_android_phone_name',
  'ios_android_camera_type',
  'ios_android_interface_type',
  'ios_android_battery_mah',
  'ios_android_has_side_fingerprint',
  'ios_fingerprint_enabled',
  'ios_fold_unfolded',
  'ios_fold_active_screen',
  'ios_fold_wallpaper_1',
  'ios_fold_wallpaper_2',
  'systemWallpaper',
  'ios_wallpaper',
  'polynationalBalance',
  'ios_pending_payment',
  'ios_passcode',
  'ios_faceid_enabled',
]);

function isGlobalReservedKey(k: string): boolean {
  if (GLOBAL_RESERVED_LS_KEYS.has(k)) return true;
  if (k === 'active_computer_system_v1' || k.startsWith('computer_system_') || k.startsWith('comp_')) {
    return true;
  }
  if (
    k === 'life_active_email' ||
    k === 'life_active_profile_v1' ||
    k === 'life_local_accounts_index_v1' ||
    k.startsWith('life_profile_avatar_') ||
    k === 'foodoraCheckoutSession' ||
    k.startsWith('foodora_') ||
    k.startsWith('kash_')
  ) {
    return true;
  }
  return false;
}

export function isProtectedOnCloudSwitchKey(k: string): boolean {
  if (isGlobalReservedKey(k)) return true;
  if (HARDWARE_PROTECTED_LS_KEYS.has(k)) return true;
  if (isAlwaysKeptFinanceKey(k)) return true;
  return RESETTABLE_APP_GROUPS.some(
    (g) => PROTECTED_ON_CLOUD_SWITCH_GROUP_IDS.has(g.id) && keyMatchesAppGroup(k, g)
  );
}

export function normalizeAccountEmail(email?: string | null): string {
  return (email || '').trim().toLowerCase();
}

export const RESETTABLE_APP_GROUPS: ResettableAppGroup[] = [
  {
    id: 'wallpaper',
    name: 'Active Wallpaper',
    category: 'Display',
    description: 'Current Home & Lock Screen wallpaper image or gradient',
    prefixes: ['systemWallpaper', 'ios_wallpaper'],
    exactKeys: ['systemWallpaper', 'ios_wallpaper'],
  },
  {
    id: 'monipay',
    name: 'MoniPay',
    category: 'Finance',
    description: 'Balance, cards, account number & transaction receipts',
    prefixes: ['monipay_'],
    exactKeys: [],
  },
  {
    id: 'polynational',
    name: 'Polynational',
    category: 'Finance',
    description: 'Global USD/GBP/EUR wallets & transfer history',
    prefixes: ['polynational_'],
    exactKeys: ['polynationalBalance'],
  },
  {
    id: 'ferizon',
    name: 'Ferizon Bank',
    category: 'Finance',
    description: 'Ferizon account & card balances',
    prefixes: ['ferizon_'],
    exactKeys: [],
  },
  {
    id: 'btcgo',
    name: 'BTCgo',
    category: 'Finance',
    description: 'Crypto wallets, portfolio & trade history',
    prefixes: ['btcgo_'],
    exactKeys: [],
  },
  {
    id: 'gobet',
    name: 'Gobet',
    category: 'Gaming',
    description: 'Aviator balance, deposits, withdrawals & bet history',
    prefixes: ['gobet_'],
    exactKeys: [],
  },
  {
    id: 'shopit',
    name: 'Shopit',
    category: 'Shopping',
    description: 'Storefront catalog, cart & orders',
    prefixes: ['shopit_'],
    exactKeys: [],
  },
  {
    id: 'storage',
    name: 'Storage',
    category: 'Shopping',
    description: 'Purchased items inventory & storage unit',
    prefixes: ['storage_'],
    exactKeys: [],
  },
  {
    id: 'polanco',
    name: 'Polanco Motors',
    category: 'Automotive',
    description: 'Dealership showroom vehicles & custom listings',
    prefixes: ['polanco'],
    exactKeys: [POLANCO_INVENTORY_KEY],
  },
  {
    id: 'garage',
    name: 'The Garage',
    category: 'Automotive',
    description: 'Purchased vehicles, fuel levels & driving logs',
    prefixes: ['garage_', 'userGarage'],
    exactKeys: [USER_GARAGE_KEY],
  },
  {
    id: 'lifestyle',
    name: 'Lifestyle',
    category: 'Luxury',
    description: 'Properties, jets, yachts & VIP memberships',
    prefixes: ['lifestyle_', 'real_estate_', 'president_'],
    exactKeys: [],
  },
  {
    id: 'cardcosmic',
    name: 'Card Cosmic',
    category: 'Finance',
    description: 'Gift card trades & payouts',
    prefixes: ['cardcosmic_'],
    exactKeys: [],
  },
  {
    id: 'shopwithscrip',
    name: 'ShopWithScrip',
    category: 'Shopping',
    description: 'Gift card accounts & delivered e-codes',
    prefixes: ['shopwithscrip_'],
    exactKeys: [],
  },
  {
    id: 'facebook',
    name: 'Facebook',
    category: 'Social',
    description: 'Profiles, Pages, posts, friends & Messenger',
    prefixes: ['fb', 'facebook_'],
    exactKeys: ['fbAccounts', 'fbActiveAccountId', 'fbPendingSignup', 'fbTheme', 'fbUserPosts', 'fbMessengerChats'],
  },
  {
    id: 'metabusiness',
    name: 'Meta Business Suite',
    category: 'Social',
    description: 'Ad funds, boosted ads, linked card & ad inbox',
    prefixes: ['meta_suite_'],
    exactKeys: [],
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    category: 'Social',
    description: 'Chats, contacts & statuses',
    prefixes: ['whatsapp_', 'wa_'],
    exactKeys: [],
  },
  {
    id: 'x',
    name: 'X',
    category: 'Social',
    description: 'X accounts, posts, ads & DMs',
    prefixes: ['x_', 'twitter_'],
    exactKeys: [],
  },
  {
    id: 'netflix',
    name: 'Netflix',
    category: 'Entertainment',
    description: 'Subscriptions, watchlist & downloads',
    prefixes: ['netflix_'],
    exactKeys: [],
  },
  {
    id: 'vpn',
    name: 'VPN',
    category: 'Utilities',
    description: 'VPN plan, active location & servers',
    prefixes: ['vpn_'],
    exactKeys: ['activeVpnCountry', 'vpnActive'],
  },
  {
    id: 'safari',
    name: 'Safari & Web Sites',
    category: 'Web',
    description: 'Everythingfb.com, Logs.com, tools.com & browser history',
    prefixes: ['safari_', 'everythingfb_', 'logs_marketplace_', 'logs_', 'tools_com_'],
    exactKeys: [],
  },
  {
    id: 'mail',
    name: 'Mail',
    category: 'Communication',
    description: 'Inbox messages & folders',
    prefixes: ['ios_mails'],
    exactKeys: ['ios_mails', 'mail_options_state', 'mail_user_theme'],
  },
  {
    id: 'messages',
    name: 'Messages',
    category: 'Communication',
    description: 'iMessage conversations',
    prefixes: ['ios_chats', 'imessage_'],
    exactKeys: ['ios_chats'],
  },
  {
    id: 'productivity',
    name: 'Notes, Reminders & Calendar',
    category: 'Productivity',
    description: 'Notes, tasks & calendar events',
    prefixes: ['ios_notes', 'ios_reminders', 'ios_events'],
    exactKeys: ['ios_notes', 'ios_reminders', 'ios_events'],
  },
  {
    id: 'photos',
    name: 'Photos & Camera',
    category: 'Media',
    description: 'Camera roll & saved photos',
    prefixes: ['ios_photos', 'camera_'],
    exactKeys: ['ios_photos'],
  },
  {
    id: 'music',
    name: 'Music',
    category: 'Media',
    description: 'Saved songs & playlists',
    prefixes: ['ios_songs'],
    exactKeys: ['ios_songs'],
  },
];

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const clean = fullName.trim().replace(/\s+/g, ' ');
  if (!clean) return { firstName: 'iPhone', lastName: 'User' };
  const parts = clean.split(' ');
  const firstName = parts[0] || 'iPhone';
  const lastName = parts.slice(1).join(' ') || '';
  return { firstName, lastName };
}

export function readICloudAccounts(): ICloudAccountProfile[] {
  try {
    const raw = localStorage.getItem(ICLOUD_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeICloudAccounts(accounts: ICloudAccountProfile[]): void {
  try {
    localStorage.setItem(ICLOUD_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));
}

export function getActiveICloudAccountId(): string | null {
  try {
    return localStorage.getItem(ICLOUD_ACTIVE_ID_KEY) || null;
  } catch {
    return null;
  }
}

export function findICloudAccountByEmail(email?: string | null): ICloudAccountProfile | null {
  const norm = normalizeAccountEmail(email);
  if (!norm) return null;
  const accounts = readICloudAccounts();
  return (
    accounts.find(
      (a) =>
        normalizeAccountEmail(a.icloudEmail) === norm ||
        normalizeAccountEmail(a.mailEmail) === norm
    ) || null
  );
}

export function readGlobalDeviceRegistry(): any[] {
  try {
    const raw = localStorage.getItem(GLOBAL_DEVICE_REGISTRY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => isUsableStorageDevice(x) && x.id) : [];
  } catch {
    return [];
  }
}

export function writeGlobalDeviceRegistry(devices: any[]): void {
  const clean = devices.filter((x) => isUsableStorageDevice(x) && x.id);
  try {
    localStorage.setItem(GLOBAL_DEVICE_REGISTRY_KEY, JSON.stringify(clean));
  } catch {
    // ignore quota error
  }
  void setHeavyItem(GLOBAL_DEVICE_REGISTRY_KEY, clean).catch(() => {});
}

export function reconcileDevicesWithGlobalRegistry(
  inventory: any[],
  activeDeviceId?: string | null
): { list: any[]; changed: boolean } {
  const safeInv = Array.isArray(inventory) ? inventory.filter((x) => x && typeof x === 'object') : [];
  const registry = readGlobalDeviceRegistry();
  const nonDevices = safeInv.filter((it) => !isUsableStorageDevice(it));
  const mapById = new Map<string, any>();

  for (const reg of registry) {
    mapById.set(reg.id, { ...reg });
  }

  let changed = false;
  for (const d of safeInv) {
    if (!isUsableStorageDevice(d) || !d.id) continue;
    const prev = mapById.get(d.id);
    const stickyActivated = Boolean(prev?.hasBeenActivated || d.hasBeenActivated);
    const stickyAccountId = d.activatedAccountId || prev?.activatedAccountId;
    if (prev?.hasBeenActivated && !d.hasBeenActivated) changed = true;
    if (prev?.activatedAccountId && !d.activatedAccountId) changed = true;
    mapById.set(d.id, {
      ...(prev || {}),
      ...d,
      hasBeenActivated: stickyActivated,
      ...(stickyAccountId ? { activatedAccountId: stickyAccountId } : {}),
    });
  }

  // Ensure any registered device from the global registry isn't silently dropped from Storage
  const existingIds = new Set(safeInv.filter((x) => isUsableStorageDevice(x)).map((x) => x.id));
  for (const reg of registry) {
    if (!existingIds.has(reg.id) && reg.hasBeenActivated) {
      changed = true;
    }
  }

  const effectiveActiveId =
    activeDeviceId ||
    safeInv.find((d) => isUsableStorageDevice(d) && d.isCurrentDevice)?.id ||
    registry.find((d) => d.isCurrentDevice)?.id ||
    null;

  const mergedDevices = Array.from(mapById.values()).map((d) => ({
    ...d,
    isCurrentDevice: effectiveActiveId ? d.id === effectiveActiveId : Boolean(d.isCurrentDevice),
  }));

  // Persist sticky union back to global registry if we discovered new devices or activation flags
  if (mergedDevices.length > 0) {
    const regSnapshot = registry.map((r) => `${r.id}:${r.hasBeenActivated ? 1 : 0}:${r.activatedAccountId || ''}:${r.isCurrentDevice ? 1 : 0}`).sort().join('|');
    const nextSnapshot = mergedDevices.map((r) => `${r.id}:${r.hasBeenActivated ? 1 : 0}:${r.activatedAccountId || ''}:${r.isCurrentDevice ? 1 : 0}`).sort().join('|');
    if (regSnapshot !== nextSnapshot) {
      writeGlobalDeviceRegistry(mergedDevices);
    }
  }

  return { list: [...mergedDevices, ...nonDevices], changed };
}

export function getCurrentDeviceId(): string | null {
  const inv = readStorageInventoryLS();
  const current = inv.find((d) => isUsableStorageDevice(d) && d.isCurrentDevice);
  if (current?.id) return current.id;
  const regCurrent = readGlobalDeviceRegistry().find((d) => d.isCurrentDevice);
  return regCurrent?.id || null;
}

export function readDeviceAccountsMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(DEVICE_ACCOUNTS_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, string[]> = {};
    for (const [devId, ids] of Object.entries(parsed)) {
      if (Array.isArray(ids)) {
        result[devId] = ids.filter((x): x is string => typeof x === 'string' && x.length > 0);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function writeDeviceAccountsMap(map: Record<string, string[]>): void {
  try {
    localStorage.setItem(DEVICE_ACCOUNTS_MAP_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function addAccountToCurrentDevice(accountId: string, deviceIdOverride?: string | null): void {
  if (!accountId) return;
  const devId = deviceIdOverride || getCurrentDeviceId() || 'default_device';
  const map = readDeviceAccountsMap();
  const existing = Array.isArray(map[devId]) ? map[devId] : [];
  if (!existing.includes(accountId)) {
    map[devId] = [accountId, ...existing];
    writeDeviceAccountsMap(map);
  }
}

export function getAccountsForCurrentDevice(): ICloudAccountProfile[] {
  const allAccounts = readICloudAccounts();
  const activeId = getActiveICloudAccountId();
  const devId = getCurrentDeviceId();
  if (!devId) return allAccounts;

  const map = readDeviceAccountsMap();
  const devAccountIds = map[devId];
  if (!devAccountIds || devAccountIds.length === 0) {
    // Seed this device with only its currently active account (never dump every other phone's accounts)
    if (activeId) {
      addAccountToCurrentDevice(activeId, devId);
      const found = allAccounts.find((a) => a.id === activeId);
      return found ? [found] : [];
    }
    return [];
  }

  const allowedSet = new Set(devAccountIds);
  if (activeId) allowedSet.add(activeId);
  return allAccounts.filter((a) => allowedSet.has(a.id));
}

export function isUsableStorageDevice(item: any): boolean {
  return Boolean(
    item &&
      typeof item === 'object' &&
      item.category === 'Electronics' &&
      item.electronicsSubType === 'device' &&
      item.deviceUsability === 'usable'
  );
}

export function readStorageInventoryLS(): any[] {
  try {
    const raw = localStorage.getItem('storage_inventory');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x === 'object') : [];
  } catch {
    return [];
  }
}

export function writeStorageInventorySynced(inv: any[]): void {
  const { list: reconciled } = reconcileDevicesWithGlobalRegistry(inv);
  try {
    localStorage.setItem('storage_inventory', JSON.stringify(reconciled));
  } catch {
    // ignore quota error
  }
  void setHeavyItem('storage_inventory', reconciled).catch(() => {});
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('storage_inventory_updated'));
  }
}

export function ensureBaseDeviceSeededInStorage(accountId?: string | null): any[] {
  const current = readStorageInventoryLS();
  const { list: withReg, changed: regChanged } = reconcileDevicesWithGlobalRegistry(current);
  const { list, changed } = ensureBaseDeviceInStorage(
    withReg,
    accountId ?? getActiveICloudAccountId()
  );
  if (changed || regChanged) {
    writeStorageInventorySynced(list);
  }
  return list;
}

export function ensureInitialICloudAccount(): ICloudAccountProfile {
  const existing = readICloudAccounts();
  const activeId = getActiveICloudAccountId();
  if (existing.length > 0) {
    const found = existing.find((a) => a.id === activeId) || existing[0];
    if (found.id !== activeId) {
      localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, found.id);
    }
    if (!localStorage.getItem(DEVICE_NAME_STORAGE_KEY)) {
      const { firstName } = splitFullName(found.icloudName || found.mailName);
      setDeviceName(formatDefaultDeviceName(firstName, readDeviceModel()), false);
    }
    ensureBaseDeviceSeededInStorage(found.id);
    return found;
  }

  const fn = (localStorage.getItem('ios_firstName') || 'Edward').trim();
  const ln = (localStorage.getItem('ios_lastName') || 'Azubuike').trim();
  const fullName = `${fn} ${ln}`.trim() || 'Edward Azubuike';
  const mailEmail = (localStorage.getItem('mail_user_email') || 'princeetim37@gmail.com').trim();
  const mailName = (localStorage.getItem('mail_user_name') || fullName).trim();
  const isAndroidInitial = readDeviceModel() === 'android';
  const icloudHandle = (fn || 'user').toLowerCase().replace(/[^a-z0-9]/g, '') || 'user';
  const initial: ICloudAccountProfile = {
    id: `icloud_primary_${Date.now()}`,
    icloudName: fullName,
    icloudEmail: isAndroidInitial ? mailEmail : `${icloudHandle}@icloud.com`,
    mailEmail,
    mailName,
    hasAvatar: false,
    createdAt: Date.now(),
    lastActiveAt: Date.now(),
  };

  writeICloudAccounts([initial]);
  localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, initial.id);
  if (!localStorage.getItem(DEVICE_NAME_STORAGE_KEY)) {
    setDeviceName(formatDefaultDeviceName(fn, readDeviceModel()), false);
  }
  ensureBaseDeviceSeededInStorage(initial.id);
  return initial;
}

export function getActiveICloudAccount(): ICloudAccountProfile {
  return ensureInitialICloudAccount();
}

export async function saveICloudAvatar(accountId: string, dataUrl: string): Promise<void> {
  await setHeavyItem(`icloud_avatar_${accountId}`, dataUrl);
  const accounts = readICloudAccounts().map((a) =>
    a.id === accountId ? { ...a, hasAvatar: true } : a
  );
  writeICloudAccounts(accounts);
}

export async function getICloudAvatar(accountId: string): Promise<string | null> {
  if (!accountId) return null;
  return getHeavyItem<string>(`icloud_avatar_${accountId}`);
}

export function updateICloudProfileMetadata(
  accountId: string,
  updates: Partial<Pick<ICloudAccountProfile, 'icloudName' | 'icloudEmail' | 'mailEmail' | 'mailName' | 'hasAvatar'>>
): ICloudAccountProfile | null {
  const accounts = readICloudAccounts();
  let updatedAccount: ICloudAccountProfile | null = null;
  const next = accounts.map((a) => {
    if (a.id !== accountId) return a;
    updatedAccount = { ...a, ...updates, lastActiveAt: Date.now() };
    return updatedAccount;
  });
  if (!updatedAccount) return null;
  writeICloudAccounts(next);

  if (getActiveICloudAccountId() === accountId) {
    applyProfileIdentityToDevice(updatedAccount);
  }
  return updatedAccount;
}

export function applyProfileIdentityToDevice(
  profile: ICloudAccountProfile,
  options?: { forceResetDeviceName?: boolean; modelOverride?: DeviceModel }
): void {
  const { firstName, lastName } = splitFullName(profile.icloudName || profile.mailName);
  const modelForName = options?.modelOverride ?? readDeviceModel();
  const autoDeviceName = formatDefaultDeviceName(firstName, modelForName);

  try {
    localStorage.setItem('ios_firstName', firstName);
    localStorage.setItem('ios_lastName', lastName);
    localStorage.setItem('mail_user_email', profile.mailEmail);
    localStorage.setItem('mail_user_name', profile.mailName || profile.icloudName);

    const isCustom = localStorage.getItem(DEVICE_NAME_CUSTOM_KEY) === 'true';
    const existingName = localStorage.getItem(DEVICE_NAME_STORAGE_KEY);
    if (options?.forceResetDeviceName || !isCustom || !existingName || !existingName.trim()) {
      localStorage.setItem(DEVICE_NAME_STORAGE_KEY, autoDeviceName);
      if (options?.forceResetDeviceName) {
        localStorage.removeItem(DEVICE_NAME_CUSTOM_KEY);
      }
      window.dispatchEvent(
        new CustomEvent(DEVICE_NAME_UPDATED_EVENT, { detail: { name: autoDeviceName } })
      );
    }
  } catch {
    // ignore
  }
  window.dispatchEvent(
    new CustomEvent('monipay_profile_updated', {
      detail: { firstName, lastName },
    })
  );
  window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));
}

// =========================================================================
// GLOBAL CROSS-ICLOUD CATALOG REGISTRY (SHOPIT & POLANCO MOTORS)
// Preserves items even if they were already purchased in another iCloud!
// =========================================================================

export async function readGlobalShopitCatalog(): Promise<SharedShopitCatalogEntry[]> {
  const stored = await getHeavyItem<SharedShopitCatalogEntry[]>(GLOBAL_SHOPIT_CATALOG_IDB_KEY);
  return Array.isArray(stored) ? stored.filter((e) => e && e.product && e.product.id) : [];
}

export async function archiveShopitProductToGlobalCatalog(
  product: ShopitProduct,
  accountOverride?: { id: string; name: string }
): Promise<void> {
  if (!product || !product.id || !product.name) return;
  const active = accountOverride || (() => {
    const acc = getActiveICloudAccount();
    return { id: acc.id, name: acc.icloudName };
  })();

  const restoredUnits = Math.max(10, Number(product.units || product.stock || 10));
  const cleanProduct: ShopitProduct = {
    ...product,
    units: restoredUnits,
    stock: restoredUnits,
  };

  const existing = await readGlobalShopitCatalog();
  const idx = existing.findIndex(
    (e) => e.product.id === cleanProduct.id && e.sourceAccountId === active.id
  );
  const entry: SharedShopitCatalogEntry = {
    product: cleanProduct,
    sourceAccountId: active.id,
    sourceAccountName: active.name,
    archivedAt: Date.now(),
  };

  const next =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? entry : item))
      : [entry, ...existing];
  await setHeavyItem(GLOBAL_SHOPIT_CATALOG_IDB_KEY, next.slice(0, 250));
}

export async function readGlobalPolancoCatalog(): Promise<SharedPolancoCatalogEntry[]> {
  const stored = await getHeavyItem<SharedPolancoCatalogEntry[]>(GLOBAL_POLANCO_CATALOG_IDB_KEY);
  return Array.isArray(stored) ? stored.filter((e) => e && e.vehicle && e.vehicle.id) : [];
}

export async function archivePolancoVehicleToGlobalCatalog(
  vehicle: PolancoVehicle,
  imagesOverride?: string[],
  accountOverride?: { id: string; name: string }
): Promise<void> {
  if (!vehicle || !vehicle.id || !vehicle.name) return;
  const active = accountOverride || (() => {
    const acc = getActiveICloudAccount();
    return { id: acc.id, name: acc.icloudName };
  })();

  const images =
    imagesOverride && imagesOverride.length > 0
      ? imagesOverride
      : await loadVehicleImagesFromDB(vehicle.id, vehicle.imageIds);

  const existing = await readGlobalPolancoCatalog();
  const idx = existing.findIndex(
    (e) => e.vehicle.id === vehicle.id && e.sourceAccountId === active.id
  );
  const entry: SharedPolancoCatalogEntry = {
    vehicle: {
      id: vehicle.id,
      name: vehicle.name,
      carType: vehicle.carType,
      condition: vehicle.condition,
      country: vehicle.country || 'Nigeria',
      description: vehicle.description,
      price: vehicle.price,
      imageCount: images.length || vehicle.imageCount || (vehicle.imageIds?.length ?? 0),
      imageIds: vehicle.imageIds || [],
      createdAt: vehicle.createdAt || Date.now(),
    },
    images,
    sourceAccountId: active.id,
    sourceAccountName: active.name,
    archivedAt: Date.now(),
  };

  const next =
    idx >= 0
      ? existing.map((item, i) => (i === idx ? entry : item))
      : [entry, ...existing];
  await setHeavyItem(GLOBAL_POLANCO_CATALOG_IDB_KEY, next.slice(0, 200));
}

/**
 * Harvests all Shopit items (including purchased items sitting in Storage!) and all
 * Polanco Motors vehicles (including purchased cars sitting in The Garage!) from the
 * active iCloud account into the global cross-iCloud catalog pool as unpurchased items.
 */
export async function harvestCurrentAccountCatalogsToGlobal(): Promise<void> {
  const active = getActiveICloudAccount();
  const accMeta = { id: active.id, name: active.icloudName };

  // 1. Harvest active Shopit storefront products
  try {
    const shopitProducts = await readShopitProductsFromIDB();
    for (const prod of shopitProducts) {
      await archiveShopitProductToGlobalCatalog(prod, accMeta);
    }
  } catch {
    // ignore
  }

  // 2. Harvest previously purchased Shopit items from Storage inventory so they remain available unpurchased!
  try {
    const invRaw = localStorage.getItem('storage_inventory');
    if (invRaw) {
      const parsed = JSON.parse(invRaw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (!item || typeof item !== 'object' || !item.name) continue;
          const imgList = Array.isArray(item.images)
            ? item.images.filter((s: unknown) => typeof s === 'string' && s.length > 0)
            : typeof item.image === 'string' && item.image
              ? [item.image]
              : [];
          if (imgList.length === 0) continue;
          const usdPrice =
            typeof item.usdPrice === 'number'
              ? item.usdPrice
              : typeof item.purchasePrice === 'number'
                ? item.purchaseCurrency === 'NGN'
                  ? Math.round((item.purchasePrice / 1500) * 100) / 100
                  : item.purchasePrice
                : 0;
          const prodId = String(item.productId || item.originalProductId || `bought_${item.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`);
          const reconstructed: ShopitProduct = {
            id: prodId,
            name: String(item.name),
            usdPrice,
            price: usdPrice * 1500,
            category: String(item.category || 'Collectibles'),
            units: 10,
            stock: 10,
            image: imgList[0],
            images: imgList,
            description: String(item.description || ''),
            rating: Number(item.rating) || 4.8,
            createdAt: Date.now(),
          };
          await archiveShopitProductToGlobalCatalog(reconstructed, accMeta);
        }
      }
    }
  } catch {
    // ignore
  }

  // 3. Harvest active Polanco Motors showroom vehicles
  try {
    const polancoInv = readPolancoInventory();
    for (const v of polancoInv) {
      await archivePolancoVehicleToGlobalCatalog(v, undefined, accMeta);
    }
  } catch {
    // ignore
  }

  // 4. Harvest previously purchased Polanco vehicles from The Garage so they appear UNPURCHASED in other iClouds!
  try {
    const garageCars = readUserGarage();
    for (const g of garageCars) {
      if (!g || !g.name) continue;
      const sourceVehId = g.id;
      const imgs = await loadVehicleImagesFromDB(sourceVehId, g.imageIds);
      const asShowroomCar: PolancoVehicle = {
        id: sourceVehId,
        name: g.name,
        carType: g.carType || 'SUV',
        condition: g.condition || 'Brand New',
        country: g.country || (g.breakdown?.isForeign ? 'Abroad' : 'Nigeria'),
        description: g.description || `${g.name} — luxury dealership vehicle.`,
        price: Number(g.price) || 0,
        imageCount: imgs.length || g.imageCount || (g.imageIds?.length ?? 0),
        imageIds: g.imageIds || [],
        createdAt: g.purchasedAt || Date.now(),
      };
      await archivePolancoVehicleToGlobalCatalog(asShowroomCar, imgs, accMeta);
    }
  } catch {
    // ignore
  }
}

export interface AvailableAppCatalogUpdates {
  shopit: SharedShopitCatalogEntry[];
  polanco: SharedPolancoCatalogEntry[];
  sourceAccounts: Array<{ id: string; name: string }>;
}

/**
 * Computes which Shopit items & Polanco Motors vehicles exist in OTHER iCloud accounts
 * (or were purchased in another account) and can be loaded into the current iCloud account
 * via App Store -> Updates.
 */
export async function getAvailableAppStoreCatalogUpdates(
  filterSourceAccountId: string = 'all'
): Promise<AvailableAppCatalogUpdates> {
  // Ensure current account's data is harvested first too
  await harvestCurrentAccountCatalogsToGlobal();

  const active = getActiveICloudAccount();
  const [globalShopit, globalPolanco, currentShopit] = await Promise.all([
    readGlobalShopitCatalog(),
    readGlobalPolancoCatalog(),
    readShopitProductsFromIDB(),
  ]);
  const currentPolanco = readPolancoInventory();

  const currentShopitNames = new Set(
    currentShopit.map((p) => `${p.id}|${p.name.trim().toLowerCase()}`)
  );
  const currentShopitIds = new Set(currentShopit.map((p) => p.id));
  const currentShopitOnlyNames = new Set(currentShopit.map((p) => p.name.trim().toLowerCase()));

  const currentPolancoIds = new Set(currentPolanco.map((v) => v.id));
  const currentPolancoNames = new Set(currentPolanco.map((v) => v.name.trim().toLowerCase()));

  const sourceAccMap = new Map<string, string>();
  const allAccounts = readICloudAccounts();
  for (const a of allAccounts) {
    if (a.id !== active.id) sourceAccMap.set(a.id, a.icloudName);
  }
  for (const s of globalShopit) {
    if (s.sourceAccountId !== active.id) sourceAccMap.set(s.sourceAccountId, s.sourceAccountName);
  }
  for (const p of globalPolanco) {
    if (p.sourceAccountId !== active.id) sourceAccMap.set(p.sourceAccountId, p.sourceAccountName);
  }

  const seenShopit = new Set<string>();
  const shopitUpdates: SharedShopitCatalogEntry[] = [];
  for (const entry of globalShopit) {
    if (entry.sourceAccountId === active.id) continue;
    if (filterSourceAccountId !== 'all' && entry.sourceAccountId !== filterSourceAccountId) continue;
    const nameKey = entry.product.name.trim().toLowerCase();
    if (
      currentShopitIds.has(entry.product.id) ||
      currentShopitOnlyNames.has(nameKey) ||
      currentShopitNames.has(`${entry.product.id}|${nameKey}`) ||
      seenShopit.has(nameKey)
    ) {
      continue;
    }
    seenShopit.add(nameKey);
    shopitUpdates.push(entry);
  }

  const seenPolanco = new Set<string>();
  const polancoUpdates: SharedPolancoCatalogEntry[] = [];
  for (const entry of globalPolanco) {
    if (entry.sourceAccountId === active.id) continue;
    if (filterSourceAccountId !== 'all' && entry.sourceAccountId !== filterSourceAccountId) continue;
    const nameKey = entry.vehicle.name.trim().toLowerCase();
    if (
      currentPolancoIds.has(entry.vehicle.id) ||
      currentPolancoNames.has(nameKey) ||
      seenPolanco.has(nameKey)
    ) {
      continue;
    }
    seenPolanco.add(nameKey);
    polancoUpdates.push(entry);
  }

  return {
    shopit: shopitUpdates,
    polanco: polancoUpdates,
    sourceAccounts: Array.from(sourceAccMap.entries()).map(([id, name]) => ({ id, name })),
  };
}

/**
 * Loads Shopit catalog items from other iCloud accounts into the current iCloud account
 * as completely UNPURCHASED, full-stock items!
 */
export async function applyShopitCatalogUpdate(
  filterSourceAccountId: string = 'all'
): Promise<number> {
  const updates = await getAvailableAppStoreCatalogUpdates(filterSourceAccountId);
  if (updates.shopit.length === 0) return 0;

  const existing = await readShopitProductsFromIDB();
  const imported: ShopitProduct[] = updates.shopit.map((entry) => ({
    ...entry.product,
    units: Math.max(10, Number(entry.product.units || entry.product.stock || 10)),
    stock: Math.max(10, Number(entry.product.stock || entry.product.units || 10)),
    createdAt: Date.now(),
  }));

  await saveShopitProductsToIDB([...imported, ...existing]);
  window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
  return imported.length;
}

/**
 * Loads Polanco Motors vehicles from other iCloud accounts into the current iCloud account's
 * dealership showroom as UNPURCHASED available cars (restoring all photos into IndexedDB)!
 */
export async function applyPolancoCatalogUpdate(
  filterSourceAccountId: string = 'all'
): Promise<number> {
  const updates = await getAvailableAppStoreCatalogUpdates(filterSourceAccountId);
  if (updates.polanco.length === 0) return 0;

  const existing = readPolancoInventory();
  const imported: PolancoVehicle[] = [];

  for (const entry of updates.polanco) {
    let imageIds = entry.vehicle.imageIds || [];
    if (entry.images && entry.images.length > 0) {
      imageIds = await saveVehicleImagesToDB(entry.vehicle.id, entry.images);
    }
    imported.push({
      ...entry.vehicle,
      imageIds,
      imageCount: imageIds.length || entry.vehicle.imageCount || 0,
      createdAt: Date.now(),
    });
  }

  writePolancoInventory([...imported, ...existing]);
  window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
  return imported.length;
}

// =========================================================================
// PER-ICLOUD SNAPSHOT SAVE / RESTORE & SELECTIVE RESET ENGINE
// =========================================================================

export async function saveCurrentICloudSnapshot(forceAllow = false): Promise<void> {
  // Never overwrite the outgoing phone's snapshot with partial post-wipe data during selective reset
  if (!forceAllow && localStorage.getItem(SELECTIVE_RESET_LOCK_KEY) === 'true') {
    return;
  }
  const active = getActiveICloudAccount();
  await harvestCurrentAccountCatalogsToGlobal();

  const localStorageData: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || isGlobalReservedKey(k)) continue;
    const v = localStorage.getItem(k);
    if (v !== null) localStorageData[k] = v;
  }

  const shopitProducts = await readShopitProductsFromIDB();
  const polancoVehicleImages: Record<string, string[]> = {};
  const inv = readPolancoInventory();
  const garage = readUserGarage();
  const imageTargets: Array<{ id: string; imageIds?: string[] }> = [];
  const seenImageIds = new Set<string>();
  for (const v of inv) {
    if (!seenImageIds.has(v.id)) {
      seenImageIds.add(v.id);
      imageTargets.push({ id: v.id, imageIds: v.imageIds });
    }
  }
  for (const g of garage) {
    if (!seenImageIds.has(g.id)) {
      seenImageIds.add(g.id);
      imageTargets.push({ id: g.id, imageIds: g.imageIds });
    }
  }
  await Promise.all(
    imageTargets.map(async (target) => {
      const imgs = await loadVehicleImagesFromDB(target.id, target.imageIds);
      if (imgs.length > 0) polancoVehicleImages[target.id] = imgs;
    })
  );

  const uploadedPhotos =
    (await getHeavyItem<{ id: string; name: string; dataUrl: string; addedAt: string }[]>('ios_uploaded_photos')) || undefined;
  const iosPhotos = (await getHeavyItem<any>('ios_photos')) ?? undefined;
  const systemWallpaper =
    (await getHeavyItem<string>('systemWallpaper')) ||
    localStorage.getItem('systemWallpaper') ||
    null;

  const snapshot: ICloudDeviceSnapshot = {
    accountId: active.id,
    savedAt: Date.now(),
    localStorageData,
    shopitProducts,
    polancoVehicleImages,
    uploadedPhotos,
    iosPhotos,
    systemWallpaper,
  };

  await setHeavyItem(`icloud_snapshot_${active.id}`, snapshot);
  const currentDev = readStorageInventoryLS().find((d) => isUsableStorageDevice(d) && d.isCurrentDevice);
  if (currentDev?.id) {
    await setHeavyItem(`device_snapshot_${currentDev.id}`, snapshot);
  }
}

/**
 * Identifies Apple-branded system welcome emails that must not appear on Android devices.
 */
export function isAppleWelcomeEmail(mail: {
  sender?: string;
  subject?: string;
  body?: string;
}): boolean {
  const sender = (mail.sender || '').trim().toLowerCase();
  const subject = (mail.subject || '').trim().toLowerCase();
  if (sender === 'apple icloud' || sender === 'apple newsroom') return true;
  if (subject.startsWith('welcome to icloud')) return true;
  if (subject.startsWith('welcome to your iphone')) return true;
  return false;
}

export function buildAndroidGmailWelcomeEmail(params: {
  name?: string;
  email?: string;
  phoneLabel?: string;
  timestamp?: number;
}) {
  const ts = params.timestamp ?? Date.now();
  const cleanName = (params.name || '').trim() || 'User';
  const cleanEmail = (params.email || '').trim() || 'user@gmail.com';
  const phoneLabel = (params.phoneLabel || '').trim() || readAndroidPhoneName();
  return {
    id: `mail_welcome_gmail_${ts}`,
    sender: 'Gmail',
    subject: `Welcome to Gmail, ${cleanName}`,
    preview: `Your ${phoneLabel} is now configured with ${cleanEmail}.`,
    body: `Hi ${cleanName},\n\nWelcome to Gmail! Your Google Account (${cleanEmail}) is now active on your ${phoneLabel}.\n\nYou can add or switch Google accounts anytime in Settings or sync Shopit and Polanco Motors catalogs from Play Store > Updates.\n\nGmail Team`,
    time: 'Just now',
    read: false,
  };
}

/**
 * Removes Apple/iCloud welcome messages on Android and ensures a Welcome to Gmail email is present.
 */
export function sanitizeMailsForDevice<T extends { id: string; sender?: string; subject?: string; body?: string }>(
  mails: T[],
  isAndroidDevice: boolean,
  opts?: { name?: string; email?: string; phoneLabel?: string; forceSeed?: boolean }
): { mails: T[]; changed: boolean } {
  if (!isAndroidDevice) return { mails, changed: false };
  const safeList = Array.isArray(mails) ? mails : [];
  const filtered = safeList.filter((m) => !isAppleWelcomeEmail(m));
  const removedApple = filtered.length !== safeList.length;
  const hasGmailWelcome = filtered.some(
    (m) =>
      (m.subject || '').toLowerCase().includes('welcome to gmail') ||
      ((m.sender || '').toLowerCase() === 'google' && (m.subject || '').toLowerCase().includes('welcome to'))
  );

  if (!hasGmailWelcome && (removedApple || filtered.length === 0 || opts?.forceSeed)) {
    const active = getActiveICloudAccount();
    const welcome = buildAndroidGmailWelcomeEmail({
      name: opts?.name || active.mailName || active.icloudName,
      email: opts?.email || active.mailEmail || active.icloudEmail,
      phoneLabel: opts?.phoneLabel || readAndroidPhoneName(),
    }) as unknown as T;
    return { mails: [welcome, ...filtered], changed: true };
  }

  return { mails: filtered, changed: removedApple };
}

function keyMatchesAppGroup(key: string, group: ResettableAppGroup): boolean {
  if (group.exactKeys.includes(key)) return true;
  return group.prefixes.some((p) => key.startsWith(p));
}

/**
 * Resets all apps NOT included in `keptAppIds` while preserving the current iCloud
 * account safely as a snapshot & harvesting its Shopit/Polanco catalogs first.
 */
export async function executeSelectiveDeviceReset(
  keptAppIds: string[],
  options?: { excludeWallpaper?: boolean }
): Promise<void> {
  // 1. Always archive current account & catalogs before wiping unselected apps
  await saveCurrentICloudSnapshot(true);
  // Lock snapshots while selective wipe is in progress so partial data never overwrites the old phone's snapshot
  localStorage.setItem(SELECTIVE_RESET_LOCK_KEY, 'true');

  const baseKept = options?.excludeWallpaper
    ? keptAppIds.filter((id) => id !== 'wallpaper')
    : keptAppIds;
  const filteredKept = withAlwaysKeptAppIds(baseKept);

  const keptSet = new Set(filteredKept);
  const keptGroups = RESETTABLE_APP_GROUPS.filter((g) => keptSet.has(g.id));

  // Collect keys to remove (everything not reserved, not always-kept finance, and not matched by a kept app)
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || isGlobalReservedKey(k) || isAlwaysKeptFinanceKey(k)) continue;
    const isKept = keptGroups.some((g) => keyMatchesAppGroup(k, g));
    if (!isKept) {
      keysToRemove.push(k);
    }
  }

  for (const k of keysToRemove) {
    localStorage.removeItem(k);
  }

  // Clear Shopit IDB if Shopit was NOT kept
  if (!keptSet.has('shopit')) {
    await saveShopitProductsToIDB([]);
    await removeHeavyItem(SHOPIT_PENDING_TX_IDB_KEY);
  }

  // Clear Photos IDB if Photos was NOT kept
  if (!keptSet.has('photos')) {
    await removeHeavyItem('ios_photos');
    await removeHeavyItem('ios_uploaded_photos');
  }

  // Clear custom Wallpaper from IDB if Active Wallpaper was NOT kept
  if (!keptSet.has('wallpaper')) {
    await removeHeavyItem('systemWallpaper');
  }

  // If WhatsApp was NOT kept, ensure its icon reverts to classic green on the new phone
  if (!keptSet.has('whatsapp')) {
    try {
      localStorage.setItem('wa_plus_selected_icon_v1', 'classic');
    } catch {}
  }
}

export interface ActivateNewDeviceHardwareConfig {
  model: DeviceModel;
  color: PhoneChassisColor;
  storage: DeviceStorageCapacity;
  sourceStorageItemId?: string;
  previousWallpaper?: string | null;
  presetNewWallpaper?: string | null;
  preservedPhysicalDevices?: any[];
  outgoingAccountId?: string | null;
  androidPhoneName?: string;
  androidCameraType?: AndroidCameraType;
  androidInterfaceType?: AndroidInterfaceType;
  androidBatteryMah?: number;
  androidHasSideFingerprint?: boolean;
}

function mergePhysicalDevicesIntoStorage(
  targetInv: any[],
  physicalDevices: any[],
  activeDeviceId?: string | null,
  activeAccountId?: string | null,
  outgoingAccountId?: string | null
): any[] {
  const nonDevices = targetInv.filter((it) => !isUsableStorageDevice(it));
  const mapById = new Map<string, any>();

  // 1. Seed from the permanent global registry first so no registered phone is ever forgotten
  for (const reg of readGlobalDeviceRegistry()) {
    if (isUsableStorageDevice(reg) && reg.id) {
      mapById.set(reg.id, { ...reg });
    }
  }

  // 2. Merge target inventory devices (sticky hasBeenActivated & activatedAccountId)
  for (const d of targetInv) {
    if (!isUsableStorageDevice(d) || !d.id) continue;
    const prev = mapById.get(d.id);
    mapById.set(d.id, {
      ...(prev || {}),
      ...d,
      hasBeenActivated: Boolean(prev?.hasBeenActivated || d.hasBeenActivated),
      ...(d.activatedAccountId || prev?.activatedAccountId
        ? { activatedAccountId: d.activatedAccountId || prev?.activatedAccountId }
        : {}),
    });
  }

  // 3. Merge incoming physical devices (sticky hasBeenActivated & activatedAccountId)
  for (const d of physicalDevices) {
    if (!isUsableStorageDevice(d) || !d.id) continue;
    const prev = mapById.get(d.id);
    mapById.set(d.id, {
      ...(prev || {}),
      ...d,
      hasBeenActivated: Boolean(prev?.hasBeenActivated || d.hasBeenActivated),
      ...(d.activatedAccountId || prev?.activatedAccountId
        ? { activatedAccountId: d.activatedAccountId || prev?.activatedAccountId }
        : {}),
    });
  }

  const mergedDevices = Array.from(mapById.values()).map((d) => {
    const isNowCurrent = activeDeviceId ? d.id === activeDeviceId : Boolean(d.isCurrentDevice);
    if (isNowCurrent) {
      return {
        ...d,
        isCurrentDevice: true,
        hasBeenActivated: true,
        ...(activeAccountId ? { activatedAccountId: activeAccountId } : {}),
      };
    }
    const wasPreviousCurrent = Boolean(d.isCurrentDevice) && d.id !== activeDeviceId;
    return {
      ...d,
      isCurrentDevice: false,
      hasBeenActivated: Boolean(d.hasBeenActivated || wasPreviousCurrent),
      ...(d.activatedAccountId
        ? { activatedAccountId: d.activatedAccountId }
        : wasPreviousCurrent && outgoingAccountId
          ? { activatedAccountId: outgoingAccountId }
          : {}),
    };
  });

  const combined = [...mergedDevices, ...nonDevices];
  const { list } = ensureBaseDeviceInStorage(combined, activeAccountId || outgoingAccountId);
  const finalList = list.map((d) => {
    if (!isUsableStorageDevice(d) || !activeDeviceId) return d;
    if (d.id === activeDeviceId) {
      return {
        ...d,
        isCurrentDevice: true,
        hasBeenActivated: true,
        ...(activeAccountId ? { activatedAccountId: activeAccountId } : {}),
      };
    }
    return {
      ...d,
      isCurrentDevice: false,
      hasBeenActivated: Boolean(d.hasBeenActivated),
    };
  });

  writeGlobalDeviceRegistry(finalList.filter(isUsableStorageDevice));
  return finalList;
}

/**
 * Restores only cloud-synced (non-protected) apps & media from an account's snapshot
 * onto the CURRENT active physical phone, preserving hardware and registration-locked
 * core apps (Storage, Polanco, Shopit, BTCgo, Polynational, Garage, MoniPay, Wallpaper).
 */
async function restoreCloudSyncedDataOnly(targetAccountId: string): Promise<boolean> {
  const snapshot = await getHeavyItem<ICloudDeviceSnapshot>(`icloud_snapshot_${targetAccountId}`);
  // 1. Remove only non-protected cloud-synced localStorage keys on the current phone
  const keysToClear: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && !isProtectedOnCloudSwitchKey(k)) {
      keysToClear.push(k);
    }
  }
  keysToClear.forEach((k) => localStorage.removeItem(k));

  if (!snapshot) {
    // Brand-new account with no snapshot yet: start cloud-synced media fresh
    await removeHeavyItem('ios_photos');
    await removeHeavyItem('ios_uploaded_photos');
    return false;
  }

  // 2. Restore ONLY non-protected keys from the target account's cloud snapshot
  for (const [k, v] of Object.entries(snapshot.localStorageData || {})) {
    if (!isProtectedOnCloudSwitchKey(k)) {
      try {
        localStorage.setItem(k, v);
      } catch {
        // ignore
      }
    }
  }

  // 3. Restore cloud-synced photos (never overwrite Shopit, Polanco images, Storage, or Wallpaper)
  if (Array.isArray(snapshot.uploadedPhotos)) {
    await setHeavyItem('ios_uploaded_photos', snapshot.uploadedPhotos);
  } else {
    await removeHeavyItem('ios_uploaded_photos');
  }
  if (snapshot.iosPhotos !== undefined) {
    await setHeavyItem('ios_photos', snapshot.iosPhotos);
  } else {
    await removeHeavyItem('ios_photos');
  }
  return true;
}

/**
 * Completes the Setup Assistant (used after Reset iPhone, Add iCloud/Google Account, OR Activate Phone):
 * - Reuses existing iCloud/Gmail profile when the user enters an email that already exists (no duplicates),
 *   restoring its cloud-synced data (Music, Photos, Mail, Notes, social apps, etc.) onto the ACTIVE phone
 *   while keeping Storage, Polanco, Shopit, BTCgo, Polynational, Garage, and MoniPay anchored to the phone.
 * - Creates a distinct new account profile when the email is new.
 * - Tracks accounts per physical device and updates the permanent global device registry.
 */
export async function completeICloudSetupAndActivate(params: {
  icloudName: string;
  icloudEmail: string;
  mailEmail: string;
  mailName: string;
  avatarDataUrl?: string | null;
  resetAllAppsFirst?: boolean;
  isAddingAccountToCurrentPhone?: boolean;
  newDeviceHardware?: ActivateNewDeviceHardwareConfig;
}): Promise<ICloudAccountProfile> {
  const prevActiveId = params.newDeviceHardware?.outgoingAccountId ?? getActiveICloudAccountId();
  const capturedPreResetDevices =
    params.newDeviceHardware?.preservedPhysicalDevices &&
    params.newDeviceHardware.preservedPhysicalDevices.length > 0
      ? params.newDeviceHardware.preservedPhysicalDevices
      : readStorageInventoryLS().filter(isUsableStorageDevice);

  // Save outgoing account's snapshot BEFORE switching/adding another account on the current phone
  if (params.isAddingAccountToCurrentPhone && prevActiveId) {
    await saveCurrentICloudSnapshot(true);
  } else if (params.resetAllAppsFirst && !params.isAddingAccountToCurrentPhone) {
    await executeSelectiveDeviceReset([], {
      excludeWallpaper: !!params.newDeviceHardware,
    });
  }

  const now = Date.now();
  const targetModel: DeviceModel = params.newDeviceHardware?.model ?? readDeviceModel();
  const isAndroidDevice = targetModel === 'android' || targetModel === 'samsungZFold8';
  const cleanMailEmail =
    params.mailEmail.trim() ||
    (isAndroidDevice ? 'user@gmail.com' : 'user@icloud.com');
  const emailHandleName = cleanMailEmail.split('@')[0]?.replace(/[._-]+/g, ' ') || 'User';
  const cleanICloudName =
    params.icloudName.trim() || params.mailName.trim() || (isAndroidDevice ? emailHandleName : 'iPhone User');
  const cleanMailName = params.mailName.trim() || cleanICloudName;
  const cleanICloudEmail =
    params.icloudEmail.trim() ||
    (isAndroidDevice
      ? cleanMailEmail
      : `${cleanICloudName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'}@icloud.com`);

  // Check if this iCloud or Gmail account ALREADY exists so we load its saved data instead of duplicating
  const existingAccount =
    findICloudAccountByEmail(cleanMailEmail) || findICloudAccountByEmail(cleanICloudEmail);

  let finalProfile: ICloudAccountProfile;
  const accounts = readICloudAccounts();

  if (existingAccount) {
    finalProfile = {
      ...existingAccount,
      icloudName: cleanICloudName || existingAccount.icloudName,
      mailName: cleanMailName || existingAccount.mailName,
      hasAvatar: existingAccount.hasAvatar || !!params.avatarDataUrl,
      lastActiveAt: now,
    };
    const updated = accounts.map((a) => (a.id === existingAccount.id ? finalProfile : a));
    writeICloudAccounts(updated);
    localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, finalProfile.id);
    // Release lock now that active account points to the signed-in account
    localStorage.removeItem(SELECTIVE_RESET_LOCK_KEY);

    if (params.avatarDataUrl) {
      await setHeavyItem(`icloud_avatar_${finalProfile.id}`, params.avatarDataUrl);
    }

    // Restore ONLY cloud-synced data (Music, Photos, Mail, Notes, Social, etc.) onto the active phone!
    // Protected apps (Storage, Polanco, Shopit, BTCgo, Polynational, Garage, MoniPay) & hardware stay untouched!
    await restoreCloudSyncedDataOnly(finalProfile.id);
  } else {
    finalProfile = {
      id: `icloud_${now}_${Math.random().toString(36).slice(2, 6)}`,
      icloudName: cleanICloudName,
      icloudEmail: cleanICloudEmail,
      mailEmail: cleanMailEmail,
      mailName: cleanMailName,
      hasAvatar: !!params.avatarDataUrl,
      createdAt: now,
      lastActiveAt: now,
    };
    writeICloudAccounts([finalProfile, ...accounts]);
    localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, finalProfile.id);
    localStorage.removeItem(SELECTIVE_RESET_LOCK_KEY);

    if (params.avatarDataUrl) {
      await setHeavyItem(`icloud_avatar_${finalProfile.id}`, params.avatarDataUrl);
    }

    // If adding a brand-new account inside an existing phone, clear only cloud-synced (non-protected) apps
    // so the new account gets its own separate Music, Photos, Mail, Notes, etc. while keeping core apps!
    if (params.isAddingAccountToCurrentPhone) {
      await restoreCloudSyncedDataOnly(finalProfile.id);
    }
  }

  // Apply purchased device hardware specs ONLY when activating a new physical device
  if (params.newDeviceHardware) {
    const hw = params.newDeviceHardware;
    setDeviceModel(hw.model);
    setPhoneChassisColor(hw.color);
    setDeviceStorage(hw.storage);
    if (hw.model === 'android') {
      const nextPhoneName = hw.androidPhoneName?.trim() || DEFAULT_ANDROID_PHONE_NAME;
      setAndroidPhoneName(nextPhoneName);
      setAndroidCameraType(
        isValidAndroidCameraType(hw.androidCameraType)
          ? hw.androidCameraType
          : DEFAULT_ANDROID_CAMERA_TYPE
      );
      setAndroidInterfaceType(
        isValidAndroidInterfaceType(hw.androidInterfaceType)
          ? hw.androidInterfaceType
          : DEFAULT_ANDROID_INTERFACE_TYPE
      );
      setAndroidBatteryMah(
        hw.androidBatteryMah && hw.androidBatteryMah >= 1000
          ? hw.androidBatteryMah
          : DEFAULT_ANDROID_BATTERY_MAH
      );
      setAndroidHasSideFingerprint(Boolean(hw.androidHasSideFingerprint));
    } else {
      setAndroidHasSideFingerprint(false);
    }
    setFingerprintEnabled(false);

    const freshWallpaper =
      hw.presetNewWallpaper && hw.presetNewWallpaper.trim().length > 0
        ? hw.presetNewWallpaper
        : pickNewDistinctWallpaper(hw.previousWallpaper);
    try {
      localStorage.setItem('systemWallpaper', freshWallpaper);
      localStorage.setItem('ios_wallpaper', freshWallpaper);
    } catch {
      // ignore
    }
    await setHeavyItem('systemWallpaper', freshWallpaper).catch(() => {});

    const currentPostResetInv = readStorageInventoryLS();
    const updatedInv = mergePhysicalDevicesIntoStorage(
      currentPostResetInv,
      capturedPreResetDevices,
      hw.sourceStorageItemId || null,
      finalProfile.id,
      prevActiveId
    );
    writeStorageInventorySynced(updatedInv);
    await setHeavyItem('storage_inventory', updatedInv).catch(() => {});
    if (hw.sourceStorageItemId) {
      addAccountToCurrentDevice(finalProfile.id, hw.sourceStorageItemId);
    }
  } else {
    ensureBaseDeviceSeededInStorage(finalProfile.id);
    const activeDevId = getCurrentDeviceId();
    if (activeDevId) {
      addAccountToCurrentDevice(finalProfile.id, activeDevId);
    }
  }

  applyProfileIdentityToDevice(finalProfile, {
    forceResetDeviceName: Boolean(params.newDeviceHardware),
    modelOverride: params.newDeviceHardware ? params.newDeviceHardware.model : undefined,
  });

  if (params.newDeviceHardware) {
    if (params.newDeviceHardware.model === 'android') {
      const nextPhoneName =
        params.newDeviceHardware.androidPhoneName?.trim() || readAndroidPhoneName();
      setDeviceName(nextPhoneName, false);
    } else if (params.newDeviceHardware.model === 'samsungZFold8') {
      setDeviceName('Samsung Z Fold 8', false);
    } else {
      const { firstName } = splitFullName(finalProfile.icloudName || finalProfile.mailName);
      setDeviceName(formatDefaultDeviceName(firstName, params.newDeviceHardware.model), false);
    }
  }

  // Seed / sanitize welcome emails appropriate for the active platform
  const activePhoneLabel =
    targetModel === 'samsungZFold8'
      ? 'Samsung Z Fold 8'
      : targetModel === 'android'
        ? params.newDeviceHardware?.androidPhoneName?.trim() || readAndroidPhoneName()
        : formatDeviceModelLabel(targetModel);
  const existingMailsRaw = localStorage.getItem('ios_mails');
  if (isAndroidDevice) {
    let parsedMails: any[] = [];
    if (existingMailsRaw) {
      try {
        parsedMails = JSON.parse(existingMailsRaw);
      } catch {
        parsedMails = [];
      }
    }
    const { mails: nextMails } = sanitizeMailsForDevice(parsedMails, true, {
      name: finalProfile.mailName,
      email: finalProfile.mailEmail,
      phoneLabel: activePhoneLabel,
      forceSeed: !existingAccount,
    });
    localStorage.setItem('ios_mails', JSON.stringify(nextMails));
  } else if (!existingMailsRaw) {
    const welcomeMails = [
      {
        id: `mail_welcome_${now}`,
        sender: 'Apple iCloud',
        subject: `Welcome to iCloud, ${finalProfile.mailName}`,
        preview: `Your iPhone is now configured with ${finalProfile.mailEmail}.`,
        body: `Hi ${finalProfile.mailName},\n\nYour Apple Account (${finalProfile.icloudEmail}) and Mail address (${finalProfile.mailEmail}) are now active on this iPhone.\n\nYou can switch between iCloud accounts anytime in Settings or sync Shopit and Polanco Motors catalogs from App Store > Updates.\n\nApple Support`,
        time: 'Just now',
        read: false,
      },
    ];
    localStorage.setItem('ios_mails', JSON.stringify(welcomeMails));
  }

  await saveCurrentICloudSnapshot(true).catch(() => {});
  window.dispatchEvent(new Event('monipay_external_update'));
  window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
  window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
  window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));
  return finalProfile;
}

/**
 * Switches cleanly from the current active device to an already-activated device in Storage:
 * behaves like switching to that phone's bound account profile + data snapshot while applying
 * that phone's hardware model, color, and storage build.
 */
export async function switchToActivatedStorageDevice(
  targetItem: any
): Promise<{ ok: boolean; profile: ICloudAccountProfile | null }> {
  if (!targetItem || !targetItem.id) {
    return { ok: false, profile: null };
  }

  const currentAccountId = getActiveICloudAccountId();
  const preSwitchInv = ensureBaseDeviceSeededInStorage(currentAccountId).map((it) => {
    if (isUsableStorageDevice(it) && it.isCurrentDevice) {
      return {
        ...it,
        hasBeenActivated: true,
        ...(it.activatedAccountId ? {} : currentAccountId ? { activatedAccountId: currentAccountId } : {}),
      };
    }
    return it;
  });
  writeStorageInventorySynced(preSwitchInv);

  const allPhysicalDevices = preSwitchInv.filter(isUsableStorageDevice);
  const currentDev = allPhysicalDevices.find((d) => d.isCurrentDevice);
  const accounts = readICloudAccounts();

  // Save current physical phone's full snapshot (plus active account snapshot) BEFORE switching
  await saveCurrentICloudSnapshot(true);

  const targetAccountId =
    targetItem.activatedAccountId && accounts.some((a) => a.id === targetItem.activatedAccountId)
      ? targetItem.activatedAccountId
      : currentAccountId;

  let activeProfile: ICloudAccountProfile | null =
    accounts.find((a) => a.id === targetAccountId) || getActiveICloudAccount();

  // Full physical phone switch: prefer the target device's own snapshot, falling back to its bound account
  if (!currentDev || currentDev.id !== targetItem.id) {
    let targetSnapshot = await getHeavyItem<ICloudDeviceSnapshot>(`device_snapshot_${targetItem.id}`);
    if (!targetSnapshot && targetAccountId) {
      targetSnapshot = await getHeavyItem<ICloudDeviceSnapshot>(`icloud_snapshot_${targetAccountId}`);
    }
    if (targetSnapshot) {
      const keysToClear: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        // Keep global keys AND live MoniPay/Polynational/BTCgo state consistent across all devices
        if (k && !isGlobalReservedKey(k) && !isAlwaysKeptFinanceKey(k)) keysToClear.push(k);
      }
      keysToClear.forEach((k) => localStorage.removeItem(k));
      for (const [k, v] of Object.entries(targetSnapshot.localStorageData || {})) {
        if (!isGlobalReservedKey(k) && !isAlwaysKeptFinanceKey(k)) {
          try {
            localStorage.setItem(k, v);
          } catch {}
        }
      }
      await saveShopitProductsToIDB(
        Array.isArray(targetSnapshot.shopitProducts) ? targetSnapshot.shopitProducts : []
      );
      if (targetSnapshot.polancoVehicleImages) {
        for (const [vid, imgs] of Object.entries(targetSnapshot.polancoVehicleImages)) {
          if (Array.isArray(imgs) && imgs.length > 0) {
            await saveVehicleImagesToDB(vid, imgs);
          }
        }
      }
      if (Array.isArray(targetSnapshot.uploadedPhotos)) {
        await setHeavyItem('ios_uploaded_photos', targetSnapshot.uploadedPhotos);
      }
      if (targetSnapshot.iosPhotos !== undefined) {
        await setHeavyItem('ios_photos', targetSnapshot.iosPhotos);
      }
      if (targetSnapshot.systemWallpaper) {
        await setHeavyItem('systemWallpaper', targetSnapshot.systemWallpaper);
      }
      if (targetSnapshot.accountId && accounts.some((a) => a.id === targetSnapshot!.accountId)) {
        localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, targetSnapshot.accountId);
        activeProfile = accounts.find((a) => a.id === targetSnapshot!.accountId) || activeProfile;
      } else if (targetAccountId) {
        localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, targetAccountId);
      }
    } else if (targetAccountId) {
      localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, targetAccountId);
    }
    // If target device does not have WhatsApp logged in, keep classic icon
    if (!localStorage.getItem('wa_cloud_active_phone_v1')) {
      try {
        localStorage.setItem('wa_plus_selected_icon_v1', 'classic');
      } catch {}
    }
  }

  const finalAccountId = getActiveICloudAccountId() || targetAccountId || activeProfile?.id || null;
  const postSwitchInv = readStorageInventoryLS();
  const mergedInv = mergePhysicalDevicesIntoStorage(
    postSwitchInv,
    allPhysicalDevices,
    targetItem.id,
    finalAccountId,
    currentAccountId
  );
  writeStorageInventorySynced(mergedInv);
  void setHeavyItem('storage_inventory', mergedInv).catch(() => {});

  const nextModel = toDeviceModel(targetItem.deviceModelType);
  const allowedModelColors = getColorsForDeviceModel(nextModel);
  const nextColor: PhoneChassisColor =
    targetItem.deviceColor ||
    allowedModelColors[0]?.id ||
    (nextModel === 'android' ? 'navyblue' : 'orange');
  const nextStorage: DeviceStorageCapacity =
    targetItem.deviceStorage || (nextModel === 'android' ? '64GB' : '256GB');

  setDeviceModel(nextModel);
  setPhoneChassisColor(nextColor);
  setDeviceStorage(nextStorage);

  if (nextModel === 'android' || nextModel === 'samsungZFold8') {
    const nextPhoneName =
      nextModel === 'samsungZFold8'
        ? 'Samsung Z Fold 8'
        : typeof targetItem.androidPhoneName === 'string' && targetItem.androidPhoneName.trim()
          ? targetItem.androidPhoneName.trim()
          : DEFAULT_ANDROID_PHONE_NAME;
    if (nextModel === 'android') {
      setAndroidPhoneName(nextPhoneName);
      setAndroidCameraType(
        isValidAndroidCameraType(targetItem.androidCameraType)
          ? targetItem.androidCameraType
          : DEFAULT_ANDROID_CAMERA_TYPE
      );
      setAndroidInterfaceType(
        isValidAndroidInterfaceType(targetItem.androidInterfaceType)
          ? targetItem.androidInterfaceType
          : DEFAULT_ANDROID_INTERFACE_TYPE
      );
      setAndroidBatteryMah(
        targetItem.androidBatteryMah && Number(targetItem.androidBatteryMah) >= 1000
          ? Number(targetItem.androidBatteryMah)
          : DEFAULT_ANDROID_BATTERY_MAH
      );
      setAndroidHasSideFingerprint(Boolean(targetItem.androidHasSideFingerprint));
    } else {
      setAndroidHasSideFingerprint(false);
    }
    setDeviceName(nextPhoneName, false);

    try {
      const rawMails = localStorage.getItem('ios_mails');
      const parsedMails = rawMails ? JSON.parse(rawMails) : [];
      const { mails: nextMails, changed } = sanitizeMailsForDevice(parsedMails, true, {
        name: activeProfile?.mailName || activeProfile?.icloudName,
        email: activeProfile?.mailEmail || activeProfile?.icloudEmail,
        phoneLabel: nextPhoneName,
      });
      if (changed) {
        localStorage.setItem('ios_mails', JSON.stringify(nextMails));
      }
    } catch {
      // ignore
    }
  } else if (!isDeviceNameCustomized() && activeProfile) {
    const { firstName } = splitFullName(activeProfile.icloudName || activeProfile.mailName);
    setDeviceName(formatDefaultDeviceName(firstName, nextModel), false);
  }

  if (activeProfile) {
    applyProfileIdentityToDevice(activeProfile);
    addAccountToCurrentDevice(activeProfile.id, targetItem.id);
  }

  window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
  window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
  window.dispatchEvent(new Event('monipay_external_update'));
  window.dispatchEvent(new CustomEvent(DEVICE_MODEL_UPDATED_EVENT, { detail: { model: nextModel } }));
  window.dispatchEvent(new CustomEvent(PHONE_CHASSIS_COLOR_UPDATED_EVENT, { detail: { color: nextColor } }));
  window.dispatchEvent(new CustomEvent(DEVICE_STORAGE_UPDATED_EVENT, { detail: { storage: nextStorage } }));
  window.dispatchEvent(new Event(ANDROID_SPECS_UPDATED_EVENT));
  window.dispatchEvent(new Event('storage_inventory_updated'));
  window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));

  return { ok: true, profile: activeProfile };
}

/**
 * Switches the active iCloud / Gmail account INSIDE the current active physical phone:
 * - Never changes the phone's hardware, wallpaper, or registration-locked core apps
 *   (Storage, Polanco, Shopit, BTCgo, Polynational, Garage, MoniPay).
 * - Swaps only cloud-synced apps & media (Music, Photos, Mail, Messages, Notes, social apps, etc.)
 *   between accounts.
 */
export async function switchToICloudAccount(
  targetAccountId: string
): Promise<ICloudAccountProfile | null> {
  const accounts = readICloudAccounts();
  const target = accounts.find((a) => a.id === targetAccountId);
  if (!target) return null;

  const currentId = getActiveICloudAccountId();
  if (currentId === targetAccountId) return target;

  // 1. Save outgoing account's snapshot (and current device snapshot)
  await saveCurrentICloudSnapshot(true);

  // 2. Restore ONLY cloud-synced apps/media from target account onto the CURRENT phone
  await restoreCloudSyncedDataOnly(target.id);

  // 3. Mark target active on the current phone & record in this phone's account list
  localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, target.id);
  const updatedAccounts = accounts.map((a) =>
    a.id === target.id ? { ...a, lastActiveAt: Date.now() } : a
  );
  writeICloudAccounts(updatedAccounts);
  const currentDevId = getCurrentDeviceId();
  if (currentDevId) {
    addAccountToCurrentDevice(target.id, currentDevId);
  }
  applyProfileIdentityToDevice(target);

  // 4. Refresh current device's saved snapshot so switching phones & back preserves this active account
  await saveCurrentICloudSnapshot(true).catch(() => {});

  window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
  window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
  window.dispatchEvent(new Event('monipay_external_update'));
  window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));

  return target;
}

/**
 * Permanently deletes an iCloud / Gmail account and ALL of its stored data
 * (snapshot, avatar, Music, Photos, Mail, Messages, Notes, social apps, etc.)
 * while preserving always-kept apps (MoniPay, Polynational, BTCgo) and
 * phone-anchored items (Storage, Shopit, Polanco, Garage, Wallpaper).
 */
export async function deleteICloudAccount(
  targetAccountId: string
): Promise<{
  ok: boolean;
  deletedActive: boolean;
  switchedTo: ICloudAccountProfile | null;
  needsSetup: boolean;
}> {
  const allAccounts = readICloudAccounts();
  const target = allAccounts.find((a) => a.id === targetAccountId);
  if (!target) {
    return { ok: false, deletedActive: false, switchedTo: null, needsSetup: false };
  }

  const currentActiveId = getActiveICloudAccountId();
  const deletedActive = currentActiveId === targetAccountId;

  // 1. Delete account profile from global accounts list (dispatch event once cleanup finishes)
  const remainingAccounts = allAccounts.filter((a) => a.id !== targetAccountId);
  try {
    localStorage.setItem(ICLOUD_ACCOUNTS_KEY, JSON.stringify(remainingAccounts));
  } catch {
    // ignore
  }

  // 2. Remove account from every device's signed-in account map
  const devMap = readDeviceAccountsMap();
  let mapChanged = false;
  for (const devId of Object.keys(devMap)) {
    const filtered = devMap[devId].filter((id) => id !== targetAccountId);
    if (filtered.length !== devMap[devId].length) {
      devMap[devId] = filtered;
      mapChanged = true;
    }
  }
  if (mapChanged) {
    writeDeviceAccountsMap(devMap);
  }

  // 3. Delete this account's saved cloud snapshot and avatar from IndexedDB
  await removeHeavyItem(`icloud_snapshot_${targetAccountId}`).catch(() => {});
  await removeHeavyItem(`icloud_avatar_${targetAccountId}`).catch(() => {});

  // 4. Clear any activatedAccountId references to the deleted account (never remove physical devices)
  const inv = readStorageInventoryLS();
  let invChanged = false;
  const cleanedInv = inv.map((it) => {
    if (isUsableStorageDevice(it) && it.activatedAccountId === targetAccountId) {
      invChanged = true;
      const copy = { ...it };
      delete copy.activatedAccountId;
      return copy;
    }
    return it;
  });
  if (invChanged) {
    writeStorageInventorySynced(cleanedInv);
  }

  // 5. If deleting a non-active account, leave the active phone untouched
  if (!deletedActive) {
    window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));
    return { ok: true, deletedActive: false, switchedTo: null, needsSetup: false };
  }

  // 6. Active account was deleted: wipe all non-protected data on this phone
  // (keeps MoniPay, Polynational, BTCgo, Storage, Polanco, Shopit, Garage, Wallpaper & hardware!)
  const keysToClear: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && !isProtectedOnCloudSwitchKey(k)) {
      keysToClear.push(k);
    }
  }
  keysToClear.forEach((k) => localStorage.removeItem(k));
  await removeHeavyItem('ios_photos').catch(() => {});
  await removeHeavyItem('ios_uploaded_photos').catch(() => {});

  // Check if another account is signed in on THIS device
  const currentDevId = getCurrentDeviceId();
  const deviceAccountIds = currentDevId ? devMap[currentDevId] || [] : [];
  const nextOnDevice =
    remainingAccounts.find((a) => deviceAccountIds.includes(a.id)) || null;

  if (nextOnDevice) {
    localStorage.setItem(ICLOUD_ACTIVE_ID_KEY, nextOnDevice.id);
    await restoreCloudSyncedDataOnly(nextOnDevice.id);
    applyProfileIdentityToDevice(nextOnDevice);
    await saveCurrentICloudSnapshot(true).catch(() => {});
    window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
    window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
    window.dispatchEvent(new Event('monipay_external_update'));
    window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));
    return { ok: true, deletedActive: true, switchedTo: nextOnDevice, needsSetup: false };
  }

  // No accounts left on this phone -> lock out snapshot overwrites & prompt fresh setup
  localStorage.removeItem(ICLOUD_ACTIVE_ID_KEY);
  localStorage.setItem(SELECTIVE_RESET_LOCK_KEY, 'true');
  window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
  window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
  window.dispatchEvent(new Event('monipay_external_update'));
  window.dispatchEvent(new Event(ICLOUD_UPDATED_EVENT));
  return { ok: true, deletedActive: true, switchedTo: null, needsSetup: true };
}

