import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { getHeavyItem, setHeavyItem } from './db';
import {
  POLANCO_INVENTORY_EVENT,
  POLANCO_INVENTORY_KEY,
  PolancoVehicle,
  readPolancoInventory,
  saveVehicleImagesToDB,
  deleteVehicleImagesFromDB,
} from './polanco';
import {
  SHOPIT_PRODUCTS_IDB_KEY,
  SHOPIT_PRODUCTS_UPDATED_EVENT,
  ShopitProduct,
} from './shopitDb';

export const ADMIN_CONFIG_COLLECTION = 'admin_config';
export const ADMIN_CONFIG_DOC_ID = 'portal';
export const ADMIN_SESSION_KEY = 'admin_portal_unlocked_v1';
export const ADMIN_LOCAL_CACHE_KEY = 'admin_portal_config_cache_v1';
export const POLANCO_CARS_COLLECTION = 'polanco_cars';
export const SHOPIT_PRODUCTS_COLLECTION = 'products';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function logFirestoreWarning(error: unknown, operationType: OperationType, path: string | null): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
  };
  console.warn('Firestore Warning:', JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

// =========================================================================
// Salted SHA-256 Admin Password Storage (Firestore admin_config/portal)
// =========================================================================

const DEFAULT_ADMIN_SALT = 'mls_admin_portal_salt_v1';
// SHA-256 of `${DEFAULT_ADMIN_SALT}::0000` computed at runtime if not yet set
async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  if (crypto?.subtle?.digest) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function generateSalt(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

interface StoredAdminConfig {
  passwordHash: string;
  passwordSalt: string;
  updatedAt: number;
}

async function fetchStoredAdminConfig(): Promise<StoredAdminConfig | null> {
  const path = `${ADMIN_CONFIG_COLLECTION}/${ADMIN_CONFIG_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, ADMIN_CONFIG_COLLECTION, ADMIN_CONFIG_DOC_ID));
    if (snap.exists()) {
      const data = snap.data() as StoredAdminConfig;
      if (data?.passwordHash && data?.passwordSalt) {
        try {
          localStorage.setItem(ADMIN_LOCAL_CACHE_KEY, JSON.stringify(data));
        } catch {}
        return data;
      }
    }
  } catch (err) {
    logFirestoreWarning(err, OperationType.GET, path);
  }

  try {
    const raw = localStorage.getItem(ADMIN_LOCAL_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredAdminConfig;
      if (parsed?.passwordHash && parsed?.passwordSalt) return parsed;
    }
  } catch {}

  return null;
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const clean = candidate.trim();
  if (!clean) return false;
  const stored = await fetchStoredAdminConfig();
  if (stored) {
    const hash = await sha256Hex(`${stored.passwordSalt}::${clean}`);
    return hash === stored.passwordHash;
  }
  const defaultExpected = await sha256Hex(`${DEFAULT_ADMIN_SALT}::0000`);
  const candidateHash = await sha256Hex(`${DEFAULT_ADMIN_SALT}::${clean}`);
  return candidateHash === defaultExpected;
}

export async function updateAdminPassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const validCurrent = await verifyAdminPassword(currentPassword);
  if (!validCurrent) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  const cleanNew = newPassword.trim();
  if (cleanNew.length < 4) {
    return { ok: false, error: 'New password must be at least 4 characters.' };
  }
  if (cleanNew !== confirmPassword.trim()) {
    return { ok: false, error: 'New passwords do not match.' };
  }

  const salt = generateSalt();
  const hash = await sha256Hex(`${salt}::${cleanNew}`);
  const payload: StoredAdminConfig = {
    passwordHash: hash,
    passwordSalt: salt,
    updatedAt: Date.now(),
  };

  const path = `${ADMIN_CONFIG_COLLECTION}/${ADMIN_CONFIG_DOC_ID}`;
  try {
    await setDoc(doc(db, ADMIN_CONFIG_COLLECTION, ADMIN_CONFIG_DOC_ID), payload, { merge: true });
    try {
      localStorage.setItem(ADMIN_LOCAL_CACHE_KEY, JSON.stringify(payload));
    } catch {}
    return { ok: true };
  } catch (err) {
    logFirestoreWarning(err, OperationType.WRITE, path);
    try {
      localStorage.setItem(ADMIN_LOCAL_CACHE_KEY, JSON.stringify(payload));
    } catch {}
    return { ok: false, error: 'Could not save password to database. Please try again.' };
  }
}

export function isAdminSessionUnlocked(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAdminSessionUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {}
}

// =========================================================================
// Image Compression for Firestore 1 MiB Document Limit
// =========================================================================

export async function compressDataUrlsForFirestore(dataUrls: string[], maxTotalBytes = 680_000): Promise<string[]> {
  if (!Array.isArray(dataUrls) || dataUrls.length === 0) return [];
  const count = Math.min(dataUrls.length, 10);
  const perImgBudget = Math.max(40_000, Math.floor(maxTotalBytes / count));

  const targetMaxDim = count === 1 ? 680 : count <= 3 ? 520 : count <= 6 ? 400 : 320;
  const startQuality = count === 1 ? 0.78 : count <= 3 ? 0.68 : 0.58;

  const compressOne = (src: string, maxDim: number, quality: number): Promise<string> =>
    new Promise((resolve) => {
      if (!src.startsWith('data:image/')) {
        resolve(src);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(src);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL('image/jpeg', quality);
          if (out.length > perImgBudget && quality > 0.35) {
            out = canvas.toDataURL('image/jpeg', Math.max(0.32, quality - 0.22));
          }
          if (out.length > perImgBudget) {
            const tighterScale = Math.min(1, (maxDim * 0.65) / Math.max(img.width || 1, img.height || 1));
            canvas.width = Math.max(1, Math.round(img.width * tighterScale));
            canvas.height = Math.max(1, Math.round(img.height * tighterScale));
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            out = canvas.toDataURL('image/jpeg', 0.42);
          }
          canvas.width = 0;
          canvas.height = 0;
          resolve(out);
        } catch {
          resolve(src);
        }
      };
      img.src = src;
    });

  const results: string[] = [];
  let runningBytes = 0;
  for (let i = 0; i < count; i++) {
    const compressed = await compressOne(dataUrls[i], targetMaxDim, startQuality);
    if (runningBytes + compressed.length > 620_000 && results.length > 0) {
      break;
    }
    if (i === 0 && compressed.length > 620_000) {
      const tiny = await compressOne(dataUrls[i], 420, 0.45);
      results.push(tiny);
      runningBytes += tiny.length;
      continue;
    }
    results.push(compressed);
    runningBytes += compressed.length;
  }
  return results;
}

// =========================================================================
// Live Polanco Motors Inventory (Firestore: polanco_cars)
// =========================================================================

function stripUndefinedFields<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedFields(item)) as unknown as T;
  }
  if (obj !== null && typeof obj === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        out[k] = stripUndefinedFields(v);
      }
    }
    return out as T;
  }
  return obj;
}

function estimatePayloadBytes(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return JSON.stringify(obj).length * 2;
  }
}

async function createCoverThumbnail(src: string): Promise<string> {
  if (!src || !src.startsWith('data:image/')) return src || '';
  if (src.length <= 45_000) return src;
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(src.length <= 90_000 ? src : '');
    img.onload = () => {
      try {
        const scale = Math.min(1, 260 / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const thumb = canvas.toDataURL('image/jpeg', 0.52);
        canvas.width = 0;
        canvas.height = 0;
        resolve(thumb);
      } catch {
        resolve('');
      }
    };
    img.src = src;
  });
}

export function subscribeToPolancoCarsLive(
  callback?: (cars: PolancoVehicle[]) => void
): () => void {
  const path = POLANCO_CARS_COLLECTION;
  const q = query(collection(db, path), limit(100));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const remoteCars: PolancoVehicle[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as PolancoVehicle & { images?: string[] };
        if (!data || !data.name) return;
        const carId = data.id || docSnap.id;
        remoteCars.push({
          ...data,
          id: carId,
          imageIds: Array.isArray(data.imageIds) ? data.imageIds : [],
          imageCount: Array.isArray(data.images)
            ? data.images.length
            : Number(data.imageCount || 0),
          createdAt: Number(data.createdAt || Date.now()),
        });

        // Cache embedded Firestore images into IndexedDB for instant display in Garage/Polanco
        if (Array.isArray(data.images) && data.images.length > 0) {
          void setHeavyItem(`polanco_car_images_${carId}`, data.images).catch(() => {});
        }
      });

      remoteCars.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      // Mirror metadata-only list to localStorage (keeps localStorage well under 5MB quota)
      const compactList = remoteCars.map((c) => {
        const { images: _dropImages, ...meta } = c as PolancoVehicle & { images?: string[] };
        return meta;
      });
      try {
        localStorage.setItem(POLANCO_INVENTORY_KEY, JSON.stringify(compactList));
      } catch {
        // ignore quota errors
      }
      window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
      callback?.(remoteCars);
    },
    (error) => {
      logFirestoreWarning(error, OperationType.LIST, path);
      callback?.(readPolancoInventory());
    }
  );

  return unsubscribe;
}

export async function createPolancoCarInFirestore(
  vehicle: Omit<PolancoVehicle, 'id' | 'imageCount' | 'imageIds' | 'createdAt'> & { id?: string },
  rawImages: string[]
): Promise<PolancoVehicle> {
  const carId = vehicle.id || `car_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  let compactImages = await compressDataUrlsForFirestore(rawImages, 560_000);
  let imageIds = compactImages.map((_, idx) => `polanco_img_${carId}_${idx}`);

  // Also cache locally in IndexedDB right away
  await saveVehicleImagesToDB(carId, compactImages).catch(() => {});

  let newCar: PolancoVehicle & { images: string[] } = stripUndefinedFields({
    id: carId,
    name: vehicle.name.trim(),
    carType: vehicle.carType,
    condition: vehicle.condition,
    country: vehicle.country,
    description: vehicle.description.trim(),
    price: Number(vehicle.price),
    imageCount: compactImages.length,
    imageIds,
    images: compactImages,
    createdAt: Date.now(),
  });

  while (estimatePayloadBytes(newCar) > 850_000 && compactImages.length > 1) {
    compactImages = compactImages.slice(0, compactImages.length - 1);
    imageIds = compactImages.map((_, idx) => `polanco_img_${carId}_${idx}`);
    newCar = stripUndefinedFields({
      ...newCar,
      imageCount: compactImages.length,
      imageIds,
      images: compactImages,
    });
  }

  const path = `${POLANCO_CARS_COLLECTION}/${carId}`;
  try {
    await setDoc(doc(db, POLANCO_CARS_COLLECTION, carId), newCar);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return newCar;
}

export async function deletePolancoCarInFirestore(car: PolancoVehicle): Promise<void> {
  const path = `${POLANCO_CARS_COLLECTION}/${car.id}`;
  try {
    await deleteDoc(doc(db, POLANCO_CARS_COLLECTION, car.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
  await deleteVehicleImagesFromDB(car.id, car.imageIds).catch(() => {});
  const remaining = readPolancoInventory().filter((c) => c.id !== car.id);
  try {
    localStorage.setItem(POLANCO_INVENTORY_KEY, JSON.stringify(remaining));
  } catch {}
  window.dispatchEvent(new Event(POLANCO_INVENTORY_EVENT));
}

// =========================================================================
// Live Shopit Products (Firestore: products)
// =========================================================================

export function subscribeToShopitProductsLive(
  callback?: (products: ShopitProduct[]) => void
): () => void {
  const path = SHOPIT_PRODUCTS_COLLECTION;
  const q = query(collection(db, path), limit(150));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const remoteProducts: ShopitProduct[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as ShopitProduct;
        if (!data || !data.name) return;
        const unitsVal = Number(data.units ?? data.stock ?? 0);
        if (unitsVal <= 0) return;
        const prodId = data.id || docSnap.id;
        const resolvedImages = Array.isArray(data.images) && data.images.length > 0
          ? data.images
          : data.image
            ? [data.image]
            : [];
        remoteProducts.push({
          ...data,
          id: prodId,
          image: data.image || resolvedImages[0] || '',
          images: resolvedImages,
          units: unitsVal,
          stock: unitsVal,
          createdAt: Number(data.createdAt || Date.now()),
        });
      });

      remoteProducts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      void setHeavyItem(SHOPIT_PRODUCTS_IDB_KEY, remoteProducts).catch(() => {});
      window.dispatchEvent(new Event(SHOPIT_PRODUCTS_UPDATED_EVENT));
      callback?.(remoteProducts);
    },
    async (error) => {
      logFirestoreWarning(error, OperationType.LIST, path);
      const cached = await getHeavyItem<ShopitProduct[]>(SHOPIT_PRODUCTS_IDB_KEY);
      callback?.(Array.isArray(cached) ? cached : []);
    }
  );

  return unsubscribe;
}

export async function createShopitProductInFirestore(
  product: ShopitProduct,
  rawImages: string[]
): Promise<ShopitProduct> {
  const compactImages = await compressDataUrlsForFirestore(rawImages, 560_000);
  const fullCover = compactImages[0] || product.image || '';
  const smallCover = await createCoverThumbnail(fullCover);

  let safeImages = compactImages.length > 0 ? [...compactImages] : (smallCover ? [smallCover] : []);
  let payload: ShopitProduct = stripUndefinedFields({
    ...product,
    image: smallCover || (safeImages[0]?.length <= 120_000 ? safeImages[0] : ''),
    images: safeImages,
    createdAt: product.createdAt || Date.now(),
  });

  // Strictly guarantee Firestore doc payload stays well below the 1 MiB (1,048,576 byte) limit
  while (estimatePayloadBytes(payload) > 850_000 && safeImages.length > 1) {
    safeImages = safeImages.slice(0, safeImages.length - 1);
    payload = stripUndefinedFields({
      ...payload,
      images: safeImages,
    });
  }

  if (estimatePayloadBytes(payload) > 900_000) {
    const emergencyImages = await compressDataUrlsForFirestore(safeImages.slice(0, 1), 350_000);
    payload = stripUndefinedFields({
      ...payload,
      image: emergencyImages[0] || '',
      images: emergencyImages,
    });
  }

  const path = `${SHOPIT_PRODUCTS_COLLECTION}/${payload.id}`;
  try {
    await setDoc(doc(db, SHOPIT_PRODUCTS_COLLECTION, payload.id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    ...payload,
    image: fullCover || payload.image,
  };
}

export async function deleteShopitProductInFirestore(productId: string): Promise<void> {
  const path = `${SHOPIT_PRODUCTS_COLLECTION}/${productId}`;
  try {
    await deleteDoc(doc(db, SHOPIT_PRODUCTS_COLLECTION, productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function buyShopitProductsInFirestore(
  items: { id: string; quantity?: number; qty?: number }[]
): Promise<void> {
  if (!items || items.length === 0) return;
  const qtyById = new Map<string, number>();
  for (const item of items) {
    if (!item.id) continue;
    const buyQty = Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1);
    qtyById.set(item.id, (qtyById.get(item.id) || 0) + buyQty);
  }

  for (const [productId, boughtQty] of qtyById.entries()) {
    const ref = doc(db, SHOPIT_PRODUCTS_COLLECTION, productId);
    const path = `${SHOPIT_PRODUCTS_COLLECTION}/${productId}`;
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return;
        const data = snap.data() as ShopitProduct;
        const current = Number(data.units ?? data.stock ?? 0);
        const remaining = Math.max(0, current - boughtQty);
        if (remaining <= 0) {
          tx.delete(ref);
        } else {
          tx.update(ref, { units: remaining, stock: remaining });
        }
      });
    } catch (err) {
      logFirestoreWarning(err, OperationType.UPDATE, path);
    }
  }
}
