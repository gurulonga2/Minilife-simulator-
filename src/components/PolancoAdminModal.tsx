import React, { useState, useEffect } from 'react';
import { X, Upload, Trash2, Car, CheckCircle2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import {
  CAR_TYPES,
  CarType,
  CarCondition,
  CarCountry,
  PolancoVehicle,
  POLANCO_INVENTORY_EVENT,
  readPolancoInventory,
  writePolancoInventory,
  readUserGarage,
  readImageFileAsDataUrl,
  saveVehicleImagesToDB,
  loadVehicleImagesFromDB,
  deleteVehicleImagesFromDB,
  formatPolancoPrice,
  getVehicleCurrency,
} from '../lib/polanco';

interface PolancoAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
}

export const PolancoAdminModal: React.FC<PolancoAdminModalProps> = ({
  isOpen,
  onClose,
  onTriggerNotification,
  addLog,
}) => {
  const [name, setName] = useState('');
  const [carType, setCarType] = useState<CarType>('SUV');
  const [condition, setCondition] = useState<CarCondition>('Brand New');
  const [country, setCountry] = useState<CarCountry>('Abroad');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [pictures, setPictures] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [inventory, setInventory] = useState<PolancoVehicle[]>(readPolancoInventory);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    const sync = () => {
      setInventory(readPolancoInventory());
    };
    sync();
    window.addEventListener(POLANCO_INVENTORY_EVENT, sync);
    return () => window.removeEventListener(POLANCO_INVENTORY_EVENT, sync);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    (async () => {
      const nextThumbs: Record<string, string> = {};
      for (const item of inventory) {
        const imgs = await loadVehicleImagesFromDB(item.id, item.imageIds);
        if (imgs[0]) nextThumbs[item.id] = imgs[0];
      }
      if (active) setThumbs(nextThumbs);
    })();
    return () => {
      active = false;
    };
  }, [inventory, isOpen]);

  if (!isOpen) return null;

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setNotice(null);

    const remainingSlots = 10 - pictures.length;
    if (remainingSlots <= 0) {
      setNotice({ type: 'error', msg: 'Maximum of 10 pictures reached per vehicle.' });
      e.target.value = '';
      return;
    }

    const selected: File[] = Array.from(files as FileList).slice(0, remainingSlots);
    const loaded: string[] = [];
    for (const file of selected) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const dataUrl = await readImageFileAsDataUrl(file);
        loaded.push(dataUrl);
      } catch {
        // skip unreadable image
      }
    }

    if (loaded.length > 0) {
      setPictures((prev) => [...prev, ...loaded].slice(0, 10));
    }
    if (files.length > remainingSlots) {
      setNotice({ type: 'error', msg: `Only the first ${remainingSlots} image(s) were added (max 10).` });
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    const trimmedName = name.trim();
    const numericPrice = parseFloat(price);

    if (!trimmedName) {
      setNotice({ type: 'error', msg: 'Please enter the Car Name.' });
      return;
    }
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setNotice({ type: 'error', msg: 'Please enter a valid positive price.' });
      return;
    }
    if (pictures.length === 0) {
      setNotice({ type: 'error', msg: 'Please upload at least 1 vehicle picture.' });
      return;
    }

    setIsSaving(true);
    try {
      const vehicleId = `car_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const imageIds = await saveVehicleImagesToDB(vehicleId, pictures);

      const newVehicle: PolancoVehicle = {
        id: vehicleId,
        name: trimmedName,
        carType,
        condition,
        country,
        description: description.trim() || `${condition} ${trimmedName} (${carType}) sourced via Polanco Motors.`,
        price: numericPrice,
        imageCount: imageIds.length,
        imageIds,
        createdAt: Date.now(),
      };

      const existing = readPolancoInventory();
      writePolancoInventory([newVehicle, ...existing]);

      setName('');
      setDescription('');
      setPrice('');
      setPictures([]);
      setNotice({
        type: 'success',
        msg: `${trimmedName} added to Polanco Motors (${formatPolancoPrice(numericPrice, getVehicleCurrency(country))}).`,
      });
      onTriggerNotification('Polanco Admin', `Listed ${trimmedName} in Polanco Motors.`);
      addLog(`Polanco Admin: Added ${trimmedName} (${country}, ${condition}) to inventory.`);
    } catch (err) {
      console.error('Failed to add vehicle:', err);
      setNotice({ type: 'error', msg: 'Failed to save vehicle photos to IndexedDB.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteVehicle = async (item: PolancoVehicle) => {
    const remaining = readPolancoInventory().filter((v) => v.id !== item.id);
    writePolancoInventory(remaining);
    const inGarage = readUserGarage().some((g) => g.id === item.id);
    if (!inGarage) {
      await deleteVehicleImagesFromDB(item.id, item.imageIds);
    }
    addLog(`Polanco Admin: Removed ${item.name} from inventory.`);
  };

  return (
    <div
      id="polanco_admin_modal"
      className="absolute inset-0 z-50 bg-black/55 backdrop-blur-sm flex flex-col justify-end animate-fadeIn"
    >
      <div className="bg-zinc-100 text-zinc-900 rounded-t-[28px] h-[92%] flex flex-col overflow-hidden shadow-2xl border-t border-white/40">
        {/* Modal Header */}
        <div className="px-4 py-3.5 bg-white border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-zinc-900 text-amber-400 flex items-center justify-center shrink-0">
              <Car className="w-4.5 h-4.5" />
            </div>
            <div className="text-left">
              <h3 className="text-sm font-bold tracking-tight text-zinc-900 leading-tight">Polanco Admin</h3>
              <p className="text-[10px] text-zinc-500">Add &amp; manage dealership vehicles</p>
            </div>
          </div>
          <button
            id="polanco_admin_close_btn"
            type="button"
            onClick={onClose}
            aria-label="Close Polanco Admin"
            className="w-9 h-9 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 flex items-center justify-center cursor-pointer active:scale-95 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {notice && (
            <div
              id="polanco_admin_notice"
              className={`p-3 rounded-2xl text-xs font-semibold flex items-center gap-2 border ${
                notice.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{notice.msg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-3 shadow-xs text-left">
            {/* Pictures Upload (Max 10, saved to IndexedDB) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                  Pictures (Max 10 • IndexedDB)
                </label>
                <span className="text-[10px] font-semibold text-zinc-400 tabular-nums">
                  {pictures.length}/10
                </span>
              </div>

              <label
                htmlFor="polanco_admin_pictures_input"
                className={`w-full min-h-[54px] rounded-xl border-2 border-dashed flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold cursor-pointer transition ${
                  pictures.length >= 10
                    ? 'border-zinc-200 bg-zinc-50 text-zinc-400 cursor-not-allowed'
                    : 'border-amber-400/70 bg-amber-50/40 text-amber-800 hover:bg-amber-50'
                }`}
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>
                  {pictures.length >= 10 ? 'Maximum 10 images attached' : 'Upload Vehicle Pictures'}
                </span>
                <input
                  id="polanco_admin_pictures_input"
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={pictures.length >= 10}
                  onChange={handleFilesSelected}
                  className="hidden"
                />
              </label>

              {pictures.length > 0 && (
                <div className="flex gap-2 overflow-x-auto py-1">
                  {pictures.map((src, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border border-zinc-200 shrink-0 bg-zinc-100">
                      <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPictures((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={`Remove picture ${idx + 1}`}
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Car Name */}
            <div className="space-y-1">
              <label htmlFor="polanco_admin_car_name" className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                Car Name
              </label>
              <input
                id="polanco_admin_car_name"
                type="text"
                placeholder="e.g. 2026 Mercedes-Benz G63 AMG"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {/* Car Type & Condition */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="polanco_admin_car_type" className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                  Car Type
                </label>
                <select
                  id="polanco_admin_car_type"
                  value={carType}
                  onChange={(e) => setCarType(e.target.value as CarType)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {CAR_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="polanco_admin_condition" className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                  Condition
                </label>
                <select
                  id="polanco_admin_condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as CarCondition)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Brand New">Brand New</option>
                  <option value="Used">Used</option>
                </select>
              </div>
            </div>

            {/* Country & Price */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="polanco_admin_country" className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                  Country
                </label>
                <select
                  id="polanco_admin_country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value as CarCountry)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-2.5 py-2.5 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="Abroad">Abroad (USD $)</option>
                  <option value="Nigeria">Nigeria (NGN ₦)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="polanco_admin_price" className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                  Price ({country === 'Nigeria' ? '₦ NGN' : '$ USD'})
                </label>
                <input
                  id="polanco_admin_price"
                  type="number"
                  step="any"
                  min="1"
                  placeholder={country === 'Nigeria' ? 'e.g. 45000000' : 'e.g. 85000'}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2.5 text-xs font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </div>
            </div>

            {/* Description */}
            <div className="space-y-1">
              <label htmlFor="polanco_admin_description" className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                Description
              </label>
              <textarea
                id="polanco_admin_description"
                rows={3}
                placeholder="Mileage, trim, interior finish, engine specs..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
              />
            </div>

            <button
              id="polanco_admin_submit_btn"
              type="submit"
              disabled={isSaving}
              className="w-full min-h-[46px] rounded-xl bg-zinc-900 hover:bg-zinc-800 text-amber-400 font-bold text-xs tracking-wide transition active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? 'Saving Vehicle & Photos...' : 'Publish Vehicle to Polanco Motors'}
            </button>
          </form>

          {/* Listed Inventory Preview */}
          <div className="space-y-2 pb-4">
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider ml-1 text-left">
              Active Showroom Inventory ({inventory.length})
            </p>
            {inventory.length === 0 ? (
              <div className="bg-white rounded-2xl border border-zinc-200/70 p-4 text-center text-xs text-zinc-400">
                No vehicles listed yet. Add your first car above.
              </div>
            ) : (
              <div className="space-y-2">
                {inventory.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border border-zinc-200/70 p-2.5 flex items-center justify-between gap-2.5 shadow-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-zinc-100 border border-zinc-200 overflow-hidden flex items-center justify-center shrink-0">
                        {thumbs[item.id] ? (
                          <img src={thumbs[item.id]} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-zinc-400" />
                        )}
                      </div>
                      <div className="min-w-0 text-left">
                        <p className="text-xs font-bold text-zinc-900 truncate">{item.name}</p>
                        <p className="text-[10.5px] font-semibold text-amber-700 tabular-nums">
                          {formatPolancoPrice(item.price, getVehicleCurrency(item.country))}
                        </p>
                        <p className="text-[9.5px] text-zinc-500">
                          {item.carType} • {item.condition} • {item.country}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteVehicle(item)}
                      aria-label={`Delete ${item.name}`}
                      className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
