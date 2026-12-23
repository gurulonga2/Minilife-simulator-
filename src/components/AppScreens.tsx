import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, Trash2, CheckCircle2, Circle, AlertCircle, Sparkles, Send, Play, Pause, SkipForward, SkipBack, Search, RefreshCw, Star, ArrowDown, MapPin, Navigation, MapPinOff, Sun, Eye, Info, Chrome, Globe, Compass, Mail, Heart, Settings, ShieldCheck, HelpCircle, HardDrive, Cpu, Radio, Video, Clock,
  MoreVertical, Reply, Smile, Forward, Check, Edit2, ChevronDown, ChevronLeft,
  Phone, User, Voicemail, Grid, Mic, MicOff, Volume2, X, ChevronRight, Copy, Building, Award, Lock, Briefcase, Zap, BatteryCharging, Upload, FileText, ShoppingBag, Wifi, Bluetooth, Plane, Signal, Car, Download, Smartphone, Camera, Flashlight, BellOff, RotateCcw, CloudDownload, Paperclip, Columns2, Layers, Fingerprint
} from 'lucide-react';
import { Note, Reminder, CalendarEvent, MailMessage, MailMessageThreadItem, ChatThread, Song, AppStoreItem, SkillProgress, INITIAL_SKILLS } from '../types';
import { getHeavyItem, setHeavyItem } from '../lib/db';
import { serializeImageToPermanentDataUrl } from '../lib/permanentPhotoVault';
import { DEFAULT_WALLPAPER, isImageWallpaper, getWallpapersForDevice, getWallpaperStyle } from '../lib/wallpaper';
import { useConnectivityState } from '../lib/connectivity';
import { useBatteryState, useDeviceBatterySpecs, CABLE_COLOR_PRESETS } from '../lib/battery';
import { getOrGenerateStorageNumber, transferStorageItemInFirestore, auth } from '../lib/firebase';
import {
  ShopitProduct,
  ElectronicsSubType,
  DeviceUsability,
  ShopitDeliveryOrder,
  MAX_SHOPIT_PRODUCT_IMAGES,
  SHOPIT_USD_RATE,
  SHOPIT_DELIVERY_FEE_NGN,
  SHOPIT_DELIVERY_FEE_USD,
  SHOPIT_ORDERS_STORAGE_KEY,
  SHOPIT_ORDERS_UPDATED_EVENT,
  subscribeToShopitProductsIDB,
  createShopitProductInIDB,
  deleteShopitProductFromIDB,
  buyShopitProductsInIDB,
  saveShopitPendingTransactionToIDB,
  updateShopitPendingTransactionInIDB,
  readProductImageFileAsDataUrl,
  readShopitOrders,
  createShopitDeliveryOrderFromPurchase,
  formatShopitOrderLineSummary,
  formatChassisColorLabel,
  getShopitDeliveryFee,
  BASE_STORAGE_DEVICE_ID,
  ensureBaseDeviceInStorage,
  syncDeliveredShopitOrdersToStorage,
  registerPurchasedSystemsImmediately,
} from '../lib/shopitDb';
import {
  SYSTEM_BRAND_OPTIONS,
  WINDOWS_VERSION_OPTIONS,
  SYSTEM_STORAGE_OPTIONS,
  SYSTEM_COLOR_OPTIONS,
  SYSTEM_PROCESSOR_OPTIONS,
  SYSTEM_BIOMETRICS_OPTIONS,
  setActiveSystemSpec,
  type SystemBrand,
  type WindowsVersion,
  type SystemStorageCapacity,
  type SystemColor,
  type SystemInputMode,
  type SystemBiometrics,
  type SystemProcessor,
  type ComputerSystemSpec,
} from '../lib/computerSystem';
import { AndroidCameraModulePreview, AndroidInterfacePreview } from './AndroidPreviews';
import { MoniPayApp } from './MoniPayApp';
import { PolynationalApp } from './PolynationalApp';
import { VPNApp } from './VPNApp';
import { SafariApp } from './SafariApp';
import { FerizonApp } from './FerizonApp';
import { ShopWithScripApp } from './ShopWithScripApp';
import { CardCosmicApp } from './CardCosmicApp';
import { LifestyleApp } from './LifestyleApp';
import { IMessageApp } from './IMessageApp';
import { BTCgoApp } from './BTCgoApp';
import { GobetApp } from './GobetApp';
import { WhatsAppApp } from './WhatsAppApp';
import { PolancoAdminModal } from './PolancoAdminModal';
import { PolancoMotorsApp } from './PolancoMotorsApp';
import { GarageApp } from './GarageApp';
import { NetflixApp } from './NetflixApp';
import { XApp } from './XApp';
import { FacebookApp } from './FacebookApp';
import { MetaBusinessSuiteApp } from './MetaBusinessSuiteApp';
import { SettingsResetView } from './SettingsResetView';
import { IPhoneSettingsView } from './IPhoneSettingsView';
import { SettingsICloudView } from './SettingsICloudView';
import { AppStoreUpdatesView } from './AppStoreUpdatesView';
import { FilesApp } from './FilesApp';
import { ProfileApp } from './ProfileApp';
import { FoodoraHealthApp } from './FoodoraHealthApp';
import { RefrigeratorApp } from './RefrigeratorApp';
import {
  FileAttachmentMeta,
  registerSessionFile,
  openFileInFilesApp,
  formatFileSize,
} from '../lib/filesSession';
import {
  ICLOUD_UPDATED_EVENT,
  ICloudAccountProfile,
  getActiveICloudAccount,
  getActiveICloudAccountId,
  getAvailableAppStoreCatalogUpdates,
  getICloudAvatar,
  isAppleWelcomeEmail,
  reconcileDevicesWithGlobalRegistry,
  updateICloudProfileMetadata,
} from '../lib/icloudSystem';
import { triggerAgreementDownload, readPolancoInventory } from '../lib/polanco';
import { addSimulatedTimeOffset } from '../lib/time';
import {
  IOS_PHOTOS_IDB_UPDATED_EVENT,
  NetflixPhotoRecord,
  readNetflixDownloadedPhotos,
} from '../lib/netflix';
import {
  useHardwareState,
  SYSTEM_ACTION_OPTIONS,
  getInstalledSimulatorApps,
  formatActionButtonSummary,
  PHONE_CHASSIS_COLOR_OPTIONS,
  PhoneChassisColor,
  DeviceStorageCapacity,
  ShopitDeviceModelLabel,
  AndroidCameraType,
  AndroidInterfaceType,
  ANDROID_CAMERA_OPTIONS,
  ANDROID_INTERFACE_OPTIONS,
  ANDROID_BATTERY_OPTIONS,
  DEFAULT_ANDROID_PHONE_NAME,
  DEFAULT_ANDROID_CAMERA_TYPE,
  DEFAULT_ANDROID_INTERFACE_TYPE,
  DEFAULT_ANDROID_BATTERY_MAH,
  setDeviceName,
  formatDefaultDeviceName,
  formatDeviceModelLabel,
  getColorsForDeviceModel,
  getStorageOptionsForDeviceModel,
  toDeviceModel,
  isDeviceNameCustomized,
  setFoldUnfolded,
  setFoldActiveScreen,
  setFoldWallpapers,
  dispatchFoldMultitask,
} from '../lib/hardware';

const EmailBodyWithCopyButtons: React.FC<{ content: string }> = ({ content }) => {
  const [copiedVal, setCopiedVal] = useState<string | null>(null);

  const handleCopy = (val: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(val);
    setCopiedVal(val);
    setTimeout(() => setCopiedVal(null), 2000);
  };

  const lines = content.split('\n');

  return (
    <div className="space-y-1.5 font-sans text-xs pt-3 leading-relaxed text-left">
      {lines.map((line, idx) => {
        const fullLineMatch = line.match(
          /^([-•]?\s*)(Website Link|Website Name|Website Bio|Website Description|Domain|Script):\s*(.+)$/i
        );
        if (fullLineMatch) {
          const prefix = fullLineMatch[1] || '';
          const label = fullLineMatch[2];
          const val = fullLineMatch[3].trim();
          const isCopied = copiedVal === val;

          return (
            <div key={idx} className="min-h-[1.25rem] leading-relaxed py-0.5">
              <div className="inline-flex items-center gap-1.5 flex-wrap">
                <span className="font-medium text-inherit">{prefix}{label}: </span>
                <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 text-[11px] select-all break-all">
                  {val}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleCopy(val, e)}
                  className={`px-2 py-0.5 text-[9.5px] font-mono font-bold rounded-lg inline-flex items-center gap-1 transition cursor-pointer border shadow-xs active:scale-95 ${
                    isCopied
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border-sky-500/40'
                  }`}
                  title={`Copy ${label}`}
                >
                  {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-sky-300" />}
                  <span>{isCopied ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>
          );
        }

        const kvRegex = /([-•]?\s*)(Login Email|Card Number|Cardholder Name|Name|E-Code|E-code|eCode|Code|Security PIN|PIN|Email Address|Email|Username \/ Email|Username|User|Account Email|Login|Temporary Password|Password|Pass|Account Number|Account #|Account):\s*([^\n,;]+)/gi;
        const matches = Array.from(line.matchAll(kvRegex));

        if (matches.length > 0) {
          let lastIdx = 0;
          const elements: React.ReactNode[] = [];

          matches.forEach((m: any, mIdx) => {
            const fullMatch = m[0];
            const matchIndex = m.index ?? 0;
            const prefix = m[1];
            const label = m[2];
            const val = m[3];

            if (matchIndex > lastIdx) {
              elements.push(line.substring(lastIdx, matchIndex));
            }

            const isCopied = copiedVal === val;

            elements.push(
              <span key={`kv_${mIdx}`} className="inline-flex items-center gap-1.5 my-1 mx-0.5 flex-wrap">
                <span className="font-medium text-inherit">{prefix}{label}: </span>
                <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 text-[11px] select-all">
                  {val}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleCopy(val, e)}
                  className={`px-2 py-0.5 text-[9.5px] font-mono font-bold rounded-lg inline-flex items-center gap-1 transition cursor-pointer border shadow-xs active:scale-95 ${
                    isCopied 
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' 
                      : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border-sky-500/40'
                  }`}
                  title={`Copy ${label}`}
                >
                  {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-sky-300" />}
                  <span>{isCopied ? 'Copied!' : 'Copy'}</span>
                </button>
              </span>
            );

            lastIdx = matchIndex + fullMatch.length;
          });

          if (lastIdx < line.length) {
            elements.push(line.substring(lastIdx));
          }

          return (
            <div key={idx} className="min-h-[1.25rem] leading-relaxed">
              {elements}
            </div>
          );
        }

        const eCodeRegex = /\b([A-Z0-9]{3,8}-[A-Z0-9]{3,8}-[A-Z0-9]{3,8})\b/g;
        const eMatches = Array.from(line.matchAll(eCodeRegex));

        if (eMatches.length > 0) {
          let lastIdx = 0;
          const elements: React.ReactNode[] = [];

          eMatches.forEach((m: any, mIdx) => {
            const val = m[1];
            const matchIndex = m.index ?? 0;

            if (matchIndex > lastIdx) {
              elements.push(line.substring(lastIdx, matchIndex));
            }

            const isCopied = copiedVal === val;

            elements.push(
              <span key={`ecode_${mIdx}`} className="inline-flex items-center gap-1.5 my-1 mx-0.5">
                <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 text-[11px] select-all">
                  {val}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleCopy(val, e)}
                  className={`px-2 py-0.5 text-[9.5px] font-mono font-bold rounded-lg inline-flex items-center gap-1 transition cursor-pointer border shadow-xs active:scale-95 ${
                    isCopied 
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' 
                      : 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border-sky-500/40'
                  }`}
                  title="Copy E-Code"
                >
                  {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-sky-300" />}
                  <span>{isCopied ? 'Copied!' : 'Copy'}</span>
                </button>
              </span>
            );

            lastIdx = matchIndex + val.length;
          });

          if (lastIdx < line.length) {
            elements.push(line.substring(lastIdx));
          }

          return (
            <div key={idx} className="min-h-[1.25rem] leading-relaxed">
              {elements}
            </div>
          );
        }

        return (
          <div key={idx} className="min-h-[1.25rem] whitespace-pre-wrap">
            {line}
          </div>
        );
      })}
    </div>
  );
};

const SkillLockoutTimerDisplay: React.FC<{ nextPaymentAvailableAt: number }> = React.memo(({ nextPaymentAvailableAt }) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const lockoutRemainingMs = Math.max(0, nextPaymentAvailableAt - nowMs);
  const daysLeft = Math.floor(lockoutRemainingMs / (24 * 3600 * 1000));
  const hoursLeft = Math.floor((lockoutRemainingMs % (24 * 3600 * 1000)) / (3600 * 1000));
  const minsLeft = Math.floor((lockoutRemainingMs % (3600 * 1000)) / (60 * 1000));
  const secsLeft = Math.floor((lockoutRemainingMs % (60 * 1000)) / 1000);

  return (
    <span className="font-mono text-amber-300 bg-amber-950 px-1.5 py-0.5 rounded border border-amber-500/30">
      {daysLeft}d {hoursLeft.toString().padStart(2, '0')}h {minsLeft.toString().padStart(2, '0')}m {secsLeft.toString().padStart(2, '0')}s
    </span>
  );
});

interface AppScreensProps {
  appId: string;
  notes: Note[];
  setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
  reminders: Reminder[];
  setReminders: React.Dispatch<React.SetStateAction<Reminder[]>>;
  events: CalendarEvent[];
  setEvents: React.Dispatch<React.SetStateAction<CalendarEvent[]>>;
  mails: MailMessage[];
  setMails: React.Dispatch<React.SetStateAction<MailMessage[]>>;
  chats: ChatThread[];
  setChats: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  songs: Song[];
  setSongs: React.Dispatch<React.SetStateAction<Song[]>>;
  activeSong: Song | null;
  setActiveSong: (song: Song | null) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  storeItems: AppStoreItem[];
  setStoreItems: React.Dispatch<React.SetStateAction<AppStoreItem[]>>;
  wallpaper: string;
  setWallpaper: (wp: string) => void;
  systemTime: Date;
  setSystemTime: React.Dispatch<React.SetStateAction<Date>>;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  onChangeTime: (unit: 'minute' | 'hour' | 'day' | 'week' | 'month', delta: number) => void;
  firstName: string;
  setFirstName: React.Dispatch<React.SetStateAction<string>>;
  lastName: string;
  setLastName: React.Dispatch<React.SetStateAction<string>>;
  setActiveApp: (appId: string | null) => void;
  pendingPayment?: any | null;
  setPendingPayment?: (payment: any | null) => void;
}

const MAIL_OPTIONS_STORAGE_KEY = 'mail_options_state';

interface SavedMailOptions {
  simSenderName: string;
  simSenderEmail: string;
  simSenderProfile: string;
  simSubject: string;
  simBody: string;
  simTargetMailId: string;
}

const DEFAULT_MAIL_SIM_OPTIONS: SavedMailOptions = {
  simSenderName: 'Sarah Jenkins',
  simSenderEmail: 'sarah.j@gmail.com',
  simSenderProfile: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100',
  simSubject: '',
  simBody: '',
  simTargetMailId: 'new',
};

const readSavedMailOptions = (): SavedMailOptions => {
  try {
    const raw = localStorage.getItem(MAIL_OPTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_MAIL_SIM_OPTIONS;
    const parsed = JSON.parse(raw) as Partial<SavedMailOptions>;
    return {
      simSenderName: typeof parsed.simSenderName === 'string' ? parsed.simSenderName : DEFAULT_MAIL_SIM_OPTIONS.simSenderName,
      simSenderEmail: typeof parsed.simSenderEmail === 'string' ? parsed.simSenderEmail : DEFAULT_MAIL_SIM_OPTIONS.simSenderEmail,
      simSenderProfile: typeof parsed.simSenderProfile === 'string' ? parsed.simSenderProfile : DEFAULT_MAIL_SIM_OPTIONS.simSenderProfile,
      simSubject: typeof parsed.simSubject === 'string' ? parsed.simSubject : DEFAULT_MAIL_SIM_OPTIONS.simSubject,
      simBody: typeof parsed.simBody === 'string' ? parsed.simBody : DEFAULT_MAIL_SIM_OPTIONS.simBody,
      simTargetMailId: typeof parsed.simTargetMailId === 'string' ? parsed.simTargetMailId : DEFAULT_MAIL_SIM_OPTIONS.simTargetMailId,
    };
  } catch {
    return DEFAULT_MAIL_SIM_OPTIONS;
  }
};

export const AppScreens: React.FC<AppScreensProps> = ({
  appId,
  notes,
  setNotes,
  reminders,
  setReminders,
  events,
  setEvents,
  mails,
  setMails,
  chats,
  setChats,
  songs,
  setSongs,
  activeSong,
  setActiveSong,
  isPlaying,
  setIsPlaying,
  storeItems,
  setStoreItems,
  wallpaper,
  setWallpaper,
  systemTime,
  setSystemTime,
  onTriggerNotification,
  addLog,
  onChangeTime,
  firstName,
  setFirstName,
  lastName,
  setLastName,
  setActiveApp,
  pendingPayment,
  setPendingPayment
}) => {
  const { connectivity, toggleConnectivity } = useConnectivityState();

  // NOTES STATE
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // REMINDERS STATE
  const [newReminderText, setNewReminderText] = useState('');
  const [reminderFilter, setReminderFilter] = useState<'all' | 'today' | 'scheduled' | 'flagged'>('all');

  // CALENDAR STATE
  const [calendarDay, setCalendarDay] = useState(6);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('02:00 PM - 03:00 PM');
  const [newEventLoc, setNewEventLoc] = useState('');

  // MAIL STATE
  const [selectedMail, setSelectedMail] = useState<MailMessage | null>(null);
  const [downloadedAgreementId, setDownloadedAgreementId] = useState<string | null>(null);
  const [myEmail, setMyEmail] = useState(() => localStorage.getItem('mail_user_email') || 'princeetim37@gmail.com');
  const [myName, setMyName] = useState(() => localStorage.getItem('mail_user_name') || 'Edward Azubuike');
  const [mailTheme, setMailTheme] = useState(() => localStorage.getItem('mail_user_theme') || 'dark');
  const [isComposingMail, setIsComposingMail] = useState(false);
  const [isMailSettingsOpen, setIsMailSettingsOpen] = useState(false);

  // Compose Form Fields
  const [composeTo, setComposeTo] = useState('');
  const [composeToName, setComposeToName] = useState('');
  const [composeToProfile, setComposeToProfile] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [composeAttachments, setComposeAttachments] = useState<FileAttachmentMeta[]>([]);
  const [replyAttachments, setReplyAttachments] = useState<FileAttachmentMeta[]>([]);

  // Reply Simulator Fields (persisted in localStorage so Mail Options remember user entries)
  const initialMailSimOptions = readSavedMailOptions();
  const [simSenderName, setSimSenderName] = useState(initialMailSimOptions.simSenderName);
  const [simSenderEmail, setSimSenderEmail] = useState(initialMailSimOptions.simSenderEmail);
  const [simSenderProfile, setSimSenderProfile] = useState(initialMailSimOptions.simSenderProfile);
  const [simSubject, setSimSubject] = useState(initialMailSimOptions.simSubject);
  const [simBody, setSimBody] = useState(initialMailSimOptions.simBody);
  const [simTargetMailId, setSimTargetMailId] = useState<string>(initialMailSimOptions.simTargetMailId); // 'new' or specific mail id

  const isMailSettingsOpenRef = useRef(isMailSettingsOpen);
  useEffect(() => {
    isMailSettingsOpenRef.current = isMailSettingsOpen;
  }, [isMailSettingsOpen]);

  // Thread conversation quick reply body
  const [replyBody, setReplyBody] = useState('');
  const [isConversationReplyOpen, setIsConversationReplyOpen] = useState(false);

  useEffect(() => {
    if (mails.length > 0 && simTargetMailId !== 'new' && !mails.some(m => m.id === simTargetMailId)) {
      setSimTargetMailId('new');
    }
  }, [mails, simTargetMailId]);

  const persistMailOptions = (syncAccountProfile: boolean) => {
    try {
      localStorage.setItem('mail_user_name', myName);
      localStorage.setItem('mail_user_email', myEmail);
      localStorage.setItem('mail_user_theme', mailTheme);
      const savedSimOptions: SavedMailOptions = {
        simSenderName,
        simSenderEmail,
        simSenderProfile,
        simSubject,
        simBody,
        simTargetMailId,
      };
      localStorage.setItem(MAIL_OPTIONS_STORAGE_KEY, JSON.stringify(savedSimOptions));
    } catch {
      // ignore storage errors
    }

    if (syncAccountProfile) {
      const acc = getActiveICloudAccount();
      const nextMailName = myName.trim();
      const nextMailEmail = myEmail.trim();
      if (
        acc.id &&
        ((nextMailName && nextMailName !== acc.mailName) ||
          (nextMailEmail && nextMailEmail !== acc.mailEmail))
      ) {
        updateICloudProfileMetadata(acc.id, {
          mailName: nextMailName || acc.mailName,
          mailEmail: nextMailEmail || acc.mailEmail,
        });
      }
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('mail_user_name', myName);
    } catch {
      // ignore
    }
  }, [myName]);

  useEffect(() => {
    try {
      localStorage.setItem('mail_user_email', myEmail);
    } catch {
      // ignore
    }
  }, [myEmail]);

  useEffect(() => {
    try {
      localStorage.setItem('mail_user_theme', mailTheme);
    } catch {
      // ignore
    }
  }, [mailTheme]);

  useEffect(() => {
    try {
      const savedSimOptions: SavedMailOptions = {
        simSenderName,
        simSenderEmail,
        simSenderProfile,
        simSubject,
        simBody,
        simTargetMailId,
      };
      localStorage.setItem(MAIL_OPTIONS_STORAGE_KEY, JSON.stringify(savedSimOptions));
    } catch {
      // ignore
    }
  }, [simSenderName, simSenderEmail, simSenderProfile, simSubject, simBody, simTargetMailId]);

  // Keep Mail email & name automatically synced with active iCloud profile
  const [activeICloudProfile, setActiveICloudProfile] = useState<ICloudAccountProfile>(() =>
    getActiveICloudAccount()
  );
  const [activeICloudAvatar, setActiveICloudAvatar] = useState<string | null>(null);
  const [isResetSettingsOpen, setIsResetSettingsOpen] = useState(false);
  const [isICloudSettingsOpen, setIsICloudSettingsOpen] = useState(false);
  const [appStoreTab, setAppStoreTab] = useState<'today' | 'updates'>('today');
  const [appStoreUpdatesCount, setAppStoreUpdatesCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const syncICloud = async () => {
      const acc = getActiveICloudAccount();
      if (cancelled) return;
      setActiveICloudProfile(acc);
      if (!isMailSettingsOpenRef.current) {
        if (acc.mailEmail) setMyEmail(acc.mailEmail);
        if (acc.mailName) setMyName(acc.mailName);
        const savedTheme = localStorage.getItem('mail_user_theme');
        if (savedTheme) setMailTheme(savedTheme);
        const savedSim = readSavedMailOptions();
        setSimSenderName(savedSim.simSenderName);
        setSimSenderEmail(savedSim.simSenderEmail);
        setSimSenderProfile(savedSim.simSenderProfile);
        setSimSubject(savedSim.simSubject);
        setSimBody(savedSim.simBody);
        setSimTargetMailId(savedSim.simTargetMailId);
      }
      const avatar = await getICloudAvatar(acc.id);
      if (!cancelled) setActiveICloudAvatar(avatar);
      try {
        const ups = await getAvailableAppStoreCatalogUpdates('all');
        if (!cancelled) setAppStoreUpdatesCount(ups.shopit.length + ups.polanco.length);
      } catch {
        // ignore
      }
    };
    void syncICloud();
    const handler = () => void syncICloud();
    window.addEventListener(ICLOUD_UPDATED_EVENT, handler);
    return () => {
      cancelled = true;
      window.removeEventListener(ICLOUD_UPDATED_EVENT, handler);
    };
  }, [appId, appStoreTab]);

  // CHAT STATE
  const [selectedChat, setSelectedChat] = useState<ChatThread | null>(chats[0] || null);
  const [chatInput, setChatInput] = useState('');

  // MUSIC STATE
  const [playbackSeconds, setPlaybackSeconds] = useState(12);
  const [isMusicAdminOpen, setIsMusicAdminOpen] = useState(false);
  const [newTrackName, setNewTrackName] = useState('');
  const [newTrackArtist, setNewTrackArtist] = useState('');
  const [newTrackDurationVal, setNewTrackDurationVal] = useState('3:45');

  // SETTINGS GIFT CARD CHECKER STATE
  const [gcBrand, setGcBrand] = useState('Amazon');
  const [gcCustomBrand, setGcCustomBrand] = useState('');
  const [gcECode, setGcECode] = useState('');
  const [gcAmount, setGcAmount] = useState('');
  const [gcPin, setGcPin] = useState('');
  const [gcVaultNotice, setGcVaultNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [gcVaultRefresh, setGcVaultRefresh] = useState(0);

  // SETTINGS FACE ID, PASSCODE & BATTERY STATE
  type PasscodeFormat = '4-digit' | '6-digit' | 'custom-numeric' | 'custom-alphanumeric';
  const [isFaceIdPasscodeOpen, setIsFaceIdPasscodeOpen] = useState(false);
  const [isBatterySettingsOpen, setIsBatterySettingsOpen] = useState(false);
  const [isPolancoAdminOpen, setIsPolancoAdminOpen] = useState(false);
  const [isHardwareUpgradeOpen, setIsHardwareUpgradeOpen] = useState(false);
  const [isActionButtonSettingsOpen, setIsActionButtonSettingsOpen] = useState(false);
  const [actionAppSearch, setActionAppSearch] = useState('');
  const { battery, setChargingState, setLowPowerMode, setChargerCableColor } = useBatteryState();
  const batterySpecs = useDeviceBatterySpecs();
  const {
    deviceModel,
    isAndroid,
    isGenericAndroid,
    isSamsungZFold8,
    isIPhone18Pro,
    canShareRealFiles,
    foldUnfolded,
    foldActiveScreen,
    isIPhone16,
    isIPhone16Plus,
    isIPhone16Pro,
    isIPhone17Pro,
    isIPhone17Air,
    actionButtonConfig,
    updateActionButtonConfig,
    chassisColor,
    deviceStorage,
    deviceName,
    updateDeviceName,
    androidPhoneName,
    androidCameraType,
    androidInterfaceType,
    androidBatteryMah,
    androidHasSideFingerprint,
    updateAndroidHasSideFingerprint,
    fingerprintEnabled,
    updateFingerprintEnabled,
    hasFingerprintHardware,
  } = useHardwareState();
  const isModernShell = deviceModel !== 'standard';
  const deviceDisplayName = isSamsungZFold8
    ? 'Samsung Z Fold 8'
    : isGenericAndroid
      ? androidPhoneName
      : formatDeviceModelLabel(deviceModel);
  const [isMultitaskPickerOpen, setIsMultitaskPickerOpen] = useState(false);
  const [multitaskLeftApp, setMultitaskLeftApp] = useState<string>('mail');
  const [multitaskRightApp, setMultitaskRightApp] = useState<string>('whatsapp');
  const [pendingFoldWallpaper, setPendingFoldWallpaper] = useState<{
    wp: string;
    label: string;
    saveAsUploaded?: boolean;
  } | null>(null);
  const [foldWpTarget1, setFoldWpTarget1] = useState(true);
  const [foldWpTarget2, setFoldWpTarget2] = useState(true);
  const [isDeviceMuted, setIsDeviceMuted] = useState<boolean>(() => localStorage.getItem('ios_is_muted') === 'true');
  useEffect(() => {
    const syncMute = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail && typeof detail.isMuted === 'boolean') {
        setIsDeviceMuted(detail.isMuted);
      } else {
        setIsDeviceMuted(localStorage.getItem('ios_is_muted') === 'true');
      }
    };
    window.addEventListener('ios_mute_updated', syncMute);
    return () => window.removeEventListener('ios_mute_updated', syncMute);
  }, []);
  const toggleDeviceMute = () => {
    const next = !isDeviceMuted;
    setIsDeviceMuted(next);
    localStorage.setItem('ios_is_muted', String(next));
    window.dispatchEvent(new CustomEvent('ios_mute_updated', { detail: { isMuted: next } }));
    addLog(`Audio Mode: ${next ? 'Muted / Silent Mode' : 'Ring Mode'}`);
  };
  const [faceIdEnabled, setFaceIdEnabled] = useState<boolean>(() => {
    const raw = localStorage.getItem('faceIdEnabled') ?? localStorage.getItem('ios_face_id_enabled');
    return raw !== 'false';
  });
  const [passcodeEnabled, setPasscodeEnabled] = useState<boolean>(() => localStorage.getItem('ios_passcode_enabled') === 'true');
  const [passcodeType, setPasscodeType] = useState<PasscodeFormat>(() => {
    const saved = localStorage.getItem('ios_passcode_type');
    if (saved === '4-digit' || saved === '6-digit' || saved === 'custom-numeric' || saved === 'custom-alphanumeric') {
      return saved;
    }
    return '4-digit';
  });
  const [savedPasscodePin, setSavedPasscodePin] = useState<string>(() => localStorage.getItem('ios_passcode_pin') || '');
  const [draftPasscodeType, setDraftPasscodeType] = useState<PasscodeFormat>(() => {
    const saved = localStorage.getItem('ios_passcode_type');
    if (saved === '4-digit' || saved === '6-digit' || saved === 'custom-numeric' || saved === 'custom-alphanumeric') {
      return saved;
    }
    return '4-digit';
  });
  const [draftPasscodePin, setDraftPasscodePin] = useState('');
  const [showDraftPasscode, setShowDraftPasscode] = useState(false);
  const [passcodeFormNotice, setPasscodeFormNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // CUSTOM WALLPAPER & PHOTOS UPLOAD STATE (Permanently backed by IndexedDB + Triple-Layer Photo Vault)
  const [uploadedPhotos, setUploadedPhotos] = useState<{ id: string; name: string; dataUrl: string; addedAt: string }[]>(() => {
    try {
      const saved = localStorage.getItem('ios_uploaded_photos');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [wallpaperUploadNotice, setWallpaperUploadNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [netflixPhotos, setNetflixPhotos] = useState<Array<NetflixPhotoRecord & { objectUrl: string }>>([]);
  const [previewPhoto, setPreviewPhoto] = useState<{
    title: string;
    subtitle: string;
    src: string;
  } | null>(null);

  // Hydrate ALL permanently stored uploaded photos from IndexedDB + Vault on mount
  useEffect(() => {
    let cancelled = false;
    void getHeavyItem<{ id: string; name: string; dataUrl: string; addedAt: string }[]>('ios_uploaded_photos').then((stored) => {
      if (cancelled || !Array.isArray(stored) || stored.length === 0) return;
      setUploadedPhotos((prev) => {
        const merged = [...prev];
        const seen = new Set(prev.map((p) => p.id || p.dataUrl));
        for (const item of stored) {
          if (item && typeof item.dataUrl === 'string' && item.dataUrl.length > 0) {
            const key = item.id || item.dataUrl;
            if (!seen.has(key)) {
              merged.push(item);
              seen.add(key);
            }
          }
        }
        return merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let activeNetflixUrls: string[] = [];
    let isCancelled = false;

    const loadNetflixBlobs = async () => {
      try {
        const records = await readNetflixDownloadedPhotos();
        if (isCancelled) return;
        const nextUrls: string[] = [];
        const mapped = records
          .filter((rec) => rec && (typeof rec.dataUrl === 'string' && rec.dataUrl.length > 0 || rec.blob instanceof Blob))
          .map((rec) => {
            if (typeof rec.dataUrl === 'string' && rec.dataUrl.length > 0) {
              return { ...rec, objectUrl: rec.dataUrl };
            }
            const url = URL.createObjectURL(rec.blob as Blob);
            nextUrls.push(url);
            return { ...rec, objectUrl: url };
          });
        activeNetflixUrls.forEach((u) => URL.revokeObjectURL(u));
        activeNetflixUrls = nextUrls;
        setNetflixPhotos(mapped);
      } catch {
        // ignore IDB read errors
      }
    };

    void loadNetflixBlobs();
    window.addEventListener(IOS_PHOTOS_IDB_UPDATED_EVENT, loadNetflixBlobs);
    return () => {
      isCancelled = true;
      window.removeEventListener(IOS_PHOTOS_IDB_UPDATED_EVENT, loadNetflixBlobs);
      activeNetflixUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [appId]);

  const handleDeleteUploadedPhoto = (photoId: string) => {
    setUploadedPhotos((prev) => {
      const next = prev.filter((p) => p.id !== photoId);
      void setHeavyItem('ios_uploaded_photos', next).catch(() => {});
      try {
        localStorage.setItem('ios_uploaded_photos', JSON.stringify(next.slice(0, 4)));
      } catch {
        localStorage.removeItem('ios_uploaded_photos');
      }
      return next;
    });
    setWallpaperUploadNotice({ type: 'success', msg: 'Photo deleted from Photos.' });
  };

  const applyWallpaperWithFoldPrompt = (wp: string, label: string, saveAsUploaded = false) => {
    if (isSamsungZFold8) {
      setFoldWpTarget1(true);
      setFoldWpTarget2(true);
      setPendingFoldWallpaper({ wp, label, saveAsUploaded });
      return;
    }
    void setHeavyItem('systemWallpaper', wp).catch(() => {});
    try {
      localStorage.setItem('systemWallpaper', wp);
      if (wp.startsWith('data:') && wp.length > 10_000) {
        localStorage.removeItem('ios_wallpaper');
      } else {
        localStorage.setItem('ios_wallpaper', wp);
      }
    } catch {}
    setWallpaper(wp);
    setWallpaperUploadNotice({
      type: 'success',
      msg: `Wallpaper updated (${label}).`,
    });
  };

  const confirmFoldWallpaperChoice = () => {
    if (!pendingFoldWallpaper) return;
    if (!foldWpTarget1 && !foldWpTarget2) return;
    const { wp, label, saveAsUploaded } = pendingFoldWallpaper;
    setFoldWallpapers(wp, { screen1: foldWpTarget1, screen2: foldWpTarget2 });
    if (foldWpTarget1 || (foldWpTarget1 && foldWpTarget2)) {
      void setHeavyItem('systemWallpaper', wp).catch(() => {});
      try {
        localStorage.setItem('systemWallpaper', wp);
        if (wp.startsWith('data:') && wp.length > 10_000) {
          localStorage.removeItem('ios_wallpaper');
        } else {
          localStorage.setItem('ios_wallpaper', wp);
        }
      } catch {}
      setWallpaper(wp);
    }
    if (saveAsUploaded) {
      const newPhoto = {
        id: 'photo_' + Date.now(),
        name: label || 'Custom Wallpaper',
        dataUrl: wp,
        addedAt: systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setUploadedPhotos(prev => {
        const next = [newPhoto, ...prev.filter(p => p.dataUrl !== wp)];
        void setHeavyItem('ios_uploaded_photos', next).catch(() => {});
        try {
          localStorage.setItem('ios_uploaded_photos', JSON.stringify(next.slice(0, 4)));
        } catch {}
        return next;
      });
    }
    const targetDesc =
      foldWpTarget1 && foldWpTarget2
        ? 'Both Screens'
        : foldWpTarget1
          ? 'Screen 1'
          : 'Screen 2';
    setWallpaperUploadNotice({
      type: 'success',
      msg: `Wallpaper applied to ${targetDesc}.`,
    });
    onTriggerNotification('Wallpaper', `Applied to ${targetDesc}.`);
    setPendingFoldWallpaper(null);
  };

  const renderFoldWallpaperModal = () => {
    if (!pendingFoldWallpaper || !isSamsungZFold8) return null;
    const bothSelected = foldWpTarget1 && foldWpTarget2;
    return (
      <div className="absolute inset-0 z-[90] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="w-full max-w-[270px] rounded-3xl bg-zinc-900 border border-white/15 p-4 space-y-3 text-left text-white shadow-2xl">
          <div>
            <h4 className="text-xs font-extrabold tracking-tight">Set Wallpaper For</h4>
            <p className="text-[10px] text-zinc-400 mt-0.5">
              Choose which Samsung Z Fold 8 screen(s) should use this wallpaper.
            </p>
          </div>
          <div className="space-y-2">
            {[
              { id: 's1', label: 'Screen 1 (Main Cover)', checked: foldWpTarget1, toggle: () => setFoldWpTarget1(v => !v) },
              { id: 's2', label: 'Screen 2 (Outer Display)', checked: foldWpTarget2, toggle: () => setFoldWpTarget2(v => !v) },
              {
                id: 'both',
                label: 'Both Screens',
                checked: bothSelected,
                toggle: () => {
                  const next = !bothSelected;
                  setFoldWpTarget1(next);
                  setFoldWpTarget2(next);
                },
              },
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={opt.toggle}
                className={`w-full px-3 py-2.5 rounded-2xl border flex items-center justify-between text-xs font-semibold transition cursor-pointer ${
                  opt.checked
                    ? 'bg-sky-500/20 border-sky-400 text-white'
                    : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                    opt.checked ? 'bg-sky-500 border-sky-400 text-white' : 'border-zinc-600'
                  }`}
                >
                  {opt.checked && <Check className="w-3 h-3" />}
                </span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPendingFoldWallpaper(null)}
              className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!foldWpTarget1 && !foldWpTarget2}
              onClick={confirmFoldWallpaperChoice}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                foldWpTarget1 || foldWpTarget2
                  ? 'bg-sky-500 hover:bg-sky-400 text-white cursor-pointer'
                  : 'bg-zinc-700 text-zinc-400 cursor-not-allowed'
              }`}
            >
              Save Wallpaper
            </button>
          </div>
        </div>
      </div>
    );
  };

  const saveBase64Wallpaper = (base64DataUrl: string, fileName: string) => {
    const applyAndPersist = (finalUrl: string) => {
      if (isSamsungZFold8) {
        setFoldWpTarget1(true);
        setFoldWpTarget2(true);
        setPendingFoldWallpaper({ wp: finalUrl, label: fileName || 'Custom Wallpaper', saveAsUploaded: true });
        return;
      }
      // Permanently persist active wallpaper in IndexedDB + Triple-Layer Photo Vault first
      void setHeavyItem('systemWallpaper', finalUrl).catch(() => {});
      try {
        localStorage.setItem('systemWallpaper', finalUrl);
        if (finalUrl.startsWith('data:') && finalUrl.length > 10_000) {
          localStorage.removeItem('ios_wallpaper');
        } else {
          localStorage.setItem('ios_wallpaper', finalUrl);
        }
      } catch {
        // IndexedDB + Vault hold the permanent wallpaper copy
      }
      setWallpaper(finalUrl);

      const newPhoto = {
        id: 'photo_' + Date.now(),
        name: fileName || 'Custom Wallpaper',
        dataUrl: finalUrl,
        addedAt: systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setUploadedPhotos(prev => {
        // Keep EVERY uploaded photo permanently in IndexedDB + Vault unless deleted by user
        const next = [newPhoto, ...prev.filter(p => p.dataUrl !== finalUrl)];
        void setHeavyItem('ios_uploaded_photos', next).catch(() => {});
        try {
          localStorage.setItem('ios_uploaded_photos', JSON.stringify(next.slice(0, 4)));
        } catch {
          // Full list stays permanently stored in IndexedDB + Vault
        }
        return next;
      });

      setWallpaperUploadNotice({
        type: 'success',
        msg: 'Wallpaper updated on Home Screen & Lock Screen.'
      });
      onTriggerNotification('Photos', 'Custom wallpaper applied to Home & Lock Screen.');
      addLog(`Wallpaper: Applied custom image (${fileName || 'uploaded photo'})`);
    };

    applyAndPersist(base64DataUrl);
  };

  const handleWallpaperFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setWallpaperUploadNotice(null);

    try {
      const permanentDataUrl = await serializeImageToPermanentDataUrl(file, 1440, 0.86);
      if (permanentDataUrl.startsWith('data:image')) {
        saveBase64Wallpaper(permanentDataUrl, file.name);
      } else {
        setWallpaperUploadNotice({ type: 'error', msg: 'Please select a valid image file.' });
      }
    } catch {
      setWallpaperUploadNotice({ type: 'error', msg: 'Failed to read image file.' });
    }
  };

  // ==========================================
  // SHOPIT APP LOGIC & STATES
  // ==========================================
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => {
    // Clear legacy mock products from localStorage and load live Shopit catalog from IndexedDB
    localStorage.removeItem('shopit_products_v2');
    const unsubscribe = subscribeToShopitProductsIDB((liveProds) => {
      setProducts(liveProds);
    });
    return () => unsubscribe();
  }, []);

  const [cart, setCart] = useState<any[]>(() => {
    const saved = localStorage.getItem('shopit_cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('shopit_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const handleCartSync = () => {
      const saved = localStorage.getItem('shopit_cart');
      if (saved) setCart(JSON.parse(saved));
    };
    window.addEventListener('shopit_cart_updated', handleCartSync);
    return () => window.removeEventListener('shopit_cart_updated', handleCartSync);
  }, []);

  const [shopitTab, setShopitTab] = useState<'store' | 'cart' | 'orders' | 'admin' | 'settings'>('store');
  const [shopitOrders, setShopitOrders] = useState<ShopitDeliveryOrder[]>(() => readShopitOrders());
  const [shopitCategory, setShopitCategory] = useState<string>('All');
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [selectedProductImageIdx, setSelectedProductImageIdx] = useState<number>(0);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const [isMusicDeleteOpen, setIsMusicDeleteOpen] = useState(false);
  const [confirmDeleteMusicId, setConfirmDeleteMusicId] = useState<string | null>(null);
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcEquation, setCalcEquation] = useState('');
  const [calcStoredValue, setCalcStoredValue] = useState<number | null>(null);
  const [calcPendingOp, setCalcPendingOp] = useState<string | null>(null);
  const [calcShouldReset, setCalcShouldReset] = useState(false);
  const [isCartPaymentSelectOpen, setIsCartPaymentSelectOpen] = useState(false);
  const [checkoutPayCurrency, setCheckoutPayCurrency] = useState<'USD' | 'NGN'>('USD');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'init' | 'confirm' | 'processing' | 'receipt'>('init');
  const [checkoutCountdown, setCheckoutCountdown] = useState(3);
  const [checkoutReceiptId, setCheckoutReceiptId] = useState('');
  const [checkoutCardNum, setCheckoutCardNum] = useState('');
  const [shopitMarket, setShopitMarket] = useState<'local' | 'international'>('international');
  const [shopitTheme, setShopitTheme] = useState<string>(() => {
    return localStorage.getItem('shopit_theme') || 'cosmic';
  });

  useEffect(() => {
    const syncOrders = () => setShopitOrders(readShopitOrders());
    syncOrders();
    window.addEventListener(SHOPIT_ORDERS_UPDATED_EVENT, syncOrders);
    return () => window.removeEventListener(SHOPIT_ORDERS_UPDATED_EVENT, syncOrders);
  }, []);

  // Persistent Transfer Modal State (survives app navigation & window blur)
  const [transferModalState, setTransferModalState] = useState<{
    isOpen: boolean;
    step: 'info' | 'receipt' | 'completed';
    currency: 'NGN' | 'USD';
    subtotal?: number;
    deliveryFee?: number;
    amount: number;
    destinationAccountName: string;
    destinationAccountNumber: string;
    bankName: string;
    errorMsg?: string;
    pendingTxId?: string;
    isProductUpload?: boolean;
    pendingProduct?: any;
  }>(() => {
    const saved = localStorage.getItem('shopit_transfer_modal_state');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return {
      isOpen: false,
      step: 'info',
      currency: 'USD',
      subtotal: 0,
      deliveryFee: 0,
      amount: 0,
      destinationAccountName: '',
      destinationAccountNumber: '',
      bankName: ''
    };
  });

  useEffect(() => {
    localStorage.setItem('shopit_transfer_modal_state', JSON.stringify(transferModalState));
  }, [transferModalState]);

  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [isValidatingPayment, setIsValidatingPayment] = useState<boolean>(false);
  const [receiptFileName, setReceiptFileName] = useState<string>(() => {
    return localStorage.getItem('shopit_pending_receipt_file') || '';
  });
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string>(() => {
    return localStorage.getItem('shopit_pending_receipt_url') || '';
  });
  const [receiptError, setReceiptError] = useState<string>('');
  const [isSubmittingReceipt, setIsSubmittingReceipt] = useState<boolean>(false);

  const handleCopyText = (text: string, label: string) => {
    try {
      navigator.clipboard.writeText(text);
    } catch (e) {
      // fallback
    }
    setCopyFeedback(label);
    setTimeout(() => setCopyFeedback(null), 2500);
  };

  const openTransferModal = (subtotalUSD?: number, subtotalNGN?: number, targetCurrency?: 'USD' | 'NGN') => {
    const resolvedCurrency: 'USD' | 'NGN' =
      targetCurrency ?? (shopitMarket === 'local' ? 'NGN' : 'USD');
    const isLocal = resolvedCurrency === 'NGN';
    const computedSubtotalUSD =
      subtotalUSD !== undefined
        ? subtotalUSD
        : cart.reduce(
            (sum, item) =>
              sum + (item.usdPrice !== undefined ? item.usdPrice : item.price) * (item.quantity ?? item.qty ?? 1),
            0
          );
    const computedSubtotalNGN =
      subtotalNGN !== undefined ? subtotalNGN : Math.round(computedSubtotalUSD * SHOPIT_USD_RATE);
    const subtotal = isLocal ? computedSubtotalNGN : computedSubtotalUSD;
    const deliveryFee = getShopitDeliveryFee(isLocal ? 'local' : 'international');
    const amount = isLocal
      ? Math.round(subtotal + deliveryFee)
      : Number((subtotal + deliveryFee).toFixed(2));
    const destName = isLocal ? 'Shopit Store' : 'Shopit International';
    const destAcct = isLocal ? '8099234812' : 'US89 3019 4820 1029 3847 1';
    const bank = isLocal ? 'MoniBank' : 'Polynational Interbank';

    setTransferModalState({
      isOpen: true,
      step: 'info',
      currency: isLocal ? 'NGN' : 'USD',
      subtotal,
      deliveryFee,
      amount,
      destinationAccountName: destName,
      destinationAccountNumber: destAcct,
      bankName: bank,
      errorMsg: ''
    });
  };

  const closeTransferModal = () => {
    setTransferModalState(prev => ({ ...prev, isOpen: false }));
  };

  const handlePayWithMonipay = (subtotalNGN?: number) => {
    const destAccountName = 'Shopit Store';
    const destAccountNo = '8099234812';
    const computedUSD = cart.reduce(
      (sum, item) =>
        sum + (item.usdPrice !== undefined ? item.usdPrice : item.price) * (item.quantity ?? item.qty ?? 1),
      0
    );
    const subtotal = subtotalNGN !== undefined ? subtotalNGN : computedUSD * 1500;
    const deliveryFee = SHOPIT_DELIVERY_FEE_NGN;
    const price = Math.round(subtotal + deliveryFee);
    const urlScheme = `monipay://transfer?account=${destAccountNo}&amount=${price}&recipient=${encodeURIComponent(destAccountName)}`;

    addLog(`Deep Link Invoked: ${urlScheme}`);
    onTriggerNotification("Deep Link Redirect", `Redirecting to MoniPay to transfer ₦${price.toLocaleString()} (incl. ₦${deliveryFee.toLocaleString()} delivery) to ${destAccountName}...`);

    setPendingPayment?.({
      bankType: 'monipay',
      recipient: destAccountName,
      accountNo: destAccountNo,
      subtotal,
      deliveryFee,
      amount: price,
      items: [...cart]
    });

    setActiveApp('monipay');
  };

  const handlePayWithPolynational = (subtotalUSD?: number) => {
    const destAccountName = 'Shopit International';
    const destAccountNo = 'US89 3019 4820 1029 3847 1';
    const subtotal =
      subtotalUSD !== undefined
        ? subtotalUSD
        : cart.reduce(
            (sum, item) =>
              sum + (item.usdPrice !== undefined ? item.usdPrice : item.price) * (item.quantity ?? item.qty ?? 1),
            0
          );
    const deliveryFee = SHOPIT_DELIVERY_FEE_USD;
    const price = Number((subtotal + deliveryFee).toFixed(2));
    const urlScheme = `polynational://wire?iban=${encodeURIComponent(destAccountNo)}&amount=${price}&recipient=${encodeURIComponent(destAccountName)}`;

    addLog(`Deep Link Invoked: ${urlScheme}`);
    onTriggerNotification("Deep Link Redirect", `Redirecting to Polynational to transfer $${price.toLocaleString()} (incl. $${deliveryFee.toFixed(2)} delivery) to ${destAccountName}...`);

    setPendingPayment?.({
      bankType: 'polynational',
      recipient: destAccountName,
      iban: destAccountNo,
      subtotal,
      deliveryFee,
      amount: price,
      items: [...cart]
    });

    setActiveApp('polynational');
  };

  const handleValidateTransferPayment = async () => {
    setIsValidatingPayment(true);
    setTransferModalState(prev => ({ ...prev, errorMsg: '' }));

    const isNGN = transferModalState.currency === 'NGN';
    const storageKey = isNGN ? 'monipay_transactions' : 'polynational_transactions';
    const rawData = localStorage.getItem(storageKey);
    let ledgerTxs: any[] = [];
    if (rawData) {
      try {
        ledgerTxs = JSON.parse(rawData);
      } catch (e) {}
    }

    const targetAmount = transferModalState.amount;
    const latestTx = ledgerTxs.length > 0 ? ledgerTxs[0] : null;

    let isMatch = false;

    if (latestTx) {
      const amtMatch = Math.abs(Number(latestTx.amount) - targetAmount) < 0.01;
      if (isNGN) {
        const textMatch = 
          (latestTx.title && (latestTx.title.includes('Shopit') || latestTx.title.includes('8099234812'))) ||
          (latestTx.subtitle && (latestTx.subtitle.includes('Shopit') || latestTx.subtitle.includes('8099234812'))) ||
          (latestTx.receiverName && latestTx.receiverName.includes('Shopit')) ||
          latestTx.type === 'outbound';
        if (amtMatch && textMatch) {
          isMatch = true;
        }
      } else {
        const textMatch = 
          (latestTx.source && (latestTx.source.includes('Shopit') || latestTx.source.includes('US89'))) ||
          (latestTx.recipientDetails && (latestTx.recipientDetails.includes('Shopit') || latestTx.recipientDetails.includes('US89'))) ||
          latestTx.type === 'Debit' || latestTx.type === 'Exchange' || latestTx.type === 'Credit';
        if (amtMatch && textMatch) {
          isMatch = true;
        }
      }
    }

    if (!isMatch) {
      setIsValidatingPayment(false);
      const currencySymbol = isNGN ? '₦' : '$';
      setTransferModalState(prev => ({
        ...prev,
        errorMsg: `❌ Validation Failed: No recent transaction of ${currencySymbol}${targetAmount.toLocaleString()} to ${transferModalState.destinationAccountName} found in ${transferModalState.bankName} ledger. Please complete the transfer first.`
      }));
      return;
    }

    // Validation success! Record pending transaction in IndexedDB
    const pendingId = 'shopit_pending_' + Date.now();
    try {
      await saveShopitPendingTransactionToIDB({
        id: pendingId,
        currency: transferModalState.currency,
        amount: targetAmount,
        destinationAccountName: transferModalState.destinationAccountName,
        destinationAccountNumber: transferModalState.destinationAccountNumber,
        bankGateway: transferModalState.bankName,
        status: 'pending',
        createdAt: new Date().toISOString(),
        items: cart
      });
    } catch (err) {
      console.warn('Failed to record pending transaction to IndexedDB:', err);
    }

    setIsValidatingPayment(false);
    setTransferModalState(prev => ({
      ...prev,
      step: 'receipt',
      pendingTxId: pendingId,
      errorMsg: ''
    }));
  };

  const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setReceiptFileName(file.name);
    localStorage.setItem('shopit_pending_receipt_file', file.name);
    setReceiptError('');

    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setReceiptPreviewUrl(url);
      localStorage.setItem('shopit_pending_receipt_url', url);
    };
    reader.readAsDataURL(file);
  };

  const handleFinalizeReceiptAndReleaseGoods = async () => {
    if (!receiptFileName) {
      setReceiptError('❌ Receipt attachment is required to release goods.');
      return;
    }

    setIsSubmittingReceipt(true);

    if (transferModalState.pendingTxId) {
      try {
        await updateShopitPendingTransactionInIDB(transferModalState.pendingTxId, {
          status: 'verified',
          receiptFileName,
          receiptUrl: receiptPreviewUrl || 'attached_receipt.png'
        });
      } catch (err) {
        console.warn('Failed to update IndexedDB pending transaction:', err);
      }
    }

    const isProductUpload = transferModalState.isProductUpload || (pendingPayment && pendingPayment.isProductUpload);
    const pendingProductToSave = transferModalState.pendingProduct || (pendingPayment && pendingPayment.pendingProduct);

    if (isProductUpload && pendingProductToSave) {
      try {
        await createShopitProductInIDB(pendingProductToSave);
        onTriggerNotification("Shopit Admin", `Product "${pendingProductToSave.name}" published to Shopit catalog.`);
        addLog(`Shopit Admin: Published product ${pendingProductToSave.name}.`);
      } catch (err: any) {
        console.error("Failed to publish product to IndexedDB:", err);
      }

      setNewProdName('');
      setNewProdPrice('');
      setNewProdStock('10');
      setNewProdImages([]);
      setNewProdDesc('');
      setNewProdRating('4.8');
      setNewProdCurrency('USD');

      if (setPendingPayment) {
        setPendingPayment(null);
      }
      localStorage.removeItem('ios_pending_payment');

      setIsSubmittingReceipt(false);
      setTransferModalState(prev => ({ ...prev, step: 'completed' }));
      return;
    }

    // Standard Store Cart Purchase -> Schedule delivery according to NGN / USD rules
    try {
      await buyShopitProductsInIDB(cart);
    } catch (err: any) {
      console.warn('IndexedDB transaction error during purchase:', err);
    }

    const orderCurrency = transferModalState.currency;
    const deliveryFee =
      transferModalState.deliveryFee ?? getShopitDeliveryFee(orderCurrency);
    const subtotal =
      transferModalState.subtotal ?? Math.max(0, transferModalState.amount - deliveryFee);

    const order = createShopitDeliveryOrderFromPurchase({
      items: cart,
      currency: orderCurrency,
      subtotal,
      deliveryFee,
      totalPaid: transferModalState.amount,
      paymentMethod: transferModalState.bankName,
      orderNumber: transferModalState.pendingTxId,
    });

    const etaStr = new Date(order.deliveredAt).toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

    setCart([]);
    localStorage.setItem('shopit_cart', JSON.stringify([]));
    window.dispatchEvent(new Event('shopit_cart_updated'));

    onTriggerNotification(
      "Order Confirmed",
      orderCurrency === 'USD'
        ? `Transfer verified! Ships to Nigeria in ${order.shipToNigeriaDays} days, then ${order.deliveryWorkingDays} working days.`
        : `Transfer verified! Delivery arrives in ${order.deliveryWorkingDays} working days (${etaStr}).`
    );
    addLog(`Shopit: Payment receipt attached & order ${order.orderNumber} scheduled (ETA ${etaStr}).`);

    const feeText =
      orderCurrency === 'NGN'
        ? `₦${deliveryFee.toLocaleString()}`
        : `$${deliveryFee.toFixed(2)}`;
    const subtotalText =
      orderCurrency === 'NGN'
        ? `₦${subtotal.toLocaleString()}`
        : `$${subtotal.toLocaleString()}`;
    const totalText =
      orderCurrency === 'NGN'
        ? `₦${transferModalState.amount.toLocaleString()}`
        : `$${transferModalState.amount.toLocaleString()}`;

    const shippingScheduleNote =
      orderCurrency === 'USD'
        ? `1. International transit to Nigeria: ${order.shipToNigeriaDays} days (an email will notify you once it arrives in Nigeria).\n2. Local delivery (${order.deliveryWorkingDays} working days, excluding weekends) starts once it arrives in Nigeria (est. ${etaStr}).`
        : `Your Naira order will be delivered in ${order.deliveryWorkingDays} working days (estimated delivery: ${etaStr}, excluding weekends). An email will be sent once delivered to your Storage App.`;

    window.dispatchEvent(new CustomEvent('send_virtual_mail', {
      detail: {
        sender: 'Shopit Orders',
        senderEmail: 'orders@shopit.com',
        senderPhoto: '🛒',
        toName: myName,
        toEmail: myEmail,
        subject: `Order Confirmation & Receipt: ${order.orderNumber}`,
        preview: `Payment verified (${totalText} incl. ${feeText} delivery). Shipping scheduled.`,
        body: `Dear ${myName},\n\nWe have verified your manual transfer of ${totalText} via ${transferModalState.bankName}.\n\nSubtotal: ${subtotalText}\nDelivery Fee: ${feeText}\nTotal Paid: ${totalText}\nReceipt File: ${receiptFileName}\nOrder Reference: ${order.orderNumber}\n\nItems Ordered:\n${formatShopitOrderLineSummary(order.items)}\n\nDelivery Timeline:\n${shippingScheduleNote}\n\nThank you for shopping with Shopit!`
      }
    }));

    setIsSubmittingReceipt(false);
    setTransferModalState(prev => ({ ...prev, step: 'completed' }));
  };

  const [savedCards, setSavedCards] = useState<any[]>(() => {
    const saved = localStorage.getItem('shopit_stored_cards');
    if (saved) return JSON.parse(saved);
    const defaults = [
      { id: 'card_idx_1', name: 'MoniPay Naira (₦)', number: '4352 9012 3345 6178', type: 'monipay', holder: 'Edward Azubuike' },
      { id: 'card_idx_2', name: 'Swiss Elite World (USD)', number: '5543 9012 5543 1892', type: 'polynational', holder: 'Edward Azubuike' }
    ];
    localStorage.setItem('shopit_stored_cards', JSON.stringify(defaults));
    return defaults;
  });

  useEffect(() => {
    localStorage.setItem('shopit_theme', shopitTheme);
  }, [shopitTheme]);

  useEffect(() => {
    localStorage.setItem('shopit_stored_cards', JSON.stringify(savedCards));
  }, [savedCards]);
  
  // Custom Product creation states
  const [newProdName, setNewProdName] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Clothes');
  const [newProdElectronicsType, setNewProdElectronicsType] = useState<ElectronicsSubType>('standard');
  const [newProdDeviceUsability, setNewProdDeviceUsability] = useState<DeviceUsability | ''>('');
  const [newProdDeviceModel, setNewProdDeviceModel] = useState<ShopitDeviceModelLabel>('iPhone 17 Pro');
  const [newProdDeviceColor, setNewProdDeviceColor] = useState<PhoneChassisColor>('orange');
  const [newProdDeviceStorage, setNewProdDeviceStorage] = useState<DeviceStorageCapacity>('256GB');
  const [newProdAndroidName, setNewProdAndroidName] = useState('');
  const [newProdAndroidCamera, setNewProdAndroidCamera] = useState<AndroidCameraType>('cam1');
  const [newProdAndroidBattery, setNewProdAndroidBattery] = useState<number>(5000);
  const [newProdAndroidInterface, setNewProdAndroidInterface] = useState<AndroidInterfaceType>('waterdrop');
  const [newProdAndroidHasSideFingerprint, setNewProdAndroidHasSideFingerprint] = useState<boolean>(false);
  // Electronics -> System (Laptop / Desktop) creation states
  const [newProdSysBrand, setNewProdSysBrand] = useState<SystemBrand>('iMac');
  const [newProdSysWindows, setNewProdSysWindows] = useState<WindowsVersion>('Windows 11');
  const [newProdSysStorage, setNewProdSysStorage] = useState<SystemStorageCapacity>('512GB');
  const [newProdSysColor, setNewProdSysColor] = useState<SystemColor>('silver');
  const [newProdSysInputMode, setNewProdSysInputMode] = useState<SystemInputMode>('touch-and-mouse');
  const [newProdSysBiometrics, setNewProdSysBiometrics] = useState<SystemBiometrics>('both');
  const [newProdSysProcessor, setNewProdSysProcessor] = useState<SystemProcessor>('Intel Core i7');
  const [newProdStock, setNewProdStock] = useState('10');
  const [newProdImages, setNewProdImages] = useState<string[]>([]);
  const [isUploadingProdImgs, setIsUploadingProdImgs] = useState(false);
  const [shopitAdminNotice, setShopitAdminNotice] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdRating, setNewProdRating] = useState('4.8');
  const [newProdCurrency, setNewProdCurrency] = useState<'USD' | 'NGN'>('USD');

  // ==========================================
  // STORAGE APP LOGIC & STATES
  // ==========================================
  const [storageTheme, setStorageTheme] = useState<string>(() => {
    return localStorage.getItem('storage_theme') || 'slate';
  });
  const [isStorageSettingsOpen, setIsStorageSettingsOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmSwitchDeviceItem, setConfirmSwitchDeviceItem] = useState<any | null>(null);

  useEffect(() => {
    localStorage.setItem('storage_theme', storageTheme);
  }, [storageTheme]);
  const [inventory, setInventory] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('storage_inventory');
      const parsed = saved ? JSON.parse(saved) : [];
      const { list: reconciled } = syncDeliveredShopitOrdersToStorage(
        Array.isArray(parsed) ? parsed : []
      );
      const { list: withReg } = reconcileDevicesWithGlobalRegistry(reconciled);
      return ensureBaseDeviceInStorage(withReg, getActiveICloudAccountId()).list;
    } catch {
      const { list: withReg } = reconcileDevicesWithGlobalRegistry([]);
      return ensureBaseDeviceInStorage(withReg, getActiveICloudAccountId()).list;
    }
  });

  // Read & reconcile Storage inventory from localStorage + IndexedDB + delivered Shopit orders
  // without blindly overwriting stores on mount (since multiple AppScreens instances exist).
  useEffect(() => {
    let cancelled = false;

    const refreshInventoryFromStores = async () => {
      try {
        let lsList: any[] = [];
        try {
          const saved = localStorage.getItem('storage_inventory');
          const parsed = saved ? JSON.parse(saved) : [];
          if (Array.isArray(parsed)) lsList = parsed;
        } catch {
          lsList = [];
        }

        let dbInv: any[] | null = null;
        try {
          const rawDb = await getHeavyItem<any[]>('storage_inventory');
          if (Array.isArray(rawDb)) dbInv = rawDb;
        } catch {
          dbInv = null;
        }

        if (cancelled) return;

        let baseList = lsList;
        if (dbInv && (lsList.length === 0 || (lsList.length <= 1 && dbInv.length > lsList.length))) {
          baseList = dbInv;
        }

        let ordersToSync = readShopitOrders();
        if (ordersToSync.length === 0) {
          try {
            const dbOrders = await getHeavyItem<ShopitDeliveryOrder[]>(SHOPIT_ORDERS_STORAGE_KEY);
            if (Array.isArray(dbOrders) && dbOrders.length > 0) {
              ordersToSync = dbOrders;
            }
          } catch {
            // ignore
          }
        }

        const dedupeLegacySystems = (items: any[]): { list: any[]; changed: boolean } => {
          const seenSystemKeys = new Set<string>();
          let changed = false;
          const out: any[] = [];
          for (const item of items) {
            if (
              item &&
              item.electronicsSubType === 'system' &&
              item.sourceOrderId &&
              item.productId
            ) {
              const key = `${item.sourceOrderId}::${item.productId}::${item.sourceOrderUnitIndex ?? 0}`;
              if (seenSystemKeys.has(key)) {
                changed = true;
                continue;
              }
              seenSystemKeys.add(key);
            }
            out.push(item);
          }
          return { list: out, changed };
        };

        const { list: reconciled, changed: recChanged } =
          syncDeliveredShopitOrdersToStorage(baseList, ordersToSync);
        const { list: deduped, changed: dedupeChanged } = dedupeLegacySystems(reconciled);
        const { list: withReg, changed: regChanged } =
          reconcileDevicesWithGlobalRegistry(deduped);
        const { list: withBase, changed: baseChanged } = ensureBaseDeviceInStorage(
          withReg,
          getActiveICloudAccountId()
        );

        setInventory(withBase);

        if (recChanged || dedupeChanged || regChanged || baseChanged || (lsList.length === 0 && withBase.length > 0)) {
          try {
            localStorage.setItem('storage_inventory', JSON.stringify(withBase));
          } catch {
            // ignore quota error
          }
          void setHeavyItem('storage_inventory', withBase).catch(() => {});
        }
      } catch (e) {
        console.error('Error syncing Storage inventory in AppScreens:', e);
      }
    };

    void refreshInventoryFromStores();

    const handleInvSync = () => {
      void refreshInventoryFromStores();
    };
    window.addEventListener('storage_inventory_updated', handleInvSync);
    window.addEventListener(SHOPIT_ORDERS_UPDATED_EVENT, handleInvSync);
    return () => {
      cancelled = true;
      window.removeEventListener('storage_inventory_updated', handleInvSync);
      window.removeEventListener(SHOPIT_ORDERS_UPDATED_EVENT, handleInvSync);
    };
  }, [appId]);

  const [inventorySearch, setInventorySearch] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryLat, setDeliveryLat] = useState('6.5244');
  const [deliveryLng, setDeliveryLng] = useState('3.3792');
  const [deliveryItemId, setDeliveryItemId] = useState('');
  const [deliveryQty, setDeliveryQty] = useState('1');
  const [activeDeliveryState, setActiveDeliveryState] = useState<any | null>(null);

  const [userStorageNumber, setUserStorageNumber] = useState<string>(() => {
    return localStorage.getItem('storage_number_my_user') || '839201';
  });
  const [copiedStorageNum, setCopiedStorageNum] = useState(false);
  const [storageActiveTab, setStorageActiveTab] = useState<'inventory' | 'transfer'>('inventory');

  const [transferRecipientNo, setTransferRecipientNo] = useState('');
  const [transferSelectedItemId, setTransferSelectedItemId] = useState('');
  const [transferQty, setTransferQty] = useState<number>(1);
  const [transferError, setTransferError] = useState('');
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferSuccess, setTransferSuccess] = useState('');

  useEffect(() => {
    const initStorageNum = async () => {
      try {
        const uid = auth.currentUser?.uid || localStorage.getItem('imessage_device_uid') || 'uid_user_default';
        const num = await getOrGenerateStorageNumber(uid);
        setUserStorageNumber(num);
        localStorage.setItem('storage_number_my_user', num);
      } catch (err) {
        console.warn('Storage number initialization error handled:', err);
      }
    };
    initStorageNum();
  }, []);

  useEffect(() => {
    const handleInterval = () => {
      const saved = localStorage.getItem('storage_active_delivery');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.active) {
            setActiveDeliveryState(parsed);
            return;
          }
        } catch (e) {}
      }
      setActiveDeliveryState(null);
    };

    handleInterval();
    const timer = setInterval(handleInterval, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAddTrackSubmit = () => {
    if (!newTrackName.trim() || !newTrackArtist.trim() || !newTrackDurationVal.trim()) {
      alert("Please fill in all track fields!");
      return;
    }
    
    // Parse duration like "3:45"
    const parts = newTrackDurationVal.trim().split(":");
    let finalSeconds = 225;
    if (parts.length === 2) {
      const min = parseInt(parts[0], 10);
      const sec = parseInt(parts[1], 10);
      if (!isNaN(min) && !isNaN(sec)) {
        finalSeconds = min * 60 + sec;
      }
    } else {
      const single = parseInt(newTrackDurationVal.trim(), 10);
      if (!isNaN(single)) {
        finalSeconds = single;
      }
    }

    const newSong: Song = {
      id: 'song_' + Date.now(),
      title: newTrackName,
      artist: newTrackArtist,
      duration: finalSeconds,
      album: 'Custom Single',
      coverGradient: 'from-fuchsia-500 to-rose-600'
    };

    const updatedSongs = [...songs, newSong];
    setSongs(updatedSongs);
    localStorage.setItem('ios_songs', JSON.stringify(updatedSongs));
    
    addLog(`Music: Added new track "${newTrackName}" by ${newTrackArtist}`);
    onTriggerNotification("Music Player", `Song "${newTrackName}" added to offline catalog.`);
    
    setNewTrackName('');
    setNewTrackArtist('');
    setNewTrackDurationVal('3:45');
    setIsMusicAdminOpen(false);
  };

  // ==========================================
  // PHONE APP STATES & LOGIC
  // ==========================================
  const [phoneActiveTab, setPhoneActiveTab] = useState<'favorites' | 'recents' | 'contacts' | 'keypad' | 'voicemail'>(() => {
    return (localStorage.getItem('phone_active_tab') as any) || 'contacts';
  });

  useEffect(() => {
    localStorage.setItem('phone_active_tab', phoneActiveTab);
  }, [phoneActiveTab]);

  const [contacts, setContacts] = useState<any[]>(() => {
    const saved = localStorage.getItem('ios_contacts');
    if (saved) return JSON.parse(saved);
    return [
      { id: 'c_mom', firstName: 'Mom', lastName: '💖', phoneCountryCode: '+1', phoneNumber: '555-4309', avatarColor: 'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)', starred: true },
      { id: 'c_sarah', firstName: 'Sarah', lastName: 'Jenkins', phoneCountryCode: '+1', phoneNumber: '(202) 225-6576', avatarColor: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)', starred: true },
      { id: 'c_vanessa', firstName: 'Vanessa', lastName: '', phoneCountryCode: '+1', phoneNumber: '(515) 281-5211', avatarColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
      { id: 'c_terry', firstName: 'Terry', lastName: '', phoneCountryCode: '+1', phoneNumber: '(202) 456-1111', avatarColor: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
      { id: 'c_abby', firstName: 'Abby', lastName: 'Example', phoneCountryCode: '+1', phoneNumber: '(319) 627-2145', avatarColor: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)' },
      { id: 'c_adele', firstName: 'Adele', lastName: 'Example', phoneCountryCode: '+1', phoneNumber: '(319) 456-2045', avatarColor: 'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)' },
      { id: 'c_andrew', firstName: 'Andrew', lastName: 'Example', phoneCountryCode: '+1', phoneNumber: '(641) 469-6220', avatarColor: 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' },
      { id: 'c_emily', firstName: 'Emily', lastName: 'Example', phoneCountryCode: '+1', phoneNumber: '1 (866) 837-3145', avatarColor: 'linear-gradient(135deg, #fdcbf1 0%, #e6dee9 100%)' },
      { id: 'c_barbara', firstName: 'Barbara', lastName: 'Example', phoneCountryCode: '+1', phoneNumber: '(202) 555-0199', avatarColor: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)' },
    ];
  });

  useEffect(() => {
    void setHeavyItem('ios_contacts', contacts).catch(() => {});
    try {
      localStorage.setItem('ios_contacts', JSON.stringify(contacts));
    } catch {
      // IndexedDB + Vault store the permanent contacts & photos
    }
  }, [contacts]);

  useEffect(() => {
    let cancelled = false;
    void getHeavyItem<any[]>('ios_contacts').then((stored) => {
      if (cancelled || !Array.isArray(stored) || stored.length === 0) return;
      setContacts((prev) => {
        const merged = [...prev];
        const byId = new Map(merged.map((c, idx) => [c.id, idx]));
        let changed = false;
        for (const item of stored) {
          if (!item || !item.id) continue;
          const existingIdx = byId.get(item.id);
          if (existingIdx === undefined) {
            merged.push(item);
            changed = true;
          } else if (!merged[existingIdx].photoUrl && item.photoUrl) {
            merged[existingIdx] = { ...merged[existingIdx], photoUrl: item.photoUrl };
            changed = true;
          }
        }
        return changed ? merged : prev;
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const [recents, setRecents] = useState<any[]>(() => {
    const saved = localStorage.getItem('ios_call_recents');
    return saved ? JSON.parse(saved) : []; // Starts empty: "Recents set to no recents yet"
  });

  useEffect(() => {
    localStorage.setItem('ios_call_recents', JSON.stringify(recents));
  }, [recents]);

  const [recentsSegment, setRecentsSegment] = useState<'all' | 'missed'>('all');
  const [phoneSearchQuery, setPhoneSearchQuery] = useState('');
  const [dialedDigits, setDialedDigits] = useState('');
  
  // New Contact screen declarations
  const [isAddingContact, setIsAddingContact] = useState(false);
  const [contactFormFirst, setContactFormFirst] = useState('');
  const [contactFormLast, setContactFormLast] = useState('');
  const [contactFormCompany, setContactFormCompany] = useState('');
  const [contactFormCountry, setContactFormCountry] = useState('+1');
  const [contactFormPhone, setContactFormPhone] = useState('');
  const [contactFormPhoto, setContactFormPhoto] = useState<string | null>(null);
  const [contactFormGradientIndex, setContactFormGradientIndex] = useState(0);

  const [selectedContactDetail, setSelectedContactDetail] = useState<any | null>(null);

  const [activeCall, setActiveCall] = useState<{
    nameOrNumber: string;
    phoneNumber: string;
    isConnected: boolean;
    durationSeconds: number;
    isMuted?: boolean;
    isSpeaker?: boolean;
  } | null>(null);

  // Connection and timing simulator
  useEffect(() => {
    if (!activeCall) return;
    
    let timer: NodeJS.Timeout;
    
    if (!activeCall.isConnected) {
      timer = setTimeout(() => {
        setActiveCall(prev => prev ? { ...prev, isConnected: true } : null);
        addLog(`Call active: Connected with ${activeCall.nameOrNumber}`);
      }, 1500);
    } else {
      timer = setInterval(() => {
        setActiveCall(prev => {
          if (!prev) return null;
          return { ...prev, durationSeconds: prev.durationSeconds + 1 };
        });
      }, 1000);
    }
    
    return () => {
      clearTimeout(timer);
      clearInterval(timer);
    };
  }, [activeCall === null, activeCall?.isConnected]);

  // APP STORE STATE
  const [storeSearch, setStoreSearch] = useState('');

  // SESSIONS & CLOCK MOCKS
  const [alarmHours, setAlarmHours] = useState('07');
  const [alarmMinutes, setAlarmMinutes] = useState('30');
  const [alarms, setAlarms] = useState([
    { id: '1', time: '07:30 AM', label: 'Morning Wakeup', enabled: true },
    { id: '2', time: '08:45 AM', label: 'Work Standup Call', enabled: false },
    { id: '3', time: '11:00 PM', label: 'Wind-down Sleep', enabled: true }
  ]);

  // SAFARI
  const [safariUrl, setSafariUrl] = useState('https://www.apple.com');
  const [safariHistory, setSafariHistory] = useState(['https://www.apple.com', 'https://ai.studio/build', 'https://github.com']);

  // SKILLS PROGRESSION STATE
  const [skills, setSkills] = useState<SkillProgress[]>(() => {
    const saved = localStorage.getItem('skillsProgressionData') || localStorage.getItem('user_skills');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return INITIAL_SKILLS;
  });
  const [selectedSkillForPayment, setSelectedSkillForPayment] = useState<SkillProgress | null>(null);
  const [skillPaymentBank, setSkillPaymentBank] = useState<'monipay' | 'polynational'>('polynational');
  const [activeCertificateSkill, setActiveCertificateSkill] = useState<SkillProgress | null>(null);

  useEffect(() => {
    let isMounted = true;
    const syncSkills = async () => {
      const dbSkills = (await getHeavyItem<SkillProgress[]>('skillsProgressionData')) ?? (await getHeavyItem<SkillProgress[]>('user_skills'));
      if (!isMounted) return;
      if (dbSkills && Array.isArray(dbSkills) && dbSkills.length === 6) {
        setSkills(prev => {
          if (JSON.stringify(prev) === JSON.stringify(dbSkills)) return prev;
          return dbSkills;
        });
      } else {
        await setHeavyItem('skillsProgressionData', INITIAL_SKILLS);
        await setHeavyItem('user_skills', INITIAL_SKILLS);
        localStorage.setItem('skillsProgressionData', JSON.stringify(INITIAL_SKILLS));
        localStorage.setItem('user_skills', JSON.stringify(INITIAL_SKILLS));
        setSkills(prev => {
          if (JSON.stringify(prev) === JSON.stringify(INITIAL_SKILLS)) return prev;
          return INITIAL_SKILLS;
        });
      }
    };
    syncSkills();

    const handleExternalSkillsUpdate = () => {
      if (!isMounted) return;
      const saved = localStorage.getItem('skillsProgressionData') || localStorage.getItem('user_skills');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setSkills(prev => {
            if (JSON.stringify(prev) === JSON.stringify(parsed)) return prev;
            return parsed;
          });
        } catch (e) {}
      }
    };
    window.addEventListener('skills_progression_updated', handleExternalSkillsUpdate);
    window.addEventListener('user_skills_updated', handleExternalSkillsUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('skills_progression_updated', handleExternalSkillsUpdate);
      window.removeEventListener('user_skills_updated', handleExternalSkillsUpdate);
    };
  }, []);

  // WALLET MOCKS
  const [cards, setCards] = useState([
    { id: 'card_gold', name: 'Gold Prime Card', type: 'Credit', balance: '$2,485.50', number: '•••• 1285', color: 'from-amber-600 to-amber-900' },
    { id: 'card_apple', name: ' Card', type: 'Titanium', balance: '$450.12', number: '•••• 9942', color: 'from-zinc-700 to-black' },
    { id: 'card_transit', name: 'Metro Yonkers Transit', type: 'Prepaid', balance: '$34.20', number: 'SmartPass', color: 'from-cyan-600 to-blue-800' }
  ]);

  // MAPS MOCK STATE
  const [mapsQuery, setMapsQuery] = useState('');
  const [pinLocation, setPinLocation] = useState<'Yonkers Pier' | 'AI Lab Studio' | null>(null);

  // SETTINGS COMPONENT STATE
  const [batteryHealthPercentage, setBatteryHealthPercentage] = useState(100);

  // RENDERING HELPERS FOR SELECTIVE APPS

  // 1. NOTES APP
  const renderNotesApp = () => {
    const handleSaveNote = () => {
      if (!noteTitle.trim()) return;
      const newNote: Note = {
        id: 'note_' + Date.now(),
        title: noteTitle,
        content: noteContent,
        updatedAt: systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setNotes([newNote, ...notes]);
      setNoteTitle('');
      setNoteContent('');
      setIsCreatingNote(false);
      setSelectedNote(newNote);
    };

    const handleDeleteNote = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setNotes(notes.filter(n => n.id !== id));
      if (selectedNote && selectedNote.id === id) {
        setSelectedNote(null);
      }
    };

    return (
      <div className="flex flex-col h-full bg-stone-50 text-stone-900 font-sans" id="notes_app_container">
        {/* Head Bar */}
        <div className="px-4 pb-4 pt-12 bg-amber-50/70 backdrop-blur-md border-b border-amber-100 flex justify-between items-center shrink-0">
          <h2 className="text-xl font-bold text-amber-900 flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Notes
          </h2>
          {!isCreatingNote && !selectedNote && (
            <button 
              id="notes_create_btn"
              onClick={() => setIsCreatingNote(true)}
              className="p-1 px-3 bg-amber-600 text-white rounded-full text-xs font-semibold hover:bg-amber-700 active:scale-95 transition-all flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> New Note
            </button>
          )}
        </div>

        {/* Content Box */}
        <div className="flex-1 overflow-y-auto p-3">
          {selectedNote ? (
            <div className="flex flex-col h-full animate-fadeIn" id="notes_viewer">
              <button 
                id="notes_back_btn"
                onClick={() => setSelectedNote(null)} 
                className="text-xs text-amber-700 font-medium mb-3 flex items-center gap-1 self-start hover:underline"
              >
                ← Back to List
              </button>
              <h3 className="text-lg font-bold text-stone-800 border-b pb-1 mb-2 leading-tight">{selectedNote.title}</h3>
              <p className="text-[10px] text-stone-400 mb-3 font-mono">Last edited: {selectedNote.updatedAt}</p>
              <p className="text-xs text-stone-600 leading-relaxed whitespace-pre-wrap flex-1 bg-white p-3 rounded-xl border border-stone-100 shadow-sm">
                {selectedNote.content}
              </p>
            </div>
          ) : isCreatingNote ? (
            <div className="flex flex-col h-full gap-3 animate-fadeIn" id="notes_creator">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-950">Compose Note</span>
                <button 
                  id="notes_cancel_btn"
                  onClick={() => setIsCreatingNote(false)} 
                  className="text-xs text-stone-400 hover:text-stone-600"
                >
                  Cancel
                </button>
              </div>
              <input 
                id="note_title_input"
                type="text" 
                placeholder="Title"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="w-full bg-white p-2 text-xs font-semibold rounded-lg border border-stone-200 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
              <textarea 
                id="note_content_textarea"
                placeholder="Start typing your ideas here..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={10}
                className="w-full flex-1 bg-white p-2.5 text-xs rounded-xl border border-stone-200 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none"
              />
              <button 
                id="note_save_btn"
                onClick={handleSaveNote}
                disabled={!noteTitle.trim()}
                className="w-full p-2.5 bg-amber-600 text-white font-semibold text-xs rounded-xl shadow-sm hover:bg-amber-700 disabled:opacity-50 active:scale-98 transition-all"
              >
                Save Note
              </button>
            </div>
          ) : (
            <div className="space-y-2" id="notes_list">
              {notes.length === 0 ? (
                <div className="text-center py-10 text-stone-400 text-xs">No notes found. Create some!</div>
              ) : (
                notes.map(note => (
                  <div 
                    id={`note_item_${note.id}`}
                    key={note.id}
                    onClick={() => setSelectedNote(note)}
                    className="p-3 bg-white rounded-xl border border-stone-100 shadow-xs hover:border-amber-200 cursor-pointer active:scale-98 transition-all flex justify-between items-start gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-stone-800 truncate mb-1">{note.title}</h4>
                      <p className="text-[10px] text-stone-500 truncate">{note.content}</p>
                      <span className="text-[9px] text-stone-400 block mt-2 font-mono">{note.updatedAt}</span>
                    </div>
                    <button 
                      id={`note_delete_${note.id}`}
                      onClick={(e) => handleDeleteNote(note.id, e)}
                      className="p-1 hover:bg-red-50 text-stone-300 hover:text-red-500 rounded"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  // 2. REMINDERS APP
  const renderRemindersApp = () => {
    const handleAddReminder = () => {
      if (!newReminderText.trim()) return;
      const newRem: Reminder = {
        id: 'rem_' + Date.now(),
        text: newReminderText,
        completed: false,
        category: reminderFilter === 'all' ? 'today' : reminderFilter,
        date: reminderFilter === 'today' ? 'Today' : undefined
      };
      setReminders([...reminders, newRem]);
      setNewReminderText('');
    };

    const toggleReminder = (id: string) => {
      setReminders(reminders.map(r => r.id === id ? { ...r, completed: !r.completed } : r));
    };

    const deleteReminder = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setReminders(reminders.filter(r => r.id !== id));
    };

    const filteredReminders = reminders.filter(r => {
      if (reminderFilter === 'all') return true;
      return r.category === reminderFilter;
    });

    return (
      <div className="flex flex-col h-full bg-white text-zinc-900 font-sans" id="reminders_app_container">
        {/* iOS Reminders Header */}
        <div className="px-4 pb-4 pt-12 bg-zinc-50 border-b border-zinc-100 shrink-0">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-xl font-bold text-blue-600">Reminders</h2>
            <span className="text-xs bg-zinc-200 text-zinc-700 px-2 py-0.5 rounded-full font-mono">
              {reminders.filter(r => !r.completed).length} incomplete
            </span>
          </div>

          {/* Quick Categories Bar */}
          <div className="grid grid-cols-4 gap-1.5 mt-2" id="reminders_filters">
            {(['all', 'today', 'scheduled', 'flagged'] as const).map(cat => (
              <button
                id={`reminder_filter_${cat}`}
                key={cat}
                onClick={() => setReminderFilter(cat)}
                className={`py-1.5 px-0.5 rounded-lg text-[10px] font-bold transition-all text-center ${
                  reminderFilter === cat 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                <span className="capitalize">{cat}</span>
                <span className="block text-[8px] font-mono opacity-80">
                  {reminders.filter(r => cat === 'all' || r.category === cat).length}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Input Add */}
        <div className="p-3 border-b border-zinc-50 flex gap-1.5 shrink-0 bg-zinc-50/50">
          <input 
            id="new_reminder_input"
            type="text" 
            placeholder="Add a new task..."
            value={newReminderText}
            onChange={(e) => setNewReminderText(e.target.value)}
            className="flex-1 bg-white p-2 text-xs rounded-xl border border-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
            onKeyDown={(e) => e.key === 'Enter' && handleAddReminder()}
          />
          <button 
            id="new_reminder_add_btn"
            onClick={handleAddReminder}
            className="p-2 bg-blue-600 text-white rounded-xl active:scale-95 hover:bg-blue-700 transition"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* List scroll */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filteredReminders.length === 0 ? (
            <div className="text-center py-8 text-zinc-300 text-xs">No tasks in this list</div>
          ) : (
            filteredReminders.map(rem => (
              <div 
                id={`reminder_item_${rem.id}`}
                key={rem.id}
                onClick={() => toggleReminder(rem.id)}
                className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between transition-all ${
                  rem.completed 
                    ? 'bg-zinc-50/70 border-zinc-100 text-zinc-400 line-through' 
                    : 'bg-white border-zinc-100 text-zinc-800 shadow-2xs hover:border-zinc-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {rem.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-300 hover:text-blue-500 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate leading-snug">{rem.text}</p>
                    {rem.date && <p className="text-[9px] text-zinc-400 font-mono mt-0.5">{rem.date}</p>}
                  </div>
                </div>
                <button 
                  id={`reminder_delete_${rem.id}`}
                  onClick={(e) => deleteReminder(rem.id, e)}
                  className="p-1 hover:bg-red-50 text-zinc-300 hover:text-red-500 rounded ml-2 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // 3. CALENDAR APP
  const renderCalendarApp = () => {
    const handleAddEvent = () => {
      if (!newEventTitle.trim()) return;
      const newEvt: CalendarEvent = {
        id: 'evt_' + Date.now(),
        title: newEventTitle,
        time: newEventTime,
        location: newEventLoc || undefined,
        day: calendarDay
      };
      setEvents([...events, newEvt]);
      setNewEventTitle('');
      setNewEventLoc('');
    };

    const deleteEvent = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setEvents(events.filter(ev => ev.id !== id));
    };

    const dailyEvents = events.filter(e => e.day === calendarDay);

    return (
      <div className="flex flex-col h-full bg-stone-50 text-stone-900 font-sans" id="calendar_app_container">
        {/* Month Selector Header */}
        <div className="px-4 pb-4 pt-12 bg-red-500 text-white shrink-0">
          <div className="flex justify-between items-center mb-1">
            <h3 className="text-[10px] font-bold tracking-widest uppercase">MAY 2026</h3>
            <span className="text-[10px] bg-red-600/70 py-0.5 px-2 rounded-full font-semibold">Monday</span>
          </div>
          <h2 className="text-xl font-black">Calendar</h2>
        </div>

        {/* Mini Calendar Row */}
        <div className="p-2 border-b border-stone-200 bg-white grid grid-cols-7 gap-1 shrink-0" id="calendar_days_selector">
          {[4, 5, 6, 7, 8, 9, 10].map(day => (
            <button
              id={`calendar_select_day_${day}`}
              key={day}
              onClick={() => setCalendarDay(day)}
              className={`p-1.5 rounded-lg flex flex-col items-center justify-center transition-all ${
                calendarDay === day 
                  ? 'bg-red-500 text-white font-bold' 
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <span className="text-[8px] opacity-75">
                {day === 4 ? 'Fri' : day === 5 ? 'Sat' : day === 6 ? 'Mon' : day === 7 ? 'Tue' : day === 8 ? 'Wed' : day === 9 ? 'Thu' : 'Fri'}
              </span>
              <span className="text-xs font-semibold">{day}</span>
            </button>
          ))}
        </div>

        {/* Add Event Form Overlay Panel */}
        <div className="bg-white p-3 border-b border-stone-200 space-y-2 shrink-0">
          <p className="text-[10px] font-bold text-stone-500 uppercase">Create event on Day {calendarDay}</p>
          <div className="grid grid-cols-1 gap-1.5">
            <input 
              id="new_event_title"
              type="text" 
              placeholder="Event Title..."
              value={newEventTitle}
              onChange={(e) => setNewEventTitle(e.target.value)}
              className="w-full bg-stone-50 p-1.5 text-xs rounded-lg border border-stone-200 focus:outline-none focus:ring-1 focus:ring-red-400"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <input 
                id="new_event_time"
                type="text" 
                placeholder="Time (e.g. 2:00 PM)"
                value={newEventTime}
                onChange={(e) => setNewEventTime(e.target.value)}
                className="bg-stone-50 p-1.5 text-xs rounded-lg border border-stone-200 focus:outline-none focus:ring-1 focus:ring-red-400"
              />
              <input 
                id="new_event_loc"
                type="text" 
                placeholder="Location (optional)"
                value={newEventLoc}
                onChange={(e) => setNewEventLoc(e.target.value)}
                className="bg-stone-50 p-1.5 text-xs rounded-lg border border-stone-200 focus:outline-none focus:ring-1 focus:ring-red-400"
              />
            </div>
            <button 
              id="new_event_add_btn"
              onClick={handleAddEvent}
              disabled={!newEventTitle.trim()}
              className="w-full py-1.5 bg-red-500 text-white text-xs font-bold rounded-lg shadow-xs hover:bg-red-600 disabled:opacity-50 active:scale-98 transition-all"
            >
              Add Event
            </button>
          </div>
        </div>

        {/* Events Schedule Scroll */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {dailyEvents.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-stone-300 text-xs">No events today</p>
              <p className="text-[10px] text-stone-400">Enjoy some relaxing free time!</p>
            </div>
          ) : (
            dailyEvents.map(evt => (
              <div 
                id={`evt_item_${evt.id}`}
                key={evt.id}
                className="p-3 bg-white border-l-4 border-red-500 rounded-xl border border-stone-100 flex justify-between items-start"
              >
                <div>
                  <h4 className="text-xs font-bold text-stone-800 leading-snug">{evt.title}</h4>
                  <p className="text-[10px] text-stone-500 font-mono mt-1">{evt.time}</p>
                  {evt.location && (
                    <p className="text-[9px] text-stone-400 flex items-center gap-0.5 mt-0.5">
                      <MapPin className="w-2.5 h-2.5 text-red-400" /> {evt.location}
                    </p>
                  )}
                </div>
                <button 
                  id={`evt_delete_${evt.id}`}
                  onClick={(e) => deleteEvent(evt.id, e)}
                  className="p-1 hover:bg-stone-100 text-stone-300 hover:text-red-500 rounded ml-2"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  // 4. MAIL APP
  const renderMailApp = () => {
    // Styling themes dynamic mappings
    const mTheme = {
      light: {
        bg: 'bg-zinc-50 text-zinc-900',
        card: 'bg-white border-zinc-200 shadow-xs text-zinc-900',
        header: 'bg-[#1A73E8] text-white',
        border: 'border-zinc-200',
        input: 'bg-zinc-100 border-zinc-300 text-zinc-900 placeholder-zinc-400 focus:bg-white',
        icon: 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800',
        textMuted: 'text-zinc-500',
        textPrimary: 'text-zinc-800 font-bold',
        pill: 'bg-sky-50 text-sky-700 border border-sky-200',
        accentBg: 'bg-[#1A73E8] hover:bg-blue-600 text-white',
        isDark: false
      },
      dark: {
        bg: 'bg-[#0F141C] text-zinc-100',
        card: 'bg-[#1C222E] border-zinc-850 text-zinc-100 shadow-xs',
        header: 'bg-[#151B26] text-zinc-100 border-b border-zinc-800',
        border: 'border-zinc-800',
        input: 'bg-[#0A0E14] border-zinc-800 text-zinc-200 placeholder-zinc-500 focus:bg-black',
        icon: 'text-zinc-400 hover:bg-zinc-800 hover:text-white',
        textMuted: 'text-zinc-400',
        textPrimary: 'text-white font-bold',
        pill: 'bg-indigo-950/40 text-indigo-400 border border-indigo-900/40',
        accentBg: 'bg-indigo-600 hover:bg-indigo-500 text-white',
        isDark: true
      },
      glass: {
        bg: 'bg-slate-950/85 backdrop-blur-md text-slate-100',
        card: 'bg-white/5 border-white/10 text-white backdrop-blur-xs',
        header: 'bg-[#0f172a]/60 border-b border-white/15 text-slate-200',
        border: 'border-white/10',
        input: 'bg-black/40 border-white/10 text-white placeholder-slate-500 focus:bg-black/60',
        icon: 'text-slate-300 hover:bg-white/10 hover:text-white',
        textMuted: 'text-slate-400',
        textPrimary: 'text-white font-semibold',
        pill: 'bg-white/10 text-slate-200 border border-white/10',
        accentBg: 'bg-sky-500/80 hover:bg-sky-500 text-white',
        isDark: true
      },
      slate: {
        bg: 'bg-[#0B132B] text-slate-200',
        card: 'bg-[#1C2541] border-[#3A506B]/30 text-slate-100',
        header: 'bg-[#1C2541] border-b border-[#3A506B]/20 text-slate-100',
        border: 'border-[#3A506B]/20',
        input: 'bg-[#0B132B] border-[#3A506B]/40 text-slate-100 placeholder-slate-500 focus:bg-black/35',
        icon: 'text-slate-300 hover:bg-[#3A506B]/30 hover:text-white',
        textMuted: 'text-[#5BC0BE]',
        textPrimary: 'text-slate-100',
        pill: 'bg-[#5BC0BE]/10 text-[#5BC0BE] border border-[#5BC0BE]/20',
        accentBg: 'bg-[#5BC0BE] hover:bg-[#3A808B] text-[#0B132B] font-extrabold',
        isDark: true
      }
    }[mailTheme as 'light' | 'dark' | 'glass' | 'slate'] || {
      bg: 'bg-[#0f141c] text-zinc-100',
      card: 'bg-[#1c222e] border-zinc-800 text-zinc-100',
      header: 'bg-[#151b26] text-zinc-100 border-b border-zinc-800',
      border: 'border-zinc-800',
      input: 'bg-[#0a0e14] border-zinc-800 text-white placeholder-zinc-500',
      icon: 'text-zinc-400 hover:bg-[#202736]',
      textMuted: 'text-zinc-400',
      textPrimary: 'text-white',
      pill: 'bg-indigo-950/40 text-indigo-400 border border-indigo-900/40',
      accentBg: 'bg-indigo-600 hover:bg-indigo-500 text-white',
      isDark: true
    };

    const handleReadMail = (mail: MailMessage) => {
      setSelectedMail(mail);
      setMails(mails.map(m => m.id === mail.id ? { ...m, read: true } : m));
    };

    const handleDeleteMail = (mailId: string) => {
      const updated = mails.filter(m => m.id !== mailId);
      setMails(updated);
      localStorage.setItem('ios_mails', JSON.stringify(updated));
      setSelectedMail(null);
      onTriggerNotification("Mail Deleted", "Selected email thread has been removed.");
    };

    const handleMarkUnread = (mailId: string) => {
      const updated = mails.map(m => m.id === mailId ? { ...m, read: false } : m);
      setMails(updated);
      localStorage.setItem('ios_mails', JSON.stringify(updated));
      setSelectedMail(null);
    };

    // Helper to calculate avatar visuals
    const getAvatarInfo = (m: MailMessage) => {
      const isMySent = m.isSent === true;
      const label = isMySent 
        ? `To: ${m.toName || m.toEmail || 'Recipient'}` 
        : m.sender;
      
      const emailText = isMySent ? m.toEmail : m.senderEmail;
      const cleanEmailStr = emailText ? ` • ${emailText}` : '';

      const threadCount = m.thread && m.thread.length > 0 ? ` ${m.thread.length + 1}` : '';
      const displayLabel = `${label}${threadCount}`;

      const initialChar = (isMySent 
        ? (m.toName || m.toEmail || 'T') 
        : m.sender)[0].toUpperCase();

      const photoUrl = isMySent ? m.senderPhoto : m.senderPhoto; // custom image url

      // Quick hash to get unique profile background color
      let hash = 0;
      const nameKey = isMySent ? (m.toName || m.toEmail || '') : m.sender;
      for (let i = 0; i < nameKey.length; i++) {
        hash = nameKey.charCodeAt(i) + ((hash << 5) - hash);
      }
      const colors = [
        'bg-rose-500 text-white', 'bg-emerald-600 text-white', 'bg-indigo-600 text-white', 
        'bg-orange-500 text-white', 'bg-amber-500 text-black', 'bg-violet-600 text-white', 
        'bg-sky-600 text-white', 'bg-teal-600 text-white', 'bg-fuchsia-600 text-white'
      ];
      const avatarBg = colors[Math.abs(hash) % colors.length];

      return { displayLabel, initialChar, photoUrl, avatarBg, hasName: isMySent ? !!m.toName : true, cleanEmailStr };
    };

    // Composing Mail Submit Handler
    const handleSendComposedMail = () => {
      if (!composeTo.trim()) {
        alert("Please specify a recipient email address!");
        return;
      }
      const previewText = composeBody.slice(0, 100) + (composeBody.length > 100 ? '...' : '');
      const timeNow = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      // Create new mail message
      const sentMail: MailMessage = {
        id: 'mail_sent_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9),
        sender: myName,
        senderEmail: myEmail,
        toName: composeToName.trim() || undefined,
        toEmail: composeTo.trim(),
        subject: composeSubject.trim() || 'No Subject',
        preview: previewText,
        body: composeBody,
        time: timeNow,
        read: true,
        isSent: true,
        senderPhoto: composeToProfile.trim() || undefined,
        attachments: composeAttachments.length > 0 ? composeAttachments : undefined,
        thread: []
      };

      const updated = [sentMail, ...mails];
      setMails(updated);
      localStorage.setItem('ios_mails', JSON.stringify(updated));

      // Reset compose fields
      setComposeTo('');
      setComposeToName('');
      setComposeToProfile('');
      setComposeSubject('');
      setComposeBody('');
      setComposeAttachments([]);
      setIsComposingMail(false);
      // Suppressed sent email notification as per user intent
    };

    // Simulated reply to myself action
    const handleTriggerSimulation = () => {
      // Save all Mail Options before closing Settings and returning to Inbox
      persistMailOptions(true);
      setIsMailSettingsOpen(false);
      setSelectedMail(null);
      setIsComposingMail(false);

      setTimeout(() => {
        const timeNow = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const previewText = simBody.slice(0, 100) + (simBody.length > 100 ? '...' : '');

        if (simTargetMailId === 'new') {
          // Fresh thread
          const simulatedMail: MailMessage = {
            id: 'mail_sim_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9),
            sender: simSenderName,
            senderEmail: simSenderEmail,
            senderPhoto: simSenderProfile.trim() || undefined,
            toName: myName,
            toEmail: myEmail,
            subject: simSubject || 'Important Response update',
            preview: previewText,
            body: simBody,
            time: timeNow,
            read: false,
            thread: []
          };

          setMails(prev => {
            const updated = [simulatedMail, ...prev];
            localStorage.setItem('ios_mails', JSON.stringify(updated));
            return updated;
          });
        } else {
          // Reply to existing thread
          const replyItem: MailMessageThreadItem = {
            id: 'r_sim_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9),
            senderName: simSenderName,
            senderEmail: simSenderEmail,
            senderPhoto: simSenderProfile.trim() || undefined,
            toName: myName,
            toEmail: myEmail,
            body: simBody,
            time: timeNow
          };

          setMails(prev => {
            const updated = prev.map(m => {
              if (m.id === simTargetMailId) {
                const existingThread = m.thread || [];
                return {
                  ...m,
                  thread: [...existingThread, replyItem],
                  read: false,
                  time: timeNow,
                  preview: previewText
                };
              }
              return m;
            });
            localStorage.setItem('ios_mails', JSON.stringify(updated));
            return updated;
          });
        }

        // Notification alert triggered when simulated mail arrives
        onTriggerNotification("Mail Notification", `${simSenderName} sent you a mail`);
      }, 8000);
    };

    // Handle Thread conversation quick reply
    const handleSubmitThreadReply = () => {
      if (!replyBody.trim() || !selectedMail) return;

      const timeNow = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newReplyItem: MailMessageThreadItem = {
        id: 'r_reply_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9),
        senderName: myName,
        senderEmail: myEmail,
        toName: selectedMail.isSent ? (selectedMail.toName || '') : selectedMail.sender,
        toEmail: selectedMail.isSent ? (selectedMail.toEmail || '') : (selectedMail.senderEmail || 'unknown@domain.com'),
        body: replyBody,
        time: timeNow,
        attachments: replyAttachments.length > 0 ? replyAttachments : undefined,
      };

      const updatedMails = mails.map(m => {
        if (m.id === selectedMail.id) {
          const currentThread = m.thread || [];
          const updatedMail = {
            ...m,
            thread: [...currentThread, newReplyItem],
            read: true,
            time: timeNow,
            preview: replyBody.slice(0, 100) + (replyBody.length > 100 ? '...' : '')
          };
          setSelectedMail(updatedMail);
          return updatedMail;
        }
        return m;
      });

      setMails(updatedMails);
      localStorage.setItem('ios_mails', JSON.stringify(updatedMails));
      setReplyBody('');
      setReplyAttachments([]);
      setIsConversationReplyOpen(false);
      onTriggerNotification("Reply Sent", "Your reply has been successfully added to the conversation.");
    };

    return (
      <div className={`flex flex-col h-full font-sans transition-colors relative ${mTheme.bg}`} id="mail_app_container">
        
        {/* =============== COMPOSE SCREEN OVERLAY (Image 2 format) =============== */}
        {isComposingMail && (
          <div className="absolute inset-0 bg-black/55 z-30 flex flex-col justify-end animate-sliceUp">
            <div className={`w-full h-[90%] rounded-t-3xl border-t flex flex-col ${mTheme.card} overflow-hidden`} id="compose_view_pane">
              {/* Header */}
              <div className="flex justify-between items-center p-3.5 border-b border-zinc-250 border-white/5 shrink-0">
                <button 
                  onClick={() => setIsComposingMail(false)}
                  className="text-xs font-bold text-sky-505 text-sky-500 hover:text-sky-600 transition"
                >
                  Cancel
                </button>
                <h3 className="text-xs font-black uppercase tracking-wider text-inherit">Compose</h3>
                <button 
                  onClick={handleSendComposedMail}
                  className="flex items-center gap-1 bg-sky-500 hover:bg-sky-600 text-white p-2 px-3 rounded-xl hover:scale-98 transition text-xs font-extrabold"
                >
                  <Send className="w-3 h-3 text-white" /> Send
                </button>
              </div>

              {/* Form Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-left">
                {/* From Field */}
                <div className="flex border-b pb-2 items-center gap-2 border-white/10">
                  <span className="text-zinc-500 text-xs w-14 font-medium">From</span>
                  <div className="flex-1 text-xs font-semibold flex items-center justify-between text-zinc-400">
                    <span>{myEmail}</span>
                    <span className="text-[10px] text-zinc-500 drop-shadow">▼</span>
                  </div>
                </div>

                {/* To Field */}
                <div className="flex border-b pb-2 items-center gap-2 border-white/10">
                  <span className="text-zinc-500 text-xs w-14 font-medium">To</span>
                  <input 
                    type="text" 
                    placeholder="Recipient email address"
                    value={composeTo}
                    onChange={(e) => setComposeTo(e.target.value)}
                    className="flex-1 bg-transparent text-xs focus:outline-hidden text-inherit border-none p-0 focus:ring-0"
                  />
                </div>

                {/* Recipient Name Field */}
                <div className="flex border-b pb-2 items-center gap-2 border-white/10">
                  <span className="text-zinc-500 text-[10.5px] w-14 font-medium">Name</span>
                  <input 
                    type="text" 
                    placeholder="Recipient Name (optional)"
                    value={composeToName}
                    onChange={(e) => setComposeToName(e.target.value)}
                    className="flex-1 bg-transparent text-xs focus:outline-hidden text-inherit border-none p-0 focus:ring-0"
                  />
                </div>

                {/* Recipient Profile URL Field */}
                <div className="flex border-b pb-2 items-center gap-2 border-white/10">
                  <span className="text-zinc-500 text-[10.5px] w-14 font-medium">Avatar</span>
                  <input 
                    type="text" 
                    placeholder="Profile URL or emoji (optional)"
                    value={composeToProfile}
                    onChange={(e) => setComposeToProfile(e.target.value)}
                    className="flex-1 bg-transparent text-xs focus:outline-hidden text-inherit border-none p-0 focus:ring-0"
                  />
                </div>

                {/* Subject Field */}
                <div className="flex border-b pb-2 items-center gap-2 border-white/10">
                  <span className="text-zinc-500 text-xs w-14 font-medium">Subject</span>
                  <input 
                    type="text" 
                    placeholder="Enter subject header..."
                    value={composeSubject}
                    onChange={(e) => setComposeSubject(e.target.value)}
                    className="flex-1 bg-transparent text-xs focus:outline-hidden text-inherit border-none p-0 focus:ring-0"
                  />
                </div>

                {/* Body Content Form Field */}
                <div className="flex flex-col pt-1 flex-1 min-h-[140px]">
                  <textarea 
                    placeholder="Compose email"
                    value={composeBody}
                    onChange={(e) => setComposeBody(e.target.value)}
                    className="w-full flex-grow bg-transparent text-xs focus:outline-hidden text-inherit border-none resize-none p-0 focus:ring-0 min-h-[130px] leading-relaxed"
                  />
                </div>

                {/* Real File Attachment (iPhone 18 Pro & Samsung Z Fold 8 only) */}
                {canShareRealFiles && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-400 text-[10.5px] font-bold cursor-pointer transition">
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Attach File from Device</span>
                      <input
                        type="file"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                          const list = Array.from(e.target.files || []) as File[];
                          if (list.length === 0) return;
                          e.target.value = '';
                          const metas: FileAttachmentMeta[] = [];
                          for (const f of list) {
                            const { meta } = await registerSessionFile(f, 'mail');
                            metas.push(meta);
                          }
                          setComposeAttachments((prev) => [...prev, ...metas]);
                        }}
                      />
                    </label>
                    {composeAttachments.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {composeAttachments.map((att) => (
                          <div
                            key={att.fileId}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[10px] max-w-full"
                          >
                            <FileText className="w-3 h-3 text-sky-400 shrink-0" />
                            <span className="truncate max-w-[140px]">{att.name}</span>
                            <span className="text-zinc-400 shrink-0">({formatFileSize(att.sizeBytes)})</span>
                            <button
                              type="button"
                              onClick={() =>
                                setComposeAttachments((prev) => prev.filter((x) => x.fileId !== att.fileId))
                              }
                              className="text-rose-400 hover:text-rose-300 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* =============== SETTINGS CONFIGURATION SCREEN OVERLAY =============== */}
        {isMailSettingsOpen && (
          <div className="absolute inset-0 bg-black/60 z-30 flex flex-col justify-end animate-sliceUp text-left">
            <div className={`w-full h-[92%] rounded-t-3xl border-t flex flex-col ${mTheme.card} overflow-hidden`} id="mail_settings_pane">
              {/* Header */}
              <div className="flex justify-between items-center p-3.5 border-b border-white/5 shrink-0">
                <span className="w-10"></span>
                <h3 className="text-xs font-black uppercase tracking-wider text-inherit">Mail Options</h3>
                <button 
                  onClick={() => {
                    persistMailOptions(true);
                    setIsMailSettingsOpen(false);
                  }}
                  className="text-xs font-extrabold text-sky-500 hover:text-sky-600 transition cursor-pointer"
                >
                  Close
                </button>
              </div>

              {/* Settings Form Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-left">
                {/* Profile Fields */}
                <div className="space-y-2.5 text-left">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-sky-500 text-left">My Identity Settings</h4>
                  
                  <div className="space-y-1 text-left">
                    <label className="text-[9px] font-bold text-zinc-400">My Display Name</label>
                    <input 
                      type="text"
                      value={myName}
                      onChange={(e) => setMyName(e.target.value)}
                      className={`w-full p-2 rounded-xl text-xs border ${mTheme.input}`}
                    />
                  </div>

                  <div className="space-y-1 text-left">
                    <label className="text-[9px] font-bold text-zinc-400">My Email Address</label>
                    <input 
                      type="text"
                      value={myEmail}
                      onChange={(e) => setMyEmail(e.target.value)}
                      className={`w-full p-2 rounded-xl text-xs border ${mTheme.input}`}
                    />
                  </div>
                </div>

                {/* Theme Selector */}
                <div className="space-y-2 text-left">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-sky-500">Interface Theme</h4>
                  <div className="grid grid-cols-4 gap-1.5">
                    {['light', 'dark', 'glass', 'slate'].map((thId) => (
                      <button
                        key={thId}
                        onClick={() => setMailTheme(thId)}
                        className={`py-1.5 rounded-lg text-[9px] font-black capitalize border transition flex items-center justify-center gap-1 cursor-pointer ${
                          mailTheme === thId 
                            ? 'bg-sky-500 border-sky-400 text-white font-black' 
                            : 'bg-zinc-805 bg-black/20 border-zinc-700/30 text-zinc-400 hover:bg-zinc-800/55'
                        }`}
                      >
                        {thId} {mailTheme === thId && <Check className="w-2.5 h-2.5" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Simulated Inbound Replying / Email to Myself */}
                <div className="bg-black/25 p-3 rounded-2xl border border-white/5 space-y-3 mt-1.5 text-left">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-[#F59E0B] flex items-center gap-1 leading-none text-left">
                    <span>⚡</span> <span>Simulate Reply To Myself</span>
                  </h4>
                  <p className="text-[8.5px] text-zinc-400 leading-snug text-left">
                    Schedule an incoming response. Takes you back to Gmail where a mail notification triggers after 8 seconds.
                  </p>

                  <div className="space-y-1 text-left">
                    <label className="text-[8.5px] font-bold text-zinc-400">Sender Name</label>
                    <input 
                      type="text"
                      placeholder="e.g. PV Jones"
                      value={simSenderName}
                      onChange={(e) => setSimSenderName(e.target.value)}
                      className={`w-full p-1.5 px-2.5 rounded-xl text-xs border ${mTheme.input}`}
                    />
                  </div>

                  <div className="space-y-1 text-left">
                    <label className="text-[8.5px] font-bold text-zinc-400">Sender Email</label>
                    <input 
                      type="text"
                      placeholder="e.g. mdickie@yahoo.com"
                      value={simSenderEmail}
                      onChange={(e) => setSimSenderEmail(e.target.value)}
                      className={`w-full p-1.5 px-2.5 rounded-xl text-xs border ${mTheme.input}`}
                    />
                  </div>

                  <div className="space-y-1 text-left">
                    <label className="text-[8.5px] font-bold text-zinc-400">Sender Photo URL / Emoji</label>
                    <input 
                      type="text"
                      placeholder="e.g. https://... or custom symbol"
                      value={simSenderProfile}
                      onChange={(e) => setSimSenderProfile(e.target.value)}
                      className={`w-full p-1.5 px-2.5 rounded-xl text-xs border ${mTheme.input}`}
                    />
                  </div>

                  <div className="space-y-1 text-left">
                    <label className="text-[8.5px] font-bold text-zinc-400">Reply Context Target Thread</label>
                    <select
                      value={simTargetMailId}
                      onChange={(e) => setSimTargetMailId(e.target.value)}
                      className="w-full p-2 rounded-xl text-xs bg-zinc-900 border border-zinc-700 text-white font-bold focus:outline-hidden"
                    >
                      <option value="new">[Fresh Conversation Thread]</option>
                      {mails.map(m => (
                        <option key={m.id} value={m.id}>
                          Reply Thread: "{m.subject.substring(0,25)}..."
                        </option>
                      ))}
                    </select>
                  </div>

                  {simTargetMailId === 'new' && (
                    <div className="space-y-1 text-left animate-fadeIn">
                      <label className="text-[8.5px] font-bold text-zinc-400">Custom Subject</label>
                      <input 
                        type="text"
                        placeholder="Subject Line"
                        value={simSubject}
                        onChange={(e) => setSimSubject(e.target.value)}
                        className={`w-full p-1.5 px-2.5 rounded-xl text-xs border ${mTheme.input}`}
                      />
                    </div>
                  )}

                  <div className="space-y-1 text-left">
                    <label className="text-[8.5px] font-bold text-zinc-400">Message Body Content</label>
                    <textarea 
                      placeholder="Type details in your response..."
                      rows={3}
                      value={simBody}
                      onChange={(e) => setSimBody(e.target.value)}
                      className={`w-full p-2 rounded-xl text-xs border ${mTheme.input} resize-none`}
                    />
                  </div>

                  <button
                    onClick={handleTriggerSimulation}
                    className="w-full py-2.5 bg-[#F59E0B] hover:bg-amber-600 text-black font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition shadow-md active:scale-98 cursor-pointer"
                  >
                    Simulate Inbound (8 Secs Hold)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =============== CONVERSATION DETAIL VIEW (Image 3 format) =============== */}
        {selectedMail ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden text-left" id="mail_conversation_box">
            {/* Image 3 styled action topbar */}
            <div className={`pt-12 pb-2 px-3 flex justify-between items-center bg-zinc-500/5 hover:bg-zinc-500/10 transition shrink-0 ${mTheme.border} border-b`}>
              <div className="flex items-center gap-2 text-left">
                <button 
                  onClick={() => setSelectedMail(null)}
                  className={`p-1.5 rounded-full ${mTheme.icon} transition`}
                  title="Back"
                >
                  <ChevronLeft className="w-5 h-5 text-inherit" />
                </button>
              </div>

              {/* Action bundle from Image 3 */}
              <div className="flex items-center gap-2">
                <button className={`p-1.5 rounded-full ${mTheme.icon} transition`} title="Gemini Magic">
                  <Sparkles className="w-4.5 h-4.5 text-sky-400" />
                </button>
                <button 
                  onClick={() => handleMarkUnread(selectedMail.id)}
                  className={`p-1.5 rounded-full ${mTheme.icon} transition`} 
                  title="Mark as Unread"
                >
                  <Mail className="w-4.5 h-4.5" />
                </button>
                <button 
                  onClick={() => handleDeleteMail(selectedMail.id)}
                  className={`p-1.5 rounded-full ${mTheme.icon} hover:text-red-500 transition`} 
                  title="Delete Thread"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
                {/* Mail button visible in Image 3 to reply to my own email */}
                <button 
                  onClick={() => {
                    setReplyBody('');
                    setIsConversationReplyOpen(true);
                  }}
                  className="p-1.5 rounded-full bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-400/20 transition flex items-center justify-center shrink-0 cursor-pointer"
                  title="Reply to own / this email thread"
                >
                  <Reply className="w-4.5 h-4.5 shrink-0" />
                </button>
                <button className={`p-1.5 rounded-full ${mTheme.icon} transition`}>
                  <MoreVertical className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Scrolling Conversation list */}
            <div className="flex-grow overflow-y-auto p-3.5 space-y-4 text-left" id="conversation_scroller">
              {/* Dynamic Subject & Badge */}
              <div className="flex justify-between items-start border-b border-white/5 pb-3">
                <div className="space-y-1.5 text-left">
                  <h3 className="text-base font-black tracking-tight leading-snug flex items-center flex-wrap gap-1.5 text-inherit">
                    <span>{selectedMail.subject}</span>
                    <span className="text-[8px] bg-indigo-600 text-white font-extrabold py-0.5 px-2 border border-indigo-400/20 rounded uppercase font-mono shadow-xs shrink-0">
                      Inbox
                    </span>
                  </h3>
                </div>
                <button className="text-amber-400 self-start p-1 bg-black/20 rounded-full cursor-pointer">
                  <Star className="w-4 h-4 fill-amber-400" />
                </button>
              </div>

              {/* Messages chain stacked vertically */}
              <div className="space-y-3">
                {/* 1. Original Message card */}
                <div className={`p-3 rounded-2xl border ${mTheme.card} relative text-left`}>
                  <div className="flex items-start gap-2.5">
                    {/* Visual Avatar */}
                    {(() => {
                      const av = getAvatarInfo(selectedMail);
                      return av.photoUrl && av.photoUrl.startsWith('http') ? (
                        <img 
                          src={av.photoUrl} 
                          alt={selectedMail.sender} 
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10" 
                        />
                      ) : (
                        <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-black text-xs select-none ${av.avatarBg}`}>
                          {av.photoUrl || av.initialChar}
                        </div>
                      );
                    })()}

                    {/* Meta Row */}
                    <div className="flex-grow min-w-0 text-left">
                      <div className="flex justify-between items-center gap-1">
                        <span className="text-xs font-black truncate text-inherit">{selectedMail.sender}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[8.5px] text-zinc-400 font-mono">{selectedMail.time}</span>
                          <button 
                            onClick={() => {
                              setReplyBody('');
                              setIsConversationReplyOpen(true);
                            }}
                            className="p-1 hover:bg-black/20 rounded cursor-pointer"
                          >
                            <Reply className="w-3.5 h-3.5 text-zinc-400 hover:text-sky-400" />
                          </button>
                          <button className="p-1 hover:bg-black/20 rounded">
                            <MoreVertical className="w-3.5 h-3.5 text-zinc-400" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[9px] text-zinc-500 leading-none mt-0.5 text-left">
                        to {selectedMail.toName || myName} <span className="text-[7.5px] scale-80">▼</span>
                      </p>
                    </div>
                  </div>

                  {/* Body Text with HTML support + copy buttons */}
                  {selectedMail.htmlBody ? (
                    <div
                      className="mt-3 text-left overflow-x-auto"
                      dangerouslySetInnerHTML={{ __html: selectedMail.htmlBody }}
                    />
                  ) : (
                    <EmailBodyWithCopyButtons content={selectedMail.body} />
                  )}

                  {/* Attachment Download Card (e.g. Polanco Purchase Agreement PDF) */}
                  {selectedMail.attachment && (
                    <div className="mt-4 pt-3 border-t border-white/10">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 mb-2">
                        Attachment (1)
                      </p>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!selectedMail.attachment) return;
                          try {
                            await triggerAgreementDownload(selectedMail.attachment);
                            setDownloadedAgreementId(selectedMail.id);
                            onTriggerNotification(
                              'Download Complete',
                              `Saved ${selectedMail.attachment.filename} to your device.`
                            );
                          } catch {
                            onTriggerNotification(
                              'Download Failed',
                              'Unable to initialize PDF generator. Check connection and try again.'
                            );
                          }
                        }}
                        className="w-full p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 flex items-center justify-between gap-2.5 transition cursor-pointer active:scale-[0.98]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 text-left">
                          <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold truncate">
                              {selectedMail.attachment.filename}
                            </p>
                            <p className="text-[9px] text-zinc-400">
                              PDF Document · Tap to download
                            </p>
                          </div>
                        </div>
                        <div className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-500 text-black text-[10px] font-black flex items-center gap-1">
                          {downloadedAgreementId === selectedMail.id ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3 h-3" />
                              <span>Download</span>
                            </>
                          )}
                        </div>
                      </button>
                    </div>
                  )}

                  {/* Ephemeral Real File Attachments (Open in Files app) */}
                  {selectedMail.attachments && selectedMail.attachments.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">
                        Files ({selectedMail.attachments.length})
                      </p>
                      {selectedMail.attachments.map((att) => (
                        <button
                          key={att.fileId}
                          type="button"
                          onClick={() => openFileInFilesApp(att)}
                          className="w-full p-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/25 flex items-center gap-2.5 text-left transition cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold truncate">{att.name}</p>
                            <p className="text-[9px] text-zinc-400">
                              {formatFileSize(att.sizeBytes)} · Tap to open in Files
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Map through subsequent replies */}
                {selectedMail.thread && selectedMail.thread.map((rep, idx) => {
                  const isUserSender = rep.senderEmail === myEmail;
                  const profileBg = isUserSender ? 'bg-sky-500 text-white' : 'bg-emerald-600 text-white';

                  return (
                    <div key={rep.id || idx} className={`p-3 rounded-2xl border ${mTheme.card} relative text-left`}>
                      <div className="flex items-start gap-2.5">
                        {/* Thread Member Avatar */}
                        {rep.senderPhoto && rep.senderPhoto.startsWith('http') ? (
                          <img 
                            src={rep.senderPhoto} 
                            alt={rep.senderName} 
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10" 
                          />
                        ) : (
                          <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-black text-xs ${profileBg}`}>
                            {rep.senderPhoto || rep.senderName[0].toUpperCase()}
                          </div>
                        )}

                        {/* Meta Row */}
                        <div className="flex-grow min-w-0 text-left">
                          <div className="flex justify-between items-center gap-1">
                            <span className="text-xs font-black truncate text-inherit">{rep.senderName}</span>
                            <div className="flex items-center gap-1.5 shrink-0 text-left">
                              <span className="text-[8.5px] text-zinc-400 font-mono">{rep.time}</span>
                              <button 
                                onClick={() => {
                                  setReplyBody('');
                                  setIsConversationReplyOpen(true);
                                }}
                                className="p-1 hover:bg-black/20 rounded cursor-pointer"
                              >
                                <Reply className="w-3.5 h-3.5 text-zinc-400 hover:text-sky-400" />
                              </button>
                              <button className="p-1 hover:bg-black/20 rounded">
                                <MoreVertical className="w-3 h-3 text-zinc-400" />
                              </button>
                            </div>
                          </div>
                          <p className="text-[9px] text-zinc-500 leading-none mt-0.5 text-left">
                            to {rep.toName || myName} <span className="text-[7.5px] scale-80">▼</span>
                          </p>
                        </div>
                      </div>

                      {/* Body Text with copy buttons */}
                      <EmailBodyWithCopyButtons content={rep.body} />
                      {rep.attachments && rep.attachments.length > 0 && (
                        <div className="mt-2.5 pt-2.5 border-t border-white/10 space-y-1.5">
                          {rep.attachments.map((att) => (
                            <button
                              key={att.fileId}
                              type="button"
                              onClick={() => openFileInFilesApp(att)}
                              className="w-full p-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/25 flex items-center gap-2 text-left transition cursor-pointer"
                            >
                              <FileText className="w-4 h-4 text-sky-400 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="text-[10.5px] font-bold truncate">{att.name}</p>
                                <p className="text-[8.5px] text-zinc-400">
                                  {formatFileSize(att.sizeBytes)} · Open in Files
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Spacer */}
              <div className="h-6"></div>
            </div>

            {/* Sticky pill action bar bottom (from Image 3) */}
            <div className={`p-3.5 bg-black/10 shrink-0 flex items-center justify-between border-t ${mTheme.border}`}>
              <div className="flex gap-2.5 w-full max-w-[270px] mx-auto">
                <button
                  onClick={() => {
                    setReplyBody('');
                    setIsConversationReplyOpen(true);
                  }}
                  className="flex-1 py-2 bg-sky-500/15 text-sky-450 text-sky-400 hover:bg-sky-500/25 border border-sky-400/20 font-black text-[10.5px] rounded-full inline-flex items-center justify-center gap-1 transition select-none cursor-pointer"
                >
                  <Reply className="w-3 h-3 text-sky-450 text-sky-400 shrink-0" /> Reply
                </button>
                <button
                  onClick={() => {
                    alert("Self routing / forwarding in sandbox setup.");
                  }}
                  className={`flex-1 py-1.5 px-3.5 border ${mTheme.border} text-inherit font-black text-[10.5px] rounded-full inline-flex items-center justify-center gap-1 transition hover:bg-white/10`}
                >
                  <Forward className="w-3 h-3 shrink-0" /> Forward
                </button>
                <button
                  onClick={() => {
                    alert("Fun context replies are accessible via Settings.");
                  }}
                  className={`w-9 h-9 rounded-full border ${mTheme.border} flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition shrink-0`}
                >
                  <Smile className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick reply composing bottom sheet drawer */}
            {isConversationReplyOpen && (
              <div className="absolute inset-0 bg-black/60 z-35 flex flex-col justify-end animate-sliceUp">
                <div className={`p-4 rounded-t-3xl border-t ${mTheme.card} flex flex-col max-h-[75%]`} id="inline_thread_reply_pane">
                  {/* Title Bar */}
                  <div className="flex justify-between items-center pb-3 border-b border-white/5 shrink-0">
                    <span className="text-[10px] font-black tracking-widest uppercase text-sky-400">
                      Draft In-Thread Reply
                    </span>
                    <button 
                      onClick={() => setIsConversationReplyOpen(false)}
                      className="text-xs font-extrabold text-[#EF4444]"
                    >
                      Dismiss
                    </button>
                  </div>

                  {/* Form fields review */}
                  <div className="py-2.5 space-y-1.5 border-b border-white/5 text-[9.5px] text-left text-zinc-400 shrink-0">
                    <p><strong>From:</strong> {myEmail}</p>
                    <p><strong>To:</strong> {selectedMail.isSent ? (selectedMail.toEmail || 'Recipient') : (selectedMail.senderEmail || selectedMail.sender)}</p>
                    <p><strong>Subject:</strong> Re: {selectedMail.subject}</p>
                  </div>

                  {/* Message body input */}
                  <div className="flex-grow py-3 flex flex-col min-h-[120px]">
                    <textarea
                      placeholder="Type details or requested info..."
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      className="w-full flex-grow bg-transparent text-xs focus:outline-hidden text-inherit border-none resize-none p-0 focus:ring-0 min-h-[110px] leading-relaxed"
                    />
                  </div>

                  {canShareRealFiles && (
                    <div className="pb-2.5 space-y-1.5 shrink-0">
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-400 text-[10px] font-bold cursor-pointer">
                        <Paperclip className="w-3 h-3" />
                        <span>Attach File</span>
                        <input
                          type="file"
                          multiple
                          className="hidden"
                          onChange={async (e) => {
                            const list = Array.from(e.target.files || []) as File[];
                            if (list.length === 0) return;
                            e.target.value = '';
                            const metas: FileAttachmentMeta[] = [];
                            for (const f of list) {
                              const { meta } = await registerSessionFile(f, 'mail');
                              metas.push(meta);
                            }
                            setReplyAttachments((prev) => [...prev, ...metas]);
                          }}
                        />
                      </label>
                      {replyAttachments.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {replyAttachments.map((att) => (
                            <span
                              key={att.fileId}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 text-[9px]"
                            >
                              <span className="truncate max-w-[110px]">{att.name}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyAttachments((prev) => prev.filter((x) => x.fileId !== att.fileId))
                                }
                                className="text-rose-400 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Submit buttons */}
                  <button
                    onClick={handleSubmitThreadReply}
                    className="w-full py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-[10.5px] uppercase tracking-wider rounded-xl transition cursor-pointer text-center flex items-center justify-center gap-1 shrink-0"
                  >
                    <Send className="w-3 h-3 text-white" /> Send Reply
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* =============== THE PRIMARY EMAIL LIST (Image 4 format) =============== */
          <div className="flex flex-col h-full overflow-hidden text-left" id="mail_list_view">
            {(() => {
              const visibleMails = isAndroid ? mails.filter(m => !isAppleWelcomeEmail(m)) : mails;
              return (
                <>
            {/* Header section with GMail config */}
            <div className={`px-4 pb-4 pt-12 bg-sky-500 text-white shrink-0 flex justify-between items-center ${mTheme.header}`}>
              <div className="text-left">
                <span className="text-[10px] tracking-wider uppercase font-black opacity-80 font-mono">
                  G-MAIL WORKSPACE
                </span>
                <h2 className="text-base font-black tracking-tight leading-none mt-1">
                  Inbox ({visibleMails.filter(m => !m.read).length})
                </h2>
              </div>

              {/* Config Cog & Compose Toolbar */}
              <div className="flex items-center gap-2.5">
                <button
                  id="mail_config_icon"
                  onClick={() => setIsMailSettingsOpen(true)}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 hover:scale-105 active:scale-95 transition cursor-pointer"
                  title="Configure email options"
                >
                  <Settings className="w-4 h-4 text-white" />
                </button>
                <span className="text-xxs bg-white/20 px-2.5 py-1 rounded-full font-bold">
                  {visibleMails.length} Items
                </span>
              </div>
            </div>

            {/* List box container */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2 select-none" id="mail_scrolling_box">
              {visibleMails.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500 select-none">
                  Inbox is empty. Customize dynamic replying inside Settings!
                </div>
              ) : (
                <div className="space-y-1.5" id="mail_item_container">
                  {visibleMails.map((mail, mailIdx) => {
                    const av = getAvatarInfo(mail);
                    return (
                      <div 
                        id={`mail_item_${mail.id}`}
                        key={`${mail.id}_${mailIdx}`}
                        onClick={() => handleReadMail(mail)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex gap-3 ${
                          !mail.read 
                            ? `${mTheme.card} border-l-4 border-l-sky-500 font-semibold ring-1 ring-sky-505/10` 
                            : `${mTheme.card} opacity-90 border-transparent hover:border-zinc-300`
                        }`}
                      >
                        {/* Circular Initials or Profile pic */}
                        <div className="shrink-0 flex items-center select-none">
                          {av.photoUrl && av.photoUrl.startsWith('http') ? (
                            <img 
                              src={av.photoUrl} 
                              alt="Avatar" 
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover border border-white/5 shadow-xs" 
                            />
                          ) : (
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-xs tracking-wider select-none ${av.avatarBg}`}>
                              {av.photoUrl || av.initialChar}
                            </div>
                          )}
                        </div>

                        {/* Content text block formatted matching Image 4 */}
                        <div className="flex-1 min-w-0 flex flex-col justify-between text-left">
                          <div className="flex justify-between items-start gap-1">
                            {/* To: MDickie or Sender Name */}
                            <p className="text-xs font-black truncate text-inherit leading-tight">
                              {av.displayLabel}
                            </p>
                            <span className="text-[8.5px] text-zinc-400 font-mono shrink-0 whitespace-nowrap pt-0.5">
                              {mail.time}
                            </span>
                          </div>

                          {/* Email Subject Line */}
                          <p className="text-[10.5px] text-inherit font-extrabold truncate leading-tight mt-0.5" style={{ opacity: mail.read ? 0.8 : 1 }}>
                            {mail.subject}
                          </p>

                          {/* Body snippet and unread dot or blue inbox badge */}
                          <div className="flex justify-between items-center gap-1.5 mt-0.5">
                            <p className="text-[10px] text-zinc-500 truncate leading-snug flex-1">
                              {mail.preview}
                            </p>
                            
                            {/* Blue Inbox Badge matching Image 4 */}
                            <div className="shrink-0 flex items-center gap-1.5 select-none">
                              {!mail.isSent && (
                                <span className="text-[7px] bg-[#1A73E8]/10 text-[#1A73E8] font-bold py-0.5 px-1.5 rounded font-mono uppercase">
                                  Inbox
                                </span>
                              )}
                              <Star className="w-3 h-3 text-zinc-450" />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
                </>
              );
            })()}

            {/* floating compose button pinned to bottom right */}
            <button
              id="mail_app_compose_fab"
              onClick={() => {
                setComposeTo('');
                setComposeToName('');
                setComposeToProfile('');
                setComposeSubject('');
                setComposeBody('');
                setIsComposingMail(true);
              }}
              className="absolute bottom-4 right-4 bg-sky-500 hover:bg-sky-600 active:scale-95 text-white flex items-center justify-center gap-1.5 shadow-xl hover:shadow-sky-500/25 transition p-3.5 px-5 rounded-full cursor-pointer z-20 font-black text-xs tracking-wide border border-sky-400/25 uppercase shrink-0"
            >
              <Edit2 className="w-3.5 h-3.5 text-white" /> Compose
            </button>
          </div>
        )}
      </div>
    );
  };

  // 5. APPS ON DOCK/MESSAGES
  const renderMessagesApp = () => {
    return (
      <IMessageApp 
        onTriggerNotification={onTriggerNotification} 
        addLog={addLog} 
      />
    );
  };

  // 6. PHOTO STREAM COMPONENT
  const renderPhotosApp = () => {
    const photoGradients = [
      'from-rose-400 to-indigo-500',
      'from-yellow-200 via-pink-400 to-indigo-400',
      'from-teal-300 via-emerald-400 to-cyan-500',
      'from-amber-200 to-red-500',
      'from-emerald-400 to-teal-800',
      'from-fuchsia-600 to-pink-500',
      'from-indigo-400 to-purple-800',
      'from-lime-300 to-emerald-500',
      'from-cyan-300 to-violet-500'
    ];
    const hasCustomWallpaper = isImageWallpaper(wallpaper);

    return (
      <div className="flex flex-col h-full bg-black text-white font-sans" id="photos_app_container">
        <div className="px-4 pb-4 pt-12 bg-zinc-900 border-b border-zinc-800 shrink-0 flex justify-between items-center gap-2">
          <div>
            <h2 className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-orange-300 via-green-300 to-blue-400">
              Photos
            </h2>
            <span className="text-[10px] text-zinc-400">Camera Roll · Custom Wallpapers</span>
          </div>

          <label
            htmlFor="photos_wallpaper_upload_input"
            className="px-3 py-2 min-h-[38px] rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 transition shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Wallpaper</span>
            <input
              id="photos_wallpaper_upload_input"
              type="file"
              accept="image/*"
              onChange={handleWallpaperFileChange}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {wallpaperUploadNotice && (
            <div
              id="photos_wallpaper_notice"
              className={`p-2.5 rounded-xl text-[11px] font-semibold border flex items-center justify-between gap-2 ${
                wallpaperUploadNotice.type === 'success'
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              }`}
            >
              <span>{wallpaperUploadNotice.msg}</span>
              <button
                type="button"
                onClick={() => setWallpaperUploadNotice(null)}
                className="text-current opacity-75 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Active Custom Wallpaper Banner */}
          {hasCustomWallpaper && (
            <div
              id="photos_active_wallpaper_card"
              className="p-3 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center gap-3"
            >
              <div
                className="w-12 h-16 rounded-xl border border-white/15 shrink-0"
                style={{
                  backgroundImage: wallpaper.startsWith('url(') ? wallpaper : `url("${wallpaper}")`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white">Active Custom Wallpaper</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">
                  Applied to Home Screen &amp; Lock Screen
                </p>
              </div>
              <button
                id="photos_reset_wallpaper_btn"
                type="button"
                onClick={() => {
                  applyWallpaperWithFoldPrompt(DEFAULT_WALLPAPER, 'Default Wallpaper');
                  addLog('Wallpaper: Restored default system gradient.');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[10px] font-semibold text-zinc-200 cursor-pointer shrink-0"
              >
                Reset
              </button>
            </div>
          )}

          {/* Uploaded Device Photos */}
          {uploadedPhotos.length > 0 && (
            <div className="space-y-2">
              <p className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider">
                Uploaded From Device ({uploadedPhotos.length})
              </p>
              <div className="grid grid-cols-3 gap-2" id="photos_uploaded_grid">
                {uploadedPhotos.map((photo) => {
                  const isCurrent = wallpaper === photo.dataUrl;
                  return (
                    <div
                      key={photo.id}
                      onClick={() => {
                        applyWallpaperWithFoldPrompt(photo.dataUrl, photo.name);
                      }}
                      className={`aspect-square rounded-xl overflow-hidden relative group cursor-pointer border-2 transition ${
                        isCurrent ? 'border-emerald-400' : 'border-zinc-800 hover:border-zinc-600'
                      }`}
                      title={`Tap to set "${photo.name}" as wallpaper`}
                    >
                      <img
                        src={photo.dataUrl}
                        alt={photo.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteUploadedPhoto(photo.id);
                        }}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition"
                        title="Delete photo"
                        aria-label={`Delete ${photo.name}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div className="absolute inset-x-0 bottom-0 bg-black/65 py-1 px-1.5 text-[8px] font-semibold text-white truncate">
                        {isCurrent ? 'Active Wallpaper' : 'Use as Wallpaper'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Netflix Canvas Blob Downloads (IndexedDB) */}
          {netflixPhotos.length > 0 && (
            <div className="space-y-2">
              <p className="text-red-400 text-[10px] uppercase font-bold tracking-wider">
                Netflix Downloads ({netflixPhotos.length})
              </p>
              <div className="grid grid-cols-3 gap-2" id="photos_netflix_downloads_grid">
                {netflixPhotos.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setPreviewPhoto({
                        title: item.title,
                        subtitle: `Netflix Download · ${item.category} · ${item.duration}`,
                        src: item.objectUrl,
                      })
                    }
                    className="aspect-[2/3] rounded-xl overflow-hidden relative group cursor-pointer border border-red-500/35 hover:border-red-400 transition"
                    title={item.title}
                  >
                    <img
                      src={item.objectUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-black/75 py-1 px-1.5 text-[8px] font-bold text-white truncate">
                      {item.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-wider mb-2">My iPhone 17 Spatial Frames</p>
            <div className="grid grid-cols-3 gap-2" id="photos_grid">
              {photoGradients.map((grad, i) => (
                <div 
                  id={`photo_gradient_item_${i}`}
                  key={i} 
                  className={`aspect-square bg-gradient-to-tr ${grad} rounded-xl shadow-xs transition transform hover:scale-102 hover:shadow-md cursor-pointer relative overflow-hidden group`}
                >
                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <span className="text-[8px] font-bold text-white font-mono">Frame {i + 1}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="text-center text-[10px] text-zinc-600 mt-4 font-mono">All captures optimized with A19 bionic ISP</p>
        </div>

        {previewPhoto && (
          <div className="absolute inset-0 z-50 bg-black/95 flex flex-col p-4 pt-12">
            <div className="flex items-center justify-between gap-2 pb-3 shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-black text-white truncate">{previewPhoto.title}</p>
                <p className="text-[10px] text-zinc-400 truncate">{previewPhoto.subtitle}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(null)}
                  className="w-8 h-8 rounded-full bg-zinc-800 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 flex items-center justify-center overflow-hidden rounded-2xl bg-zinc-950 border border-zinc-800">
              <img
                src={previewPhoto.src}
                alt={previewPhoto.title}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>
        )}
        {renderFoldWallpaperModal()}
      </div>
    );
  };

  // 7. CAMERA VIEWER
  const renderCameraApp = () => {
    return (
      <div className="flex flex-col h-full bg-black text-white font-mono select-none" id="camera_app_container">
        {/* Header Options */}
        <div className="px-3 pb-3 pt-12 bg-zinc-950 flex justify-between items-center text-[10px] font-bold tracking-widest shrink-0 text-zinc-300">
          <span className="text-amber-400">HDR</span>
          <span>SLO-MO</span>
          <span className="bg-zinc-800 px-1.5 py-0.5 rounded text-white font-mono">RAW MAX</span>
          <span>1.0X</span>
        </div>

        {/* Viewfinder simulation */}
        <div className="flex-1 bg-zinc-900 overflow-hidden relative flex flex-col justify-between p-4" id="camera_viewfinder">
          {/* Grid lines */}
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 border border-white/5 opacity-40">
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
            <div className="border border-white/5"></div>
          </div>

          <div className="flex justify-between items-start z-10">
            <span className="text-[10px] bg-black/40 backdrop-blur-md py-1 px-2.5 rounded-full text-white border border-white/10 flex items-center gap-1">
              <Video className="w-3 h-3 text-red-500 fill-red-500 animate-pulse" /> REC NOW
            </span>
            <span className="text-[9px] bg-black/50 py-1 px-2 rounded-full text-zinc-400">ISO 120 FPS 60</span>
          </div>

          {/* Absolute centered capture warning */}
          <div className="self-center text-center max-w-[80%] bg-black/60 p-3 rounded-2xl border border-white/10 backdrop-blur-md">
            <HardDrive className="w-6 h-6 text-zinc-400 mx-auto mb-1 flex items-center" />
            <p className="text-[10px] font-bold text-zinc-200 leading-tight">iPhone 17 Physical Lens Simulated</p>
            <p className="text-[8px] text-zinc-400 mt-0.5">Click the shutter below to record a high resolution focal frame</p>
          </div>

          <div className="flex justify-center gap-8 text-[9px] text-zinc-400 tracking-wider font-sans z-10 font-bold mb-1">
            <span>PHOTO</span>
            <span className="text-bright-yellow text-amber-500 uppercase">PORTRAIT</span>
            <span>VIDEO</span>
          </div>
        </div>

        {/* Camera Footer Trigger Controls */}
        <div className="p-3 bg-black flex justify-around items-center shrink-0">
          {/* Gallery Preview */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-rose-400 to-indigo-500 border border-white/20"></div>

          {/* Massive Shutter */}
          <button 
            id="camera_shutter_btn"
            onClick={() => alert('Photo captured successfully to camera roll (gradient preview)!')}
            className="w-12 h-12 rounded-full border-4 border-zinc-200 bg-white hover:bg-zinc-100 transition text-black active:scale-90"
          ></button>

          {/* Camera flip icon */}
          <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center hover:bg-zinc-700 transition cursor-pointer">
            <RefreshCw className="w-4 h-4 text-white" />
          </div>
        </div>
      </div>
    );
  };

  // 8. MUSIC PLAYER
  const renderMusicApp = () => {
    const activeSongSelected = activeSong || songs[0];

    const togglePlay = () => {
      setIsPlaying(!isPlaying);
    };

    const nextSong = () => {
      const idx = songs.findIndex(s => s.id === activeSongSelected.id);
      const nextIdx = (idx + 1) % songs.length;
      setActiveSong(songs[nextIdx]);
      setPlaybackSeconds(0);
    };

    const prevSong = () => {
      const idx = songs.findIndex(s => s.id === activeSongSelected.id);
      const prevIdx = idx === 0 ? songs.length - 1 : idx - 1;
      setActiveSong(songs[prevIdx]);
      setPlaybackSeconds(0);
    };

    const formatSeconds = (sec: number) => {
      const mins = Math.floor(sec / 60);
      const rem = sec % 60;
      return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
    };

    return (
      <div className="flex flex-col h-full bg-zinc-900 text-white font-sans" id="music_app_container">
        {/* Top Header */}
        <div className="px-4 pb-4 pt-12 bg-zinc-950/60 border-b border-zinc-800 flex justify-between items-center shrink-0">
          <h2 className="text-md font-bold flex items-center gap-1.5 text-zinc-200">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span> Music Player
          </h2>
          <div className="flex items-center gap-1.5 select-none">
            <button 
              id="music_toggle_delete_mode_btn"
              onClick={() => {
                setIsMusicDeleteOpen(!isMusicDeleteOpen);
                setConfirmDeleteMusicId(null);
              }}
              className={`text-[9px] font-black py-1 px-2.5 rounded-lg active:scale-95 transition ${
                isMusicDeleteOpen ? "bg-red-650 text-white animate-pulse" : "bg-zinc-805 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 border border-zinc-700/50"
              }`}
            >
              {isMusicDeleteOpen ? "Done" : "Delete Track"}
            </button>
            <button 
              id="music_toggle_admin_btn"
              onClick={() => {
                setIsMusicAdminOpen(!isMusicAdminOpen);
                setIsMusicDeleteOpen(false);
              }}
              className="text-[9px] bg-rose-600 hover:bg-rose-700 text-white font-black py-1 px-2.5 rounded-lg active:scale-95 transition whitespace-nowrap"
            >
              {isMusicAdminOpen ? "Player" : "Add Track"}
            </button>
          </div>
        </div>

        {isMusicAdminOpen ? (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-start space-y-3.5 bg-zinc-900 text-left">
            <div className="text-center pb-2 border-b border-zinc-800">
              <h3 className="text-xs font-black uppercase text-rose-500 tracking-wider">Music Custom Board</h3>
              <p className="text-[8.5px] text-zinc-400">Add offline tracks into your system repository</p>
            </div>
            
            <div className="space-y-1">
              <label className="text-[9px] uppercase font-bold text-zinc-400 font-mono">Track/Song Name</label>
              <input 
                id="music_new_title_input"
                type="text"
                value={newTrackName}
                onChange={(e) => setNewTrackName(e.target.value)}
                placeholder="e.g. Neon Shadows"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-500 text-left"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] uppercase font-bold text-zinc-400 font-mono">Artist Name</label>
              <input 
                id="music_new_artist_input"
                type="text"
                value={newTrackArtist}
                onChange={(e) => setNewTrackArtist(e.target.value)}
                placeholder="e.g. Cyber Runner"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-500 text-left"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] uppercase font-bold text-zinc-400 font-mono">Duration (e.g. 3:45)</label>
              <input 
                id="music_new_duration_input"
                type="text"
                value={newTrackDurationVal}
                onChange={(e) => setNewTrackDurationVal(e.target.value)}
                placeholder="e.g. 3:45"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-500 text-left"
              />
            </div>

            <button 
              id="music_submit_track_btn"
              onClick={handleAddTrackSubmit}
              className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 rounded-xl text-xs font-bold text-white transition active:scale-95 shadow-lg shadow-rose-600/20 cursor-pointer"
            >
              Add Song to Playlist
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col justify-between">
            {/* Active Album view */}
            <div className="flex flex-col items-center py-2">
              <div className={`w-32 h-32 rounded-2xl bg-gradient-to-br ${activeSongSelected.coverGradient} shadow-xl relative overflow-hidden flex items-center justify-center transition-all duration-300 ${isPlaying ? 'scale-105 shadow-pink-500/10' : 'scale-95'}`}>
                <Radio className="w-10 h-10 text-white/50 animate-pulse" />
                {isPlaying && (
                  <div className="absolute inset-x-0 bottom-0 py-1 bg-black/40 backdrop-blur-md flex items-center justify-center gap-0.5">
                    <span className="w-1 h-3 bg-white rounded-full animate-bounce"></span>
                    <span className="w-1 h-4 bg-white rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1 h-2 bg-white rounded-full animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                )}
              </div>

              <div className="text-center mt-3 max-w-full">
                <h3 className="text-xs font-bold text-zinc-100 truncate">{activeSongSelected.title}</h3>
                <p className="text-[10px] text-zinc-400 truncate mt-0.5">{activeSongSelected.artist} — {activeSongSelected.album}</p>
              </div>
            </div>

          {/* Seek Progress bar */}
          <div className="space-y-1">
            <div className="h-1 bg-zinc-800 rounded-full w-full relative overflow-hidden">
              <div 
                id="music_progress_bar"
                className="bg-gradient-to-r from-rose-500 to-pink-500 h-full transition-all" 
                style={{ width: `${(playbackSeconds / activeSongSelected.duration) * 100}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[8px] font-mono text-zinc-500">
              <span>{formatSeconds(playbackSeconds)}</span>
              <span>{formatSeconds(activeSongSelected.duration)}</span>
            </div>
          </div>

          {/* Trigger Playback buttons */}
          <div className="flex justify-center items-center gap-6" id="music_controls">
            <button 
              id="music_prev_btn"
              onClick={prevSong}
              className="p-1.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition active:scale-90"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <button 
              id="music_toggle_play_btn"
              onClick={togglePlay}
              className="p-3 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition shadow-lg shadow-rose-500/20 active:scale-90"
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-white" /> : <Play className="w-6 h-6 fill-white ml-0.5" />}
            </button>
            <button 
              id="music_next_btn"
              onClick={nextSong}
              className="p-1.5 hover:bg-zinc-800 rounded-full text-zinc-400 hover:text-white transition active:scale-90"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>

          {/* Playlist choices */}
          <div className="mt-2 border-t border-zinc-800 pt-2 flex-1 overflow-y-auto">
            <p className="text-[8px] text-zinc-500 uppercase font-mono tracking-widest mb-1.5">Up Next</p>
            <div className="space-y-1" id="song_list">
              {songs.map(song => (
                <div 
                  id={`song_item_${song.id}`}
                  key={song.id}
                  onClick={() => {
                    if (isMusicDeleteOpen) return;
                    setActiveSong(song);
                    setPlaybackSeconds(0);
                    setIsPlaying(true);
                  }}
                  className={`p-2 rounded-xl text-left text-xs cursor-pointer hover:bg-zinc-800 flex justify-between items-center transition-all ${
                    activeSongSelected.id === song.id ? 'bg-zinc-800 text-rose-400 font-semibold' : 'text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1 text-left">
                    {/* Tiny delete confirmation control */}
                    {isMusicDeleteOpen && (
                      <div className="shrink-0 flex items-center gap-1 select-none">
                        {confirmDeleteMusicId === song.id ? (
                          <div className="flex items-center gap-1">
                            <span 
                              onClick={(e) => {
                                e.stopPropagation();
                                const filteredSongs = songs.filter(s => s.id !== song.id);
                                setSongs(filteredSongs);
                                if (activeSongSelected.id === song.id && filteredSongs.length > 0) {
                                  setActiveSong(filteredSongs[0]);
                                }
                                setConfirmDeleteMusicId(null);
                                onTriggerNotification("Music Player", `Deleted track "${song.title}".`);
                              }}
                              className="text-[7.5px] bg-red-650 bg-red-600 text-white px-1.5 py-0.5 rounded font-black hover:bg-red-700 uppercase cursor-pointer shrink-0"
                            >
                              Del
                            </span>
                            <span 
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteMusicId(null);
                              }}
                              className="text-[7.5px] bg-zinc-700 text-zinc-300 px-1.5 py-0.5 rounded font-black hover:bg-zinc-650 uppercase cursor-pointer shrink-0"
                            >
                              No
                            </span>
                          </div>
                        ) : (
                          <span 
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteMusicId(song.id);
                            }}
                            className="w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center font-black text-[9px] hover:bg-red-650 cursor-pointer transition active:scale-80 select-none shrink-0"
                            title="Delete track"
                          >
                            ×
                          </span>
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium leading-none">{song.title}</p>
                      <p className="text-[8px] text-zinc-500 truncate mt-0.5">{song.artist}</p>
                    </div>
                  </div>
                  <span className="text-[8px] font-mono text-zinc-500 shrink-0">{formatSeconds(song.duration)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

  // 9. SAFARI SIMULATOR
  const renderSafariApp = () => {
    return (
      <SafariApp 
        systemTime={systemTime}
        onTriggerNotification={onTriggerNotification}
        addLog={addLog}
        setActiveApp={setActiveApp}
      />
    );
  };

  // 10. APP STORE APP
  const renderAppStoreApp = () => {
    const handleToggleInstall = (item: AppStoreItem) => {
      setStoreItems(storeItems.map(s => s.id === item.id ? { ...s, isInstalled: !s.isInstalled } : s));
    };

    const filteredItems = storeItems.filter(item => 
      item.name.toLowerCase().includes(storeSearch.toLowerCase()) || 
      item.category.toLowerCase().includes(storeSearch.toLowerCase())
    );

    return (
      <div className="flex flex-col h-full bg-white text-zinc-950 font-sans" id="appstore_app_container">
        {/* Store bold title heading */}
        <div className="px-4 pb-3 pt-12 border-b border-zinc-100 shrink-0 space-y-2.5">
          <div className="flex justify-between items-end">
            <div>
              <span className={`text-[10px] uppercase font-bold tracking-wide font-mono ${isAndroid ? 'text-emerald-600' : 'text-blue-500'}`}>
                {isAndroid
                  ? 'GOOGLE PLAY STORE'
                  : systemTime.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </span>
              <h2 className="text-xl font-bold tracking-tight">
                {appStoreTab === 'updates'
                  ? 'Updates'
                  : isAndroid
                    ? 'Play Store'
                    : 'Today'}
              </h2>
            </div>
            <span className="text-xs bg-zinc-100 p-1 rounded-full text-zinc-500">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            </span>
          </div>

          {/* Segmented Tabs: Today/For You vs Updates */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl">
            <button
              type="button"
              onClick={() => setAppStoreTab('today')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                appStoreTab === 'today'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              {isAndroid ? 'For You' : 'Today'}
            </button>
            <button
              type="button"
              onClick={() => setAppStoreTab('updates')}
              className={`py-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                appStoreTab === 'updates'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <CloudDownload className="w-3.5 h-3.5" />
              <span>Updates</span>
              {appStoreUpdatesCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-extrabold leading-tight">
                  {appStoreUpdatesCount}
                </span>
              )}
            </button>
          </div>

          {appStoreTab === 'today' && (
            <div className="bg-zinc-100 px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-zinc-200">
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input 
                id="app_store_search"
                type="text" 
                placeholder={isAndroid ? 'Search apps & games...' : 'Search Apps, Games, Developer kits...'}
                value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
                className="flex-1 bg-transparent border-none text-xs text-zinc-800 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Store Feed or App Updates View */}
        {appStoreTab === 'updates' ? (
          <AppStoreUpdatesView
            onTriggerNotification={onTriggerNotification}
            addLog={addLog}
            setActiveApp={setActiveApp}
          />
        ) : (
          <div className="flex-Grow overflow-y-auto p-3 space-y-3.5 flex-1">
            {filteredItems.map(item => (
              <div 
                id={`appstore_item_card_${item.id}`}
                key={item.id} 
                className="p-3.5 bg-zinc-50 rounded-2xl border border-zinc-100 shadow-2xs space-y-2.5 hover:border-blue-200 transition-all"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-10 h-10 rounded-xl ${item.iconColor} flex items-center justify-center font-bold text-xs shadow-xs`}>
                      {item.name[0]}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold leading-non-tight text-zinc-800">{item.name}</h4>
                      <p className="text-[9px] text-zinc-500 mt-0.5 leading-none">{item.category}</p>
                      <p className="text-[8px] text-amber-500 font-bold mt-1">★ {item.rating} • {item.downloads} DL</p>
                    </div>
                  </div>
                  <button 
                    id={`appstore_install_btn_${item.id}`}
                    onClick={() => handleToggleInstall(item)}
                    className={`px-3 py-1.5 rounded-full text-[9px] font-bold text-center transition-all shadow-xs active:scale-95 ${
                      item.isInstalled 
                        ? 'bg-zinc-200 text-zinc-600 hover:bg-zinc-300' 
                        : isAndroid
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {item.isInstalled ? 'OPEN' : isAndroid ? 'INSTALL' : 'GET'}
                  </button>
                </div>
                <p className="text-[10px] text-zinc-600 leading-normal bg-white p-2 rounded-xl border border-zinc-100">
                  {item.description}
                </p>
              </div>
            ))}
            <p className="text-center text-[9px] text-zinc-400 font-mono py-2">
              {isAndroid
                ? 'Verified & secured by Google Play Protect.'
                : 'Secure installations protected by Apple Gatekeeper.'}
            </p>
          </div>
        )}
      </div>
    );
  };

  // 11. MAPS APPLICATION
  const renderMapsApp = () => {
    return (
      <div className="flex flex-col h-full bg-slate-50 text-slate-800 font-sans" id="maps_app_container">
        {/* Simple Maps Search Bar */}
        <div className="px-3 pb-3 pt-12 bg-white/90 border-b border-slate-200 shadow-sm shrink-0 flex items-center gap-2">
          <div className="flex-1 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <input 
              id="maps_search_input"
              type="text" 
              placeholder="Search Places near Yonkers Pier..." 
              value={mapsQuery}
              onChange={(e) => setMapsQuery(e.target.value)}
              className="bg-transparent border-none focus:outline-none text-xs flex-1 text-slate-800"
            />
          </div>
          <button 
            id="maps_pin_btn"
            onClick={() => setPinLocation(pinLocation === 'Yonkers Pier' ? 'AI Lab Studio' : 'Yonkers Pier')}
            className="p-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition active:scale-95"
          >
            <Navigation className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Visual Map Canvas Grid Simulation */}
        <div className="flex-1 bg-sky-100 relative overflow-hidden flex items-center justify-center" id="maps_canvas_view">
          {/* Roads grid pattern simulation */}
          <div className="absolute inset-0 grid grid-cols-6 grid-rows-6 border-slate-300 opacity-25">
            {[...Array(36)].map((_, i) => (
              <div key={i} className="border border-slate-300"></div>
            ))}
          </div>

          {/* Yellow highways */}
          <div className="absolute h-4 bg-amber-200 border-y border-amber-300 w-full top-1/3 origin-center -rotate-12 flex justify-center items-center">
            <span className="text-[7px] text-amber-700 tracking-wider font-mono">Broadway Route 9</span>
          </div>
          <div className="absolute w-4 bg-amber-200 border-x border-amber-300 h-full left-2/3 origin-center rotate-45 flex items-center justify-center">
            <span className="text-[7px] text-amber-700 tracking-wider font-mono uppercase text-center">Sprain Pkwy</span>
          </div>

          {/* Blue Hudson River section */}
          <div className="absolute top-0 bottom-0 left-0 w-1/4 bg-blue-300 border-r border-blue-400/80 flex items-center justify-center">
            <span className="text-[9px] text-blue-700 -rotate-90 italic tracking-widest font-serif font-black">Hudson River</span>
          </div>

          {/* Maps Marker HUD Popup */}
          <div className="absolute z-10 bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-slate-200 shadow-xl max-w-[80%] text-center">
            <MapPin className="w-7 h-7 text-rose-500 fill-rose-500 mx-auto mb-1 animate-bounce" />
            <span className="text-xs font-bold block">{pinLocation || "Yonkers, New York"}</span>
            <p className="text-[9px] text-slate-500 mt-0.5 leading-tight">Coordinates: 40.9312° N, 73.8987° W</p>
            <p className="text-[8px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full inline-block font-semibold mt-1.5">GPS signal strong </p>
          </div>
        </div>
      </div>
    );
  };

  // 12. SKILLS APP & CAREER TRAINING ENGINE
  const renderSkillsApp = () => {
    const handlePaySkillTraining = async (skill: SkillProgress, paymentBank: 'monipay' | 'polynational') => {
      if (skill.paymentsMade >= 3) {
        alert("This skill is already 100% mastered!");
        return;
      }

      const nowMs = systemTime.getTime();
      if (skill.nextPaymentAvailableAt && nowMs < skill.nextPaymentAvailableAt) {
        alert("30-day lockout active! Please wait until the timer expires before paying for the next training month.");
        return;
      }

      const feeUSD = skill.monthlyFeeUSD;
      const feeNGN = feeUSD * 1000;
      const dateStr = systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const txId = 'tx_skill_' + Date.now();

      if (paymentBank === 'monipay') {
        const moniBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
        if (moniBal < feeNGN) {
          alert(`INSUFFICIENT FUNDS: Your MoniPay balance (₦${moniBal.toLocaleString()}) is below the required ₦${feeNGN.toLocaleString()} training fee.`);
          return;
        }

        // Deduct MoniPay
        const newBal = Math.max(0, moniBal - feeNGN);
        localStorage.setItem('monipay_balance', newBal.toString());

        // Receipt
        const txsStr = localStorage.getItem('monipay_transactions') || '[]';
        let txs: any[] = [];
        try { txs = JSON.parse(txsStr); } catch (e) {}
        txs.unshift({
          id: txId,
          type: 'outbound',
          title: `Skill Training Fee: ${skill.name}`,
          subtitle: `Month ${skill.paymentsMade + 1}/3 Training Fee`,
          amount: feeNGN,
          timeStr: dateStr,
          date: dateStr,
          status: 'completed',
          recipient: 'Skills Career Academy'
        });
        localStorage.setItem('monipay_transactions', JSON.stringify(txs));
        window.dispatchEvent(new Event('monipay_external_update'));
      } else {
        const walletsStr = localStorage.getItem('polynational_wallets');
        let wallets: Record<'usd' | 'eur' | 'gbp' | 'ngn', number> = { usd: 5000, eur: 4200, gbp: 3500, ngn: 1500000 };
        if (walletsStr) {
          try { wallets = JSON.parse(walletsStr); } catch (e) {}
        }

        if (wallets.usd < feeUSD) {
          alert(`INSUFFICIENT FUNDS: Your Polynational USD balance ($${wallets.usd.toLocaleString()}) is below the required $${feeUSD.toLocaleString()} training fee.`);
          return;
        }

        // Deduct Polynational
        wallets.usd = Math.max(0, wallets.usd - feeUSD);
        localStorage.setItem('polynational_wallets', JSON.stringify(wallets));
        localStorage.setItem('polynational_usd', wallets.usd.toString());

        // Receipt
        const txsStr = localStorage.getItem('polynational_transactions') || '[]';
        let txs: any[] = [];
        try { txs = JSON.parse(txsStr); } catch (e) {}
        txs.unshift({
          id: txId,
          type: 'Debit',
          source: 'Skill Training Fee',
          amount: feeUSD,
          currency: 'USD',
          timestamp: dateStr,
          title: `Skill Training Fee: ${skill.name} (Month ${skill.paymentsMade + 1}/3)`,
          status: 'Completed',
          recipient: 'Skills Career Academy'
        });
        localStorage.setItem('polynational_transactions', JSON.stringify(txs));
        window.dispatchEvent(new Event('polynational_external_update'));
      }

      // Update Skill Progress State
      const updatedPayments = skill.paymentsMade + 1;
      const isMastered = updatedPayments === 3;
      const nextLockout = isMastered ? null : nowMs + (30 * 24 * 60 * 60 * 1000); // 30 days in ms

      const updatedSkills = skills.map(s => {
        if (s.id === skill.id) {
          return {
            ...s,
            paymentsMade: updatedPayments,
            nextPaymentAvailableAt: nextLockout
          };
        }
        return s;
      });

      setSkills(updatedSkills);
      await setHeavyItem('skillsProgressionData', updatedSkills);
      await setHeavyItem('user_skills', updatedSkills);
      localStorage.setItem('skillsProgressionData', JSON.stringify(updatedSkills));
      localStorage.setItem('user_skills', JSON.stringify(updatedSkills));
      window.dispatchEvent(new Event('skills_progression_updated'));
      window.dispatchEvent(new Event('user_skills_updated'));
      setSelectedSkillForPayment(null);

      if (isMastered) {
        onTriggerNotification(
          "SKILL MASTERED! 🌟",
          `Congratulations! You have 100% mastered "${skill.name}". Special Career "${skill.careerTitle}" is now unlocked in the Jobs App!`
        );
        addLog(`Skills App: Mastered "${skill.name}" (3/3 payments completed). Special Career "${skill.careerTitle}" unlocked.`);
      } else {
        onTriggerNotification(
          "Training Fee Paid! 🎓",
          `Paid Month ${updatedPayments}/3 training fee for "${skill.name}". Next payment opens in 30 days.`
        );
        addLog(`Skills App: Paid Month ${updatedPayments}/3 training fee for "${skill.name}". 30-day lockout timer active.`);
      }
    };

    const masteredCount = skills.filter(s => s.paymentsMade >= 3).length;
    const inProgressCount = skills.filter(s => s.paymentsMade > 0 && s.paymentsMade < 3).length;

    return (
      <div className="flex flex-col h-full bg-slate-950 text-slate-100 font-sans relative" id="skills_app_container">
        {/* APP HEADER */}
        <div className="px-4 pb-4 pt-12 bg-gradient-to-r from-indigo-950 via-slate-900 to-violet-950 border-b border-indigo-500/20 shrink-0 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Award className="w-5 h-5 text-slate-950" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                Skills Academy
              </h2>
              <p className="text-[9px] text-amber-300 font-medium">Special Career Progression System</p>
            </div>
          </div>
          <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-slate-400 bg-slate-900 px-2 py-1 rounded-lg border border-slate-800">
            {masteredCount}/6 Mastered
          </span>
        </div>

        {/* MAIN SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* BANNER STATS */}
          <div className="bg-gradient-to-br from-indigo-900/40 via-violet-950/50 to-slate-900 p-3.5 rounded-2xl border border-indigo-500/30 shadow-lg relative overflow-hidden space-y-2">
            <div className="flex justify-between items-center relative z-10">
              <div>
                <span className="text-[9px] font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" /> Professional Certification
                </span>
                <p className="text-xs text-slate-200 font-bold mt-0.5">
                  Complete 3 Months of Training to Master Special Skills
                </p>
              </div>
              <div className="text-right">
                <span className="text-lg font-black text-amber-400">{masteredCount} / 6</span>
                <span className="text-[8px] text-slate-400 block uppercase font-mono">Mastered</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-indigo-500/20">
              <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-[9px] text-slate-400">Mastered Roles</span>
                <span className="text-xs font-black text-emerald-400">{masteredCount} Roles</span>
              </div>
              <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800 flex justify-between items-center">
                <span className="text-[9px] text-slate-400">In Training</span>
                <span className="text-xs font-black text-amber-400">{inProgressCount} Roles</span>
              </div>
            </div>
            <p className="text-[8px] text-slate-400 font-mono text-center">
              💾 Storage Key: <strong className="text-slate-200">skillsProgressionData</strong> (Isolated Memory)
            </p>
          </div>

          {/* 6 SKILLS GRID */}
          <div className="space-y-3">
            {skills.map(skill => {
              const isMastered = skill.paymentsMade >= 3;
              const nowMs = systemTime.getTime();
              const isLockout = skill.nextPaymentAvailableAt ? nowMs < skill.nextPaymentAvailableAt : false;

              const iconSymbol = 
                skill.id === 'skill_rapping' ? '🎤' :
                skill.id === 'skill_acting' ? '🎭' :
                skill.id === 'skill_fashion' ? '🎨' :
                skill.id === 'skill_sporting' ? '⚽' :
                skill.id === 'skill_gaming' ? '🎮' : '📱';

              return (
                <div 
                  key={skill.id}
                  className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3.5 space-y-3 hover:border-indigo-500/40 transition shadow-md"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg p-1 bg-slate-800 rounded-lg">{iconSymbol}</span>
                        <div>
                          <h4 className="text-xs font-black text-slate-100">{skill.name}</h4>
                          <span className="text-[9px] font-mono text-amber-400 font-bold block">
                            ${skill.monthlyFeeUSD.toLocaleString()} / mo (₦{(skill.monthlyFeeUSD * 1000).toLocaleString()})
                          </span>
                        </div>
                      </div>
                      <p className="text-[9px] text-slate-400 mt-1.5">
                        Target Career: <strong className="text-slate-200">{skill.careerTitle}</strong>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {isMastered ? (
                        <div className="flex flex-col items-end gap-1">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Mastered
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveCertificateSkill(skill)}
                            className="text-[8px] text-amber-300 underline font-bold hover:text-amber-200 cursor-pointer"
                          >
                            View Certificate 📜
                          </button>
                        </div>
                      ) : isLockout ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 text-[8.5px] font-black uppercase tracking-wider flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Month {skill.paymentsMade}/3
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400 border border-sky-500/40 text-[8.5px] font-black uppercase tracking-wider">
                          Ready Month {skill.paymentsMade + 1}/3
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3-SEGMENT PROGRESS BAR */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[8px] font-mono text-slate-400 uppercase font-bold">
                      <span>Training Cycle Status</span>
                      <span>{skill.paymentsMade} / 3 Months Completed</span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map(step => {
                        const isCompleted = skill.paymentsMade >= step;
                        const isCurrent = skill.paymentsMade === step - 1;

                        return (
                          <div 
                            key={step} 
                            className={`h-3 rounded-lg transition-all flex items-center justify-center text-[7.5px] font-mono font-black ${
                              isCompleted
                                ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-slate-950 shadow-sm'
                                : isCurrent
                                ? 'bg-amber-500/30 border border-amber-400/80 text-amber-300 animate-pulse'
                                : 'bg-slate-950 border border-slate-800 text-slate-600'
                            }`}
                          >
                            {isCompleted ? '✓ MONTH ' + step : isCurrent ? `M${step} NEXT` : `M${step}`}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* ACTION BUTTON & LOCKOUT TIMER */}
                  <div className="pt-1 flex flex-col items-center justify-between gap-2 border-t border-slate-800/80">
                    {isMastered ? (
                      <div className="w-full bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-2.5 text-left flex justify-between items-center">
                        <span className="text-[9px] font-extrabold text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 100% Mastered & Verified
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveCertificateSkill(skill)}
                          className="px-2.5 py-1 bg-amber-500 text-slate-950 font-black text-[9px] rounded-lg hover:bg-amber-400 transition cursor-pointer uppercase tracking-wider"
                        >
                          Certificate Badge
                        </button>
                      </div>
                    ) : isLockout ? (
                      <div className="w-full bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 text-left space-y-1">
                        <div className="flex justify-between items-center text-[9px] font-black text-amber-400">
                          <span className="flex items-center gap-1 uppercase tracking-wider">
                            <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" /> 30-Day Cooldown Lockout
                          </span>
                          <SkillLockoutTimerDisplay nextPaymentAvailableAt={skill.nextPaymentAvailableAt!} />
                        </div>
                        <p className="text-[8.5px] text-slate-300">
                          Month {skill.paymentsMade} training logged. The next payment window opens automatically when cooldown finishes.
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSkillForPayment(skill);
                          setSkillPaymentBank('polynational');
                        }}
                        className="w-full py-2 px-3 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-[10px] uppercase tracking-wider rounded-xl transition active:scale-95 shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Pay Month {skill.paymentsMade + 1}/3 Training Fee (${skill.monthlyFeeUSD.toLocaleString()})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* PAYMENT MODAL */}
        {selectedSkillForPayment && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 max-w-xs w-full space-y-3.5 shadow-2xl text-left">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                <h3 className="text-xs font-black text-slate-100 flex items-center gap-1.5 uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-amber-400" /> Pay Training Fee
                </h3>
                <button 
                  onClick={() => setSelectedSkillForPayment(null)}
                  className="text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1 text-xs text-slate-300">
                <p className="font-extrabold text-white text-sm">{selectedSkillForPayment.name}</p>
                <p className="text-[10px] text-slate-400">
                  Enrolling in <strong className="text-amber-400">Month {selectedSkillForPayment.paymentsMade + 1} of 3</strong> training module.
                </p>
              </div>

              {/* BANK SELECTION */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Select Account</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSkillPaymentBank('polynational')}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                      skillPaymentBank === 'polynational'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold block">Polynational USD</span>
                    <span className="text-[11px] font-black font-mono mt-0.5 block">${selectedSkillForPayment.monthlyFeeUSD.toLocaleString()}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSkillPaymentBank('monipay')}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                      skillPaymentBank === 'monipay'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className="text-[9px] font-extrabold block">MoniPay NGN</span>
                    <span className="text-[11px] font-black font-mono mt-0.5 block">₦{(selectedSkillForPayment.monthlyFeeUSD * 1000).toLocaleString()}</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSkillForPayment(null)}
                  className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handlePaySkillTraining(selectedSkillForPayment, skillPaymentBank)}
                  className="flex-1 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md active:scale-95"
                >
                  Confirm & Pay
                </button>
              </div>
            </div>
          </div>
        )}

        {/* OFFICIAL CERTIFICATE BADGE MODAL */}
        {activeCertificateSkill && (
          <div className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 border-2 border-amber-500/60 rounded-3xl p-5 max-w-xs w-full space-y-4 shadow-2xl text-center relative overflow-hidden">
              <button 
                onClick={() => setActiveCertificateSkill(null)}
                className="absolute top-3 right-3 text-slate-400 hover:text-white p-1 cursor-pointer z-10"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-300 via-amber-500 to-amber-600 mx-auto flex items-center justify-center shadow-lg shadow-amber-500/30 border-4 border-amber-200">
                <Award className="w-9 h-9 text-slate-950" />
              </div>

              <div className="space-y-1">
                <span className="text-[9px] font-mono font-bold tracking-widest text-amber-400 uppercase block">
                  Official Academy Certification
                </span>
                <h3 className="text-base font-black text-white uppercase tracking-wide">
                  Master Certification
                </h3>
              </div>

              <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-3 text-left space-y-2">
                <p className="text-[10px] text-slate-300 leading-relaxed">
                  This certifies that <strong className="text-amber-300 font-bold">Edward</strong> has successfully completed 3/3 months of intensive career training in <strong className="text-white font-black">{activeCertificateSkill.name}</strong>.
                </p>
                <div className="border-t border-slate-800 pt-2 flex justify-between items-center text-[8.5px] font-mono">
                  <span className="text-slate-400">Unlocked Role:</span>
                  <span className="font-extrabold text-emerald-400">{activeCertificateSkill.careerTitle}</span>
                </div>
                <div className="flex justify-between items-center text-[8.5px] font-mono">
                  <span className="text-slate-400">Serial No:</span>
                  <span className="text-slate-300">CERT-{activeCertificateSkill.id.toUpperCase()}-2026</span>
                </div>
                <div className="flex justify-between items-center text-[8.5px] font-mono">
                  <span className="text-slate-400">Status:</span>
                  <span className="text-amber-400 font-bold">Verified in Skills Database</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveCertificateSkill(null)}
                className="w-full py-2.5 bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl hover:from-amber-300 hover:to-amber-400 transition cursor-pointer shadow-lg"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // 13. SETTINGS APP
  const renderSettingsApp = () => {
    const handleSaveGiftCard = (e: React.FormEvent) => {
      e.preventDefault();
      setGcVaultNotice(null);

      const finalBrand = gcBrand === 'Other' ? (gcCustomBrand.trim() || 'Generic Gift Card') : gcBrand;
      const cleanCode = gcECode.trim().toUpperCase();
      const faceValue = parseFloat(gcAmount);

      if (!cleanCode) {
        setGcVaultNotice({ type: 'error', msg: 'Please enter a valid E-Code.' });
        return;
      }
      if (isNaN(faceValue) || faceValue <= 0) {
        setGcVaultNotice({ type: 'error', msg: 'Please enter a valid Face Value ($ USD).' });
        return;
      }

      // Read existing shopwithscrip_delivered_ecodes
      const existingStr = localStorage.getItem('shopwithscrip_delivered_ecodes') || '[]';
      let existingList: any[] = [];
      try { existingList = JSON.parse(existingStr); } catch (e) {}

      // Get current logged-in ShopWithScrip user if any
      let userEmail = 'external_import@giftcard.com';
      try {
        const swsUser = localStorage.getItem('shopwithscrip_active_user');
        if (swsUser) {
          const parsed = JSON.parse(swsUser);
          if (parsed.email) userEmail = parsed.email;
        }
      } catch (e) {}

      const newECode = {
        id: 'ext_gc_' + Date.now(),
        brand: finalBrand,
        amount: faceValue,
        code: cleanCode,
        pin: gcPin.trim() || '1234',
        deliveredAt: systemTime.toLocaleDateString() + ' ' + systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        accountEmail: userEmail,
        isExternal: true
      };

      // Prepend new item
      const updated = [newECode, ...existingList];
      localStorage.setItem('shopwithscrip_delivered_ecodes', JSON.stringify(updated));

      // Reset form fields
      setGcECode('');
      setGcAmount('');
      setGcPin('');
      setGcCustomBrand('');

      setGcVaultNotice({
        type: 'success',
        msg: `Gift Card saved! $${faceValue} ${finalBrand} (${cleanCode}) added to local storage. Ready to verify and sell on CardCosmic.`
      });

      onTriggerNotification("Gift Card Checker", `Saved $${faceValue} ${finalBrand} e-code into local storage vault.`);
      addLog(`Settings: Saved external ${finalBrand} e-code ($${faceValue}) to local storage vault.`);
      setGcVaultRefresh(prev => prev + 1);
    };

    const persistSecuritySettings = (
      nextFaceId: boolean,
      nextEnabled: boolean,
      nextType: PasscodeFormat,
      nextPin: string
    ) => {
      localStorage.setItem('faceIdEnabled', String(nextFaceId));
      localStorage.setItem('ios_face_id_enabled', String(nextFaceId));
      localStorage.setItem('ios_passcode_enabled', String(nextEnabled));
      localStorage.setItem('ios_passcode_type', nextType);
      localStorage.setItem('ios_passcode_pin', nextPin);
      localStorage.setItem(
        'ios_passcode_config',
        JSON.stringify({
          faceIdEnabled: nextFaceId,
          enabled: nextEnabled,
          type: nextType,
          pin: nextPin
        })
      );
      window.dispatchEvent(new Event('ios_security_updated'));
    };

    const handleSavePasscode = (e: React.FormEvent) => {
      e.preventDefault();
      setPasscodeFormNotice(null);
      const val = draftPasscodePin.trim();

      if (draftPasscodeType === '4-digit' && !/^\d{4}$/.test(val)) {
        setPasscodeFormNotice({ type: 'error', msg: 'Please enter an exact 4-digit numeric passcode.' });
        return;
      }
      if (draftPasscodeType === '6-digit' && !/^\d{6}$/.test(val)) {
        setPasscodeFormNotice({ type: 'error', msg: 'Please enter an exact 6-digit numeric passcode.' });
        return;
      }
      if (draftPasscodeType === 'custom-numeric' && !/^\d{1,32}$/.test(val)) {
        setPasscodeFormNotice({ type: 'error', msg: 'Please enter numeric digits only (at least 1 digit).' });
        return;
      }
      if (draftPasscodeType === 'custom-alphanumeric' && !/^[a-zA-Z0-9]{1,32}$/.test(val)) {
        setPasscodeFormNotice({ type: 'error', msg: 'Please enter letters and numbers only (no spaces or symbols).' });
        return;
      }

      setPasscodeEnabled(true);
      setPasscodeType(draftPasscodeType);
      setSavedPasscodePin(val);
      persistSecuritySettings(faceIdEnabled, true, draftPasscodeType, val);
      setDraftPasscodePin('');

      const labelMap: Record<PasscodeFormat, string> = {
        '4-digit': '4-Digit Numeric',
        '6-digit': '6-Digit Numeric',
        'custom-numeric': 'Custom Numeric',
        'custom-alphanumeric': 'Custom Alphanumeric'
      };
      setPasscodeFormNotice({
        type: 'success',
        msg: `${labelMap[draftPasscodeType]} passcode saved to device security.`
      });
      onTriggerNotification('Settings', `${labelMap[draftPasscodeType]} passcode updated.`);
      addLog(`Settings: Saved ${labelMap[draftPasscodeType]} passcode.`);
    };

    const formatPasscodeLabel = (t: PasscodeFormat) => {
      if (t === '4-digit') return '4-Digit Numeric';
      if (t === '6-digit') return '6-Digit Numeric';
      if (t === 'custom-numeric') return 'Custom Numeric';
      return 'Custom Alphanumeric';
    };

    if (isResetSettingsOpen) {
      return (
        <SettingsResetView
          onBack={() => setIsResetSettingsOpen(false)}
          onStartReset={(keptAppIds) => {
            setIsResetSettingsOpen(false);
            window.dispatchEvent(
              new CustomEvent('ios_trigger_device_reset', { detail: { keptAppIds } })
            );
          }}
        />
      );
    }

    if (isICloudSettingsOpen) {
      return (
        <SettingsICloudView
          onBack={() => setIsICloudSettingsOpen(false)}
          onAddICloudAccount={() => {
            setIsICloudSettingsOpen(false);
            window.dispatchEvent(new Event('ios_trigger_add_icloud'));
          }}
          onSwitchICloudAccount={(account) => {
            setIsICloudSettingsOpen(false);
            window.dispatchEvent(
              new CustomEvent('ios_trigger_switch_icloud', { detail: { account } })
            );
          }}
          onDeleteICloudAccount={(account) => {
            const isCurrent = getActiveICloudAccountId() === account.id;
            if (isCurrent) {
              setIsICloudSettingsOpen(false);
            }
            window.dispatchEvent(
              new CustomEvent('ios_trigger_delete_icloud', { detail: { account } })
            );
          }}
        />
      );
    }

    if (isHardwareUpgradeOpen) {
      return (
        <div className="flex flex-col h-full bg-zinc-100 text-zinc-900 font-sans" id="settings_hardware_upgrade_view">
          {/* Sub-screen Header */}
          <div className="px-3 pb-3.5 pt-12 bg-white/90 backdrop-blur-md border-b border-zinc-200 shrink-0 flex items-center justify-between select-none">
            <button
              id="settings_hardware_back_btn"
              type="button"
              onClick={() => setIsHardwareUpgradeOpen(false)}
              className="flex items-center gap-0.5 text-sky-600 font-semibold text-xs min-h-[44px] px-1 cursor-pointer active:opacity-70"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Settings</span>
            </button>
            <h2 className="text-sm font-bold tracking-tight text-zinc-900">Device Hardware</h2>
            <div className="w-14" />
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {/* Hero Hardware Status Card */}
            <div className="bg-gradient-to-br from-zinc-900 via-zinc-950 to-stone-900 text-white rounded-2xl p-4 border border-zinc-800 shadow-lg space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      isModernShell
                        ? 'bg-gradient-to-tr from-amber-500/30 to-stone-300/20 border border-amber-300/40 text-amber-300'
                        : 'bg-white/10 border border-white/15 text-zinc-300'
                    }`}
                  >
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                      Current Chassis
                    </p>
                    <h3 className="text-base font-extrabold tracking-tight text-white">
                      {deviceDisplayName === 'iPhone 17'
                        ? 'iPhone 17 Standard'
                        : deviceDisplayName}
                    </h3>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    isSamsungZFold8
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/30'
                      : isAndroid
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                        : isModernShell
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                          : 'bg-zinc-800 text-zinc-300 border border-zinc-700'
                  }`}
                >
                  {isSamsungZFold8 ? 'Samsung' : isAndroid ? 'Android' : isModernShell ? 'Active' : 'Base'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 text-left">
                <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
                  <p className="text-[9px] uppercase tracking-wider text-zinc-400 font-semibold">Color Finish</p>
                  <p className="text-xs font-bold text-white mt-0.5 flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full border border-white/25 inline-block shrink-0"
                      style={{
                        background:
                          PHONE_CHASSIS_COLOR_OPTIONS.find((c) => c.id === chassisColor)?.swatchStyle ||
                          '#52525b',
                      }}
                    />
                    <span className="truncate">{formatChassisColorLabel(chassisColor)}</span>
                  </p>
                </div>
                <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
                  <p className="text-[9px] uppercase tracking-wider text-zinc-400 font-semibold">Storage</p>
                  <p className="text-xs font-bold text-white mt-0.5 tabular-nums">
                    {deviceStorage}
                  </p>
                </div>
                <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
                  <p className="text-[9px] uppercase tracking-wider text-zinc-400 font-semibold">
                    {isSamsungZFold8 ? 'Form Factor' : isAndroid ? 'Display Style' : 'Dimensions'}
                  </p>
                  <p className="text-xs font-bold text-white mt-0.5 tabular-nums">
                    {isSamsungZFold8
                      ? foldUnfolded ? 'Unfolded Tablet' : `Folded · Screen ${foldActiveScreen}`
                      : isGenericAndroid
                        ? androidInterfaceType === 'punchhole'
                          ? 'Punch-Hole · Bezels'
                          : 'Waterdrop · Bezels'
                        : isIPhone18Pro
                          ? 'Curved Pro · A19'
                          : isIPhone17Air
                            ? 'Ultra-Thin 5.6 mm'
                            : isIPhone17Pro
                              ? '70.6 × 146.6 mm'
                              : isIPhone16Pro
                                ? '71.5 × 149.6 mm'
                                : isIPhone16Plus
                                  ? '77.8 × 160.9 mm'
                                  : isIPhone16
                                    ? '71.6 × 147.6 mm'
                                    : 'Standard Frame'}
                  </p>
                </div>
                <div className="bg-white/5 rounded-xl p-2.5 border border-white/10">
                  <p className="text-[9px] uppercase tracking-wider text-zinc-400 font-semibold">Battery</p>
                  <p className="text-xs font-bold text-white mt-0.5 tabular-nums">
                    {batterySpecs.capacityLabel}
                  </p>
                </div>
              </div>
            </div>

            {/* Upgrade Features Checklist */}
            <div className="bg-white rounded-2xl border border-zinc-200/70 p-3.5 space-y-2.5 shadow-xs text-left">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                {isSamsungZFold8
                  ? 'Samsung Z Fold 8 Hardware Details'
                  : isGenericAndroid
                    ? `${androidPhoneName} (Android) Hardware Details`
                    : `${formatDeviceModelLabel(deviceModel)} Hardware Details`}
              </p>
              {isSamsungZFold8 ? (
                <div className="space-y-2 text-xs text-zinc-700">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Foldable dual-screen Samsung chassis with center hinge, Unfold/Fold mode, and Multitask split-screen.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>4,800 mAh battery, dual-screen wallpaper controls, and Google Account (@gmail.com) sync.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Supports real file uploads in Mail, WhatsApp, Meta Business Suite, and Messenger with the Files viewer.</span>
                  </div>
                </div>
              ) : isGenericAndroid ? (
                <div className="space-y-2 text-xs text-zinc-700">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Big-bezel Android frame ({androidInterfaceType === 'punchhole' ? 'Center Punch-Hole' : 'Waterdrop V-Notch'}) with floating top notifications.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{androidBatteryMah.toLocaleString()} mAh power cell and rear {ANDROID_CAMERA_OPTIONS.find(c => c.id === androidCameraType)?.label || 'Camera'} module.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Face Unlock biometrics, Google Account (@gmail.com) sync, and Settings / Control Center mute control.</span>
                  </div>
                </div>
              ) : isIPhone18Pro ? (
                <div className="space-y-2 text-xs text-zinc-700">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>A19 chip, 5,200 mAh battery, curvier titanium frame, and smaller compact Dynamic Island that expands for alerts.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Ultra-sharp high-resolution screenshot capture pipeline and Action Button customization.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Supports real file uploads in Mail, WhatsApp, Meta Business Suite, and Messenger with the Files viewer.</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-xs text-zinc-700">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Precision titanium proportions with 19.5:9 slim-bezel display.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Elongated right-side Action &amp; Capture hardware button integrated into the chassis.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Unlocks Action Button Settings to map Screenshot, Screen Record, Flashlight, Mute, or any installed app.</span>
                  </div>
                </div>
              )}
            </div>

            {/* Hardware Notice & Action Button Shortcut */}
            <div className="space-y-2.5">
              <div className="p-3.5 rounded-2xl bg-zinc-200/70 border border-zinc-300/80 text-zinc-800 text-xs leading-relaxed text-left space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-zinc-900">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Running {deviceDisplayName} Hardware
                  </span>
                </div>
                <p className="text-[11px] text-zinc-600">
                  Hardware cannot be upgraded automatically. To switch to another phone, buy a new device in Shopit and activate it from Storage.
                </p>
              </div>
              {isModernShell && !isAndroid && (
                <button
                  id="settings_hardware_goto_action_btn"
                  type="button"
                  onClick={() => {
                    setIsHardwareUpgradeOpen(false);
                    setIsActionButtonSettingsOpen(true);
                  }}
                  className="w-full min-h-[46px] rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span>Configure Action Button</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (isActionButtonSettingsOpen && isModernShell && !isAndroid) {
      const installedApps = getInstalledSimulatorApps(storeItems);
      const searchNorm = actionAppSearch.trim().toLowerCase();
      const filteredApps = searchNorm
        ? installedApps.filter(
            (a) => a.name.toLowerCase().includes(searchNorm) || a.id.toLowerCase().includes(searchNorm)
          )
        : installedApps;

      const renderSystemIcon = (action: string) => {
        if (action === 'screenshot') return <Camera className="w-4 h-4" />;
        if (action === 'screen-record') return <Video className="w-4 h-4" />;
        if (action === 'flashlight') return <Flashlight className="w-4 h-4" />;
        return <BellOff className="w-4 h-4" />;
      };

      return (
        <div className="flex flex-col h-full bg-zinc-100 text-zinc-900 font-sans" id="settings_action_button_view">
          {/* Sub-screen Header */}
          <div className="px-3 pb-3.5 pt-12 bg-white/90 backdrop-blur-md border-b border-zinc-200 shrink-0 flex items-center justify-between select-none">
            <button
              id="settings_action_button_back_btn"
              type="button"
              onClick={() => setIsActionButtonSettingsOpen(false)}
              className="flex items-center gap-0.5 text-sky-600 font-semibold text-xs min-h-[44px] px-1 cursor-pointer active:opacity-70"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Settings</span>
            </button>
            <h2 className="text-sm font-bold tracking-tight text-zinc-900">Action Button</h2>
            <div className="w-14" />
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {/* Active Mapping Summary */}
            <div className="bg-gradient-to-r from-zinc-900 to-stone-900 text-white rounded-2xl p-3.5 border border-zinc-800 flex items-center justify-between gap-3">
              <div className="text-left min-w-0">
                <p className="text-[9.5px] font-bold uppercase tracking-widest text-amber-300">
                  Right-Side Capture / Action Button
                </p>
                <p className="text-sm font-extrabold truncate mt-0.5">
                  {formatActionButtonSummary(actionButtonConfig)}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-300/35 text-amber-200 text-[10px] font-bold shrink-0">
                Active
              </span>
            </div>

            {/* System Actions Section */}
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider ml-1">
                System Actions
              </p>
              <div className="bg-white rounded-2xl border border-zinc-200/70 overflow-hidden divide-y divide-zinc-100 shadow-xs">
                {SYSTEM_ACTION_OPTIONS.map((opt) => {
                  const isSelected =
                    actionButtonConfig.type === 'system' &&
                    actionButtonConfig.action === opt.action;
                  return (
                    <button
                      key={opt.action}
                      id={`action_btn_sys_${opt.action}`}
                      type="button"
                      onClick={() => {
                        updateActionButtonConfig({
                          type: 'system',
                          action: opt.action,
                          label: opt.label,
                        });
                        addLog(`Action Button assigned to ${opt.label}`);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px] text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-amber-500 text-white'
                              : 'bg-zinc-100 text-zinc-700'
                          }`}
                        >
                          {renderSystemIcon(opt.action)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-zinc-900 leading-tight">{opt.label}</p>
                          <p className="text-[10px] text-zinc-500 truncate mt-0.5">{opt.description}</p>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Installed Apps Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                  Open Installed App ({installedApps.length})
                </p>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="action_btn_app_search"
                  type="text"
                  value={actionAppSearch}
                  onChange={(e) => setActionAppSearch(e.target.value)}
                  placeholder="Filter installed apps..."
                  className="w-full bg-white border border-zinc-200 rounded-xl pl-8 pr-3 py-2 text-xs font-medium text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>

              <div
                id="action_btn_installed_apps_list"
                className="bg-white rounded-2xl border border-zinc-200/70 overflow-hidden divide-y divide-zinc-100 shadow-xs"
              >
                {filteredApps.length === 0 ? (
                  <p className="p-4 text-center text-xs text-zinc-400">No matching installed apps found.</p>
                ) : (
                  filteredApps.map((app) => {
                    const isSelected =
                      actionButtonConfig.type === 'app' && actionButtonConfig.appId === app.id;
                    return (
                      <button
                        key={app.id}
                        id={`action_btn_app_${app.id}`}
                        type="button"
                        onClick={() => {
                          updateActionButtonConfig({
                            type: 'app',
                            appId: app.id,
                            appName: app.name,
                          });
                          addLog(`Action Button assigned to open ${app.name}`);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[46px] text-left"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg ${app.color} flex items-center justify-center text-[10px] font-black shrink-0 border border-black/10`}
                          >
                            {app.name.slice(0, 1).toUpperCase()}
                          </div>
                          <span className="text-xs font-semibold text-zinc-900 truncate">{app.name}</span>
                        </div>
                        {isSelected && (
                          <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (isBatterySettingsOpen) {
      return (
        <div className="flex flex-col h-full bg-zinc-100 text-zinc-900 font-sans" id="settings_battery_view">
          {/* Sub-screen Header */}
          <div className="px-3 pb-3.5 pt-12 bg-white/90 backdrop-blur-md border-b border-zinc-200 shrink-0 flex items-center justify-between select-none">
            <button
              id="settings_battery_back_btn"
              type="button"
              onClick={() => setIsBatterySettingsOpen(false)}
              className="flex items-center gap-0.5 text-sky-600 font-semibold text-xs min-h-[44px] px-1 cursor-pointer active:opacity-70"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Settings</span>
            </button>
            <h2 className="text-sm font-bold tracking-tight text-zinc-900">Battery</h2>
            <div className="w-14" />
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {/* Battery Level & Charging Status Card */}
            <div className="bg-white rounded-2xl border border-zinc-200/70 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      battery.isCharging
                        ? 'bg-[#30D158]/15 text-[#22A947]'
                        : battery.lowPowerMode
                          ? 'bg-[#FFD60A]/20 text-amber-600'
                          : battery.batteryLevel <= 20
                            ? 'bg-rose-500/15 text-rose-600'
                            : 'bg-zinc-900/10 text-zinc-800'
                    }`}
                  >
                    <BatteryCharging className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-medium text-zinc-500">Current Charge</p>
                    <p className="text-2xl font-bold tracking-tight text-zinc-900 tabular-nums leading-tight">
                      {battery.batteryLevel}%
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span
                    className={`text-xs font-semibold ${
                      battery.isCharging
                        ? 'text-[#22A947]'
                        : battery.lowPowerMode
                          ? 'text-amber-600'
                          : battery.batteryLevel <= 20
                            ? 'text-rose-600'
                            : 'text-zinc-500'
                    }`}
                  >
                    {battery.isCharging
                      ? 'Charging'
                      : battery.lowPowerMode
                        ? 'Low Power Mode'
                        : battery.batteryLevel <= 20
                          ? 'Low Battery'
                          : 'On Battery'}
                  </span>
                  <p className="text-[10.5px] text-zinc-400 mt-0.5 tabular-nums">
                    {battery.isCharging
                      ? '+1% every 30s'
                      : battery.lowPowerMode
                        ? `-1% every ${batterySpecs.saverDrainMinutes}m`
                        : `-1% every ${batterySpecs.normalDrainMinutes}m`}
                  </p>
                </div>
              </div>

              {/* Active Device Battery Capacity Row */}
              <div className="flex items-center justify-between text-[11px] bg-zinc-50 rounded-xl px-3 py-2 border border-zinc-200/70">
                <span className="font-semibold text-zinc-600">
                  {formatDeviceModelLabel(deviceModel)} Capacity
                </span>
                <span className="font-bold text-zinc-900 tabular-nums">
                  {batterySpecs.capacityLabel}
                </span>
              </div>

              {/* Rounded Pill Charge Bar */}
              <div className="w-full h-3.5 bg-zinc-100 rounded-full p-0.5 border border-zinc-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    battery.isCharging
                      ? 'bg-[#30D158] shadow-[0_0_10px_rgba(48,209,88,0.55)]'
                      : battery.lowPowerMode
                        ? 'bg-[#FFD60A]'
                        : battery.batteryLevel <= 20
                          ? 'bg-[#FF3B30]'
                          : 'bg-zinc-900'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, battery.batteryLevel))}%` }}
                />
              </div>

              {/* Charge Phone / Unplug Action Button */}
              <button
                id="settings_charge_phone_btn"
                type="button"
                onClick={() => {
                  const nextCharging = !battery.isCharging;
                  setChargingState(nextCharging);
                  addLog(`Battery: ${nextCharging ? 'Plugged in charger cable' : 'Unplugged charger cable'}`);
                }}
                className={`w-full min-h-[46px] rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer ${
                  battery.isCharging
                    ? 'bg-zinc-900 hover:bg-zinc-800 text-white'
                    : 'bg-[#30D158] hover:bg-[#28BC4D] text-white shadow-sm'
                }`}
              >
                <Zap className={`w-4 h-4 ${battery.isCharging ? 'text-rose-400' : 'fill-white text-white'}`} />
                <span>{battery.isCharging ? 'Unplug / Stop Charging' : 'Charge Phone'}</span>
              </button>
            </div>

            {/* Low Power Mode Toggle Card */}
            <div className="bg-white rounded-2xl border border-zinc-200/70 p-3.5 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="text-left">
                  <h4 className="text-xs font-bold text-zinc-900">Low Power Mode</h4>
                  <p className="text-[10.5px] text-zinc-500 mt-0.5">
                    {battery.lowPowerMode
                      ? `50% screen brightness · -1% drain every ${batterySpecs.saverDrainMinutes}m`
                      : `Turns battery yellow and slows drain to every ${batterySpecs.saverDrainMinutes}m`}
                  </p>
                </div>
                <button
                  id="settings_toggle_low_power"
                  type="button"
                  role="switch"
                  aria-checked={battery.lowPowerMode}
                  onClick={() => {
                    const nextLpm = !battery.lowPowerMode;
                    setLowPowerMode(nextLpm);
                    addLog(`Battery: Low Power Mode ${nextLpm ? 'Enabled' : 'Disabled'}`);
                  }}
                  className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    battery.lowPowerMode ? 'bg-[#FFD60A]' : 'bg-zinc-300'
                  }`}
                >
                  <span
                    className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                      battery.lowPowerMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Charger Cable Color Picker Section */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">
                  Charger Cable Color
                </p>
                <span className="text-[11px] font-mono font-medium text-zinc-500 uppercase">
                  {battery.chargerCableColor}
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-zinc-200/70 p-3.5 space-y-3.5 shadow-xs">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  {CABLE_COLOR_PRESETS.map((preset) => {
                    const isSelected = battery.chargerCableColor.toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() => {
                          setChargerCableColor(preset.hex);
                          addLog(`Battery: Charger cable color set to ${preset.name}`);
                        }}
                        aria-label={`Select ${preset.name} cable color`}
                        title={preset.name}
                        className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                          isSelected
                            ? 'ring-2 ring-sky-500 ring-offset-2 border-zinc-400 scale-105'
                            : 'border-zinc-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      >
                        {isSelected && (
                          <Check
                            className={`w-4 h-4 stroke-[3] ${
                              preset.hex.toLowerCase() === '#f4f4f5' || preset.hex.toLowerCase() === '#fbbf24'
                                ? 'text-zinc-900'
                                : 'text-white'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-3">
                  <div className="text-left">
                    <p className="text-xs font-semibold text-zinc-900">Custom Cable Color</p>
                    <p className="text-[10.5px] text-zinc-500">Applies live to USB-C connector</p>
                  </div>
                  <label
                    htmlFor="settings_cable_color_input"
                    className="flex items-center gap-2 px-3 min-h-[44px] rounded-xl bg-zinc-50 border border-zinc-200 cursor-pointer hover:bg-zinc-100 transition"
                  >
                    <input
                      id="settings_cable_color_input"
                      type="color"
                      value={battery.chargerCableColor}
                      onChange={(e) => {
                        setChargerCableColor(e.target.value);
                      }}
                      className="w-7 h-7 rounded-lg border-0 bg-transparent p-0 cursor-pointer"
                    />
                    <span className="text-[11px] font-semibold text-zinc-700">Pick</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (isFaceIdPasscodeOpen) {
      return (
        <div className="flex flex-col h-full bg-zinc-100 text-zinc-900 font-sans" id="settings_faceid_passcode_view">
          {/* Sub-screen Header */}
          <div className="px-3 pb-3.5 pt-12 bg-white/90 backdrop-blur-md border-b border-zinc-200 shrink-0 flex items-center justify-between select-none">
            <button
              id="settings_faceid_back_btn"
              type="button"
              onClick={() => {
                setIsFaceIdPasscodeOpen(false);
                setPasscodeFormNotice(null);
              }}
              className="flex items-center gap-0.5 text-sky-600 font-semibold text-xs min-h-[36px] px-1 cursor-pointer active:opacity-70"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Settings</span>
            </button>
            <h2 className="text-sm font-bold tracking-tight text-zinc-900">
              {isAndroid ? 'Face Unlock & Passcode' : 'Face ID & Passcode'}
            </h2>
            <div className="w-14" />
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {/* Face ID / Face Unlock Toggle Section */}
            <div className="space-y-1.5">
              <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider ml-1">
                Biometric Authentication
              </p>
              <div className="bg-white rounded-2xl border border-zinc-200/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 8V6a2 2 0 0 1 2-2h2" />
                        <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                        <path d="M20 16v2a2 2 0 0 1-2 2h-2" />
                        <path d="M8 20H6a2 2 0 0 1-2-2v-2" />
                        <path d="M9 9v2" />
                        <path d="M15 9v2" />
                        <path d="M12 9v4l-1 1" />
                        <path d="M9 16a4 4 0 0 0 6 0" />
                      </svg>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-zinc-900">
                        {isAndroid ? `${deviceDisplayName} Face Unlock` : 'iPhone Unlock with Face ID'}
                      </h4>
                      <p className="text-[10px] text-zinc-500 mt-0.5">
                        {faceIdEnabled
                          ? isAndroid
                            ? 'Tap Face Unlock icon on Lock Screen (2s scan then swipe up)'
                            : 'Tap padlock on Lock Screen to scan Face ID'
                          : 'Disabled — Lock Screen falls back to Passcode'}
                      </p>
                    </div>
                  </div>
                  <button
                    id="settings_toggle_face_id_btn"
                    type="button"
                    role="switch"
                    aria-checked={faceIdEnabled}
                    onClick={() => {
                      const next = !faceIdEnabled;
                      setFaceIdEnabled(next);
                      persistSecuritySettings(next, passcodeEnabled, passcodeType, savedPasscodePin);
                      addLog(`Settings: Face ID Unlock ${next ? 'Enabled' : 'Disabled'}`);
                    }}
                    className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                      faceIdEnabled ? 'bg-emerald-500' : 'bg-zinc-300'
                    }`}
                  >
                    <span
                      className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                        faceIdEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {(isSamsungZFold8 || isGenericAndroid) && (
                <div
                  id="settings_fingerprint_card"
                  className="bg-white rounded-2xl border border-zinc-200/70 p-3.5 space-y-3"
                >
                  {isGenericAndroid && (
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-zinc-100">
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-zinc-900">
                          Side Fingerprint Hardware
                        </h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Manually update if this {deviceDisplayName} has a side power-button sensor
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 bg-zinc-100 p-0.5 rounded-lg border border-zinc-200/80">
                        <button
                          id="settings_android_side_fp_yes"
                          type="button"
                          onClick={() => {
                            updateAndroidHasSideFingerprint(true);
                            addLog(`Settings: ${deviceDisplayName} side fingerprint hardware set to Yes`);
                          }}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                            androidHasSideFingerprint
                              ? 'bg-emerald-500 text-white shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          Yes
                        </button>
                        <button
                          id="settings_android_side_fp_no"
                          type="button"
                          onClick={() => {
                            updateAndroidHasSideFingerprint(false);
                            if (fingerprintEnabled) {
                              updateFingerprintEnabled(false);
                            }
                            addLog(`Settings: ${deviceDisplayName} side fingerprint hardware set to No`);
                          }}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                            !androidHasSideFingerprint
                              ? 'bg-zinc-800 text-white shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          No
                        </button>
                      </div>
                    </div>
                  )}

                  {hasFingerprintHardware ? (
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 flex items-center justify-center shrink-0">
                          <Fingerprint className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-zinc-900">
                            {isSamsungZFold8
                              ? 'In-Display Fingerprint (Below Screen)'
                              : 'Side Fingerprint Sensor'}
                          </h4>
                          <p className="text-[10px] text-zinc-500 mt-0.5">
                            {fingerprintEnabled
                              ? isSamsungZFold8
                                ? 'Active — touch the sensor below the Lock Screen to unlock instantly (no animation)'
                                : 'Active — touch the side power button on Lock Screen to unlock instantly (no animation)'
                              : 'Off — enable manually to unlock instantly with a single touch'}
                          </p>
                        </div>
                      </div>
                      <button
                        id="settings_toggle_fingerprint_btn"
                        type="button"
                        role="switch"
                        aria-checked={fingerprintEnabled}
                        onClick={() => {
                          const next = !fingerprintEnabled;
                          updateFingerprintEnabled(next);
                          addLog(
                            `Settings: ${isSamsungZFold8 ? 'In-Display' : 'Side'} Fingerprint ${
                              next ? 'Activated' : 'Deactivated'
                            }`
                          );
                        }}
                        className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                          fingerprintEnabled ? 'bg-sky-500' : 'bg-zinc-300'
                        }`}
                      >
                        <span
                          className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                            fingerprintEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2.5 opacity-70">
                      <div className="w-9 h-9 rounded-xl bg-zinc-200 text-zinc-500 flex items-center justify-center shrink-0">
                        <Fingerprint className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-zinc-700">Side Fingerprint: Not on this device</h4>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Select Yes above to manually enable side fingerprint hardware.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Passcode Configuration Section */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider">
                  Passcode Configuration
                </p>
                <span className="text-[10px] font-semibold text-zinc-500">
                  {passcodeEnabled ? `Active · ${formatPasscodeLabel(passcodeType)}` : 'Off'}
                </span>
              </div>

              <form onSubmit={handleSavePasscode} className="bg-white rounded-2xl border border-zinc-200/70 p-3.5 space-y-3.5">
                {passcodeFormNotice && (
                  <div
                    id="settings_passcode_notice"
                    className={`p-2.5 rounded-xl text-[11px] font-semibold border ${
                      passcodeFormNotice.type === 'success'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {passcodeFormNotice.msg}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                    Passcode Format Options
                  </label>
                  <div className="grid grid-cols-1 gap-1.5" id="passcode_format_options">
                    {(
                      [
                        { id: '4-digit', title: '4-Digit Numeric Code', desc: 'Standard 4-digit PIN keypad' },
                        { id: '6-digit', title: '6-Digit Numeric Code', desc: 'Enhanced 6-digit PIN keypad' },
                        { id: 'custom-numeric', title: 'Custom Numeric Code', desc: 'Variable-length digits only' },
                        { id: 'custom-alphanumeric', title: 'Custom Alphanumeric Code', desc: 'Letters and numbers password' }
                      ] as const
                    ).map(opt => {
                      const active = draftPasscodeType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          id={`passcode_option_${opt.id}`}
                          type="button"
                          onClick={() => {
                            setDraftPasscodeType(opt.id);
                            setDraftPasscodePin('');
                            setPasscodeFormNotice(null);
                          }}
                          className={`w-full text-left px-3 py-2.5 rounded-xl border transition flex items-center justify-between cursor-pointer min-h-[44px] ${
                            active
                              ? 'bg-sky-50 border-sky-400 text-sky-950'
                              : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-bold leading-tight">{opt.title}</div>
                            <div className="text-[10px] text-zinc-500 mt-0.5">{opt.desc}</div>
                          </div>
                          {active && (
                            <span className="w-5 h-5 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* PIN / Passcode Input */}
                <div className="space-y-1.5 pt-1">
                  <label htmlFor="settings_passcode_pin_input" className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">
                    {passcodeEnabled ? 'Enter New Passcode' : 'Set Passcode'}
                  </label>
                  <div className="relative">
                    <input
                      id="settings_passcode_pin_input"
                      type={showDraftPasscode ? 'text' : 'password'}
                      inputMode={draftPasscodeType === 'custom-alphanumeric' ? 'text' : 'numeric'}
                      maxLength={draftPasscodeType === '4-digit' ? 4 : draftPasscodeType === '6-digit' ? 6 : 32}
                      value={draftPasscodePin}
                      onChange={(e) => {
                        let nextVal = e.target.value;
                        if (draftPasscodeType === 'custom-alphanumeric') {
                          nextVal = nextVal.replace(/[^a-zA-Z0-9]/g, '');
                        } else {
                          nextVal = nextVal.replace(/\D/g, '');
                        }
                        setDraftPasscodePin(nextVal);
                      }}
                      placeholder={
                        draftPasscodeType === '4-digit'
                          ? '4 digits (e.g. 2580)'
                          : draftPasscodeType === '6-digit'
                            ? '6 digits (e.g. 123456)'
                            : draftPasscodeType === 'custom-numeric'
                              ? 'Any length digits'
                              : 'Letters & numbers'
                      }
                      className="w-full bg-zinc-50 border border-zinc-300 rounded-xl px-3 py-2.5 pr-10 text-sm font-mono font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowDraftPasscode(prev => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-500 hover:text-zinc-800 cursor-pointer"
                      aria-label={showDraftPasscode ? 'Hide passcode' : 'Show passcode'}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    id="settings_save_passcode_btn"
                    type="submit"
                    className="w-full min-h-[44px] py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition active:scale-[0.98] cursor-pointer"
                  >
                    {passcodeEnabled ? 'Update & Save Passcode' : 'Turn Passcode On & Save'}
                  </button>

                  {passcodeEnabled && (
                    <button
                      id="settings_disable_passcode_btn"
                      type="button"
                      onClick={() => {
                        setPasscodeEnabled(false);
                        setSavedPasscodePin('');
                        persistSecuritySettings(faceIdEnabled, false, passcodeType, '');
                        setPasscodeFormNotice({ type: 'success', msg: 'Passcode lock turned off.' });
                        addLog('Settings: Passcode turned off.');
                      }}
                      className="w-full min-h-[44px] py-2.5 px-4 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold text-xs rounded-xl transition active:scale-[0.98] cursor-pointer"
                    >
                      Turn Passcode Off
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      );
    }

    if (!isAndroid) {
      return (
        <>
          <IPhoneSettingsView
            firstName={firstName}
            setFirstName={setFirstName}
            lastName={lastName}
            setLastName={setLastName}
            activeICloudProfile={activeICloudProfile}
            activeICloudAvatar={activeICloudAvatar}
            deviceModel={deviceModel}
            deviceDisplayName={deviceDisplayName}
            deviceName={deviceName}
            updateDeviceName={updateDeviceName}
            chassisColor={chassisColor}
            deviceStorage={deviceStorage}
            isModernShell={isModernShell}
            isIPhone18Pro={isIPhone18Pro}
            connectivity={connectivity}
            toggleConnectivity={toggleConnectivity}
            isDeviceMuted={isDeviceMuted}
            toggleDeviceMute={toggleDeviceMute}
            faceIdEnabled={faceIdEnabled}
            passcodeEnabled={passcodeEnabled}
            passcodeType={passcodeType}
            formatPasscodeLabel={formatPasscodeLabel}
            battery={battery}
            actionButtonConfig={actionButtonConfig}
            formatActionButtonSummary={formatActionButtonSummary}
            wallpaper={wallpaper}
            applyWallpaperWithFoldPrompt={applyWallpaperWithFoldPrompt}
            handleWallpaperFileChange={handleWallpaperFileChange}
            isImageWallpaper={isImageWallpaper}
            getWallpapersForDevice={getWallpapersForDevice}
            getWallpaperStyle={getWallpaperStyle}
            defaultWallpaper={DEFAULT_WALLPAPER}
            systemTime={systemTime}
            setSystemTime={setSystemTime}
            onChangeTime={onChangeTime}
            gcBrand={gcBrand}
            setGcBrand={setGcBrand}
            gcAmount={gcAmount}
            setGcAmount={setGcAmount}
            gcCustomBrand={gcCustomBrand}
            setGcCustomBrand={setGcCustomBrand}
            gcECode={gcECode}
            setGcECode={setGcECode}
            gcPin={gcPin}
            setGcPin={setGcPin}
            gcVaultNotice={gcVaultNotice}
            gcVaultRefresh={gcVaultRefresh}
            setGcVaultRefresh={setGcVaultRefresh}
            handleSaveGiftCard={handleSaveGiftCard}
            onOpenICloud={() => setIsICloudSettingsOpen(true)}
            onOpenFaceIdPasscode={() => {
              setDraftPasscodeType(passcodeType);
              setDraftPasscodePin('');
              setPasscodeFormNotice(null);
              setIsFaceIdPasscodeOpen(true);
            }}
            onOpenBattery={() => setIsBatterySettingsOpen(true)}
            onOpenHardware={() => setIsHardwareUpgradeOpen(true)}
            onOpenReset={() => setIsResetSettingsOpen(true)}
            onOpenActionButton={() => {
              setActionAppSearch('');
              setIsActionButtonSettingsOpen(true);
            }}
            onOpenPolancoAdmin={() => setIsPolancoAdminOpen(true)}
            onTriggerNotification={onTriggerNotification}
            addLog={addLog}
          />
          <PolancoAdminModal
            isOpen={isPolancoAdminOpen}
            onClose={() => setIsPolancoAdminOpen(false)}
            onTriggerNotification={onTriggerNotification}
            addLog={addLog}
          />
        </>
      );
    }

    return (
      <div className="flex flex-col h-full bg-zinc-100 text-zinc-900 font-sans" id="settings_app_container">
        {/* iOS style standard settings header */}
        <div className="px-4 pb-4 pt-12 bg-white/80 border-b border-zinc-200 shrink-0 select-none">
          <h2 className="text-xl font-bold tracking-tight">Settings</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {/* User Account Profile & iCloud Section */}
          <div className="p-3.5 bg-white rounded-2xl border border-zinc-200/50 space-y-3">
            <button
              id="settings_icloud_account_btn"
              type="button"
              onClick={() => setIsICloudSettingsOpen(true)}
              className="w-full flex items-center justify-between gap-2.5 text-left cursor-pointer active:opacity-80 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                {activeICloudAvatar ? (
                  <img
                    src={activeICloudAvatar}
                    alt=""
                    className="w-11 h-11 rounded-full object-cover border border-zinc-200 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#007AFF] to-[#00C37A] text-white flex items-center justify-center font-extrabold text-sm uppercase shrink-0">
                    {firstName[0] || 'E'}{lastName[0] || 'A'}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="text-xs font-black text-zinc-800 leading-none truncate">
                    {activeICloudProfile.icloudName || `${firstName} ${lastName}`.trim()}
                  </h4>
                  <p className="text-[9.5px] text-zinc-500 mt-1 leading-none truncate">
                    {activeICloudProfile.icloudEmail}
                  </p>
                  <p className="text-[8.5px] text-[#007AFF] mt-1 font-bold leading-none truncate">
                    {isAndroid ? 'Google Account (@gmail.com) & Switch Profile' : 'Apple Account, iCloud & Switch Profile'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
            </button>

            <div className="pt-2 border-t border-zinc-100 flex gap-2">
              <div className="flex-1 space-y-0.5">
                <label className="text-[7.5px] font-extrabold text-zinc-400 uppercase tracking-widest pl-1">First Name</label>
                <input 
                  id="profile_firstname_input"
                  type="text" 
                  value={firstName} 
                  onChange={(e) => {
                    const nextFirst = e.target.value;
                    setFirstName(nextFirst);
                    if (!isDeviceNameCustomized()) {
                      setDeviceName(formatDefaultDeviceName(nextFirst, deviceModel), false);
                    }
                    const updateEvent = new CustomEvent('monipay_profile_updated', {
                      detail: { firstName: nextFirst, lastName }
                    });
                    window.dispatchEvent(updateEvent);
                  }} 
                  placeholder="First Name"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-zinc-400"
                />
              </div>
              <div className="flex-1 space-y-0.5">
                <label className="text-[7.5px] font-extrabold text-zinc-400 uppercase tracking-widest pl-1">Last Name</label>
                <input 
                  id="profile_lastname_input"
                  type="text" 
                  value={lastName} 
                  onChange={(e) => {
                    setLastName(e.target.value);
                    const updateEvent = new CustomEvent('monipay_profile_updated', {
                      detail: { firstName, lastName: e.target.value }
                    });
                    window.dispatchEvent(updateEvent);
                  }} 
                  placeholder="Last Name"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-zinc-400"
                />
              </div>
            </div>
          </div>

          {/* CONNECTIVITY SETTINGS (Synced bidirectionally with Control Center & Status Bar) */}
          <div className="bg-white rounded-2xl border border-zinc-200/50 overflow-hidden shadow-xs divide-y divide-zinc-100" id="settings_connectivity_card">
            {/* Airplane Mode */}
            <div className="px-3.5 py-2.5 flex items-center justify-between min-h-[46px]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#FF9F0A] text-white flex items-center justify-center shrink-0">
                  <Plane className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-zinc-900">Airplane Mode</span>
              </div>
              <button
                id="settings_toggle_airplane"
                type="button"
                role="switch"
                aria-checked={connectivity.airplaneMode}
                onClick={() => toggleConnectivity('airplaneMode')}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  connectivity.airplaneMode ? 'bg-[#34C759]' : 'bg-zinc-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    connectivity.airplaneMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Wi-Fi */}
            <div className="px-3.5 py-2.5 flex items-center justify-between min-h-[46px]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#007AFF] text-white flex items-center justify-center shrink-0">
                  <Wifi className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-zinc-900 block leading-tight">Wi-Fi</span>
                  <span className="text-[10px] text-zinc-400 leading-none">
                    {connectivity.wifi ? 'Connected' : 'Off'}
                  </span>
                </div>
              </div>
              <button
                id="settings_toggle_wifi"
                type="button"
                role="switch"
                aria-checked={connectivity.wifi}
                onClick={() => toggleConnectivity('wifi')}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  connectivity.wifi ? 'bg-[#34C759]' : 'bg-zinc-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    connectivity.wifi ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Bluetooth */}
            <div className="px-3.5 py-2.5 flex items-center justify-between min-h-[46px]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#007AFF] text-white flex items-center justify-center shrink-0">
                  <Bluetooth className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-zinc-900 block leading-tight">Bluetooth</span>
                  <span className="text-[10px] text-zinc-400 leading-none">
                    {connectivity.bluetooth ? 'On' : 'Off'}
                  </span>
                </div>
              </div>
              <button
                id="settings_toggle_bluetooth"
                type="button"
                role="switch"
                aria-checked={connectivity.bluetooth}
                onClick={() => toggleConnectivity('bluetooth')}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  connectivity.bluetooth ? 'bg-[#34C759]' : 'bg-zinc-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    connectivity.bluetooth ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Cellular */}
            <div className="px-3.5 py-2.5 flex items-center justify-between min-h-[46px]">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#34C759] text-white flex items-center justify-center shrink-0">
                  <Signal className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-zinc-900 block leading-tight">Cellular</span>
                  <span className="text-[10px] text-zinc-400 leading-none">
                    {connectivity.cellular && !connectivity.airplaneMode ? 'Ferizon 5G' : 'Off'}
                  </span>
                </div>
              </div>
              <button
                id="settings_toggle_cellular"
                type="button"
                role="switch"
                aria-checked={connectivity.cellular && !connectivity.airplaneMode}
                onClick={() => toggleConnectivity('cellular')}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  connectivity.cellular && !connectivity.airplaneMode ? 'bg-[#34C759]' : 'bg-zinc-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    connectivity.cellular && !connectivity.airplaneMode ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Silent Mode / Mute (synced with Control Center) */}
            <div className="px-3.5 py-2.5 flex items-center justify-between min-h-[46px]">
              <div className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0 ${isDeviceMuted ? 'bg-rose-500' : 'bg-zinc-600'}`}>
                  <BellOff className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-semibold text-zinc-900 block leading-tight">Silent Mode (Mute)</span>
                  <span className="text-[10px] text-zinc-400 leading-none">
                    {isDeviceMuted ? 'Muted' : 'Ring Enabled'}
                  </span>
                </div>
              </div>
              <button
                id="settings_toggle_mute"
                type="button"
                role="switch"
                aria-checked={isDeviceMuted}
                onClick={toggleDeviceMute}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  isDeviceMuted ? 'bg-rose-500' : 'bg-zinc-200'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    isDeviceMuted ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* FACE UNLOCK / FACE ID & PASSCODE MENU ROW */}
          <div className="bg-white rounded-2xl border border-zinc-200/50 overflow-hidden shadow-xs">
            <button
              id="settings_faceid_passcode_menu_btn"
              type="button"
              onClick={() => {
                setDraftPasscodeType(passcodeType);
                setDraftPasscodePin('');
                setPasscodeFormNotice(null);
                setIsFaceIdPasscodeOpen(true);
              }}
              className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-rose-500 text-white flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-zinc-900">
                  {isSamsungZFold8 || (isGenericAndroid && androidHasSideFingerprint)
                    ? 'Biometrics & Passcode'
                    : isAndroid
                      ? 'Face Unlock & Passcode'
                      : 'Face ID & Passcode'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-zinc-400">
                <span className="text-[11px] font-medium">
                  {(() => {
                    const parts: string[] = [];
                    if (hasFingerprintHardware && fingerprintEnabled) parts.push('Fingerprint');
                    if (faceIdEnabled) parts.push(isAndroid ? 'Face' : 'Face ID');
                    if (passcodeEnabled) parts.push(parts.length > 0 ? 'PIN' : formatPasscodeLabel(passcodeType));
                    return parts.length > 0 ? parts.join(' · ') : 'Off';
                  })()}
                </span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
            <div className="border-t border-zinc-100" />
            <button
              id="settings_battery_menu_btn"
              type="button"
              onClick={() => setIsBatterySettingsOpen(true)}
              className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    battery.isCharging
                      ? 'bg-[#30D158] text-white'
                      : battery.lowPowerMode
                        ? 'bg-[#FFD60A] text-zinc-900'
                        : battery.batteryLevel <= 20
                          ? 'bg-[#FF3B30] text-white'
                          : 'bg-[#30D158] text-white'
                  }`}
                >
                  <BatteryCharging className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-zinc-900">Battery</span>
              </div>
              <div className="flex items-center gap-1.5 text-zinc-400">
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    battery.isCharging
                      ? 'text-[#22A947]'
                      : battery.lowPowerMode
                        ? 'text-amber-600'
                        : battery.batteryLevel <= 20
                          ? 'text-rose-600'
                          : ''
                  }`}
                >
                  {battery.isCharging
                    ? `${battery.batteryLevel}% · Charging`
                    : battery.lowPowerMode
                      ? `${battery.batteryLevel}% · Low Power`
                      : `${battery.batteryLevel}%`}
                </span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
            <div className="border-t border-zinc-100" />
            <button
              id="settings_hardware_upgrade_menu_btn"
              type="button"
              onClick={() => setIsHardwareUpgradeOpen(true)}
              className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                    isModernShell ? 'bg-amber-500 text-white' : 'bg-zinc-800 text-zinc-100'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-zinc-900">Device Hardware</span>
              </div>
              <div className="flex items-center gap-1.5 text-zinc-400">
                <span
                  className={`text-[11px] font-semibold ${
                    isAndroid ? 'text-sky-600' : isModernShell ? 'text-amber-600' : 'text-zinc-500'
                  }`}
                >
                  {deviceDisplayName}
                </span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
            <div className="border-t border-zinc-100" />
            {isSamsungZFold8 ? (
              <>
                {/* Fold / Unfold Toggle */}
                <button
                  id="settings_zfold_toggle_fold_btn"
                  type="button"
                  onClick={() => {
                    const nextUnfolded = !foldUnfolded;
                    setFoldUnfolded(nextUnfolded);
                    if (!nextUnfolded) {
                      dispatchFoldMultitask(null, null);
                    }
                    onTriggerNotification(
                      'Samsung Z Fold 8',
                      nextUnfolded ? 'Unfolded to main tablet display.' : 'Folded to single cover display.'
                    );
                  }}
                  className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-zinc-900">
                      {foldUnfolded ? 'Fold' : 'Unfold'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <span className="text-[11px] font-medium text-indigo-600">
                      {foldUnfolded ? 'Switch to cover screen' : 'Expand to big screen'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
                <div className="border-t border-zinc-100" />
                {foldUnfolded ? (
                  <button
                    id="settings_view_phone_back_btn"
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(
                        new CustomEvent('ios_toggle_phone_back', { detail: { showBack: true } })
                      );
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-xs border border-black/10"
                        style={{
                          background:
                            PHONE_CHASSIS_COLOR_OPTIONS.find((c) => c.id === chassisColor)?.swatchStyle ||
                            '#52525b',
                        }}
                      >
                        <RefreshCw
                          className={`w-4 h-4 ${
                            [
                              'silver',
                              'cloudwhite',
                              'lightgold',
                              'white',
                              'whitetitanium',
                              'cream',
                              'lavender',
                              'pistachio',
                              'glacier',
                              'deserttitanium',
                            ].includes(chassisColor)
                              ? 'text-zinc-800'
                              : 'text-white'
                          }`}
                        />
                      </div>
                      <span className="text-xs font-semibold text-zinc-900">
                        View Back of Samsung Z Fold 8
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-zinc-400">
                      <span
                        className="text-[11px] font-medium"
                        style={{
                          color:
                            chassisColor === 'lavender'
                              ? '#6b5b87'
                              : chassisColor === 'pistachio'
                                ? '#4d6b64'
                                : chassisColor === 'cream'
                                  ? '#52525b'
                                  : chassisColor === 'graphite'
                                    ? '#374151'
                                    : PHONE_CHASSIS_COLOR_OPTIONS.find((c) => c.id === chassisColor)?.accentHex ||
                                      '#52525b',
                        }}
                      >
                        {formatChassisColorLabel(chassisColor)} · Flip Phone
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </button>
                ) : (
                  <button
                    id="settings_zfold_other_screen_btn"
                    type="button"
                    onClick={() => {
                      const nextScreen = foldActiveScreen === 1 ? 2 : 1;
                      setFoldActiveScreen(nextScreen);
                      onTriggerNotification(
                        'Samsung Z Fold 8',
                        nextScreen === 2
                          ? 'Switched to Screen 2 (no front camera).'
                          : 'Switched to Screen 1 (with front camera).'
                      );
                    }}
                    className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold text-zinc-900">Other Screen</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-zinc-400">
                      <span className="text-[11px] font-medium text-sky-600">
                        Screen {foldActiveScreen} → Screen {foldActiveScreen === 1 ? 2 : 1}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </button>
                )}
                <div className="border-t border-zinc-100" />
                <button
                  id="settings_zfold_multitask_btn"
                  type="button"
                  disabled={!foldUnfolded}
                  onClick={() => {
                    if (!foldUnfolded) return;
                    setIsMultitaskPickerOpen(true);
                  }}
                  className={`w-full px-3.5 py-3 flex items-center justify-between transition min-h-[48px] ${
                    foldUnfolded
                      ? 'hover:bg-zinc-50 active:bg-zinc-100 cursor-pointer'
                      : 'opacity-45 cursor-not-allowed bg-zinc-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0">
                      <Columns2 className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-zinc-900">Multitask</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <span className={`text-[11px] font-medium ${foldUnfolded ? 'text-violet-600' : 'text-zinc-500'}`}>
                      {foldUnfolded ? 'Run 2 apps side-by-side' : 'Unfold first'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              </>
            ) : (
              <button
                id="settings_view_phone_back_btn"
                type="button"
                onClick={() => {
                  window.dispatchEvent(
                    new CustomEvent('ios_toggle_phone_back', { detail: { showBack: true } })
                  );
                }}
                className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-xs border border-black/10"
                    style={{
                      background:
                        PHONE_CHASSIS_COLOR_OPTIONS.find((c) => c.id === chassisColor)?.swatchStyle ||
                        '#52525b',
                    }}
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${
                        [
                          'silver',
                          'cloudwhite',
                          'lightgold',
                          'white',
                          'whitetitanium',
                          'cream',
                          'lavender',
                          'pistachio',
                          'glacier',
                          'deserttitanium',
                        ].includes(chassisColor)
                          ? 'text-zinc-800'
                          : 'text-white'
                      }`}
                    />
                  </div>
                  <span className="text-xs font-semibold text-zinc-900">
                    View Back of {deviceDisplayName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <span
                    className="text-[11px] font-medium"
                    style={{
                      color:
                        chassisColor === 'burgundy'
                          ? '#632340'
                          : chassisColor === 'glacier'
                            ? '#4e6c8b'
                            : chassisColor === 'lavender'
                              ? '#6b5b87'
                              : chassisColor === 'pistachio'
                                ? '#4d6b64'
                                : chassisColor === 'graphite'
                                  ? '#374151'
                                  : chassisColor === 'orange'
                                    ? '#c2410c'
                                    : chassisColor === 'skyblue'
                                      ? '#0284c7'
                                      : chassisColor === 'ultramarine'
                                        ? '#4338ca'
                                        : chassisColor === 'teal'
                                          ? '#0f766e'
                                          : chassisColor === 'pink'
                                            ? '#be185d'
                                            : chassisColor === 'darkred'
                                              ? '#8b1420'
                                              : chassisColor === 'navyblue'
                                                ? '#1b2f57'
                                                : chassisColor === 'blue'
                                                  ? '#1d4ed8'
                                                  : chassisColor === 'deserttitanium'
                                                    ? '#8b6a4e'
                                                    : chassisColor === 'naturaltitanium'
                                                      ? '#6b675d'
                                                      : chassisColor === 'lightgold'
                                                        ? '#a16207'
                                                        : '#52525b',
                    }}
                  >
                    {formatChassisColorLabel(chassisColor)} · Flip Phone
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            )}
            <div className="border-t border-zinc-100" />
            <button
              id="settings_reset_iphone_menu_btn"
              type="button"
              onClick={() => setIsResetSettingsOpen(true)}
              className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-zinc-900">
                  Reset {isAndroid ? deviceDisplayName : 'iPhone'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-zinc-400">
                <span className="text-[11px] font-medium">Keep Selected Apps</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
            {isModernShell && !isAndroid && (
              <>
                <div className="border-t border-zinc-100" />
                <button
                  id="settings_action_button_menu_btn"
                  type="button"
                  onClick={() => {
                    setActionAppSearch('');
                    setIsActionButtonSettingsOpen(true);
                  }}
                  className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0">
                      <Zap className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-semibold text-zinc-900">Action Button</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-400 max-w-[140px]">
                    <span className="text-[11px] font-medium truncate text-amber-600">
                      {formatActionButtonSummary(actionButtonConfig)}
                    </span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </div>
                </button>
              </>
            )}
            <div className="border-t border-zinc-100" />
            <button
              id="settings_polanco_admin_menu_btn"
              type="button"
              onClick={() => setIsPolancoAdminOpen(true)}
              className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-zinc-50 active:bg-zinc-100 transition cursor-pointer min-h-[48px]"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-zinc-900 text-amber-400 flex items-center justify-center shrink-0">
                  <Car className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-zinc-900">Polanco Admin</span>
              </div>
              <div className="flex items-center gap-1.5 text-zinc-400">
                <span className="text-[11px] font-medium">
                  {readPolancoInventory().length} Cars
                </span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          </div>

          {/* GIFT CARD CHECKER & VAULT SECTION */}
          <div className="space-y-1.5" id="settings_giftcard_checker_block">
            <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest ml-1">
              External Gift Card Checker & Vault
            </p>
            <div className="bg-white rounded-2xl border border-zinc-200/50 p-3.5 space-y-3 shadow-xs">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold text-xs">
                  💳
                </div>
                <div>
                  <h4 className="text-xs font-black text-zinc-800 leading-none">Gift Card Checker & Manager</h4>
                  <p className="text-[8px] text-zinc-400 mt-0.5">Add, verify, and store external e-codes for CardCosmic</p>
                </div>
              </div>

              <div className="bg-amber-50/80 border border-amber-200/70 p-2.5 rounded-xl text-[8.5px] text-amber-900 leading-relaxed text-left">
                <strong>What it's used for:</strong> You can add external gift card e-codes (purchased outside of ShopWithScrip). Once saved, e-codes are stored in local storage like ShopWithScrip e-codes so they can be verified and sold on <strong>CardCosmic</strong> for instant Naira payouts. When sold or redeemed on CardCosmic, the status will automatically update to <em>USED</em>.
              </div>

              {gcVaultNotice && (
                <div className={`p-2 rounded-xl text-[9px] font-bold ${
                  gcVaultNotice.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  {gcVaultNotice.msg}
                </div>
              )}

              <form onSubmit={handleSaveGiftCard} className="space-y-2.5 text-left pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[7.5px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-0.5">Brand</label>
                    <select
                      value={gcBrand}
                      onChange={(e) => setGcBrand(e.target.value)}
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2 text-xs font-bold text-zinc-800 focus:outline-none focus:ring-1 focus:ring-zinc-400"
                    >
                      <option value="Amazon">Amazon</option>
                      <option value="Apple">Apple</option>
                      <option value="Google Play">Google Play</option>
                      <option value="Steam">Steam</option>
                      <option value="Xbox">Xbox</option>
                      <option value="PlayStation">PlayStation</option>
                      <option value="Roblox">Roblox</option>
                      <option value="Target">Target</option>
                      <option value="Walmart">Walmart</option>
                      <option value="Sephora">Sephora</option>
                      <option value="Nike">Nike</option>
                      <option value="eBay">eBay</option>
                      <option value="Nordstrom">Nordstrom</option>
                      <option value="Starbucks">Starbucks</option>
                      <option value="Other">Other (Custom Brand)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[7.5px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-0.5">Face Value ($ USD)</label>
                    <input
                      type="number"
                      step="any"
                      value={gcAmount}
                      onChange={(e) => setGcAmount(e.target.value)}
                      placeholder="e.g. 100"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2 text-xs font-bold text-zinc-800 font-mono focus:outline-none focus:ring-1 focus:ring-zinc-400"
                    />
                  </div>
                </div>

                {gcBrand === 'Other' && (
                  <div>
                    <label className="text-[7.5px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-0.5">Custom Brand Name</label>
                    <input
                      type="text"
                      value={gcCustomBrand}
                      onChange={(e) => setGcCustomBrand(e.target.value)}
                      placeholder="e.g. Sephora Beauty"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2 text-xs font-bold text-zinc-800 focus:outline-none focus:ring-1 focus:ring-zinc-400"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[7.5px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-0.5">E-Code / Serial Number</label>
                    <input
                      type="text"
                      value={gcECode}
                      onChange={(e) => setGcECode(e.target.value)}
                      placeholder="e.g. AMZ-8891-2091"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2 text-xs font-bold text-zinc-800 font-mono uppercase focus:outline-none focus:ring-1 focus:ring-zinc-400"
                    />
                  </div>

                  <div>
                    <label className="text-[7.5px] font-extrabold text-zinc-400 uppercase tracking-widest block mb-0.5">Security PIN (Optional)</label>
                    <input
                      type="text"
                      value={gcPin}
                      onChange={(e) => setGcPin(e.target.value)}
                      placeholder="e.g. 1234"
                      className="w-full bg-zinc-50 border border-zinc-200 rounded-xl p-2 text-xs font-bold text-zinc-800 font-mono focus:outline-none focus:ring-1 focus:ring-zinc-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-sm active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Save E-Code to Local Storage
                </button>
              </form>

              {/* Vault Display List */}
              {(() => {
                // Read delivered ecodes and used codes
                const deliveredStr = localStorage.getItem('shopwithscrip_delivered_ecodes') || '[]';
                const usedStr = localStorage.getItem('cardcosmic_used_ecodes') || '[]';
                let delivered: any[] = [];
                let usedCodes: string[] = [];
                try { delivered = JSON.parse(deliveredStr); } catch (e) {}
                try { usedCodes = JSON.parse(usedStr); } catch (e) {}

                const cleanCompare = (s: string) => String(s || '').replace(/[\s-]/g, '').toUpperCase();
                const usedCleanList = usedCodes.map(c => cleanCompare(c));

                return (
                  <div key={gcVaultRefresh} className="pt-3 border-t border-zinc-100 space-y-2 text-left">
                    <div className="flex justify-between items-center">
                      <span className="text-[8px] font-extrabold text-zinc-400 uppercase tracking-widest">
                        Saved E-Codes Vault ({delivered.length})
                      </span>
                      <span className="text-[8px] font-bold text-indigo-600 font-mono">CardCosmic Sync Live</span>
                    </div>

                    {delivered.length === 0 ? (
                      <p className="text-[9px] text-zinc-400 italic text-center py-2 bg-zinc-50 rounded-xl border border-zinc-100">
                        No gift cards stored in local storage vault yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-0.5">
                        {delivered.map((item: any) => {
                          const itemCodeClean = cleanCompare(item.code);
                          const isRedeemed = usedCleanList.includes(itemCodeClean);

                          return (
                            <div key={item.id || item.code} className={`p-2.5 rounded-xl border space-y-1.5 text-[9px] ${
                              isRedeemed ? 'bg-zinc-100 border-zinc-200 text-zinc-500' : 'bg-zinc-50 border-zinc-200 text-zinc-800'
                            }`}>
                              <div className="flex justify-between items-center font-bold">
                                <span className="text-xs text-zinc-900 flex items-center gap-1">
                                  {item.brand} Gift Card
                                  {item.isExternal && <span className="text-[7.5px] px-1 py-0.2 bg-purple-100 text-purple-700 rounded font-mono font-normal">External</span>}
                                </span>
                                <strong className="text-emerald-600 font-mono text-xs">${item.amount} USD</strong>
                              </div>

                              <div className="flex justify-between items-center font-mono">
                                <span>Code: <strong className={isRedeemed ? 'line-through text-zinc-400' : 'text-amber-600'}>{item.code}</strong></span>
                                {item.pin && <span>PIN: <strong>{item.pin}</strong></span>}
                              </div>

                              <div className="flex justify-between items-center pt-1 border-t border-zinc-200/60 text-[8px]">
                                {isRedeemed ? (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-extrabold uppercase tracking-tight">
                                    🔴 USED (Sold on CardCosmic)
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-extrabold uppercase tracking-tight">
                                    🟢 VALID / READY TO SELL
                                  </span>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = delivered.filter((it: any) => (it.id || it.code) !== (item.id || item.code));
                                    localStorage.setItem('shopwithscrip_delivered_ecodes', JSON.stringify(updated));
                                    setGcVaultRefresh(prev => prev + 1);
                                  }}
                                  className="text-rose-600 hover:text-rose-800 font-bold uppercase cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          {/* Quick Custom Simulator Customization Options */}
          <div className="space-y-1.5">
            <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest ml-1">
              {isAndroid ? `Simulated ${deviceDisplayName} Device` : 'Simulated Settings Device'}
            </p>
            <div className="bg-white rounded-2xl border border-zinc-200/50 p-1 divide-y divide-zinc-100">
              <div className="p-2.5 flex justify-between items-center text-xs gap-2">
                <span className="font-semibold text-zinc-700 flex items-center gap-1.5 shrink-0"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Device Name</span>
                <input 
                  id="settings_device_name_input"
                  type="text" 
                  value={deviceName}
                  onChange={(e) => updateDeviceName(e.target.value)}
                  className="bg-transparent text-right font-semibold text-zinc-600 text-xs focus:outline-none focus:ring-1 focus:ring-zinc-400 px-1.5 py-0.5 rounded min-w-0 flex-1"
                />
              </div>

              <div className="p-2.5 text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-700 flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-amber-500" /> Active Wallpapers
                  </span>
                  {isImageWallpaper(wallpaper) && (
                    <button
                      id="settings_reset_wallpaper_btn"
                      type="button"
                      onClick={() => {
                        applyWallpaperWithFoldPrompt(DEFAULT_WALLPAPER, 'Default Wallpaper');
                      }}
                      className="text-[10px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                    >
                      Reset Default
                    </button>
                  )}
                </div>

                {/* Custom Image Upload inside Settings Wallpaper Section */}
                <label
                  htmlFor="settings_wallpaper_upload_input"
                  className="w-full py-2.5 px-3 min-h-[42px] rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 font-bold text-[11px] flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photo from Device</span>
                  <input
                    id="settings_wallpaper_upload_input"
                    type="file"
                    accept="image/*"
                    onChange={handleWallpaperFileChange}
                    className="hidden"
                  />
                </label>

                {isImageWallpaper(wallpaper) && (
                  <div className="flex items-center gap-2.5 p-2 rounded-xl bg-zinc-50 border border-zinc-200">
                    <div
                      className="w-9 h-12 rounded-lg border border-zinc-300 shrink-0"
                      style={{
                        backgroundImage: wallpaper.startsWith('url(') ? wallpaper : `url("${wallpaper}")`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-zinc-800">Custom Image Active</p>
                      <p className="text-[9px] text-zinc-500">Saved locally for Home &amp; Lock Screen</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2" id="settings_wallpapers">
                  {getWallpapersForDevice(deviceModel).map((w) => {
                    const isActive = wallpaper === w.value;
                    return (
                      <button
                        id={`wp_toggle_btn_${w.id}`}
                        key={w.id}
                        type="button"
                        onClick={() => applyWallpaperWithFoldPrompt(w.value, w.name)}
                        className={`relative h-24 rounded-xl overflow-hidden border-2 transition active:scale-[0.97] cursor-pointer text-left group ${
                          isActive
                            ? 'border-sky-500 shadow-[0_0_0_2px_rgba(14,165,233,0.25)]'
                            : 'border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <div
                          className="absolute inset-0 transition-transform duration-300 group-hover:scale-105"
                          style={getWallpaperStyle(w.value)}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                        {w.badge && (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[7px] font-bold text-white uppercase tracking-wider">
                            {w.badge}
                          </span>
                        )}
                        {isActive && (
                          <span className="absolute top-1.5 left-1.5 w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                        <div className="absolute bottom-1.5 inset-x-2">
                          <p className="text-[9.5px] font-bold text-white truncate drop-shadow">{w.name}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-2.5 flex justify-between items-center text-xs">
                <span className="font-semibold text-zinc-700 flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-blue-500" /> {isAndroid ? 'System & OS' : 'Chip Model'}</span>
                <span className="font-mono text-zinc-400 text-[10px]">
                  {isSamsungZFold8
                    ? 'Samsung Galaxy Z Fold 8 · Android OS'
                    : isGenericAndroid
                      ? `${androidPhoneName} · Android OS`
                      : isIPhone18Pro
                        ? 'Apple A19 chip'
                        : 'Apple A19 Bionic SP'}
                </span>
              </div>

              <div className="p-2.5 flex justify-between items-center text-xs" id="settings_active_color_row">
                <span className="font-semibold text-zinc-700 flex items-center gap-1.5">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15 inline-block shrink-0"
                    style={{
                      background:
                        PHONE_CHASSIS_COLOR_OPTIONS.find((c) => c.id === chassisColor)?.swatchStyle ||
                        '#52525b',
                    }}
                  />
                  <span>Phone Color</span>
                </span>
                <span className="font-mono text-zinc-500 text-[10px] font-semibold">
                  {formatChassisColorLabel(chassisColor)}
                </span>
              </div>

              <div className="p-2.5 flex justify-between items-center text-xs" id="settings_active_storage_row">
                <span className="font-semibold text-zinc-700 flex items-center gap-1.5"><HardDrive className="w-3.5 h-3.5 text-purple-500" /> Device Storage</span>
                <span className="font-mono text-zinc-500 text-[10px] font-semibold">
                  {isAndroid ? `${deviceStorage} Android Flash` : `${deviceStorage} Solid NVMe`}
                </span>
              </div>
            </div>
          </div>

          {/* Time & Date Override Settings Row Group */}
          <div className="space-y-1.5" id="settings_time_override_block">
            <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-widest ml-1">Time & Date Override (Time Machine)</p>
            <div className="bg-white rounded-2xl border border-zinc-200/50 p-3.5 space-y-3 shadow-xs">
              <div className="flex justify-between items-center text-xs">
                <span className="font-extrabold text-zinc-800 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-500" /> Current System Time
                </span>
                <span id="settings_current_system_time_display" className="font-mono text-[9.5px] text-indigo-650 font-extrabold bg-indigo-50 py-0.5 px-2 rounded-lg leading-none">
                  {systemTime.toLocaleDateString([], { month: 'short', day: 'numeric' })} • {systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <p className="text-[8px] text-zinc-400 leading-normal">
                Adjust the central clock state forward or backward. Time stamps across MoniPay and system widgets reflect this detached clock instantly.
              </p>

              {/* Adjusters Row */}
              <div className="grid grid-cols-5 gap-1.5 text-center">
                {[
                  { label: '1 Min', unit: 'minute' },
                  { label: '1 Hr', unit: 'hour' },
                  { label: '1 Day', unit: 'day' },
                  { label: '1 Wk', unit: 'week' },
                  { label: '1 Mo', unit: 'month' }
                ].map((adj) => (
                  <div key={adj.unit} className="space-y-1">
                    <span className="text-[8.5px] font-semibold text-zinc-550 block leading-none">{adj.label}</span>
                    <div className="flex gap-0.5 justify-center">
                      <button
                        id={`time_machine_minus_${adj.unit}`}
                        onClick={() => onChangeTime(adj.unit as any, -1)}
                        className="py-1 bg-zinc-100 hover:bg-rose-50 hover:text-rose-600 rounded text-[9.5px] font-extrabold text-zinc-700 active:scale-90 transition duration-100 flex-1 cursor-pointer"
                        title={`Subtract 1 ${adj.unit}`}
                      >
                        -
                      </button>
                      <button
                        id={`time_machine_plus_${adj.unit}`}
                        onClick={() => onChangeTime(adj.unit as any, 1)}
                        className="py-1 bg-zinc-100 hover:bg-emerald-50 hover:text-emerald-600 text-emerald-600 rounded text-[9.5px] font-extrabold text-zinc-750 active:scale-90 transition duration-100 flex-1 cursor-pointer"
                        title={`Add 1 ${adj.unit}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Central Custom Precise Date/Time Picker */}
              <div className="pt-2 border-t border-zinc-100 space-y-2">
                <span className="text-[8.5px] font-bold text-zinc-500 uppercase tracking-widest block text-[7.5px]">Precise Date/Time Picker</span>
                <div className="flex gap-2 text-left">
                  <div className="flex-1">
                    <span className="text-[7.5px] font-extrabold text-zinc-400 block mb-0.5 uppercase">Set Date</span>
                    <input 
                      id="precise_date_picker"
                      type="date"
                      value={systemTime.toISOString().substring(0, 10)}
                      onChange={(e) => {
                        if (e.target.value) {
                          const [year, month, day] = e.target.value.split('-').map(Number);
                          const newD = new Date(systemTime);
                          newD.setFullYear(year);
                          newD.setMonth(month - 1);
                          newD.setDate(day);
                          addSimulatedTimeOffset(newD.getTime() - systemTime.getTime());
                          setSystemTime(newD);
                        }
                      }}
                      className="w-full p-2 text-xs font-bold font-mono text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-zinc-400 select-none cursor-pointer"
                    />
                  </div>
                  <div className="flex-1">
                    <span className="text-[7.5px] font-extrabold text-zinc-400 block mb-0.5 uppercase">Set Time</span>
                    <input 
                      id="precise_time_picker"
                      type="time"
                      value={systemTime.toTimeString().substring(0, 5)}
                      onChange={(e) => {
                        if (e.target.value) {
                          const [hours, minutes] = e.target.value.split(':').map(Number);
                          const newD = new Date(systemTime);
                          newD.setHours(hours);
                          newD.setMinutes(minutes);
                          addSimulatedTimeOffset(newD.getTime() - systemTime.getTime());
                          setSystemTime(newD);
                        }
                      }}
                      className="w-full p-2 text-xs font-bold font-mono text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-zinc-400 select-none cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Core Applet Metadata Disclaimer */}
          <div className="bg-zinc-900 text-white rounded-2xl border border-zinc-800 p-3 text-center space-y-1">
            <Info className="w-6 h-6 text-indigo-400 mx-auto" />
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
              {isSamsungZFold8
                ? 'Samsung Z Fold 8'
                : isGenericAndroid
                  ? androidPhoneName
                  : formatDeviceModelLabel(deviceModel)}
            </h4>
            <p className="text-[8px] text-zinc-400 leading-normal">
              Built with high-contrast Tailwind styling and strict interactive state controllers for professional web presentations.
            </p>
          </div>
        </div>

        <PolancoAdminModal
          isOpen={isPolancoAdminOpen}
          onClose={() => setIsPolancoAdminOpen(false)}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />

        {isMultitaskPickerOpen && isSamsungZFold8 && foldUnfolded && (
          <div className="absolute inset-0 z-[90] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-[300px] rounded-3xl bg-zinc-900 border border-white/15 p-4 space-y-3 text-left text-white shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Columns2 className="w-4 h-4 text-violet-400" />
                  <h4 className="text-xs font-extrabold">Multitask Split-Screen</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMultitaskPickerOpen(false)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[10px] text-zinc-400">
                Select two apps to run side-by-side simultaneously on the unfolded screen.
              </p>
              {(() => {
                const apps = getInstalledSimulatorApps(storeItems).filter((a) => a.id !== 'settings');
                return (
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        App 1 (Left Side)
                      </label>
                      <select
                        value={multitaskLeftApp}
                        onChange={(e) => setMultitaskLeftApp(e.target.value)}
                        className="w-full rounded-xl bg-zinc-800 border border-white/15 px-3 py-2 text-xs text-white"
                      >
                        {apps.map((a) => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        App 2 (Right Side)
                      </label>
                      <select
                        value={multitaskRightApp}
                        onChange={(e) => setMultitaskRightApp(e.target.value)}
                        className="w-full rounded-xl bg-zinc-800 border border-white/15 px-3 py-2 text-xs text-white"
                      >
                        {apps.map((a) => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsMultitaskPickerOpen(false)}
                  className="py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMultitaskPickerOpen(false);
                    dispatchFoldMultitask(multitaskLeftApp, multitaskRightApp);
                  }}
                  className="py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
                >
                  Launch Split View
                </button>
              </div>
            </div>
          </div>
        )}

        {renderFoldWallpaperModal()}
      </div>
    );
  };

  // 14. WALLET APPLICATION
  const renderWalletApp = () => {
    return (
      <div className="flex flex-col h-full bg-zinc-950 text-white font-sans" id="wallet_app_container">
        {/* iOS style elegant wallet header */}
        <div className="px-4 pb-4 pt-12 border-b border-zinc-900 shrink-0 flex items-center justify-between">
          <h2 className="text-lg font-black tracking-tight text-white">Apple Wallet</h2>
          <span className="text-[10px] bg-zinc-800 text-zinc-300 py-0.5 px-2 rounded-full font-mono">+ Add Card</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <p className="text-[9px] uppercase tracking-widest font-mono text-zinc-500">My Titanium & Credit Cards</p>
          <div className="space-y-3.5" id="wallet_cards_list">
            {cards.map(card => (
              <div 
                id={`wallet_card_${card.id}`}
                key={card.id} 
                className={`p-4 bg-gradient-to-br ${card.color} rounded-2xl opacity-90 border border-white/10 hover:opacity-100 transition duration-200 transform hover:scale-102 flex flex-col justify-between aspect-[1.586/1] w-full shadow-lg shadow-black/35`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-xs font-bold uppercase text-white/80">{card.name}</span>
                  <span className="text-[9px] bg-white/20 font-mono uppercase px-1.5 py-0.5 rounded text-white">{card.type}</span>
                </div>
                <div className="mt-8">
                  <p className="text-xs text-white/50 font-mono tracking-wider">{card.number}</p>
                  <p className="text-lg font-bold mt-1 text-white">{card.balance}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // 15. COGNITIVE CLOCK / ALARM LIST
  const renderClockApp = () => {
    const handleAlarmToggle = (id: string) => {
      setAlarms(alarms.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
    };

    return (
      <div className="flex flex-col h-full bg-black text-white font-sans" id="clock_app_container">
        <div className="px-4 pb-4 pt-12 bg-zinc-950 border-b border-zinc-900 shrink-0 flex justify-between items-center text-none">
          <h2 className="text-md font-bold text-amber-500">Clock Alarms</h2>
          <span className="text-[9px] uppercase font-mono tracking-widest text-zinc-500">
            {deviceDisplayName}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Classic big UTC clock reading */}
          <div className="border border-zinc-800 bg-zinc-950/80 p-4 text-center rounded-2xl">
            <p className="text-[8px] uppercase tracking-widest text-zinc-500 font-mono">Current Simulator Time</p>
            <h1 className="text-2xl font-black tracking-tight text-white mt-1">2:08 PM</h1>
            <p className="text-[9px] text-zinc-400 mt-1">Yonkers (New York) • May 24</p>
          </div>

          <p className="text-[9px] text-zinc-400 uppercase font-mono tracking-widest ml-1 mb-1 block">Saved Alarms</p>
          <div className="space-y-1.5" id="clock_alarms_list">
            {alarms.map(alarm => (
              <div 
                id={`alarm_item_${alarm.id}`}
                key={alarm.id} 
                className="p-3 bg-zinc-900 rounded-xl border border-zinc-800 flex justify-between items-center transition"
              >
                <div>
                  <h3 className="text-sm font-black text-zinc-200">{alarm.time}</h3>
                  <span className="text-[8px] text-zinc-400">{alarm.label}</span>
                </div>
                <button
                  id={`alarm_toggle_btn_${alarm.id}`}
                  onClick={() => handleAlarmToggle(alarm.id)}
                  className={`w-9 h-5 rounded-full p-0.5 transition ${alarm.enabled ? 'bg-orange-500 flex justify-end' : 'bg-zinc-700 flex justify-start'}`}
                >
                  <span className="w-4 h-4 bg-white rounded-full block shadow-md"></span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER SHOPIT APP
  // ==========================================
  const renderShopitApp = () => {
    // Styling themes dynamic mappings
    const getThemeStyles = () => {
      switch (shopitTheme) {
        case 'amber':
          return {
            bg: 'bg-[#FAF7F0] text-[#3D3A30]',
            bgCard: 'bg-[#F2ECE1] border border-[#E4D9C4]',
            border: 'border-[#E4D9C4]',
            accent: 'accent-[#C5A880] text-[#A68A5E]',
            accentBg: 'bg-[#C5A880] hover:bg-[#B3966E] text-white',
            input: 'bg-[#F9F5EE] border-[#DCD3C0] text-[#3D3A30] placeholder-[#A29A89]',
            title: 'text-[#4A3E3D] font-bold font-sans',
            pill: 'bg-[#C5A880]/15 text-[#9E8256] border border-[#C5A880]/20',
            textMuted: 'text-[#7D7869]'
          };
        case 'cyber':
          return {
            bg: 'bg-black text-[#00FF66] font-mono',
            bgCard: 'bg-zinc-950 border border-[#00FF66]/35',
            border: 'border-[#00FF66]/30',
            accent: 'accent-[#00FF66] text-[#00FF66]',
            accentBg: 'bg-[#00FF66] hover:bg-[#00DD55] text-black font-extrabold',
            input: 'bg-black border-[#00FF66] text-[#00FF66] placeholder-zinc-700',
            title: 'text-[#00FF66] font-bold uppercase tracking-widest',
            pill: 'bg-[#00FF66]/10 text-[#00FF66] border border-[#00FF66]/30',
            textMuted: 'text-zinc-500'
          };
        case 'blush':
          return {
            bg: 'bg-[#FFF5F5] text-[#5C3D46]',
            bgCard: 'bg-white border border-[#F3D1D1] shadow-xs',
            border: 'border-[#F3D1D1]',
            accent: 'accent-[#D58B95] text-[#C06C7A]',
            accentBg: 'bg-[#D58B95] hover:bg-[#C97B86] text-white',
            input: 'bg-[#FFF9F9] border-[#E5B6B6] text-[#5C3D46] placeholder-[#C69EA9]',
            title: 'text-[#5C3D46] font-semibold tracking-tight',
            pill: 'bg-[#D58B95]/10 text-[#C06C7A] border border-[#D58B95]/15',
            textMuted: 'text-[#8A6D75]'
          };
        case 'cosmic':
        default:
          return {
            bg: 'bg-slate-950 text-slate-100',
            bgCard: 'bg-slate-900/60 border border-slate-800',
            border: 'border-slate-800',
            accent: 'accent-indigo-500 text-indigo-400',
            accentBg: 'bg-indigo-650 hover:bg-indigo-600 text-white',
            input: 'bg-slate-900/80 border border-slate-800 text-white placeholder-slate-650',
            title: 'text-white font-black tracking-tight',
            pill: 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/10',
            textMuted: 'text-slate-400'
          };
      }
    };

    const t = getThemeStyles();

    // Price extraction
    const getProductPriceVal = (prod: any) => {
      return prod.usdPrice !== undefined ? Number(prod.usdPrice) : Number(prod.price || 0);
    };

    const getProductPriceDisplay = (prod: any, marketOverride?: 'USD' | 'NGN') => {
      const usdVal = getProductPriceVal(prod);
      const isLocal = marketOverride ? marketOverride === 'NGN' : shopitMarket === 'local';
      if (isLocal) {
        return `₦${Math.round(usdVal * SHOPIT_USD_RATE).toLocaleString()}`;
      }
      return `$${usdVal.toLocaleString()}`;
    };

    const resolveCartKey = (it: any) =>
      it.cartKey || `${it.id}_${it.market === 'NGN' ? 'NGN' : 'USD'}`;

    const handleAddToCart = (prod: any) => {
      const stockLimit = Number(prod.stock ?? prod.units ?? 0);
      if (stockLimit <= 0) {
        alert("This item is currently out of stock!");
        return;
      }

      const itemMarket: 'USD' | 'NGN' = shopitMarket === 'local' ? 'NGN' : 'USD';
      const cartKey = `${prod.id}_${itemMarket}`;
      const totalExistingForProd = cart
        .filter((it) => it.id === prod.id)
        .reduce((sum, it) => sum + (it.quantity ?? it.qty ?? 1), 0);

      if (totalExistingForProd >= stockLimit) {
        alert(`You already added the maximum available stock (${stockLimit}) to your cart.`);
        return;
      }

      const updatedCart = [...cart];
      const match = updatedCart.find((it) => resolveCartKey(it) === cartKey);
      if (match) {
        match.quantity = (match.quantity ?? match.qty ?? 1) + 1;
      } else {
        updatedCart.push({
          ...prod,
          market: itemMarket,
          cartKey,
          quantity: 1,
        });
      }
      setCart(updatedCart);
      onTriggerNotification(
        "Shopit Cart",
        `Added ${prod.name} (${itemMarket === 'USD' ? 'US · $' : 'Local · ₦'}) to Cart tab.`
      );
      addLog(`Shopit: Added ${prod.name} (${itemMarket}) to Cart.`);
    };

    const updateCartItemQty = (cartKey: string, delta: number) => {
      const target = cart.find((it) => resolveCartKey(it) === cartKey);
      if (!target) return;
      const curQty = target.quantity ?? target.qty ?? 1;
      const nextQty = curQty + delta;
      if (nextQty <= 0) {
        setCart(cart.filter((it) => resolveCartKey(it) !== cartKey));
        return;
      }
      if (delta > 0) {
        const stockLimit = Number(target.stock ?? target.units ?? 0);
        const totalForProd = cart
          .filter((it) => it.id === target.id)
          .reduce((sum, it) => sum + (it.quantity ?? it.qty ?? 1), 0);
        if (totalForProd >= stockLimit) {
          alert(`Maximum available stock (${stockLimit}) reached for ${target.name}.`);
          return;
        }
      }
      setCart(
        cart.map((it) =>
          resolveCartKey(it) === cartKey ? { ...it, quantity: nextQty } : it
        )
      );
    };

    const removeFromCart = (cartKey: string) => {
      const updated = cart.filter((it) => resolveCartKey(it) !== cartKey);
      setCart(updated);
    };

    const totalCartQty = cart.reduce((sum, it) => sum + (it.quantity ?? it.qty ?? 1), 0);
    const usCartQty = cart
      .filter((it) => (it.market || 'USD') === 'USD')
      .reduce((sum, it) => sum + (it.quantity ?? it.qty ?? 1), 0);
    const localCartQty = cart
      .filter((it) => it.market === 'NGN')
      .reduce((sum, it) => sum + (it.quantity ?? it.qty ?? 1), 0);
    const hasMixedMarketCart = usCartQty > 0 && localCartQty > 0;

    // Computes cart subtotal + delivery fee convertible across USD (Polynational) & NGN (MoniPay)
    const cartSubtotalUSD = Number(
      cart
        .reduce((sum, it) => sum + getProductPriceVal(it) * (it.quantity ?? it.qty ?? 1), 0)
        .toFixed(2)
    );
    const cartSubtotalNGN = Math.round(cartSubtotalUSD * SHOPIT_USD_RATE);
    const cartDeliveryFeeUSD = cart.length > 0 ? SHOPIT_DELIVERY_FEE_USD : 0;
    const cartDeliveryFeeNGN = cart.length > 0 ? SHOPIT_DELIVERY_FEE_NGN : 0;
    const cartTotalUSD = Number((cartSubtotalUSD + cartDeliveryFeeUSD).toFixed(2));
    const cartTotalNGN = Math.round(cartSubtotalNGN + cartDeliveryFeeNGN);

    const handleCheckoutSubmit = () => {
      if (cart.length === 0) {
        alert("Your shopping cart is empty!");
        return;
      }

      // Check credit card
      const cNoClean = checkoutCardNum.replace(/\s/g, '');
      if (cNoClean.length !== 16) {
        alert("Please enter a valid 16-digit card number.");
        return;
      }

      // Enforce international cards beginning with 5 when paying via Polynational ($ USD)
      if (checkoutPayCurrency === 'USD' && cNoClean[0] !== '5') {
        alert("Polynational ($ USD) checkouts require a Swiss Elite wire credit card (beginning with '5'). Please choose or configure a Polynational Swiss Card.");
        return;
      }

      // Strict balance check — no negative balances allowed
      if (checkoutPayCurrency === 'NGN') {
        const mpBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
        if (!Number.isFinite(mpBal) || mpBal <= 0 || mpBal < cartTotalNGN) {
          alert(`Insufficient MoniPay balance (₦${mpBal.toLocaleString()} available, need ₦${cartTotalNGN.toLocaleString()}).`);
          return;
        }
      } else {
        let pnUsd = 9480;
        try {
          const w = JSON.parse(localStorage.getItem('polynational_wallets') || '{}');
          if (typeof w?.usd === 'number') pnUsd = w.usd;
        } catch {}
        if (pnUsd <= 0 || pnUsd < cartTotalUSD) {
          alert(`Insufficient Polynational USD balance ($${pnUsd.toLocaleString()} available, need $${cartTotalUSD.toLocaleString()}).`);
          return;
        }
      }

      // Advance to visual confirmation step "Are you sure?"
      setCheckoutStep('confirm');
    };

    const startCheckoutDirectDeduction = () => {
      setCheckoutStep('processing');
      setCheckoutCountdown(3);
      
      let count = 3;
      const interval = setInterval(() => {
        count--;
        setCheckoutCountdown(count);
        if (count === 0) {
          clearInterval(interval);
          executeCheckoutSuccessDeduction();
        }
      }, 1000);
    };

    const executeCheckoutSuccessDeduction = () => {
      const receiptNo = 'SHOP-REC-' + Math.floor(100000 + Math.random() * 900000);
      setCheckoutReceiptId(receiptNo);

      const isPayingNGN = checkoutPayCurrency === 'NGN';

      if (isPayingNGN) {
        // MONIPAY NAIRA TRANSACTION DEDUCTION
        const currentBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
        const nextBal = Math.max(0, currentBal - cartTotalNGN);
        localStorage.setItem('monipay_balance', nextBal.toString());

        const savedMoniTx = localStorage.getItem('monipay_transactions');
        let moniTx = savedMoniTx ? JSON.parse(savedMoniTx) : [];
        const newMoniTx = {
          id: 'tx_shopit_' + Date.now(),
          type: 'outbound' as const,
          title: 'Shopit Local Centre',
          subtitle: `Card • ${checkoutCardNum.replace(/\s/g, '').substring(12)}`,
          amount: cartTotalNGN,
          timeStr: 'Just now'
        };
        localStorage.setItem('monipay_transactions', JSON.stringify([newMoniTx, ...moniTx]));
        window.dispatchEvent(new Event('monipay_external_update'));
      } else {
        // POLYNATIONAL SWISS USD DEDUCTION
        const savedWallets = localStorage.getItem('polynational_wallets') || '{"usd":9480,"eur":4500,"gbp":2800,"ngn":150000}';
        let polynationalWallets = JSON.parse(savedWallets);
        polynationalWallets.usd = Math.max(0, (polynationalWallets.usd || 0) - cartTotalUSD);
        localStorage.setItem('polynational_wallets', JSON.stringify(polynationalWallets));

        const savedPNTx = localStorage.getItem('polynational_transactions');
        let pnTx = savedPNTx ? JSON.parse(savedPNTx) : [];
        const newPNTx = {
          id: 'pn_tx_shopit_' + Date.now(),
          type: 'Debit' as const,
          source: 'Shopit International',
          amount: cartTotalUSD,
          currency: 'USD' as const,
          timestamp: 'Just now'
        };
        localStorage.setItem('polynational_transactions', JSON.stringify([newPNTx, ...pnTx]));
        window.dispatchEvent(new Event('polynational_external_update'));
      }

      buyShopitProductsInIDB(cart).catch(console.error);

      const orderCurrency = isPayingNGN ? 'NGN' : 'USD';
      const subtotalVal = isPayingNGN ? cartSubtotalNGN : cartSubtotalUSD;
      const feeVal = isPayingNGN ? cartDeliveryFeeNGN : cartDeliveryFeeUSD;
      const totalVal = isPayingNGN ? cartTotalNGN : cartTotalUSD;

      const order = createShopitDeliveryOrderFromPurchase({
        items: cart,
        currency: orderCurrency,
        subtotal: subtotalVal,
        deliveryFee: feeVal,
        totalPaid: totalVal,
        paymentMethod: isPayingNGN ? 'MoniPay Naira Card' : 'Polynational Swiss Card',
        orderNumber: receiptNo,
      });
      registerPurchasedSystemsImmediately(cart, orderCurrency, systemTime.getTime(), order.id);

      const etaStr = new Date(order.deliveredAt).toLocaleDateString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });

      const exactAmountString = isPayingNGN ? `₦${cartTotalNGN.toLocaleString()}` : `$${cartTotalUSD.toLocaleString()}`;
      const subtotalString = isPayingNGN ? `₦${cartSubtotalNGN.toLocaleString()}` : `$${cartSubtotalUSD.toLocaleString()}`;
      const feeString = isPayingNGN ? `₦${cartDeliveryFeeNGN.toLocaleString()}` : `$${cartDeliveryFeeUSD.toFixed(2)}`;
      const sourcePortfolioName = isPayingNGN ? 'MoniPay Naira Wallet' : 'Polynational Swiss USD';

      const itemsListText = cart.map((it: any) => {
        const itemPriceVal = getProductPriceVal(it);
        const qty = it.quantity ?? it.qty ?? 1;
        const singlePriceStr = isPayingNGN
          ? `₦${Math.round(itemPriceVal * SHOPIT_USD_RATE).toLocaleString()}` 
          : `$${itemPriceVal.toLocaleString()}`;
        const rowTotalStr = isPayingNGN
          ? `₦${Math.round(itemPriceVal * SHOPIT_USD_RATE * qty).toLocaleString()}`
          : `$${(itemPriceVal * qty).toLocaleString()}`;
        const originLabel = it.market === 'NGN' ? 'Local' : 'US';
        const specNote =
          it.category === 'Electronics' && it.electronicsSubType === 'device' && it.deviceUsability === 'usable'
            ? ` (${it.deviceModelType === 'Android' ? (it.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME) : (it.deviceModelType || 'iPhone 17 Pro')} • ${formatChassisColorLabel(it.deviceColor)} • ${it.deviceStorage || '64GB'})`
            : it.category === 'Electronics' && it.electronicsSubType === 'system' && it.systemSpec
              ? ` (${it.systemSpec.brand} • ${it.systemSpec.osName} • ${it.systemSpec.processor} • ${it.systemSpec.storage})`
              : '';
        return `- ${it.name} [${originLabel}]${specNote} [Qty: ${qty} x ${singlePriceStr} = ${rowTotalStr}]`;
      }).join('\n');

      const deliveryTimelineNote =
        orderCurrency === 'USD'
          ? `1. International transit to Nigeria: ${order.shipToNigeriaDays} days (an email will notify you upon arrival in Nigeria).\n2. Local delivery (${order.deliveryWorkingDays} working days, excluding weekends) starts once it arrives in Nigeria (est. ${etaStr}).`
          : `Your Naira order will be delivered within ${order.deliveryWorkingDays} working days (estimated delivery: ${etaStr}, excluding weekends). An email will be sent once delivered to your Storage App.`;

      // Send transactional mail details
      window.dispatchEvent(new CustomEvent('send_virtual_mail', {
        detail: {
          sender: 'Shopit Store',
          senderEmail: 'orders@shopit.com',
          senderPhoto: '🛒',
          toName: myName,
          toEmail: myEmail,
          subject: 'Your Shopit Purchase Receipt',
          preview: `Receipt for ${cart.length} item(s) • Total Paid: ${exactAmountString} (incl. ${feeString} delivery)`,
          body: `Dear ${myName},\n\nYour payment has been cleared successfully.\n\nOrder & Receipt Details:\n- Invoice No: ${receiptNo}\n- Sourced Portfolio: ${sourcePortfolioName}\n- Subtotal: ${subtotalString}\n- Delivery Fee: ${feeString}\n- Total Paid: ${exactAmountString}\n- Status: CONFIRMED & SCHEDULED\n\nPurchased Items:\n${itemsListText}\n\nDelivery Schedule:\n${deliveryTimelineNote}\n\nThank you for shopping on Shopit!\nCustomer Checkout Operations`
        }
      }));

      onTriggerNotification(
        "Shopit Store",
        orderCurrency === 'USD'
          ? `Paid ${exactAmountString}! Ships to Nigeria in ${order.shipToNigeriaDays} days.`
          : `Paid ${exactAmountString}! Delivery in ${order.deliveryWorkingDays} working days (${etaStr}).`
      );

      // Reset cart
      setCart([]);
      localStorage.setItem('shopit_cart', JSON.stringify([]));

      // Reload checkout registers
      window.dispatchEvent(new Event('shopit_cart_updated'));

      setCheckoutStep('receipt');
    };

    const handleAutofillCard = (type: 'monipay' | 'polynational') => {
      // Find dynamic cards first
      const matches = savedCards.filter(c => c.type === type);
      if (matches.length > 0) {
        setCheckoutCardNum(matches[0].number);
      } else {
        setCheckoutCardNum(type === 'monipay' ? '4352 9012 3345 6178' : '5543 9012 5543 1892');
      }
    };

    const handleCreateProduct = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newProdName.trim() || !newProdPrice.trim()) {
        setShopitAdminNotice({ type: 'error', msg: 'Please enter a product name and price.' });
        return;
      }

      if (newProdCategory === 'Electronics' && newProdElectronicsType === 'device' && !newProdDeviceUsability) {
        setShopitAdminNotice({ type: 'error', msg: 'Please select whether the Electronics Device is Usable or Non-Usable.' });
        return;
      }

      const inputPrice = parseFloat(newProdPrice);
      if (!Number.isFinite(inputPrice) || inputPrice <= 0) {
        setShopitAdminNotice({ type: 'error', msg: 'Please enter a valid price greater than 0.' });
        return;
      }

      const computedUsdPrice = newProdCurrency === 'NGN' ? parseFloat((inputPrice / 1500).toFixed(2)) : inputPrice;
      const defaultFallbackImg = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80';
      const finalImages =
        newProdImages.length > 0
          ? newProdImages.slice(0, MAX_SHOPIT_PRODUCT_IMAGES)
          : [defaultFallbackImg];

      const isDevice = newProdCategory === 'Electronics' && newProdElectronicsType === 'device';
      const isSystem = newProdCategory === 'Electronics' && newProdElectronicsType === 'system';
      const isUsable = isDevice && newProdDeviceUsability === 'usable';
      const builtSystemSpec: ComputerSystemSpec | undefined = isSystem
        ? {
            brand: newProdSysBrand,
            osName: newProdSysBrand === 'iMac' ? 'macOS' : newProdSysWindows,
            storage: newProdSysStorage,
            color: newProdSysColor,
            inputMode: newProdSysInputMode,
            biometrics: newProdSysBiometrics,
            processor: newProdSysProcessor,
            profileSetupComplete: false,
          }
        : undefined;

      const created: ShopitProduct = {
        id: 'p_custom_' + Date.now(),
        name: newProdName.trim(),
        usdPrice: computedUsdPrice,
        price: computedUsdPrice * 1500,
        category: newProdCategory,
        units: parseInt(newProdStock) || 10,
        stock: parseInt(newProdStock) || 10,
        image: finalImages[0],
        images: finalImages,
        description: newProdDesc.trim() || "Elite performance item designed with high-quality custom specifications.",
        rating: parseFloat(newProdRating) || 4.8,
        ...(isDevice
          ? {
              electronicsSubType: 'device' as const,
              deviceUsability: newProdDeviceUsability as DeviceUsability,
                  ...(isUsable
                    ? {
                        deviceModelType: newProdDeviceModel,
                        deviceColor: newProdDeviceColor,
                        deviceStorage: newProdDeviceStorage,
                        ...(newProdDeviceModel === 'Android'
                          ? {
                              androidPhoneName: newProdAndroidName.trim() || newProdName.trim() || DEFAULT_ANDROID_PHONE_NAME,
                              androidCameraType: newProdAndroidCamera,
                              androidInterfaceType: newProdAndroidInterface,
                              androidBatteryMah: newProdAndroidBattery,
                              androidHasSideFingerprint: newProdAndroidHasSideFingerprint,
                            }
                          : {}),
                      }
                    : {}),
            }
          : isSystem && builtSystemSpec
            ? {
                electronicsSubType: 'system' as const,
                systemSpec: builtSystemSpec,
              }
            : {}),
      };

      try {
        await createShopitProductInIDB(created);
        setNewProdName('');
        setNewProdPrice('');
        setNewProdStock('10');
        setNewProdImages([]);
        setNewProdDesc('');
        setNewProdRating('4.8');
        setNewProdCurrency('USD');
        setNewProdElectronicsType('standard');
        setNewProdDeviceUsability('');
        setNewProdDeviceModel('iPhone 17 Pro');
        setNewProdDeviceColor('orange');
        setNewProdDeviceStorage('256GB');
        setNewProdAndroidName('');
        setNewProdAndroidCamera('cam1');
        setNewProdAndroidBattery(5000);
        setNewProdAndroidInterface('waterdrop');
        setNewProdAndroidHasSideFingerprint(false);
        setShopitAdminNotice({
          type: 'success',
          msg: `"${created.name}" published free to Shopit catalog (${finalImages.length} ${finalImages.length === 1 ? 'image' : 'images'}).`,
        });
        onTriggerNotification("Shopit Admin", `Product "${created.name}" published to Shopit catalog!`);
        addLog(`Shopit Admin: Published product ${created.name} directly to IndexedDB (${finalImages.length} images, free).`);
      } catch (err: any) {
        console.error('Failed to save Shopit product to IndexedDB:', err);
        setShopitAdminNotice({
          type: 'error',
          msg: `Could not save product to IndexedDB: ${err?.message || 'Storage error'}`,
        });
      }
    };

    const handleImgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files: File[] = e.target.files ? Array.from(e.target.files) : [];
      e.target.value = '';
      if (files.length === 0) return;

      const remainingSlots = MAX_SHOPIT_PRODUCT_IMAGES - newProdImages.length;
      if (remainingSlots <= 0) {
        setShopitAdminNotice({
          type: 'error',
          msg: `Maximum ${MAX_SHOPIT_PRODUCT_IMAGES} images reached. Remove an image to add another.`,
        });
        return;
      }

      const imageFiles = files.filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) {
        setShopitAdminNotice({ type: 'error', msg: 'Please select valid image files.' });
        return;
      }

      const filesToLoad = imageFiles.slice(0, remainingSlots);
      const skippedCount = imageFiles.length - filesToLoad.length;

      setIsUploadingProdImgs(true);
      try {
        const loadedUrls = await Promise.all(
          filesToLoad.map((file) => readProductImageFileAsDataUrl(file))
        );
        setNewProdImages((prev) => [...prev, ...loadedUrls].slice(0, MAX_SHOPIT_PRODUCT_IMAGES));
        if (skippedCount > 0) {
          setShopitAdminNotice({
            type: 'error',
            msg: `Max ${MAX_SHOPIT_PRODUCT_IMAGES} images allowed. Added ${loadedUrls.length} and skipped ${skippedCount}.`,
          });
        } else {
          setShopitAdminNotice(null);
        }
      } catch {
        setShopitAdminNotice({ type: 'error', msg: 'Some images could not be read. Please try again.' });
      } finally {
        setIsUploadingProdImgs(false);
      }
    };

    // Filtered by Category
    const filteredProds = shopitCategory === 'All' 
      ? products 
      : products.filter(p => p.category.toLowerCase() === shopitCategory.toLowerCase());

    const activeDeliveringCount = shopitOrders.filter(o => !o.delivered).length;

    return (
      <div className={`flex flex-col h-full ${t.bg} relative font-sans select-none overflow-hidden`} id="shopit_app_panel">
        
        {/* PREMIUM UPPER NAVIGATION HEADER */}
        <div className={`px-2.5 pb-3 pt-12 border-b flex items-center justify-between gap-1 z-10 shrink-0 ${t.border} bg-black/15`}>
          <div className="flex items-center gap-1.5 text-left min-w-0">
            <span className="text-sm shrink-0">🛒</span>
            <div className="min-w-0">
              <h2 className={`text-[11px] uppercase tracking-wider ${t.title} leading-none truncate`}>Shopit</h2>
              <span className={`text-[7px] uppercase font-mono tracking-widest leading-none ${t.textMuted}`}>E-Shop</span>
            </div>
          </div>

          {/* Sub-Tabs selection */}
          <div className="flex bg-black/20 p-0.5 rounded-lg border border-white/5 gap-0.5 shrink-0">
            <button
              id="shopit_tab_store_btn"
              onClick={() => { setShopitTab('store'); }}
              className={`px-1.5 py-1 rounded text-[7.5px] font-bold uppercase transition cursor-pointer ${shopitTab === 'store' ? t.accentBg : 'text-zinc-400 hover:text-white'}`}
            >
              Store
            </button>
            <button
              id="shopit_tab_cart_btn"
              onClick={() => { setShopitTab('cart'); }}
              className={`px-1.5 py-1 rounded text-[7.5px] font-bold uppercase transition flex items-center gap-0.5 cursor-pointer ${shopitTab === 'cart' ? t.accentBg : 'text-zinc-400 hover:text-white'}`}
            >
              <span>Cart</span>
              {totalCartQty > 0 && (
                <span className="px-1 rounded-full bg-[#00C37A] text-black text-[7px] font-black">{totalCartQty}</span>
              )}
            </button>
            <button
              id="shopit_tab_orders_btn"
              onClick={() => { setShopitTab('orders'); }}
              className={`px-1.5 py-1 rounded text-[7.5px] font-bold uppercase transition flex items-center gap-0.5 cursor-pointer ${shopitTab === 'orders' ? t.accentBg : 'text-zinc-400 hover:text-white'}`}
            >
              <span>Orders</span>
              {activeDeliveringCount > 0 && (
                <span className="px-1 rounded-full bg-amber-400 text-black text-[7px] font-black">{activeDeliveringCount}</span>
              )}
            </button>
            <button
              id="shopit_tab_admin_btn"
              onClick={() => { setShopitTab('admin'); }}
              className={`px-1.5 py-1 rounded text-[7.5px] font-bold uppercase transition cursor-pointer ${shopitTab === 'admin' ? t.accentBg : 'text-zinc-400 hover:text-white'}`}
            >
              Admin
            </button>
            <button
              id="shopit_tab_settings_btn"
              onClick={() => { setShopitTab('settings'); }}
              className={`px-1.5 py-1 rounded text-[7.5px] font-bold uppercase transition cursor-pointer ${shopitTab === 'settings' ? t.accentBg : 'text-zinc-400 hover:text-white'}`}
            >
              Set
            </button>
          </div>
        </div>

        {/* PRIMARY VIEWPORTS */}
        {shopitTab === 'store' ? (
          <div className="flex-1 flex flex-col overflow-hidden relative" id="shopit_storefront_body">
            
            {/* Left Side Product Space */}
            <div className="flex-1 overflow-y-auto p-3 flex flex-col space-y-3">
              
              {/* Dynamic Market Selection Banner */}
              <div className={`p-2.5 rounded-2xl ${t.bgCard} flex items-center justify-between shrink-0 text-left`}>
                <div className="space-y-0.5 text-left">
                  <span className="text-[7.5px] uppercase tracking-wider font-extrabold bg-[#00C37A]/10 text-[#00C37A] border border-[#00C37A]/25 px-2 py-0.5 rounded-full inline-block">Center Sourcing</span>
                  <h3 className="text-[11px] font-extrabold text-white">Active Purchasing Node</h3>
                </div>

                <div className="flex bg-black/20 rounded-xl p-0.5 border border-white/5 shrink-0">
                  <button
                    onClick={() => {
                      setShopitMarket('local');
                      onTriggerNotification("Shopit Exchange", "Sourced Market set to Local Centre (eNaira prices).");
                    }}
                    className={`px-3 py-1 text-[8.5px] font-black uppercase rounded-lg transition ${shopitMarket === 'local' ? 'bg-[#00C37A] text-black shadow' : 'text-zinc-400'}`}
                  >
                    <span className="font-sans font-bold">₦</span> eNaira
                  </button>
                  <button
                    onClick={() => {
                      setShopitMarket('international');
                      onTriggerNotification("Shopit Exchange", "Sourced Market set to Global Imports ($ USD prices).");
                    }}
                    className={`px-3 py-1 text-[8.5px] font-black uppercase rounded-lg transition ${shopitMarket === 'international' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400'}`}
                  >
                    $ USD
                  </button>
                </div>
              </div>

              {/* HORIZONTAL CATEGORY SCROLLER BAR */}
              <div className="shrink-0 flex flex-col text-left space-y-1">
                <span className={`text-[8px] font-bold uppercase font-sans tracking-wide ${t.textMuted} px-1`}>Top Categories</span>
                <div className="scroll-smooth overflow-x-auto whitespace-nowrap flex gap-1.5 scrollbar-none py-1 px-1" id="shopit_category_scroller">
                  {['All', 'Clothes', 'Electronics', 'Cars', 'Food', 'Beauty', 'Collectibles'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setShopitCategory(cat)}
                      className={`inline-block py-1 px-3 text-[9px] font-bold rounded-lg transition uppercase tracking-wider shrink-0 cursor-pointer ${
                        shopitCategory === cat 
                          ? 'bg-indigo-650 text-white shadow-md border border-indigo-500/30 font-extrabold' 
                          : `${t.bgCard} text-inherit opacity-75 hover:opacity-100`
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* PRODUCTS DYNAMIC CSS GRID */}
              <div className="grid grid-cols-2 gap-2.5" id="shopit_grid_container">
                {filteredProds.length === 0 ? (
                  <div className="col-span-2 py-12 px-4 flex flex-col items-center justify-center text-center space-y-3 bg-black/30 rounded-2xl border border-dashed border-white/10 my-4">
                    <div className="w-12 h-12 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-black text-white uppercase tracking-wider">No products available yet</p>
                      <p className="text-[9px] text-zinc-400 max-w-[240px] leading-relaxed">
                        The marketplace is currently empty. Switch to the Admin tab to upload a new product listing for free.
                      </p>
                    </div>
                  </div>
                ) : (
                  filteredProds.map(prod => {
                    const cardImages = Array.isArray(prod.images) && prod.images.length > 0 ? prod.images : [prod.image];
                    return (
                    <div 
                      id={`shopit_item_${prod.id}`}
                      key={prod.id} 
                      className={`p-2 rounded-2xl flex flex-col justify-between transition hover:scale-98 ${t.bgCard} border ${t.border}`}
                    >
                      {/* Visual Card Trigger */}
                      <div
                        className="space-y-2 text-left cursor-pointer"
                        onClick={() => {
                          setSelectedProductImageIdx(0);
                          setSelectedProduct(prod);
                        }}
                      >
                        <div className="w-full h-44 rounded-lg overflow-hidden bg-zinc-950/25 relative border border-white/5 flex items-center justify-center">
                          <img 
                            src={cardImages[0] || prod.image} 
                            alt={prod.name} 
                            referrerPolicy="no-referrer"
                            className="max-w-full max-h-full object-contain select-none pointer-events-none" 
                          />
                          <span className={`absolute top-1.5 right-1.5 text-[7px] font-bold px-1.5 py-0.5 rounded-full uppercase ${t.pill}`}>
                            {prod.category}
                          </span>
                          {cardImages.length > 1 && (
                            <span className="absolute bottom-1.5 left-1.5 text-[7.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-black/75 text-white border border-white/15 flex items-center gap-1">
                              <Camera className="w-2.5 h-2.5 text-indigo-300" />
                              {cardImages.length}
                            </span>
                          )}
                        </div>
                        <div className="space-y-0.5 text-left">
                          <h4 className="text-[10px] font-black leading-snug truncate text-white" title={prod.name}>{prod.name}</h4>
                          <div className="flex justify-between items-center text-[10.5px] font-extrabold mt-0.5 text-left">
                            <span className="text-amber-400 font-sans font-black">{getProductPriceDisplay(prod)}</span>
                            <span className={`text-[8px] px-1 rounded ${(prod.units ?? prod.stock ?? 0) > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                              {(prod.units ?? prod.stock ?? 0) > 0 ? `${prod.units ?? prod.stock} left` : 'Out'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        id={`shopit_add_btn_${prod.id}`}
                        onClick={() => handleAddToCart(prod)}
                        className="w-full mt-2.5 py-1.5 bg-indigo-650 hover:bg-indigo-600 text-white font-black text-[9px] rounded-xl tracking-wider uppercase transition active:scale-95 cursor-pointer text-center"
                      >
                        Add To Cart
                      </button>
                    </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : shopitTab === 'cart' ? (
          /* DEDICATED CART MENU & CROSS-CURRENCY CHECKOUT */
          <div className="flex-1 flex flex-col overflow-hidden" id="shopit_cart_panel">
            <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between shrink-0 bg-black/20">
              <div className="text-left">
                <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                  <span>Shopping Cart ({totalCartQty})</span>
                  {hasMixedMarketCart && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[7px] font-extrabold uppercase">
                      US + Local
                    </span>
                  )}
                </h3>
                <p className={`text-[8px] ${t.textMuted}`}>
                  Same item added in US &amp; Local markets stays separated here
                </p>
              </div>
              {cart.length > 0 && (
                <button
                  id="shopit_clear_cart_btn"
                  type="button"
                  onClick={() => setCart([])}
                  className="text-[8.5px] text-rose-400 hover:text-rose-300 font-bold cursor-pointer uppercase px-2 py-1 rounded-lg bg-rose-500/10 border border-rose-500/20"
                >
                  Clear All
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {cart.length === 0 ? (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-4 space-y-2.5">
                  <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xl">
                    🛒
                  </div>
                  <p className="text-xs font-bold text-white">Your Cart is Empty</p>
                  <p className="text-[9px] text-zinc-400 max-w-[210px] leading-relaxed">
                    Add products from the Store tab under $ USD or ₦ eNaira — they will appear here for checkout.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShopitTab('store')}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[9.5px] font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    Browse Store
                  </button>
                </div>
              ) : (
                cart.map((it) => {
                  const key = resolveCartKey(it);
                  const isLocalLine = it.market === 'NGN';
                  const qty = it.quantity ?? it.qty ?? 1;
                  const unitUsd = getProductPriceVal(it);
                  const linePriceText = isLocalLine
                    ? `₦${Math.round(unitUsd * SHOPIT_USD_RATE * qty).toLocaleString()}`
                    : `$${Number((unitUsd * qty).toFixed(2)).toLocaleString()}`;
                  const thumb = (Array.isArray(it.images) && it.images[0]) || it.image;

                  return (
                    <div
                      id={`cart_item_${key}`}
                      key={key}
                      className={`p-2.5 rounded-2xl border flex items-center gap-2.5 text-left ${t.bgCard}`}
                    >
                      <img
                        src={thumb}
                        alt={it.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-xl object-cover bg-black/40 border border-white/10 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[10px] font-black text-white truncate">{it.name}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`text-[7px] font-extrabold uppercase px-1.5 py-0.5 rounded-full border ${
                              isLocalLine
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-indigo-500/20 text-indigo-300 border-indigo-400/30'
                            }`}
                          >
                            {isLocalLine ? '🇳🇬 Local · ₦' : '🇺🇸 US · $'}
                          </span>
                          <span className="text-[9px] font-black text-amber-400 font-mono">
                            {linePriceText}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(key, -1)}
                            className="w-5 h-5 rounded-md bg-black/40 border border-white/10 text-white text-[10px] font-black flex items-center justify-center cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-[9.5px] font-bold text-white font-mono min-w-[16px] text-center">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartItemQty(key, 1)}
                            className="w-5 h-5 rounded-md bg-black/40 border border-white/10 text-white text-[10px] font-black flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        id={`cart_delete_btn_${key}`}
                        type="button"
                        onClick={() => removeFromCart(key)}
                        className="text-rose-400 hover:text-rose-300 p-1.5 cursor-pointer text-xs font-bold shrink-0"
                        title="Remove from cart"
                      >
                        &times;
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-3 bg-slate-950/95 border-t border-white/10 shrink-0 space-y-2.5 text-left">
                <div className="space-y-1 text-[9px]">
                  <div className="flex justify-between items-center text-zinc-400">
                    <span>Cart Breakdown:</span>
                    <span className="font-bold text-zinc-200">
                      {usCartQty > 0 ? `${usCartQty} US` : ''}
                      {hasMixedMarketCart ? ' + ' : ''}
                      {localCartQty > 0 ? `${localCartQty} Local` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-zinc-400">
                    <span>Goods Subtotal ($ USD equiv):</span>
                    <span className="text-white font-bold font-mono">${cartSubtotalUSD.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-zinc-400">
                    <span>Goods Subtotal (₦ NGN equiv):</span>
                    <span className="text-[#00C37A] font-bold font-mono">₦{cartSubtotalNGN.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  id="shopit_cart_checkout_btn"
                  type="button"
                  onClick={() => {
                    setCheckoutPayCurrency(localCartQty > 0 && usCartQty === 0 ? 'NGN' : 'USD');
                    setIsCartPaymentSelectOpen(true);
                  }}
                  className="w-full py-2.5 px-3 bg-[#00C37A] hover:bg-[#00B06F] text-black font-black text-[10px] uppercase tracking-wider rounded-xl transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5 shadow-lg"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Checkout ({totalCartQty} {totalCartQty === 1 ? 'Item' : 'Items'})</span>
                </button>
              </div>
            )}
          </div>
        ) : shopitTab === 'orders' ? (
          /* Shopit Delivery & Shipments Tracker */
          <div className="flex-1 overflow-y-auto p-3 space-y-3 pb-8" id="shopit_orders_panel">
            <div className={`p-3.5 rounded-2xl flex flex-col text-left space-y-1 ${t.bgCard}`}>
              <span className="text-[7px] bg-amber-500/15 text-amber-300 border border-amber-500/20 font-black font-mono tracking-wider py-0.5 px-2.5 rounded-full inline-block uppercase self-start">Delivery Logistics</span>
              <h3 className="text-xs font-black text-white mt-1">Order Shipments &amp; Timeline</h3>
              <p className={`text-[9px] leading-normal ${t.textMuted}`}>
                NGN orders arrive in 3–5 working days (Mon–Fri). USD orders ship to Nigeria in 2–3 days first, then 3–5 working days after arrival.
              </p>
            </div>

            {shopitOrders.length === 0 ? (
              <div className={`p-6 rounded-2xl text-center space-y-2 ${t.bgCard}`}>
                <p className="text-xs font-bold text-white">No Shopit orders yet</p>
                <p className="text-[9px] text-zinc-400">Purchased items and delivery schedules will appear here.</p>
              </div>
            ) : (
              shopitOrders.map((ord) => {
                const etaDate = new Date(ord.deliveredAt).toLocaleDateString([], {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                });
                const ngArrivalDate = ord.arrivesNigeriaAt
                  ? new Date(ord.arrivesNigeriaAt).toLocaleDateString([], {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })
                  : null;
                return (
                  <div key={ord.id} className={`p-3 rounded-2xl text-left space-y-2 ${t.bgCard}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black text-white font-mono">{ord.orderNumber}</span>
                      <span
                        className={`text-[7.5px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          ord.delivered
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : ord.status === 'out_for_delivery'
                              ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {ord.delivered
                          ? 'Delivered'
                          : ord.status === 'out_for_delivery'
                            ? `In Nigeria (${ord.deliveryWorkingDays}w days)`
                            : `Shipping to NG (${ord.shipToNigeriaDays}d)`}
                      </span>
                    </div>
                    <div className="text-[8.5px] text-zinc-300 whitespace-pre-line leading-relaxed">
                      {formatShopitOrderLineSummary(ord.items)}
                    </div>
                    <div className="pt-1.5 border-t border-white/10 space-y-0.5 text-[8px] font-mono text-zinc-400">
                      <div className="flex justify-between">
                        <span>Total Paid (incl. Delivery):</span>
                        <strong className="text-[#00C37A]">
                          {ord.currency === 'NGN' ? `₦${ord.totalPaid.toLocaleString()}` : `$${ord.totalPaid.toLocaleString()}`}
                        </strong>
                      </div>
                      {ord.currency === 'USD' && ngArrivalDate && (
                        <div className="flex justify-between">
                          <span>Nigeria Arrival ({ord.shipToNigeriaDays}d):</span>
                          <span className={ord.arrivalEmailSent ? 'text-emerald-300' : 'text-amber-300'}>
                            {ngArrivalDate} {ord.arrivalEmailSent ? '✓' : ''}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>{ord.delivered ? 'Delivered On:' : `Est. Delivery (${ord.deliveryWorkingDays} working days):`}</span>
                        <span className="text-white">{etaDate}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : shopitTab === 'admin' ? (
          /* Admin Catalog Portal View */
          <div className="flex-1 overflow-y-auto p-3 space-y-3 pb-8">
            <div className={`p-4 rounded-2xl flex flex-col text-left space-y-1 ${t.bgCard}`}>
              <span className="text-[7px] bg-[#00C37A]/15 text-[#00C37A] border border-[#00C37A]/20 font-black font-mono tracking-wider py-0.5 px-3 rounded-full inline-block uppercase self-start">Manager Terminal</span>
              <h3 className="text-xs font-black text-white mt-1">Manage Catalog & Upload Products</h3>
              <p className={`text-[9.5px] leading-normal ${t.textMuted}`}>Configure product parameters and upload high-fidelity references into persistent device registers in local storage.</p>
            </div>

            <form onSubmit={handleCreateProduct} className={`p-4 rounded-[24px] text-left space-y-3.5 shadow-xl ${t.bgCard}`}>
              <h3 className="text-[10px] font-black uppercase tracking-wider border-b border-white/5 pb-2 flex items-center gap-1.5 text-white"><Sparkles className="w-3.5 h-3.5 text-amber-400" /> Create Custom Product Form</h3>

              <div className="space-y-3 text-[10px]">
                {/* Product Name */}
                <div className="space-y-1 text-left">
                  <label className="font-bold uppercase opacity-65 text-[7.5px] tracking-wider text-inherit">Product Name</label>
                  <input
                    id="shopit_add_name_input"
                    type="text"
                    required
                    placeholder="e.g. Premium Fleece Jacket"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    className={`w-full rounded-xl p-2.5 text-xs ${t.input}`}
                  />
                </div>

                {/* Grid Price & Stock */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1 text-left">
                    <label className="font-bold uppercase opacity-65 text-[7.5px] tracking-wider">Price / Currency</label>
                    <div className="flex gap-1">
                      <select
                        id="shopit_add_currency_select"
                        value={newProdCurrency}
                        onChange={(e) => setNewProdCurrency(e.target.value as 'USD' | 'NGN')}
                        className={`w-[52px] shrink-0 rounded-xl p-2 px-1 text-xs text-white border border-white/5 cursor-pointer bg-black/40 text-center`}
                      >
                        <option value="USD" className="bg-slate-900">$</option>
                        <option value="NGN" className="bg-slate-900">₦</option>
                      </select>
                      <input
                        id="shopit_add_price_input"
                        type="number"
                        required
                        min="1"
                        placeholder="e.g. 89"
                        value={newProdPrice}
                        onChange={(e) => setNewProdPrice(e.target.value)}
                        className={`flex-1 rounded-xl p-2.5 text-xs ${t.input}`}
                      />
                    </div>
                  </div>
                  <div className="space-y-1 text-left">
                    <label className="font-bold uppercase opacity-65 text-[7.5px] tracking-wider">Initial Stock</label>
                    <input
                      id="shopit_add_stock_input"
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 15"
                      value={newProdStock}
                      onChange={(e) => setNewProdStock(e.target.value)}
                      className={`w-full rounded-xl p-2.5 text-xs ${t.input}`}
                    />
                  </div>
                </div>

                {/* Category select - expanded to support Electronics Device options */}
                <div className="space-y-1 text-left">
                  <label className="font-bold uppercase opacity-65 text-[7.5px] tracking-wider">Category</label>
                  <select
                    id="shopit_add_cat_select"
                    value={newProdCategory}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewProdCategory(val);
                      if (val !== 'Electronics') {
                        setNewProdElectronicsType('standard');
                        setNewProdDeviceUsability('');
                      }
                    }}
                    className={`w-full rounded-xl p-2.5 text-xs text-white ${t.input}`}
                  >
                    <option value="Clothes">Clothes</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Cars">Cars</option>
                    <option value="Food">Food</option>
                    <option value="Beauty">Beauty</option>
                    <option value="Collectibles">Collectibles</option>
                  </select>
                </div>

                {/* Electronics -> Sub-type (Standard vs Device) */}
                {newProdCategory === 'Electronics' && (
                  <div className="space-y-2.5 p-3 rounded-2xl bg-black/25 border border-white/10 animate-fadeIn">
                    <div className="space-y-1 text-left">
                      <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Electronics Option</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'standard' as const, label: 'Standard Item' },
                          { id: 'device' as const, label: 'Device' },
                          { id: 'system' as const, label: 'System' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            id={`shopit_electronics_type_${opt.id}`}
                            type="button"
                            onClick={() => {
                              setNewProdElectronicsType(opt.id);
                              if (opt.id !== 'device') setNewProdDeviceUsability('');
                            }}
                            className={`py-2 px-2 rounded-xl text-[9px] font-extrabold border transition cursor-pointer ${
                              newProdElectronicsType === opt.id
                                ? 'bg-indigo-600 text-white border-indigo-400 shadow'
                                : 'bg-black/30 text-zinc-300 border-white/10 hover:bg-black/45'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* System (Laptop / Desktop) Configurator */}
                    {newProdElectronicsType === 'system' && (
                      <div className="space-y-2.5 pt-2 border-t border-white/10 animate-fadeIn">
                        <div className="space-y-1 text-left">
                          <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">System Brand</label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {SYSTEM_BRAND_OPTIONS.map((brand) => (
                              <button
                                key={brand}
                                type="button"
                                onClick={() => setNewProdSysBrand(brand)}
                                className={`py-1.5 px-2 rounded-xl text-[9px] font-extrabold border transition cursor-pointer ${
                                  newProdSysBrand === brand
                                    ? 'bg-sky-600 text-white border-sky-400'
                                    : 'bg-black/30 text-zinc-300 border-white/10'
                                }`}
                              >
                                {brand}
                              </button>
                            ))}
                          </div>
                          <p className="text-[7px] text-zinc-400">
                            {newProdSysBrand === 'iMac'
                              ? 'Runs macOS with iCloud support on new profiles.'
                              : 'Runs Windows (Win 7–9 have larger bezels; Win 11 is ultra-thin).'}
                          </p>
                        </div>

                        {newProdSysBrand !== 'iMac' && (
                          <div className="space-y-1 text-left">
                            <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Windows Version</label>
                            <select
                              value={newProdSysWindows}
                              onChange={(e) => setNewProdSysWindows(e.target.value as WindowsVersion)}
                              className={`w-full rounded-xl p-2 text-[10px] font-bold ${t.input}`}
                            >
                              {WINDOWS_VERSION_OPTIONS.map((w) => (
                                <option key={w} value={w}>{w}</option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1 text-left">
                            <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Storage</label>
                            <select
                              value={newProdSysStorage}
                              onChange={(e) => setNewProdSysStorage(e.target.value as SystemStorageCapacity)}
                              className={`w-full rounded-xl p-2 text-[10px] font-bold ${t.input}`}
                            >
                              {SYSTEM_STORAGE_OPTIONS.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1 text-left">
                            <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Processor</label>
                            <select
                              value={newProdSysProcessor}
                              onChange={(e) => setNewProdSysProcessor(e.target.value as SystemProcessor)}
                              className={`w-full rounded-xl p-2 text-[10px] font-bold ${t.input}`}
                            >
                              {SYSTEM_PROCESSOR_OPTIONS.map((p) => (
                                <option key={p.id} value={p.id}>{p.id} ({p.speedLabel})</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="space-y-1 text-left">
                          <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">System Color</label>
                          <div className="flex flex-wrap gap-1.5">
                            {SYSTEM_COLOR_OPTIONS.map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setNewProdSysColor(c.id)}
                                className={`px-2 py-1 rounded-lg border text-[8.5px] font-bold flex items-center gap-1 cursor-pointer ${
                                  newProdSysColor === c.id
                                    ? 'bg-white/15 border-sky-400 text-white'
                                    : 'bg-black/30 border-white/10 text-zinc-300'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-white/30"
                                  style={{ background: c.swatch }}
                                />
                                {c.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1 text-left">
                          <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Input Mode</label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {[
                              { id: 'touch-and-mouse' as const, label: 'Touch & Mouse' },
                              { id: 'mouse-only' as const, label: 'Mouse Only' },
                            ].map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setNewProdSysInputMode(m.id)}
                                className={`py-1.5 px-2 rounded-xl text-[9px] font-extrabold border cursor-pointer ${
                                  newProdSysInputMode === m.id
                                    ? 'bg-[#00C37A] text-black border-emerald-300'
                                    : 'bg-black/30 text-zinc-300 border-white/10'
                                }`}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-1 text-left">
                          <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Biometrics</label>
                          <div className="grid grid-cols-2 gap-1.5">
                            {SYSTEM_BIOMETRICS_OPTIONS.map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => setNewProdSysBiometrics(b.id)}
                                className={`py-1.5 px-2 rounded-xl text-[9px] font-extrabold border text-left cursor-pointer ${
                                  newProdSysBiometrics === b.id
                                    ? 'bg-indigo-500 text-white border-indigo-300'
                                    : 'bg-black/30 text-zinc-300 border-white/10'
                                }`}
                              >
                                <div>{b.label}</div>
                                <div className="text-[7px] opacity-80 font-normal">{b.desc}</div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Device -> Usable vs Non-Usable */}
                    {newProdElectronicsType === 'device' && (
                      <div className="space-y-2.5 pt-1 border-t border-white/10">
                        <div className="space-y-1 text-left">
                          <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Device Usability</label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { id: 'usable' as const, label: 'Usable' },
                              { id: 'non-usable' as const, label: 'Non-Usable' },
                            ].map((u) => (
                              <button
                                key={u.id}
                                id={`shopit_device_usability_${u.id}`}
                                type="button"
                                onClick={() => setNewProdDeviceUsability(u.id)}
                                className={`py-2 px-2.5 rounded-xl text-[9.5px] font-extrabold border transition cursor-pointer ${
                                  newProdDeviceUsability === u.id
                                    ? 'bg-[#00C37A] text-black border-emerald-300 shadow'
                                    : 'bg-black/30 text-zinc-300 border-white/10 hover:bg-black/45'
                                }`}
                              >
                                {u.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Usable Device -> Phone Type, Android Specs (if Android), Color, Storage */}
                        {newProdDeviceUsability === 'usable' && (() => {
                          const modelColors = getColorsForDeviceModel(newProdDeviceModel);
                          const modelStorages = getStorageOptionsForDeviceModel(newProdDeviceModel);
                          const isCreatingAndroid = newProdDeviceModel === 'Android';
                          return (
                            <div className="space-y-3 pt-2 border-t border-white/10 animate-fadeIn">
                              <div className="space-y-1 text-left">
                                <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Phone Type</label>
                                <select
                                  id="shopit_device_model_select"
                                  value={newProdDeviceModel}
                                  onChange={(e) => {
                                    const nextModel = e.target.value as ShopitDeviceModelLabel;
                                    setNewProdDeviceModel(nextModel);
                                    const allowedColors = getColorsForDeviceModel(nextModel);
                                    if (!allowedColors.some((c) => c.id === newProdDeviceColor)) {
                                      setNewProdDeviceColor(allowedColors[0]?.id || 'orange');
                                    }
                                    const allowedStorages = getStorageOptionsForDeviceModel(nextModel);
                                    if (!allowedStorages.includes(newProdDeviceStorage)) {
                                      setNewProdDeviceStorage(allowedStorages[0] || '256GB');
                                    }
                                  }}
                                  className={`w-full rounded-xl p-2 text-xs text-white ${t.input}`}
                                >
                                  <option value="Android">Android (Custom Android)</option>
                                  <option value="Samsung Z Fold 8">Samsung Z Fold 8</option>
                                  <option value="iPhone 16 Pro">16 Pro (iPhone 16 Pro)</option>
                                  <option value="iPhone 16 Plus">16 Plus (iPhone 16 Plus)</option>
                                  <option value="iPhone 16">16 (iPhone 16)</option>
                                  <option value="iPhone 17 Pro">17 Pro (iPhone 17 Pro)</option>
                                  <option value="iPhone 17 Air">17 Air (iPhone 17 Air)</option>
                                  <option value="iPhone 18 Pro">18 Pro (iPhone 18 Pro)</option>
                                </select>
                              </div>

                              {isCreatingAndroid && (
                                <>
                                  {/* Android Phone Name */}
                                  <div className="space-y-1 text-left">
                                    <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">
                                      Android Phone Name (Shows on Back &amp; Settings)
                                    </label>
                                    <input
                                      id="shopit_android_name_input"
                                      type="text"
                                      placeholder="e.g. Samsung Galaxy A56, Tecno Pop 10"
                                      value={newProdAndroidName}
                                      onChange={(e) => setNewProdAndroidName(e.target.value)}
                                      className={`w-full rounded-xl p-2 text-xs ${t.input}`}
                                    />
                                  </div>

                                  {/* Camera Types 1-9 with live side-by-side preview */}
                                  <div className="space-y-1.5 text-left">
                                    <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">
                                      Camera Type (Preview Before Selecting)
                                    </label>
                                    <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                                      {ANDROID_CAMERA_OPTIONS.map((cam) => {
                                        const active = newProdAndroidCamera === cam.id;
                                        return (
                                          <button
                                            key={cam.id}
                                            id={`shopit_android_cam_${cam.id}`}
                                            type="button"
                                            onClick={() => setNewProdAndroidCamera(cam.id)}
                                            className={`w-full p-2 rounded-xl border flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                                              active
                                                ? 'bg-emerald-500/15 border-[#00C37A] text-white'
                                                : 'bg-black/30 border-white/10 text-zinc-300 hover:bg-black/45'
                                            }`}
                                          >
                                            <div className="min-w-0 flex-1">
                                              <p className="text-[9.5px] font-black leading-tight">{cam.label}</p>
                                              <p className="text-[7.5px] text-zinc-400 truncate mt-0.5">{cam.subtitle}</p>
                                            </div>
                                            <div className="shrink-0 p-1 rounded-lg bg-slate-900/90 border border-white/10">
                                              <AndroidCameraModulePreview cameraType={cam.id} variant="mini" />
                                            </div>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </>
                              )}

                              <div className="space-y-1 text-left">
                                <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Storage</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {modelStorages.map((cap) => {
                                    const active = newProdDeviceStorage === cap;
                                    return (
                                      <button
                                        key={cap}
                                        id={`shopit_device_storage_${cap}`}
                                        type="button"
                                        onClick={() => setNewProdDeviceStorage(cap)}
                                        className={`py-1.5 rounded-xl border text-[9.5px] font-extrabold font-mono transition cursor-pointer ${
                                          active
                                            ? 'bg-indigo-600 text-white border-indigo-400'
                                            : 'bg-black/30 text-zinc-300 border-white/10'
                                        }`}
                                      >
                                        {cap}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {isCreatingAndroid && (
                                <div className="space-y-1 text-left">
                                  <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">
                                    Battery Capacity (mAh)
                                  </label>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {ANDROID_BATTERY_OPTIONS.map((mah) => {
                                      const active = newProdAndroidBattery === mah;
                                      return (
                                        <button
                                          key={mah}
                                          id={`shopit_android_battery_${mah}`}
                                          type="button"
                                          onClick={() => setNewProdAndroidBattery(mah)}
                                          className={`py-1.5 rounded-xl border text-[8.5px] font-extrabold font-mono transition cursor-pointer ${
                                            active
                                              ? 'bg-[#00C37A] text-black border-emerald-300'
                                              : 'bg-black/30 text-zinc-300 border-white/10'
                                          }`}
                                        >
                                          {mah} mAh
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              <div className="space-y-1 text-left">
                                <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">Color</label>
                                <div className={`grid gap-1.5 ${modelColors.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
                                  {modelColors.map((col) => {
                                    const active = newProdDeviceColor === col.id;
                                    return (
                                      <button
                                        key={col.id}
                                        id={`shopit_device_color_${col.id}`}
                                        type="button"
                                        onClick={() => setNewProdDeviceColor(col.id)}
                                        className={`py-1.5 px-1.5 rounded-xl border flex flex-col items-center gap-1 transition cursor-pointer ${
                                          active
                                            ? 'bg-white/15 border-[#00C37A] text-white'
                                            : 'bg-black/30 border-white/10 text-zinc-300'
                                        }`}
                                      >
                                        <span
                                          className="w-4 h-4 rounded-full border border-white/30"
                                          style={{ background: col.swatchStyle }}
                                        />
                                        <span className="text-[8.5px] font-bold leading-tight text-center">{col.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {isCreatingAndroid && (
                                <div className="space-y-1.5 text-left">
                                  <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">
                                    Main Interface (Big Bezels · No Dynamic Island)
                                  </label>
                                  <div className="grid grid-cols-2 gap-2">
                                    {ANDROID_INTERFACE_OPTIONS.map((iface) => {
                                      const active = newProdAndroidInterface === iface.id;
                                      return (
                                        <button
                                          key={iface.id}
                                          id={`shopit_android_interface_${iface.id}`}
                                          type="button"
                                          onClick={() => setNewProdAndroidInterface(iface.id)}
                                          className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
                                            active
                                              ? 'bg-indigo-600/25 border-indigo-400 text-white'
                                              : 'bg-black/30 border-white/10 text-zinc-300'
                                          }`}
                                        >
                                          <AndroidInterfacePreview interfaceType={iface.id} />
                                          <div className="text-center">
                                            <p className="text-[9px] font-black leading-tight">{iface.label}</p>
                                            <p className="text-[7px] text-zinc-400 leading-tight mt-0.5">{iface.subtitle}</p>
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {isCreatingAndroid && (
                                <div className="space-y-1.5 text-left">
                                  <label className="font-bold uppercase opacity-75 text-[7.5px] tracking-wider block">
                                    Side Fingerprint Sensor
                                  </label>
                                  <div className="grid grid-cols-2 gap-2">
                                    <button
                                      id="shopit_android_side_fp_yes"
                                      type="button"
                                      onClick={() => setNewProdAndroidHasSideFingerprint(true)}
                                      className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 text-[10px] font-bold transition cursor-pointer ${
                                        newProdAndroidHasSideFingerprint
                                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                                          : 'bg-black/30 border-white/10 text-zinc-300'
                                      }`}
                                    >
                                      <Fingerprint className="w-3.5 h-3.5" />
                                      Yes
                                    </button>
                                    <button
                                      id="shopit_android_side_fp_no"
                                      type="button"
                                      onClick={() => setNewProdAndroidHasSideFingerprint(false)}
                                      className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 text-[10px] font-bold transition cursor-pointer ${
                                        !newProdAndroidHasSideFingerprint
                                          ? 'bg-zinc-700/60 border-zinc-400 text-white'
                                          : 'bg-black/30 border-white/10 text-zinc-300'
                                      }`}
                                    >
                                      No
                                    </button>
                                  </div>
                                  <p className="text-[7px] text-zinc-400 leading-snug">
                                    When Yes, user can manually activate instant side power-button fingerprint unlock in Settings.
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                )}

                {/* Rating, Description & Images — shown once Electronics Device usability (if Device) is selected */}
                {(newProdCategory !== 'Electronics' ||
                  newProdElectronicsType !== 'device' ||
                  newProdDeviceUsability !== '') && (
                  <>
                {/* Rating & Short description fields */}
                <div className="grid grid-cols-2 gap-3 animate-fadeIn">
                  <div className="space-y-1 text-left">
                    <label className="font-bold uppercase opacity-65 text-[7.5px] tracking-wider">Rating (1.0 - 5.0)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={newProdRating}
                      onChange={(e) => setNewProdRating(e.target.value)}
                      className={`w-full rounded-xl p-2.5 text-xs ${t.input}`}
                    />
                  </div>
                  <div className="space-y-1 text-left">
                    <label className="font-bold uppercase opacity-65 text-[7.5px] tracking-wider">Short Description</label>
                    <input
                      type="text"
                      placeholder="e.g. 100% Merino wool"
                      value={newProdDesc}
                      onChange={(e) => setNewProdDesc(e.target.value)}
                      className={`w-full rounded-xl p-2.5 text-xs ${t.input}`}
                    />
                  </div>
                </div>

                {/* Custom Multi-Image File Upload box (up to 10 images) */}
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center justify-between">
                    <label className="font-bold uppercase opacity-65 text-[7.5px] tracking-wider text-zinc-400">
                      Product Images (Up to {MAX_SHOPIT_PRODUCT_IMAGES})
                    </label>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[8px] font-black px-1.5 py-0.5 rounded-full ${
                          newProdImages.length >= MAX_SHOPIT_PRODUCT_IMAGES
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-indigo-500/20 text-indigo-300'
                        }`}
                      >
                        {newProdImages.length} / {MAX_SHOPIT_PRODUCT_IMAGES}
                      </span>
                      {newProdImages.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewProdImages([]);
                            setShopitAdminNotice(null);
                          }}
                          className="text-[8px] font-bold text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                  </div>
                  <div
                    className={`border border-dashed rounded-xl p-3.5 text-center transition relative flex flex-col items-center ${t.border} ${
                      newProdImages.length >= MAX_SHOPIT_PRODUCT_IMAGES
                        ? 'opacity-50 cursor-not-allowed'
                        : 'cursor-pointer hover:bg-black/10'
                    }`}
                  >
                    <input
                      id="shopit_add_img_file"
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={newProdImages.length >= MAX_SHOPIT_PRODUCT_IMAGES || isUploadingProdImgs}
                      onChange={handleImgUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                    />
                    <ArrowDown className="w-5 h-5 text-indigo-400 mb-1" />
                    <span className="text-[9px] font-bold text-zinc-300">
                      {isUploadingProdImgs
                        ? 'Processing images...'
                        : newProdImages.length >= MAX_SHOPIT_PRODUCT_IMAGES
                          ? `Maximum ${MAX_SHOPIT_PRODUCT_IMAGES} images reached`
                          : 'Tap to select 1–10 product images'}
                    </span>
                    <span className="text-[7.5px] text-zinc-500 mt-0.5">
                      Saved locally in IndexedDB • Tap a photo to set as cover
                    </span>
                  </div>

                  {newProdImages.length > 0 && (
                    <div className="grid grid-cols-5 gap-1.5 mt-2">
                      {newProdImages.map((imgUrl, idx) => (
                        <div
                          key={`${idx}_${imgUrl.slice(0, 24)}`}
                          className={`relative aspect-square rounded-lg overflow-hidden border bg-black/40 group ${
                            idx === 0 ? 'border-emerald-400 ring-1 ring-emerald-400/50' : 'border-white/15'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`Upload ${idx + 1}`}
                            onClick={() => {
                              if (idx === 0) return;
                              setNewProdImages((prev) => {
                                const picked = prev[idx];
                                return [picked, ...prev.filter((_, i) => i !== idx)];
                              });
                            }}
                            title={idx === 0 ? 'Cover image' : 'Tap to set as cover'}
                            className="w-full h-full object-cover cursor-pointer"
                          />
                          {idx === 0 && (
                            <span className="absolute bottom-0 inset-x-0 bg-emerald-500/90 text-black text-[6.5px] font-black uppercase text-center py-0.5 pointer-events-none">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setNewProdImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Remove image ${idx + 1}`}
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 hover:bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center cursor-pointer"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                  </>
                )}

                {shopitAdminNotice && (
                  <div
                    className={`p-2.5 rounded-xl text-[9px] font-bold flex items-center gap-1.5 border ${
                      shopitAdminNotice.type === 'success'
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    {shopitAdminNotice.type === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="flex-1">{shopitAdminNotice.msg}</span>
                  </div>
                )}
              </div>

              <button
                id="shopit_add_submit_btn"
                type="submit"
                disabled={isUploadingProdImgs || (newProdCategory === 'Electronics' && newProdElectronicsType === 'device' && !newProdDeviceUsability)}
                className="w-full py-2.5 bg-indigo-650 hover:bg-indigo-600 disabled:opacity-50 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition duration-150 shadow-md cursor-pointer text-center"
              >
                Publish Product (Free)
              </button>
            </form>
          </div>
        ) : (
          /* Custom Settings and Credit Cards Sub-Tab inside Shopit app */
          <div className="flex-1 overflow-y-auto p-3 space-y-4 pb-12 text-left" id="shopit_settings_panel">
            
            {/* Theme Customization Section */}
            <div className={`p-4 rounded-[24px] ${t.bgCard} space-y-3`}>
              <h3 className="text-[11px] font-black uppercase tracking-wider text-white border-b border-white/5 pb-1.5 text-left">Customize Styling Themes</h3>
              <p className="text-[9px] text-zinc-400 leading-normal text-left">Switch the active visual interface style of Shopit instantly. Adjust layouts to suit your context.</p>
              
              <div className="grid grid-cols-2 gap-2 text-left">
                {[
                  { id: 'cosmic', name: '🪐 Cosmic Dark', styles: 'bg-slate-950 border-slate-700 text-slate-100' },
                  { id: 'amber', name: '🌾 Warm Amber', styles: 'bg-[#FAF7F0] border-[#E4D9C4] text-[#4A3E3D]' },
                  { id: 'cyber', name: '📟 Cyber Terminal', styles: 'bg-black border-[#00FF66] text-[#00FF66]' },
                  { id: 'blush', name: '🌷 Blush Pink', styles: 'bg-[#FFF5F5] border-[#F2D7D9] text-[#5C3D46]' }
                ].map(th => (
                  <button
                    key={th.id}
                    onClick={() => {
                      setShopitTheme(th.id);
                      onTriggerNotification("Theme Setup", `Visual environment updated to ${th.name}!`);
                    }}
                    className={`p-2.5 rounded-xl border text-[9.5px] font-bold text-center transition flex justify-between items-center cursor-pointer ${th.styles} ${shopitTheme === th.id ? 'ring-2 ring-indigo-500' : 'opacity-80 hover:opacity-100'}`}
                  >
                    <span>{th.name}</span>
                    {shopitTheme === th.id && <span className="text-xs">✓</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Product Inventory Deletion Segment */}
            <div className={`p-4 rounded-[24px] ${t.bgCard} space-y-4`}>
              <div className="border-b border-white/5 pb-2 text-left">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-white">Active Product Catalog</h3>
                <p className="text-[9px] text-zinc-400 mt-1">Permanently remove catalog products from local and international markets.</p>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto" id="shopit_settings_products_delete_list">
                {products.length === 0 ? (
                  <p className="text-[9px] text-zinc-500 text-center font-mono py-4">No products currently in store.</p>
                ) : (
                  products.map(p => (
                    <div key={p.id} className="p-2 bg-black/45 border border-white/5 rounded-xl flex items-center justify-between text-left gap-2.5">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <img src={p.image} className="w-8 h-8 rounded object-cover shrink-0 bg-zinc-800" referrerPolicy="no-referrer" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold text-white truncate">{p.name}</p>
                          <p className="text-[8px] text-zinc-400 font-mono">
                            Category: <span className="text-indigo-400 uppercase">{p.category}</span> • {p.usdPrice !== undefined ? `$${p.usdPrice}` : `₦${p.price?.toLocaleString()}`}
                          </p>
                        </div>
                      </div>
                      {confirmDeleteProductId === p.id ? (
                        <div className="flex items-center gap-1 shrink-0 select-none">
                          <button
                            onClick={async () => {
                              try {
                                await deleteShopitProductFromIDB(p.id);
                                onTriggerNotification("Shopit Admin", `Successfully deleted ${p.name}`);
                              } catch (err: any) {
                                console.error('Failed to delete product from IndexedDB:', err);
                              }
                              setConfirmDeleteProductId(null);
                            }}
                            className="bg-red-600 hover:bg-red-500 text-white font-extrabold text-[8px] px-2 py-1 rounded-lg cursor-pointer transition uppercase shrink-0"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setConfirmDeleteProductId(null)}
                            className="bg-zinc-700 hover:bg-zinc-600 text-zinc-300 font-extrabold text-[8px] px-2 py-1 rounded-lg cursor-pointer transition uppercase shrink-0"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteProductId(p.id)}
                          className="text-red-500 hover:text-red-400 p-1.5 focus:outline-none transition shrink-0 cursor-pointer"
                          title="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Credit Cards Wallet Management Section */}
            <div className={`p-4 rounded-[24px] ${t.bgCard} space-y-4`}>
              <div className="border-b border-white/5 pb-2 text-left">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-white">Saved Credit Cards Storage</h3>
                <p className="text-[9px] text-zinc-400 mt-1">Manage credit authorization profiles mapping to system checkouts.</p>
              </div>

              {/* Saved Card List */}
              <div className="space-y-2 max-h-[150px] overflow-y-auto">
                {savedCards.map(c => (
                  <div key={c.id} className="p-2.5 bg-black/45 border border-white/5 rounded-xl flex items-center justify-between text-left">
                    <div className="space-y-0.5 text-left">
                      <p className="text-[10px] font-bold text-white uppercase">{c.name}</p>
                      <p className="text-[9px] text-zinc-400 font-mono tracking-wide">{c.number} • <span className="text-amber-500 capitalize">{c.type}</span></p>
                      <p className="text-[7.5px] uppercase tracking-wider text-zinc-500">Holder: {c.holder}</p>
                    </div>
                    {savedCards.length > 2 && (
                      <button
                        onClick={() => {
                          const filtr = savedCards.filter(cd => cd.id !== c.id);
                          setSavedCards(filtr);
                          onTriggerNotification("Card Registry", `Deleted card profile ${c.name}.`);
                        }}
                        className="text-red-500 hover:text-red-400 font-extrabold text-[12px] px-1.5 cursor-pointer text-right"
                      >
                        &times;
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add New Card Form */}
              <div className="bg-black/25 p-3 rounded-xl border border-white/5 space-y-2.5 text-left text-[10px]">
                <h4 className="font-extrabold text-white uppercase text-[8.5px] tracking-widest text-[#00C37A]">Register New Checking Card</h4>
                
                <div className="space-y-1 text-left">
                  <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">Card Nickname</span>
                  <input
                    id="new_card_nickname"
                    type="text"
                    placeholder="e.g. My Zenith Naira Virtual"
                    className={`w-full p-2 rounded-lg text-xs ${t.input}`}
                  />
                </div>

                <div className="space-y-1 text-left">
                  <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">16-Digit Card Number</span>
                  <input
                    id="new_card_number"
                    type="text"
                    maxLength={19}
                    placeholder="4352 8892 0012 5543"
                    className={`w-full p-2 rounded-lg text-xs font-mono text-center ${t.input}`}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
                      e.target.value = v;
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-left">
                  <div className="space-y-1 text-left">
                    <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">Issuer Core Network</span>
                    <select
                      id="new_card_issuer"
                      className={`w-full p-2 rounded-lg text-xs tracking-tight text-white ${t.input}`}
                    >
                      <option value="monipay">MoniPay Naira (₦)</option>
                      <option value="polynational">Polynational SWIFT ($)</option>
                    </select>
                  </div>
                  <div className="space-y-1 text-left">
                    <span className="text-[7px] font-bold uppercase tracking-wider text-zinc-400">Holder Legal Name</span>
                    <input
                      id="new_card_holder"
                      type="text"
                      defaultValue="Edward Azubuike"
                      className={`w-full p-2 rounded-lg text-xs ${t.input}`}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const nickEl = document.getElementById('new_card_nickname') as HTMLInputElement;
                    const numEl = document.getElementById('new_card_number') as HTMLInputElement;
                    const issuerEl = document.getElementById('new_card_issuer') as HTMLSelectElement;
                    const holderEl = document.getElementById('new_card_holder') as HTMLInputElement;

                    if (!nickEl?.value.trim() || !numEl?.value.trim()) {
                      alert("Please fill out nickname and credit number!");
                      return;
                    }

                    const clean = numEl.value.replace(/\s/g, '');
                    if (clean.length !== 16) {
                      alert("Your entry must contain exactly 16 decimal digest!");
                      return;
                    }

                    const added = {
                      id: 'card_reg_' + Date.now(),
                      name: nickEl.value,
                      number: numEl.value,
                      type: issuerEl.value,
                      holder: holderEl.value || 'Edward Azubuike'
                    };

                    setSavedCards(prev => [...prev, added]);
                    onTriggerNotification("Card Registry", `Card "${added.name}" registered successfully!`);
                    
                    // Clear fields
                    nickEl.value = '';
                    numEl.value = '';
                  }}
                  className="w-full py-2 bg-indigo-650 hover:bg-indigo-600 text-white font-extrabold uppercase rounded-lg tracking-wider text-[8px] cursor-pointer text-center"
                >
                  Mount Credit Wire Profile Card
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 1. DYNAMIC COMPACT STAR RATING PRODUCT DETAIL ZOOM IN OVERLAY MODAL */}
        {selectedProduct && (() => {
          const galleryImages: string[] =
            Array.isArray(selectedProduct.images) && selectedProduct.images.length > 0
              ? selectedProduct.images
              : [selectedProduct.image].filter(Boolean);
          const safeIdx = Math.min(Math.max(0, selectedProductImageIdx), Math.max(0, galleryImages.length - 1));
          const activeImgSrc = galleryImages[safeIdx] || selectedProduct.image;

          return (
          <div 
            id="shopit_detail_backdrop"
            className="absolute inset-0 bg-black z-50 flex flex-col justify-between text-left animate-fadeIn text-zinc-250 font-sans"
          >
            {/* Dark Sleek Backdrop */}
            <div className="absolute inset-0 bg-[#0c1020]/98 z-0" />

            {/* Multi-Image Gallery Stage */}
            <div className="absolute top-16 bottom-[295px] left-4 right-4 flex items-center justify-center select-none z-10">
              <img 
                src={activeImgSrc} 
                alt={`${selectedProduct.name} (${safeIdx + 1}/${galleryImages.length})`} 
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain rounded-xl" 
              />

              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProductImageIdx((prev) =>
                        prev <= 0 ? galleryImages.length - 1 : prev - 1
                      )
                    }
                    aria-label="Previous product image"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-black/90 border border-white/15 text-white flex items-center justify-center cursor-pointer transition active:scale-90"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProductImageIdx((prev) =>
                        prev >= galleryImages.length - 1 ? 0 : prev + 1
                      )
                    }
                    aria-label="Next product image"
                    className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/65 hover:bg-black/90 border border-white/15 text-white flex items-center justify-center cursor-pointer transition active:scale-90"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-1 right-1 text-[8.5px] font-black font-mono px-2 py-0.5 rounded-full bg-black/75 text-white border border-white/15">
                    {safeIdx + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            {/* Immersive Floating Action Header */}
            <div className="relative w-full px-4 pb-4 pt-12 flex justify-between items-center z-50 pointer-events-auto shrink-0 select-none">
              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  setSelectedProductImageIdx(0);
                }}
                className="w-8 h-8 rounded-full bg-black/60 hover:bg-black/95 border border-white/10 text-white flex items-center justify-center transition active:scale-90 cursor-pointer shadow-lg shadow-black/40"
                title="Go Back"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-[7.5px] uppercase font-black tracking-widest bg-[#00C37A] text-black px-3 py-1 rounded-full border border-white/20 shadow-md">
                {selectedProduct.category}
              </span>
            </div>

            {/* Glassmorphic Drawer anchoring the scrollable specs/details at the bottom */}
            <div className="relative z-15 mt-auto w-full flex flex-col pointer-events-auto">
              {galleryImages.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none px-4 pb-2.5">
                  {galleryImages.map((thumbSrc, idx) => (
                    <button
                      key={`${idx}_${thumbSrc.slice(0, 20)}`}
                      type="button"
                      onClick={() => setSelectedProductImageIdx(idx)}
                      className={`w-10 h-10 rounded-lg overflow-hidden shrink-0 border-2 transition cursor-pointer bg-black/60 ${
                        idx === safeIdx
                          ? 'border-[#00C37A] scale-105 shadow-md'
                          : 'border-white/15 opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={thumbSrc}
                        alt={`Thumbnail ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="backdrop-blur-md bg-zinc-950/80 border-t border-white/10 p-4 rounded-t-[28px] space-y-3.5 shadow-2xl flex flex-col">
                {/* Visual Pull Bar */}
                <div className="w-9 h-1.2 bg-white/20 hover:bg-white/40 rounded-full mx-auto cursor-pointer transition" onClick={() => setSelectedProduct(null)} />

                <div className="space-y-1 text-left">
                  <h3 className="text-[12.5px] font-black uppercase text-white tracking-wide leading-tight">{selectedProduct.name}</h3>
                  <p className="text-[#00C37A] text-xs font-black font-sans">{getProductPriceDisplay(selectedProduct)}</p>
                  {selectedProduct.category === 'Electronics' && selectedProduct.electronicsSubType === 'device' && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      <span className={`text-[7.5px] font-black uppercase px-2 py-0.5 rounded-full border ${
                        selectedProduct.deviceUsability === 'usable'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-zinc-800 text-zinc-300 border-white/10'
                      }`}>
                        {selectedProduct.deviceUsability === 'usable' ? 'Usable Device' : 'Non-Usable Device'}
                      </span>
                      {selectedProduct.deviceUsability === 'usable' && (
                        <span className="text-[7.5px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                          {selectedProduct.deviceModelType === 'Android'
                            ? `${selectedProduct.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME} (Android)`
                            : selectedProduct.deviceModelType || 'iPhone 17 Pro'}{' '}
                          · {formatChassisColorLabel(selectedProduct.deviceColor)} · {selectedProduct.deviceStorage || '64GB'}
                          {selectedProduct.deviceModelType === 'Android' && selectedProduct.androidBatteryMah
                            ? ` · ${selectedProduct.androidBatteryMah} mAh`
                            : ''}
                          {selectedProduct.deviceModelType === 'Android' && selectedProduct.androidHasSideFingerprint
                            ? ' · Side Fingerprint'
                            : ''}
                        </span>
                      )}
                    </div>
                  )}
                  {selectedProduct.category === 'Electronics' && selectedProduct.electronicsSubType === 'system' && selectedProduct.systemSpec && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      <span className="text-[7.5px] font-black uppercase px-2 py-0.5 rounded-full border bg-sky-500/20 text-sky-200 border-sky-400/40">
                        System · {selectedProduct.systemSpec.brand} ({selectedProduct.systemSpec.osName})
                      </span>
                      <span className="text-[7.5px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                        {selectedProduct.systemSpec.processor} · {selectedProduct.systemSpec.storage} · {selectedProduct.systemSpec.color} · {selectedProduct.systemSpec.inputMode === 'mouse-only' ? 'Mouse Only' : 'Touch & Mouse'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Star Verified Grade Badge */}
                <div className="bg-white/5 p-2 rounded-xl border border-white/5 flex items-center justify-between text-left">
                  <div className="flex items-center gap-1.5 text-left">
                    <span className="text-[10px] font-black text-amber-500 font-mono leading-none">{selectedProduct.rating || 4.8}</span>
                    <div className="flex text-amber-500 leading-none">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star 
                          key={i} 
                          style={{ fill: i < Math.floor(selectedProduct.rating || 4.8) ? 'currentColor' : 'none' }} 
                          className="w-2.5 h-2.5" 
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-[7px] uppercase font-bold text-zinc-400 font-mono tracking-wider">Premium Grade</span>
                </div>

                {/* Description details segment */}
                <div className="space-y-1 text-left">
                  <span className="text-[7.5px] font-bold uppercase text-zinc-400 tracking-wider">Product Specifications</span>
                  <div className="max-h-20 overflow-y-auto text-[8.5px] text-zinc-300 leading-relaxed font-normal bg-black/40 p-2.5 rounded-xl border border-white/5 text-left">
                    {selectedProduct.description || "Premium imported material, built in a dynamic modern profile for high fidelity, durability, and daily use, matching industry gold standard checks."}
                  </div>
                </div>

                {/* Buy Action buttons */}
                <button
                  type="button"
                  onClick={() => {
                    handleAddToCart(selectedProduct);
                    setSelectedProduct(null);
                    setSelectedProductImageIdx(0);
                  }}
                  className="w-full py-2.5 bg-[#00C37A] hover:bg-[#00B06F] text-black font-extrabold text-[9px] uppercase tracking-widest rounded-xl transition duration-150 active:scale-97 cursor-pointer text-center select-none"
                >
                  Add To Cart
                </button>
              </div>
            </div>
          </div>
          );
        })()}

        {/* PAYMENT METHOD SELECTOR MODAL (POLYNATIONAL USD vs MONIPAY NGN CONVERSION) */}
        {isCartPaymentSelectOpen && (
          <div
            id="shopit_payment_method_modal_backdrop"
            className="absolute inset-0 bg-black/85 flex items-center justify-center p-3 z-50 animate-fadeIn text-left"
          >
            <div
              id="shopit_payment_method_modal_content"
              className="w-full max-w-[275px] bg-[#0E1530] border border-zinc-800 rounded-3xl p-4 space-y-3 text-left shadow-2xl relative"
            >
              <button
                id="shopit_payment_method_close_btn"
                type="button"
                onClick={() => setIsCartPaymentSelectOpen(false)}
                className="absolute top-3.5 right-3.5 w-6 h-6 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 flex items-center justify-center text-xs font-bold cursor-pointer"
              >
                &times;
              </button>

              <div className="space-y-0.5 pr-6">
                <span className="text-[7px] uppercase tracking-widest bg-indigo-500/20 text-indigo-300 font-black px-2 py-0.5 rounded-full border border-indigo-400/25 inline-block">
                  Select Payment Gateway
                </span>
                <h3 className="text-xs font-black text-white">Choose Checkout Currency</h3>
                <p className="text-[8px] text-zinc-400 leading-normal">
                  {hasMixedMarketCart
                    ? 'Your cart includes both US & Local goods. Choose Polynational ($ USD) or MoniPay (₦ NGN) to convert all goods at $1 = ₦1,500.'
                    : 'All items in your cart will convert cleanly to your selected payment gateway at $1 = ₦1,500.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  id="shopit_choose_polynational_method_btn"
                  type="button"
                  onClick={() => setCheckoutPayCurrency('USD')}
                  className={`p-2.5 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
                    checkoutPayCurrency === 'USD'
                      ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/40'
                      : 'bg-black/30 border-white/10 hover:bg-black/45'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-amber-300 uppercase">Polynational</span>
                    {checkoutPayCurrency === 'USD' && <Check className="w-3 h-3 text-amber-300" />}
                  </div>
                  <p className="text-xs font-black text-white font-mono">${cartTotalUSD.toLocaleString()}</p>
                  <p className="text-[7px] text-zinc-400">USD · Incl. ${cartDeliveryFeeUSD.toFixed(2)} fee</p>
                </button>

                <button
                  id="shopit_choose_monipay_method_btn"
                  type="button"
                  onClick={() => setCheckoutPayCurrency('NGN')}
                  className={`p-2.5 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
                    checkoutPayCurrency === 'NGN'
                      ? 'bg-emerald-500/15 border-[#00C37A] ring-1 ring-[#00C37A]/40'
                      : 'bg-black/30 border-white/10 hover:bg-black/45'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black text-[#00C37A] uppercase">MoniPay</span>
                    {checkoutPayCurrency === 'NGN' && <Check className="w-3 h-3 text-[#00C37A]" />}
                  </div>
                  <p className="text-xs font-black text-white font-mono">₦{cartTotalNGN.toLocaleString()}</p>
                  <p className="text-[7px] text-zinc-400">NGN · Incl. ₦{cartDeliveryFeeNGN.toLocaleString()} fee</p>
                </button>
              </div>

              <div className="bg-black/35 p-2.5 rounded-xl border border-white/5 space-y-1 text-[8.5px]">
                <div className="flex justify-between text-zinc-400">
                  <span>Converted Goods ({totalCartQty}):</span>
                  <span className="font-mono font-bold text-white">
                    {checkoutPayCurrency === 'NGN'
                      ? `₦${cartSubtotalNGN.toLocaleString()}`
                      : `$${cartSubtotalUSD.toLocaleString()}`}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Delivery Fee:</span>
                  <span className="font-mono text-zinc-200">
                    {checkoutPayCurrency === 'NGN'
                      ? `₦${cartDeliveryFeeNGN.toLocaleString()}`
                      : `$${cartDeliveryFeeUSD.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-white font-bold pt-1 border-t border-white/10">
                  <span>Total Payable ({checkoutPayCurrency}):</span>
                  <span className="font-mono text-[#00C37A]">
                    {checkoutPayCurrency === 'NGN'
                      ? `₦${cartTotalNGN.toLocaleString()}`
                      : `$${cartTotalUSD.toLocaleString()}`}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                {checkoutPayCurrency === 'NGN' ? (
                  <button
                    id="shopit_pay_with_monipay_btn"
                    type="button"
                    onClick={() => {
                      setIsCartPaymentSelectOpen(false);
                      handlePayWithMonipay(cartSubtotalNGN);
                    }}
                    className="w-full py-2.5 px-3 bg-[#00C37A] hover:bg-[#00B06F] text-black font-black text-[9.5px] uppercase tracking-wider rounded-xl transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <Zap className="w-3.5 h-3.5 fill-current" /> Pay ₦{cartTotalNGN.toLocaleString()} with MoniPay
                  </button>
                ) : (
                  <button
                    id="shopit_pay_with_polynational_btn"
                    type="button"
                    onClick={() => {
                      setIsCartPaymentSelectOpen(false);
                      handlePayWithPolynational(cartSubtotalUSD);
                    }}
                    className="w-full py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[9.5px] uppercase tracking-wider rounded-xl transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <Globe className="w-3.5 h-3.5" /> Pay ${cartTotalUSD.toLocaleString()} with Polynational
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="shopit_checkout_transfer_btn"
                    type="button"
                    onClick={() => {
                      setIsCartPaymentSelectOpen(false);
                      openTransferModal(cartSubtotalUSD, cartSubtotalNGN, checkoutPayCurrency);
                    }}
                    className="py-2 px-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-[8.5px] uppercase tracking-wider rounded-xl transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Building className="w-3 h-3 text-indigo-400" /> Bank Transfer
                  </button>

                  <button
                    id="shopit_checkout_card_btn"
                    type="button"
                    onClick={() => {
                      setIsCartPaymentSelectOpen(false);
                      handleAutofillCard(checkoutPayCurrency === 'NGN' ? 'monipay' : 'polynational');
                      setCheckoutStep('init');
                      setIsCheckoutOpen(true);
                    }}
                    className="py-2 px-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[8.5px] uppercase tracking-wider rounded-xl transition active:scale-95 cursor-pointer flex items-center justify-center gap-1"
                  >
                    <ShieldCheck className="w-3 h-3" /> Debit Card
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SECURE HIGH FIDELITY SECURE CHECKOUT OVERLAY MODAL */}
        {isCheckoutOpen && (
          <div 
            id="shopit_checkout_modal_backdrop"
            className="absolute inset-0 bg-black/85 flex items-center justify-center p-3 z-50 animate-fadeIn text-left"
          >
            <div 
              id="shopit_checkout_modal_content" 
              className="w-full max-w-[245px] bg-[#0E1530] border border-zinc-800 rounded-3xl p-4 space-y-3 text-left shadow-2xl relative"
            >
              {checkoutStep !== 'processing' && (
                <button 
                  id="checkout_close_modal_btn"
                  onClick={() => setIsCheckoutOpen(false)}
                  className="absolute top-3.5 right-3.5 w-5 h-5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 flex items-center justify-center text-[11px] font-bold cursor-pointer"
                >
                  &times;
                </button>
              )}

              {checkoutStep === 'init' && (
                <>
                  <div className="text-center pb-1">
                    <span className="text-[6.5px] uppercase tracking-widest bg-[#00C37A]/15 text-[#00C37A] font-black px-2 rounded-full border border-emerald-500/15 mb-0.5 inline-block">NFC Payment Tunnel</span>
                    <h3 className="text-xs font-black text-white">Secure Checking Desk</h3>
                    <p className="text-[8px] text-zinc-400 leading-normal">Confirm currency balances and checkout methods below.</p>
                  </div>

                  <div className="space-y-3 text-left text-zinc-200">
                    <div className="bg-black/35 p-2.5 rounded-xl space-y-1 text-[8.5px] border border-white/5 font-sans">
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Items Subtotal:</span>
                        <span className="font-mono text-zinc-200">
                          {checkoutPayCurrency === 'NGN' ? `₦${cartSubtotalNGN.toLocaleString()}` : `$${cartSubtotalUSD.toLocaleString()}`}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Delivery Fee:</span>
                        <span className="font-mono text-zinc-200">
                          {checkoutPayCurrency === 'NGN' ? `₦${cartDeliveryFeeNGN.toLocaleString()}` : `$${cartDeliveryFeeUSD.toFixed(2)}`}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[9px] pt-1 border-t border-white/10">
                        <span className="text-zinc-300 font-bold text-left">Total Due Amount:</span>
                        <span className="text-amber-400 font-black font-sans text-right">
                          {checkoutPayCurrency === 'NGN' ? `₦${cartTotalNGN.toLocaleString()}` : `$${cartTotalUSD.toLocaleString()}`}
                        </span>
                      </div>
                    </div>

                    <div className="p-2 bg-zinc-900/60 rounded-xl border border-zinc-850 text-[8px] space-y-0.5 text-left">
                      <span className="font-bold uppercase tracking-wider text-[#00C37A] block leading-none">
                        {checkoutPayCurrency === 'NGN' ? '✦ MONIPAY NAIRA ROUTING' : '✦ POLYNATIONAL USD ROUTING'}
                      </span>
                      <p className="text-zinc-400 leading-normal text-left">
                        {checkoutPayCurrency === 'NGN'
                          ? "Naira checkouts deduct directly from your MoniPay wallet. Using saved card credentials." 
                          : "USD checkouts deduct directly from your Polynational Swiss USD portfolio account."
                        }
                      </p>
                    </div>

                    {/* Check if we have select matching saved card */}
                    {savedCards.some(cd => cd.type === (checkoutPayCurrency === 'NGN' ? 'monipay' : 'polynational') && cd.number === checkoutCardNum) ? (
                      // Display elegant saved card block instead of inputs
                      <div className="bg-slate-950 p-3 rounded-2xl border border-white/5 space-y-1 relative text-left">
                        <div className="flex justify-between items-center">
                          <span className="text-[7.5px] uppercase font-bold text-[#00C37A] tracking-wider">💳 Active Checking Card</span>
                          <span className="text-[7.5px] font-bold text-zinc-500 bg-zinc-900 px-1 rounded">Pre-Saved</span>
                        </div>
                        <p className="text-[10px] font-black text-white truncate uppercase m-0 leading-tight">
                          {savedCards.find(cd => cd.type === (checkoutPayCurrency === 'NGN' ? 'monipay' : 'polynational') && cd.number === checkoutCardNum)?.name}
                        </p>
                        <p className="text-[9.5px] text-zinc-300 font-mono tracking-wider m-0">
                          {checkoutCardNum}
                        </p>
                        <p className="text-[7.5px] text-zinc-500 uppercase tracking-widest m-0 leading-none">
                          Owner: {savedCards.find(cd => cd.type === (checkoutPayCurrency === 'NGN' ? 'monipay' : 'polynational') && cd.number === checkoutCardNum)?.holder || 'Edward Azubuike'}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1 text-left">
                          <span className="text-[7.5px] font-black text-zinc-400 uppercase tracking-widest block font-sans">Quick Select Saved Card</span>
                          <div className="grid grid-cols-2 gap-1.5">
                            {savedCards.filter(cd => cd.type === (checkoutPayCurrency === 'NGN' ? 'monipay' : 'polynational')).length === 0 ? (
                              <span className="col-span-2 text-center text-[7.5px] text-zinc-400 italic">No saved card configured. See settings tab.</span>
                            ) : (
                              savedCards.filter(cd => cd.type === (checkoutPayCurrency === 'NGN' ? 'monipay' : 'polynational')).map(c => (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => setCheckoutCardNum(c.number)}
                                  className="p-1 bg-black/30 border border-white/5 hover:border-[#00C37A]/35 rounded-lg text-[8px] font-bold text-zinc-300 truncate cursor-pointer text-left"
                                  title={c.name}
                                >
                                  💳 {c.name}
                                </button>
                              ))
                            )}
                          </div>
                        </div>

                        <div className="space-y-1 text-left">
                          <label className="text-[7.5px] font-bold uppercase opacity-65 text-zinc-400">16-Digit Card Number</label>
                          <input
                            id="checkout_credit_card_input"
                            type="text"
                            placeholder="xxxx xxxx xxxx xxxx"
                            value={checkoutCardNum}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
                              setCheckoutCardNum(value);
                            }}
                            maxLength={19}
                            className="w-full bg-slate-950 border border-zinc-800 rounded-xl p-2 text-xs font-mono text-white text-center"
                          />
                        </div>
                      </>
                    )}

                    {(() => {
                      let liveBal = 0;
                      let required = 0;
                      if (checkoutPayCurrency === 'NGN') {
                        liveBal = parseFloat(localStorage.getItem('monipay_balance') || '148500');
                        required = cartTotalNGN;
                      } else {
                        try {
                          const w = JSON.parse(localStorage.getItem('polynational_wallets') || '{"usd":9480}');
                          liveBal = Number(w?.usd ?? 0);
                        } catch {
                          liveBal = 0;
                        }
                        required = cartTotalUSD;
                      }
                      const isShort = !Number.isFinite(liveBal) || liveBal <= 0 || liveBal < required;
                      return (
                        <div className="space-y-1.5">
                          {isShort && (
                            <div className="text-[8.5px] font-bold text-red-400 bg-red-500/10 border border-red-500/30 rounded-xl p-2 text-center">
                              Insufficient {checkoutPayCurrency === 'NGN' ? 'MoniPay' : 'Polynational'} balance ({checkoutPayCurrency === 'NGN' ? `₦${liveBal.toLocaleString()}` : `$${liveBal.toLocaleString()}`} available · need {checkoutPayCurrency === 'NGN' ? `₦${required.toLocaleString()}` : `$${required.toLocaleString()}`}).
                            </div>
                          )}
                          <button
                            id="checkout_modal_action_btn"
                            type="button"
                            disabled={isShort}
                            onClick={handleCheckoutSubmit}
                            className={`w-full py-2.5 font-black text-[10px] uppercase tracking-wider rounded-xl shadow-md transition duration-150 text-center ${
                              isShort
                                ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                                : 'bg-[#00C37A] hover:bg-[#00B06F] text-black active:scale-95 cursor-pointer'
                            }`}
                          >
                            {isShort ? 'Insufficient Balance' : 'Initiate Secure Checkout'}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </>
              )}

              {checkoutStep === 'confirm' && (
                <div className="space-y-3.5 text-center py-2 text-zinc-200">
                  <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 text-base mx-auto mb-1">❓</div>
                  <h4 className="text-[11px] font-black uppercase text-white tracking-widest text-center m-0 leading-tight">Are you absolutely sure?</h4>
                  <p className="text-[8.5px] text-zinc-300 leading-normal text-center bg-black/30 p-2.5 rounded-xl border border-white/5 m-0">
                    Confirm direct payment of <strong className="text-[#00C37A]">{checkoutPayCurrency === 'NGN' ? `₦${cartTotalNGN.toLocaleString()}` : `$${cartTotalUSD.toLocaleString()}`}</strong> from your {checkoutPayCurrency === 'NGN' ? 'MoniPay Naira Wallet' : 'Polynational Swiss USD portfolio'} via Card **** {checkoutCardNum.replace(/\s/g, '').slice(-4)}.
                  </p>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <button
                      type="button"
                      onClick={() => setCheckoutStep('init')}
                      className="py-2 bg-zinc-800 hover:bg-zinc-750 text-zinc-300 font-bold text-[9px] uppercase tracking-wider rounded-xl cursor-pointer text-center"
                    >
                      No, Cancel
                    </button>
                    <button
                      id="confirm_checkout_yes_btn"
                      type="button"
                      onClick={startCheckoutDirectDeduction}
                      className="py-2 bg-[#00C37A] hover:bg-[#00B06F] text-black font-black text-[9px] uppercase tracking-wider rounded-xl cursor-pointer text-center"
                    >
                      Yes, Checkout
                    </button>
                  </div>
                </div>
              )}

              {checkoutStep === 'processing' && (
                <div className="space-y-4 text-center py-4 text-zinc-200">
                  <div className="relative w-12 h-12 mx-auto flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-2 border-t-[#00C37A] border-r-transparent border-b-[#00C37A]/10 border-l-transparent"></div>
                    <span className="absolute text-[11px] font-black text-white font-mono">{checkoutCountdown}s</span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-[10.5px] font-black uppercase text-white tracking-wider animate-pulse m-0 leading-none">Processing Payment</h4>
                    <p className="text-[8px] text-zinc-400 m-0 leading-tight">Deducting funds securely from checking registers...</p>
                  </div>
                </div>
              )}

              {checkoutStep === 'receipt' && (
                <div className="space-y-3 text-zinc-200 text-left">
                  <div className="text-center py-1">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/15 text-[#00C37A] flex items-center justify-center mx-auto text-sm mb-1">✓</div>
                    <h4 className="text-[11px] font-black uppercase text-white tracking-wider m-0 leading-tight">Payment Approved</h4>
                    <p className="text-[7.5px] text-zinc-400 font-mono mt-0.5 m-0 leading-none">ID: {checkoutReceiptId}</p>
                  </div>
                  
                  <div className="bg-black/40 p-2.5 rounded-xl border border-white/5 space-y-1.5 text-left text-[8.5px]">
                    <div className="flex justify-between items-center text-zinc-400">
                      <span>Payment Source:</span>
                      <strong className="text-white">{checkoutPayCurrency === 'NGN' ? 'MoniPay Balance' : 'Polynational USD'}</strong>
                    </div>
                    <div className="flex justify-between items-center text-zinc-400">
                      <span>Card Sourced:</span>
                      <strong className="text-white font-mono">**** {checkoutCardNum.replace(/\s/g, '').slice(-4)}</strong>
                    </div>
                    <div className="flex justify-between items-center text-zinc-400">
                      <span>Subtotal / Delivery:</span>
                      <strong className="text-zinc-200 font-mono">
                        {checkoutPayCurrency === 'NGN'
                          ? `₦${cartSubtotalNGN.toLocaleString()} + ₦${cartDeliveryFeeNGN.toLocaleString()}`
                          : `$${cartSubtotalUSD.toLocaleString()} + $${cartDeliveryFeeUSD.toFixed(2)}`}
                      </strong>
                    </div>
                    <div className="flex justify-between items-center text-zinc-400 border-t border-white/5 pt-1.5">
                      <span className="font-bold text-zinc-300">Total Charged:</span>
                      <strong className="text-[#00C37A] font-extrabold font-mono text-[9.5px]">
                        {checkoutPayCurrency === 'NGN' ? `₦${cartTotalNGN.toLocaleString()}` : `$${cartTotalUSD.toLocaleString()}`}
                      </strong>
                    </div>
                  </div>

                  <div className="p-2 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-[7.5px] text-emerald-400 leading-normal text-left">
                    📬 Receipt sent to Mail. {checkoutPayCurrency === 'NGN'
                      ? 'Order delivers within 3–5 working days (excluding weekends) to your Storage App.'
                      : 'Ships to Nigeria in 2–3 days (arrival email sent), then delivers within 3–5 working days to your Storage App.'} Track status in <strong>Orders</strong>.
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsCheckoutOpen(false);
                      setCheckoutStep('init');
                      setShopitTab('orders');
                    }}
                    className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-[9px] uppercase tracking-wider rounded-xl cursor-pointer text-center"
                  >
                    View Orders
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PERSISTENT MANUAL TRANSFER & RECEIPT VALIDATION MODAL */}
        {transferModalState.isOpen && (
          <div 
            id="shopit_transfer_modal_backdrop"
            className="absolute inset-0 bg-black/85 flex items-center justify-center p-3 z-50 animate-fadeIn text-left"
          >
            <div 
              id="shopit_transfer_modal_content" 
              className="w-full max-w-[275px] bg-[#0E1530] border border-zinc-800 rounded-3xl p-4 space-y-3 text-left shadow-2xl relative"
            >
              <button 
                id="transfer_modal_close_btn"
                onClick={closeTransferModal}
                className="absolute top-3.5 right-3.5 w-5 h-5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 flex items-center justify-center text-[11px] font-bold cursor-pointer z-10"
              >
                &times;
              </button>

              {/* STEP 1: INFO & COPY BUTTONS */}
              {transferModalState.step === 'info' && (
                <div className="space-y-3 text-left text-zinc-200">
                  <div className="text-center pb-1 border-b border-white/5">
                    <span className="text-[6.5px] uppercase tracking-widest bg-indigo-500/15 text-indigo-400 font-black px-2 rounded-full border border-indigo-500/20 mb-0.5 inline-block">
                      🏦 Manual Transfer Gateway
                    </span>
                    <h3 className="text-xs font-black text-white">Destination Account Details</h3>
                    <p className="text-[8px] text-zinc-400 leading-normal">
                      Transfer funds via banking app. This modal persists if you switch apps.
                    </p>
                  </div>

                  {/* Amount Box */}
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-white/5 space-y-1 text-[8.5px]">
                    {!transferModalState.isProductUpload && (transferModalState.deliveryFee || 0) > 0 && (
                      <>
                        <div className="flex justify-between items-center text-zinc-400">
                          <span>Subtotal:</span>
                          <span className="font-mono text-zinc-200">
                            {transferModalState.currency === 'NGN'
                              ? `₦${(transferModalState.subtotal ?? 0).toLocaleString()}`
                              : `$${(transferModalState.subtotal ?? 0).toLocaleString()}`}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-zinc-400">
                          <span>Delivery Fee:</span>
                          <span className="font-mono text-zinc-200">
                            {transferModalState.currency === 'NGN'
                              ? `₦${(transferModalState.deliveryFee ?? 0).toLocaleString()}`
                              : `$${(transferModalState.deliveryFee ?? 0).toFixed(2)}`}
                          </span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between items-center text-[9.5px] pt-0.5">
                      <span className="text-zinc-400 font-medium">Total Amount:</span>
                      <span className="text-[#00C37A] font-black font-mono text-[11px]">
                        {transferModalState.currency === 'NGN' ? `₦${transferModalState.amount.toLocaleString()}` : `$${transferModalState.amount.toLocaleString()}`}
                      </span>
                    </div>
                  </div>

                  {/* Copyable Details */}
                  <div className="space-y-2">
                    {/* Account Name */}
                    <div className="bg-black/40 p-2.5 rounded-xl border border-white/5 text-left relative">
                      <span className="text-[7.5px] uppercase font-bold text-zinc-400 tracking-wider block mb-0.5">
                        Destination Account Name
                      </span>
                      <div className="flex justify-between items-center gap-1">
                        <span className="text-[10px] font-black text-white truncate font-sans">
                          {transferModalState.destinationAccountName}
                        </span>
                        <button
                          type="button"
                          id="copy_dest_name_btn"
                          onClick={() => handleCopyText(transferModalState.destinationAccountName, 'Account Name')}
                          className="px-2 py-1 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 rounded-md text-[8px] font-bold flex items-center gap-1 cursor-pointer transition active:scale-95 shrink-0"
                        >
                          <Copy className="w-2.5 h-2.5" /> Copy
                        </button>
                      </div>
                    </div>

                    {/* Account Number */}
                    <div className="bg-black/40 p-2.5 rounded-xl border border-white/5 text-left relative">
                      <span className="text-[7.5px] uppercase font-bold text-zinc-400 tracking-wider block mb-0.5">
                        Destination Account Number / IBAN
                      </span>
                      <div className="flex justify-between items-center gap-1">
                        <span className="text-[10.5px] font-mono font-bold text-amber-400 truncate">
                          {transferModalState.destinationAccountNumber}
                        </span>
                        <button
                          type="button"
                          id="copy_dest_acct_btn"
                          onClick={() => handleCopyText(transferModalState.destinationAccountNumber, 'Account Number')}
                          className="px-2 py-1 bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 rounded-md text-[8px] font-bold flex items-center gap-1 cursor-pointer transition active:scale-95 shrink-0"
                        >
                          <Copy className="w-2.5 h-2.5" /> Copy
                        </button>
                      </div>
                    </div>

                    {/* Target Bank */}
                    <div className="bg-black/20 p-2 rounded-xl text-[8px] text-zinc-400 flex justify-between items-center">
                      <span>Target Gateway:</span>
                      <span className="text-zinc-200 font-bold">{transferModalState.bankName}</span>
                    </div>
                  </div>

                  {/* Error / Validation Feedback */}
                  {transferModalState.errorMsg && (
                    <div className="p-2 bg-rose-500/10 border border-rose-500/25 rounded-xl text-[8px] text-rose-300 leading-tight">
                      {transferModalState.errorMsg}
                    </div>
                  )}

                  {/* Copy Feedback Toast */}
                  {copyFeedback && (
                    <div className="p-1.5 bg-emerald-500/15 border border-emerald-500/30 rounded-lg text-[8px] text-emerald-300 text-center font-bold animate-fadeIn">
                      ✓ {copyFeedback} copied to clipboard!
                    </div>
                  )}

                  {/* "I HAVE PAID" BUTTON */}
                  <button
                    id="transfer_modal_i_have_paid_btn"
                    type="button"
                    onClick={handleValidateTransferPayment}
                    disabled={isValidatingPayment}
                    className="w-full py-2.5 bg-[#00C37A] hover:bg-[#00B06F] text-black font-black text-[10px] uppercase tracking-wider rounded-xl shadow-md transition duration-150 active:scale-95 cursor-pointer text-center flex items-center justify-center gap-1"
                  >
                    {isValidatingPayment ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" /> Verifying Bank Ledger...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> I Have Paid
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* STEP 2: RECEIPT UPLOAD (STRICT ENFORCEMENT & FIRESTORE PENDING STATE) */}
              {transferModalState.step === 'receipt' && (
                <div className="space-y-3 text-left text-zinc-200">
                  <div className="text-center pb-1 border-b border-white/5">
                    <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-[#00C37A] flex items-center justify-center mx-auto text-xs mb-1">
                      ✓
                    </div>
                    <h3 className="text-xs font-black text-white">Payment Verified in Ledger</h3>
                    <p className="text-[8px] text-zinc-400 leading-normal">
                      Transaction matches ledger! Attach receipt to release goods.
                    </p>
                  </div>

                  {/* Verified Tx Summary */}
                  <div className="bg-black/40 p-2.5 rounded-xl border border-emerald-500/20 space-y-1 text-[8px]">
                    <div className="flex justify-between text-zinc-400">
                      <span>Status:</span>
                      <span className="text-amber-400 font-bold uppercase tracking-wider">Pending Receipt Release</span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Amount Verified:</span>
                      <span className="text-[#00C37A] font-bold font-mono">
                        {transferModalState.currency === 'NGN' ? `₦${transferModalState.amount.toLocaleString()}` : `$${transferModalState.amount.toLocaleString()}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-zinc-400">
                      <span>Firestore Ref:</span>
                      <span className="text-zinc-300 font-mono text-[7px] truncate max-w-[120px]">{transferModalState.pendingTxId}</span>
                    </div>
                  </div>

                  {/* Receipt File Upload Zone */}
                  <div className="space-y-1">
                    <label className="text-[8px] font-bold uppercase text-zinc-400 block">
                      Attach Purchase Receipt <span className="text-rose-400">*</span>
                    </label>
                    <div className="border-2 border-dashed border-zinc-700 hover:border-indigo-500 rounded-xl p-3 text-center transition bg-black/20 relative">
                      <input
                        type="file"
                        id="shopit_receipt_file_input"
                        accept="image/*,.pdf"
                        onChange={handleReceiptFileChange}
                        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                      />
                      {receiptPreviewUrl ? (
                        <div className="space-y-1.5 flex flex-col items-center">
                          <img src={receiptPreviewUrl} alt="Receipt preview" className="w-16 h-16 object-cover rounded-lg border border-zinc-700 mx-auto" />
                          <span className="text-[8px] font-bold text-emerald-400 truncate max-w-[180px] block">
                            ✓ {receiptFileName}
                          </span>
                          <span className="text-[7px] text-zinc-400">Click to change receipt</span>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <Upload className="w-5 h-5 text-indigo-400 mx-auto" />
                          <span className="text-[8.5px] font-bold text-white block">Click or drag & drop receipt</span>
                          <span className="text-[7px] text-zinc-400 block">PNG, JPG, or PDF proof of payment</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Error msg if trying to submit without receipt */}
                  {receiptError && (
                    <div className="p-1.5 bg-rose-500/15 border border-rose-500/30 rounded-lg text-[8px] text-rose-300 text-center font-bold">
                      {receiptError}
                    </div>
                  )}

                  {/* SUBMIT RECEIPT & RELEASE GOODS BUTTON */}
                  <button
                    id="submit_receipt_release_goods_btn"
                    type="button"
                    onClick={handleFinalizeReceiptAndReleaseGoods}
                    disabled={!receiptFileName || isSubmittingReceipt}
                    className="w-full py-2.5 bg-[#00C37A] hover:bg-[#00B06F] text-black font-black text-[10px] uppercase tracking-wider rounded-xl shadow-md transition duration-150 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-center flex items-center justify-center gap-1"
                  >
                    {isSubmittingReceipt ? (
                      <>
                        <RefreshCw className="w-3 h-3 animate-spin" /> Releasing Goods...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" /> Attach Receipt & Release Goods
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* STEP 3: COMPLETED */}
              {transferModalState.step === 'completed' && (
                <div className="space-y-3 text-zinc-200 text-left">
                  <div className="text-center py-1">
                    <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-[#00C37A] flex items-center justify-center mx-auto text-base mb-1">
                      ✓
                    </div>
                    <h4 className="text-[11px] font-black uppercase text-white tracking-wider m-0 leading-tight">
                      {transferModalState.isProductUpload ? 'Product Published!' : 'Order Confirmed & Scheduled!'}
                    </h4>
                    <p className="text-[7.5px] text-zinc-400 font-mono mt-0.5 m-0 leading-none">Receipt Ref: {transferModalState.pendingTxId}</p>
                  </div>

                  <div className="bg-black/40 p-2.5 rounded-xl border border-white/5 space-y-1.5 text-left text-[8.5px]">
                    <div className="flex justify-between items-center text-zinc-400">
                      <span>Payment Gateway:</span>
                      <strong className="text-white">{transferModalState.bankName}</strong>
                    </div>
                    <div className="flex justify-between items-center text-zinc-400">
                      <span>Receipt Attached:</span>
                      <strong className="text-emerald-400 font-mono truncate max-w-[120px]">{receiptFileName || 'receipt_attached.png'}</strong>
                    </div>
                    {!transferModalState.isProductUpload && (transferModalState.deliveryFee || 0) > 0 && (
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Delivery Fee:</span>
                        <strong className="text-zinc-200 font-mono">
                          {transferModalState.currency === 'NGN'
                            ? `₦${(transferModalState.deliveryFee ?? 0).toLocaleString()}`
                            : `$${(transferModalState.deliveryFee ?? 0).toFixed(2)}`}
                        </strong>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-zinc-400 border-t border-white/5 pt-1.5">
                      <span className="font-bold text-zinc-300">Total Paid:</span>
                      <strong className="text-[#00C37A] font-extrabold font-mono text-[9.5px]">
                        {transferModalState.currency === 'NGN' ? `₦${transferModalState.amount.toLocaleString()}` : `$${transferModalState.amount.toLocaleString()}`}
                      </strong>
                    </div>
                  </div>

                  <div className="p-2 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-[7.5px] text-emerald-400 leading-normal text-left">
                    {transferModalState.isProductUpload
                      ? '✓ Catalog item is now live inside the Shopit Store.'
                      : '📬 Delivery scheduled! Track arrival in Shopit > Orders or Storage App (email updates sent automatically).'}
                  </div>

                  <button
                    type="button"
                    onClick={closeTransferModal}
                    className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-[9px] uppercase tracking-wider rounded-xl cursor-pointer text-center"
                  >
                    Return to Store
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================================
  // RENDER STORAGE APP
  // ==========================================
  const renderStorageApp = () => {
    const getStorageThemeStyles = () => {
      switch (storageTheme) {
        case 'cyberpunk':
          return {
            bg: 'bg-[#090514] text-pink-400 font-mono',
            bgHeader: 'bg-[#150a29] border-b border-pink-500/35',
            bgCard: 'bg-[#120a22]/90 border border-purple-500/30 text-slate-100',
            input: 'bg-[#0f071e] border border-purple-500/45 text-pink-100 placeholder-purple-700/60',
            button: 'bg-pink-600 hover:bg-pink-500 text-white font-mono',
            badge: 'bg-purple-500/25 text-purple-300 border border-purple-505/20',
            textTitle: 'text-pink-400 font-extrabold font-mono',
            textMuted: 'text-purple-350/50',
            border: 'border-purple-500/20',
            accent: '#EC4899',
          };
        case 'forest':
          return {
            bg: 'bg-[#0B1511] text-emerald-350',
            bgHeader: 'bg-[#081f18] border-b border-emerald-500/25',
            bgCard: 'bg-[#0f241d]/95 border border-emerald-800/40 text-emerald-105',
            input: 'bg-[#06100d] border border-emerald-900 text-emerald-100 placeholder-emerald-905',
            button: 'bg-[#10B981] hover:bg-emerald-500 text-white',
            badge: 'bg-emerald-800/25 text-emerald-300 border border-emerald-700/30',
            textTitle: 'text-emerald-400 font-extrabold',
            textMuted: 'text-emerald-550/50',
            border: 'border-emerald-800/20',
            accent: '#10B981',
          };
        case 'cosmic':
          return {
            bg: 'bg-[#070A15] text-sky-450',
            bgHeader: 'bg-[#0e162d] border-b border-sky-500/25',
            bgCard: 'bg-[#111e3b]/95 border border-sky-900/40 text-sky-100',
            input: 'bg-[#050917] border border-sky-950 text-white placeholder-sky-900',
            button: 'bg-sky-600 hover:bg-sky-505 text-white',
            badge: 'bg-sky-500/25 text-sky-300 border border-sky-500/15',
            textTitle: 'text-sky-305 font-black',
            textMuted: 'text-sky-400/45',
            border: 'border-sky-950',
            accent: '#0EA5E9',
          };
        case 'slate':
        default:
          return {
            bg: 'bg-[#1E293B] text-slate-105',
            bgHeader: 'bg-[#0F172A] border-b border-slate-700',
            bgCard: 'bg-[#0F172A] border border-slate-755 text-slate-100',
            input: 'bg-[#1E293B] border border-slate-700 text-white placeholder-slate-500',
            button: 'bg-indigo-600 hover:bg-indigo-550 text-white',
            badge: 'bg-indigo-500/20 text-indigo-305 border border-indigo-505/15',
            textTitle: 'text-white font-black',
            textMuted: 'text-slate-400',
            border: 'border-slate-755',
            accent: '#6366F1'
          };
      }
    };

    const s = getStorageThemeStyles();

    const handleStartDelivery = (e: React.FormEvent) => {
      e.preventDefault();
      if (!deliveryAddress.trim() || !deliveryLat.trim() || !deliveryLng.trim() || !deliveryItemId) {
        alert("Please complete all delivery coordinates!");
        return;
      }
      
      const qtyToDeliver = parseInt(deliveryQty);
      const matchItem = inventory.find(it => it.id === deliveryItemId);
      if (!matchItem) {
        alert("Selected inventory item not found!");
        return;
      }
      if (qtyToDeliver <= 0 || qtyToDeliver > matchItem.quantity) {
        alert(`Please enter a valid quantity between 1 and ${matchItem.quantity}.`);
        return;
      }

      // Check if there is already an active delivery running
      const running = localStorage.getItem('storage_active_delivery');
      if (running) {
        try {
          const parsed = JSON.parse(running);
          if (parsed && parsed.active) {
            alert("A standard delivery route is already active! Please wait until it completes.");
            return;
          }
        } catch (e) {}
      }

      // Initialize 45-seconds delivery simulation loop!
      const initialDelivery = {
        active: true,
        itemName: matchItem.name,
        qty: qtyToDeliver,
        itemId: matchItem.id,
        address: deliveryAddress,
        startLat: 40.7128,
        startLng: -73.9352,
        targetLat: parseFloat(deliveryLat),
        targetLng: parseFloat(deliveryLng),
        currentLat: 40.7128,
        currentLng: -73.9352,
        progress: 0,
        status: 'Package Dispatched'
      };

      localStorage.setItem('storage_active_delivery', JSON.stringify(initialDelivery));
      setActiveDeliveryState(initialDelivery);

      onTriggerNotification("Delivery Dispatched", `En-route with ${qtyToDeliver}x ${matchItem.name} to ${deliveryAddress}.`);
      addLog(`Storage: En-route dispatch loop started.`);

      // Reset delivery inputs
      setDeliveryAddress('');
      setDeliveryItemId('');
      setDeliveryQty('1');

      // Start the interactive timer ticks
      let currentPercent = 0;
      const stepTimerForLoop = setInterval(() => {
        const saved = localStorage.getItem('storage_active_delivery');
        if (!saved) {
          clearInterval(stepTimerForLoop);
          return;
        }
        
        try {
          const ongoing = JSON.parse(saved);
          if (!ongoing || !ongoing.active) {
            clearInterval(stepTimerForLoop);
            return;
          }

          currentPercent += 2.5;
          
          if (currentPercent >= 100) {
            clearInterval(stepTimerForLoop);
            
            // 1. Decrement inventory item qty
            setInventory(prevInv => {
              const nextInv = prevInv.map(it => {
                if (it.id === ongoing.itemId) {
                  return { ...it, quantity: it.quantity - ongoing.qty };
                }
                return it;
              }).filter(it => it.quantity > 0);
              
              try {
                localStorage.setItem('storage_inventory', JSON.stringify(nextInv));
              } catch {
                // ignore quota error
              }
              void setHeavyItem('storage_inventory', nextInv).catch(() => {});
              return nextInv;
            });

            // 2. Resolve Active delivery
            localStorage.removeItem('storage_active_delivery');
            setActiveDeliveryState(null);

            onTriggerNotification("Delivery Completed", `Successfully delivered ${ongoing.qty}x ${ongoing.itemName} to destination!`);
            addLog(`Storage Tracker: Drone safe arrival completed! Inventory adjusted.`);
            window.dispatchEvent(new Event('storage_inventory_updated'));
          } else {
            // STEP TOWARD TARGET GEOLOCATIONS
            const deltaLat = (ongoing.targetLat - ongoing.startLat) * (currentPercent / 100);
            const deltaLng = (ongoing.targetLng - ongoing.startLng) * (currentPercent / 100);
            ongoing.currentLat = parseFloat((ongoing.startLat + deltaLat).toFixed(4));
            ongoing.currentLng = parseFloat((ongoing.startLng + deltaLng).toFixed(4));
            ongoing.progress = Math.min(Math.floor(currentPercent), 100);
            
            if (currentPercent < 30) {
              ongoing.status = 'Pre-Flight Controls';
            } else if (currentPercent < 75) {
              ongoing.status = 'In Air (Cruising)';
            } else {
              ongoing.status = 'Descending On-Site';
            }

            localStorage.setItem('storage_active_delivery', JSON.stringify(ongoing));
            setActiveDeliveryState(ongoing);
          }
        } catch (e) {
          clearInterval(stepTimerForLoop);
        }
      }, 1000);
    };

    const handleExecuteTransfer = async (e: React.FormEvent) => {
      e.preventDefault();
      setTransferError('');
      setTransferSuccess('');

      const cleanRecipient = transferRecipientNo.trim();
      if (!cleanRecipient) {
        setTransferError("Recipient Storage Number is required.");
        return;
      }

      const selectedTransferItem = inventory.find(it => it.id === transferSelectedItemId);
      if (!selectedTransferItem) {
        setTransferError("Please select a product from your storage to transfer.");
        return;
      }

      if (selectedTransferItem.isCurrentDevice) {
        setTransferError("You cannot transfer a phone while it is In Use. Switch to another phone first.");
        return;
      }

      const maxUnits = selectedTransferItem.quantity || 1;
      const isSingleUnit = selectedTransferItem.quantity === 1;
      const finalQtyToSend = isSingleUnit ? 1 : transferQty;

      if (finalQtyToSend <= 0 || finalQtyToSend > maxUnits) {
        setTransferError(`Invalid quantity. You can send between 1 and ${maxUnits} units.`);
        return;
      }

      setIsTransferring(true);
      try {
        const senderUid = auth.currentUser?.uid || localStorage.getItem('imessage_device_uid') || 'uid_user_default';
        const result = await transferStorageItemInFirestore(
          senderUid,
          cleanRecipient,
          selectedTransferItem.id,
          finalQtyToSend,
          selectedTransferItem
        );

        // Deduct from local inventory
        const nextInventory = inventory.map(it => {
          if (it.id === selectedTransferItem.id) {
            return { ...it, quantity: it.quantity - finalQtyToSend };
          }
          return it;
        }).filter(it => it.quantity > 0);

        setInventory(nextInventory);
        try {
          localStorage.setItem('storage_inventory', JSON.stringify(nextInventory));
        } catch {
          // ignore quota error
        }
        void setHeavyItem('storage_inventory', nextInventory).catch(() => {});
        window.dispatchEvent(new Event('storage_inventory_updated'));

        const successMsg = `Successfully transferred ${finalQtyToSend}x "${selectedTransferItem.name}" to ${result.recipientName} (#${cleanRecipient})!`;
        setTransferSuccess(successMsg);
        onTriggerNotification("Storage Transfer", successMsg);
        addLog(`Storage Transfer: Transferred ${finalQtyToSend} unit(s) of ${selectedTransferItem.name} to storage #${cleanRecipient}.`);

        // Reset Transfer UI Form
        setTransferRecipientNo('');
        setTransferSelectedItemId('');
        setTransferQty(1);
      } catch (err: any) {
        console.error("Storage Transfer Error:", err);
        const errText = err?.message || "Transfer failed. Please check the Storage Number and try again.";
        setTransferError(errText);
        onTriggerNotification("Transfer Failed", errText);
      } finally {
        setIsTransferring(false);
      }
    };

    const searchFiltered = inventory.filter(it => 
      it.name.toLowerCase().includes(inventorySearch.toLowerCase()) ||
      it.category.toLowerCase().includes(inventorySearch.toLowerCase())
    );

    return (
      <div className={`flex flex-col h-full ${s.bg} font-sans relative`} id="storage_app_container">
        {/* Navigation Bar */}
        <div className={`px-3.5 pb-3.5 pt-12 ${s.bgHeader} shrink-0 flex items-center justify-between text-none`}>
          <div className="flex items-center gap-2">
            <div className="w-5.5 h-5.5 rounded bg-indigo-500 flex items-center justify-center text-[10px] font-black tracking-tight text-white shadow-md">&#128230;</div>
            <span className="text-[11px] font-black uppercase text-white tracking-widest">Storage & Delivery</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsStorageSettingsOpen(!isStorageSettingsOpen)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-350 hover:text-white transition cursor-pointer"
              title="Storage Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <span className="text-[8px] bg-[#00C37A]/10 text-[#00C37A] font-black px-2.5 py-0.5 rounded border border-[#00C37A]/20 uppercase font-mono">Drone Carrier</span>
          </div>
        </div>

        {/* Expandable Settings Tab */}
        {isStorageSettingsOpen && (
          <div className={`p-3.5 border-b shrink-0 text-left space-y-3 animate-fadeIn ${s.bgCard}`}>
            <div className="flex justify-between items-center">
              <h4 className="text-[10px] uppercase font-black tracking-widest text-[#00C37A] m-0">Storage Palette Settings</h4>
              <button
                onClick={() => setIsStorageSettingsOpen(false)}
                className="text-xs font-bold text-zinc-400 hover:text-white px-1 cursor-pointer bg-transparent border-none"
              >
                &times;
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[8px] font-bold uppercase tracking-wider text-slate-450 block">Select Visual Theme Style</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'slate', name: 'Slate', color: 'bg-slate-650' },
                  { id: 'cyberpunk', name: 'Cyberpunk', color: 'bg-rose-500' },
                  { id: 'forest', name: 'Forest', color: 'bg-emerald-600' },
                  { id: 'cosmic', name: 'Cosmic', color: 'bg-sky-600' }
                ].map((th) => (
                  <button
                    key={th.id}
                    onClick={() => {
                      setStorageTheme(th.id);
                      onTriggerNotification("Storage Tracker", `Changed visual theme style to ${th.name}`);
                    }}
                    className={`py-1.5 px-0.5 rounded-lg text-[9px] font-bold flex flex-col items-center gap-1 border transition cursor-pointer ${
                      storageTheme === th.id
                        ? 'border-[#00C37A] bg-black/40 text-white'
                        : 'border-white/5 bg-black/10 text-slate-400 hover:border-white/10'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${th.color} border border-white/20`}></span>
                    <span>{th.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-2 bg-black/35 rounded-xl text-[8px] text-slate-400 leading-normal flex justify-between items-center font-mono">
              <span>Drone Interface Systems:</span>
              <strong className="text-[#00C37A]">STANDBY & SECURE</strong>
            </div>
          </div>
        )}

        {/* Dynamic Island Delivery Banner Status Tracker If Active */}
        {activeDeliveryState && (
          <div className="p-3 bg-indigo-950 border-b border-indigo-900/40 text-left shrink-0 space-y-1 animate-fadeIn" id="storage_active_delivery_info">
            <div className="flex justify-between items-center text-[9px] text-none">
              <div className="flex items-center gap-1.5 font-bold text-amber-500 font-mono animate-pulse text-left">
                <span>&#128666; En-Route Trip Active</span>
              </div>
              <span className="font-bold text-[#00C37A] font-mono">{activeDeliveryState.progress}%</span>
            </div>
            <p className="text-[10px] font-bold text-white text-left leading-none m-0">Delivering {activeDeliveryState.qty}x {activeDeliveryState.itemName}</p>
            <div className="grid grid-cols-2 gap-2 text-[7.5px] font-mono text-slate-400 mt-1">
              <div className="text-left">COORDS: <span className="text-[#00C37A] font-bold">{activeDeliveryState.currentLat}, {activeDeliveryState.currentLng}</span></div>
              <div className="text-right">STATUS: <span className="text-amber-400 font-bold">{activeDeliveryState.status}</span></div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
          
          {/* Unique Storage Number Header Banner */}
          <div className="p-3 bg-gradient-to-r from-indigo-900/50 via-slate-900/60 to-purple-900/40 border border-indigo-500/30 rounded-2xl flex items-center justify-between text-left shrink-0 shadow-md" id="storage_number_card">
            <div>
              <span className="text-[8px] uppercase tracking-wider font-extrabold text-indigo-400 block font-mono">My Storage Number</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-base font-black font-mono text-white tracking-widest">#{userStorageNumber}</span>
              </div>
            </div>
            <button
              id="copy_storage_number_btn"
              type="button"
              onClick={async () => {
                try {
                  if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(userStorageNumber);
                  }
                } catch (e) {
                  console.warn("Clipboard copy failed, using fallback:", e);
                }
                setCopiedStorageNum(true);
                setTimeout(() => setCopiedStorageNum(false), 2000);
                onTriggerNotification("Storage", `Copied Storage Number #${userStorageNumber} to clipboard!`);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[9px] rounded-xl transition cursor-pointer shadow-sm active:scale-95"
            >
              {copiedStorageNum ? (
                <>
                  <Check className="w-3 h-3 text-emerald-300" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy to Clipboard</span>
                </>
              )}
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex bg-black/40 p-1 rounded-xl border border-white/10 gap-1 text-none">
            <button
              id="storage_vault_tab_btn"
              type="button"
              onClick={() => setStorageActiveTab('inventory')}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                storageActiveTab === 'inventory'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <HardDrive className="w-3 h-3" />
              <span>Vault Goods ({inventory.reduce((sum, item) => sum + item.quantity, 0)})</span>
            </button>
            <button
              id="storage_transfer_tab_btn"
              type="button"
              onClick={() => setStorageActiveTab('transfer')}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                storageActiveTab === 'transfer'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Forward className="w-3 h-3" />
              <span>Transfer</span>
            </button>
          </div>

          {storageActiveTab === 'transfer' ? (
            <div className={`p-4 rounded-2xl border text-left space-y-3 animate-fadeIn ${s.bgCard}`} id="storage_transfer_section">
              <div className="flex justify-between items-center border-b border-white/10 pb-2">
                <div>
                  <h3 className="text-[11px] font-black uppercase text-indigo-400 tracking-wider m-0">Storage Peer Transfer</h3>
                  <p className="text-[8px] text-slate-400 m-0">Send owned products securely using a recipient Storage Number</p>
                </div>
                <span className="text-[7.5px] bg-indigo-500/20 text-indigo-300 font-mono font-bold px-2 py-0.5 rounded border border-indigo-500/30 uppercase">
                  Transaction
                </span>
              </div>

              {transferSuccess && (
                <div className="p-2.5 bg-emerald-950/80 border border-emerald-500/40 rounded-xl text-[9px] text-emerald-200 font-semibold leading-relaxed flex items-start gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{transferSuccess}</span>
                </div>
              )}

              {transferError && (
                <div className="p-2.5 bg-rose-950/80 border border-rose-500/40 rounded-xl text-[9px] text-rose-200 font-semibold leading-relaxed flex items-start gap-2 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{transferError}</span>
                </div>
              )}

              <form onSubmit={handleExecuteTransfer} className="space-y-3">
                {/* 1. Recipient Storage Number */}
                <div className="space-y-1">
                  <label className="text-[8.5px] uppercase font-extrabold text-slate-300 block font-mono">
                    1. Recipient Storage Number
                  </label>
                  <input
                    id="transfer_recipient_number_input"
                    type="text"
                    placeholder="Enter recipient ID (e.g. 839201)"
                    value={transferRecipientNo}
                    onChange={(e) => {
                      setTransferRecipientNo(e.target.value);
                      setTransferError('');
                    }}
                    required
                    className={`w-full border rounded-xl p-2.5 text-xs text-white font-mono tracking-wider ${s.input}`}
                  />
                </div>

                {/* 2. Select Product */}
                <div className="space-y-1">
                  <label className="text-[8.5px] uppercase font-extrabold text-slate-300 block font-mono">
                    2. Select Product
                  </label>
                  {inventory.length === 0 ? (
                    <p className="text-[9px] text-amber-400 italic p-2 bg-black/30 rounded-xl border border-white/5 m-0">
                      You currently have no products in your storage vault to transfer.
                    </p>
                  ) : (
                    <select
                      id="transfer_product_select"
                      value={transferSelectedItemId}
                      onChange={(e) => {
                        const selectedId = e.target.value;
                        const item = inventory.find(it => it.id === selectedId);
                        if (item?.isCurrentDevice) {
                          setTransferError("You cannot transfer a phone while it is In Use. Switch to another phone first.");
                          return;
                        }
                        setTransferSelectedItemId(selectedId);
                        setTransferError('');
                        if (item) {
                          setTransferQty(1);
                        }
                      }}
                      required
                      className={`w-full border rounded-xl p-2.5 text-xs text-white ${s.input}`}
                    >
                      <option value="">-- Select Product --</option>
                      {inventory.map(it => (
                        <option key={it.id} value={it.id} disabled={Boolean(it.isCurrentDevice)}>
                          {it.name}
                          {it.isCurrentDevice
                            ? ' (In Use — Switch phone to transfer)'
                            : ` (Owned: ${it.quantity} units)`}
                        </option>
                      ))}
                    </select>
                  )}
                  {inventory.some((it) => it.isCurrentDevice) && (
                    <p className="text-[7.5px] text-amber-400 font-mono m-0 pt-0.5">
                      🔒 Phones marked In Use cannot be transferred until you switch to another device.
                    </p>
                  )}
                </div>

                {/* 3. Unit Quantity */}
                {(() => {
                  const selItem = inventory.find(it => it.id === transferSelectedItemId);
                  const maxUnits = selItem ? (selItem.quantity || 1) : 1;
                  const isSingleUnit = selItem ? selItem.quantity === 1 : false;

                  return (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[8.5px] font-mono">
                        <label className="uppercase font-extrabold text-slate-300 block">
                          3. Unit Quantity
                        </label>
                        {selItem && (
                          <span className="text-slate-400">
                            Available: <strong className="text-emerald-400 font-bold">{selItem.quantity} units</strong>
                          </span>
                        )}
                      </div>
                      <input
                        id="transfer_unit_quantity_input"
                        type="number"
                        min={1}
                        max={maxUnits}
                        value={isSingleUnit ? 1 : transferQty}
                        disabled={isSingleUnit || !selItem}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1;
                          const clamped = Math.min(Math.max(1, val), maxUnits);
                          setTransferQty(clamped);
                        }}
                        required
                        className={`w-full border rounded-xl p-2.5 text-xs text-white font-mono ${s.input} ${
                          isSingleUnit || !selItem ? 'opacity-50 cursor-not-allowed bg-black/40' : ''
                        }`}
                      />
                      {isSingleUnit && (
                        <p className="text-[7.5px] text-amber-400 font-mono m-0">
                          🔒 Locked at 1 (you only own 1 unit of this product)
                        </p>
                      )}
                    </div>
                  );
                })()}

                <button
                  id="submit_storage_transfer_btn"
                  type="submit"
                  disabled={isTransferring || inventory.length === 0 || !transferSelectedItemId}
                  className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-2 mt-2"
                >
                  {isTransferring ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Processing Transfer...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Transfer</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* Dashboard Summary Specs */}
              <div className="grid grid-cols-2 gap-2.5 text-none">
                <div className={`p-2.5 rounded-xl text-left ${s.bgCard}`}>
                  <span className={`text-[8px] uppercase tracking-wider font-bold font-sans ${s.textMuted}`}>Total items</span>
                  <h2 className="text-md font-black text-white mt-1 font-sans leading-none">{inventory.reduce((sum, item) => sum + item.quantity, 0)}</h2>
                </div>
                <div className={`p-2.5 rounded-xl text-left ${s.bgCard}`}>
                  <span className={`text-[8px] uppercase tracking-wider font-bold font-sans ${s.textMuted}`}>Categories</span>
                  <h2 className="text-md font-black text-white mt-1 font-sans leading-none">
                    {Array.from(new Set(inventory.map(item => item.category))).length}
                  </h2>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="storage_search_input"
                  type="text"
                  placeholder="Search physical inventory..."
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  className={`w-full border rounded-xl py-2 pl-8.5 pr-4 text-xs text-white ${s.input}`}
                />
              </div>
            </>
          )}

          {/* Incoming Shopit Shipments */}
          {storageActiveTab === 'inventory' && shopitOrders.some((o) => !o.delivered) && (
            <div className={`p-3 rounded-2xl border space-y-2 text-left ${s.bgCard}`} id="storage_incoming_shipments_box">
              <div className="flex items-center justify-between">
                <span className="text-[9px] uppercase font-black tracking-widest text-amber-400 flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> Incoming Shipments
                </span>
                <span className="text-[8px] font-mono text-slate-400">
                  {shopitOrders.filter((o) => !o.delivered).length} active
                </span>
              </div>
              <div className="space-y-1.5">
                {shopitOrders
                  .filter((o) => !o.delivered)
                  .map((ord) => {
                    const etaDate = new Date(ord.deliveredAt).toLocaleDateString([], {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    });
                    const shippingToNg = ord.currency === 'USD' && !ord.arrivalEmailSent;
                    const ngDate = ord.arrivesNigeriaAt
                      ? new Date(ord.arrivesNigeriaAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })
                      : '';
                    return (
                      <div
                        key={ord.id}
                        className="p-2 rounded-xl bg-black/30 border border-white/5 space-y-0.5 text-[8.5px]"
                      >
                        <div className="flex justify-between items-center font-bold">
                          <span className="text-white truncate">{ord.orderNumber}</span>
                          <span
                            className={`text-[7.5px] px-1.5 py-0.5 rounded font-mono ${
                              shippingToNg
                                ? 'bg-sky-500/20 text-sky-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {shippingToNg
                              ? `Shipping to NG (${ngDate})`
                              : `Out for Delivery (${etaDate})`}
                          </span>
                        </div>
                        <p className="text-[8px] text-slate-400 truncate">
                          {ord.items
                            .map((x: any) => `${x.quantity ?? x.qty ?? 1}× ${x.name}`)
                            .join(', ')}
                        </p>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Inventory Catalog list */}
          <div className="space-y-2">
            <p className="text-[9px] uppercase font-bold text-slate-400 text-left tracking-widest pl-0.5">Physical Goods Box</p>
            {searchFiltered.length === 0 ? (
              <div className={`p-6 text-center text-none rounded-2xl border ${s.bgCard}`}>
                <span className="text-2xl select-none">&#128148;</span>
                <p className="text-[10px] text-slate-400 mt-1.5 uppercase tracking-wider font-sans">No matching physical goods</p>
              </div>
            ) : (
              searchFiltered.map(it => (
                <div 
                  id={`inventory_item_${it.id}`}
                  key={it.id} 
                  className={`p-2.5 rounded-2xl flex gap-3 text-left transition ${s.bgCard}`}
                >
                  <img src={it.image} className="w-11 h-11 rounded-xl object-cover bg-slate-800 border border-slate-700/60 shrink-0" referrerPolicy="no-referrer" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex justify-between items-start text-none">
                      <h4 className="text-[10.5px] font-black text-white truncate pr-2" title={it.name}>{it.name}</h4>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full font-mono font-sans ${s.badge}`}>Qty: {it.quantity}</span>
                    </div>
                    
                    <div className="flex justify-between items-center text-[8.5px] text-slate-400 font-mono">
                      <span>Cat: <strong className="text-indigo-300 uppercase">{it.category}</strong></span>
                      <span>Price: <strong className="text-emerald-400">{it.paidPriceText || (it.usdPrice ? `$${it.usdPrice}` : `$${it.price || 0}`)}</strong></span>
                    </div>
                    
                    <div className="flex justify-between items-center text-[7.5px] text-slate-500 font-mono">
                      <span>Total Paid: <strong className="text-white">{(it.paidPriceText ? (it.paidPriceText.startsWith('₦') ? '₦' + (it.purchasePrice * it.quantity).toLocaleString() : '$' + (it.purchasePrice * it.quantity).toLocaleString()) : (it.usdPrice ? `$${it.usdPrice * it.quantity}` : `$${(it.price || 0) * it.quantity}`))}</strong></span>
                      <span>{it.purchaseDate || 'Just now'}</span>
                    </div>

                    {/* Real Estate Folder badge and rental timer if applicable */}
                    {(it.category === 'Real Estate' || it.folder === 'Real Estate') && (
                      <div className="bg-indigo-950/80 border border-indigo-500/30 rounded-xl p-1.5 mt-1 text-[8px] font-mono space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-indigo-300 font-bold flex items-center gap-1">
                            <Building className="w-3 h-3 text-indigo-400" /> Folder: <strong className="text-white">Real Estate</strong>
                          </span>
                          <span className="text-[7.5px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200 border border-indigo-500/30 font-bold uppercase">
                            {it.isRented ? 'Rented Asset' : 'Purchased Property'}
                          </span>
                        </div>
                        {it.location && (
                          <div className="text-slate-300 text-[8px] truncate flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 text-rose-400 shrink-0" /> {it.location}
                          </div>
                        )}
                        {it.isRented && it.nextPaymentDate && (
                          <div className="pt-1 border-t border-indigo-900/60 flex items-center justify-between text-[8px] text-amber-300 font-bold">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-amber-400 animate-pulse" /> Rent Renewal:
                            </span>
                            <span className="bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30 text-amber-200">
                              {(() => {
                                const target = new Date(it.nextPaymentDate).getTime();
                                const now = systemTime.getTime();
                                const diff = target - now;
                                if (diff <= 0) return 'Rent Due Now!';
                                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                                const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                                return `${days}d ${hours}h ${mins}m remaining`;
                              })()}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Electronics Device Specs & Use / Switch / In Use Action */}
                    {it.category === 'Electronics' && it.electronicsSubType === 'device' && (
                      <div className="bg-slate-900/75 border border-white/10 rounded-xl p-2 mt-1 text-[8px] space-y-1.5">
                        {it.deviceUsability === 'usable' ? (
                          <>
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <span className="text-emerald-300 font-bold uppercase tracking-wider text-[7.5px] block">
                                  {it.id === BASE_STORAGE_DEVICE_ID ? 'Base Device' : 'Usable Device'}
                                </span>
                                <span className="text-white font-semibold text-[9px] block truncate">
                                  {it.deviceModelType === 'Android'
                                    ? `${it.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME} (Android)`
                                    : it.deviceModelType || 'iPhone 17 Pro'}{' '}
                                  · {formatChassisColorLabel(it.deviceColor)} · {it.deviceStorage || '64GB'}
                                  {it.deviceModelType === 'Android' && it.androidBatteryMah
                                    ? ` · ${it.androidBatteryMah} mAh`
                                    : ''}
                                  {it.deviceModelType === 'Android' && it.androidHasSideFingerprint
                                    ? ' · Side Fingerprint'
                                    : ''}
                                </span>
                              </div>
                              {it.isCurrentDevice ? (
                                <span
                                  id={`storage_device_in_use_${it.id}`}
                                  className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[8px] font-bold shrink-0"
                                >
                                  In Use
                                </span>
                              ) : it.hasBeenActivated ? (
                                <button
                                  id={`storage_switch_device_${it.id}_btn`}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmSwitchDeviceItem(it);
                                  }}
                                  className="px-3 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-[8.5px] shadow-xs active:scale-95 transition cursor-pointer shrink-0"
                                >
                                  Switch
                                </button>
                              ) : (
                                <button
                                  id={`storage_use_device_${it.id}_btn`}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmSwitchDeviceItem(it);
                                  }}
                                  className="px-3 py-1 rounded-lg bg-[#007AFF] hover:bg-[#0066D6] text-white font-bold text-[8.5px] shadow-xs active:scale-95 transition cursor-pointer shrink-0"
                                >
                                  Use
                                </button>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center justify-between">
                            <span className="text-zinc-300 font-semibold text-[8px]">
                              Non-Usable Electronics · Standard Good
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Seized Loan Collateral Notice */}
                    {it.seizedByMonipayLoan && (
                      <div className="bg-red-500/15 border border-red-500/40 rounded-xl p-2 mt-1 text-[8px] text-red-300 font-bold flex items-center justify-between gap-2">
                        <span>🔒 Seized by MoniPay (Loan Collateral)</span>
                        <span className="text-[7px] uppercase text-red-200/80">Locked until repaid</span>
                      </div>
                    )}

                    {/* Electronics System (Laptop / Desktop) Specs & Launch Action */}
                    {it.category === 'Electronics' && it.electronicsSubType === 'system' && it.systemSpec && (
                      <div className="bg-slate-900/80 border border-sky-400/30 rounded-xl p-2 mt-1 text-[8px] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-sky-300 font-bold uppercase tracking-wider text-[7.5px] block">
                            Computer System · {it.systemSpec.osName}
                          </span>
                          <span className="text-white font-semibold text-[9px] block truncate">
                            {it.systemSpec.brand} · {it.systemSpec.processor} · {it.systemSpec.storage} · {it.systemSpec.inputMode === 'mouse-only' ? 'Mouse Only' : 'Touch & Mouse'}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(it.seizedByMonipayLoan)}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (it.seizedByMonipayLoan) return;
                            const nextInv = inventory.map((row) =>
                              row.id === it.id ? { ...row, hasBeenActivated: true } : row
                            );
                            setInventory(nextInv);
                            try {
                              localStorage.setItem('storage_inventory', JSON.stringify(nextInv));
                            } catch {}
                            void setHeavyItem('storage_inventory', nextInv).catch(() => {});
                            window.dispatchEvent(new Event('storage_inventory_updated'));
                            setActiveSystemSpec({
                              ...it.systemSpec,
                              id: it.id,
                              profileSetupComplete: Boolean(it.hasBeenActivated),
                            });
                            onTriggerNotification(
                              `${it.systemSpec.brand} ${it.systemSpec.osName}`,
                              it.hasBeenActivated ? 'Switched to system.' : 'Booting first-time setup...'
                            );
                          }}
                          className={`px-3 py-1 rounded-lg font-bold text-[8.5px] shadow-xs transition shrink-0 ${
                            it.seizedByMonipayLoan
                              ? 'bg-zinc-700 text-zinc-400 cursor-not-allowed opacity-65'
                              : 'bg-sky-500 hover:bg-sky-400 text-white active:scale-95 cursor-pointer'
                          }`}
                        >
                          {it.seizedByMonipayLoan ? 'Seized' : it.hasBeenActivated ? 'Switch' : 'Use'}
                        </button>
                      </div>
                    )}

                    {/* Remove Product Options and Actions (disabled for In Use device or Seized collateral) */}
                    {!it.isCurrentDevice && !it.seizedByMonipayLoan && (
                      <div className="flex justify-end pt-1.5 border-t border-white/5 mt-1">
                        {confirmDeleteId === it.id ? (
                          <div className="flex gap-1 items-center animate-fadeIn">
                            <span className="text-[7px] text-amber-500 font-bold uppercase mr-1">Confirm deletion?</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const nextInv = inventory.filter(x => x.id !== it.id);
                                setInventory(nextInv);
                                try {
                                  localStorage.setItem('storage_inventory', JSON.stringify(nextInv));
                                  const rawReg = localStorage.getItem('global_physical_devices_v1');
                                  if (rawReg) {
                                    const parsedReg = JSON.parse(rawReg);
                                    if (Array.isArray(parsedReg)) {
                                      localStorage.setItem(
                                        'global_physical_devices_v1',
                                        JSON.stringify(parsedReg.filter((r: any) => r?.id !== it.id))
                                      );
                                    }
                                  }
                                } catch {
                                  // ignore quota error
                                }
                                void setHeavyItem('storage_inventory', nextInv).catch(() => {});
                                setConfirmDeleteId(null);
                                onTriggerNotification("Storage Registry", `Removed item "${it.name}" from your virtual storage.`);
                                addLog(`Storage: Removed item "${it.name}" successfully.`);
                                window.dispatchEvent(new Event('storage_inventory_updated'));
                              }}
                              className="bg-red-600 hover:bg-red-500 text-white font-bold text-[7.5px] px-1.5 py-0.5 rounded uppercase cursor-pointer"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteId(null);
                              }}
                              className="bg-zinc-700 hover:bg-zinc-650 text-zinc-200 text-[7.5px] px-1.5 py-0.5 rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(it.id);
                            }}
                            className="flex items-center gap-1 py-0.5 px-2 rounded bg-red-650/10 hover:bg-red-500/15 text-rose-450 hover:text-red-400 border border-rose-500/10 transition cursor-pointer text-[7.5px] font-mono"
                            title="Remove from Storage"
                          >
                            <Trash2 className="w-2.5 h-2.5" /> Remove Good
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Confirm Switch / Activate Purchased Device Modal */}
        {confirmSwitchDeviceItem && (
          <div
            id="storage_switch_device_modal"
            className="absolute inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div className="w-full max-w-[270px] bg-slate-900 border border-white/15 rounded-3xl p-4 space-y-3 shadow-2xl text-left">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#007AFF]/20 text-sky-400 flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-extrabold text-white">
                    Switch{' '}
                    {confirmSwitchDeviceItem.deviceModelType === 'Samsung Z Fold 8'
                      ? 'Samsung'
                      : confirmSwitchDeviceItem.deviceModelType === 'Android'
                        ? 'Android'
                        : 'iPhone'}{' '}
                    Device?
                  </h4>
                  <p className="text-[9.5px] text-sky-300 font-semibold truncate">
                    {confirmSwitchDeviceItem.deviceModelType === 'Android'
                      ? confirmSwitchDeviceItem.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME
                      : confirmSwitchDeviceItem.deviceModelType || 'iPhone 17 Pro'}{' '}
                    · {formatChassisColorLabel(confirmSwitchDeviceItem.deviceColor)} · {confirmSwitchDeviceItem.deviceStorage || '64GB'}
                  </p>
                </div>
              </div>

              <p className="text-[10.5px] text-slate-300 leading-relaxed">
                Do you want to switch from your current phone to{' '}
                {confirmSwitchDeviceItem.hasBeenActivated ? 'your ' : 'this new '}
                <strong className="text-white">
                  {confirmSwitchDeviceItem.deviceModelType === 'Android'
                    ? confirmSwitchDeviceItem.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME
                    : confirmSwitchDeviceItem.deviceModelType || 'iPhone 17 Pro'}{' '}
                  ({formatChassisColorLabel(confirmSwitchDeviceItem.deviceColor)}, {confirmSwitchDeviceItem.deviceStorage || '64GB'})
                </strong>
                ?
              </p>
              <p className="text-[9px] text-slate-400 leading-snug bg-black/30 p-2 rounded-xl border border-white/5">
                {confirmSwitchDeviceItem.hasBeenActivated
                  ? `Confirming switches to that device’s saved ${confirmSwitchDeviceItem.deviceModelType === 'Android' || confirmSwitchDeviceItem.deviceModelType === 'Samsung Z Fold 8' ? 'Google' : 'iCloud'} account, apps, and hardware build.`
                  : confirmSwitchDeviceItem.deviceModelType === 'Samsung Z Fold 8'
                    ? 'Selecting Yes launches Samsung Z Fold 8 activation where you can select apps to add and sign in with your @gmail.com email.'
                    : confirmSwitchDeviceItem.deviceModelType === 'Android'
                      ? `Selecting Yes launches Activate ${confirmSwitchDeviceItem.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME} where you can select apps to add and sign in with your @gmail.com email.`
                      : 'Selecting Yes launches Activate iPhone where you can choose what apps/data to add, set up your iCloud & Email, and get a fresh new wallpaper.'}
              </p>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  id="storage_switch_device_no_btn"
                  type="button"
                  onClick={() => setConfirmSwitchDeviceItem(null)}
                  className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                >
                  No, Cancel
                </button>
                <button
                  id="storage_switch_device_yes_btn"
                  type="button"
                  onClick={() => {
                    const targetItem = confirmSwitchDeviceItem;
                    setConfirmSwitchDeviceItem(null);
                    if (targetItem.hasBeenActivated) {
                      window.dispatchEvent(
                        new CustomEvent('ios_trigger_switch_device', {
                          detail: { storageItem: targetItem },
                        })
                      );
                    } else {
                      const nextModel = toDeviceModel(targetItem.deviceModelType);
                      const allowedColors = getColorsForDeviceModel(nextModel);
                      window.dispatchEvent(
                        new CustomEvent('ios_trigger_activate_iphone', {
                          detail: {
                            device: {
                              model: nextModel,
                              color:
                                targetItem.deviceColor ||
                                allowedColors[0]?.id ||
                                (nextModel === 'android' ? 'navyblue' : 'orange'),
                              storage: targetItem.deviceStorage || (nextModel === 'android' ? '64GB' : '256GB'),
                              sourceStorageItemId: targetItem.id,
                              ...(nextModel === 'android'
                                ? {
                                    androidPhoneName: targetItem.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME,
                                    androidCameraType: targetItem.androidCameraType || DEFAULT_ANDROID_CAMERA_TYPE,
                                    androidInterfaceType: targetItem.androidInterfaceType || DEFAULT_ANDROID_INTERFACE_TYPE,
                                    androidBatteryMah: targetItem.androidBatteryMah || DEFAULT_ANDROID_BATTERY_MAH,
                                    androidHasSideFingerprint: Boolean(targetItem.androidHasSideFingerprint),
                                  }
                                : {}),
                            },
                          },
                        })
                      );
                    }
                  }}
                  className="py-2 rounded-xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[10px] font-bold cursor-pointer shadow-sm"
                >
                  Yes, Switch
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==========================================
  // RENDER PHONE APP (Fully Featured, Interactive iOS-like Call/Phone Application)
  // ==========================================
  const renderPhoneApp = () => {
    const COUNTRY_CODES = [
      { flag: '🇺🇸', code: '+1', name: 'United States' },
      { flag: '🇳🇬', code: '+234', name: 'Nigeria' },
      { flag: '🇬🇧', code: '+44', name: 'United Kingdom' },
      { flag: '🇨🇦', code: '+1', name: 'Canada' },
      { flag: '🇮🇳', code: '+91', name: 'India' },
      { flag: '🇿🇦', code: '+27', name: 'South Africa' },
      { flag: '🇩🇪', code: '+49', name: 'Germany' },
      { flag: '🇫🇷', code: '+33', name: 'France' },
      { flag: '🇦🇺', code: '+61', name: 'Australia' },
      { flag: '🇸🇬', code: '+65', name: 'Singapore' },
      { flag: '🇧🇷', code: '+55', name: 'Brazil' },
      { flag: '🇯🇵', code: '+81', name: 'Japan' },
    ];

    const CONTACT_GRADIENTS = [
      'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)', // Soft blue-purple (like image 3)
      'linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)', // Pale magenta-violet
      'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)', // Sweet blush pink
      'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)', // Mint sea
      'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)', // Blue metallic
      'linear-gradient(135deg, #fda085 0%, #f6d365 100%)', // Sun Apricot
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', // Mystic purple
    ];

    const formatDuration = (secs: number) => {
      const min = Math.floor(secs / 60);
      const s = secs % 60;
      return `${min}:${s < 10 ? '0' : ''}${s}`;
    };

    const playDialTone = (digit: string) => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        const freqs: { [key: string]: [number, number] } = {
          '1': [697, 1209], '2': [697, 1336], '3': [697, 1477],
          '4': [770, 1209], '5': [770, 1336], '6': [770, 1477],
          '7': [852, 1209], '8': [852, 1336], '9': [852, 1477],
          '*': [941, 1209], '0': [941, 1336], '#': [941, 1477]
        };

        const f = freqs[digit] || [350, 440];
        osc1.frequency.value = f[0];
        osc2.frequency.value = f[1];

        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start();
        osc2.start();
        osc1.stop(ctx.currentTime + 0.12);
        osc2.stop(ctx.currentTime + 0.12);
      } catch (e) {}
    };

    const handleKeypadTap = (digit: string) => {
      playDialTone(digit);
      setDialedDigits(prev => prev + digit);
    };

    const handleBackspace = () => {
      setDialedDigits(prev => prev.slice(0, -1));
    };

    const initiateCall = (name: string, number: string) => {
      setActiveCall({
        nameOrNumber: name,
        phoneNumber: number,
        isConnected: false,
        durationSeconds: 0,
        isMuted: false,
        isSpeaker: false
      });
      addLog(`Calling simulated: Dialing ${name} (${number})...`);
    };

    const endCall = () => {
      if (!activeCall) return;
      const durationStr = activeCall.isConnected ? formatDuration(activeCall.durationSeconds) : '0:00';
      const callTimeStr = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      // Save call to local recents
      const newRecent = {
        id: 'call_' + Date.now(),
        nameOrNumber: activeCall.nameOrNumber,
        phoneNumber: activeCall.phoneNumber,
        timestamp: callTimeStr,
        type: activeCall.isConnected ? 'outgoing' : 'missed',
        duration: durationStr
      };

      setRecents(prev => [newRecent, ...prev]);
      addLog(`Call logged: ${activeCall.nameOrNumber} call ended. Duration: ${durationStr}`);
      setActiveCall(null);
    };

    // Photo input handler for contact compilation (compressed & permanently persisted)
    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const dataUrl = await serializeImageToPermanentDataUrl(file, 420, 0.85);
        setContactFormPhoto(dataUrl);
      } catch {
        const reader = new FileReader();
        reader.onload = (loadEvt) => {
          if (loadEvt.target?.result) {
            setContactFormPhoto(loadEvt.target.result as string);
          }
        };
        reader.readAsDataURL(file);
      }
    };

    const getInitials = (first: string, last: string) => {
      const f = first ? first.charAt(0).toUpperCase() : '';
      const l = last ? last.charAt(0).toUpperCase() : '';
      return f + l || '?';
    };

    // Handle adding contact action
    const handleSaveContact = () => {
      if (!contactFormFirst.trim()) {
        alert("First name is required to save a contact!");
        return;
      }

      const gradientVal = CONTACT_GRADIENTS[contactFormGradientIndex];
      const newContact = {
        id: 'contact_' + Date.now(),
        firstName: contactFormFirst.trim(),
        lastName: contactFormLast.trim(),
        companyName: contactFormCompany.trim(),
        phoneCountryCode: contactFormCountry,
        phoneNumber: contactFormPhone.trim() || 'No number',
        avatarColor: gradientVal,
        photoUrl: contactFormPhoto,
        starred: false
      };

      setContacts(prev => [...prev].concat(newContact));
      addLog(`Contact added: Saved ${newContact.firstName} ${newContact.lastName}`);
      
      // Close forms, clear inputs
      setIsAddingContact(false);
      setContactFormFirst('');
      setContactFormLast('');
      setContactFormCompany('');
      setContactFormCountry('+1');
      setContactFormPhone('');
      setContactFormPhoto(null);
      setContactFormGradientIndex(0);
    };

    // Star/Favorite toggle
    const toggleStarContact = (cid: string) => {
      setContacts(prev => prev.map(c => c.id === cid ? { ...c, starred: !c.starred } : c));
    };

    const handleDeleteContact = (cid: string) => {
      setContacts(prev => prev.filter(c => c.id !== cid));
      setSelectedContactDetail(null);
    };

    // Filtered lists
    const filteredContacts = contacts.filter(c => {
      const full = `${c.firstName} ${c.lastName}`.toLowerCase();
      const num = c.phoneNumber.replace(/[^0-9]/g, '');
      const query = phoneSearchQuery.toLowerCase();
      return full.includes(query) || num.includes(query) || c.phoneNumber.includes(query);
    });

    const contactsGrouped = filteredContacts.reduce((groups: { [key: string]: any[] }, contact) => {
      const letter = contact.firstName.charAt(0).toUpperCase() || '#';
      if (!groups[letter]) {
        groups[letter] = [];
      }
      groups[letter].push(contact);
      return groups;
    }, {});

    // Sorted section letters
    const sortedLetters = Object.keys(contactsGrouped).sort();

    // Recents filtering
    const filteredRecents = recents.filter(r => {
      if (recentsSegment === 'missed' && r.type !== 'missed') return false;
      const q = phoneSearchQuery.toLowerCase();
      return r.nameOrNumber.toLowerCase().includes(q) || r.phoneNumber.includes(q);
    });

    const favorites = contacts.filter(c => c.starred);

    return (
      <div className="flex flex-col h-full bg-black text-white p-0 font-sans select-none relative" id="phone_app_container">
        
        {/* ==================================== */}
        {/* TAB SCREENS BODY */}
        {/* ==================================== */}
        <div className="flex-1 overflow-y-auto px-4.5 pt-12 pb-20">
          
          {/* TAB 1: FAVORITES */}
          {phoneActiveTab === 'favorites' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center pt-2">
                <span className="text-sky-500 text-xs md:text-sm cursor-pointer hover:opacity-80">Edit</span>
                <Plus className="w-5 h-5 text-sky-500 cursor-pointer hover:opacity-85" onClick={() => {
                  setPhoneActiveTab('contacts');
                }} />
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-2">Favorites</h1>
              
              {favorites.length === 0 ? (
                <div className="h-44 flex flex-col items-center justify-center text-center space-y-2">
                  <Star className="w-10 h-10 text-zinc-650 text-zinc-600 animate-pulse" />
                  <p className="text-zinc-400 font-bold text-xs">No Favorites Yet</p>
                  <p className="text-zinc-550 text-[10px] max-w-[70%] leading-relaxed">Starred contacts live here for fast automated spatial dial workflows.</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-800 border-t border-zinc-800">
                  {favorites.map(fav => (
                    <div 
                      key={fav.id}
                      className="flex items-center justify-between py-3 cursor-pointer hover:bg-zinc-900/40"
                      onClick={() => setSelectedContactDetail(fav)}
                    >
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white relative shadow-inner shrink-0 overflow-hidden"
                          style={{ background: fav.photoUrl ? 'none' : fav.avatarColor }}
                        >
                          {fav.photoUrl ? (
                            <img src={fav.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            getInitials(fav.firstName, fav.lastName)
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">{fav.firstName} {fav.lastName}</p>
                          <p className="text-[10px] text-zinc-500 font-medium">{fav.phoneNumber}</p>
                        </div>
                      </div>
                      <Phone className="w-4 h-4 text-sky-400 fill-sky-400/10 hover:scale-110 active:scale-95 transition" onClick={(e) => {
                        e.stopPropagation();
                        initiateCall(`${fav.firstName} ${fav.lastName}`, fav.phoneNumber);
                      }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: RECENTS (Image 1 replica) */}
          {phoneActiveTab === 'recents' && (
            <div className="space-y-3 pt-1">
              {/* Header bar controls */}
              <div className="flex items-center justify-between py-1">
                <span className="text-sky-500 text-xs md:text-sm font-medium hover:opacity-80 cursor-pointer">Edit</span>
                
                {/* Segment Controls All/Missed */}
                <div className="bg-zinc-850 p-0.5 rounded-lg flex gap-0.5 w-28 text-center shrink-0 border border-zinc-800 shadow-inner">
                  <button 
                    onClick={() => setRecentsSegment('all')}
                    className={`text-[9px] font-bold py-0.5 px-3 rounded-md flex-1 transition-all ${recentsSegment === 'all' ? 'bg-zinc-700 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}`}
                  >
                    All
                  </button>
                  <button 
                    onClick={() => setRecentsSegment('missed')}
                    className={`text-[9px] font-bold py-0.5 px-3 rounded-md flex-1 transition-all ${recentsSegment === 'missed' ? 'bg-zinc-700 text-white shadow-sm' : 'text-zinc-400 hover:text-zinc-200'}`}
                  >
                    Missed
                  </button>
                </div>
                
                <div className="w-6 h-6 flex items-center justify-end">
                  {recents.length > 0 && (
                    <span 
                      onClick={() => {
                        if (confirm("Clear all simulated call logs?")) setRecents([]);
                      }} 
                      className="text-red-500 font-bold text-[10px] hover:opacity-90 cursor-pointer"
                    >
                      Clear
                    </span>
                  )}
                </div>
              </div>

              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">Recents</h1>

              {/* iOS-styled Search Bar */}
              <div className="relative flex items-center py-0.5">
                <Search className="absolute left-2.5 w-3.5 h-3.5 text-zinc-500" />
                <input 
                  type="text" 
                  placeholder="Search" 
                  className="w-full bg-zinc-900 text-zinc-200 text-xs pl-8 pr-3 py-1.5 rounded-xl border border-zinc-800/80 outline-none placeholder-zinc-550 focus:border-zinc-700/80"
                  value={phoneSearchQuery}
                  onChange={(e) => setPhoneSearchQuery(e.target.value)}
                />
              </div>

              {/* Recents list or no recents yet */}
              {filteredRecents.length === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-center space-y-2">
                  <p className="text-zinc-400 font-black text-lg md:text-xl">No Recents</p>
                  <p className="text-zinc-555 text-[10.5px] max-w-[70%] text-zinc-500 leading-normal">
                    {phoneSearchQuery ? "No search results match." : "No actual or simulated calls recorded yet."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-800 border-t border-zinc-800">
                  {filteredRecents.map((rec) => {
                    const matchedContact = contacts.find(c => `${c.firstName} ${c.lastName}`.trim() === rec.nameOrNumber);
                    return (
                      <div 
                        key={rec.id}
                        className="flex items-center justify-between py-2.5 hover:bg-zinc-900/30 cursor-pointer"
                        onClick={() => {
                          const contactMatch = contacts.find(c => `${c.firstName} ${c.lastName}`.trim().toLowerCase() === rec.nameOrNumber.toLowerCase() || c.phoneNumber === rec.phoneNumber);
                          if (contactMatch) {
                            setSelectedContactDetail(contactMatch);
                          } else {
                            initiateCall(rec.nameOrNumber, rec.phoneNumber);
                          }
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {/* Circle matching list */}
                          <div 
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0 text-white relative shadow-sm overflow-hidden"
                            style={{ background: matchedContact?.photoUrl ? 'none' : (matchedContact?.avatarColor || 'linear-gradient(135deg, #71717a 0%, #3f3f46 100%)') }}
                          >
                            {matchedContact?.photoUrl ? (
                              <img src={matchedContact.photoUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              getInitials(matchedContact?.firstName || rec.nameOrNumber, matchedContact?.lastName || '')
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className={`text-xs font-extrabold truncate ${rec.type === 'missed' ? 'text-red-500' : 'text-white'}`}>
                              {rec.nameOrNumber}
                            </p>
                            <span className="text-[9px] text-zinc-500 font-medium flex items-center gap-1">
                              <Phone className="w-2.5 h-2.5 shrink-0" />
                              {rec.type === 'outgoing' ? 'outgoing' : 'incoming'} • {rec.duration ? `(${rec.duration})` : 'calling'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-zinc-550 text-zinc-500 font-semibold shrink-0">{rec.timestamp}</span>
                          <button 
                            className="w-5 h-5 rounded-full border border-sky-500/10 flex items-center justify-center text-sky-500 hover:bg-sky-500/10 cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              initiateCall(rec.nameOrNumber, rec.phoneNumber);
                            }}
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CONTACTS (Image 2 replica) */}
          {phoneActiveTab === 'contacts' && (
            <div className="space-y-3 pt-1">
              <div className="flex justify-between items-center py-1">
                <span className="text-sky-500 text-xs md:text-sm cursor-pointer hover:opacity-80">Lists</span>
                <Plus className="w-5 h-5 text-sky-500 cursor-pointer hover:opacity-85" onClick={() => setIsAddingContact(true)} />
              </div>

              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-none mb-1">Contacts</h1>

              {/* iOS-styled search input */}
              <div className="relative flex items-center py-0.5">
                <Search className="absolute left-2.5 w-3.5 h-3.5 text-zinc-500 animate-duration-1000" />
                <input 
                  type="text" 
                  placeholder="Search" 
                  className="w-full bg-zinc-900 text-zinc-200 text-xs pl-8 pr-3 py-1.5 rounded-xl border border-zinc-800/80 outline-none placeholder-zinc-550 focus:border-zinc-700/80"
                  value={phoneSearchQuery}
                  onChange={(e) => setPhoneSearchQuery(e.target.value)}
                />
              </div>

              {/* User profile row 'My Card' */}
              <div 
                className="flex items-center gap-3 py-2 border-b border-zinc-850 cursor-pointer hover:bg-zinc-900/20"
                onClick={() => setSelectedContactDetail({
                  id: 'c_me',
                  firstName: firstName || 'Edward',
                  lastName: lastName || 'Azubuike',
                  phoneCountryCode: '+1',
                  phoneNumber: 'Edward\'s Personal ID',
                  avatarColor: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
                  starred: false,
                  isOwner: true
                })}
              >
                <div className="w-13 h-13 rounded-full bg-zinc-700 font-extrabold text-white text-base flex items-center justify-center border border-zinc-800 shadow-md">
                  {getInitials(firstName, lastName)}
                </div>
                <div>
                  <h3 className="text-xs font-black text-white">{firstName} {lastName}</h3>
                  <p className="text-[9.5px] text-zinc-500 font-bold uppercase tracking-wider leading-none mt-0.5">My Card</p>
                </div>
              </div>

              {/* Alphabetic index listing */}
              <div className="relative">
                {sortedLetters.length === 0 ? (
                  <div className="py-20 text-center text-zinc-550 text-xs font-bold text-zinc-500">
                    No contacts match search query.
                  </div>
                ) : (
                  <div className="space-y-4 pr-5">
                    {sortedLetters.map(letter => (
                      <div key={letter} className="space-y-1">
                        {/* Alphabet index header */}
                        <div className="text-[10px] font-black text-sky-450 uppercase border-b border-zinc-850 pb-1 pt-1 tracking-widest pl-1">
                          {letter}
                        </div>
                        {/* List group */}
                        <div className="divide-y divide-zinc-850/60 pl-1">
                          {contactsGrouped[letter].map(contact => (
                            <div 
                              key={contact.id}
                              className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-zinc-950 transition"
                              onClick={() => setSelectedContactDetail(contact)}
                            >
                              <span className="text-xs font-bold text-zinc-250 text-zinc-300">
                                <span className="text-white">{contact.firstName}</span> {contact.lastName}
                              </span>
                              <ChevronRight className="w-3.5 h-3.5 text-zinc-650 text-zinc-600" />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Vertical alpha bar along the right edge */}
                <div className="absolute right-0 top-1 bottom-1 flex flex-col items-center justify-center text-[7.5px] font-extrabold text-sky-500/80 space-y-0.5 select-none shrink-0 pointer-events-none pr-1">
                  {Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ#').map(char => (
                    <span key={char} className={`${sortedLetters.includes(char) ? 'text-sky-400 font-black' : 'opacity-40'}`}>
                      {char}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: KEYPAD (Sleek layout + dial tones) */}
          {phoneActiveTab === 'keypad' && (
            <div className="flex flex-col h-full justify-between items-center py-1">
              
              {/* Dialed Display output */}
              <div className="w-full text-center h-16 flex flex-col items-center justify-center p-2">
                <p className="text-2xl md:text-3xl font-light text-white font-mono tracking-tight tracking-wider truncate max-w-full">
                  {dialedDigits || ' '}
                </p>
                {dialedDigits && (
                  <button 
                    onClick={() => {
                      setContactFormPhone(dialedDigits);
                      setIsAddingContact(true);
                    }}
                    className="text-[9.5px] text-sky-400 font-bold hover:underline mt-1 cursor-pointer"
                  >
                    Add Number
                  </button>
                )}
              </div>

              {/* Keyboard Grid */}
              <div className="grid grid-cols-3 gap-x-5.5 gap-y-3.5 max-w-[260px] mx-auto pt-2 pb-4">
                {[
                  { main: '1', sub: ' ' },
                  { main: '2', sub: 'A B C' },
                  { main: '3', sub: 'D E F' },
                  { main: '4', sub: 'G H I' },
                  { main: '5', sub: 'J K L' },
                  { main: '6', sub: 'M N O' },
                  { main: '7', sub: 'P Q R S' },
                  { main: '8', sub: 'T U V' },
                  { main: '9', sub: 'W X Y Z' },
                  { main: '*', sub: ' ' },
                  { main: '0', sub: '+' },
                  { main: '#', sub: ' ' }
                ].map(key => (
                  <button
                    key={key.main}
                    onClick={() => handleKeypadTap(key.main)}
                    className="w-14 h-14 md:w-15 md:h-15 rounded-full bg-zinc-850 hover:bg-zinc-750 active:bg-zinc-650 text-white flex flex-col items-center justify-center leading-none transition duration-100 cursor-pointer shadow-sm select-none"
                  >
                    <span className="text-lg font-extrabold">{key.main}</span>
                    <span className="text-[7.5px] font-bold text-zinc-500 uppercase tracking-widest mt-0.5">{key.sub}</span>
                  </button>
                ))}
              </div>

              {/* Outermost functional bar for keypad dial & deleting keys */}
              <div className="w-full max-w-[260px] flex items-center justify-between relative mt-1 select-none">
                <div className="w-14 h-14" /> {/* spacer */}
                
                {/* Big dial key */}
                <button
                  onClick={() => {
                    if (!dialedDigits) return;
                    initiateCall('Unknown Number', dialedDigits);
                  }}
                  disabled={!dialedDigits}
                  className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition active:scale-95 duration-100 cursor-pointer ${dialedDigits ? 'bg-emerald-500 hover:bg-emerald-450 text-white' : 'bg-emerald-800/30 text-emerald-700/60 cursor-not-allowed'}`}
                >
                  <Phone className="w-6 h-6 fill-current" />
                </button>

                {/* Delete backspace */}
                {dialedDigits ? (
                  <button
                    onClick={handleBackspace}
                    className="w-14 h-14 rounded-full flex items-center justify-center text-zinc-400 hover:text-white transition cursor-pointer select-none"
                  >
                    <span className="text-xs font-bold leading-none bg-zinc-850 rounded-full px-2.5 py-1 text-[10px] uppercase font-mono tracking-widest">Del</span>
                  </button>
                ) : (
                  <div className="w-14 h-14" />
                )}
              </div>

            </div>
          )}

          {/* TAB 5: VOICEMAIL */}
          {phoneActiveTab === 'voicemail' && (
            <div className="space-y-4 pt-4">
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-2">Voicemail</h1>
              <div className="h-64 flex flex-col items-center justify-center text-center space-y-3">
                <Voicemail className="w-12 h-12 text-zinc-650 text-zinc-600 scale-125" />
                <p className="text-zinc-400 font-extrabold text-sm mt-3">No Voicemail Available</p>
                <p className="text-zinc-550 text-[10px] max-w-[70%] text-zinc-500">No voice mailbox is active on this carrier sim card profile.</p>
                <button 
                  onClick={() => initiateCall('Voicemail Portal', '*86')}
                  className="bg-zinc-800 hover:bg-zinc-700 hover:scale-105 select-none active:scale-95 transition text-[9px] font-black tracking-widest uppercase border border-zinc-700 px-4 py-2 mt-4 rounded-xl cursor-pointer shadow-sm text-sky-400"
                >
                  Call Voicemail Port
                </button>
              </div>
            </div>
          )}

        </div>

        {/* ==================================== */}
        {/* NEW CONTACT OVERLAY (Image 3 replica) */}
        {/* ==================================== */}
        <AnimatePresence>
          {isAddingContact && (
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 24, stiffness: 240 }}
              className="absolute inset-0 bg-zinc-950/98 z-50 flex flex-col justify-between overflow-hidden"
              id="new_contact_modal_sheet"
            >
              {/* Image 3 header circles bar */}
              <div className="flex items-center justify-between px-4 pb-4 pt-12 border-b border-zinc-900 bg-zinc-950/80 shrink-0 select-none">
                
                {/* Cancel button: standard X inside a circle */}
                <button 
                  onClick={() => setIsAddingContact(false)}
                  className="w-8 h-8 rounded-full bg-zinc-850 hover:bg-zinc-800 flex items-center justify-center text-red-500 transition-all cursor-pointer shadow"
                >
                  <X className="w-4 h-4" />
                </button>

                <span className="text-xs font-bold text-white tracking-wide">New Contact</span>

                {/* Save button: checkmark circle */}
                <button 
                  onClick={handleSaveContact}
                  className="w-8 h-8 rounded-full bg-sky-500 hover:bg-sky-400 flex items-center justify-center text-white transition-all cursor-pointer shadow-md shadow-sky-900/20"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>

              {/* Form viewport */}
              <div className="flex-1 overflow-y-auto p-4 space-y-6 select-none bg-zinc-950">
                
                {/* Visual Circle Initial/Photo and select-gradient controls */}
                <div className="flex flex-col items-center justify-center py-4 space-y-3">
                  
                  {/* The profile circle matching image 3 */}
                  <div 
                    onClick={() => {
                      // Cycle gradient indices to toggle background colors!
                      setContactFormGradientIndex(prev => (prev + 1) % CONTACT_GRADIENTS.length);
                    }}
                    className="w-24 h-24 rounded-full flex items-center justify-center text-4xl font-extrabold text-white shadow-xl cursor-pointer relative group border border-zinc-800 overflow-hidden"
                    style={{ background: contactFormPhoto ? 'none' : CONTACT_GRADIENTS[contactFormGradientIndex] }}
                    title="Tap to change initials background color gradient!"
                  >
                    {contactFormPhoto ? (
                      <img src={contactFormPhoto} alt="Uploaded headshot" className="w-full h-full object-cover" />
                    ) : (
                      getInitials(contactFormFirst, contactFormLast)
                    )}

                    {/* Quick overlay tooltip instructions */}
                    <div className="absolute inset-0 bg-black/40 text-[7px] font-mono select-none uppercase tracking-widest leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition text-zinc-300">
                      Color Cycle
                    </div>
                  </div>

                  {/* Add photo action */}
                  <label 
                    htmlFor="contact_photo_input" 
                    className="bg-zinc-850 hover:bg-zinc-800 text-[10px] font-black text-sky-400 tracking-wider px-3.5 py-1.5 rounded-full select-none cursor-pointer border border-zinc-800 hover:scale-105 active:scale-95 transition"
                  >
                    Add Photo
                  </label>
                  <input 
                    type="file" 
                    id="contact_photo_input" 
                    className="hidden" 
                    accept="image/*"
                    onChange={handlePhotoUpload}
                  />
                </div>

                {/* Structured form inputs card stack */}
                <div className="space-y-4">
                  {/* Core names group card */}
                  <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-1 divide-y divide-zinc-850/60 shadow">
                    <input 
                      type="text" 
                      placeholder="First Name" 
                      className="w-full bg-transparent text-white text-xs px-3.5 py-3.5 outline-none placeholder-zinc-500 font-medium"
                      value={contactFormFirst}
                      onChange={(e) => setContactFormFirst(e.target.value)}
                    />
                    <input 
                      type="text" 
                      placeholder="Last Name" 
                      className="w-full bg-transparent text-white text-xs px-3.5 py-3.5 outline-none placeholder-zinc-500 font-medium"
                      value={contactFormLast}
                      onChange={(e) => setContactFormLast(e.target.value)}
                    />
                    <input 
                      type="text" 
                      placeholder="Company" 
                      className="w-full bg-transparent text-white text-xs px-3.5 py-3.5 outline-none placeholder-zinc-500 font-medium"
                      value={contactFormCompany}
                      onChange={(e) => setContactFormCompany(e.target.value)}
                    />
                  </div>

                  {/* Mobile phones collection matching exact image 3 structure */}
                  <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-1.5 shadow space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[9.5px] font-black text-rose-500 bg-rose-500/10 px-2 py-1 rounded border border-rose-500/10 uppercase shrink-0">mobile</span>
                      
                      {/* Select country codes */}
                      <select 
                        className="bg-zinc-950 text-zinc-300 border border-zinc-800 text-[10.5px] py-1 px-1.5 rounded outline-none font-bold shrink-0 cursor-pointer"
                        value={contactFormCountry}
                        onChange={(e) => setContactFormCountry(e.target.value)}
                      >
                        {COUNTRY_CODES.map(c => (
                          <option key={c.name} value={c.code}>
                            {c.flag} {c.code}
                          </option>
                        ))}
                      </select>

                      {/* Number inputs list */}
                      <input 
                        type="text" 
                        placeholder="Phone Number" 
                        className="flex-1 bg-zinc-950 text-white text-xs px-3 py-2 rounded border border-zinc-800 outline-none font-mono tracking-wider placeholder-zinc-650"
                        value={contactFormPhone}
                        onChange={(e) => setContactFormPhone(e.target.value)}
                      />
                    </div>
                    <div className="pt-1.5 pl-1.5 flex items-center gap-1.5 text-[9.5px] font-black text-sky-400">
                      <Plus className="w-3.5 h-3.5" /> add phone row
                    </div>
                  </div>

                  {/* General Ringtone section indicator */}
                  <div className="bg-zinc-900 border border-zinc-850 rounded-2xl px-4 py-3 flex justify-between items-center text-xs select-none shadow">
                    <span className="font-bold text-zinc-300">Ringtone</span>
                    <span className="text-zinc-500 font-medium">Default</span>
                  </div>

                </div>

              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================== */}
        {/* CONTACT VIEW DETAILS MODAL */}
        {/* ==================================== */}
        <AnimatePresence>
          {selectedContactDetail && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="absolute inset-0 bg-black/98 z-40 flex flex-col justify-between overflow-hidden"
              id="contact_detail_view_overlay"
            >
              {/* Detail header */}
              <div className="flex items-center justify-between px-4 pb-4 pt-12 border-b border-zinc-900 shrink-0">
                <button 
                  onClick={() => setSelectedContactDetail(null)}
                  className="text-sky-500 text-xs md:text-sm font-bold flex items-center gap-1 hover:opacity-80 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
                <span className="text-xs font-bold text-zinc-400">Card details</span>
                <button 
                  onClick={() => toggleStarContact(selectedContactDetail.id)}
                  className="text-yellow-400 hover:scale-110 active:scale-90 transition cursor-pointer"
                >
                  <Star className={`w-4.5 h-4.5 ${selectedContactDetail.starred ? 'fill-current' : 'text-zinc-500'}`} />
                </button>
              </div>

              {/* View layout */}
              <div className="flex-1 overflow-y-auto p-4 space-y-6 select-none">
                
                {/* Big headshot circle matching details */}
                <div className="flex flex-col items-center justify-center py-6 space-y-3">
                  <div 
                    className="w-20 h-20 rounded-full flex items-center justify-center text-4xl font-extrabold text-white shadow-xl relative overflow-hidden"
                    style={{ background: selectedContactDetail.photoUrl ? 'none' : selectedContactDetail.avatarColor }}
                  >
                    {selectedContactDetail.photoUrl ? (
                      <img src={selectedContactDetail.photoUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      getInitials(selectedContactDetail.firstName, selectedContactDetail.lastName || '')
                    )}
                  </div>
                  <h2 className="text-lg md:text-xl font-black text-white text-center">
                    {selectedContactDetail.firstName} {selectedContactDetail.lastName}
                  </h2>
                  {selectedContactDetail.companyName && (
                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mt-0">{selectedContactDetail.companyName}</p>
                  )}
                </div>

                {/* Sub-actions buttons stack */}
                <div className="grid grid-cols-4 gap-2.5 max-w-[280px] mx-auto text-center shrink-0">
                  <button 
                    onClick={() => initiateCall(`${selectedContactDetail.firstName} ${selectedContactDetail.lastName || ''}`, selectedContactDetail.phoneNumber)}
                    className="flex flex-col items-center justify-center gap-1.5 p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-850 rounded-2xl hover:scale-105 active:scale-95 transition cursor-pointer"
                  >
                    <Phone className="w-4.5 h-4.5 text-sky-400 fill-sky-400/5 animate-duration-1000" />
                    <span className="text-[8.5px] font-bold text-zinc-400">call</span>
                  </button>
                  <button 
                    className="flex flex-col items-center justify-center gap-1.5 p-2 bg-zinc-900 border border-zinc-850 rounded-2xl opacity-40 cursor-not-allowed"
                    disabled
                  >
                    <Mail className="w-4.5 h-4.5 text-zinc-400" />
                    <span className="text-[8.5px] font-bold text-zinc-400">message</span>
                  </button>
                  <button 
                    className="flex flex-col items-center justify-center gap-1.5 p-2 bg-zinc-900 border border-zinc-850 rounded-2xl opacity-40 cursor-not-allowed"
                    disabled
                  >
                    <Video className="w-4.5 h-4.5 text-zinc-400" />
                    <span className="text-[8.5px] font-bold text-zinc-400">video</span>
                  </button>
                  <button 
                    className="flex flex-col items-center justify-center gap-1.5 p-2 bg-zinc-900 border border-zinc-850 rounded-2xl opacity-40 cursor-not-allowed"
                    disabled
                  >
                    <Mail className="w-4.5 h-4.5 text-zinc-400 animate-duration-1000" />
                    <span className="text-[8.5px] font-bold text-zinc-400">mail</span>
                  </button>
                </div>

                {/* Number lists */}
                <div className="space-y-4">
                  <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-4 space-y-1 shadow">
                    <p className="text-[8.5px] text-zinc-500 font-black uppercase tracking-wider">mobile</p>
                    <p className="text-sm font-bold text-white font-mono tracking-wide">{selectedContactDetail.phoneCountryCode} {selectedContactDetail.phoneNumber}</p>
                  </div>
                </div>

              </div>

              {/* Bottom control row */}
              {!selectedContactDetail.isOwner && (
                <div className="p-4 border-t border-zinc-900 bg-zinc-950 shrink-0 select-none">
                  <button 
                    onClick={() => handleDeleteContact(selectedContactDetail.id)}
                    className="w-full bg-red-650/10 hover:bg-red-500/20 text-rose-500 text-xs font-bold border border-red-500/20 py-3 rounded-2xl select-none transition cursor-pointer text-center"
                  >
                    Delete Contact
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================== */}
        {/* ACTIVE CALL VIEW SHEET OVERLAY */}
        {/* ==================================== */}
        <AnimatePresence>
          {activeCall && (
            <motion.div
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              className="absolute inset-0 bg-[#09090b]/98 z-50 flex flex-col justify-between p-6 overflow-hidden select-none"
              id="active_phone_calling_screen"
            >
              {/* Caller state */}
              <div className="flex flex-col items-center text-center space-y-2.5 pt-14">
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#00C37A] bg-[#00C37A]/10 px-3 py-1 rounded-full space-x-1 animate-pulse shrink-0">
                  ● GSM Line Simulated
                </span>
                
                <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight pt-2">
                  {activeCall.nameOrNumber}
                </h1>
                
                <p className="text-xs font-bold text-zinc-500 tracking-wide font-mono">
                  {activeCall.phoneNumber}
                </p>

                {/* Status timer count */}
                <span className="text-sm font-black text-white font-mono h-6 pt-1 flex items-center justify-center">
                  {activeCall.isConnected ? (
                    <span className="text-sky-400 font-black">{formatDuration(activeCall.durationSeconds)}</span>
                  ) : (
                    <span className="text-zinc-500 animate-pulse tracking-wide font-semibold text-[11px] uppercase">calling...</span>
                  )}
                </span>
              </div>

              {/* Central stylized pulsing wave ring for dialing realism */}
              <div className="flex-1 flex items-center justify-center select-none py-4">
                <div className="relative flex items-center justify-center">
                  <span className={`absolute w-24 h-24 rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0 ${activeCall.isConnected ? 'animate-ping' : ''}`} />
                  <div className="w-18 h-18 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center font-extrabold text-white text-base shadow">
                    {getInitials(activeCall.nameOrNumber, '')}
                  </div>
                </div>
              </div>

              {/* Call Control Keyboard Grid Stack */}
              <div className="max-w-[240px] mx-auto grid grid-cols-3 gap-x-6 gap-y-4 mb-10 shrink-0">
                
                {/* Button Mute */}
                <div className="flex flex-col items-center">
                  <button 
                    onClick={() => setActiveCall(prev => prev ? { ...prev, isMuted: !prev.isMuted } : null)}
                    className={`w-13 h-13 rounded-full flex items-center justify-center border transition-all cursor-pointer ${activeCall.isMuted ? 'bg-white border-white text-black' : 'bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-white'}`}
                  >
                    {activeCall.isMuted ? (
                      <MicOff className="w-5 h-5" />
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </button>
                  <span className="text-[8px] font-black uppercase text-zinc-500 mt-1">mute</span>
                </div>

                {/* Button Keypad */}
                <div className="flex flex-col items-center opacity-40 cursor-not-allowed">
                  <button className="w-13 h-13 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-white" disabled>
                    <Grid className="w-5 h-5" />
                  </button>
                  <span className="text-[8px] font-black uppercase text-zinc-500 mt-1">keypad</span>
                </div>

                {/* Button Speaker */}
                <div className="flex flex-col items-center">
                  <button 
                    onClick={() => setActiveCall(prev => prev ? { ...prev, isSpeaker: !prev.isSpeaker } : null)}
                    className={`w-13 h-13 rounded-full flex items-center justify-center border transition-all cursor-pointer ${activeCall.isSpeaker ? 'bg-white border-white text-black' : 'bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-white'}`}
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                  <span className="text-[8px] font-black uppercase text-zinc-500 mt-1">speaker</span>
                </div>

              </div>

              {/* Bottom end call bar */}
              <div className="flex justify-center shrink-0 mb-6">
                <button
                  onClick={endCall}
                  className="w-16 h-16 rounded-full bg-red-650 bg-rose-600 hover:bg-red-500 text-white flex items-center justify-center shadow-lg active:scale-95 transition-all cursor-pointer"
                >
                  <Phone className="w-7 h-7 rotate-[135deg] fill-current" />
                </button>
              </div>

            </motion.div>
          )}
        </AnimatePresence>

        {/* ==================================== */}
        {/* BOTTOM REALISTIC TABS SWITCH NAVIGATION BAR */}
        {/* ==================================== */}
        <div 
          className="absolute bottom-0 left-0 right-0 bg-zinc-950/95 border-t border-zinc-900 h-[50px] flex justify-around items-center select-none z-30 shadow-2xl overflow-hidden px-1"
          id="phone_bottom_tabs_bar"
        >
          {[
            { id: 'favorites', label: 'Favorites', icon: Star },
            { id: 'recents', label: 'Recents', icon: Clock, badge: recents.length === 0 ? null : recents.length },
            { id: 'contacts', label: 'Contacts', icon: User },
            { id: 'keypad', label: 'Keypad', icon: Grid },
            { id: 'voicemail', label: 'Voicemail', icon: Voicemail }
          ].map(tab => {
            const IconComponent = tab.icon;
            const isActive = phoneActiveTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`phone_tab_${tab.id}`}
                onClick={() => setPhoneActiveTab(tab.id as any)}
                className="flex flex-col items-center justify-center py-1.5 flex-1 relative cursor-pointer"
              >
                <div className="relative">
                  <IconComponent className={`w-4 h-4 transition ${isActive ? 'text-sky-500 scale-105' : 'text-zinc-550 text-zinc-500 hover:text-zinc-450'}`} />
                  
                  {/* Badge notifier */}
                  {tab.badge !== null && tab.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2 bg-red-505 bg-rose-600 border border-zinc-950 text-white font-black text-[7.5px] rounded-full w-3.5 h-3.5 flex items-center justify-center leading-none scale-90">
                      {tab.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[8px] font-bold tracking-tight mt-0.5 ${isActive ? 'text-sky-400 font-black' : 'text-zinc-500'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

      </div>
    );
  };

  // 10. CALCULATOR APP (Fully functional, pixel-perfect iOS theme)
  const renderCalculatorApp = () => {
    // Button click engine
    const handleCalcPress = (val: string) => {
      if (val === 'AC') {
        setCalcDisplay('0');
        setCalcEquation('');
        setCalcStoredValue(null);
        setCalcPendingOp(null);
        setCalcShouldReset(false);
      } else if (val === '+/-') {
        if (calcDisplay !== '0') {
          if (calcDisplay.startsWith('-')) {
            setCalcDisplay(calcDisplay.substring(1));
          } else {
            setCalcDisplay('-' + calcDisplay);
          }
        }
      } else if (val === '%') {
        const num = parseFloat(calcDisplay);
        if (!isNaN(num)) {
          setCalcDisplay((num / 100).toString());
        }
      } else if (['/', '*', '-', '+'].includes(val)) {
        const num = parseFloat(calcDisplay);
        setCalcStoredValue(num);
        setCalcPendingOp(val);
        setCalcShouldReset(true);
        setCalcEquation(calcDisplay + ' ' + (val === '/' ? '÷' : val === '*' ? '×' : val === '+' ? '+' : '-') + ' ');
      } else if (val === '=') {
        if (calcPendingOp && calcStoredValue !== null) {
          const current = parseFloat(calcDisplay);
          let result = 0;
          switch (calcPendingOp) {
            case '+': result = calcStoredValue + current; break;
            case '-': result = calcStoredValue - current; break;
            case '*': result = calcStoredValue * current; break;
            case '/': result = calcPendingOp === '/' && current === 0 ? 0 : calcStoredValue / current; break;
          }
          // Format output correctly, round decimal points
          const roundedResult = Math.round(result * 1000000000) / 1000000000;
          setCalcDisplay(roundedResult.toString());
          setCalcEquation('');
          setCalcStoredValue(null);
          setCalcPendingOp(null);
          setCalcShouldReset(true);
        }
      } else if (val === '.') {
        if (calcShouldReset) {
          setCalcDisplay('0.');
          setCalcShouldReset(false);
        } else if (!calcDisplay.includes('.')) {
          setCalcDisplay(calcDisplay + '.');
        }
      } else if (val === 'BACK') {
        if (calcDisplay.length <= 1 || (calcDisplay.length === 2 && calcDisplay.startsWith('-'))) {
          setCalcDisplay('0');
        } else {
          setCalcDisplay(calcDisplay.slice(0, -1));
        }
      } else {
        // Digits
        if (calcDisplay === '0' || calcShouldReset) {
          setCalcDisplay(val);
          setCalcShouldReset(false);
        } else {
          // Max length check to prevent overflow
          if (calcDisplay.length < 9) {
            setCalcDisplay(calcDisplay + val);
          }
        }
      }
    };

    const getBtnLabel = (val: string) => {
      switch (val) {
        case '/': return '÷';
        case '*': return '×';
        case '-': return '−';
        case 'BACK': return '⌫';
        default: return val;
      }
    };

    // 10A. SAMSUNG ONE UI CALCULATOR
    if (isSamsungZFold8) {
      const samsungRows = [
        ['AC', '+/-', '%', '/'],
        ['7', '8', '9', '*'],
        ['4', '5', '6', '-'],
        ['1', '2', '3', '+'],
        ['0', '.', 'BACK', '=']
      ];

      const getSamsungBtnStyle = (val: string) => {
        if (val === 'AC') {
          return 'bg-[#1f1f22] text-[#ff6b5f] active:bg-[#323236]';
        }
        if (val === '=') {
          return 'bg-[#31b55c] text-white active:bg-[#27994c] shadow-[0_4px_14px_rgba(49,181,92,0.35)]';
        }
        if (['/', '*', '-', '+', '%', '+/-'].includes(val)) {
          const isActive = calcPendingOp === val && !calcShouldReset;
          return isActive
            ? 'bg-[#31b55c]/25 text-[#5ee687] border border-[#5ee687]/40'
            : 'bg-[#1f1f22] text-[#55d97c] active:bg-[#2e3a32]';
        }
        if (val === 'BACK') {
          return 'bg-[#1f1f22] text-[#6ee79a] active:bg-[#323236]';
        }
        return 'bg-[#17171a] text-white active:bg-[#2e2e33]';
      };

      return (
        <div
          className="flex flex-col h-full bg-[#010102] text-white px-4 pb-5 pt-11 font-sans select-none justify-between"
          id="calculator_app_container"
        >
          {/* Display Area */}
          <div className="flex-1 flex flex-col justify-end pb-3 border-b border-zinc-800/80 mb-3">
            <div className="flex items-center justify-between px-1 mb-auto pt-1 text-zinc-500 text-[10px] font-semibold tracking-wider uppercase">
              <span>Calculator</span>
              <span className="text-[#55d97c] font-bold">One UI</span>
            </div>
            <div className="text-right pr-2">
              {calcEquation && (
                <p className="text-zinc-400 text-sm mb-1 font-normal tracking-wide min-h-[20px]">
                  {calcEquation}
                </p>
              )}
              <h1 className="text-5xl font-light tracking-tight text-white truncate tabular-nums">
                {calcDisplay}
              </h1>
            </div>
          </div>

          {/* Toolbar strip */}
          <div className="flex items-center justify-between px-2 pb-3 text-[10px] text-zinc-500 font-semibold">
            <div className="flex items-center gap-4">
              <span className="text-zinc-400">History</span>
              <span>Units</span>
              <span>Scientific</span>
            </div>
            <button
              type="button"
              onClick={() => handleCalcPress('BACK')}
              className="text-[#55d97c] hover:text-[#7cf0a0] text-sm cursor-pointer active:scale-90 transition px-1"
              aria-label="Backspace"
            >
              ⌫
            </button>
          </div>

          {/* One UI circular keypad */}
          <div className="grid grid-cols-4 gap-2.5 pb-1" id="calc_buttons_grid">
            {samsungRows.flat().map((btn) => (
              <button
                key={btn}
                id={`calc_btn_${btn === '.' ? 'dot' : btn}`}
                type="button"
                onClick={() => handleCalcPress(btn)}
                className={`h-[58px] rounded-full flex items-center justify-center text-xl font-medium transition-all active:scale-95 cursor-pointer ${getSamsungBtnStyle(btn)}`}
              >
                {btn === 'AC' ? 'C' : getBtnLabel(btn)}
              </button>
            ))}
          </div>
        </div>
      );
    }

    // 10B. ANDROID MATERIAL YOU CALCULATOR
    if (isGenericAndroid) {
      const androidRows = [
        ['AC', '+/-', '%', '/'],
        ['7', '8', '9', '*'],
        ['4', '5', '6', '-'],
        ['1', '2', '3', '+'],
        ['0', '.', 'BACK', '=']
      ];

      const getAndroidBtnStyle = (val: string) => {
        if (val === 'AC') {
          return 'bg-[#4f3b4a] text-[#ffd8ee] active:bg-[#664b5f]';
        }
        if (val === '=') {
          return 'bg-[#a8c7fa] text-[#062e6f] active:bg-[#d3e3fd] shadow-sm';
        }
        if (['/', '*', '-', '+', '%', '+/-'].includes(val)) {
          const isActive = calcPendingOp === val && !calcShouldReset;
          return isActive
            ? 'bg-[#c2e7ff] text-[#001d35]'
            : 'bg-[#004a77] text-[#c2e7ff] active:bg-[#0b5c8e]';
        }
        if (val === 'BACK') {
          return 'bg-[#2a313d] text-[#a8c7fa] active:bg-[#384152]';
        }
        return 'bg-[#202630] text-[#e3e7ee] active:bg-[#313a49]';
      };

      return (
        <div
          className="flex flex-col h-full bg-[#13171d] text-[#e3e7ee] pb-4 pt-10 font-sans select-none justify-between"
          id="calculator_app_container"
        >
          {/* Rounded Material You Display Card */}
          <div className="mx-1.5 rounded-b-[28px] bg-[#222934] px-5 pt-4 pb-5 flex-1 flex flex-col justify-end shadow-md mb-3">
            <div className="flex items-center justify-between mb-auto text-[10px] font-semibold text-[#a8c7fa]/80 tracking-wide">
              <span>Material Calc</span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[8.5px] text-white/75">DEG</span>
            </div>
            <div className="text-right">
              <p className="text-[#9aa7bc] text-base min-h-[22px] tracking-wide mb-1 truncate">
                {calcEquation}
              </p>
              <h1 className="text-[46px] leading-none font-normal tracking-tight text-white truncate tabular-nums">
                {calcDisplay}
              </h1>
            </div>
          </div>

          {/* Material You Pill Grid */}
          <div className="grid grid-cols-4 gap-2 px-3 pb-1" id="calc_buttons_grid">
            {androidRows.flat().map((btn) => (
              <button
                key={btn}
                id={`calc_btn_${btn === '.' ? 'dot' : btn}`}
                type="button"
                onClick={() => handleCalcPress(btn)}
                className={`h-[56px] rounded-[20px] flex items-center justify-center text-xl font-medium transition-all active:scale-95 active:rounded-[14px] cursor-pointer ${getAndroidBtnStyle(btn)}`}
              >
                {getBtnLabel(btn)}
              </button>
            ))}
          </div>
        </div>
      );
    }

    // 10C. IPHONE CALCULATOR (Unchanged original look)
    const buttons = [
      ['AC', '+/-', '%', '/'],
      ['7', '8', '9', '*'],
      ['4', '5', '6', '-'],
      ['1', '2', '3', '+'],
      ['0', '.', '=']
    ];

    const getBtnStyle = (val: string) => {
      if (['AC', '+/-', '%'].includes(val)) {
        return "bg-[#a5a5a5] text-black active:bg-[#d9d9d9]";
      }
      if (['/', '*', '-', '+', '='].includes(val)) {
        const isActive = calcPendingOp === val && !calcShouldReset && val !== '=';
        return isActive 
          ? "bg-white text-[#f1a33c] active:bg-[#fbcb8b]" 
          : "bg-[#f1a33c] text-white active:bg-[#fbcb8b]";
      }
      return "bg-[#333333] text-white active:bg-[#737373]";
    };

    return (
      <div className="flex flex-col h-full bg-black text-white px-4 pb-4 pt-12 font-sans select-none justify-between" id="calculator_app_container">
        {/* Sleek status indicators */}
        <div className="flex-1 flex flex-col justify-end pb-3 text-right">
          {calcEquation && (
            <p className="text-zinc-500 font-mono text-[11px] mb-1 tracking-wider h-4 text-right pr-2">
              {calcEquation}
            </p>
          )}
          <h1 className="text-5xl font-light tracking-tight text-white font-sans text-right pr-2 truncate">
            {calcDisplay}
          </h1>
        </div>

        {/* Buttons grid */}
        <div className="grid grid-cols-4 gap-2 pb-2" id="calc_buttons_grid">
          {buttons.map((row, idx) => {
            if (idx === 4) {
              // Row 0, ., =
              return row.map(btn => (
                <button
                  key={btn}
                  id={`calc_btn_${btn === '.' ? 'dot' : btn}`}
                  onClick={() => handleCalcPress(btn)}
                  className={`h-14 font-medium text-lg rounded-full flex items-center transition-all cursor-pointer ${
                    btn === '0' 
                      ? 'col-span-2 px-6 justify-start ' + getBtnStyle(btn)
                      : 'justify-center ' + getBtnStyle(btn)
                  }`}
                >
                  {btn}
                </button>
              ));
            }
            return row.map(btn => (
              <button
                key={btn}
                id={`calc_btn_${btn}`}
                onClick={() => handleCalcPress(btn)}
                className={`h-14 rounded-full flex items-center justify-center font-medium text-lg transition-all cursor-pointer ${getBtnStyle(btn)}`}
              >
                {getBtnLabel(btn)}
              </button>
            ));
          })}
        </div>
      </div>
    );
  };

  // MAIN ROUTING ACCORDING TO USER'S APP CLICK
  switch (appId) {
    case 'phone': return renderPhoneApp();
    case 'calculator': return renderCalculatorApp();
    case 'notes': return renderNotesApp();
    case 'reminders': return renderRemindersApp();
    case 'calendar': return renderCalendarApp();
    case 'mail': return renderMailApp();
    case 'messages': return renderMessagesApp();
    case 'photos': return renderPhotosApp();
    case 'camera': return renderCameraApp();
    case 'music': return renderMusicApp();
    case 'safari': return renderSafariApp();
    case 'appstore': return renderAppStoreApp();
    case 'maps': return renderMapsApp();
    case 'settings': return renderSettingsApp();
    case 'wallet': return renderWalletApp();
    case 'clock': return renderClockApp();
    case 'shopit': return renderShopitApp();
    case 'storage': return renderStorageApp();
    case 'files': return <FilesApp onClose={() => setActiveApp(null)} />;
    case 'vpn':
      return (
        <VPNApp 
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'ferizon':
      return (
        <FerizonApp 
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'shopwithscrip':
      return (
        <ShopWithScripApp 
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'cardcosmic':
      return (
        <CardCosmicApp 
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'monipay':
      return (
        <MoniPayApp 
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          pendingPayment={pendingPayment}
          setPendingPayment={setPendingPayment}
        />
      );
    case 'polynational':
      return (
        <PolynationalApp 
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          pendingPayment={pendingPayment}
          setPendingPayment={setPendingPayment}
        />
      );
    case 'lifestyle':
      return (
        <LifestyleApp 
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'btcgo':
      return (
        <BTCgoApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'gobet':
      return (
        <GobetApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'whatsapp':
      return (
        <WhatsAppApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
        />
      );
    case 'polanco':
      return (
        <PolancoMotorsApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          setActiveApp={setActiveApp}
        />
      );
    case 'garage':
      return (
        <GarageApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          setActiveApp={setActiveApp}
        />
      );
    case 'netflix':
      return (
        <NetflixApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          setActiveApp={setActiveApp}
        />
      );
    case 'x':
      return (
        <XApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          setActiveApp={setActiveApp}
        />
      );
    case 'facebook':
      return (
        <FacebookApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          setActiveApp={setActiveApp}
        />
      );
    case 'metabusiness':
      return (
        <MetaBusinessSuiteApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          addLog={addLog}
          setActiveApp={setActiveApp}
        />
      );
    case 'profile':
      return (
        <ProfileApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          setActiveApp={setActiveApp}
        />
      );
    case 'foodora':
      return (
        <FoodoraHealthApp
          systemTime={systemTime}
          onTriggerNotification={onTriggerNotification}
          setActiveApp={setActiveApp}
        />
      );
    case 'refrigerator':
      return (
        <RefrigeratorApp
          onTriggerNotification={onTriggerNotification}
          setActiveApp={setActiveApp}
        />
      );
    default:
      return (
        <div className="p-4 pt-12 bg-zinc-100 col-span-full h-full flex flex-col justify-center items-center text-center">
          <AlertCircle className="w-8 h-8 text-indigo-500 mb-2" />
          <h3 className="text-xs font-bold uppercase text-zinc-700">App simulated is being developed</h3>
          <p className="text-[10px] text-zinc-400 mt-1 max-w-[80%] leading-normal">
            We support complete responsive mock layers for Calendar, Notes, Reminders, Mail, Clock, Maps, Music, App Store, Health, Wallet, Settings, Camera, Photos, messages, and Safari!
          </p>
        </div>
      );
  }
};
