import React, { useState } from 'react';
import {
  Building2,
  Trash2,
  Upload,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import {
  HAVENSTONE_AMENITIES,
  HAVENSTONE_MAX_IMAGES,
  HavenstoneCategory,
  HavenstoneHotelType,
  HavenstoneListing,
  createHavenstoneListing,
  deleteHavenstoneListing,
  formatNaira,
  readHavenstoneImageFileAsDataUrl,
} from '../lib/havenstone';

interface AdminHavenstoneTabProps {
  listings: HavenstoneListing[];
  onNotice: (n: { type: 'success' | 'error'; msg: string } | null) => void;
}

export const AdminHavenstoneTab: React.FC<AdminHavenstoneTabProps> = ({
  listings,
  onNotice,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HavenstoneCategory>('hotel');
  const [priceNgn, setPriceNgn] = useState('');
  const [hotelType, setHotelType] = useState<HavenstoneHotelType>('standard');
  const [suiteRooms, setSuiteRooms] = useState('2');
  const [roomsAvailable, setRoomsAvailable] = useState('10');
  const [roomServiceEnabled, setRoomServiceEnabled] = useState(false);
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [amenitiesMap, setAmenitiesMap] = useState<Record<string, { checked: boolean; count: number }>>({});
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const toggleAmenity = (amenity: string) => {
    setAmenitiesMap((prev) => {
      const curr = prev[amenity];
      if (curr?.checked) {
        const next = { ...prev };
        delete next[amenity];
        return next;
      }
      return { ...prev, [amenity]: { checked: true, count: curr?.count || 1 } };
    });
  };

  const setAmenityCount = (amenity: string, count: number) => {
    setAmenitiesMap((prev) => ({
      ...prev,
      [amenity]: { checked: true, count: Math.max(1, Math.min(20, count || 1)) },
    }));
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (!files.length) return;
    const remaining = HAVENSTONE_MAX_IMAGES - images.length;
    if (remaining <= 0) {
      onNotice({ type: 'error', msg: `Maximum of ${HAVENSTONE_MAX_IMAGES} images allowed per listing.` });
      e.target.value = '';
      return;
    }
    try {
      const batch = files.slice(0, remaining);
      const urls = await Promise.all(batch.map((f) => readHavenstoneImageFileAsDataUrl(f)));
      setImages((prev) => [...prev, ...urls].slice(0, HAVENSTONE_MAX_IMAGES));
    } catch (err) {
      onNotice({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to process images.' });
    }
    e.target.value = '';
  };

  const resetForm = () => {
    setName('');
    setPriceNgn('');
    setHotelType('standard');
    setSuiteRooms('2');
    setRoomsAvailable('10');
    setRoomServiceEnabled(false);
    setBedrooms('3');
    setBathrooms('3');
    setAmenitiesMap({});
    setDescription('');
    setImages([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(String(priceNgn).replace(/[^0-9.]/g, ''));
    if (!name.trim()) {
      onNotice({ type: 'error', msg: `Please enter the ${category === 'hotel' ? 'hotel name' : 'property name'}.` });
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      onNotice({ type: 'error', msg: 'Please enter a valid price in Naira (₦).' });
      return;
    }
    setSaving(true);
    onNotice(null);
    try {
      const selectedAmenities = (Object.entries(amenitiesMap) as Array<[string, { checked: boolean; count: number }]>)
        .filter(([, v]) => v.checked)
        .map(([amenityName, v]) => ({ name: amenityName, count: v.count }));

      await createHavenstoneListing({
        name: name.trim(),
        category,
        priceNgn: numericPrice,
        ...(category === 'hotel'
          ? {
              hotelType,
              suiteRooms: hotelType === 'suite' ? Math.max(1, parseInt(suiteRooms, 10) || 1) : 1,
              roomsAvailable: Math.max(0, parseInt(roomsAvailable, 10) || 0),
              roomServiceEnabled,
            }
          : {
              bedrooms: Math.max(0, parseInt(bedrooms, 10) || 0),
              bathrooms: Math.max(0, parseInt(bathrooms, 10) || 0),
              amenities: selectedAmenities,
            }),
        description: description.trim(),
        images,
      });

      resetForm();
      onNotice({ type: 'success', msg: `${category === 'hotel' ? 'Hotel' : category === 'apartment' ? 'Apartment' : 'House'} published live to Havenstone & Hotels!` });
    } catch (err) {
      onNotice({
        type: 'error',
        msg: err instanceof Error ? err.message : 'Failed to upload listing. Try using fewer or smaller images.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    try {
      await deleteHavenstoneListing(id);
      onNotice({ type: 'success', msg: `Removed "${title}".` });
    } catch {
      onNotice({ type: 'error', msg: 'Could not delete listing.' });
    }
  };

  const selectedCount = (Object.values(amenitiesMap) as Array<{ checked: boolean; count: number }>).filter((a) => a.checked).length;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#113229] border border-[#d5c392]/40 flex items-center justify-center text-[#d5c392]">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black">Upload Havenstone Property / Hotel</h2>
            <p className="text-xs text-slate-400">
              Published listings appear live for every player inside Havenstone &amp; Hotels.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HavenstoneCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-[#d5c392] outline-none"
              >
                <option value="hotel">Hotel</option>
                <option value="apartment">Apartment (For Rent)</option>
                <option value="house">House for Sale</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                {category === 'hotel' ? 'Hotel Name' : 'Product / Property Name'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={category === 'hotel' ? 'e.g. Havenstone Grand Ikoyi' : category === 'apartment' ? 'e.g. Pearl 2-Bed Flat, VI' : 'e.g. Banana Island Mansion'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-[#d5c392] outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                {category === 'hotel'
                  ? 'Price per Day (₦ Naira Only)'
                  : category === 'apartment'
                    ? 'Rent Price per Month (₦ Naira Only)'
                    : 'House Sale Price (₦ Naira Only)'}
              </label>
              <input
                type="number"
                min="1"
                required
                value={priceNgn}
                onChange={(e) => setPriceNgn(e.target.value)}
                placeholder="e.g. 150000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:border-[#d5c392] outline-none"
              />
            </div>

            {category === 'hotel' ? (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Type of Hotel
                  </label>
                  <select
                    value={hotelType}
                    onChange={(e) => setHotelType(e.target.value as HavenstoneHotelType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-[#d5c392] outline-none"
                  >
                    <option value="standard">Standard Room</option>
                    <option value="suite">Suite</option>
                  </select>
                </div>

                {hotelType === 'suite' && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Number of Rooms (in Suite)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={suiteRooms}
                      onChange={(e) => setSuiteRooms(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:border-[#d5c392] outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Rooms Available for Booking
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={roomsAvailable}
                    onChange={(e) => setRoomsAvailable(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:border-[#d5c392] outline-none"
                  />
                </div>

                <label className="sm:col-span-2 flex items-start gap-3 p-3 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer hover:border-[#d5c392]/60 transition">
                  <input
                    type="checkbox"
                    checked={roomServiceEnabled}
                    onChange={(e) => setRoomServiceEnabled(e.target.checked)}
                    className="mt-0.5 accent-[#d5c392] w-4 h-4 rounded shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">Room Service Available</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Guests who book this hotel can request complimentary Foodora room service (all food &amp; pharmacy items free).
                    </p>
                  </div>
                </label>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Number of Rooms
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:border-[#d5c392] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">
                    Number of Baths
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white font-mono focus:border-[#d5c392] outline-none"
                  />
                </div>
              </>
            )}
          </div>

          {/* Special Amenities (Apartment & House only — default None) */}
          {category !== 'hotel' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-300">
                  Special Amenities ({selectedCount === 0 ? 'None' : `${selectedCount} selected`})
                </label>
                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAmenitiesMap({})}
                    className="text-[11px] text-rose-400 font-semibold cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-950 border border-slate-800 max-h-64 overflow-y-auto">
                {HAVENSTONE_AMENITIES.map((amenity) => {
                  const entry = amenitiesMap[amenity];
                  const checked = Boolean(entry?.checked);
                  return (
                    <div
                      key={amenity}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs transition ${
                        checked
                          ? 'bg-[#113229]/70 border-[#d5c392]/50 text-[#f5eed8]'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300'
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAmenity(amenity)}
                          className="accent-[#d5c392] rounded"
                        />
                        <span className="truncate text-[11px] font-medium">{amenity}</span>
                      </label>
                      {checked && (
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={entry.count}
                          onChange={(e) => setAmenityCount(amenity, parseInt(e.target.value, 10))}
                          className="w-12 px-1.5 py-0.5 rounded-lg bg-slate-950 border border-[#d5c392]/40 text-[11px] font-mono text-center text-white"
                          aria-label={`${amenity} count`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the location, interior, comfort, and features..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:border-[#d5c392] outline-none resize-none"
            />
          </div>

          {/* Up to 10 images */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-400">
                Pictures ({images.length} / {HAVENSTONE_MAX_IMAGES})
              </label>
              <label className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer">
                <ImageIcon className="w-3.5 h-3.5" />
                Add Pictures
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleUploadImages}
                  className="hidden"
                />
              </label>
            </div>
            {images.length > 0 && (
              <div className="grid grid-cols-5 gap-2">
                {images.map((src, i) => (
                  <div key={i} className="relative h-16 rounded-xl overflow-hidden border border-slate-700">
                    <img src={src} alt={`Preview ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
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
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#113229] hover:bg-[#19473a] border border-[#d5c392]/40 text-[#f5eed8] text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-[#d5c392]" />
            {saving ? 'Uploading...' : `Publish ${category === 'hotel' ? 'Hotel' : category === 'apartment' ? 'Apartment' : 'House'}`}
          </button>
        </form>
      </div>

      {/* Live Listings */}
      <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-black">Live Havenstone Listings ({listings.length})</h3>
        {listings.length === 0 ? (
          <p className="text-xs text-slate-400">No properties or hotels uploaded yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-3">
            {listings.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 p-3 rounded-2xl bg-slate-950 border border-slate-800"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center">
                  {item.images?.[0] ? (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-6 h-6 text-slate-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold text-white truncate">{item.name}</p>
                    <p className="text-[11px] text-[#d5c392] font-mono font-bold mt-0.5">
                      {formatNaira(item.priceNgn)}
                      {item.category === 'hotel' ? '/day' : item.category === 'apartment' ? '/mo' : ''}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {item.category === 'hotel'
                        ? `Hotel · ${item.hotelType === 'suite' ? `Suite (${item.suiteRooms || 1}rm)` : 'Standard'} · ${item.roomsAvailable ?? 0} avail${item.roomServiceEnabled ? ' · Room Service' : ''}`
                        : `${item.category === 'apartment' ? 'Apartment' : 'House'} · ${item.bedrooms || 0}rm / ${item.bathrooms || 0}ba · ${item.amenities?.length || 0} amenities`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id, item.name)}
                    className="self-start text-[10.5px] font-bold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer mt-1"
                  >
                    <Trash2 className="w-3 h-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
