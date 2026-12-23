import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Image as ImageIcon,
  Lock,
  Mail,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  ALWAYS_KEPT_APP_IDS,
  ActivateNewDeviceHardwareConfig,
  ICloudAccountProfile,
  RESETTABLE_APP_GROUPS,
  completeICloudSetupAndActivate,
  findICloudAccountByEmail,
  isAlwaysKeptAppGroup,
  withAlwaysKeptAppIds,
} from '../lib/icloudSystem';
import { formatChassisColorLabel } from '../lib/shopitDb';
import { formatDeviceModelLabel, readAndroidPhoneName, readDeviceModel } from '../lib/hardware';
import { compressImageFileToDataUrl } from '../lib/facebookDb';

export type IPhoneSetupOverlayMode =
  | { type: 'reset_loading'; keptAppIds: string[] }
  | { type: 'switching_icloud'; targetName: string }
  | { type: 'switching_device'; targetLabel: string }
  | { type: 'activate_select_apps'; device: ActivateNewDeviceHardwareConfig }
  | { type: 'activate_loading'; keptAppIds: string[]; device: ActivateNewDeviceHardwareConfig }
  | {
      type: 'setup_wizard';
      source: 'reset' | 'add_icloud' | 'activate_iphone';
      device?: ActivateNewDeviceHardwareConfig;
    };

interface IPhoneSetupOverlayProps {
  mode: IPhoneSetupOverlayMode;
  onResetLoadingDone: () => void;
  onConfirmActivateApps?: (keptAppIds: string[], device: ActivateNewDeviceHardwareConfig) => void;
  onActivateLoadingDone?: (device: ActivateNewDeviceHardwareConfig) => void;
  onCancelActivate?: () => void;
  onCompleteSetup: (profile: ICloudAccountProfile) => void;
  onCancelAddICloud?: () => void;
}

const ACTIVATE_APP_GROUPS = RESETTABLE_APP_GROUPS.filter((g) => g.id !== 'wallpaper');

const AppleLogoSvg: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.67-.81 1.12-1.94 1-3.08-.96.04-2.13.64-2.82 1.45-.61.7-.15 1.85-1.01 2.97 1.07.08 2.16-.53 2.83-1.34z" />
  </svg>
);

export const IPhoneSetupOverlay: React.FC<IPhoneSetupOverlayProps> = ({
  mode,
  onResetLoadingDone,
  onConfirmActivateApps,
  onActivateLoadingDone,
  onCancelActivate,
  onCompleteSetup,
  onCancelAddICloud,
}) => {
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState<'icloud' | 'email' | 'email_name' | 'starting'>('icloud');
  const [activateKeptAppIds, setActivateKeptAppIds] = useState<string[]>(() => [
    ...ALWAYS_KEPT_APP_IDS,
  ]);

  // Setup Wizard Form Fields
  const [icloudName, setIcloudName] = useState('');
  const [icloudEmail, setIcloudEmail] = useState('');
  const [icloudEmailEdited, setIcloudEmailEdited] = useState(false);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [mailEmail, setMailEmail] = useState('');
  const [mailName, setMailName] = useState('');
  const [mailNameEdited, setMailNameEdited] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isSamsungTarget = (() => {
    if (mode.type === 'activate_select_apps' || mode.type === 'activate_loading') {
      return mode.device.model === 'samsungZFold8';
    }
    if (mode.type === 'setup_wizard' && mode.device) {
      return mode.device.model === 'samsungZFold8';
    }
    if (mode.type === 'switching_device') {
      return /samsung|fold/i.test(mode.targetLabel);
    }
    return readDeviceModel() === 'samsungZFold8';
  })();

  const isAndroidTarget = (() => {
    if (mode.type === 'activate_select_apps' || mode.type === 'activate_loading') {
      return mode.device.model === 'android' || mode.device.model === 'samsungZFold8';
    }
    if (mode.type === 'setup_wizard' && mode.device) {
      return mode.device.model === 'android' || mode.device.model === 'samsungZFold8';
    }
    if (mode.type === 'switching_device') {
      if (/samsung|fold/i.test(mode.targetLabel)) return true;
      if (/iphone/i.test(mode.targetLabel)) return false;
    }
    const cur = readDeviceModel();
    return cur === 'android' || cur === 'samsungZFold8';
  })();

  const targetPhoneName = (() => {
    if (isSamsungTarget) return 'Samsung Z Fold 8';
    if ((mode.type === 'activate_select_apps' || mode.type === 'activate_loading') && mode.device.model === 'android') {
      return mode.device.androidPhoneName?.trim() || readAndroidPhoneName();
    }
    if (mode.type === 'setup_wizard' && mode.device?.model === 'android') {
      return mode.device.androidPhoneName?.trim() || readAndroidPhoneName();
    }
    return isAndroidTarget ? readAndroidPhoneName() : 'iPhone';
  })();

  // Loading progress bar for Reset, Activate iPhone, or iCloud Switching
  useEffect(() => {
    if (
      mode.type !== 'reset_loading' &&
      mode.type !== 'activate_loading' &&
      mode.type !== 'switching_icloud' &&
      mode.type !== 'switching_device'
    ) {
      return;
    }
    setProgress(4);
    const totalMs =
      mode.type === 'switching_device'
        ? 350
        : mode.type === 'reset_loading' || mode.type === 'activate_loading'
          ? 2400
          : 1200;
    const started = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - started;
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
      setProgress(pct);
      if (elapsed >= totalMs) {
        window.clearInterval(interval);
        if (mode.type === 'reset_loading') {
          onResetLoadingDone();
        } else if (mode.type === 'activate_loading') {
          onActivateLoadingDone?.(mode.device);
        }
      }
    }, 50);
    return () => window.clearInterval(interval);
  }, [mode.type]);

  // Reset wizard fields whenever setup_wizard or activate_select_apps starts
  useEffect(() => {
    if (mode.type === 'activate_select_apps') {
      setActivateKeptAppIds([...ALWAYS_KEPT_APP_IDS]);
    }
    if (mode.type === 'setup_wizard') {
      const skipICloudStep = isAndroidTarget || mode.source === 'activate_iphone';
      setStep(skipICloudStep ? 'email' : 'icloud');
      setIcloudName('');
      setIcloudEmail('');
      setIcloudEmailEdited(false);
      setAvatarDataUrl(null);
      setMailEmail('');
      setMailName('');
      setMailNameEdited(false);
      setErrorMsg(null);
    }
  }, [mode.type, isAndroidTarget]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 420, 0.85);
      setAvatarDataUrl(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setAvatarDataUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleContinueFromICloud = () => {
    setErrorMsg(null);
    const cleanName = icloudName.trim();
    const cleanId = icloudEmail.trim();
    if (!cleanName) {
      setErrorMsg('Please enter your iCloud name to continue.');
      return;
    }
    if (!cleanId || !cleanId.includes('@')) {
      setErrorMsg('Please enter a valid iCloud Apple ID (e.g. name@icloud.com).');
      return;
    }
    if (!mailEmail.trim()) {
      setMailEmail(cleanId);
    }
    if (!mailNameEdited) {
      setMailName(cleanName);
    }
    setStep('email');
  };

  const handleContinueFromEmail = () => {
    setErrorMsg(null);
    const cleanMail = mailEmail.trim();
    if (!cleanMail || !cleanMail.includes('@')) {
      setErrorMsg(
        isAndroidTarget
          ? 'Please enter a valid @gmail.com email address.'
          : 'Please enter a valid email address for your Mail app.'
      );
      return;
    }
    if (isAndroidTarget && !cleanMail.toLowerCase().endsWith('@gmail.com')) {
      setErrorMsg('Google account requires a @gmail.com email address.');
      return;
    }
    if (!mailNameEdited && !mailName.trim()) {
      const handle = cleanMail.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || '';
      const capitalized = handle
        ? handle.replace(/\b\w/g, (c) => c.toUpperCase())
        : '';
      setMailName(isAndroidTarget ? capitalized : icloudName.trim());
    }
    setStep('email_name');
  };

  const handleFinishSetup = async () => {
    setErrorMsg(null);
    const cleanMailName = mailName.trim();
    if (!cleanMailName) {
      setErrorMsg('Please enter your Email display name.');
      return;
    }

    setStep('starting');
    setProgress(8);

    const isAddICloud = mode.type === 'setup_wizard' && mode.source === 'add_icloud';
    const isActivateIPhone = mode.type === 'setup_wizard' && mode.source === 'activate_iphone';
    const useEmailOnly = isAndroidTarget || isActivateIPhone;
    const newDeviceHardware = mode.type === 'setup_wizard' ? mode.device : undefined;
    const cleanMailEmail = mailEmail.trim();
    const profilePromise = completeICloudSetupAndActivate({
      icloudName: useEmailOnly ? cleanMailName : icloudName.trim(),
      icloudEmail: useEmailOnly ? cleanMailEmail : icloudEmail.trim(),
      mailEmail: cleanMailEmail,
      mailName: cleanMailName,
      avatarDataUrl,
      resetAllAppsFirst: false,
      isAddingAccountToCurrentPhone: isAddICloud,
      newDeviceHardware,
    });

    const totalMs = 900;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - started;
      setProgress(Math.min(100, Math.round((elapsed / totalMs) * 100)));
      if (elapsed >= totalMs) {
        window.clearInterval(timer);
      }
    }, 50);

    const [createdProfile] = await Promise.all([
      profilePromise,
      new Promise((res) => window.setTimeout(res, totalMs)),
    ]);
    window.clearInterval(timer);
    onCompleteSetup(createdProfile);
  };

  // 0. Activate Device — App & Data Selection Interface (triggered when switching to purchased device)
  if (mode.type === 'activate_select_apps') {
    const colorLabel = formatChassisColorLabel(mode.device.color);
    const modelLabel = formatDeviceModelLabel(mode.device.model, mode.device.androidPhoneName);
    const isAndroidActivate = mode.device.model === 'android' || mode.device.model === 'samsungZFold8';
    const isSamsungActivate = mode.device.model === 'samsungZFold8';
    const toggleActivateItem = (id: string) => {
      if (isAlwaysKeptAppGroup(id)) return;
      setActivateKeptAppIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    };

    return (
      <div
        id="activate_iphone_select_overlay"
        className="absolute inset-0 z-[95] bg-[#F5F5F7] text-zinc-900 flex flex-col overflow-hidden"
      >
        <div className="pt-12 pb-3 px-4 bg-white/95 backdrop-blur-md border-b border-zinc-200 flex items-center justify-between shrink-0">
          <button
            id="activate_iphone_cancel_btn"
            type="button"
            onClick={onCancelActivate}
            className="flex items-center gap-0.5 text-[#007AFF] text-xs font-semibold cursor-pointer"
          >
            <X className="w-4 h-4" /> Cancel
          </button>
          <h2 className="text-sm font-bold tracking-tight text-zinc-900">
            Activate {isAndroidActivate ? modelLabel : 'iPhone'}
          </h2>
          <div className="w-12" />
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 pb-24">
          <div className="bg-gradient-to-br from-zinc-900 via-zinc-950 to-slate-900 text-white rounded-2xl p-3.5 border border-zinc-800 shadow-md space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {isSamsungActivate
                    ? 'New Samsung Device'
                    : isAndroidActivate
                      ? 'New Android Device'
                      : 'New Purchased Device'}
                </p>
                <h3 className="text-[13px] font-extrabold text-white truncate">
                  {modelLabel} · {colorLabel} · {mode.device.storage}
                </h3>
              </div>
            </div>
            <p className="text-[10.5px] text-zinc-300 leading-snug">
              {isAndroidActivate
                ? `Select which apps and data to keep and add to this new ${modelLabel}. Your Gmail account carries over automatically.`
                : `Select which apps and data to keep and add to this new iPhone. Your existing Gmail account carries over automatically — no new iCloud profile needed.`}
            </p>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 text-[10px] text-amber-200 font-medium">
              <ImageIcon className="w-3.5 h-3.5 shrink-0" />
              <span>A fresh new wallpaper will be applied automatically for this device.</span>
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-[10.5px] font-bold text-zinc-600">
              Adding <span className="text-emerald-600">{activateKeptAppIds.length}</span> of{' '}
              {ACTIVATE_APP_GROUPS.length} Apps
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActivateKeptAppIds(withAlwaysKeptAppIds(ACTIVATE_APP_GROUPS.map((g) => g.id)))
                }
                className="text-[10.5px] font-bold text-[#007AFF] cursor-pointer"
              >
                Select All
              </button>
              <span className="text-zinc-300">|</span>
              <button
                type="button"
                onClick={() => setActivateKeptAppIds([...ALWAYS_KEPT_APP_IDS])}
                className="text-[10.5px] font-bold text-zinc-500 cursor-pointer"
              >
                Start Fresh
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden shadow-2xs">
            {ACTIVATE_APP_GROUPS.map((group) => {
              const isLocked = isAlwaysKeptAppGroup(group.id);
              const isAdded = isLocked || activateKeptAppIds.includes(group.id);
              return (
                <button
                  key={group.id}
                  type="button"
                  disabled={isLocked}
                  aria-disabled={isLocked}
                  onClick={() => toggleActivateItem(group.id)}
                  className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition ${
                    isLocked
                      ? 'bg-emerald-50/60 cursor-default'
                      : isAdded
                        ? 'bg-emerald-50/45 cursor-pointer'
                        : 'hover:bg-zinc-50 cursor-pointer'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-bold text-zinc-900 truncate">
                        {group.name}
                      </span>
                      <span className="text-[10px] font-medium text-zinc-400">
                        · {group.category}
                      </span>
                    </div>
                    <p className="text-[10px] text-zinc-500 truncate mt-0.5">
                      {isLocked
                        ? `${group.description} · Synced across all devices`
                        : group.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[9.5px] font-bold uppercase flex items-center gap-1 ${
                        isAdded ? 'text-emerald-600' : 'text-zinc-400'
                      }`}
                    >
                      {isLocked && <Lock className="w-2.5 h-2.5" />}
                      {isLocked ? 'Always Kept' : isAdded ? 'Add' : 'Fresh'}
                    </span>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition ${
                        isAdded
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-zinc-300 bg-white'
                      }`}
                    >
                      {isAdded && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="absolute bottom-0 inset-x-0 p-3.5 pb-6 bg-white/95 backdrop-blur-md border-t border-zinc-200">
          <button
            id="activate_iphone_continue_btn"
            type="button"
            onClick={() =>
              onConfirmActivateApps?.(withAlwaysKeptAppIds(activateKeptAppIds), mode.device)
            }
            className="w-full py-3 rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-bold active:scale-[0.99] transition cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
          >
            Continue Activate {isAndroidActivate ? modelLabel : 'iPhone'} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // 1. Device Boot / Reset / Activate / Switching Loading Screen
  if (
    mode.type === 'reset_loading' ||
    mode.type === 'activate_loading' ||
    mode.type === 'switching_icloud' ||
    mode.type === 'switching_device' ||
    step === 'starting'
  ) {
    const caption =
      mode.type === 'reset_loading'
        ? mode.keptAppIds.length > 0
          ? `Resetting ${targetPhoneName} (keeping ${mode.keptAppIds.length} selected ${mode.keptAppIds.length === 1 ? 'app' : 'apps'})...`
          : `Erasing & Resetting ${targetPhoneName}...`
        : mode.type === 'activate_loading'
          ? `Activating ${formatChassisColorLabel(mode.device.color)} ${formatDeviceModelLabel(mode.device.model, mode.device.androidPhoneName)} (${mode.device.storage})...`
          : mode.type === 'switching_device'
            ? `Switching to ${mode.targetLabel}...`
            : mode.type === 'switching_icloud'
              ? `Switching to ${mode.targetName}...`
              : mode.type === 'setup_wizard' && mode.source === 'activate_iphone'
                ? `Finishing ${mode.device ? formatDeviceModelLabel(mode.device.model, mode.device.androidPhoneName) : targetPhoneName} Activation...`
                : `Starting your ${targetPhoneName}...`;

    return (
      <div className="absolute inset-0 z-[95] bg-black text-white flex flex-col items-center justify-center px-8 select-none">
        {isSamsungTarget ? (
          <div className="mb-8 flex flex-col items-center gap-3">
            <span className="text-[22px] font-black tracking-[0.28em] uppercase text-white">
              SAMSUNG
            </span>
            <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-zinc-400">
              Galaxy Z Fold 8
            </span>
          </div>
        ) : isAndroidTarget ? (
          <div className="mb-8 flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400 shadow-lg">
              <Smartphone className="w-8 h-8" />
            </div>
            <span className="text-xs font-extrabold tracking-widest uppercase text-emerald-300">
              Android
            </span>
          </div>
        ) : (
          <AppleLogoSvg className="w-16 h-16 text-white mb-10" />
        )}
        <div className="w-48 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
          <div
            className="h-full bg-white rounded-full transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[11px] text-zinc-400 font-medium mt-4 text-center">{caption}</p>
      </div>
    );
  }

  // 2. Post-Reset / Add Account / Activate Device Setup Assistant Wizard
  const canCancel = mode.source === 'add_icloud' && !!onCancelAddICloud;
  const skipICloudWizardStep = isAndroidTarget || mode.source === 'activate_iphone';
  const isFirstWizardStep = skipICloudWizardStep ? step === 'email' : step === 'icloud';
  const wizardStepsList = skipICloudWizardStep
    ? (['email', 'email_name'] as const)
    : (['icloud', 'email', 'email_name'] as const);

  return (
    <div className="absolute inset-0 z-[95] bg-[#F5F5F7] text-zinc-900 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="pt-12 pb-2 px-4 flex items-center justify-between shrink-0">
        {!isFirstWizardStep ? (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setStep(step === 'email_name' ? 'email' : 'icloud');
            }}
            className="flex items-center gap-0.5 text-[#007AFF] text-xs font-semibold cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
        ) : canCancel ? (
          <button
            type="button"
            onClick={onCancelAddICloud}
            className="flex items-center gap-1 text-[#007AFF] text-xs font-semibold cursor-pointer"
          >
            <X className="w-4 h-4" /> Cancel
          </button>
        ) : (
          <div className="w-12" />
        )}

        <div className="flex items-center gap-1.5">
          {wizardStepsList.map((s) => (
            <span
              key={s}
              className={`h-1.5 rounded-full transition-all ${
                step === s ? 'w-5 bg-[#007AFF]' : 'w-1.5 bg-zinc-300'
              }`}
            />
          ))}
        </div>

        <div className="w-12" />
      </div>

      {/* Wizard Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col">
        {step === 'icloud' && (
          <div className="space-y-5 flex-1">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#007AFF] to-[#5AC8FA] text-white flex items-center justify-center mx-auto shadow-md">
                <Cloud className="w-6 h-6" />
              </div>
              <h2 className="text-[20px] font-bold tracking-tight text-zinc-900">
                Add iCloud Account
              </h2>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Set up your Apple Account and optional profile photo for this iPhone.
              </p>
            </div>

            {/* Optional iCloud Profile Image */}
            <div className="flex flex-col items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative w-20 h-20 rounded-full bg-white border-2 border-dashed border-zinc-300 hover:border-[#007AFF] flex items-center justify-center overflow-hidden shadow-xs transition cursor-pointer group"
              >
                {avatarDataUrl ? (
                  <img src={avatarDataUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center text-zinc-400 group-hover:text-[#007AFF]">
                    <Camera className="w-5 h-5" />
                    <span className="text-[9px] font-semibold mt-0.5">Optional</span>
                  </div>
                )}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[11px] font-semibold text-[#007AFF] cursor-pointer"
                >
                  {avatarDataUrl ? 'Change Profile Photo' : 'Add iCloud Photo (Optional)'}
                </button>
                {avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarDataUrl(null)}
                    className="text-[11px] font-semibold text-rose-500 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {/* iCloud Fields */}
            <div className="bg-white rounded-2xl border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden shadow-xs">
              <div className="px-3.5 py-2.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                  iCloud Name
                </label>
                <input
                  type="text"
                  value={icloudName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setIcloudName(val);
                    if (!icloudEmailEdited) {
                      const handle = val.toLowerCase().replace(/[^a-z0-9]/g, '');
                      setIcloudEmail(handle ? `${handle}@icloud.com` : '');
                    }
                  }}
                  placeholder="e.g. Jordan Cole"
                  className="w-full text-[13px] font-semibold text-zinc-900 placeholder:text-zinc-400 outline-none mt-0.5 bg-transparent"
                />
              </div>
              <div className="px-3.5 py-2.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                  iCloud Apple ID
                </label>
                <input
                  type="email"
                  value={icloudEmail}
                  onChange={(e) => {
                    setIcloudEmailEdited(true);
                    setIcloudEmail(e.target.value);
                  }}
                  placeholder="name@icloud.com"
                  className="w-full text-[13px] font-semibold text-zinc-900 placeholder:text-zinc-400 outline-none mt-0.5 bg-transparent"
                />
              </div>
            </div>

            {(() => {
              const matchedExisting = findICloudAccountByEmail(icloudEmail);
              if (!matchedExisting) return null;
              return (
                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[10.5px] text-sky-800 leading-snug">
                  <strong>Existing iCloud found ({matchedExisting.icloudName}).</strong> Signing in will load its saved Music, Photos, Mail & apps onto this phone while keeping your Storage, Polanco, Shopit, BTCgo, Polynational, Garage & MoniPay unchanged.
                </div>
              );
            })()}

            {errorMsg && (
              <p className="text-[11px] font-semibold text-rose-600 text-center">{errorMsg}</p>
            )}
          </div>
        )}

        {step === 'email' && (
          <div className="space-y-5 flex-1">
            <div className="text-center space-y-1.5 pt-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white flex items-center justify-center mx-auto shadow-md">
                <Mail className="w-6 h-6" />
              </div>
              <h2 className="text-[20px] font-bold tracking-tight text-zinc-900">
                {isAndroidTarget
                  ? mode.source === 'add_icloud'
                    ? 'Add Google Account'
                    : 'Add Google Email'
                  : 'Add Email Account'}
              </h2>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                {isAndroidTarget
                  ? `Sign in with a Gmail address (@gmail.com) for this ${targetPhoneName}.`
                  : 'This email address automatically becomes your primary Mail account across this iPhone.'}
              </p>
            </div>

            {isAndroidTarget && (
              <div className="flex flex-col items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="relative w-16 h-16 rounded-full bg-white border-2 border-dashed border-zinc-300 hover:border-[#007AFF] flex items-center justify-center overflow-hidden shadow-xs transition cursor-pointer group"
                >
                  {avatarDataUrl ? (
                    <img src={avatarDataUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center text-zinc-400 group-hover:text-[#007AFF]">
                      <Camera className="w-4 h-4" />
                      <span className="text-[8px] font-semibold mt-0.5">Photo</span>
                    </div>
                  )}
                </button>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 shadow-xs">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                {isAndroidTarget ? 'Gmail Address (@gmail.com)' : 'Email Address'}
              </label>
              <input
                type="email"
                value={mailEmail}
                onChange={(e) => setMailEmail(e.target.value)}
                placeholder="you@gmail.com"
                autoFocus
                className="w-full text-[14px] font-semibold text-zinc-900 placeholder:text-zinc-400 outline-none mt-1 bg-transparent"
              />
            </div>

            {(() => {
              const matchedExisting = findICloudAccountByEmail(mailEmail);
              if (!matchedExisting) return null;
              return (
                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[10.5px] text-sky-800 leading-snug">
                  <strong>Existing {isAndroidTarget ? 'Google' : 'email'} account found ({matchedExisting.mailName}).</strong> Signing in will load its saved Music, Photos, Mail & apps onto this phone while keeping your Storage, Polanco, Shopit, BTCgo, Polynational, Garage & MoniPay unchanged.
                </div>
              );
            })()}

            {errorMsg && (
              <p className="text-[11px] font-semibold text-rose-600 text-center">{errorMsg}</p>
            )}
          </div>
        )}

        {step === 'email_name' && (
          <div className="space-y-5 flex-1">
            <div className="text-center space-y-1.5 pt-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center mx-auto shadow-md">
                <User className="w-6 h-6" />
              </div>
              <h2 className="text-[20px] font-bold tracking-tight text-zinc-900">
                Add Email Name
              </h2>
              <p className="text-[11px] text-zinc-500 leading-relaxed">
                Choose the display name shown on emails and your {isAndroidTarget ? targetPhoneName : 'iPhone'} profile.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 shadow-xs">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                Email Name
              </label>
              <input
                type="text"
                value={mailName}
                onChange={(e) => {
                  setMailNameEdited(true);
                  setMailName(e.target.value);
                }}
                placeholder="e.g. Jordan Cole"
                autoFocus
                className="w-full text-[14px] font-semibold text-zinc-900 placeholder:text-zinc-400 outline-none mt-1 bg-transparent"
              />
            </div>

            {/* Setup Summary */}
            <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-2 shadow-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#007AFF]" /> Ready to Start
              </p>
              <div className="flex items-center gap-2.5">
                {avatarDataUrl ? (
                  <img src={avatarDataUrl} alt="" className="w-10 h-10 rounded-full object-cover border border-zinc-200 shrink-0" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#007AFF] to-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {((isAndroidTarget ? mailName : icloudName).trim()[0] || 'G').toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-zinc-900 truncate">
                    {isAndroidTarget ? (mailName.trim() || 'Google User') : icloudName.trim()}
                  </p>
                  {!isAndroidTarget && (
                    <p className="text-[10px] text-zinc-500 truncate">iCloud: {icloudEmail.trim()}</p>
                  )}
                  <p className="text-[10px] text-[#007AFF] font-semibold truncate">
                    {isAndroidTarget ? 'Google' : 'Mail'}: {mailName.trim() || icloudName.trim()} ({mailEmail.trim()})
                  </p>
                </div>
              </div>
            </div>

            {errorMsg && (
              <p className="text-[11px] font-semibold text-rose-600 text-center">{errorMsg}</p>
            )}
          </div>
        )}
      </div>

      {/* Bottom Sticky Action Button */}
      <div className="p-5 pb-7 bg-[#F5F5F7] shrink-0">
        {step === 'icloud' && (
          <button
            type="button"
            onClick={handleContinueFromICloud}
            className="w-full py-3 rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition cursor-pointer"
          >
            Continue <ChevronRight className="w-4 h-4" />
          </button>
        )}
        {step === 'email' && (
          <button
            type="button"
            onClick={handleContinueFromEmail}
            className="w-full py-3 rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition cursor-pointer"
          >
            Continue <ChevronRight className="w-4 h-4" />
          </button>
        )}
        {step === 'email_name' && (
          <button
            type="button"
            onClick={handleFinishSetup}
            className="w-full py-3 rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.99] transition cursor-pointer"
          >
            <Check className="w-4 h-4" /> Start {isAndroidTarget ? targetPhoneName : 'iPhone'}
          </button>
        )}
      </div>
    </div>
  );
};
