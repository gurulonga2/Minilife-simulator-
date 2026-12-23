import React, { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ChevronLeft,
  Cloud,
  Mail,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  ICLOUD_UPDATED_EVENT,
  ICloudAccountProfile,
  getAccountsForCurrentDevice,
  getActiveICloudAccount,
  getICloudAvatar,
  saveICloudAvatar,
  updateICloudProfileMetadata,
} from '../lib/icloudSystem';
import { DEVICE_MODEL_UPDATED_EVENT, readDeviceModel } from '../lib/hardware';
import { compressImageFileToDataUrl } from '../lib/facebookDb';

interface SettingsICloudViewProps {
  onBack: () => void;
  onAddICloudAccount: () => void;
  onSwitchICloudAccount: (account: ICloudAccountProfile) => void;
  onDeleteICloudAccount?: (account: ICloudAccountProfile) => void;
}

export const SettingsICloudView: React.FC<SettingsICloudViewProps> = ({
  onBack,
  onAddICloudAccount,
  onSwitchICloudAccount,
  onDeleteICloudAccount,
}) => {
  const [accounts, setAccounts] = useState<ICloudAccountProfile[]>(() => getAccountsForCurrentDevice());
  const [active, setActive] = useState<ICloudAccountProfile>(() => getActiveICloudAccount());
  const [avatars, setAvatars] = useState<Record<string, string>>({});

  // Editable fields for active account
  const [icloudName, setIcloudName] = useState(active.icloudName);
  const [icloudEmail, setIcloudEmail] = useState(active.icloudEmail);
  const [mailEmail, setMailEmail] = useState(active.mailEmail);
  const [mailName, setMailName] = useState(active.mailName);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState<ICloudAccountProfile | null>(null);
  const [isAndroid, setIsAndroid] = useState<boolean>(() => {
    const m = readDeviceModel();
    return m === 'android' || m === 'samsungZFold8';
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const syncFromStorage = () => {
    const list = getAccountsForCurrentDevice();
    const current = getActiveICloudAccount();
    setAccounts(list);
    setActive(current);
    setIcloudName(current.icloudName);
    setIcloudEmail(current.icloudEmail);
    setMailEmail(current.mailEmail);
    setMailName(current.mailName);
    const m = readDeviceModel();
    setIsAndroid(m === 'android' || m === 'samsungZFold8');
  };

  useEffect(() => {
    syncFromStorage();
    const handler = () => syncFromStorage();
    window.addEventListener(ICLOUD_UPDATED_EVENT, handler);
    window.addEventListener(DEVICE_MODEL_UPDATED_EVENT, handler);
    return () => {
      window.removeEventListener(ICLOUD_UPDATED_EVENT, handler);
      window.removeEventListener(DEVICE_MODEL_UPDATED_EVENT, handler);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadAvatars() {
      const next: Record<string, string> = {};
      for (const acc of accounts) {
        const img = await getICloudAvatar(acc.id);
        if (img) next[acc.id] = img;
      }
      if (!cancelled) setAvatars(next);
    }
    void loadAvatars();
    return () => {
      cancelled = true;
    };
  }, [accounts]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await compressImageFileToDataUrl(file, 420, 0.85);
    await saveICloudAvatar(active.id, dataUrl);
    setAvatars((prev) => ({ ...prev, [active.id]: dataUrl }));
  };

  const handleSaveActiveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateICloudProfileMetadata(active.id, {
      icloudName: icloudName.trim() || active.icloudName,
      icloudEmail: icloudEmail.trim() || active.icloudEmail,
      mailEmail: mailEmail.trim() || active.mailEmail,
      mailName: mailName.trim() || active.mailName,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const activeAvatar = avatars[active.id];

  return (
    <div className="flex flex-col h-full bg-zinc-100 text-zinc-900 font-sans relative">
      {/* Header */}
      <div className="px-3 pb-3.5 pt-12 bg-white/95 backdrop-blur-md border-b border-zinc-200 shrink-0 flex items-center justify-between select-none">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-0.5 text-sky-600 font-semibold text-xs min-h-[44px] px-1 cursor-pointer active:opacity-70"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Settings</span>
        </button>
        <h2 className="text-sm font-bold tracking-tight text-zinc-900">
          {isAndroid ? 'Google Account' : 'Apple Account & iCloud'}
        </h2>
        <div className="w-14" />
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 pb-8">
        {/* Active iCloud Hero Card */}
        <div className="bg-white rounded-2xl border border-zinc-200/80 p-4 flex flex-col items-center text-center space-y-2 shadow-2xs">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="relative w-18 h-18 rounded-full overflow-hidden border-2 border-sky-500/30 shadow-sm cursor-pointer group"
          >
            {activeAvatar ? (
              <img src={activeAvatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-tr from-[#007AFF] to-indigo-500 text-white flex items-center justify-center font-extrabold text-xl uppercase">
                {(active.icloudName[0] || 'A').toUpperCase()}
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-black/50 text-white py-0.5 flex items-center justify-center">
              <Camera className="w-3 h-3" />
            </div>
          </button>
          <div>
            <h3 className="text-[15px] font-extrabold text-zinc-900 leading-tight">
              {active.icloudName}
            </h3>
            <p className="text-[11px] text-zinc-500">{active.icloudEmail}</p>
            <p className="text-[10.5px] text-sky-600 font-semibold mt-0.5 flex items-center justify-center gap-1">
              <Mail className="w-3 h-3" /> {active.mailName} · {active.mailEmail}
            </p>
          </div>
        </div>

        {/* Edit Active iCloud & Mail Profile */}
        <form
          onSubmit={handleSaveActiveProfile}
          className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-2.5 shadow-2xs"
        >
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
            {isAndroid ? 'Active Google Account & Email Info' : 'Active iCloud & Email Info'}
          </p>
          <div className="grid grid-cols-1 gap-2">
            <div>
              <label className="text-[9.5px] font-bold text-zinc-500 block mb-0.5">
                {isAndroid ? 'Google Account Name' : 'iCloud Name'}
              </label>
              <input
                type="text"
                value={icloudName}
                onChange={(e) => setIcloudName(e.target.value)}
                className="w-full rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 text-xs font-semibold outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="text-[9.5px] font-bold text-zinc-500 block mb-0.5">
                {isAndroid ? 'Google Gmail Address' : 'iCloud Apple ID'}
              </label>
              <input
                type="email"
                value={icloudEmail}
                onChange={(e) => setIcloudEmail(e.target.value)}
                placeholder={isAndroid ? 'name@gmail.com' : 'name@icloud.com'}
                className="w-full rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 text-xs font-semibold outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="text-[9.5px] font-bold text-zinc-500 block mb-0.5">Mail Email Address</label>
              <input
                type="email"
                value={mailEmail}
                onChange={(e) => setMailEmail(e.target.value)}
                placeholder={isAndroid ? 'name@gmail.com' : 'name@icloud.com'}
                className="w-full rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 text-xs font-semibold outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="text-[9.5px] font-bold text-zinc-500 block mb-0.5">Email Display Name</label>
              <input
                type="text"
                value={mailName}
                onChange={(e) => setMailName(e.target.value)}
                className="w-full rounded-xl bg-zinc-50 border border-zinc-200 px-3 py-2 text-xs font-semibold outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#007AFF] text-white text-xs font-bold active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5" /> Saved
              </>
            ) : (
              'Save Profile Changes'
            )}
          </button>
        </form>

        {/* Multi-Account Switcher Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
              {isAndroid ? (
                <Mail className="w-3.5 h-3.5 text-[#007AFF]" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-[#007AFF]" />
              )}
              {isAndroid ? `Accounts on This Phone (${accounts.length})` : `iCloud on This Phone (${accounts.length})`}
            </span>
            <button
              type="button"
              onClick={onAddICloudAccount}
              className="text-[11px] font-bold text-[#007AFF] flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> {isAndroid ? 'Add Google' : 'Add iCloud'}
            </button>
          </div>
          <p className="text-[10px] text-zinc-500 px-1 leading-snug">
            Enter an existing {isAndroid ? 'Gmail' : 'iCloud'} email below to load its saved Music, Photos, Mail & apps onto this phone without switching devices or changing Storage, Polanco, Shopit, BTCgo, Polynational, Garage, or MoniPay.
          </p>

          <div className="bg-white rounded-2xl border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden shadow-2xs">
            {accounts.map((acc) => {
              const isCurrent = acc.id === active.id;
              const img = avatars[acc.id];
              return (
                <div
                  key={acc.id}
                  className="p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {img ? (
                      <img src={img} alt="" className="w-9 h-9 rounded-full object-cover border border-zinc-200 shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#007AFF] to-sky-400 text-white text-xs font-extrabold flex items-center justify-center shrink-0 uppercase">
                        {(acc.icloudName[0] || 'A').toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[12px] font-bold text-zinc-900 truncate">{acc.icloudName}</p>
                      <p className="text-[10px] text-zinc-500 truncate">{acc.icloudEmail}</p>
                      <p className="text-[9.5px] text-sky-600 truncate">{acc.mailEmail}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCurrent ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSwitchICloudAccount(acc)}
                        className="px-3 py-1.5 rounded-full bg-[#007AFF] text-white text-[10.5px] font-bold shrink-0 flex items-center gap-1 active:scale-95 transition cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" /> Switch
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccount(acc)}
                      title={`Delete ${isAndroid ? 'Google' : 'iCloud'} account`}
                      aria-label={`Delete ${acc.icloudEmail}`}
                      className="w-7 h-7 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-rose-600 flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onAddICloudAccount}
            className="w-full py-3 rounded-2xl bg-white border border-sky-200 text-[#007AFF] text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-sky-50 active:scale-[0.99] transition cursor-pointer shadow-2xs"
          >
            <Plus className="w-4 h-4" />{' '}
            {isAndroid ? 'Add Another Google Account' : 'Add Another iCloud Account'}
          </button>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      {confirmDeleteAccount && (
        <div className="absolute inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end justify-center p-3">
          <div className="w-full bg-white rounded-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-start gap-2.5">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-[14px] font-bold text-zinc-900">
                  Delete {isAndroid ? 'Google Account' : 'iCloud Account'}?
                </h4>
                <p className="text-[11px] font-semibold text-zinc-700 truncate mt-0.5">
                  {confirmDeleteAccount.icloudName} · {confirmDeleteAccount.icloudEmail}
                </p>
                <p className="text-[11px] text-zinc-500 mt-1 leading-snug">
                  All information linked to this account (Music, Photos, Mail, Messages, Notes, social apps, and backup) will be permanently deleted. Your always-kept apps (Polynational, MoniPay, BTCgo, Gobet) and device-kept items stay safe.
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteAccount;
                  setConfirmDeleteAccount(null);
                  if (onDeleteICloudAccount) {
                    onDeleteICloudAccount(target);
                  } else {
                    window.dispatchEvent(
                      new CustomEvent('ios_trigger_delete_icloud', { detail: { account: target } })
                    );
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[12px] font-bold active:scale-[0.99] transition cursor-pointer"
              >
                Delete Account &amp; Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteAccount(null)}
                className="w-full py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-[12px] font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
