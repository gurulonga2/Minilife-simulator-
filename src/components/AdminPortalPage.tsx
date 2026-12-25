import React, { useEffect, useState } from 'react';
import {
  Car,
  ShoppingBag,
  Settings,
  Lock,
  LogOut,
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Eye,
  EyeOff,
  Image as ImageIcon,
  ArrowLeft,
  Shield,
  Laptop,
  Smartphone,
  Building2,
} from 'lucide-react';
import {
  HavenstoneListing,
  subscribeToHavenstoneListings,
} from '../lib/havenstone';
import { AdminHavenstoneTab } from './AdminHavenstoneTab';
import {
  CAR_TYPES,
  CarCondition,
  CarCountry,
  CarType,
  PolancoVehicle,
  formatPolancoPrice,
  getVehicleCurrency,
  readImageFileAsDataUrl,
} from '../lib/polanco';
import {
  MAX_SHOPIT_PRODUCT_IMAGES,
  SHOPIT_USD_RATE,
  DeviceUsability,
  ElectronicsSubType,
  ShopitProduct,
  readProductImageFileAsDataUrl,
} from '../lib/shopitDb';
import {
  DEFAULT_ANDROID_BATTERY_MAH,
  DEFAULT_ANDROID_CAMERA_TYPE,
  DEFAULT_ANDROID_INTERFACE_TYPE,
  DEFAULT_ANDROID_PHONE_NAME,
  ANDROID_CAMERA_OPTIONS,
  ANDROID_INTERFACE_OPTIONS,
  getColorsForDeviceModel,
  getStorageOptionsForDeviceModel,
  type AndroidCameraType,
  type AndroidInterfaceType,
  type DeviceStorageCapacity,
  type PhoneChassisColor,
  type ShopitDeviceModelLabel,
} from '../lib/hardware';
import {
  SYSTEM_BIOMETRICS_OPTIONS,
  SYSTEM_BRAND_OPTIONS,
  SYSTEM_COLOR_OPTIONS,
  SYSTEM_PROCESSOR_OPTIONS,
  SYSTEM_STORAGE_OPTIONS,
  WINDOWS_VERSION_OPTIONS,
  normalizeComputerSystemSpec,
  type ComputerSystemSpec,
  type SystemBiometrics,
  type SystemBrand,
  type SystemColor,
  type SystemInputMode,
  type SystemProcessor,
  type SystemStorageCapacity,
  type WindowsVersion,
} from '../lib/computerSystem';
import {
  createPolancoCarInFirestore,
  createShopitProductInFirestore,
  deletePolancoCarInFirestore,
  deleteShopitProductInFirestore,
  isAdminSessionUnlocked,
  setAdminSessionUnlocked,
  subscribeToPolancoCarsLive,
  subscribeToShopitProductsLive,
  updateAdminPassword,
  verifyAdminPassword,
} from '../lib/adminPortal';

const DEVICE_MODEL_OPTIONS: { value: ShopitDeviceModelLabel; label: string }[] = [
  { value: 'Android', label: 'Android (Custom Android)' },
  { value: 'Samsung Z Fold 8', label: 'Samsung Z Fold 8' },
  { value: 'iPhone 12 Pro', label: 'iPhone 12 Pro' },
  { value: 'iPhone 13 Pro', label: 'iPhone 13 Pro' },
  { value: 'iPhone 16 Pro', label: 'iPhone 16 Pro' },
  { value: 'iPhone 16 Plus', label: 'iPhone 16 Plus' },
  { value: 'iPhone 16', label: 'iPhone 16' },
  { value: 'iPhone 17 Pro', label: 'iPhone 17 Pro' },
  { value: 'iPhone 17 Air', label: 'iPhone 17 Air' },
  { value: 'iPhone 18 Pro', label: 'iPhone 18 Pro' },
];

type AdminTab = 'polanco' | 'shopit' | 'havenstone' | 'settings';

export const AdminPortalPage: React.FC = () => {
  const [unlocked, setUnlocked] = useState<boolean>(() => isAdminSessionUnlocked());
  const [passwordInput, setPasswordInput] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('polanco');
  const [cars, setCars] = useState<(PolancoVehicle & { images?: string[] })[]>([]);
  const [products, setProducts] = useState<ShopitProduct[]>([]);
  const [hsListings, setHsListings] = useState<HavenstoneListing[]>([]);

  // Notice banner
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // Polanco Form State
  const [carName, setCarName] = useState('');
  const [carType, setCarType] = useState<CarType>('SUV');
  const [carCondition, setCarCondition] = useState<CarCondition>('Brand New');
  const [carCountry, setCarCountry] = useState<CarCountry>('Abroad');
  const [carPrice, setCarPrice] = useState('');
  const [carDescription, setCarDescription] = useState('');
  const [carImages, setCarImages] = useState<string[]>([]);
  const [savingCar, setSavingCar] = useState(false);

  // Shopit Form State
  const [prodName, setProdName] = useState('');
  const [prodCurrency, setProdCurrency] = useState<'USD' | 'NGN'>('USD');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('10');
  const [prodCategory, setProdCategory] = useState('Electronics');
  const [prodDescription, setProdDescription] = useState('');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodElectronicsType, setProdElectronicsType] = useState<ElectronicsSubType>('standard');
  const [prodDeviceUsability, setProdDeviceUsability] = useState<'' | DeviceUsability>('');
  const [prodDeviceModel, setProdDeviceModel] = useState<ShopitDeviceModelLabel>('Android');
  const [prodDeviceColor, setProdDeviceColor] = useState<PhoneChassisColor>('navyblue');
  const [prodDeviceStorage, setProdDeviceStorage] = useState<DeviceStorageCapacity>('64GB');
  const [prodAndroidName, setProdAndroidName] = useState(DEFAULT_ANDROID_PHONE_NAME);
  const [prodAndroidCamera, setProdAndroidCamera] = useState<AndroidCameraType>(DEFAULT_ANDROID_CAMERA_TYPE);
  const [prodAndroidInterface, setProdAndroidInterface] = useState<AndroidInterfaceType>(DEFAULT_ANDROID_INTERFACE_TYPE);
  const [prodAndroidBattery, setProdAndroidBattery] = useState(String(DEFAULT_ANDROID_BATTERY_MAH));
  const [prodAndroidSideFp, setProdAndroidSideFp] = useState(false);
  // System (Laptop / Desktop) spec
  const [sysBrand, setSysBrand] = useState<SystemBrand>('iMac');
  const [sysWinVer, setSysWinVer] = useState<WindowsVersion>('Windows 11');
  const [sysStorage, setSysStorage] = useState<SystemStorageCapacity>('512GB');
  const [sysColor, setSysColor] = useState<SystemColor>('silver');
  const [sysInputMode, setSysInputMode] = useState<SystemInputMode>('touch-and-mouse');
  const [sysBiometrics, setSysBiometrics] = useState<SystemBiometrics>('fingerprint');
  const [sysProcessor, setSysProcessor] = useState<SystemProcessor>('Intel Core i7');
  const [savingProd, setSavingProd] = useState(false);

  // Settings Password Change State
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  // Subscribe live once unlocked
  useEffect(() => {
    if (!unlocked) return;
    const unsubCars = subscribeToPolancoCarsLive((list) => {
      setCars(list as (PolancoVehicle & { images?: string[] })[]);
    });
    const unsubProds = subscribeToShopitProductsLive((list) => {
      setProducts(list);
    });
    const unsubHs = subscribeToHavenstoneListings((list) => {
      setHsListings(list);
    });
    return () => {
      unsubCars();
      unsubProds();
      unsubHs();
    };
  }, [unlocked]);

  const showNotice = (type: 'success' | 'error', msg: string) => {
    setNotice({ type, msg });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setVerifying(true);
    try {
      const ok = await verifyAdminPassword(passwordInput);
      if (!ok) {
        setLoginError('Invalid password.');
        setVerifying(false);
        return;
      }
      setAdminSessionUnlocked(true);
      setUnlocked(true);
      setPasswordInput('');
    } catch {
      setLoginError('Unable to verify password right now.');
    } finally {
      setVerifying(false);
    }
  };

  const handleLock = () => {
    setAdminSessionUnlocked(false);
    setUnlocked(false);
    setNotice(null);
  };

  // --- Polanco Handlers ---
  const handleCarFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = 10 - carImages.length;
    if (remaining <= 0) {
      showNotice('error', 'Maximum of 10 images per vehicle.');
      e.target.value = '';
      return;
    }
    const picked: File[] = Array.from<File>(files).slice(0, remaining);
    const loaded: string[] = [];
    for (const f of picked) {
      if (!f.type.startsWith('image/')) continue;
      try {
        loaded.push(await readImageFileAsDataUrl(f));
      } catch {}
    }
    if (loaded.length > 0) {
      setCarImages((prev) => [...prev, ...loaded].slice(0, 10));
    }
    e.target.value = '';
  };

  const handlePublishCar = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const trimmed = carName.trim();
    const numericPrice = parseFloat(carPrice);
    if (!trimmed) return showNotice('error', 'Please enter a vehicle name.');
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return showNotice('error', 'Please enter a valid positive price.');
    }
    if (carImages.length === 0) {
      return showNotice('error', 'Please upload at least one vehicle image.');
    }

    setSavingCar(true);
    try {
      await createPolancoCarInFirestore(
        {
          name: trimmed,
          carType,
          condition: carCondition,
          country: carCountry,
          price: numericPrice,
          description:
            carDescription.trim() ||
            `${carCondition} ${trimmed} (${carType}) listed via Polanco Motors.`,
        },
        carImages
      );
      setCarName('');
      setCarPrice('');
      setCarDescription('');
      setCarImages([]);
      showNotice('success', `Published "${trimmed}" live to Polanco Motors for all players.`);
    } catch (err) {
      console.error(err);
      showNotice('error', 'Failed to publish vehicle to Firebase.');
    } finally {
      setSavingCar(false);
    }
  };

  const handleDeleteCar = async (car: PolancoVehicle) => {
    try {
      await deletePolancoCarInFirestore(car);
      showNotice('success', `Removed "${car.name}" from Polanco Motors.`);
    } catch (err) {
      console.error(err);
      showNotice('error', 'Failed to delete vehicle.');
    }
  };

  // --- Shopit Handlers ---
  const handleProdFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = MAX_SHOPIT_PRODUCT_IMAGES - prodImages.length;
    if (remaining <= 0) {
      showNotice('error', `Maximum of ${MAX_SHOPIT_PRODUCT_IMAGES} images per product.`);
      e.target.value = '';
      return;
    }
    const picked: File[] = Array.from<File>(files).slice(0, remaining);
    const loaded: string[] = [];
    for (const f of picked) {
      if (!f.type.startsWith('image/')) continue;
      try {
        loaded.push(await readProductImageFileAsDataUrl(f, 960));
      } catch {}
    }
    if (loaded.length > 0) {
      setProdImages((prev) => [...prev, ...loaded].slice(0, MAX_SHOPIT_PRODUCT_IMAGES));
    }
    e.target.value = '';
  };

  const handlePublishProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const trimmed = prodName.trim();
    const numericPrice = parseFloat(prodPrice);
    const numericStock = Math.max(1, parseInt(prodStock, 10) || 1);

    if (!trimmed) return showNotice('error', 'Please enter a product name.');
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return showNotice('error', 'Please enter a valid positive price.');
    }
    if (prodCategory === 'Electronics' && prodElectronicsType === 'device' && !prodDeviceUsability) {
      return showNotice('error', 'Please select Usable or Non-Usable for the device.');
    }
    if (prodImages.length === 0) {
      return showNotice('error', 'Please upload at least one product image.');
    }

    const usdPrice =
      prodCurrency === 'USD'
        ? numericPrice
        : Number((numericPrice / SHOPIT_USD_RATE).toFixed(4));
    const ngnPrice =
      prodCurrency === 'NGN' ? numericPrice : Math.round(numericPrice * SHOPIT_USD_RATE);

    const isDevice = prodCategory === 'Electronics' && prodElectronicsType === 'device';
    const isSystem = prodCategory === 'Electronics' && prodElectronicsType === 'system';
    const systemSpec: ComputerSystemSpec | undefined = isSystem
      ? normalizeComputerSystemSpec({
          brand: sysBrand,
          osName: sysBrand === 'iMac' ? 'macOS' : sysWinVer,
          storage: sysStorage,
          color: sysColor,
          inputMode: sysInputMode,
          biometrics: sysBiometrics,
          processor: sysProcessor,
        })
      : undefined;

    const newProduct: ShopitProduct = {
      id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      usdPrice,
      price: ngnPrice,
      category: prodCategory,
      units: numericStock,
      stock: numericStock,
      image: prodImages[0],
      images: prodImages,
      description: prodDescription.trim() || `${trimmed} available now on Shopit.`,
      rating: 4.8,
      creatorUid: 'admin_portal',
      createdAt: Date.now(),
      ...(isDevice
        ? {
            electronicsSubType: 'device' as const,
            deviceUsability: prodDeviceUsability as DeviceUsability,
            ...(prodDeviceUsability === 'usable'
              ? {
                  deviceModelType: prodDeviceModel,
                  deviceColor: prodDeviceColor,
                  deviceStorage: prodDeviceStorage,
                  ...(prodDeviceModel === 'Android'
                    ? {
                        androidPhoneName: prodAndroidName.trim() || DEFAULT_ANDROID_PHONE_NAME,
                        androidCameraType: prodAndroidCamera,
                        androidInterfaceType: prodAndroidInterface,
                        androidBatteryMah: Math.max(1000, parseInt(prodAndroidBattery, 10) || DEFAULT_ANDROID_BATTERY_MAH),
                        androidHasSideFingerprint: prodAndroidSideFp,
                      }
                    : {}),
                }
              : {}),
          }
        : isSystem && systemSpec
        ? {
            electronicsSubType: 'system' as const,
            systemSpec,
          }
        : {}),
    };

    setSavingProd(true);
    try {
      await createShopitProductInFirestore(newProduct, prodImages);
      setProdName('');
      setProdPrice('');
      setProdStock('10');
      setProdDescription('');
      setProdImages([]);
      showNotice('success', `Published "${trimmed}" live to Shopit for all players.`);
    } catch (err) {
      console.error(err);
      let detail = 'Failed to publish product to Firebase.';
      try {
        const rawMsg = err instanceof Error ? err.message : String(err);
        const parsed = rawMsg.startsWith('{') ? JSON.parse(rawMsg) : null;
        const inner = String(parsed?.error || rawMsg);
        if (inner.toLowerCase().includes('maximum allowed size') || inner.toLowerCase().includes('exceeds the maximum')) {
          detail = 'Images are too large for Firebase. Try fewer or smaller photos.';
        } else if (inner.toLowerCase().includes('permission')) {
          detail = 'Firebase permission denied. Check Firestore security rules.';
        } else if (inner.toLowerCase().includes('quota')) {
          detail = 'Firebase daily quota exceeded. Please try again later.';
        } else if (inner) {
          detail = `Failed to publish: ${inner.slice(0, 140)}`;
        }
      } catch {}
      showNotice('error', detail);
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProduct = async (product: ShopitProduct) => {
    try {
      await deleteShopitProductInFirestore(product.id);
      showNotice('success', `Deleted "${product.name}" from Shopit.`);
    } catch (err) {
      console.error(err);
      showNotice('error', 'Failed to delete product.');
    }
  };

  // --- Password Update Handler ---
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSavingPwd(true);
    try {
      const res = await updateAdminPassword(currentPwd, newPwd, confirmPwd);
      if (!res.ok) {
        showNotice('error', res.error || 'Could not update password.');
        return;
      }
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      showNotice('success', 'Admin password updated successfully.');
    } finally {
      setSavingPwd(false);
    }
  };

  const goBackToApp = () => {
    window.location.href = '/';
  };

  // Lock screen — NO hint or mention of the default password anywhere
  if (!unlocked) {
    return (
      <div className="min-h-screen w-full bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-7 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center">
              <Lock className="w-7 h-7 text-amber-400" />
            </div>
            <h1 className="text-xl font-black tracking-tight">Admin Portal</h1>
            <p className="text-xs text-slate-400">
              Enter password to continue
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="relative">
              <input
                type={showLoginPassword ? 'text' : 'password'}
                required
                autoFocus
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (loginError) setLoginError(null);
                }}
                placeholder="Password"
                className="w-full px-4 py-3 pr-11 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 text-sm text-white placeholder-slate-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowLoginPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={verifying}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {verifying ? 'Checking...' : 'Unlock'}
            </button>
          </form>

          <button
            type="button"
            onClick={goBackToApp}
            className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Simulator</span>
          </button>
        </div>
      </div>
    );
  }

  const availableColors = getColorsForDeviceModel(prodDeviceModel);
  const availableStorages = getStorageOptionsForDeviceModel(prodDeviceModel);

  return (
    <div className="min-h-screen w-full bg-slate-950 text-white flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 sm:px-6 py-3.5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-black leading-none tracking-tight">
                Admin Control Portal
              </h1>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Live sync for Polanco Motors &amp; Shopit Store
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={goBackToApp}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Simulator</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-bold text-rose-300 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Tab Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-slate-900 border border-slate-800">
          {[
            { id: 'polanco' as const, label: `Polanco Motors (${cars.length})`, icon: Car },
            { id: 'shopit' as const, label: `Shopit Store (${products.length})`, icon: ShoppingBag },
            { id: 'havenstone' as const, label: `Havenstone (${hsListings.length})`, icon: Building2 },
            { id: 'settings' as const, label: 'Settings', icon: Settings },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  setNotice(null);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Status Notice */}
        {notice && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5 ${
              notice.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
            }`}
          >
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span className="flex-1">{notice.msg}</span>
            <button type="button" onClick={() => setNotice(null)} className="cursor-pointer opacity-70 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 1: POLANCO MOTORS */}
        {activeTab === 'polanco' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={handlePublishCar}
              className="rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-black">Upload Vehicle</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Published cars appear live to every player and deliver in 2 hours.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold text-slate-400">
                  <span>Vehicle Photos (Max 10)</span>
                  <span>{carImages.length}/10</span>
                </div>
                <label className="flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-amber-400/50 bg-amber-500/5 hover:bg-amber-500/10 text-amber-300 text-xs font-bold cursor-pointer transition">
                  <Upload className="w-4 h-4" />
                  <span>Select Car Images</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={carImages.length >= 10}
                    onChange={handleCarFiles}
                    className="hidden"
                  />
                </label>
                {carImages.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pt-1">
                    {carImages.map((src, i) => (
                      <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-700 shrink-0">
                        <img src={src} alt={`Car ${i + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setCarImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Car Name</label>
                <input
                  type="text"
                  required
                  value={carName}
                  onChange={(e) => setCarName(e.target.value)}
                  placeholder="e.g. 2026 Mercedes-Benz G63 AMG"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-amber-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Car Type</label>
                  <select
                    value={carType}
                    onChange={(e) => setCarType(e.target.value as CarType)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none"
                  >
                    {CAR_TYPES.map((ct) => (
                      <option key={ct} value={ct}>{ct}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Condition</label>
                  <select
                    value={carCondition}
                    onChange={(e) => setCarCondition(e.target.value as CarCondition)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none"
                  >
                    <option value="Brand New">Brand New</option>
                    <option value="Used">Used</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Origin</label>
                  <select
                    value={carCountry}
                    onChange={(e) => setCarCountry(e.target.value as CarCountry)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none"
                  >
                    <option value="Abroad">Abroad (USD $)</option>
                    <option value="Nigeria">Nigeria (NGN ₦)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Price ({carCountry === 'Nigeria' ? '₦' : '$'})
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={carPrice}
                    onChange={(e) => setCarPrice(e.target.value)}
                    placeholder={carCountry === 'Nigeria' ? '45000000' : '85000'}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-amber-400 outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={carDescription}
                  onChange={(e) => setCarDescription(e.target.value)}
                  placeholder="Trim, engine, mileage, interior..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-amber-400 outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingCar}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition disabled:opacity-50 cursor-pointer"
              >
                {savingCar ? 'Publishing Vehicle...' : 'Publish Live to Polanco Motors'}
              </button>
            </form>

            {/* Live Car Inventory */}
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h2 className="text-base font-black">Live Vehicles ({cars.length})</h2>
              {cars.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No live vehicles published yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                  {cars.map((c) => {
                    const thumb = c.images?.[0];
                    return (
                      <div
                        key={c.id}
                        className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                            {thumb ? (
                              <img src={thumb} alt={c.name} className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-slate-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold truncate">{c.name}</p>
                            <p className="text-xs font-bold text-amber-400 tabular-nums">
                              {formatPolancoPrice(c.price, getVehicleCurrency(c.country))}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {c.carType} • {c.condition} • {c.country}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCar(c)}
                          className="w-9 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 flex items-center justify-center shrink-0 cursor-pointer"
                          aria-label={`Delete ${c.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SHOPIT STORE */}
        {activeTab === 'shopit' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <form
              onSubmit={handlePublishProduct}
              className="rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-black">Upload Shopit Product</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Live for all players. Delivery: 2–3 hrs (NGN) • 5 hrs (International USD).
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="e.g. Premium Wireless Headphones"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Price / Currency</label>
                  <div className="flex gap-1.5">
                    <select
                      value={prodCurrency}
                      onChange={(e) => setProdCurrency(e.target.value as 'USD' | 'NGN')}
                      className="w-16 px-2 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none"
                    >
                      <option value="USD">$</option>
                      <option value="NGN">₦</option>
                    </select>
                    <input
                      type="number"
                      required
                      min="1"
                      step="any"
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="150"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-400 outline-none tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Stock Qty</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-400 outline-none tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Category</label>
                <select
                  value={prodCategory}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProdCategory(val);
                    if (val !== 'Electronics') {
                      setProdElectronicsType('standard');
                      setProdDeviceUsability('');
                    }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none"
                >
                  <option value="Clothes">Clothes</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Cars">Cars</option>
                  <option value="Food">Food</option>
                  <option value="Beauty">Beauty</option>
                  <option value="Collectibles">Collectibles</option>
                </select>
              </div>

              {prodCategory === 'Electronics' && (
                <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'standard' as const, label: 'Standard' },
                      { id: 'device' as const, label: 'Phone / Device', icon: Smartphone },
                      { id: 'system' as const, label: 'PC / Laptop', icon: Laptop },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setProdElectronicsType(opt.id);
                          if (opt.id !== 'device') setProdDeviceUsability('');
                        }}
                        className={`py-2 px-2 rounded-xl text-[10.5px] font-bold border transition cursor-pointer ${
                          prodElectronicsType === opt.id
                            ? 'bg-indigo-600 border-indigo-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {prodElectronicsType === 'device' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        {(['usable', 'non-usable'] as const).map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setProdDeviceUsability(u)}
                            className={`py-2 rounded-xl text-[11px] font-bold border uppercase cursor-pointer ${
                              prodDeviceUsability === u
                                ? 'bg-emerald-600 border-emerald-400 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                      {prodDeviceUsability === 'usable' && (
                        <div className="space-y-2">
                          <select
                            value={prodDeviceModel}
                            onChange={(e) => {
                              const nextModel = e.target.value as ShopitDeviceModelLabel;
                              setProdDeviceModel(nextModel);
                              setProdDeviceColor(getColorsForDeviceModel(nextModel)[0]?.id || 'navyblue');
                              setProdDeviceStorage(getStorageOptionsForDeviceModel(nextModel)[0] || '64GB');
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                          >
                            {DEVICE_MODEL_OPTIONS.map((m) => (
                              <option key={m.value} value={m.value}>{m.label}</option>
                            ))}
                          </select>
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={prodDeviceColor}
                              onChange={(e) => setProdDeviceColor(e.target.value as PhoneChassisColor)}
                              className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                            >
                              {availableColors.map((c) => (
                                <option key={c.id} value={c.id}>{c.label}</option>
                              ))}
                            </select>
                            <select
                              value={prodDeviceStorage}
                              onChange={(e) => setProdDeviceStorage(e.target.value as DeviceStorageCapacity)}
                              className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                            >
                              {availableStorages.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>
                          {prodDeviceModel === 'Android' && (
                            <div className="space-y-2 pt-1">
                              <input
                                type="text"
                                value={prodAndroidName}
                                onChange={(e) => setProdAndroidName(e.target.value)}
                                placeholder="Android model name"
                                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={prodAndroidCamera}
                                  onChange={(e) => setProdAndroidCamera(e.target.value as AndroidCameraType)}
                                  className="w-full px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                                >
                                  {ANDROID_CAMERA_OPTIONS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                                  ))}
                                </select>
                                <select
                                  value={prodAndroidInterface}
                                  onChange={(e) => setProdAndroidInterface(e.target.value as AndroidInterfaceType)}
                                  className="w-full px-2 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                                >
                                  {ANDROID_INTERFACE_OPTIONS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                                  ))}
                                </select>
                              </div>
                              <div className="flex items-center gap-3">
                                <input
                                  type="number"
                                  min="1000"
                                  value={prodAndroidBattery}
                                  onChange={(e) => setProdAndroidBattery(e.target.value)}
                                  placeholder="mAh"
                                  className="w-28 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                                />
                                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={prodAndroidSideFp}
                                    onChange={(e) => setProdAndroidSideFp(e.target.checked)}
                                  />
                                  Side Fingerprint
                                </label>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {prodElectronicsType === 'system' && (
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={sysBrand}
                        onChange={(e) => setSysBrand(e.target.value as SystemBrand)}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        {SYSTEM_BRAND_OPTIONS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                      {sysBrand !== 'iMac' && (
                        <select
                          value={sysWinVer}
                          onChange={(e) => setSysWinVer(e.target.value as WindowsVersion)}
                          className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                        >
                          {WINDOWS_VERSION_OPTIONS.map((w) => (
                            <option key={w} value={w}>{w}</option>
                          ))}
                        </select>
                      )}
                      <select
                        value={sysStorage}
                        onChange={(e) => setSysStorage(e.target.value as SystemStorageCapacity)}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        {SYSTEM_STORAGE_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      <select
                        value={sysColor}
                        onChange={(e) => setSysColor(e.target.value as SystemColor)}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        {SYSTEM_COLOR_OPTIONS.map((c) => (
                          <option key={c.id} value={c.id}>{c.label}</option>
                        ))}
                      </select>
                      <select
                        value={sysInputMode}
                        onChange={(e) => setSysInputMode(e.target.value as SystemInputMode)}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        <option value="touch-and-mouse">Touch &amp; Mouse</option>
                        <option value="mouse-only">Mouse Only</option>
                      </select>
                      <select
                        value={sysBiometrics}
                        onChange={(e) => setSysBiometrics(e.target.value as SystemBiometrics)}
                        className="px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        {SYSTEM_BIOMETRICS_OPTIONS.map((b) => (
                          <option key={b.id} value={b.id}>{b.label}</option>
                        ))}
                      </select>
                      <select
                        value={sysProcessor}
                        onChange={(e) => setSysProcessor(e.target.value as SystemProcessor)}
                        className="col-span-2 px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                      >
                        {SYSTEM_PROCESSOR_OPTIONS.map((p) => (
                          <option key={p.id} value={p.id}>{p.id} ({p.speedLabel})</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="Product details..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:border-emerald-400 outline-none resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold text-slate-400">
                  <span>Product Photos (Max {MAX_SHOPIT_PRODUCT_IMAGES})</span>
                  <span>{prodImages.length}/{MAX_SHOPIT_PRODUCT_IMAGES}</span>
                </div>
                <label className="flex items-center justify-center gap-2 py-4 rounded-2xl border-2 border-dashed border-emerald-400/50 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-300 text-xs font-bold cursor-pointer transition">
                  <Upload className="w-4 h-4" />
                  <span>Select Product Images</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={prodImages.length >= MAX_SHOPIT_PRODUCT_IMAGES}
                    onChange={handleProdFiles}
                    className="hidden"
                  />
                </label>
                {prodImages.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pt-1">
                    {prodImages.map((src, i) => (
                      <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-700 shrink-0">
                        <img src={src} alt={`Prod ${i + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setProdImages((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingProd}
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition disabled:opacity-50 cursor-pointer"
              >
                {savingProd ? 'Publishing Product...' : 'Publish Live to Shopit'}
              </button>
            </form>

            {/* Live Shopit Inventory */}
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 space-y-3">
              <h2 className="text-base font-black">Live Products ({products.length})</h2>
              {products.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No live products published yet.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-xl bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                          {p.image || p.images?.[0] ? (
                            <img src={p.image || p.images?.[0]} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold truncate">{p.name}</p>
                          <p className="text-xs font-bold text-emerald-400 tabular-nums">
                            ${Number(p.usdPrice).toLocaleString()} • ₦{Math.round(p.price ?? p.usdPrice * SHOPIT_USD_RATE).toLocaleString()}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            {p.category} • Stock: {p.units ?? p.stock}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteProduct(p)}
                        className="w-9 h-9 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: HAVENSTONE HOUSES / HOTELS */}
        {activeTab === 'havenstone' && (
          <AdminHavenstoneTab listings={hsListings} onNotice={setNotice} />
        )}

        {/* TAB 4: SETTINGS (ADMIN PASSWORD) */}
        {activeTab === 'settings' && (
          <div className="max-w-lg rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-5">
            <div>
              <h2 className="text-base font-black">Admin Password Settings</h2>
              <p className="text-xs text-slate-400 mt-1">
                Update the password required to access this portal.
              </p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-amber-400 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPwd}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition disabled:opacity-60 cursor-pointer"
              >
                {savingPwd ? 'Saving Password...' : 'Update Password'}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};
