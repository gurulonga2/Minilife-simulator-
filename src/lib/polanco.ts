import { getHeavyItem, setHeavyItem, removeHeavyItem } from './db';
import { MailAttachment } from '../types';
import { getSimulatedTime } from './time';

export type CarType =
  | 'SUV'
  | 'Sedan'
  | 'Coupe'
  | 'Truck'
  | 'Hatchback'
  | 'Convertible'
  | 'Van'
  | 'Wagon'
  | 'Sports'
  | 'Luxury';

export const CAR_TYPES: CarType[] = [
  'SUV',
  'Sedan',
  'Coupe',
  'Truck',
  'Hatchback',
  'Convertible',
  'Van',
  'Wagon',
  'Sports',
  'Luxury',
];

export type CarCondition = 'Used' | 'Brand New';
export type CarCountry = 'Abroad' | 'Nigeria';

export interface PolancoVehicle {
  id: string;
  name: string;
  carType: CarType;
  condition: CarCondition;
  country: CarCountry;
  description: string;
  price: number;
  imageCount: number;
  imageIds: string[];
  createdAt: number;
}

export interface PolancoFeeBreakdown {
  isForeign: boolean;
  currency: 'USD' | 'NGN';
  symbol: '$' | '₦';
  basePrice: number;
  shippingFee: number;
  clearingFee: number;
  borderFee: number;
  portFee: number;
  customDutyFee: number;
  totalAmount: number;
}

export interface PolancoCheckoutSession {
  sessionId: string;
  vehicle: PolancoVehicle;
  accountNumber: string;
  accountName: 'Polanco Motors';
  bankHint: string;
  swiftCode: string;
  breakdown: PolancoFeeBreakdown;
  createdAt: number;
}

export type GarageHealthStatus = 'Good' | 'Damaged' | 'Extremely Damaged';

export interface GarageVehicle extends PolancoVehicle {
  purchaseId: string;
  accountNumber: string;
  breakdown: PolancoFeeBreakdown;
  purchasedAt: number;
  deliveryTimestamp: number;
  deliveryAt: number;
  deliveryDays: 1 | 3;
  buyerName: string;
  fuel: number;
  tankCapacity: number;
  healthStatus: GarageHealthStatus;
  location: string;
  efficiencyKmPerLiter: number;
}

export interface GarageCheckoutRefuelItem {
  purchaseId: string;
  carName: string;
  liters: number;
}

export interface GarageCheckoutSession {
  sessionId: string;
  sessionType: 'refuel' | 'repair';
  accountNumber: string;
  accountName: 'Garage Services' | 'Garage Mechanics';
  totalAmount: number;
  createdAt: number;
  refuelItems?: GarageCheckoutRefuelItem[];
  repairVehicle?: {
    purchaseId: string;
    carName: string;
    condition: CarCondition;
    healthStatus: GarageHealthStatus;
  };
}

export const POLANCO_INVENTORY_KEY = 'polancoInventory';
export const USER_GARAGE_KEY = 'userGarage';
export const POLANCO_CHECKOUT_KEY = 'polancoCheckoutSession';
export const POLANCO_USERNAME_KEY = 'polancoUserName';
export const POLANCO_THEME_KEY = 'polancoTheme';
export const GARAGE_THEME_KEY = 'garageTheme';
export const GARAGE_CHECKOUT_KEY = 'garageCheckoutSession';
export const POLANCO_CONSUMED_TX_KEY = 'polanco_consumed_tx_ids';

export const POLANCO_INVENTORY_EVENT = 'polanco_inventory_updated';
export const POLANCO_GARAGE_EVENT = 'polanco_garage_updated';
export const POLANCO_CHECKOUT_EVENT = 'polanco_checkout_updated';
export const GARAGE_CHECKOUT_EVENT = 'garage_checkout_updated';
export const GARAGE_THEME_EVENT = 'garage_theme_updated';

export const LOCAL_DELIVERY_MS = 86_400_000; // 24 hours (1 day)
export const FOREIGN_DELIVERY_MS = 259_200_000; // 72 hours (3 days)
export const FUEL_PRICE_PER_LITER_NGN = 1200;
export const USD_TO_NGN_RATE = 1500;

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatPolancoPrice(amount: number, currency: 'USD' | 'NGN'): string {
  const num = Number(amount) || 0;
  if (currency === 'NGN') {
    return `₦${num.toLocaleString('en-NG', {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getVehicleCurrency(country: CarCountry): 'USD' | 'NGN' {
  return country === 'Nigeria' ? 'NGN' : 'USD';
}

export function calculatePolancoBreakdown(vehicle: Pick<PolancoVehicle, 'country' | 'price'>): PolancoFeeBreakdown {
  const basePrice = Math.max(0, Number(vehicle.price) || 0);
  const isForeign = vehicle.country === 'Abroad';
  const currency: 'USD' | 'NGN' = isForeign ? 'USD' : 'NGN';
  const symbol: '$' | '₦' = isForeign ? '$' : '₦';

  if (!isForeign) {
    return {
      isForeign: false,
      currency,
      symbol,
      basePrice,
      shippingFee: 0,
      clearingFee: 0,
      borderFee: 0,
      portFee: 0,
      customDutyFee: 0,
      totalAmount: Number(basePrice.toFixed(2)),
    };
  }

  const shippingFee = Number((basePrice * 0.15).toFixed(2));
  const clearingFee = Number((basePrice * 0.05).toFixed(2));
  const borderFee = Number((basePrice * 0.07).toFixed(2));
  const portFee = Number((basePrice * 0.09).toFixed(2));
  const customDutyFee = Number((basePrice * 0.04).toFixed(2));
  const totalAmount = Number(
    (basePrice + shippingFee + clearingFee + borderFee + portFee + customDutyFee).toFixed(2)
  );

  return {
    isForeign: true,
    currency,
    symbol,
    basePrice,
    shippingFee,
    clearingFee,
    borderFee,
    portFee,
    customDutyFee,
    totalAmount,
  };
}

export function generateTenDigitAccountNumber(): string {
  return String(Math.floor(1000000000 + Math.random() * 9000000000));
}

export const generateSixDigitAccountNumber = generateTenDigitAccountNumber;

export function computeTankCapacityForCarType(carType: CarType): number {
  const randInt = (min: number, max: number) =>
    Math.floor(min + Math.random() * (max - min + 1));

  switch (carType) {
    case 'Hatchback':
    case 'Coupe':
    case 'Convertible':
      return randInt(50, 85);
    case 'Sedan':
    case 'Wagon':
    case 'Sports':
      return randInt(75, 125);
    case 'Luxury':
    case 'SUV':
    case 'Van':
      return randInt(105, 165);
    case 'Truck':
      return randInt(145, 200);
    default:
      return randInt(50, 200);
  }
}

export function computeRandomFuelEfficiency(): number {
  // Consumes 1 liter per 5 to 15 km
  return Math.floor(5 + Math.random() * 11);
}

// ==========================================
// IndexedDB Image Storage Helpers
// ==========================================

export async function readImageFileAsDataUrl(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file'));
      }
    };
    reader.onerror = () => reject(reader.error || new Error('Image read failed'));
    reader.readAsDataURL(file);
  });

  // Light optimization via canvas while keeping sharp quality
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = rawDataUrl;
    });

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', 0.84);
  } catch {
    return rawDataUrl;
  }
}

export async function saveVehicleImagesToDB(vehicleId: string, dataUrls: string[]): Promise<string[]> {
  const limited = dataUrls.slice(0, 10);
  const imageIds: string[] = [];
  await setHeavyItem(`polanco_car_images_${vehicleId}`, limited);
  for (let i = 0; i < limited.length; i++) {
    const imgId = `polanco_img_${vehicleId}_${i}`;
    imageIds.push(imgId);
    await setHeavyItem(imgId, limited[i]);
  }
  return imageIds;
}

export async function loadVehicleImagesFromDB(vehicleId: string, imageIds?: string[]): Promise<string[]> {
  const bundle = await getHeavyItem<string[]>(`polanco_car_images_${vehicleId}`);
  if (Array.isArray(bundle) && bundle.length > 0) {
    return bundle.filter((item) => typeof item === 'string' && item.length > 0);
  }

  if (Array.isArray(imageIds) && imageIds.length > 0) {
    const loaded: string[] = [];
    for (const id of imageIds) {
      const val = await getHeavyItem<string>(id);
      if (typeof val === 'string' && val.length > 0) {
        loaded.push(val);
      }
    }
    return loaded;
  }

  return [];
}

export async function deleteVehicleImagesFromDB(vehicleId: string, imageIds?: string[]): Promise<void> {
  await removeHeavyItem(`polanco_car_images_${vehicleId}`);
  if (Array.isArray(imageIds)) {
    for (const id of imageIds) {
      await removeHeavyItem(id);
    }
  }
}

// ==========================================
// LocalStorage State Helpers
// ==========================================

export function readPolancoInventory(): PolancoVehicle[] {
  try {
    const raw = localStorage.getItem(POLANCO_INVENTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writePolancoInventory(items: PolancoVehicle[]): void {
  localStorage.setItem(POLANCO_INVENTORY_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
  if (Array.isArray(items) && items.length > 0) {
    void import('./icloudSystem')
      .then(async (m) => {
        for (const v of items) {
          await m.archivePolancoVehicleToGlobalCatalog(v);
        }
      })
      .catch(() => {});
  }
}

export function normalizeGarageVehicle(raw: any): GarageVehicle {
  const tankCap =
    typeof raw?.tankCapacity === 'number' && Number.isFinite(raw.tankCapacity)
      ? Math.max(50, Math.min(200, Math.round(raw.tankCapacity)))
      : computeTankCapacityForCarType(raw?.carType || 'SUV');

  const fuelVal =
    typeof raw?.fuel === 'number' && Number.isFinite(raw.fuel)
      ? Math.max(0, Math.min(tankCap, Number(raw.fuel)))
      : 0;

  const health: GarageHealthStatus =
    raw?.healthStatus === 'Damaged' || raw?.healthStatus === 'Extremely Damaged'
      ? raw.healthStatus
      : 'Good';

  const loc =
    typeof raw?.location === 'string' && raw.location.trim().length > 0
      ? raw.location
      : 'Garage';

  const eff =
    typeof raw?.efficiencyKmPerLiter === 'number' &&
    raw.efficiencyKmPerLiter >= 5 &&
    raw.efficiencyKmPerLiter <= 15
      ? raw.efficiencyKmPerLiter
      : computeRandomFuelEfficiency();

  return {
    ...raw,
    fuel: fuelVal,
    tankCapacity: tankCap,
    healthStatus: health,
    location: loc,
    efficiencyKmPerLiter: eff,
  };
}

export function readUserGarage(): GarageVehicle[] {
  try {
    const raw = localStorage.getItem(USER_GARAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    let mutated = false;
    const normalized = parsed.map((item) => {
      if (
        typeof item?.fuel !== 'number' ||
        typeof item?.tankCapacity !== 'number' ||
        !item?.healthStatus ||
        !item?.location ||
        typeof item?.efficiencyKmPerLiter !== 'number'
      ) {
        mutated = true;
      }
      return normalizeGarageVehicle(item);
    });
    if (mutated) {
      localStorage.setItem(USER_GARAGE_KEY, JSON.stringify(normalized));
    }
    return normalized;
  } catch {
    return [];
  }
}

export function writeUserGarage(items: GarageVehicle[]): void {
  localStorage.setItem(USER_GARAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(POLANCO_GARAGE_EVENT));
}

export function readPolancoCheckoutSession(): PolancoCheckoutSession | null {
  try {
    const raw = localStorage.getItem(POLANCO_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.accountNumber || !parsed.vehicle || !parsed.breakdown) return null;
    return parsed as PolancoCheckoutSession;
  } catch {
    return null;
  }
}

export function writePolancoCheckoutSession(session: PolancoCheckoutSession | null): void {
  if (session) {
    localStorage.setItem(POLANCO_CHECKOUT_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(POLANCO_CHECKOUT_KEY);
  }
  window.dispatchEvent(new Event(POLANCO_CHECKOUT_EVENT));
}

export function readGarageCheckoutSession(): GarageCheckoutSession | null {
  try {
    const raw = localStorage.getItem(GARAGE_CHECKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.accountNumber || !parsed.sessionType || !parsed.totalAmount) {
      return null;
    }
    return parsed as GarageCheckoutSession;
  } catch {
    return null;
  }
}

export function writeGarageCheckoutSession(session: GarageCheckoutSession | null): void {
  if (session) {
    localStorage.setItem(GARAGE_CHECKOUT_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(GARAGE_CHECKOUT_KEY);
  }
  window.dispatchEvent(new Event(GARAGE_CHECKOUT_EVENT));
}

export function readPolancoUserName(): string {
  const saved = localStorage.getItem(POLANCO_USERNAME_KEY);
  if (saved && saved.trim()) return saved.trim();
  const fn = localStorage.getItem('ios_firstName') || 'Edward';
  const ln = localStorage.getItem('ios_lastName') || 'Azubuike';
  return `${fn} ${ln}`.trim();
}

export function writePolancoUserName(name: string): void {
  localStorage.setItem(POLANCO_USERNAME_KEY, name);
}

export function readPolancoTheme(): 'light' | 'dark' {
  return localStorage.getItem(POLANCO_THEME_KEY) === 'dark' ? 'dark' : 'light';
}

export function writePolancoTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem(POLANCO_THEME_KEY, theme);
}

export function readGarageTheme(): 'light' | 'dark' {
  return localStorage.getItem(GARAGE_THEME_KEY) === 'light' ? 'light' : 'dark';
}

export function writeGarageTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem(GARAGE_THEME_KEY, theme);
  window.dispatchEvent(new Event(GARAGE_THEME_EVENT));
}

export function readConsumedTxIds(): string[] {
  try {
    const raw = localStorage.getItem(POLANCO_CONSUMED_TX_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markTxIdConsumed(txId: string): void {
  const existing = readConsumedTxIds();
  if (!existing.includes(txId)) {
    const next = [txId, ...existing].slice(0, 100);
    localStorage.setItem(POLANCO_CONSUMED_TX_KEY, JSON.stringify(next));
  }
}

// ==========================================
// Inter-App Transaction Listener
// ==========================================

export function findMatchingPolancoTransfer(session: PolancoCheckoutSession): string | null {
  const targetAcct = String(session.accountNumber).trim();
  const targetAmount = Number(session.breakdown.totalAmount);
  const consumed = new Set(readConsumedTxIds());

  if (session.breakdown.currency === 'NGN') {
    // Check MoniPay transaction history
    try {
      const raw = localStorage.getItem('monipay_transactions');
      const txs = raw ? JSON.parse(raw) : [];
      if (Array.isArray(txs)) {
        for (const tx of txs) {
          if (!tx || typeof tx !== 'object') continue;
          const txId = String(tx.id || '');
          if (!txId || consumed.has(txId)) continue;
          const isOutbound = tx.type === 'outbound' || tx.txType === 'Send';
          if (!isOutbound) continue;
          if (tx.processingStatus && tx.processingStatus !== 'Successful') continue;
          const acctMatch = String(tx.accountNo || '').trim() === targetAcct;
          const amtMatch = Math.abs(Number(tx.amount) - targetAmount) < 0.5;
          if (acctMatch && amtMatch) {
            return txId;
          }
        }
      }
    } catch {
      // ignore parse errors
    }
    return null;
  }

  // Foreign USD -> Check Polynational wire history & transaction ledger
  try {
    const rawHistory = localStorage.getItem('polynational_wire_history');
    const history = rawHistory ? JSON.parse(rawHistory) : [];
    if (Array.isArray(history)) {
      for (let i = 0; i < history.length; i++) {
        const rec = history[i];
        if (!rec || typeof rec !== 'object') continue;
        const recId = String(rec.id || `pn_hist_${rec.accountNumber || rec.iban}_${rec.amount}_${rec.timestamp || i}`);
        if (consumed.has(recId)) continue;
        const acct = String(rec.accountNumber || rec.iban || '').trim();
        const acctMatch = acct === targetAcct;
        const amtMatch = Math.abs(Number(rec.amount) - targetAmount) < 0.05;
        const currencyOk = !rec.currency || String(rec.currency).toUpperCase() === 'USD';
        if (acctMatch && amtMatch && currencyOk) {
          return recId;
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  try {
    const rawPnTxs = localStorage.getItem('polynational_transactions');
    const pnTxs = rawPnTxs ? JSON.parse(rawPnTxs) : [];
    if (Array.isArray(pnTxs)) {
      for (const tx of pnTxs) {
        if (!tx || typeof tx !== 'object') continue;
        const txId = String(tx.id || '');
        if (!txId || consumed.has(txId)) continue;
        if (tx.type !== 'Debit') continue;
        const acct = String(tx.accountNumber || tx.iban || '').trim();
        const acctMatch = acct === targetAcct;
        const amtMatch = Math.abs(Number(tx.amount) - targetAmount) < 0.05;
        const currencyOk = !tx.currency || String(tx.currency).toUpperCase() === 'USD';
        if (acctMatch && amtMatch && currencyOk) {
          return txId;
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  return null;
}

// ==========================================
// Purchase Finalization & Gmail Receipt
// ==========================================

export function buildPolancoReceiptEmail(garageItem: GarageVehicle, systemTime: Date): {
  subject: string;
  preview: string;
  body: string;
  htmlBody: string;
  attachment: MailAttachment;
} {
  const { breakdown } = garageItem;
  const currency = breakdown.currency;
  const buyer = escapeHtml(garageItem.buyerName);
  const carName = escapeHtml(garageItem.name);
  const carType = escapeHtml(garageItem.carType);
  const condition = escapeHtml(garageItem.condition);
  const originLabel = garageItem.country === 'Abroad' ? 'Foreign Import (Abroad)' : 'Local Dealership (Nigeria)';
  const etaDate = new Date(garageItem.deliveryAt).toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const purchaseDate = new Date(garageItem.purchasedAt).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const deliveryWindow =
    garageItem.deliveryDays === 1
      ? '1 Day (24 Hours Express Local Dispatch)'
      : '3 Days (72 Hours Priority Air & Sea Import Clearance)';

  const subject = `Purchase Confirmed: ${garageItem.name} — Polanco Motors Official Receipt`;
  const preview = `Dear ${garageItem.buyerName}, your payment of ${formatPolancoPrice(breakdown.totalAmount, currency)} for the ${garageItem.name} has been verified. Delivery in ${garageItem.deliveryDays === 1 ? '1 day' : '3 days'}.`;

  const feeRowsHtml = breakdown.isForeign
    ? `
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">Vehicle Base Price</td>
        <td style="padding:8px 0;text-align:right;font-weight:700;color:#18181b;border-bottom:1px solid #e4e4e7;">${formatPolancoPrice(breakdown.basePrice, 'USD')}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">International Freight &amp; Shipping (15%)</td>
        <td style="padding:8px 0;text-align:right;font-weight:600;color:#18181b;border-bottom:1px solid #e4e4e7;">${formatPolancoPrice(breakdown.shippingFee, 'USD')}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">Customs Clearing Agency Fee (5%)</td>
        <td style="padding:8px 0;text-align:right;font-weight:600;color:#18181b;border-bottom:1px solid #e4e4e7;">${formatPolancoPrice(breakdown.clearingFee, 'USD')}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">Cross-Border Transit Levy (7%)</td>
        <td style="padding:8px 0;text-align:right;font-weight:600;color:#18181b;border-bottom:1px solid #e4e4e7;">${formatPolancoPrice(breakdown.borderFee, 'USD')}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">Port Terminal &amp; Handling Charge (9%)</td>
        <td style="padding:8px 0;text-align:right;font-weight:600;color:#18181b;border-bottom:1px solid #e4e4e7;">${formatPolancoPrice(breakdown.portFee, 'USD')}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">Federal Custom Import Duty (4%)</td>
        <td style="padding:8px 0;text-align:right;font-weight:600;color:#18181b;border-bottom:1px solid #e4e4e7;">${formatPolancoPrice(breakdown.customDutyFee, 'USD')}</td>
      </tr>`
    : `
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">Vehicle Base Price (Local Dealership Stock)</td>
        <td style="padding:8px 0;text-align:right;font-weight:700;color:#18181b;border-bottom:1px solid #e4e4e7;">${formatPolancoPrice(breakdown.basePrice, 'NGN')}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;color:#52525b;border-bottom:1px solid #e4e4e7;">Import, Clearing &amp; Duty Surcharges</td>
        <td style="padding:8px 0;text-align:right;font-weight:600;color:#16a34a;border-bottom:1px solid #e4e4e7;">₦0.00 (Waived)</td>
      </tr>`;

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e4e4e7;">
      <div style="background:linear-gradient(135deg,#09090b 0%,#18181b 60%,#78350f 100%);padding:18px 16px;color:#ffffff;">
        <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#fbbf24;font-weight:800;">Polanco Motors • Luxury &amp; Import Auto Group</div>
        <h2 style="margin:6px 0 2px;font-size:16px;font-weight:800;letter-spacing:-0.3px;">Official Vehicle Purchase &amp; Dispatch Receipt</h2>
        <div style="font-size:11px;color:#d4d4d8;">Order Ref: ${escapeHtml(garageItem.purchaseId)} • ${escapeHtml(purchaseDate)}</div>
      </div>

      <div style="padding:16px;font-size:12px;line-height:1.6;">
        <p style="margin:0 0 10px;">Dear <strong>${buyer}</strong>,</p>
        <p style="margin:0 0 12px;color:#3f3f46;">
          Congratulations on acquiring your <strong>${carName}</strong> from <strong>Polanco Motors</strong>. Our Automated Escrow Treasury has verified and cleared your transfer to settlement account <strong>#${escapeHtml(garageItem.accountNumber)} (Polanco Motors)</strong>. Your title allocation, inspection dossier, and logistics dispatch have been activated immediately.
        </p>

        <div style="background:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:12px;margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#71717a;font-weight:800;margin-bottom:8px;">Vehicle Specifications</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11.5px;">
            <div><span style="color:#71717a;">Model:</span><br/><strong>${carName}</strong></div>
            <div><span style="color:#71717a;">Body Type:</span><br/><strong>${carType}</strong></div>
            <div><span style="color:#71717a;">Condition:</span><br/><strong>${condition}</strong></div>
            <div><span style="color:#71717a;">Origin Channel:</span><br/><strong>${originLabel}</strong></div>
          </div>
        </div>

        <div style="margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#71717a;font-weight:800;margin-bottom:6px;">Itemized Financial Breakdown</div>
          <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
            ${feeRowsHtml}
            <tr>
              <td style="padding:10px 0 4px;font-weight:800;font-size:13px;color:#09090b;">Total Amount Settled (${currency})</td>
              <td style="padding:10px 0 4px;text-align:right;font-weight:900;font-size:14px;color:#15803d;">${formatPolancoPrice(breakdown.totalAmount, currency)}</td>
            </tr>
          </table>
        </div>

        <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:12px;margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#92400e;font-weight:800;margin-bottom:4px;">Delivery &amp; Garage Schedule</div>
          <p style="margin:0;color:#78350f;font-size:11.5px;">
            <strong>Timeframe:</strong> ${deliveryWindow}<br/>
            <strong>Estimated Garage Arrival:</strong> ${escapeHtml(etaDate)}<br/>
            You can track your live delivery countdown inside <strong>The Garage</strong> app on your Home Screen.
          </p>
        </div>

        <p style="margin:12px 0 0;color:#52525b;font-size:11px;">
          Please download and retain the attached <strong>Polanco_Purchase_Agreement.pdf</strong> for customs inspection, registration plates, and warranty verification. Thank you for trusting Polanco Motors.
        </p>
        <p style="margin:10px 0 0;font-weight:700;color:#18181b;">
          Warm regards,<br/>
          Polanco Motors Logistics &amp; Sales Desk<br/>
          <span style="font-weight:500;color:#71717a;font-size:10.5px;">sales@polancomotors.com</span>
        </p>
      </div>
    </div>
  `;

  const agreementContentHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Polanco_Purchase_Agreement - ${escapeHtml(garageItem.name)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 760px; margin: 40px auto; padding: 32px; color: #18181b; border: 1px solid #d4d4d8; }
  h1 { font-size: 22px; margin: 0 0 6px; }
  .badge { display:inline-block; background:#fef3c7; color:#92400e; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:700; }
  table { width:100%; border-collapse:collapse; margin-top:16px; }
  td { padding:10px 4px; border-bottom:1px solid #e4e4e7; font-size:13px; }
  .total { font-size:16px; font-weight:800; color:#15803d; }
</style>
</head>
<body>
  <div class="badge">OFFICIAL IMPORT &amp; TITLE AGREEMENT</div>
  <h1>Polanco Motors Vehicle Purchase Agreement</h1>
  <p>Order Reference: <strong>${escapeHtml(garageItem.purchaseId)}</strong> | Issued: ${escapeHtml(purchaseDate)}</p>
  <p>Buyer of Record: <strong>${buyer}</strong> | Payment Account: <strong>Polanco Motors (#${escapeHtml(garageItem.accountNumber)})</strong></p>
  <p>Vehicle: <strong>${carName}</strong> (${carType} • ${condition} • ${originLabel})</p>
  <table>
    ${feeRowsHtml}
    <tr><td class="total">Total Paid (${currency})</td><td class="total" style="text-align:right;">${formatPolancoPrice(breakdown.totalAmount, currency)}</td></tr>
  </table>
  <p style="margin-top:20px;"><strong>Delivery Commitment:</strong> ${deliveryWindow}. Scheduled ETA: ${escapeHtml(etaDate)}.</p>
  <p style="margin-top:28px;font-size:12px;color:#52525b;">Digitally countersigned by Polanco Motors Escrow &amp; Customs Division (sales@polancomotors.com) at ${escapeHtml(systemTime.toISOString())}.</p>
</body>
</html>`;

  const plainBody = [
    `Dear ${garageItem.buyerName},`,
    ``,
    `Congratulations on purchasing your ${garageItem.name} (${garageItem.carType}, ${garageItem.condition}) from Polanco Motors!`,
    `Order Reference: ${garageItem.purchaseId}`,
    `Settlement Account: Polanco Motors (#${garageItem.accountNumber})`,
    `Base Price: ${formatPolancoPrice(breakdown.basePrice, currency)}`,
    ...(breakdown.isForeign
      ? [
          `Shipping (15%): ${formatPolancoPrice(breakdown.shippingFee, 'USD')}`,
          `Clearing (5%): ${formatPolancoPrice(breakdown.clearingFee, 'USD')}`,
          `Border (7%): ${formatPolancoPrice(breakdown.borderFee, 'USD')}`,
          `Port (9%): ${formatPolancoPrice(breakdown.portFee, 'USD')}`,
          `Custom Duty (4%): ${formatPolancoPrice(breakdown.customDutyFee, 'USD')}`,
        ]
      : []),
    `Total Paid: ${formatPolancoPrice(breakdown.totalAmount, currency)}`,
    `Delivery Timeframe: ${deliveryWindow}`,
    `Estimated Arrival: ${etaDate}`,
    ``,
    `Warm regards,`,
    `Polanco Motors <sales@polancomotors.com>`,
  ].join('\n');

  return {
    subject,
    preview,
    body: plainBody,
    htmlBody,
    attachment: {
      filename: 'Polanco_Purchase_Agreement.pdf',
      title: `Polanco Motors Purchase Agreement — ${garageItem.name}`,
      contentHtml: agreementContentHtml,
      fileSize: '284 KB',
      agreementData: {
        purchaseId: garageItem.purchaseId,
        buyerName: garageItem.buyerName,
        carName: garageItem.name,
        carType: garageItem.carType,
        condition: garageItem.condition,
        originLabel,
        accountNumber: garageItem.accountNumber,
        currency,
        isForeign: breakdown.isForeign,
        basePrice: breakdown.basePrice,
        shippingFee: breakdown.shippingFee,
        clearingFee: breakdown.clearingFee,
        borderFee: breakdown.borderFee,
        portFee: breakdown.portFee,
        customDutyFee: breakdown.customDutyFee,
        totalAmount: breakdown.totalAmount,
        deliveryWindow,
        etaDate,
        purchaseDate,
      },
    },
  };
}

export function completePolancoCheckoutPurchase(
  session: PolancoCheckoutSession,
  matchedTxId: string,
  systemTime: Date
): GarageVehicle {
  markTxIdConsumed(matchedTxId);

  const now = getSimulatedTime();
  const isForeign = session.vehicle.country === 'Abroad';
  const deliveryDays: 1 | 3 = isForeign ? 3 : 1;
  const deliveryTimestamp = now + (isForeign ? FOREIGN_DELIVERY_MS : LOCAL_DELIVERY_MS);
  const buyerName = readPolancoUserName();

  // Clone the vehicle object and attach deliveryTimestamp for userGarage
  const clonedVehicle: PolancoVehicle = {
    ...session.vehicle,
    imageIds: Array.isArray(session.vehicle.imageIds) ? [...session.vehicle.imageIds] : [],
  };

  const garageEntry: GarageVehicle = {
    ...clonedVehicle,
    purchaseId: `PLM-${Math.floor(100000 + Math.random() * 900000)}`,
    accountNumber: session.accountNumber,
    breakdown: { ...session.breakdown },
    purchasedAt: now,
    deliveryTimestamp,
    deliveryAt: deliveryTimestamp,
    deliveryDays,
    buyerName,
    fuel: 0,
    tankCapacity: computeTankCapacityForCarType(clonedVehicle.carType),
    healthStatus: 'Good',
    location: 'Garage',
    efficiencyKmPerLiter: computeRandomFuelEfficiency(),
  };

  // 1. Push cloned vehicle into localStorage.userGarage (keep localStorage.polancoInventory intact)
  const currentGarage = readUserGarage();
  writeUserGarage([garageEntry, ...currentGarage]);

  // 2. Clear persistent checkout session
  writePolancoCheckoutSession(null);

  // 4. Push detailed receipt email into Gmail/Mail localStorage & event system
  const emailData = buildPolancoReceiptEmail(garageEntry, systemTime);
  const timeStr = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const buyerEmail = `${buyerName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@gmail.com`;

  const gmailEntry = {
    id: `polanco_mail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender: 'Polanco Motors',
    senderEmail: 'sales@polancomotors.com',
    toName: buyerName,
    toEmail: buyerEmail,
    subject: emailData.subject,
    preview: emailData.preview,
    body: emailData.body,
    htmlBody: emailData.htmlBody,
    attachment: emailData.attachment,
    time: timeStr,
    timestamp: systemTime.toISOString(),
    read: false,
  };

  try {
    const existingGmailStr = localStorage.getItem('gmailInbox');
    const existingGmail = existingGmailStr ? JSON.parse(existingGmailStr) : [];
    const updatedGmail = Array.isArray(existingGmail) ? [gmailEntry, ...existingGmail] : [gmailEntry];
    localStorage.setItem('gmailInbox', JSON.stringify(updatedGmail));
  } catch {
    localStorage.setItem('gmailInbox', JSON.stringify([gmailEntry]));
  }

  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Polanco Motors',
        senderEmail: 'sales@polancomotors.com',
        toName: buyerName,
        toEmail: buyerEmail,
        subject: emailData.subject,
        preview: emailData.preview,
        body: emailData.body,
        htmlBody: emailData.htmlBody,
        attachment: emailData.attachment,
      },
    })
  );

  return garageEntry;
}

function formatPdfCurrency(amount: number, currency: 'USD' | 'NGN'): string {
  const num = Number(amount) || 0;
  if (currency === 'NGN') {
    return `NGN ${num.toLocaleString('en-US', {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
}

async function ensureJsPdfConstructor(): Promise<any> {
  const w = window as any;
  if (w.jspdf?.jsPDF) return w.jspdf.jsPDF;
  if (w.jsPDF) return w.jsPDF;

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src*="jspdf"]'
    );
    if (existing) {
      if (w.jspdf?.jsPDF || w.jsPDF) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load jsPDF')), { once: true });
      setTimeout(() => {
        if (w.jspdf?.jsPDF || w.jsPDF) resolve();
        else reject(new Error('jsPDF CDN load timed out'));
      }, 6000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load jsPDF CDN'));
    document.head.appendChild(script);
  });

  const ctor = (window as any).jspdf?.jsPDF || (window as any).jsPDF;
  if (!ctor) {
    throw new Error('jsPDF constructor unavailable');
  }
  return ctor;
}

export async function triggerAgreementDownload(attachment: MailAttachment): Promise<void> {
  const JsPDF = await ensureJsPdfConstructor();
  const doc = new JsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const data = attachment.agreementData;
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 96, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 96, pageWidth, 4, 'F');

  doc.setTextColor(251, 191, 36);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('POLANCO MOTORS • LUXURY & IMPORT AUTO GROUP', margin, 36);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('OFFICIAL VEHICLE PURCHASE AGREEMENT', margin, 64);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('sales@polancomotors.com  |  Automated Escrow & Title Division', margin, 82);

  let y = 132;

  if (data) {
    // Client & Order Summary Box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, 92, 6, 6, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('CLIENT & TRANSACTION DETAILS', margin + 14, y + 20);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text(`Client Name: ${data.buyerName}`, margin + 14, y + 40);
    doc.text(`Order Reference: ${data.purchaseId}`, margin + 14, y + 58);
    doc.text(`Issue Date: ${data.purchaseDate}`, margin + 14, y + 76);

    doc.text(`Settlement Account: Polanco Motors`, margin + contentWidth / 2 + 10, y + 40);
    doc.text(`Escrow Account #: ${data.accountNumber}`, margin + contentWidth / 2 + 10, y + 58);
    doc.text(`Payment Status: CLEARED & VERIFIED`, margin + contentWidth / 2 + 10, y + 76);

    y += 114;

    // Vehicle Make / Model Section
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('VEHICLE SPECIFICATION', margin, y);
    y += 10;

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`Make / Model: ${data.carName}`, margin, y);
    y += 20;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text(`Body Type: ${data.carType}    |    Condition: ${data.condition}`, margin, y);
    y += 18;
    doc.text(`Origin Channel: ${data.originLabel}`, margin, y);
    y += 30;

    // Total Price Breakdown Table
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`TOTAL PRICE BREAKDOWN (${data.currency})`, margin, y);
    y += 10;
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;

    const addLineItem = (label: string, value: string, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(bold ? 12 : 10.5);
      doc.setTextColor(bold ? 21 : 51, bold ? 128 : 65, bold ? 61 : 85);
      doc.text(label, margin, y);
      doc.text(value, pageWidth - margin, y, { align: 'right' });
      y += bold ? 24 : 18;
    };

    addLineItem('Vehicle Base Price', formatPdfCurrency(data.basePrice, data.currency));

    if (data.isForeign) {
      addLineItem('International Freight & Shipping (15%)', formatPdfCurrency(data.shippingFee, 'USD'));
      addLineItem('Customs Clearing Agency Fee (5%)', formatPdfCurrency(data.clearingFee, 'USD'));
      addLineItem('Cross-Border Transit Levy (7%)', formatPdfCurrency(data.borderFee, 'USD'));
      addLineItem('Port Terminal & Handling Charge (9%)', formatPdfCurrency(data.portFee, 'USD'));
      addLineItem('Federal Custom Import Duty (4%)', formatPdfCurrency(data.customDutyFee, 'USD'));
    } else {
      addLineItem('Import, Clearing & Duty Surcharges', 'NGN 0 (Waived - Local Stock)');
    }

    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y - 6, pageWidth - margin, y - 6);
    y += 10;

    addLineItem(
      `TOTAL AMOUNT SETTLED (${data.currency})`,
      formatPdfCurrency(data.totalAmount, data.currency),
      true
    );

    y += 12;

    // Delivery Timeframe Section
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.roundedRect(margin, y, contentWidth, 74, 6, 6, 'FD');

    doc.setTextColor(146, 64, 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('DELIVERY TIMEFRAME & DISPATCH SCHEDULE', margin + 14, y + 20);

    doc.setTextColor(120, 53, 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.text(`Timeframe: ${data.deliveryWindow}`, margin + 14, y + 40);
    doc.text(`Scheduled Garage Arrival: ${data.etaDate}`, margin + 14, y + 58);

    y += 102;
  } else {
    // Fallback for any previously stored agreement email without structured metadata
    const plain = (attachment.contentHtml || attachment.title || 'Polanco Motors Purchase Agreement')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, '\n')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const wrapped = doc.splitTextToSize(plain.join('\n'), contentWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 15 + 24;
  }

  // Footer Authorization
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 740, pageWidth - margin, 740);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'This document is an electronically verified vehicle purchase & dispatch agreement issued by Polanco Motors.',
    margin,
    760
  );
  doc.text(
    'Keep this agreement for customs clearance, vehicle registration, and warranty verification.',
    margin,
    775
  );

  doc.save(attachment.filename || 'Polanco_Purchase_Agreement.pdf');
}

// ==========================================
// Garage Economy: Sell, Fuel, Drive & Repair
// ==========================================

export function getVehicleNGNValue(car: GarageVehicle, useBasePrice = false): number {
  const raw = useBasePrice
    ? (car.breakdown?.basePrice ?? car.price)
    : (car.breakdown?.totalAmount ?? car.price);
  const curr = car.breakdown?.currency || (car.country === 'Nigeria' ? 'NGN' : 'USD');
  return curr === 'USD' ? Math.round(raw * USD_TO_NGN_RATE) : Math.round(raw);
}

export function rollGoodResaleDropPercentage(): number {
  // Random percentage between 15% and 20%
  return Number((15 + Math.random() * 5).toFixed(2));
}

export function calculateResaleQuote(
  car: GarageVehicle,
  goodDropPctOverride?: number
): { originalNGN: number; dropPct: number; resaleNGN: number } {
  const originalNGN = getVehicleNGNValue(car, false);
  let dropPct: number;

  if (car.healthStatus === 'Damaged') {
    dropPct = 50;
  } else if (car.healthStatus === 'Extremely Damaged') {
    dropPct = 30;
  } else {
    dropPct =
      typeof goodDropPctOverride === 'number' && Number.isFinite(goodDropPctOverride)
        ? goodDropPctOverride
        : rollGoodResaleDropPercentage();
  }

  const resaleNGN = Math.max(0, Math.round(originalNGN * (1 - dropPct / 100)));
  return { originalNGN, dropPct, resaleNGN };
}

export function calculateRepairCostNGN(car: GarageVehicle): number {
  const baseNGN = getVehicleNGNValue(car, true);
  const pct = car.condition === 'Brand New' ? 0.2 : 0.3;
  return Math.max(1000, Math.round(baseNGN * pct));
}

export function sellGarageVehicle(
  purchaseId: string,
  resaleNGN: number,
  systemTime: Date
): GarageVehicle | null {
  const currentGarage = readUserGarage();
  const target = currentGarage.find((c) => c.purchaseId === purchaseId);
  if (!target) return null;

  // 1. Permanently remove vehicle from localStorage.userGarage
  const remaining = currentGarage.filter((c) => c.purchaseId !== purchaseId);
  writeUserGarage(remaining);

  // 2. Credit calculated NGN amount to MoniPay balance + ledger
  const savedBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
  const nextBal = (Number.isFinite(savedBal) ? savedBal : 0) + resaleNGN;
  localStorage.setItem('monipay_balance', String(nextBal));

  const timeOnly = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateOnly = systemTime.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  const txNo = `MP-BUY-${Math.floor(100000 + Math.random() * 900000)}`;

  const inboundTx = {
    id: `tx_garage_sell_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'inbound',
    title: `Sold: ${target.name}`,
    subtitle: `Polanco Auto Buyback • ${target.purchaseId}`,
    amount: resaleNGN,
    timeStr: 'Just now',
    timestampStr: `${timeOnly}, ${dateOnly}`,
    txType: 'Receive',
    refId: txNo,
    fee: 0,
    senderName: 'Polanco Auto Buyback',
    receiverName: readPolancoUserName(),
    bankName: 'Polanco Escrow',
    accountNo: target.accountNumber || '1092837465',
    processingStatus: 'Successful',
  };

  try {
    const rawTxs = localStorage.getItem('monipay_transactions');
    const parsedTxs = rawTxs ? JSON.parse(rawTxs) : [];
    const updatedTxs = Array.isArray(parsedTxs) ? [inboundTx, ...parsedTxs] : [inboundTx];
    localStorage.setItem('monipay_transactions', JSON.stringify(updatedTxs));
  } catch {
    localStorage.setItem('monipay_transactions', JSON.stringify([inboundTx]));
  }

  window.dispatchEvent(new Event('monipay_external_update'));
  return target;
}

export function findMatchingGarageMoniPayTransfer(session: GarageCheckoutSession): string | null {
  const targetAcct = String(session.accountNumber).trim();
  const targetAmount = Number(session.totalAmount);
  const consumed = new Set(readConsumedTxIds());

  try {
    const raw = localStorage.getItem('monipay_transactions');
    const txs = raw ? JSON.parse(raw) : [];
    if (Array.isArray(txs)) {
      for (const tx of txs) {
        if (!tx || typeof tx !== 'object') continue;
        const txId = String(tx.id || '');
        if (!txId || consumed.has(txId)) continue;
        const isOutbound = tx.type === 'outbound' || tx.txType === 'Send';
        if (!isOutbound) continue;
        if (tx.processingStatus && tx.processingStatus !== 'Successful') continue;
        const acctMatch = String(tx.accountNo || '').trim() === targetAcct;
        const amtMatch = Math.abs(Number(tx.amount) - targetAmount) < 0.5;
        if (acctMatch && amtMatch) {
          return txId;
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  return null;
}

export function dispatchGarageEmail(params: {
  sender: string;
  senderEmail: string;
  subject: string;
  preview: string;
  body: string;
  htmlBody: string;
  systemTime: Date;
}): void {
  const buyerName = readPolancoUserName();
  const buyerEmail = `${buyerName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@gmail.com`;
  const timeStr = params.systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const gmailEntry = {
    id: `garage_mail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender: params.sender,
    senderEmail: params.senderEmail,
    toName: buyerName,
    toEmail: buyerEmail,
    subject: params.subject,
    preview: params.preview,
    body: params.body,
    htmlBody: params.htmlBody,
    time: timeStr,
    timestamp: params.systemTime.toISOString(),
    read: false,
  };

  try {
    const existingGmailStr = localStorage.getItem('gmailInbox');
    const existingGmail = existingGmailStr ? JSON.parse(existingGmailStr) : [];
    const updatedGmail = Array.isArray(existingGmail) ? [gmailEntry, ...existingGmail] : [gmailEntry];
    localStorage.setItem('gmailInbox', JSON.stringify(updatedGmail));
  } catch {
    localStorage.setItem('gmailInbox', JSON.stringify([gmailEntry]));
  }

  window.dispatchEvent(
    new CustomEvent('send_virtual_mail', {
      detail: {
        sender: params.sender,
        senderEmail: params.senderEmail,
        toName: buyerName,
        toEmail: buyerEmail,
        subject: params.subject,
        preview: params.preview,
        body: params.body,
        htmlBody: params.htmlBody,
      },
    })
  );
}

export function buildDriveArrivalEmail(params: {
  mode: 'solo' | 'convoy';
  fromLocation: string;
  toLocation: string;
  distanceKm: number;
  vehicles: Array<{
    name: string;
    carType: string;
    purchaseId: string;
    fuelUsed: number;
    remainingFuel: number;
    tankCapacity: number;
    efficiencyKmPerLiter: number;
  }>;
  systemTime: Date;
}): { subject: string; preview: string; body: string; htmlBody: string } {
  const owner = escapeHtml(readPolancoUserName());
  const isConvoy = params.mode === 'convoy' || params.vehicles.length > 1;
  const fromEsc = escapeHtml(params.fromLocation);
  const toEsc = escapeHtml(params.toLocation);
  const arrivalStamp = params.systemTime.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const subject = isConvoy
    ? `Convoy Arrival Confirmed: ${params.vehicles.length} Vehicles Arrived at ${params.toLocation}`
    : `Trip Arrival Confirmed: ${params.vehicles[0]?.name || 'Vehicle'} Reached ${params.toLocation}`;

  const preview = `Your ${isConvoy ? `${params.vehicles.length}-vehicle convoy` : params.vehicles[0]?.name} completed the ${params.distanceKm} km journey from ${params.fromLocation} to ${params.toLocation}.`;

  const vehicleRowsHtml = params.vehicles
    .map(
      (v) => `
      <tr>
        <td style="padding:8px 6px;border-bottom:1px solid #e4e4e7;">
          <strong>${escapeHtml(v.name)}</strong><br/>
          <span style="font-size:10.5px;color:#71717a;">${escapeHtml(v.carType)} • Ref ${escapeHtml(v.purchaseId)}</span>
        </td>
        <td style="padding:8px 6px;border-bottom:1px solid #e4e4e7;text-align:right;font-family:monospace;">
          -${v.fuelUsed.toFixed(2)} L<br/>
          <span style="font-size:10px;color:#71717a;">${v.efficiencyKmPerLiter} km/L</span>
        </td>
        <td style="padding:8px 6px;border-bottom:1px solid #e4e4e7;text-align:right;font-weight:700;color:#0f172a;font-family:monospace;">
          ${v.remainingFuel.toFixed(1)} / ${v.tankCapacity} L
        </td>
      </tr>`
    )
    .join('');

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e4e4e7;">
      <div style="background:linear-gradient(135deg,#020617 0%,#0f172a 65%,#0369a1 100%);padding:18px 16px;color:#ffffff;">
        <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#38bdf8;font-weight:800;">Garage Telemetry &amp; Fleet Dispatch</div>
        <h2 style="margin:6px 0 2px;font-size:16px;font-weight:800;">${isConvoy ? 'Official Convoy Arrival Dossier' : 'Official Solo Trip Arrival Report'}</h2>
        <div style="font-size:11px;color:#cbd5e1;">Logged ${escapeHtml(arrivalStamp)} • support@garage.com</div>
      </div>

      <div style="padding:16px;font-size:12px;line-height:1.65;">
        <p style="margin:0 0 10px;">Dear <strong>${owner}</strong>,</p>
        <p style="margin:0 0 12px;color:#3f3f46;">
          ${
            isConvoy
              ? `We are pleased to confirm that your <strong>${params.vehicles.length}-vehicle convoy</strong> has safely completed its scheduled transit operation from <strong>${fromEsc}</strong> to <strong>${toEsc}</strong>, covering a verified odometer distance of <strong>${params.distanceKm.toLocaleString()} km</strong> without route interruption.`
              : `We are pleased to confirm that your <strong>${escapeHtml(params.vehicles[0]?.name || 'vehicle')}</strong> has safely completed its solo journey from <strong>${fromEsc}</strong> to <strong>${toEsc}</strong>, covering a verified distance of <strong>${params.distanceKm.toLocaleString()} km</strong>.`
          }
        </p>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#64748b;font-weight:800;margin-bottom:8px;">Route &amp; Transit Telemetry</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:11.5px;">
            <div><span style="color:#64748b;">Origin (From):</span><br/><strong>${fromEsc}</strong></div>
            <div><span style="color:#64748b;">Destination (To):</span><br/><strong>${toEsc}</strong></div>
            <div><span style="color:#64748b;">Distance Covered:</span><br/><strong>${params.distanceKm.toLocaleString()} km</strong></div>
            <div><span style="color:#64748b;">Deployment Format:</span><br/><strong>${isConvoy ? `Convoy (${params.vehicles.length} Units)` : 'One Drive (Solo)'}</strong></div>
          </div>
        </div>

        <div style="margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#64748b;font-weight:800;margin-bottom:6px;">
            ${isConvoy ? 'Convoy Fleet Fuel & Location Manifest' : 'Vehicle Fuel & Status Manifest'}
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:11.5px;">
            <thead>
              <tr style="border-bottom:2px solid #cbd5e1;color:#64748b;font-size:10px;text-transform:uppercase;">
                <th style="padding:6px;text-align:left;">Vehicle</th>
                <th style="padding:6px;text-align:right;">Consumed</th>
                <th style="padding:6px;text-align:right;">Tank Remaining</th>
              </tr>
            </thead>
            <tbody>
              ${vehicleRowsHtml}
            </tbody>
          </table>
        </div>

        <p style="margin:12px 0 0;color:#52525b;font-size:11px;">
          GPS fleet records for ${isConvoy ? 'all listed vehicles' : 'this vehicle'} have automatically updated to <strong>${toEsc}</strong> inside <strong>The Garage</strong> app.
        </p>
        <p style="margin:10px 0 0;font-weight:700;color:#0f172a;">
          Safe travels,<br/>
          Garage Fleet Command<br/>
          <span style="font-weight:500;color:#64748b;font-size:10.5px;">support@garage.com</span>
        </p>
      </div>
    </div>
  `;

  const body = [
    `Dear ${readPolancoUserName()},`,
    ``,
    `Your ${isConvoy ? `${params.vehicles.length}-vehicle convoy` : params.vehicles[0]?.name} has arrived safely at ${params.toLocation}.`,
    `From: ${params.fromLocation}`,
    `To: ${params.toLocation}`,
    `Distance Covered: ${params.distanceKm} km`,
    `Vehicles:`,
    ...params.vehicles.map(
      (v) =>
        `- ${v.name} (${v.purchaseId}): -${v.fuelUsed.toFixed(2)}L used, ${v.remainingFuel.toFixed(1)}/${v.tankCapacity}L remaining`
    ),
    ``,
    `Garage Fleet Command <support@garage.com>`,
  ].join('\n');

  return { subject, preview, body, htmlBody };
}

export function buildBreakdownAlertEmail(params: {
  car: GarageVehicle;
  fromLocation: string;
  toLocation: string;
  distanceKm: number;
  systemTime: Date;
}): { subject: string; preview: string; body: string; htmlBody: string } {
  const owner = escapeHtml(readPolancoUserName());
  const carName = escapeHtml(params.car.name);
  const repairCost = calculateRepairCostNGN(params.car);
  const timeStamp = params.systemTime.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const subject = `URGENT BREAKDOWN ALERT: ${params.car.name} Damaged During Transit`;
  const preview = `${params.car.name} suffered mechanical damage en route to ${params.toLocation}. Health status is now ${params.car.healthStatus}.`;

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #fecaca;">
      <div style="background:linear-gradient(135deg,#7f1d1d 0%,#b91c1c 100%);padding:18px 16px;color:#ffffff;">
        <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#fecaca;font-weight:800;">URGENT DIAGNOSTIC ALERT • SUPPORT@GARAGE.COM</div>
        <h2 style="margin:6px 0 2px;font-size:16px;font-weight:800;">Vehicle Mechanical Breakdown Detected</h2>
        <div style="font-size:11px;color:#fee2e2;">Incident Timestamp: ${escapeHtml(timeStamp)}</div>
      </div>

      <div style="padding:16px;font-size:12px;line-height:1.65;">
        <p style="margin:0 0 10px;">Urgent Notice for <strong>${owner}</strong>,</p>
        <p style="margin:0 0 12px;color:#3f3f46;">
          On-board diagnostic sensors recorded a sudden drivetrain and suspension fault on your <strong>${carName}</strong> (Order Ref: <strong>${escapeHtml(params.car.purchaseId)}</strong>) during the ${params.distanceKm.toLocaleString()} km drive from <strong>${escapeHtml(params.fromLocation)}</strong> to <strong>${escapeHtml(params.toLocation)}</strong>.
        </p>

        <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:12px;margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#991b1b;font-weight:800;margin-bottom:6px;">Diagnostic Report</div>
          <p style="margin:0;font-size:11.5px;color:#7f1d1d;">
            <strong>Current Health Status:</strong> ${escapeHtml(params.car.healthStatus)}<br/>
            <strong>Parked Location:</strong> ${escapeHtml(params.toLocation)}<br/>
            <strong>Estimated Garage Mechanics Repair Fee:</strong> ${formatPolancoPrice(repairCost, 'NGN')} (${params.car.condition === 'Brand New' ? '20%' : '30%'} of base price)
          </p>
        </div>

        <p style="margin:12px 0 0;color:#52525b;font-size:11px;">
          Open <strong>The Garage</strong> app and tap <strong>Repair Vehicle</strong> on your ${carName} to authorize Garage Mechanics and restore full condition. Note that selling a damaged vehicle incurs severe resale depreciation.
        </p>
        <p style="margin:10px 0 0;font-weight:700;color:#991b1b;">
          Garage Roadside &amp; Diagnostic Division<br/>
          <span style="font-weight:500;color:#71717a;font-size:10.5px;">support@garage.com</span>
        </p>
      </div>
    </div>
  `;

  const body = [
    `URGENT BREAKDOWN ALERT`,
    `Vehicle: ${params.car.name} (${params.car.purchaseId})`,
    `Status: ${params.car.healthStatus}`,
    `Route: ${params.fromLocation} -> ${params.toLocation} (${params.distanceKm} km)`,
    `Estimated Repair Cost: ${formatPolancoPrice(repairCost, 'NGN')}`,
    ``,
    `Open The Garage app to schedule repair with Garage Mechanics.`,
  ].join('\n');

  return { subject, preview, body, htmlBody };
}

export function buildRepairReceiptEmail(params: {
  car: GarageVehicle;
  amountPaidNGN: number;
  accountNumber: string;
  systemTime: Date;
}): { subject: string; preview: string; body: string; htmlBody: string } {
  const owner = escapeHtml(readPolancoUserName());
  const carName = escapeHtml(params.car.name);
  const stamp = params.systemTime.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const subject = `Repair Complete: ${params.car.name} Restored to Good Condition`;
  const preview = `Garage Mechanics verified your payment of ${formatPolancoPrice(params.amountPaidNGN, 'NGN')}. ${params.car.name} health status is now Good.`;

  const htmlBody = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #bbf7d0;">
      <div style="background:linear-gradient(135deg,#064e3b 0%,#059669 100%);padding:18px 16px;color:#ffffff;">
        <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#a7f3d0;font-weight:800;">GARAGE MECHANICS • OFFICIAL SERVICE RECEIPT</div>
        <h2 style="margin:6px 0 2px;font-size:16px;font-weight:800;">Vehicle Restoration &amp; Diagnostic Clearance</h2>
        <div style="font-size:11px;color:#d1fae5;">Completed ${escapeHtml(stamp)} • support@garage.com</div>
      </div>

      <div style="padding:16px;font-size:12px;line-height:1.65;">
        <p style="margin:0 0 10px;">Dear <strong>${owner}</strong>,</p>
        <p style="margin:0 0 12px;color:#3f3f46;">
          Our certified workshop team at <strong>Garage Mechanics</strong> has verified your MoniPay transfer of <strong>${formatPolancoPrice(params.amountPaidNGN, 'NGN')}</strong> to settlement account <strong>#${escapeHtml(params.accountNumber)}</strong> and completed full mechanical restoration on your <strong>${carName}</strong>.
        </p>

        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:12px;margin:14px 0;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.2px;color:#166534;font-weight:800;margin-bottom:6px;">Post-Service Certification</div>
          <p style="margin:0;font-size:11.5px;color:#14532d;">
            <strong>Vehicle:</strong> ${carName} (${escapeHtml(params.car.purchaseId)})<br/>
            <strong>Updated Health Status:</strong> Good (100% Roadworthy)<br/>
            <strong>Total Repair Fee Settled:</strong> ${formatPolancoPrice(params.amountPaidNGN, 'NGN')}<br/>
            <strong>Service Account:</strong> Garage Mechanics (#${escapeHtml(params.accountNumber)})
          </p>
        </div>

        <p style="margin:10px 0 0;font-weight:700;color:#065f46;">
          Certified by Garage Mechanics Division<br/>
          <span style="font-weight:500;color:#64748b;font-size:10.5px;">support@garage.com</span>
        </p>
      </div>
    </div>
  `;

  const body = [
    `Dear ${readPolancoUserName()},`,
    ``,
    `Your repair payment of ${formatPolancoPrice(params.amountPaidNGN, 'NGN')} to Garage Mechanics (#${params.accountNumber}) has been confirmed.`,
    `Vehicle: ${params.car.name} (${params.car.purchaseId})`,
    `Health Status: Good`,
    ``,
    `Garage Mechanics <support@garage.com>`,
  ].join('\n');

  return { subject, preview, body, htmlBody };
}

export function completeGarageCheckout(
  session: GarageCheckoutSession,
  matchedTxId: string,
  systemTime: Date
): { sessionType: 'refuel' | 'repair'; updatedCount: number; repairedCarName?: string } {
  markTxIdConsumed(matchedTxId);
  const currentGarage = readUserGarage();

  if (session.sessionType === 'refuel' && session.refuelItems) {
    const addedByPurchaseId = new Map<string, number>();
    for (const item of session.refuelItems) {
      addedByPurchaseId.set(item.purchaseId, (addedByPurchaseId.get(item.purchaseId) || 0) + item.liters);
    }

    let updatedCount = 0;
    const nextGarage = currentGarage.map((car) => {
      const addLiters = addedByPurchaseId.get(car.purchaseId);
      if (!addLiters || addLiters <= 0) return car;
      updatedCount += 1;
      const nextFuel = Math.min(car.tankCapacity, Number((car.fuel + addLiters).toFixed(2)));
      return { ...car, fuel: nextFuel };
    });

    writeUserGarage(nextGarage);
    writeGarageCheckoutSession(null);
    return { sessionType: 'refuel', updatedCount };
  }

  // Repair checkout
  const targetId = session.repairVehicle?.purchaseId;
  let repairedCar: GarageVehicle | null = null;
  const nextGarage = currentGarage.map((car) => {
    if (car.purchaseId !== targetId) return car;
    const restored: GarageVehicle = { ...car, healthStatus: 'Good' };
    repairedCar = restored;
    return restored;
  });

  writeUserGarage(nextGarage);
  writeGarageCheckoutSession(null);

  if (repairedCar) {
    const emailData = buildRepairReceiptEmail({
      car: repairedCar,
      amountPaidNGN: session.totalAmount,
      accountNumber: session.accountNumber,
      systemTime,
    });
    dispatchGarageEmail({
      sender: 'Garage Mechanics',
      senderEmail: 'support@garage.com',
      subject: emailData.subject,
      preview: emailData.preview,
      body: emailData.body,
      htmlBody: emailData.htmlBody,
      systemTime,
    });
  }

  return {
    sessionType: 'repair',
    updatedCount: repairedCar ? 1 : 0,
    repairedCarName: repairedCar ? (repairedCar as GarageVehicle).name : session.repairVehicle?.carName,
  };
}

