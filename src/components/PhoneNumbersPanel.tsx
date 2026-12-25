import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Plus,
  Search,
  Smartphone,
  Trash2,
  X,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  COUNTRY_PHONE_LIST,
  CountryPhoneSpec,
  PHONE_NUMBERS_UPDATED_EVENT,
  VNUMBERS_ACCOUNT_NAME,
  VNUMBERS_BANK_NAME,
  VnumbersCheckoutSession,
  createVnumbersCheckout,
  readPendingVnumbersCheckout,
  writePendingVnumbersCheckout,
} from '../lib/phoneNumbers';
import {
  deleteSecondaryDevicePhone,
  getDevicePhoneNumbers,
} from '../lib/lifeProfile';

interface PhoneNumbersPanelProps {
  setActiveApp?: (appId: string | null) => void;
  title?: string;
}

export const PhoneNumbersPanel: React.FC<PhoneNumbersPanelProps> = ({
  setActiveApp,
  title = 'My Phone Numbers',
}) => {
  const [numbers, setNumbers] = useState(() => getDevicePhoneNumbers());
  const [pendingCheckout, setPendingCheckout] = useState<VnumbersCheckoutSession | null>(() =>
    readPendingVnumbersCheckout()
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [justPurchased, setJustPurchased] = useState<{ number: string; countryName: string } | null>(
    null
  );

  const syncState = () => {
    setNumbers(getDevicePhoneNumbers());
    setPendingCheckout(readPendingVnumbersCheckout());
  };

  useEffect(() => {
    syncState();
    const onNumbersUpdated = () => syncState();
    const onPurchased = (e: Event) => {
      const custom = e as CustomEvent<{ number?: string; countryName?: string }>;
      syncState();
      if (custom.detail?.number) {
        setJustPurchased({
          number: custom.detail.number,
          countryName: custom.detail.countryName || '',
        });
        setTimeout(() => setJustPurchased(null), 6000);
      }
    };
    window.addEventListener(PHONE_NUMBERS_UPDATED_EVENT, onNumbersUpdated);
    window.addEventListener('vnumbers_number_purchased', onPurchased);
    return () => {
      window.removeEventListener(PHONE_NUMBERS_UPDATED_EVENT, onNumbersUpdated);
      window.removeEventListener('vnumbers_number_purchased', onPurchased);
    };
  }, []);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toUpperCase();
    if (!q) return COUNTRY_PHONE_LIST;
    return COUNTRY_PHONE_LIST.filter(
      (c) =>
        c.name.includes(q) ||
        c.dialCode.includes(q) ||
        String(c.priceNGN).includes(q)
    );
  }, [countryQuery]);

  const handleCopy = (value: string, key: string) => {
    try {
      void navigator.clipboard?.writeText(value);
    } catch {
      // ignore
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const handleSelectCountry = (spec: CountryPhoneSpec) => {
    const session = createVnumbersCheckout(spec.name);
    if (session) {
      setPendingCheckout(session);
      setPickerOpen(false);
      setCountryQuery('');
    }
  };

  const handleDeleteSecondary = () => {
    deleteSecondaryDevicePhone();
    setConfirmDelete(false);
    syncState();
  };

  const hasMaxNumbers = Boolean(numbers.secondary);
  const showActiveCheckout = pendingCheckout && pendingCheckout.status === 'awaiting_payment';

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-white leading-none">{title}</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              {numbers.all.length} / 2 active numbers
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={hasMaxNumbers}
          onClick={() => {
            if (showActiveCheckout) return;
            setPickerOpen(true);
          }}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold transition ${
            hasMaxNumbers || showActiveCheckout
              ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              : 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Purchase success banner */}
      {justPurchased && (
        <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center gap-2 text-[11px] text-emerald-200 font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <p className="leading-tight">
              {justPurchased.countryName} number activated!
            </p>
            <p className="font-mono text-[10.5px] text-emerald-300">{justPurchased.number}</p>
          </div>
        </div>
      )}

      {/* Primary Nigerian Number (undeletable) */}
      <div className="rounded-2xl bg-zinc-900 border border-white/10 p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-emerald-400">
              Primary · Nigeria
            </span>
            <Lock className="w-2.5 h-2.5 text-zinc-500" />
          </div>
          <p className="text-sm font-bold text-white font-mono tracking-wide truncate">
            {numbers.primary}
          </p>
          <p className="text-[9.5px] text-zinc-500 mt-0.5">Cannot be deleted</p>
        </div>
        <button
          type="button"
          onClick={() => handleCopy(numbers.primary, 'primary')}
          className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 shrink-0 cursor-pointer transition"
          aria-label="Copy primary number"
        >
          {copiedKey === 'primary' ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Secondary Number (deletable) */}
      {numbers.secondary && (
        <div className="rounded-2xl bg-zinc-900 border border-sky-500/25 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <Globe className="w-3 h-3 text-sky-400" />
                <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-sky-400 truncate">
                  Second · {numbers.secondaryCountry || 'Virtual'}
                </span>
              </div>
              <p className="text-sm font-bold text-white font-mono tracking-wide truncate">
                {numbers.secondary}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(numbers.secondary || '', 'secondary')}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 cursor-pointer transition"
                aria-label="Copy secondary number"
              >
                {copiedKey === 'secondary' ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete((prev) => !prev)}
                className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 cursor-pointer transition"
                aria-label="Delete secondary number"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {confirmDelete && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
              <p className="text-[10.5px] text-rose-300 font-semibold">
                Remove this second number?
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1 rounded-lg bg-zinc-800 text-[10px] font-bold text-zinc-300 cursor-pointer"
                >
                  Keep
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSecondary}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-[10px] font-bold text-white cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {hasMaxNumbers && (
        <p className="text-[10px] text-zinc-400 px-1">
          You can hold up to 2 numbers at a time. Delete your second number to add a new one.
        </p>
      )}

      {/* Persistent Vnumbers Payment Modal Card */}
      {showActiveCheckout && pendingCheckout && (
        <div className="rounded-2xl bg-zinc-900 border border-amber-500/40 p-3.5 space-y-3 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                  Awaiting Payment
                </span>
              </div>
              <p className="text-xs font-extrabold text-white mt-0.5">
                {pendingCheckout.countryName} Number
              </p>
              <p className="text-[10px] text-zinc-400 font-mono">{pendingCheckout.template}</p>
            </div>
            <p className="text-sm font-black text-emerald-400 tabular-nums shrink-0">
              ₦{pendingCheckout.priceNGN.toLocaleString()}
            </p>
          </div>

          <div className="rounded-xl bg-zinc-950 border border-white/10 p-2.5 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Bank</span>
              <span className="font-bold text-white">{VNUMBERS_BANK_NAME}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-400">Account Name</span>
              <span className="font-bold text-white">{VNUMBERS_ACCOUNT_NAME}</span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
              <span className="text-zinc-400">Account No.</span>
              <button
                type="button"
                onClick={() => handleCopy(pendingCheckout.accountNumber, 'acct')}
                className="flex items-center gap-1.5 font-mono font-extrabold text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <span>{pendingCheckout.accountNumber}</span>
                {copiedKey === 'acct' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <p className="text-[10px] text-zinc-400 leading-snug">
            Transfer exactly <span className="text-white font-bold">₦{pendingCheckout.priceNGN.toLocaleString()}</span> in MoniPay. This checkout stays active until payment clears.
          </p>

          <div className="flex items-center gap-2">
            {setActiveApp && (
              <button
                type="button"
                onClick={() => setActiveApp('monipay')}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>Open MoniPay</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => writePendingVnumbersCheckout(null)}
              className="px-3 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] font-bold transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Searchable 195-Country Picker */}
      {pickerOpen && (
        <div className="w-full max-h-[360px] bg-zinc-950 border border-emerald-500/35 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
          <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between shrink-0">
            <div>
              <h3 className="text-xs font-extrabold text-white">Add Second Number</h3>
              <p className="text-[10px] text-zinc-400">
                {COUNTRY_PHONE_LIST.length} countries available
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setPickerOpen(false);
                setCountryQuery('');
              }}
              className="w-7 h-7 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
              aria-label="Close country picker"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-2.5 border-b border-white/10 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                placeholder="Search country or dial code..."
                className="w-full bg-zinc-900 border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-emerald-500/50"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/5 max-h-[250px]">
            {filteredCountries.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500">
                No matching countries found.
              </div>
            ) : (
              filteredCountries.map((country) => (
                <button
                  key={country.name}
                  type="button"
                  onClick={() => handleSelectCountry(country)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-zinc-900 text-left transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-white truncate">
                      {country.name}
                    </p>
                    <p className="text-[10px] text-zinc-400 font-mono truncate">
                      {country.template}
                    </p>
                  </div>
                  <span className="text-[11px] font-extrabold text-emerald-400 tabular-nums shrink-0">
                    ₦{country.priceNGN.toLocaleString()}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
