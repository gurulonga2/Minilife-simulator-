import { getHeavyItem, setHeavyItem } from './db';
import {
  DEFAULT_ANDROID_BATTERY_MAH,
  DEFAULT_ANDROID_CAMERA_TYPE,
  DEFAULT_ANDROID_INTERFACE_TYPE,
  DEFAULT_ANDROID_PHONE_NAME,
  PHONE_CHASSIS_COLOR_OPTIONS,
  getColorsForDeviceModel,
  getStorageOptionsForDeviceModel,
  isValidAndroidCameraType,
  isValidAndroidInterfaceType,
  type AndroidCameraType,
  type AndroidInterfaceType,
  type DeviceStorageCapacity,
  type PhoneChassisColor,
  type ShopitDeviceModelLabel,
} from './hardware';
import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';
import {
  normalizeComputerSystemSpec,
  type ComputerSystemSpec,
} from './computerSystem';

export const SHOPIT_PRODUCTS_IDB_KEY = 'shopit_products_idb';
export const SHOPIT_PENDING_TX_IDB_KEY = 'shopit_pending_transactions_idb';
export const SHOPIT_PRODUCTS_UPDATED_EVENT = 'shopit_products_updated';
export const SHOPIT_ORDERS_STORAGE_KEY = 'shopit_orders_v1';
export const SHOPIT_ORDERS_UPDATED_EVENT = 'shopit_orders_updated';
export const MAX_SHOPIT_PRODUCT_IMAGES = 10;

export const SHOPIT_USD_RATE = 1500;
export const SHOPIT_DELIVERY_FEE_NGN = 1750;
export const SHOPIT_DELIVERY_FEE_USD = Number(
  (SHOPIT_DELIVERY_FEE_NGN / SHOPIT_USD_RATE).toFixed(2)
); // $1.17

const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80';

export type ElectronicsSubType = 'standard' | 'device' | 'system';
export type DeviceUsability = 'usable' | 'non-usable';

export interface ShopitProduct {
  id: string;
  name: string;
  usdPrice: number;
  price?: number;
  category: 'Clothes' | 'Electronics' | 'Cars' | 'Food' | 'Beauty' | 'Collectibles' | string;
  units: number;
  stock: number;
  image: string;
  images?: string[];
  description: string;
  rating: number;
  creatorUid?: string;
  createdAt?: number;
  // Electronics -> Device configuration
  electronicsSubType?: ElectronicsSubType;
  deviceUsability?: DeviceUsability;
  deviceModelType?: ShopitDeviceModelLabel;
  deviceColor?: PhoneChassisColor;
  deviceStorage?: DeviceStorageCapacity;
  // Android-specific hardware metadata
  androidPhoneName?: string;
  androidCameraType?: AndroidCameraType;
  androidInterfaceType?: AndroidInterfaceType;
  androidBatteryMah?: number;
  androidHasSideFingerprint?: boolean;
  // Electronics -> System (Laptop / Desktop) configuration
  systemSpec?: ComputerSystemSpec;
}

export interface ShopitPendingCheckoutTx {
  id: string;
  currency: string;
  amount: number;
  destinationAccountName: string;
  destinationAccountNumber: string;
  bankGateway: string;
  status: 'pending' | 'verified' | 'completed';
  receiptUrl?: string;
  receiptFileName?: string;
  items?: any[];
  createdAt: string;
}

export interface ShopitDeliveryOrder {
  id: string;
  orderNumber: string;
  currency: 'NGN' | 'USD';
  subtotal: number;
  deliveryFee: number;
  totalPaid: number;
  paymentMethod: string;
  purchasedAt: number;
  shipToNigeriaDays: number | null;
  shipToNigeriaHours?: number | null;
  arrivesNigeriaAt: number | null;
  deliveryWorkingDays: number;
  deliveryHours?: number;
  deliveredAt: number;
  arrivalEmailSent: boolean;
  delivered: boolean;
  syncedToStorage?: boolean;
  status: 'shipping_to_nigeria' | 'out_for_delivery' | 'delivered';
  items: any[];
}

function normalizeProduct(raw: Partial<ShopitProduct> & { id?: string }): ShopitProduct {
  const unitsVal =
    raw.units !== undefined
      ? Number(raw.units)
      : raw.stock !== undefined
        ? Number(raw.stock)
        : 0;
  const rawImages = Array.isArray(raw.images)
    ? raw.images.filter((src): src is string => typeof src === 'string' && src.trim().length > 0).slice(0, MAX_SHOPIT_PRODUCT_IMAGES)
    : [];
  const primaryImage =
    rawImages[0] ||
    (typeof raw.image === 'string' && raw.image.trim() ? raw.image.trim() : DEFAULT_PRODUCT_IMAGE);
  const images = rawImages.length > 0 ? rawImages : [primaryImage];
  const usdPriceVal = raw.usdPrice !== undefined ? Number(raw.usdPrice) : 0;

  const isDevice = raw.category === 'Electronics' && raw.electronicsSubType === 'device';
  const isSystem = raw.category === 'Electronics' && raw.electronicsSubType === 'system';
  const normalizedSystemSpec = isSystem ? normalizeComputerSystemSpec(raw.systemSpec) : undefined;
  const deviceUsability = isDevice
    ? raw.deviceUsability === 'usable'
      ? 'usable'
      : 'non-usable'
    : undefined;
  const isUsableDevice = isDevice && deviceUsability === 'usable';
  const modelType: ShopitDeviceModelLabel =
    raw.deviceModelType === 'Android' ||
    raw.deviceModelType === 'Samsung Z Fold 8' ||
    raw.deviceModelType === 'iPhone 12 Pro' ||
    raw.deviceModelType === 'iPhone 13 Pro' ||
    raw.deviceModelType === 'iPhone 16 Pro' ||
    raw.deviceModelType === 'iPhone 16 Plus' ||
    raw.deviceModelType === 'iPhone 16' ||
    raw.deviceModelType === 'iPhone 17 Air' ||
    raw.deviceModelType === 'iPhone 17 Pro' ||
    raw.deviceModelType === 'iPhone 18 Pro'
      ? raw.deviceModelType
      : 'Android';
  const allowedColors = getColorsForDeviceModel(modelType).map((c) => c.id);
  const normalizedColor: PhoneChassisColor =
    raw.deviceColor && allowedColors.includes(raw.deviceColor)
      ? raw.deviceColor
      : allowedColors[0] || (modelType === 'Android' ? 'navyblue' : 'orange');
  const allowedStorages = getStorageOptionsForDeviceModel(modelType);
  const normalizedStorage: DeviceStorageCapacity =
    raw.deviceStorage && allowedStorages.includes(raw.deviceStorage)
      ? raw.deviceStorage
      : allowedStorages[0] || (modelType === 'Android' ? '64GB' : '256GB');

  const isAndroidProd = modelType === 'Android';
  const androidPhoneName =
    typeof raw.androidPhoneName === 'string' && raw.androidPhoneName.trim()
      ? raw.androidPhoneName.trim()
      : DEFAULT_ANDROID_PHONE_NAME;
  const androidCameraType: AndroidCameraType = isValidAndroidCameraType(raw.androidCameraType)
    ? raw.androidCameraType
    : DEFAULT_ANDROID_CAMERA_TYPE;
  const androidInterfaceType: AndroidInterfaceType = isValidAndroidInterfaceType(
    raw.androidInterfaceType
  )
    ? raw.androidInterfaceType
    : DEFAULT_ANDROID_INTERFACE_TYPE;
  const androidBatteryMah =
    raw.androidBatteryMah !== undefined &&
    Number.isFinite(Number(raw.androidBatteryMah)) &&
    Number(raw.androidBatteryMah) >= 1000
      ? Math.round(Number(raw.androidBatteryMah))
      : DEFAULT_ANDROID_BATTERY_MAH;

  const androidHasSideFingerprint = Boolean(raw.androidHasSideFingerprint);

  return {
    id: raw.id || `p_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    name: raw.name?.trim() || 'Unnamed Product',
    usdPrice: Number.isFinite(usdPriceVal) ? usdPriceVal : 0,
    price: raw.price !== undefined ? Number(raw.price) : usdPriceVal * SHOPIT_USD_RATE,
    category: raw.category || 'Collectibles',
    units: Number.isFinite(unitsVal) ? Math.max(0, unitsVal) : 0,
    stock: Number.isFinite(unitsVal) ? Math.max(0, unitsVal) : 0,
    image: primaryImage,
    images,
    description: raw.description || '',
    rating: raw.rating !== undefined && Number.isFinite(Number(raw.rating)) ? Number(raw.rating) : 4.8,
    creatorUid: raw.creatorUid || localStorage.getItem('shopit_user_uid') || 'local_device_user',
    createdAt: raw.createdAt || Date.now(),
    ...(isDevice
      ? {
          electronicsSubType: 'device' as const,
          deviceUsability,
          ...(isUsableDevice
            ? {
                deviceModelType: modelType,
                deviceColor: normalizedColor,
                deviceStorage: normalizedStorage,
                ...(isAndroidProd
                  ? {
                      androidPhoneName,
                      androidCameraType,
                      androidInterfaceType,
                      androidBatteryMah,
                      androidHasSideFingerprint,
                    }
                  : {}),
              }
            : {}),
        }
      : isSystem && normalizedSystemSpec
        ? {
            electronicsSubType: 'system' as const,
            systemSpec: normalizedSystemSpec,
          }
        : {}),
  };
}

export async function readShopitProductsFromIDB(): Promise<ShopitProduct[]> {
  try {
    const stored = await getHeavyItem<ShopitProduct[]>(SHOPIT_PRODUCTS_IDB_KEY);
    if (Array.isArray(stored)) {
      return stored
        .filter((item) => item && typeof item === 'object')
        .map((item) => normalizeProduct(item));
    }
  } catch (err) {
    console.warn('[Shopit IDB] Failed to read products:', err);
  }
  return [];
}

export async function saveShopitProductsToIDB(products: ShopitProduct[]): Promise<void> {
  await setHeavyItem(SHOPIT_PRODUCTS_IDB_KEY, products);
  window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
}

export function subscribeToShopitProductsIDB(
  callback: (products: ShopitProduct[]) => void
): () => void {
  let cancelled = false;

  const sync = async () => {
    const list = await readShopitProductsFromIDB();
    if (!cancelled) {
      callback(list);
    }
  };

  void sync();
  const handleUpdate = () => {
    void sync();
  };
  window.addEventListener(SHOPIT_PRODUCTS_UPDATED_EVENT, handleUpdate);

  return () => {
    cancelled = true;
    window.removeEventListener(SHOPIT_PRODUCTS_UPDATED_EVENT, handleUpdate);
  };
}

export async function createShopitProductInIDB(
  product: Partial<ShopitProduct> & { name: string; usdPrice: number }
): Promise<ShopitProduct> {
  const normalized = normalizeProduct({
    ...product,
    units: product.units !== undefined ? product.units : product.stock !== undefined ? product.stock : 10,
    stock: product.stock !== undefined ? product.stock : product.units !== undefined ? product.units : 10,
  });

  const existing = await readShopitProductsFromIDB();
  const filtered = existing.filter((p) => p.id !== normalized.id);
  const next = [normalized, ...filtered];
  await saveShopitProductsToIDB(next);
  void import('./icloudSystem')
    .then((m) => m.archiveShopitProductToGlobalCatalog(normalized))
    .catch(() => {});
  return normalized;
}

export async function deleteShopitProductFromIDB(productId: string): Promise<void> {
  const existing = await readShopitProductsFromIDB();
  const next = existing.filter((p) => p.id !== productId);
  await saveShopitProductsToIDB(next);
}

export async function buyShopitProductsInIDB(
  items: { id: string; quantity?: number; qty?: number }[]
): Promise<void> {
  if (!items || items.length === 0) return;

  const qtyById = new Map<string, number>();
  for (const item of items) {
    if (!item.id) continue;
    const buyQty = Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1);
    qtyById.set(item.id, (qtyById.get(item.id) || 0) + buyQty);
  }

  const existing = await readShopitProductsFromIDB();
  const next: ShopitProduct[] = [];

  for (const prod of existing) {
    const bought = qtyById.get(prod.id) || 0;
    if (bought <= 0) {
      next.push(prod);
      continue;
    }
    const currentUnits = prod.units ?? prod.stock ?? 0;
    const remaining = Math.max(0, currentUnits - bought);
    if (remaining > 0) {
      next.push({
        ...prod,
        units: remaining,
        stock: remaining,
      });
    }
    // Products reaching 0 units are automatically removed from the storefront
  }

  await saveShopitProductsToIDB(next);
  // Decrement stock live in Firestore so all players see updated inventory
  void import('./adminPortal')
    .then((m) => m.buyShopitProductsInFirestore(items))
    .catch(() => {});
}

export async function saveShopitPendingTransactionToIDB(
  txData: ShopitPendingCheckoutTx
): Promise<string> {
  try {
    const stored = (await getHeavyItem<ShopitPendingCheckoutTx[]>(SHOPIT_PENDING_TX_IDB_KEY)) || [];
    const next = [txData, ...stored.filter((t) => t && t.id !== txData.id)].slice(0, 50);
    await setHeavyItem(SHOPIT_PENDING_TX_IDB_KEY, next);
  } catch (err) {
    console.warn('[Shopit IDB] Failed to save pending transaction:', err);
  }
  return txData.id;
}

export async function updateShopitPendingTransactionInIDB(
  txId: string,
  updates: Partial<ShopitPendingCheckoutTx>
): Promise<void> {
  try {
    const stored = (await getHeavyItem<ShopitPendingCheckoutTx[]>(SHOPIT_PENDING_TX_IDB_KEY)) || [];
    const next = stored.map((tx) => (tx && tx.id === txId ? { ...tx, ...updates } : tx));
    await setHeavyItem(SHOPIT_PENDING_TX_IDB_KEY, next);
  } catch (err) {
    console.warn('[Shopit IDB] Failed to update pending transaction:', err);
  }
}

/**
 * Reads an uploaded image File into a crisp, memory-friendly Data URL (compressed JPEG/PNG if oversized)
 * so up to 10 high-res photos per product store quickly in IndexedDB and render smoothly.
 */
export function readProductImageFileAsDataUrl(file: File, maxDimension = 1200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Empty image data'));
        return;
      }
      // Keep small images untouched; gently downscale huge camera photos
      if (file.size <= 450 * 1024) {
        resolve(rawUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          canvas.width = 0;
          canvas.height = 0;
          resolve(compressed || rawUrl);
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

// =========================================================================
// SHOPIT DELIVERY ORDERS, WORKING-DAY CALCULATOR & USD SHIPPING TO NIGERIA
// =========================================================================

export function formatChassisColorLabel(color?: PhoneChassisColor | string): string {
  if (!color) return 'Unknown';
  const normalized = String(color).trim().toLowerCase();
  const match = PHONE_CHASSIS_COLOR_OPTIONS.find((opt) => opt.id === normalized);
  if (match) return match.label;
  // Fallback for any unexpected string: capitalize cleanly instead of wrongly returning 'Orange'
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export const BASE_STORAGE_DEVICE_ID = 'base_device_tecno_pop_10';

const BASE_TECNO_POP_10_SVG_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#273e6b"/><stop offset="100%" stop-color="#111f3d"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="#0f172a"/><rect x="34" y="14" width="52" height="92" rx="11" fill="url(#bg)" stroke="#476399" stroke-width="2"/><rect x="40" y="20" width="11" height="28" rx="5.5" fill="#111827" stroke="#334155" stroke-width="1"/><circle cx="45.5" cy="24.5" r="2.6" fill="#020617"/><circle cx="45.5" cy="31" r="2.6" fill="#020617"/><circle cx="45.5" cy="37.5" r="2.6" fill="#020617"/><circle cx="45.5" cy="43.5" r="1.8" fill="#fef08a"/><circle cx="66" cy="33" r="5" fill="#1e293b" stroke="#64748b" stroke-width="1.2"/></svg>`
  );

export function ensureBaseDeviceInStorage(
  inventory: any[],
  activeAccountId?: string | null
): { list: any[]; changed: boolean } {
  const safeInv = Array.isArray(inventory) ? inventory.filter((x) => x && typeof x === 'object') : [];
  const hasBase = safeInv.some((it) => it.id === BASE_STORAGE_DEVICE_ID);
  const anyCurrent = safeInv.some((it) => Boolean(it.isCurrentDevice));

  if (hasBase) {
    let changed = false;
    const updated = safeInv.map((it) => {
      if (it.id !== BASE_STORAGE_DEVICE_ID) return it;
      const needsActivatedFlag = it.hasBeenActivated !== true;
      const needsAccountId = !it.activatedAccountId && activeAccountId;
      const needsCurrentFlag = !anyCurrent && !it.isCurrentDevice;
      if (needsActivatedFlag || needsAccountId || needsCurrentFlag) {
        changed = true;
        return {
          ...it,
          hasBeenActivated: true,
          ...(needsAccountId ? { activatedAccountId: activeAccountId } : {}),
          ...(needsCurrentFlag ? { isCurrentDevice: true } : {}),
        };
      }
      return it;
    });
    return { list: updated, changed };
  }

  const baseDevice = {
    id: BASE_STORAGE_DEVICE_ID,
    productId: BASE_STORAGE_DEVICE_ID,
    name: 'Tecno Pop 10',
    category: 'Electronics',
    electronicsSubType: 'device',
    deviceUsability: 'usable',
    deviceModelType: 'Android',
    androidPhoneName: 'Tecno Pop 10',
    androidCameraType: 'cam6',
    androidInterfaceType: 'waterdrop',
    androidBatteryMah: 5000,
    androidHasSideFingerprint: false,
    deviceColor: 'navyblue',
    deviceStorage: '64GB',
    quantity: 1,
    purchasePrice: 0,
    paidPriceText: 'Base Device',
    purchaseDate: 'Included',
    acquiredTime: 'Base Device',
    image: BASE_TECNO_POP_10_SVG_DATA_URL,
    img: BASE_TECNO_POP_10_SVG_DATA_URL,
    status: 'In Stock',
    hasBeenActivated: true,
    isCurrentDevice: !anyCurrent,
    ...(activeAccountId ? { activatedAccountId: activeAccountId } : {}),
  };

  return { list: [baseDevice, ...safeInv], changed: true };
}

export function addWorkingDays(startMs: number, workingDaysCount: number): number {
  const d = new Date(startMs);
  let counted = 0;
  // Advance calendar day by day, skipping Saturday (6) and Sunday (0).
  // E.g. if start is Saturday: Sunday is skipped, Monday is working day 1,
  // Tuesday is day 2, Wednesday is day 3, Thursday is day 4, Friday is day 5.
  while (counted < workingDaysCount) {
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) {
      counted += 1;
    }
  }
  return d.getTime();
}

export function readShopitOrders(): ShopitDeliveryOrder[] {
  try {
    const raw = localStorage.getItem(SHOPIT_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((o) => o && typeof o === 'object') : [];
  } catch {
    return [];
  }
}

export function writeShopitOrders(orders: ShopitDeliveryOrder[]): void {
  try {
    localStorage.setItem(SHOPIT_ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // ignore quota errors
  }
  void setHeavyItem(SHOPIT_ORDERS_STORAGE_KEY, orders).catch(() => {});
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SHOPIT_ORDERS_UPDATED_EVENT));
  }
}

export function getShopitDeliveryFee(market: 'local' | 'international' | 'NGN' | 'USD'): number {
  return market === 'local' || market === 'NGN' ? SHOPIT_DELIVERY_FEE_NGN : SHOPIT_DELIVERY_FEE_USD;
}

export function buildStorageItemsFromCart(
  rawItems: any[],
  currency: 'NGN' | 'USD',
  timestampMs: number,
  sourceOrderId?: string
): any[] {
  const dt = new Date(timestampMs);
  const acquiredStr = `${dt.toLocaleDateString()} ${dt.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  const results: any[] = [];
  for (const it of rawItems) {
    if (!it || typeof it !== 'object') continue;
    const { images: _dropImages, img: _dropImg, ...compactIt } = it;
    const usdVal = it.usdPrice !== undefined ? Number(it.usdPrice) : Number(it.price || 0);
    const unitPrice = currency === 'NGN' ? usdVal * SHOPIT_USD_RATE : usdVal;
    const paidPriceText =
      currency === 'NGN'
        ? `₦${unitPrice.toLocaleString()}`
        : `$${unitPrice.toLocaleString()}`;
    const qty = Math.max(1, Number(it.quantity ?? it.qty ?? 1) || 1);
    const primaryImg =
      (Array.isArray(it.images) && it.images[0]) || it.image || it.img || DEFAULT_PRODUCT_IMAGE;
    const isUsableDevice =
      it.category === 'Electronics' &&
      it.electronicsSubType === 'device' &&
      it.deviceUsability === 'usable';
    const isSystemUnit =
      it.category === 'Electronics' &&
      it.electronicsSubType === 'system' &&
      Boolean(it.systemSpec);

    if (isUsableDevice || isSystemUnit) {
      for (let u = 0; u < qty; u += 1) {
        results.push({
          ...compactIt,
          id: `inv_${timestampMs}_${u}_${Math.random().toString(36).substring(2, 7)}`,
          productId: it.productId || it.id,
          ...(sourceOrderId ? { sourceOrderId, sourceOrderUnitIndex: u } : {}),
          image: primaryImg,
          purchaseDate: acquiredStr,
          acquiredTime: acquiredStr,
          paidPriceText,
          purchasePrice: unitPrice,
          purchaseCurrency: currency,
          quantity: 1,
          hasBeenActivated: false,
          isCurrentDevice: false,
          status: 'In Stock',
        });
      }
    } else {
      results.push({
        ...compactIt,
        id: `inv_${timestampMs}_${Math.random().toString(36).substring(2, 7)}`,
        productId: it.productId || it.id,
        ...(sourceOrderId ? { sourceOrderId } : {}),
        image: primaryImg,
        purchaseDate: acquiredStr,
        acquiredTime: acquiredStr,
        paidPriceText,
        purchasePrice: unitPrice,
        purchaseCurrency: currency,
        quantity: qty,
        status: 'In Stock',
      });
    }
  }
  return results;
}

export function createShopitDeliveryOrderFromPurchase(params: {
  items: any[];
  currency: 'NGN' | 'USD';
  subtotal: number;
  deliveryFee?: number;
  totalPaid?: number;
  paymentMethod: string;
  orderNumber?: string;
  nowSim?: number;
}): ShopitDeliveryOrder {
  const nowSim = params.nowSim ?? getSimulatedTime();
  const isUSD = params.currency === 'USD';
  const deliveryFee =
    params.deliveryFee ?? (isUSD ? SHOPIT_DELIVERY_FEE_USD : SHOPIT_DELIVERY_FEE_NGN);
  const totalPaid =
    params.totalPaid ??
    (isUSD
      ? Number((params.subtotal + deliveryFee).toFixed(2))
      : Math.round(params.subtotal + deliveryFee));

  // USD (international) products deliver in 5 hours (arriving in Nigeria after 2.5 hours).
  // NGN (local) products deliver in 2–3 hours.
  const shipToNigeriaHours = isUSD ? 2.5 : null;
  const arrivesNigeriaAt = isUSD ? nowSim + 2.5 * 3_600_000 : null;
  const deliveryHours = isUSD ? 5 : Math.random() < 0.5 ? 2 : 3;
  const deliveredAt = nowSim + deliveryHours * 3_600_000;

  const normalizedItems = params.items.map((it: any) => {
    const { images: _dropImages, img: _dropImg, ...compactIt } = it || {};
    return {
      ...compactIt,
      quantity: Math.max(1, Number(it?.quantity ?? it?.qty ?? 1) || 1),
      image:
        (Array.isArray(it?.images) && it.images[0]) ||
        it?.image ||
        it?.img ||
        DEFAULT_PRODUCT_IMAGE,
    };
  });

  const order: ShopitDeliveryOrder = {
    id: `shopit_ord_${nowSim}_${Math.random().toString(36).substring(2, 7)}`,
    orderNumber:
      params.orderNumber || `SHOP-ORD-${Math.floor(100000 + Math.random() * 900000)}`,
    currency: params.currency,
    subtotal: params.subtotal,
    deliveryFee,
    totalPaid,
    paymentMethod: params.paymentMethod,
    purchasedAt: nowSim,
    shipToNigeriaDays: 0,
    shipToNigeriaHours,
    arrivesNigeriaAt,
    deliveryWorkingDays: 0,
    deliveryHours,
    deliveredAt,
    arrivalEmailSent: !isUSD,
    delivered: false,
    syncedToStorage: false,
    status: isUSD ? 'shipping_to_nigeria' : 'out_for_delivery',
    items: normalizedItems,
  };

  const existing = readShopitOrders();
  writeShopitOrders([order, ...existing].slice(0, 80));
  return order;
}

export function formatShopitOrderLineSummary(items: any[]): string {
  return items
    .map((it: any) => {
      const qty = Math.max(1, Number(it.quantity ?? it.qty ?? 1) || 1);
      const spec =
        it.category === 'Electronics' &&
        it.electronicsSubType === 'device' &&
        it.deviceUsability === 'usable'
          ? ` (${
              it.deviceModelType === 'Android'
                ? it.androidPhoneName || 'Tecno Pop 10'
                : it.deviceModelType || 'iPhone 17 Pro'
            } • ${formatChassisColorLabel(it.deviceColor)} • ${it.deviceStorage || '64GB'})`
          : it.category === 'Electronics' && it.electronicsSubType === 'system' && it.systemSpec
            ? ` (${it.systemSpec.brand} · ${it.systemSpec.osName} · ${it.systemSpec.processor} · ${it.systemSpec.storage})`
            : '';
      return `- ${it.name}${spec} × ${qty}`;
    })
    .join('\n');
}

export function syncDeliveredShopitOrdersToStorage(
  inventory: any[],
  ordersOverride?: ShopitDeliveryOrder[]
): { list: any[]; changed: boolean } {
  const safeInv = Array.isArray(inventory) ? inventory.filter((x) => x && typeof x === 'object') : [];
  const orders = ordersOverride ?? readShopitOrders();
  if (orders.length === 0) {
    return { list: safeInv, changed: false };
  }

  let ordersChanged = false;
  const recoveredItems: any[] = [];

  const nextOrders = orders.map((ord) => {
    if (!ord || !ord.delivered || ord.syncedToStorage === true) {
      return ord;
    }

    ordersChanged = true;
    const nonSystemItems = Array.isArray(ord.items)
      ? ord.items.filter(
          (ordIt: any) =>
            !(
              ordIt?.category === 'Electronics' &&
              ordIt?.electronicsSubType === 'system' &&
              Boolean(ordIt?.systemSpec)
            )
        )
      : [];
    const systemItems = Array.isArray(ord.items)
      ? ord.items.filter(
          (ordIt: any) =>
            ordIt?.category === 'Electronics' &&
            ordIt?.electronicsSubType === 'system' &&
            Boolean(ordIt?.systemSpec)
        )
      : [];

    const hasSystemForOrder = safeInv.some(
      (invItem) =>
        invItem?.sourceOrderId === ord.id &&
        invItem?.electronicsSubType === 'system'
    );
    const hasNonSystemForOrder = safeInv.some(
      (invItem) =>
        (invItem?.sourceOrderId === ord.id && invItem?.electronicsSubType !== 'system') ||
        (!invItem?.sourceOrderId &&
          nonSystemItems.some(
            (ordIt: any) =>
              (ordIt?.productId || ordIt?.id) &&
              (invItem?.productId === (ordIt.productId || ordIt.id) || invItem?.id === ordIt.id)
          ))
    );

    const itemsToRecover = [
      ...(!hasSystemForOrder ? systemItems : []),
      ...(!hasNonSystemForOrder ? nonSystemItems : []),
    ];

    if (itemsToRecover.length > 0) {
      const batch = buildStorageItemsFromCart(
        itemsToRecover,
        ord.currency,
        ord.deliveredAt || Date.now(),
        ord.id
      );
      recoveredItems.push(...batch);
    }

    return {
      ...ord,
      syncedToStorage: true,
    };
  });

  if (ordersChanged) {
    writeShopitOrders(nextOrders);
  }

  if (recoveredItems.length === 0) {
    return { list: safeInv, changed: false };
  }

  return {
    list: [...recoveredItems, ...safeInv],
    changed: true,
  };
}

export function registerPurchasedSystemsImmediately(
  rawItems: any[],
  currency: 'NGN' | 'USD',
  timestampMs: number,
  sourceOrderId: string
): void {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return;
  const systemItems = rawItems.filter(
    (it) =>
      it &&
      typeof it === 'object' &&
      it.category === 'Electronics' &&
      it.electronicsSubType === 'system' &&
      Boolean(it.systemSpec)
  );
  if (systemItems.length === 0) return;

  let currentInv: any[] = [];
  try {
    const saved = localStorage.getItem('storage_inventory');
    currentInv = saved ? JSON.parse(saved) : [];
    if (!Array.isArray(currentInv)) currentInv = [];
  } catch {
    currentInv = [];
  }

  const alreadyStored = currentInv.some(
    (x) => x?.sourceOrderId === sourceOrderId && x?.electronicsSubType === 'system'
  );
  if (alreadyStored) return;

  const built = buildStorageItemsFromCart(systemItems, currency, timestampMs, sourceOrderId);
  if (built.length === 0) return;

  const nextInv = [...built, ...currentInv];
  try {
    localStorage.setItem('storage_inventory', JSON.stringify(nextInv));
  } catch {
    // ignore quota error
  }
  void setHeavyItem('storage_inventory', nextInv).catch(() => {});
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('storage_inventory_updated'));
  }
}

export function processShopitDeliveriesTick(nowSim = getSimulatedTime()): void {
  const orders = readShopitOrders();
  if (orders.length === 0) return;

  let changed = false;
  const arrivedOrders: ShopitDeliveryOrder[] = [];
  const deliveredOrders: ShopitDeliveryOrder[] = [];

  const nextOrders = orders.map((ord) => {
    if (!ord) return ord;

    let updated = { ...ord };

    // 1. USD shipment arrived in Nigeria after 2-3 days -> notify user & start local working-day delivery countdown
    if (
      !updated.delivered &&
      updated.currency === 'USD' &&
      updated.arrivesNigeriaAt !== null &&
      !updated.arrivalEmailSent &&
      nowSim >= updated.arrivesNigeriaAt
    ) {
      changed = true;
      updated.arrivalEmailSent = true;
      if (nowSim < updated.deliveredAt) {
        updated.status = 'out_for_delivery';
      }
      arrivedOrders.push(updated);
    }

    // 2. Final local delivery completed (3-5 working days) -> release to Storage & notify user
    if (nowSim >= updated.deliveredAt && !updated.delivered) {
      changed = true;
      updated.delivered = true;
      updated.syncedToStorage = true;
      updated.status = 'delivered';
      deliveredOrders.push(updated);
    }

    return updated;
  });

  if (!changed) {
    // Also reconcile any legacy delivered orders whose items were dropped before syncedToStorage existed
    let currentInv: any[] = [];
    try {
      const saved = localStorage.getItem('storage_inventory');
      currentInv = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(currentInv)) currentInv = [];
    } catch {
      currentInv = [];
    }
    const { list: reconciledInv, changed: invReconciled } =
      syncDeliveredShopitOrdersToStorage(currentInv, orders);
    if (invReconciled) {
      const { list: nextInv } = ensureBaseDeviceInStorage(
        reconciledInv,
        localStorage.getItem('ios_icloud_active_id_v1')
      );
      try {
        localStorage.setItem('storage_inventory', JSON.stringify(nextInv));
      } catch {
        // ignore quota error
      }
      void setHeavyItem('storage_inventory', nextInv).catch(() => {});
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('storage_inventory_updated'));
      }
    }
    return;
  }

  writeShopitOrders(nextOrders);

  const userEmail = localStorage.getItem('mail_user_email') || 'princeetim37@gmail.com';
  const userName = localStorage.getItem('mail_user_name') || 'Edward Azubuike';

  for (const ord of arrivedOrders) {
    const etaDate = new Date(ord.deliveredAt).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const itemLines = formatShopitOrderLineSummary(ord.items);
    const transitLabel =
      ord.shipToNigeriaHours != null
        ? `${ord.shipToNigeriaHours} hours`
        : `${ord.shipToNigeriaDays || 2.5} hours`;
    const remainingLabel =
      ord.deliveryHours != null
        ? `${Math.max(1, ord.deliveryHours - (ord.shipToNigeriaHours ?? 2.5))} hours`
        : '2.5 hours';

    pushSystemNotification({
      appName: 'Shopit',
      title: 'Shipment Arrived in Nigeria',
      messagePreview: `Order ${ord.orderNumber} arrived in Nigeria! Final delivery in ~${remainingLabel}.`,
      createdAt: nowSim,
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('send_virtual_mail', {
          detail: {
            sender: 'Shopit Logistics',
            senderEmail: 'shipping@shopit.com',
            senderPhoto: '✈️',
            toName: userName,
            toEmail: userEmail,
            subject: `Your Shopit Order Has Arrived in Nigeria (${ord.orderNumber})`,
            preview: `Cleared international transit in ${transitLabel}. Arriving in ~${remainingLabel}.`,
            body: `Hi ${userName},\n\nGreat news! Your international Shopit order (${ord.orderNumber}) has arrived in Nigeria after ${transitLabel} of international transit.\n\nFinal local delivery is underway (estimated arrival: ${etaDate}).\n\nItems in shipment:\n${itemLines}\n\nYou will receive another email as soon as your package is delivered to your Storage App.\n\nShopit Global Logistics`,
          },
        })
      );
    }
  }

  if (deliveredOrders.length > 0) {
    let currentInv: any[] = [];
    try {
      const saved = localStorage.getItem('storage_inventory');
      currentInv = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(currentInv)) currentInv = [];
    } catch {
      currentInv = [];
    }

    const newlyStoredItems: any[] = [];
    for (const ord of deliveredOrders) {
      const hasSystemForOrder = currentInv.some(
        (x) => x?.sourceOrderId === ord.id && x?.electronicsSubType === 'system'
      );
      const pendingItems = hasSystemForOrder
        ? ord.items.filter(
            (it: any) =>
              !(
                it?.category === 'Electronics' &&
                it?.electronicsSubType === 'system' &&
                Boolean(it?.systemSpec)
              )
          )
        : ord.items;
      if (pendingItems.length > 0) {
        const batch = buildStorageItemsFromCart(pendingItems, ord.currency, ord.deliveredAt, ord.id);
        newlyStoredItems.push(...batch);
      }

      const itemLines = formatShopitOrderLineSummary(ord.items);
      pushSystemNotification({
        appName: 'Shopit',
        title: 'Order Delivered to Storage',
        messagePreview: `Order ${ord.orderNumber} has been delivered! Check your Storage App.`,
        createdAt: nowSim,
      });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('send_virtual_mail', {
            detail: {
              sender: 'Shopit Delivery',
              senderEmail: 'orders@shopit.com',
              senderPhoto: '📦',
              toName: userName,
              toEmail: userEmail,
              subject: `Your Shopit Order Has Been Delivered (${ord.orderNumber})`,
              preview: `${ord.items.length} item(s) delivered to your Storage App.`,
              body: `Hi ${userName},\n\nYour Shopit order (${ord.orderNumber}) has been delivered!\n\nDelivered Items:\n${itemLines}\n\nDelivery Fee Paid: ${
                ord.currency === 'NGN'
                  ? `₦${ord.deliveryFee.toLocaleString()}`
                  : `$${ord.deliveryFee.toFixed(2)}`
              }\nTotal Paid: ${
                ord.currency === 'NGN'
                  ? `₦${ord.totalPaid.toLocaleString()}`
                  : `$${ord.totalPaid.toLocaleString()}`
              }\n\nAll delivered items are now stored safely in your Storage App.\n\nThank you for shopping with Shopit!`,
            },
          })
        );
      }
    }

    const merged = [...newlyStoredItems, ...currentInv];
    const { list: nextInv } = ensureBaseDeviceInStorage(
      merged,
      localStorage.getItem('ios_icloud_active_id_v1')
    );
    try {
      localStorage.setItem('storage_inventory', JSON.stringify(nextInv));
    } catch {
      // ignore quota error
    }
    void setHeavyItem('storage_inventory', nextInv).catch(() => {});
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage_inventory_updated'));
    }
  }
}

