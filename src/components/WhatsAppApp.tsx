import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  Copy,
  Crown,
  Download,
  Eye,
  FileText,
  Forward,
  Heart,
  Image as ImageIcon,
  LogOut,
  MessageSquare,
  MessageSquarePlus,
  Mic,
  MoreVertical,
  Palette,
  Paperclip,
  Pause,
  Pencil,
  Phone,
  Play,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  Settings,
  Shield,
  Smile,
  Store,
  Trash2,
  Type,
  UserPlus,
  Users,
  Video,
  X,
  CalendarPlus,
  CircleDot,
  Ban,
} from 'lucide-react';
import { COUNTRY_PHONE_LIST, normalizePhoneDigits } from '../lib/phoneNumbers';
import { getActiveDeviceSlotKey, getDevicePhoneNumbers } from '../lib/lifeProfile';
import {
  ELON_WA_STATE_EVENT,
  ElonWhatsappThread,
  addElonWhatsappMessage,
  flushPendingElonWhatsappReplies,
  markElonWhatsappThreadRead,
  readElonWhatsappThreadsForDevice,
} from '../lib/metaBusinessSuite';
import {
  TOOLS_STATE_EVENT,
  ToolsChatAttachment,
  ToolsPendingDispatch,
  clearPendingToolDispatch,
  consumeToolUsageAfterDispatch,
  readPendingToolDispatch,
} from '../lib/toolsCom';
import {
  ToolsVideoEditBubble,
  ToolsWhatsAppAudioBubble,
  ToolsWhatsAppVideoCallBubble,
} from './ToolsMessageBubbles';
import { deliverWhatsappVerificationSms } from '../lib/smsInbox';
import { compressImageFileToDataUrl } from '../lib/facebookDb';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';
import {
  MAX_WA_STATUSES_PER_USER,
  WA_EVENT,
  WhatsappChat,
  WhatsappContact,
  WhatsappMessage,
  WhatsappOnboardingDraft,
  WhatsappSharedContactCard,
  WhatsappStatus,
  WhatsappUser,
  buildWaChatId,
  deleteWaAccountInCloud,
  deleteWaMessageForEveryone,
  deleteWaMessageForMe,
  deleteWaStatus,
  editWaMessage,
  findWaUserByPhone,
  formatLastSeen,
  formatStatusRelativeTime,
  getActiveWaPhone,
  isUserActuallyOnline,
  markWaMessagesRead,
  markWaStatusViewed,
  notifyNewWaMessage,
  postWaStatus,
  readWaContacts,
  readWaOnboardingDraft,
  registerOrUpdateWaUser,
  saveWaContact,
  saveWaOnboardingDraft,
  sendWaMessage,
  setActiveWaPhone,
  setWaPresence,
  subscribeToWaChats,
  subscribeToWaMessages,
  subscribeToWaStatuses,
  subscribeToWaUser,
  toggleWaStatusLike,
  updateWaPrivacy,
} from '../lib/whatsappCloud';
import {
  WA_BUBBLE_THEMES,
  WA_CUSTOM_ICONS,
  WA_ICONS_UPDATED_EVENT,
  WA_PLUS_PRICE_NGN,
  checkWaPlusLifecycle,
  getSelectedWaBubbleId,
  getSelectedWaIconId,
  getWaBubbleTheme,
  getWaPlusMeta,
  getWaPlusStatus,
  isWaPlusActiveLocally,
  purchaseWaPlusSubscription,
  resetWaIconToClassic,
  saveWaCustomIconToCloud,
  setSelectedWaBubbleId,
  setSelectedWaIconId,
  setWaPlusActiveLocally,
} from '../lib/whatsappPlus';

interface WhatsAppAppProps {
  systemTime?: Date;
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
}

const TERMS_CONTENT = `WhatsApp Terms of Service

Last updated: December 2026

1. About Our Services
WhatsApp provides private messaging and communication services across connected mobile devices. By creating an account, you agree to these Terms of Service and our Privacy Policy.

2. Registration & Phone Verification
You must register using a valid phone number assigned to your device. You are responsible for keeping your device and account verification codes private and secure.

3. Acceptable Use
Do not use WhatsApp to impersonate others, distribute spam, harass other users, or violate applicable laws. Accounts violating these terms may be suspended.

4. Privacy & Security
Your profile name, profile photo, and phone number are shared with contacts and users who search your number. Messages are synced privately via your cloud account.

5. Account Management
You can update your profile name, photo, privacy controls, and saved contacts at any time from inside WhatsApp.`;

const PRIVACY_CONTENT = `WhatsApp Privacy Policy

1. Information We Collect
When you register for WhatsApp, we store your verified phone number, display name, profile photo (if added), presence settings, and About status so contacts can recognize and message you.

2. Messages, Media & Contacts
Your chats, photos, voice notes, files, and statuses are synced securely to the cloud using your phone number. Contacts you save remain local to your account and help display familiar names inside chats.

3. Safety & Control
Never share your 6-digit SMS verification code with anyone. You can toggle online visibility, read receipts, or log out at any time inside Settings.`;

// 15 vibrant status background colors
const STATUS_BG_COLORS = [
  '#0f766e',
  '#b5b41e',
  '#1d4ed8',
  '#6d28d9',
  '#be123c',
  '#c2410c',
  '#15803d',
  '#18181b',
  '#0e7490',
  '#7e22ce',
  '#9f1239',
  '#3f6212',
  '#1e3a8a',
  '#92400e',
  '#334155',
];

const STATUS_FONTS: Array<{ id: string; label: string; className: string }> = [
  { id: 'sans', label: 'Classic', className: 'font-sans font-bold' },
  { id: 'serif', label: 'Serif', className: 'font-serif font-semibold' },
  { id: 'mono', label: 'Typewriter', className: 'font-mono font-semibold' },
  { id: 'italic', label: 'Italic', className: 'font-serif italic font-bold' },
  { id: 'impact', label: 'Bold Caps', className: 'font-sans font-black uppercase tracking-wider' },
  { id: 'light', label: 'Minimal', className: 'font-sans font-light tracking-wide' },
];

const QUICK_EMOJIS = [
  '😀', '😂', '🤣', '😊', '😍', '🥰', '😘', '😎',
  '🤩', '🥳', '😇', '🤔', '😅', '😭', '😡', '🤯',
  '👍', '👎', '👏', '🙌', '🙏', '🤝', '✌️', '👌',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔',
  '🔥', '✨', '💯', '🎉', '🎊', '💎', '💰', '🚀',
  '⚡', '🌟', '☀️', '🌙', '📱', '💻', '🚗', '🏆',
  '✅', '❌', '⚠️', '🎵', '📸', '🍔', '🍕', '☕',
];

const MAX_FILE_BYTES = 550 * 1024;

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'Document';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDurationSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function getStatusFontClass(fontId?: string): string {
  return STATUS_FONTS.find((f) => f.id === fontId)?.className || STATUS_FONTS[0].className;
}

function VerifiedBadge({ className = 'w-4 h-4' }: { className?: string }) {
  return <BadgeCheck className={`${className} text-[#1d9bf0] shrink-0 fill-[#1d9bf0] stroke-white`} />;
}

function WaAvatar({
  photoUrl,
  label,
  size = 'md',
  ring,
}: {
  photoUrl?: string | null;
  label?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: 'green' | 'viewed' | null;
}) {
  const dim =
    size === 'xs'
      ? 'w-7 h-7 text-[10px]'
      : size === 'sm'
        ? 'w-9 h-9 text-xs'
        : size === 'lg'
          ? 'w-14 h-14 text-lg'
          : size === 'xl'
            ? 'w-24 h-24 text-2xl'
            : 'w-11 h-11 text-sm';

  const ringClass =
    ring === 'green'
      ? 'p-[2px] ring-2 ring-[#25d366]'
      : ring === 'viewed'
        ? 'p-[2px] ring-2 ring-[#667781]'
        : '';

  const inner = photoUrl ? (
    <img
      src={photoUrl}
      alt={label || 'Avatar'}
      className={`${ring ? 'w-full h-full' : dim} rounded-full object-cover shrink-0 bg-[#2a3942]`}
    />
  ) : (
    <div
      className={`${ring ? 'w-full h-full' : dim} rounded-full bg-[#364147] text-[#cbd5e1] flex items-center justify-center font-semibold shrink-0`}
    >
      {(() => {
        const initial = (label || '').trim().replace(/^~\s*/, '').charAt(0).toUpperCase();
        return initial && /[A-Za-z0-9]/.test(initial) ? (
          initial
        ) : (
          <svg viewBox="0 0 24 24" className="w-[62%] h-[62%] fill-[#8696a0]">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
          </svg>
        );
      })()}
    </div>
  );

  if (ring) {
    return <div className={`${dim} rounded-full shrink-0 ${ringClass}`}>{inner}</div>;
  }
  return inner;
}

function VoiceNotePlayer({
  src,
  durationSec = 0,
  isMine,
}: {
  src: string;
  durationSec?: number;
  isMine: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [curTime, setCurTime] = useState(0);
  const [totalDur, setTotalDur] = useState(durationSec || 0);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => {
      setCurTime(a.currentTime || 0);
      if (a.duration && Number.isFinite(a.duration)) {
        setTotalDur(a.duration);
        setProgress(Math.min(100, (a.currentTime / a.duration) * 100));
      }
    };
    const onEnded = () => {
      setPlaying(false);
      setProgress(0);
      setCurTime(0);
    };
    const onLoaded = () => {
      if (a.duration && Number.isFinite(a.duration)) setTotalDur(a.duration);
    };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('ended', onEnded);
    a.addEventListener('loadedmetadata', onLoaded);
    return () => {
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('ended', onEnded);
      a.removeEventListener('loadedmetadata', onLoaded);
    };
  }, []);

  const togglePlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      try {
        await a.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  const bars = [26, 48, 72, 40, 88, 62, 34, 78, 95, 52, 68, 38, 82, 46, 60, 32, 74, 44];

  return (
    <div className="flex items-center gap-2.5 px-1 py-1 min-w-[195px]">
      <audio ref={audioRef} src={src} preload="metadata" />
      <button
        type="button"
        onClick={togglePlay}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition ${
          isMine ? 'bg-white/20 text-white' : 'bg-[#25d366]/20 text-[#25d366]'
        }`}
      >
        {playing ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>
      <div className="flex-1 flex flex-col gap-1">
        <div className="flex items-center gap-[2px] h-6">
          {bars.map((h, i) => {
            const pct = (i / bars.length) * 100;
            const active = pct <= progress;
            return (
              <span
                key={i}
                className="flex-1 rounded-full transition-colors"
                style={{
                  height: `${h}%`,
                  backgroundColor: active
                    ? isMine
                      ? '#ffffff'
                      : '#25d366'
                    : isMine
                      ? 'rgba(255,255,255,0.32)'
                      : 'rgba(255,255,255,0.22)',
                }}
              />
            );
          })}
        </div>
        <span className="text-[10px] text-white/70 tabular-nums">
          {playing ? formatDurationSec(curTime) : formatDurationSec(totalDur || durationSec)}
        </span>
      </div>
    </div>
  );
}

export const WhatsAppApp: React.FC<WhatsAppAppProps> = ({ onTriggerNotification }) => {
  const [activePhone, setActivePhone] = useState<string | null>(() => getActiveWaPhone());
  const [draft, setDraft] = useState<WhatsappOnboardingDraft>(() => readWaOnboardingDraft());
  const [me, setMe] = useState<WhatsappUser | null>(null);
  const [elonThreads, setElonThreads] = useState<ElonWhatsappThread[]>(() =>
    readElonWhatsappThreadsForDevice(getActiveDeviceSlotKey(), getActiveWaPhone())
  );
  const [activeElonThreadId, setActiveElonThreadId] = useState<string | null>(null);
  const [elonComposerText, setElonComposerText] = useState('');
  const elonEndRef = useRef<HTMLDivElement | null>(null);
  const lastElonMsgCountRef = useRef<number>(0);
  const [pendingToolDispatch, setPendingToolDispatchState] = useState<ToolsPendingDispatch | null>(() => {
    const p = readPendingToolDispatch();
    return p?.platform === 'WhatsApp' ? p : null;
  });
  const [selectedToolTargetIds, setSelectedToolTargetIds] = useState<string[]>([]);

  // Legal modal during onboarding
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);

  // Phone verification UI state
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [setupProgress, setSetupProgress] = useState(0);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupAttempt, setSetupAttempt] = useState(0);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountErr, setDeleteAccountErr] = useState<string | null>(null);
  const chatLastNotifiedRef = useRef<Record<string, number>>({});
  const chatSnapshotReadyRef = useRef<boolean>(false);

  // Main app states
  const [tab, setTab] = useState<'chats' | 'calls' | 'updates' | 'tools'>('chats');
  const [chats, setChats] = useState<WhatsappChat[]>([]);
  const [statuses, setStatuses] = useState<WhatsappStatus[]>([]);
  const [userCache, setUserCache] = useState<Record<string, WhatsappUser>>({});
  const [contacts, setContacts] = useState<WhatsappContact[]>(() =>
    activePhone ? readWaContacts(activePhone) : []
  );
  const [chatSearch, setChatSearch] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [presenceNowUtc, setPresenceNowUtc] = useState(() => Date.now());

  // Sub-screens
  const [screen, setScreen] = useState<
    'main' | 'new_chat' | 'new_contact' | 'chat' | 'contact_info' | 'send_to' | 'settings'
  >('main');
  const [peerPhoneDigits, setPeerPhoneDigits] = useState<string | null>(null);
  const [peerUser, setPeerUser] = useState<WhatsappUser | null>(null);
  const [messages, setMessages] = useState<WhatsappMessage[]>([]);
  const [composerText, setComposerText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [sendingMedia, setSendingMedia] = useState(false);
  const [imageLightboxUrl, setImageLightboxUrl] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const chatFileInputRef = useRef<HTMLInputElement | null>(null);

  // Message selection, reply, edit, delete, forward & slide-right gesture
  const [selectedMsg, setSelectedMsg] = useState<WhatsappMessage | null>(null);
  const [msgMenuOpen, setMsgMenuOpen] = useState(false);
  const [deleteDialogMsg, setDeleteDialogMsg] = useState<WhatsappMessage | null>(null);
  const [replyingToMsg, setReplyingToMsg] = useState<WhatsappMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<WhatsappMessage | null>(null);
  const [swipeState, setSwipeState] = useState<{ msgId: string; dx: number } | null>(null);
  const swipeStartRef = useRef<{ msgId: string; x: number; y: number } | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Send-to picker mode (for forwarding a message OR sharing a contact card!)
  const [sendToMode, setSendToMode] = useState<
    | { kind: 'forward'; message: WhatsappMessage }
    | { kind: 'share_contact'; contact: WhatsappSharedContactCard }
    | null
  >(null);
  const [sendToSearch, setSendToSearch] = useState('');

  // Contact Info screen states
  const [contactMenuOpen, setContactMenuOpen] = useState(false);
  const [editNicknameOpen, setEditNicknameOpen] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');

  // Voice Note recording states
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceRecSeconds, setVoiceRecSeconds] = useState(0);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceStreamRef = useRef<MediaStream | null>(null);
  const voiceChunksRef = useRef<BlobPart[]>([]);
  const voiceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const voiceCancelRef = useRef(false);
  const voiceDurationRef = useRef(0);

  // Add chat / search state
  const [addChatSearch, setAddChatSearch] = useState('');
  const [searchedRemoteUser, setSearchedRemoteUser] = useState<WhatsappUser | null>(null);
  const [searchChecking, setSearchChecking] = useState(false);

  // New contact form
  const [ncFirst, setNcFirst] = useState('');
  const [ncLast, setNcLast] = useState('');
  const [ncCountry, setNcCountry] = useState('NIGERIA');
  const [ncPhone, setNcPhone] = useState('');
  const [ncOnWa, setNcOnWa] = useState<'idle' | 'checking' | 'yes' | 'no'>('idle');
  const [ncFoundUser, setNcFoundUser] = useState<WhatsappUser | null>(null);
  const [ncCountryOpen, setNcCountryOpen] = useState(false);

  // Statuses UI state
  const [statusComposerMode, setStatusComposerMode] = useState<'text' | 'photo' | null>(null);
  const [statusTextDraft, setStatusTextDraft] = useState('');
  const [statusBgColor, setStatusBgColor] = useState(STATUS_BG_COLORS[1]);
  const [statusFontId, setStatusFontId] = useState(STATUS_FONTS[0].id);
  const [showBgStrip, setShowBgStrip] = useState(false);
  const [statusPhotoDraft, setStatusPhotoDraft] = useState<string | null>(null);
  const [statusCaptionDraft, setStatusCaptionDraft] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusPosting, setStatusPosting] = useState(false);
  const statusPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Fullscreen Status viewer state (+ HOLD TO PAUSE!)
  const [viewingOwnerPhone, setViewingOwnerPhone] = useState<string | null>(null);
  const [viewingIndex, setViewingIndex] = useState(0);
  const [viewersSheetOpen, setViewersSheetOpen] = useState(false);
  const [statusReplyText, setStatusReplyText] = useState('');
  const [statusReplyFeedback, setStatusReplyFeedback] = useState<string | null>(null);
  const [viewerProgress, setViewerProgress] = useState(0);
  const [isStatusHeldPaused, setIsStatusHeldPaused] = useState(false);
  const holdStartedAtRef = useRef<number>(0);
  const progressRef = useRef<number>(0);

  // Settings edit & Plus
  const [editName, setEditName] = useState('');
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [settingsErr, setSettingsErr] = useState<string | null>(null);
  const [selectedBubbleId, setSelectedBubbleId] = useState<string>(() => getSelectedWaBubbleId());
  const [selectedIconId, setSelectedIconId] = useState<string>(() => getSelectedWaIconId());
  const [plusConfirmOpen, setPlusConfirmOpen] = useState(false);
  const [plusProcessing, setPlusProcessing] = useState(false);
  const [plusState, setPlusState] = useState<'none' | 'active' | 'grace' | 'expired'>(() =>
    getWaPlusStatus(activePhone)
  );
  const avatarFileRef = useRef<HTMLInputElement | null>(null);
  const settingsAvatarRef = useRef<HTMLInputElement | null>(null);

  const plusMeta = useMemo(() => getWaPlusMeta(activePhone), [activePhone, plusState]);
  const isPlusActive = plusState === 'active' || plusState === 'grace';
  const bubbleTheme = useMemo(() => getWaBubbleTheme(selectedBubbleId), [selectedBubbleId]);

  const updateDraft = (patch: Partial<WhatsappOnboardingDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      saveWaOnboardingDraft(next);
      return next;
    });
  };

  // Sync WA events, Plus lifecycle, and simulated clock jumps
  useEffect(() => {
    const sync = () => {
      const ph = getActiveWaPhone();
      setActivePhone(ph);
      if (ph) {
        setContacts(readWaContacts(ph));
        setPlusState(getWaPlusStatus(ph));
      }
      setSelectedBubbleId(getSelectedWaBubbleId());
      setSelectedIconId(getSelectedWaIconId());
    };
    const runPlusCheck = () => {
      const ph = getActiveWaPhone();
      if (ph) {
        void checkWaPlusLifecycle(ph, me?.name).then((st) => setPlusState(st));
      }
    };
    runPlusCheck();
    const t = window.setInterval(runPlusCheck, 20000);
    window.addEventListener(WA_EVENT, sync);
    window.addEventListener(WA_ICONS_UPDATED_EVENT, sync);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, runPlusCheck);
    return () => {
      window.clearInterval(t);
      window.removeEventListener(WA_EVENT, sync);
      window.removeEventListener(WA_ICONS_UPDATED_EVENT, sync);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, runPlusCheck);
    };
  }, [me?.name]);

  // Real-time online / last seen heartbeat (every 25s + instant hide/unload offline)
  useEffect(() => {
    if (!activePhone) return;
    const goOnline = () => void setWaPresence(activePhone, true);
    const goOffline = () => void setWaPresence(activePhone, false);

    goOnline();
    const hb = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        goOnline();
      }
    }, 25000);
    const tickClock = window.setInterval(() => setPresenceNowUtc(Date.now()), 10000);

    const onVis = () => {
      if (document.visibilityState === 'visible') goOnline();
      else goOffline();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', goOffline);
    window.addEventListener('beforeunload', goOffline);
    return () => {
      window.clearInterval(hb);
      window.clearInterval(tickClock);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pagehide', goOffline);
      window.removeEventListener('beforeunload', goOffline);
      goOffline();
    };
  }, [activePhone]);

  // Clean up voice recorder on unmount
  useEffect(() => {
    return () => {
      if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
      if (voiceStreamRef.current) voiceStreamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Live Firestore subscriptions when logged in
  useEffect(() => {
    if (!activePhone) {
      setMe(null);
      setChats([]);
      return;
    }
    const unsubMe = subscribeToWaUser(activePhone, (u) => {
      if (u) {
        setMe(u);
        setEditName(u.name);
        // Sync Plus state & custom icon from cloud so kept devices follow the account's icon
        const meta = getWaPlusMeta(u.phoneDigits);
        const now = getSimulatedTime();
        const remoteActive = Boolean(
          u.plusActive && (!u.plusGraceEndsAt || now < u.plusGraceEndsAt)
        );
        if (remoteActive) {
          setWaPlusActiveLocally(u.phoneDigits, true);
          if (!meta) setPlusState('active');
          if (u.plusIconId && u.plusIconId !== getSelectedWaIconId()) {
            setSelectedWaIconId(u.plusIconId);
            setSelectedIconId(u.plusIconId);
          }
        } else if (!meta && !u.plusActive) {
          setWaPlusActiveLocally(u.phoneDigits, false);
          setPlusState('none');
          if (getSelectedWaIconId() !== 'classic') {
            resetWaIconToClassic();
            setSelectedIconId('classic');
          }
        }
        setUserCache((prev) => ({ ...prev, [u.phoneDigits]: u }));
      }
    });
    chatSnapshotReadyRef.current = false;
    chatLastNotifiedRef.current = {};
    const unsubChats = subscribeToWaChats(activePhone, (list) => {
      if (!chatSnapshotReadyRef.current) {
        list.forEach((c) => {
          chatLastNotifiedRef.current[c.id] = c.lastMessageAt || 0;
        });
        chatSnapshotReadyRef.current = true;
      } else {
        list.forEach((c) => {
          const prevTs = chatLastNotifiedRef.current[c.id] || 0;
          const nextTs = c.lastMessageAt || 0;
          if (
            nextTs > prevTs &&
            c.lastMessageSender &&
            c.lastMessageSender !== activePhone &&
            c.lastMessageText
          ) {
            chatLastNotifiedRef.current[c.id] = nextTs;
            const sender = c.lastMessageSender;
            const cached = userCache[sender];
            const savedContact = readWaContacts(activePhone).find((ct) => ct.phoneDigits === sender);
            const senderLabel =
              savedContact?.savedName || cached?.name || cached?.displayPhone || `+${sender}`;
            notifyNewWaMessage(senderLabel, c.lastMessageText);
          } else if (nextTs > prevTs) {
            chatLastNotifiedRef.current[c.id] = nextTs;
          }
        });
      }
      setChats(list);
      list.forEach((c) => {
        const other = c.participants.find((p) => p !== activePhone) || activePhone;
        if (other && !userCache[other]) {
          void findWaUserByPhone(other).then((u) => {
            if (u) setUserCache((prev) => ({ ...prev, [other]: u }));
          });
        }
      });
    });
    const unsubStatuses = subscribeToWaStatuses((list) => {
      setStatuses(list);
      const owners = new Set<string>();
      list.forEach((s) => {
        owners.add(s.ownerPhone);
        (s.views || []).forEach((v) => owners.add(v.phoneDigits));
      });
      owners.forEach((ph) => {
        if (ph && !userCache[ph]) {
          void findWaUserByPhone(ph).then((u) => {
            if (u) setUserCache((prev) => ({ ...prev, [ph]: u }));
          });
        }
      });
    });
    setContacts(readWaContacts(activePhone));
    return () => {
      unsubMe();
      unsubChats();
      unsubStatuses();
    };
  }, [activePhone]);

  // Live peer user subscription when in active chat or contact info
  useEffect(() => {
    if ((screen !== 'chat' && screen !== 'contact_info') || !peerPhoneDigits || peerPhoneDigits === activePhone) return;
    const unsubPeer = subscribeToWaUser(peerPhoneDigits, (u) => {
      if (u) {
        setPeerUser(u);
        setUserCache((prev) => ({ ...prev, [u.phoneDigits]: u }));
      }
    });
    return () => unsubPeer();
  }, [screen, peerPhoneDigits, activePhone]);

  // Live messages inside active chat + read receipts
  useEffect(() => {
    if (screen !== 'chat' || !activePhone || !peerPhoneDigits) return;
    const chatId = buildWaChatId(activePhone, peerPhoneDigits);
    const unsub = subscribeToWaMessages(chatId, (list) => {
      setMessages(list);
      const myReceipts = me?.readReceiptsEnabled !== false;
      const peerReceipts =
        peerPhoneDigits === activePhone
          ? true
          : (peerUser?.readReceiptsEnabled ?? userCache[peerPhoneDigits]?.readReceiptsEnabled) !== false;
      const hasUnreadFromPeer = list.some(
        (m) => m.recipientPhone === activePhone && m.senderPhone !== activePhone && m.status !== 'read'
      );
      if (hasUnreadFromPeer || chats.some((c) => c.id === chatId && (c.unreadBy?.[activePhone] || 0) > 0)) {
        void markWaMessagesRead(chatId, activePhone, myReceipts && peerReceipts);
      }
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'auto' }), 40);
    });
    return () => unsub();
  }, [screen, activePhone, peerPhoneDigits, me?.readReceiptsEnabled, peerUser?.readReceiptsEnabled]);

  // Status viewer auto-progress (+ HOLD TO PAUSE!)
  const ownerStatuses = useMemo(() => {
    if (!viewingOwnerPhone) return [];
    return statuses.filter((s) => s.ownerPhone === viewingOwnerPhone);
  }, [statuses, viewingOwnerPhone]);

  const currentViewingStatus = ownerStatuses[viewingIndex] || null;

  useEffect(() => {
    progressRef.current = 0;
    setViewerProgress(0);
  }, [currentViewingStatus?.id]);

  useEffect(() => {
    if (!viewingOwnerPhone || !currentViewingStatus || !activePhone) return;
    if (currentViewingStatus.ownerPhone !== activePhone) {
      void markWaStatusViewed(currentViewingStatus, activePhone);
    }
    if (viewersSheetOpen || isStatusHeldPaused || statusReplyText.trim().length > 0) return;

    const duration = 5000;
    const startPct = progressRef.current;
    const startMs = Date.now();
    const timer = window.setInterval(() => {
      const elapsedPct = ((Date.now() - startMs) / duration) * 100;
      const nextPct = Math.min(100, startPct + elapsedPct);
      progressRef.current = nextPct;
      setViewerProgress(nextPct);
      if (nextPct >= 100) {
        window.clearInterval(timer);
        if (viewingIndex + 1 < ownerStatuses.length) {
          progressRef.current = 0;
          setViewingIndex((i) => i + 1);
        } else {
          setViewingOwnerPhone(null);
          setViewingIndex(0);
        }
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [
    viewingOwnerPhone,
    currentViewingStatus?.id,
    viewingIndex,
    ownerStatuses.length,
    viewersSheetOpen,
    isStatusHeldPaused,
    statusReplyText,
    activePhone,
  ]);

  // Setting up progress animation -> uploads account to Firestore
  useEffect(() => {
    if (activePhone || draft.step !== 'setting_up') return;
    setSetupError(null);
    setSetupProgress(15);
    let cancelled = false;
    const t1 = setTimeout(() => !cancelled && setSetupProgress(55), 300);
    const t2 = setTimeout(() => !cancelled && setSetupProgress(85), 750);
    const t3 = setTimeout(async () => {
      try {
        const res = await registerOrUpdateWaUser({
          phoneDigits: draft.phoneDigits,
          displayPhone: draft.fullFormattedPhone,
          name: draft.displayName || draft.fullFormattedPhone,
          avatarDataUrl: draft.avatarDataUrl,
        });
        if (cancelled) return;
        if (res.ok && res.user) {
          setSetupProgress(100);
          setMe(res.user);
          setActivePhone(res.user.phoneDigits);
        } else {
          setSetupError(res.error || 'Could not finish signing in to WhatsApp. Please retry.');
        }
      } catch {
        if (!cancelled) {
          setSetupError('Could not reach WhatsApp servers. Please tap Retry.');
        }
      }
    }, 1050);
    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [
    activePhone,
    draft.step,
    draft.phoneDigits,
    draft.fullFormattedPhone,
    draft.displayName,
    draft.avatarDataUrl,
    setupAttempt,
  ]);

  // Live search inside Add Chat screen
  useEffect(() => {
    if (screen !== 'new_chat') return;
    const raw = addChatSearch.trim();
    const digits = normalizePhoneDigits(raw);
    if (digits.length < 7) {
      setSearchedRemoteUser(null);
      setSearchChecking(false);
      return;
    }
    setSearchChecking(true);
    let cancelled = false;
    const timer = setTimeout(async () => {
      const candidates = [digits];
      if (digits.startsWith('0') && digits.length >= 10) {
        candidates.push(`234${digits.slice(1)}`);
      }
      let found: WhatsappUser | null = null;
      for (const c of candidates) {
        const u = await findWaUserByPhone(c);
        if (u) {
          found = u;
          break;
        }
      }
      if (!cancelled) {
        setSearchedRemoteUser(found);
        setSearchChecking(false);
        if (found) setUserCache((prev) => ({ ...prev, [found.phoneDigits]: found }));
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [screen, addChatSearch]);

  // Live registration check inside New Contact screen
  useEffect(() => {
    if (screen !== 'new_contact') return;
    const spec = COUNTRY_PHONE_LIST.find((c) => c.name === ncCountry);
    const cleanLocal = normalizePhoneDigits(ncPhone).replace(/^0+/, '');
    const fullDigits = normalizePhoneDigits(`${spec?.dialCode || '+234'}${cleanLocal}`);
    if (cleanLocal.length < 6) {
      setNcOnWa('idle');
      setNcFoundUser(null);
      return;
    }
    setNcOnWa('checking');
    let cancelled = false;
    const timer = setTimeout(async () => {
      const found = await findWaUserByPhone(fullDigits);
      if (!cancelled) {
        setNcFoundUser(found);
        setNcOnWa(found ? 'yes' : 'no');
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [screen, ncCountry, ncPhone]);

  const getContactDisplay = (phoneDigits: string) => {
    if (phoneDigits === activePhone) {
      return {
        title: `${me?.name || 'You'} (You)`,
        rawName: me?.name || 'You',
        subtitle: 'Message yourself',
        isSaved: true,
        avatar: me?.avatarDataUrl || null,
        isVerified: isPlusActive,
        displayPhone: me?.displayPhone || `+${phoneDigits}`,
      };
    }
    const saved = contacts.find((c) => c.phoneDigits === phoneDigits);
    const remote = userCache[phoneDigits];
    if (saved) {
      return {
        title: saved.savedName,
        rawName: remote?.name || saved.savedName,
        subtitle: remote?.name ? `~ ${remote.name}` : remote?.displayPhone || saved.displayPhone,
        isSaved: true,
        avatar: remote?.avatarDataUrl || null,
        isVerified: Boolean(remote?.isVerified || remote?.plusActive),
        displayPhone: remote?.displayPhone || saved.displayPhone,
      };
    }
    return {
      title: remote?.displayPhone || `+${phoneDigits}`,
      rawName: remote?.name || `+${phoneDigits}`,
      subtitle: remote?.name ? `~ ${remote.name}` : '',
      isSaved: false,
      avatar: remote?.avatarDataUrl || null,
      isVerified: Boolean(remote?.isVerified || remote?.plusActive),
      displayPhone: remote?.displayPhone || `+${phoneDigits}`,
    };
  };

  const openChatWith = async (phoneDigits: string, knownUser?: WhatsappUser | null) => {
    setShowEmojiPicker(false);
    setChatError(null);
    setSelectedMsg(null);
    setMsgMenuOpen(false);
    setReplyingToMsg(null);
    setEditingMsg(null);
    setPeerPhoneDigits(phoneDigits);
    if (knownUser) {
      setPeerUser(knownUser);
      setUserCache((prev) => ({ ...prev, [knownUser.phoneDigits]: knownUser }));
    } else if (phoneDigits === activePhone && me) {
      setPeerUser(me);
    } else {
      setPeerUser(userCache[phoneDigits] || null);
      const u = await findWaUserByPhone(phoneDigits);
      if (u) {
        setPeerUser(u);
        setUserCache((prev) => ({ ...prev, [u.phoneDigits]: u }));
      }
    }
    setScreen('chat');
  };

  useEffect(() => {
    const refreshElon = () => {
      const devId = getActiveDeviceSlotKey();
      setElonThreads(readElonWhatsappThreadsForDevice(devId, activePhone));
    };
    const refreshToolDispatch = () => {
      const p = readPendingToolDispatch();
      setPendingToolDispatchState(p?.platform === 'WhatsApp' ? p : null);
    };
    flushPendingElonWhatsappReplies(Date.now(), getSimulatedTime());
    refreshElon();
    refreshToolDispatch();
    window.addEventListener(ELON_WA_STATE_EVENT, refreshElon);
    window.addEventListener(TOOLS_STATE_EVENT, refreshToolDispatch);
    window.addEventListener('storage_inventory_updated', refreshElon);
    const timer = setInterval(() => {
      if (flushPendingElonWhatsappReplies(Date.now(), getSimulatedTime())) {
        refreshElon();
      }
    }, 3000);
    return () => {
      window.removeEventListener(ELON_WA_STATE_EVENT, refreshElon);
      window.removeEventListener(TOOLS_STATE_EVENT, refreshToolDispatch);
      window.removeEventListener('storage_inventory_updated', refreshElon);
      clearInterval(timer);
    };
  }, [activePhone]);

  const activeElonThread = useMemo(
    () => (activeElonThreadId ? elonThreads.find((t) => t.id === activeElonThreadId) || null : null),
    [activeElonThreadId, elonThreads]
  );

  // Mark read ONLY when opening or when unreadCount > 0 (prevents re-render/event loops!)
  useEffect(() => {
    if (!activeElonThreadId) {
      lastElonMsgCountRef.current = 0;
      return;
    }
    const target = elonThreads.find((t) => t.id === activeElonThreadId);
    if (!target) return;
    if ((target.unreadCount || 0) > 0) {
      markElonWhatsappThreadRead(activeElonThreadId);
    }
    const count = target.messages.length;
    if (count !== lastElonMsgCountRef.current) {
      lastElonMsgCountRef.current = count;
      setTimeout(() => {
        elonEndRef.current?.scrollIntoView({ behavior: 'auto' });
      }, 40);
    }
  }, [activeElonThreadId, elonThreads]);

  const totalUnread = useMemo(() => {
    const waUnread = activePhone
      ? chats.reduce((sum, c) => sum + (Number(c.unreadBy?.[activePhone]) || 0), 0)
      : 0;
    const elonUnread = elonThreads.reduce((sum, t) => sum + (Number(t.unreadCount) || 0), 0);
    return waUnread + elonUnread;
  }, [chats, activePhone, elonThreads]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_PHONE_LIST;
    return COUNTRY_PHONE_LIST.filter(
      (c) => c.name.toLowerCase().includes(q) || c.dialCode.includes(q)
    );
  }, [countrySearch]);

  const myStatuses = useMemo(
    () => (activePhone ? statuses.filter((s) => s.ownerPhone === activePhone) : []),
    [statuses, activePhone]
  );

  const peerStatusGroups = useMemo(() => {
    if (!activePhone) return [];
    const map = new Map<string, WhatsappStatus[]>();
    statuses.forEach((s) => {
      if (s.ownerPhone === activePhone) return;
      const arr = map.get(s.ownerPhone) || [];
      arr.push(s);
      map.set(s.ownerPhone, arr);
    });
    return Array.from(map.entries())
      .map(([ownerPhone, items]) => {
        const sorted = [...items].sort((a, b) => a.createdAt - b.createdAt);
        const latest = sorted[sorted.length - 1];
        const allViewed = sorted.every((st) =>
          (st.views || []).some((v) => v.phoneDigits === activePhone)
        );
        return { ownerPhone, items: sorted, latest, allViewed };
      })
      .sort((a, b) => b.latest.createdAt - a.latest.createdAt);
  }, [statuses, activePhone]);

  // Voice recording helpers
  const stopVoiceRecording = (cancel: boolean) => {
    voiceCancelRef.current = cancel;
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    const rec = voiceRecorderRef.current;
    voiceRecorderRef.current = null;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    } else if (voiceStreamRef.current) {
      voiceStreamRef.current.getTracks().forEach((t) => t.stop());
      voiceStreamRef.current = null;
    }
    setIsRecordingVoice(false);
    if (cancel) setVoiceRecSeconds(0);
  };

  const startVoiceRecording = async () => {
    if (!activePhone || !peerPhoneDigits || isRecordingVoice) return;
    setChatError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setChatError('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      const mimeChoices = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'];
      const chosenMime =
        mimeChoices.find((m) => {
          try {
            return MediaRecorder.isTypeSupported(m);
          } catch {
            return false;
          }
        }) || '';
      const recorder = new MediaRecorder(
        stream,
        chosenMime ? { mimeType: chosenMime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 }
      );
      voiceChunksRef.current = [];
      voiceCancelRef.current = false;
      voiceDurationRef.current = 0;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const dur = Math.max(1, voiceDurationRef.current);
        stream.getTracks().forEach((t) => t.stop());
        voiceStreamRef.current = null;
        if (voiceCancelRef.current || voiceChunksRef.current.length === 0) {
          setVoiceRecSeconds(0);
          return;
        }
        const finalMime = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(voiceChunksRef.current, { type: finalMime });
        setVoiceRecSeconds(0);
        if (blob.size > MAX_FILE_BYTES) {
          setChatError('Voice note too long. Keep it under 55 seconds.');
          return;
        }
        setSendingMedia(true);
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Audio read error'));
            reader.readAsDataURL(blob);
          });
          const res = await sendWaMessage({
            senderPhone: activePhone,
            recipientPhone: peerPhoneDigits,
            text: '',
            mediaType: 'audio',
            mediaDataUrl: dataUrl,
            mediaMime: finalMime,
            mediaSize: blob.size,
            audioDurationSec: dur,
            replyToMessage: replyingToMsg
              ? {
                  messageId: replyingToMsg.id,
                  senderPhone: replyingToMsg.senderPhone,
                  text: replyingToMsg.text || (replyingToMsg.mediaType === 'audio' ? 'Voice message' : 'Attachment'),
                  mediaType: replyingToMsg.mediaType,
                }
              : undefined,
          });
          setReplyingToMsg(null);
          if (!res.ok && res.error) setChatError(res.error);
        } catch {
          setChatError('Could not send voice note.');
        } finally {
          setSendingMedia(false);
        }
      };

      voiceRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);
      setVoiceRecSeconds(0);
      voiceTimerRef.current = setInterval(() => {
        voiceDurationRef.current += 1;
        setVoiceRecSeconds(voiceDurationRef.current);
        if (voiceDurationRef.current >= 55) {
          stopVoiceRecording(false);
        }
      }, 1000);
    } catch {
      setChatError('Microphone permission denied or unavailable.');
    }
  };

  // =========================================================================
  // FRESH, ISOLATED WHATSAPP BOT CONVERSATION (DEVICE-SCOPED, NO MESSENGER BLEED)
  // =========================================================================
  if (activePhone && activeElonThread) {
    const nowUtc = Date.now();
    const statusLabel =
      activeElonThread.elonBot?.stage === 'left'
        ? ''
        : activeElonThread.replyAt && nowUtc < activeElonThread.replyAt && activeElonThread.replyAt - nowUtc <= 5000
          ? 'typing...'
          : activeElonThread.burstActive
            ? 'online'
            : activeElonThread.whatsappDisplayPhone || '';

    const sendElonText = () => {
      const txt = elonComposerText.trim();
      if (!txt) return;
      setElonComposerText('');
      addElonWhatsappMessage(activeElonThread.id, 'page', txt);
    };

    return (
      <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none relative">
        <div className="pt-11 pb-2.5 px-2.5 bg-[#1f2c34] flex items-center gap-2.5 shrink-0 border-b border-white/5">
          <button
            type="button"
            onClick={() => setActiveElonThreadId(null)}
            className="p-1.5 rounded-full hover:bg-white/10 text-zinc-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
            style={{ background: activeElonThread.avatarBg || 'linear-gradient(135deg,#2563EB,#1D4ED8)' }}
          >
            {(activeElonThread.leadName || 'C').slice(0, 1).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-semibold text-white truncate">{activeElonThread.leadName}</p>
            {statusLabel && (
              <p className={`text-[11px] truncate ${statusLabel === 'typing...' || statusLabel === 'online' ? 'text-[#25d366]' : 'text-[#8696a0]'}`}>
                {statusLabel}
              </p>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-[#0b141a]">
          {activeElonThread.messages.map((m) => {
            const isMine = m.sender === 'page';
            const timeStr = new Date(m.timestamp).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            });
            return (
              <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-3 py-2 text-[13.5px] leading-snug shadow-sm ${
                    isMine
                      ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-sm'
                      : 'bg-[#202c33] text-[#e9edef] rounded-tl-sm'
                  }`}
                >
                  {m.toolAttachment?.kind === 'audio' ? (
                    <ToolsWhatsAppAudioBubble
                      durationSec={m.toolAttachment.durationSec}
                      avatarUrl={me?.avatarDataUrl}
                      darkText={false}
                      timeLabel={timeStr}
                      statusSlot={
                        isMine ? <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" /> : undefined
                      }
                    />
                  ) : m.toolAttachment?.kind === 'video_call' ? (
                    <ToolsWhatsAppVideoCallBubble
                      durationSec={m.toolAttachment.durationSec}
                      timeLabel={timeStr}
                      darkText={false}
                      statusSlot={
                        isMine ? <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" /> : undefined
                      }
                    />
                  ) : m.toolAttachment?.kind === 'video_edit' ? (
                    <ToolsVideoEditBubble
                      pictureVaultKey={m.toolAttachment.pictureVaultKey}
                      durationSec={m.toolAttachment.durationSec}
                      timeLabel={timeStr}
                      statusSlot={
                        isMine ? <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" /> : undefined
                      }
                    />
                  ) : (
                    <>
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      <div className="flex items-center justify-end gap-1 mt-1">
                        <span className="text-[10px] text-white/60 tabular-nums">{timeStr}</span>
                        {isMine && <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={elonEndRef} />
        </div>

        <div className="px-2.5 pt-2 pb-7 bg-[#0b141a] flex items-center gap-2 shrink-0 border-t border-white/5">
          <input
            type="text"
            value={elonComposerText}
            onChange={(e) => setElonComposerText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendElonText();
              }
            }}
            placeholder="Message"
            className="flex-1 bg-[#2a3942] rounded-full px-4 py-2.5 text-[14px] text-white placeholder:text-[#8696a0] focus:outline-none"
          />
          <button
            type="button"
            onClick={sendElonText}
            disabled={!elonComposerText.trim()}
            className="w-10 h-10 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ONBOARDING FLOW
  // =========================================================================
  if (!activePhone) {
    const legalOverlay = legalModal && (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
        <div className="bg-[#182229] border border-white/10 rounded-3xl w-full max-w-[360px] max-h-[80vh] flex flex-col overflow-hidden shadow-2xl">
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              {legalModal === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
            </h3>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="p-1 rounded-full text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5 overflow-y-auto text-[12.5px] leading-relaxed text-zinc-300 whitespace-pre-line">
            {legalModal === 'terms' ? TERMS_CONTENT : PRIVACY_CONTENT}
          </div>
          <div className="p-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="w-full py-2.5 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-sm cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );

    if (draft.step === 'welcome') {
      return (
        <div className="h-full w-full bg-[#0b141a] text-white flex flex-col justify-between px-6 pt-16 pb-10 select-none relative">
          <div className="flex flex-col items-center text-center mt-10">
            <div className="w-24 h-24 rounded-full bg-[#122a22] border border-[#25d366]/30 flex items-center justify-center shadow-xl mb-8">
              <svg viewBox="0 0 32 32" className="w-12 h-12 fill-[#25d366]">
                <path d="M16 3C8.82 3 3 8.82 3 16c0 2.29.6 4.44 1.65 6.31L3 29l6.89-1.62A12.92 12.92 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3Zm0 23.6c-1.97 0-3.82-.53-5.41-1.46l-.39-.23-4.09.96.98-3.99-.25-.4A10.56 10.56 0 0 1 5.4 16c0-5.84 4.76-10.6 10.6-10.6S26.6 10.16 26.6 16 21.84 26.6 16 26.6Zm5.82-7.93c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.51-.16-.72.16-.21.32-.83 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.99-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4s-1.12 1.09-1.12 2.66 1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z" />
              </svg>
            </div>
            <h1 className="text-[24px] font-bold tracking-tight text-white">Welcome to WhatsApp</h1>
            <p className="text-[13.5px] text-[#8696a0] mt-3 leading-relaxed max-w-[290px]">
              Read our{' '}
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="text-[#53bdeb] font-medium cursor-pointer"
              >
                Privacy Policies
              </button>
              . Tap &quot;Agree and continue&quot; to accept our{' '}
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="text-[#53bdeb] font-medium cursor-pointer"
              >
                Terms of Service
              </button>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateDraft({ step: 'phone', agreedAt: getSimulatedTime() })}
            className="w-full py-3.5 rounded-full bg-[#25d366] hover:bg-[#20c25d] text-[#0b141a] font-bold text-[15px] active:scale-[0.98] transition cursor-pointer shadow-lg"
          >
            Agree and continue
          </button>
          {legalOverlay}
        </div>
      );
    }

    if (draft.step === 'phone') {
      const deviceNumbers = getDevicePhoneNumbers();
      const handleVerifyPhoneInput = () => {
        setPhoneError(null);
        const rawDial = draft.dialCode.trim();
        const rawInput = draft.phoneInput.trim();
        const localDigits = normalizePhoneDigits(rawInput).replace(/^0+/, '');
        const fullDigits = normalizePhoneDigits(`${rawDial}${localDigits}`);
        if (localDigits.length < 6) {
          setPhoneError('Please enter your full phone number.');
          return;
        }
        const matched = deviceNumbers.all.find((n) => normalizePhoneDigits(n) === fullDigits);
        if (!matched) {
          setPhoneError(
            'This phone number is not active on this device. Please enter one of your assigned device numbers.'
          );
          return;
        }
        setIsConnecting(true);
        setTimeout(() => {
          const code = deliverWhatsappVerificationSms(matched);
          setIsConnecting(false);
          updateDraft({
            step: 'verify',
            fullFormattedPhone: matched,
            phoneDigits: normalizePhoneDigits(matched),
            expectedCode: code,
          });
        }, 1400);
      };

      return (
        <div className="h-full w-full bg-[#0b141a] text-white flex flex-col justify-between px-6 pt-12 pb-8 select-none relative">
          <div>
            <div className="flex items-center justify-between mb-6">
              <button
                type="button"
                onClick={() => updateDraft({ step: 'welcome' })}
                className="p-1.5 -ml-1.5 rounded-full text-zinc-300 hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <MoreVertical className="w-5 h-5 text-zinc-400" />
            </div>
            <h2 className="text-[20px] font-bold text-center text-[#e9edef]">Enter your phone number</h2>
            <p className="text-[12.5px] text-[#8696a0] text-center mt-2 leading-relaxed">
              WhatsApp will verify your account and may send account-related SMS messages.
            </p>
            <div className="mt-7 max-w-[270px] mx-auto space-y-4">
              <button
                type="button"
                onClick={() => setCountryPickerOpen(true)}
                className="w-full pb-2 border-b border-[#00a884] flex items-center justify-between text-[15px] text-[#e9edef] cursor-pointer"
              >
                <span className="truncate flex-1 text-center font-medium">
                  {draft.countryName.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())}
                </span>
                <ChevronDown className="w-4 h-4 text-[#00a884] shrink-0" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-[74px] pb-2 border-b border-[#00a884] text-[15px] text-[#e9edef] font-medium tabular-nums">
                  {draft.dialCode}
                </div>
                <input
                  type="tel"
                  value={draft.phoneInput}
                  onChange={(e) => {
                    setPhoneError(null);
                    updateDraft({ phoneInput: e.target.value });
                  }}
                  placeholder="Phone number"
                  className="flex-1 pb-2 border-b border-[#00a884] bg-transparent text-[15px] text-[#e9edef] placeholder:text-[#667781] focus:outline-none tabular-nums"
                />
              </div>
              {phoneError && (
                <p className="text-[11.5px] text-rose-400 text-center leading-snug">{phoneError}</p>
              )}
              <div className="pt-4 space-y-1.5">
                <p className="text-[10.5px] text-[#8696a0] text-center uppercase tracking-wider font-semibold">
                  SIM numbers on this device
                </p>
                {deviceNumbers.all.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      const spec = COUNTRY_PHONE_LIST.find((c) => num.startsWith(c.dialCode));
                      const dial = spec?.dialCode || '+234';
                      const rest = num.slice(dial.length).trim();
                      updateDraft({
                        countryName: spec?.name || 'NIGERIA',
                        dialCode: dial,
                        phoneInput: rest,
                      });
                      setPhoneError(null);
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-[#182229] hover:bg-[#202c33] border border-white/10 text-[12.5px] font-mono text-[#00a884] cursor-pointer transition"
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleVerifyPhoneInput}
            className="w-full py-3 rounded-full bg-[#25d366] hover:bg-[#20c25d] text-[#0b141a] font-bold text-[15px] cursor-pointer active:scale-[0.98] transition"
          >
            Next
          </button>
          {isConnecting && (
            <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-6">
              <div className="bg-[#232d36] rounded-md px-6 py-5 w-full max-w-[300px] flex items-center gap-4 shadow-2xl">
                <RefreshCw className="w-6 h-6 text-[#25d366] animate-spin shrink-0" />
                <span className="text-[15px] text-[#e9edef]">Connecting...</span>
              </div>
            </div>
          )}
          {countryPickerOpen && (
            <div className="fixed inset-0 z-50 bg-[#0b141a] flex flex-col">
              <div className="pt-11 pb-3 px-4 bg-[#182229] flex items-center gap-3 border-b border-white/10">
                <button
                  type="button"
                  onClick={() => setCountryPickerOpen(false)}
                  className="text-zinc-300 p-1 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <input
                  type="text"
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Choose a country"
                  autoFocus
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-white/5">
                {filteredCountries.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      updateDraft({ countryName: c.name, dialCode: c.dialCode });
                      setCountryPickerOpen(false);
                      setCountrySearch('');
                    }}
                    className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-white/5 cursor-pointer"
                  >
                    <span className="text-[14px] text-[#e9edef]">
                      {c.name.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())}
                    </span>
                    <span className="text-[13.5px] text-[#8696a0] font-mono">{c.dialCode}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (draft.step === 'verify') {
      const handleVerifyCode = () => {
        const cleaned = codeInput.replace(/\D+/g, '');
        if (cleaned.length !== 6) {
          setCodeError('Enter the 6-digit code sent to your Messages.');
          return;
        }
        if (cleaned !== draft.expectedCode) {
          setCodeError('Wrong code. Check Messages and try again.');
          return;
        }
        setCodeError(null);
        void findWaUserByPhone(draft.phoneDigits).then((existing) => {
          updateDraft({
            step: 'name',
            displayName: existing?.name || draft.displayName || '',
            avatarDataUrl: existing?.avatarDataUrl || draft.avatarDataUrl || null,
          });
        });
      };
      const handleResend = () => {
        const code = deliverWhatsappVerificationSms(draft.fullFormattedPhone);
        updateDraft({ expectedCode: code });
        setCodeError('New SMS code sent to Messages.');
      };
      return (
        <div className="h-full w-full bg-[#0b141a] text-white flex flex-col justify-between px-6 pt-12 pb-8 select-none">
          <div>
            <button
              type="button"
              onClick={() => updateDraft({ step: 'phone' })}
              className="p-1.5 -ml-1.5 rounded-full text-zinc-300 hover:bg-white/10 cursor-pointer mb-6"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-[20px] font-bold text-center text-[#e9edef]">Verifying your number</h2>
            <p className="text-[13px] text-[#8696a0] text-center mt-2 leading-relaxed">
              Enter the 6-digit code sent via SMS to{' '}
              <span className="text-white font-semibold">{draft.fullFormattedPhone}</span>.
            </p>
            <div className="mt-8 max-w-[210px] mx-auto">
              <input
                type="text"
                inputMode="numeric"
                maxLength={7}
                value={codeInput}
                onChange={(e) => {
                  setCodeError(null);
                  setCodeInput(e.target.value);
                }}
                placeholder="--- ---"
                className="w-full text-center text-[24px] tracking-[0.28em] font-mono bg-transparent border-b-2 border-[#00a884] pb-2 text-white placeholder:text-zinc-600 focus:outline-none"
              />
              {codeError && <p className="text-[12px] text-rose-400 text-center mt-3">{codeError}</p>}
              <button
                type="button"
                onClick={handleResend}
                className="mt-5 w-full text-center text-[13px] font-semibold text-[#00a884] hover:underline cursor-pointer"
              >
                Resend SMS
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleVerifyCode}
            className="w-full py-3 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-[15px] cursor-pointer active:scale-[0.98] transition"
          >
            Verify
          </button>
        </div>
      );
    }

    if (draft.step === 'name') {
      return (
        <div className="h-full w-full bg-[#0b141a] text-white flex flex-col justify-between px-6 pt-14 pb-8 select-none">
          <div className="space-y-4">
            <h2 className="text-[20px] font-bold text-center text-[#e9edef]">Profile info</h2>
            <p className="text-[13px] text-[#8696a0] text-center">
              Please provide your name. Emojis and special characters are allowed.
            </p>
            <div className="pt-4">
              <input
                type="text"
                value={draft.displayName}
                onChange={(e) => updateDraft({ displayName: e.target.value })}
                placeholder="Type your name here"
                maxLength={40}
                className="w-full bg-transparent border-b-2 border-[#00a884] pb-2 text-[16px] text-white placeholder:text-[#667781] focus:outline-none"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!draft.displayName.trim()) return;
              updateDraft({ step: 'photo' });
            }}
            className="w-full py-3 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-[15px] disabled:opacity-40 cursor-pointer"
            disabled={!draft.displayName.trim()}
          >
            Next
          </button>
        </div>
      );
    }

    if (draft.step === 'photo') {
      const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          const dataUrl = await compressImageFileToDataUrl(f, 320, 0.72);
          updateDraft({ avatarDataUrl: dataUrl });
        } catch {
          // ignore
        }
      };
      return (
        <div className="h-full w-full bg-[#0b141a] text-white flex flex-col justify-between px-6 pt-14 pb-8 select-none">
          <div className="flex flex-col items-center text-center">
            <h2 className="text-[20px] font-bold text-[#e9edef]">Add a profile picture</h2>
            <p className="text-[13px] text-[#8696a0] mt-2">Optional — you can skip or change this later.</p>
            <input ref={avatarFileRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoPick} />
            <button
              type="button"
              onClick={() => avatarFileRef.current?.click()}
              className="mt-10 relative cursor-pointer group"
            >
              <WaAvatar photoUrl={draft.avatarDataUrl} label="" size="xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shadow-lg">
                <Camera className="w-4 h-4" />
              </div>
            </button>
            <p className="text-sm font-medium text-[#e9edef] mt-4">{draft.displayName}</p>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => updateDraft({ step: 'setting_up' })}
              className="w-full py-3 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-[15px] cursor-pointer"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => updateDraft({ avatarDataUrl: null, step: 'setting_up' })}
              className="w-full py-2.5 rounded-full text-[#8696a0] hover:text-white text-[13.5px] font-semibold cursor-pointer"
            >
              Skip for now
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="h-full w-full bg-[#0b141a] text-white flex flex-col items-center justify-center px-10 select-none">
        <WaAvatar photoUrl={draft.avatarDataUrl} label="" size="xl" />
        <p className="mt-4 text-[15px] text-[#8696a0] font-medium">{draft.displayName || draft.fullFormattedPhone}</p>
        <p className="mt-7 text-[15px] text-[#e9edef] font-medium">
          {setupError ? 'Sign-in paused' : 'Setting up'}
        </p>
        <div className="mt-3 w-full max-w-[220px] h-[4px] rounded-full bg-[#202c33] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${setupError ? 'bg-rose-500' : 'bg-[#25d366]'}`}
            style={{ width: `${setupProgress}%` }}
          />
        </div>
        {setupError && (
          <div className="mt-5 w-full max-w-[260px] space-y-2.5 text-center">
            <p className="text-xs text-rose-300 leading-relaxed">{setupError}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateDraft({ step: 'phone' })}
                className="flex-1 py-2.5 rounded-full bg-white/10 text-zinc-200 text-xs font-semibold cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setSetupAttempt((n) => n + 1)}
                className="flex-1 py-2.5 rounded-full bg-[#25d366] text-[#0b141a] text-xs font-bold cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SEND TO... PICKER (Forward message OR Share Contact Card!)
  // =========================================================================
  if (screen === 'send_to' && sendToMode) {
    const q = sendToSearch.trim().toLowerCase();
    const recentPhones = Array.from(
      new Set([
        ...chats.map((c) => c.participants.find((p) => p !== activePhone) || activePhone),
        ...contacts.map((c) => c.phoneDigits),
        activePhone,
      ])
    ).filter((ph) => {
      if (!q) return true;
      const info = getContactDisplay(ph);
      return info.title.toLowerCase().includes(q) || ph.includes(normalizePhoneDigits(q) || '___');
    });

    const handlePickRecipient = async (targetDigits: string) => {
      if (sendToMode.kind === 'forward') {
        const orig = sendToMode.message;
        const fromAnotherUser = orig.senderPhone !== activePhone;
        await sendWaMessage({
          senderPhone: activePhone,
          recipientPhone: targetDigits,
          text: orig.text,
          mediaType: orig.mediaType,
          mediaDataUrl: orig.mediaDataUrl,
          mediaName: orig.mediaName,
          mediaMime: orig.mediaMime,
          mediaSize: orig.mediaSize,
          audioDurationSec: orig.audioDurationSec,
          contactCard: orig.contactCard,
          isForwarded: fromAnotherUser ? true : false,
        });
      } else {
        await sendWaMessage({
          senderPhone: activePhone,
          recipientPhone: targetDigits,
          text: '',
          contactCard: sendToMode.contact,
        });
      }
      setSendToMode(null);
      setSendToSearch('');
      setSelectedMsg(null);
      void openChatWith(targetDigits);
    };

    return (
      <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none">
        <div className="pt-11 pb-3 px-3 bg-[#1f2c34] flex items-center gap-3 shrink-0 border-b border-white/5">
          <button
            type="button"
            onClick={() => {
              setSendToMode(null);
              setSendToSearch('');
              setScreen(peerPhoneDigits ? 'chat' : 'main');
            }}
            className="p-1 text-zinc-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-[18px] font-semibold flex-1">Send to...</h2>
        </div>
        <div className="px-4 py-2.5 shrink-0">
          <div className="bg-[#202c33] rounded-full px-4 py-2 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#8696a0]" />
            <input
              type="text"
              value={sendToSearch}
              onChange={(e) => setSendToSearch(e.target.value)}
              placeholder="Search contacts..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-[#8696a0] focus:outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-3 pb-8 space-y-1">
          <p className="px-2 py-1.5 text-[12px] font-semibold text-[#8696a0]">Recent chats &amp; contacts</p>
          {recentPhones.map((ph) => {
            const info = getContactDisplay(ph);
            return (
              <button
                key={ph}
                type="button"
                onClick={() => void handlePickRecipient(ph)}
                className="w-full px-2 py-2.5 flex items-center gap-3.5 hover:bg-white/5 rounded-xl text-left cursor-pointer"
              >
                <WaAvatar photoUrl={info.avatar} label={info.rawName} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="text-[15px] font-semibold text-white truncate">{info.title}</p>
                    {info.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                  </div>
                  <p className="text-[12px] text-[#8696a0] truncate">{info.subtitle || info.displayPhone}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // CONTACT INFO SCREEN (matches Screenshots 154850, 154909, 154916)
  // =========================================================================
  if (screen === 'contact_info' && peerPhoneDigits) {
    const info = getContactDisplay(peerPhoneDigits);
    const isSelf = peerPhoneDigits === activePhone;
    const savedRecord = contacts.find((c) => c.phoneDigits === peerPhoneDigits);
    const openSharePicker = () => {
      setContactMenuOpen(false);
      setSendToMode({
        kind: 'share_contact',
        contact: {
          phoneDigits: peerPhoneDigits,
          displayPhone: info.displayPhone,
          displayName: savedRecord?.savedName || peerUser?.name || info.displayPhone,
          avatarDataUrl: peerUser?.avatarDataUrl || info.avatar || null,
        },
      });
      setScreen('send_to');
    };
    const openEditNickname = () => {
      setContactMenuOpen(false);
      setNicknameDraft(savedRecord?.savedName || peerUser?.name || info.title);
      setEditNicknameOpen(true);
    };
    const handleSaveNickname = () => {
      const cleaned = nicknameDraft.trim();
      if (!cleaned) return;
      const next = saveWaContact(activePhone, {
        phoneDigits: peerPhoneDigits,
        displayPhone: info.displayPhone,
        savedName: cleaned,
        createdAt: savedRecord?.createdAt || getSimulatedTime(),
      });
      setContacts(next);
      setEditNicknameOpen(false);
    };

    return (
      <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none relative">
        <div className="pt-11 pb-2 px-3 flex items-center justify-between shrink-0 relative">
          <button
            type="button"
            onClick={() => {
              setContactMenuOpen(false);
              setScreen('chat');
            }}
            className="p-2 text-zinc-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          {!isSelf && (
            <button
              type="button"
              onClick={() => setContactMenuOpen((v) => !v)}
              className="p-2 text-zinc-200 cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          )}
          {contactMenuOpen && (
            <div className="absolute right-3 top-20 z-30 bg-[#1f2c34] border border-white/10 rounded-xl shadow-2xl w-44 overflow-hidden">
              <button
                type="button"
                onClick={openSharePicker}
                className="w-full px-4 py-3 text-left text-[14.5px] hover:bg-white/5 cursor-pointer"
              >
                Share
              </button>
              <button
                type="button"
                onClick={openEditNickname}
                className="w-full px-4 py-3 text-left text-[14.5px] hover:bg-white/5 cursor-pointer"
              >
                Edit
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-10">
          <div className="flex flex-col items-center text-center pt-2 pb-6">
            <WaAvatar photoUrl={peerUser?.avatarDataUrl || info.avatar} label={info.rawName} size="xl" />
            <div className="mt-4 flex items-center gap-1.5">
              <h2 className="text-[22px] font-bold text-white">{info.title}</h2>
              {info.isVerified && <VerifiedBadge className="w-5 h-5" />}
            </div>
            {peerUser?.name && (
              <p className="text-[14px] text-[#8696a0] mt-0.5">~ {peerUser.name}</p>
            )}
            <p className="text-[13.5px] text-[#8696a0] mt-1 font-mono">{info.displayPhone}</p>

            {/* Quick action buttons */}
            <div className="mt-6 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => setScreen('chat')}
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-[#182229] border border-white/10 flex items-center justify-center text-[#25d366]">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <span className="text-[11.5px] text-zinc-200">Message</span>
              </button>
              <button
                type="button"
                onClick={openSharePicker}
                className="flex flex-col items-center gap-1.5 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-[#182229] border border-white/10 flex items-center justify-center text-[#25d366]">
                  <Forward className="w-5 h-5" />
                </div>
                <span className="text-[11.5px] text-zinc-200">Share</span>
              </button>
              {!isSelf && (
                <button
                  type="button"
                  onClick={openEditNickname}
                  className="flex flex-col items-center gap-1.5 cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-[#182229] border border-white/10 flex items-center justify-center text-[#25d366]">
                    <Pencil className="w-5 h-5" />
                  </div>
                  <span className="text-[11.5px] text-zinc-200">Edit</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-[#182229] rounded-2xl p-4 space-y-2 border border-white/5">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8696a0]">About</p>
            <p className="text-[14px] text-white">{peerUser?.about || 'Hey there! I am using WhatsApp.'}</p>
          </div>
          <div className="bg-[#182229] rounded-2xl p-4 mt-3 flex items-center gap-3.5 border border-white/5">
            <Phone className="w-5 h-5 text-[#8696a0]" />
            <span className="text-[14.5px] font-mono text-white">{info.displayPhone}</span>
          </div>
        </div>

        {/* Edit Preferred Contact Name Modal */}
        {editNicknameOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#182229] border border-white/15 rounded-3xl p-5 w-full max-w-[320px] space-y-4 shadow-2xl">
              <div>
                <h3 className="text-[16px] font-bold text-white">Edit contact name</h3>
                <p className="text-[11.5px] text-[#8696a0] mt-1">
                  Only you will see this saved name. It does not change their real profile name.
                </p>
              </div>
              <input
                type="text"
                value={nicknameDraft}
                onChange={(e) => setNicknameDraft(e.target.value)}
                placeholder="Preferred name"
                autoFocus
                className="w-full bg-[#202c33] rounded-xl px-3.5 py-2.5 text-sm text-white border border-white/15 focus:outline-none focus:border-[#25d366]"
              />
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditNicknameOpen(false)}
                  className="flex-1 py-2.5 rounded-full bg-white/10 text-white font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveNickname}
                  className="flex-1 py-2.5 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-sm cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // FULLSCREEN STATUS VIEWER (+ HOLD TO PAUSE & VIEWERS SHEET!)
  // =========================================================================
  if (viewingOwnerPhone && currentViewingStatus) {
    const isMyStatus = viewingOwnerPhone === activePhone;
    const ownerInfo = getContactDisplay(viewingOwnerPhone);
    const hasLiked = (currentViewingStatus.likes || []).includes(activePhone);
    const views = [...(currentViewingStatus.views || [])].sort((a, b) => b.viewedAt - a.viewedAt);
    const likes = currentViewingStatus.likes || [];

    const handleLikeToggle = async () => {
      await toggleWaStatusLike(currentViewingStatus, activePhone);
    };

    const handleReplySend = async () => {
      const txt = statusReplyText.trim();
      if (!txt || isMyStatus) return;
      setStatusReplyText('');
      const res = await sendWaMessage({
        senderPhone: activePhone,
        recipientPhone: currentViewingStatus.ownerPhone,
        text: txt,
        replyToStatus: {
          statusId: currentViewingStatus.id,
          ownerPhone: currentViewingStatus.ownerPhone,
          type: currentViewingStatus.type,
          text: currentViewingStatus.text,
          mediaDataUrl: currentViewingStatus.mediaDataUrl,
          bgColor: currentViewingStatus.bgColor,
        },
      });
      if (res.ok) {
        setStatusReplyFeedback('Reply sent');
        setTimeout(() => setStatusReplyFeedback(null), 1600);
      }
    };

    const handleDeleteCurrentStatus = async () => {
      const idToDelete = currentViewingStatus.id;
      await deleteWaStatus(idToDelete);
      if (ownerStatuses.length <= 1) {
        setViewingOwnerPhone(null);
        setViewersSheetOpen(false);
      } else if (viewingIndex >= ownerStatuses.length - 1) {
        setViewingIndex(Math.max(0, viewingIndex - 1));
      }
    };

    const handleSurfaceDown = () => {
      holdStartedAtRef.current = Date.now();
      setIsStatusHeldPaused(true);
    };

    const handleSurfaceUp = (side: 'left' | 'right') => {
      const heldMs = Date.now() - holdStartedAtRef.current;
      setIsStatusHeldPaused(false);
      if (heldMs > 260) return; // Was a hold-to-pause, don't skip!
      if (side === 'left') {
        progressRef.current = 0;
        setViewingIndex((i) => Math.max(0, i - 1));
      } else {
        if (viewingIndex + 1 < ownerStatuses.length) {
          progressRef.current = 0;
          setViewingIndex((i) => i + 1);
        } else {
          setViewingOwnerPhone(null);
          setViewingIndex(0);
        }
      }
    };

    return (
      <div
        className="h-full w-full relative flex flex-col justify-between select-none overflow-hidden text-white"
        style={{
          backgroundColor:
            currentViewingStatus.type === 'text'
              ? currentViewingStatus.bgColor || '#0f766e'
              : '#000000',
        }}
      >
        {/* Top progress bars & header */}
        <div
          className={`pt-11 px-3 z-20 bg-gradient-to-b from-black/60 via-black/30 to-transparent pb-4 transition-opacity ${
            isStatusHeldPaused ? 'opacity-40' : 'opacity-100'
          }`}
        >
          <div className="flex items-center gap-1 mb-3">
            {ownerStatuses.map((st, idx) => (
              <div key={st.id} className="h-[2.5px] flex-1 bg-white/30 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-[width] duration-75"
                  style={{
                    width: idx < viewingIndex ? '100%' : idx === viewingIndex ? `${viewerProgress}%` : '0%',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setViewingOwnerPhone(null);
                  setViewersSheetOpen(false);
                  setStatusReplyText('');
                  setIsStatusHeldPaused(false);
                }}
                className="p-1 text-white cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <WaAvatar photoUrl={ownerInfo.avatar} label={ownerInfo.rawName} size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-[14.5px] font-semibold truncate">
                    {isMyStatus ? 'My status' : ownerInfo.title}
                  </p>
                  {ownerInfo.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                </div>
                <p className="text-[11px] text-white/75">
                  {formatStatusRelativeTime(currentViewingStatus.createdAt)}
                </p>
              </div>
            </div>
            {isMyStatus && (
              <button
                type="button"
                onClick={() => void handleDeleteCurrentStatus()}
                className="p-2 text-white/80 hover:text-rose-300 cursor-pointer"
                title="Delete status"
              >
                <Trash2 className="w-4.5 h-4.5" />
              </button>
            )}
          </div>
        </div>

        {/* Center Status Body — Hold anywhere to pause! Tap left/right to navigate */}
        <div className="flex-1 flex items-center justify-center relative px-6 overflow-hidden">
          <div
            onPointerDown={handleSurfaceDown}
            onPointerUp={() => handleSurfaceUp('left')}
            onPointerCancel={() => setIsStatusHeldPaused(false)}
            onPointerLeave={() => setIsStatusHeldPaused(false)}
            className="absolute inset-y-0 left-0 w-1/2 z-10 cursor-pointer"
          />
          <div
            onPointerDown={handleSurfaceDown}
            onPointerUp={() => handleSurfaceUp('right')}
            onPointerCancel={() => setIsStatusHeldPaused(false)}
            onPointerLeave={() => setIsStatusHeldPaused(false)}
            className="absolute inset-y-0 right-0 w-1/2 z-10 cursor-pointer"
          />

          {currentViewingStatus.type === 'image' && currentViewingStatus.mediaDataUrl ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 pointer-events-none">
              <img
                src={currentViewingStatus.mediaDataUrl}
                alt="Status"
                className="max-h-full max-w-full object-contain rounded-xl"
              />
              {currentViewingStatus.text && (
                <p className="text-[15px] font-medium text-white text-center bg-black/55 px-4 py-1.5 rounded-full max-w-[90%]">
                  {currentViewingStatus.text}
                </p>
              )}
            </div>
          ) : (
            <p
              className={`text-[27px] text-center leading-snug break-words max-w-[300px] drop-shadow pointer-events-none ${getStatusFontClass(
                currentViewingStatus.fontStyle
              )}`}
            >
              {currentViewingStatus.text}
            </p>
          )}
        </div>

        {/* Bottom Controls */}
        <div
          className={`px-4 pb-8 pt-3 z-20 bg-gradient-to-t from-black/70 via-black/40 to-transparent transition-opacity ${
            isStatusHeldPaused ? 'opacity-40' : 'opacity-100'
          }`}
        >
          {isMyStatus ? (
            <button
              type="button"
              onClick={() => setViewersSheetOpen(true)}
              className="w-full py-2.5 flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-white text-[14px] font-semibold">
                <Eye className="w-4.5 h-4.5" />
                <span>{views.length}</span>
                {likes.length > 0 && (
                  <span className="ml-2 flex items-center gap-1 text-[#25d366]">
                    <Heart className="w-3.5 h-3.5 fill-[#25d366]" /> {likes.length}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-white/70">Tap to see viewers &amp; likes</span>
            </button>
          ) : (
            <div className="space-y-2">
              {statusReplyFeedback && (
                <p className="text-center text-xs text-[#25d366] font-semibold">{statusReplyFeedback}</p>
              )}
              <div className="flex items-center gap-2.5">
                <div className="flex-1 bg-black/50 border border-white/25 rounded-full px-4 py-2.5 flex items-center gap-2 backdrop-blur-sm">
                  <input
                    type="text"
                    value={statusReplyText}
                    onChange={(e) => setStatusReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleReplySend();
                    }}
                    placeholder="Reply"
                    className="flex-1 bg-transparent text-[14px] text-white placeholder:text-white/70 focus:outline-none"
                  />
                  {statusReplyText.trim() && (
                    <button type="button" onClick={() => void handleReplySend()} className="text-[#25d366] cursor-pointer">
                      <Send className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleLikeToggle()}
                  className="w-11 h-11 rounded-full bg-black/50 border border-white/20 flex items-center justify-center shrink-0 active:scale-90 transition cursor-pointer"
                  aria-label="Like status"
                >
                  <Heart className={`w-5 h-5 transition ${hasLiked ? 'text-[#25d366] fill-[#25d366]' : 'text-white'}`} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Viewed By Bottom Sheet */}
        {isMyStatus && viewersSheetOpen && (
          <div className="absolute inset-0 z-30 bg-black/55 flex flex-col justify-end">
            <button
              type="button"
              aria-label="Close viewers sheet"
              onClick={() => setViewersSheetOpen(false)}
              className="flex-1 w-full cursor-pointer"
            />
            <div className="bg-[#111b21] rounded-t-3xl max-h-[65%] flex flex-col border-t border-white/10 overflow-hidden shadow-2xl">
              <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
                <h3 className="text-[17px] font-semibold text-white">Viewed by {views.length}</h3>
                <div className="flex items-center gap-4 text-[#e9edef]">
                  <button
                    type="button"
                    onClick={() => void handleDeleteCurrentStatus()}
                    className="p-1 text-zinc-300 hover:text-rose-400 cursor-pointer"
                    title="Delete status"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewersSheetOpen(false)}
                    className="p-1 text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto px-4 py-3 pb-8 space-y-1">
                {views.length === 0 ? (
                  <p className="text-center text-xs text-[#8696a0] py-10">No views yet</p>
                ) : (
                  views.map((v) => {
                    const viewerInfo = getContactDisplay(v.phoneDigits);
                    const liked = likes.includes(v.phoneDigits);
                    return (
                      <div key={v.phoneDigits} className="flex items-center justify-between gap-3 py-2.5 px-1 rounded-xl hover:bg-white/5">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="relative shrink-0">
                            <WaAvatar
                              photoUrl={viewerInfo.avatar}
                              label={viewerInfo.rawName}
                              size="md"
                              ring={liked ? 'green' : null}
                            />
                            {liked && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-[#111b21] flex items-center justify-center">
                                <Heart className="w-3.5 h-3.5 text-[#25d366] fill-[#25d366]" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <p className="text-[15px] font-semibold text-white truncate">{viewerInfo.title}</p>
                              {viewerInfo.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                            </div>
                            <p className="text-[12.5px] text-[#8696a0]">{formatStatusRelativeTime(v.viewedAt)}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setViewersSheetOpen(false);
                            setViewingOwnerPhone(null);
                            void openChatWith(v.phoneDigits);
                          }}
                          className="p-2 text-[#e9edef] hover:text-[#25d366] cursor-pointer"
                          title="Message viewer"
                        >
                          <MessageSquare className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // STATUS COMPOSER (15 BG Colors, 'Aa' Font Button & Palette Button!)
  // Matches Screenshot_20261225-153050_85982c2c.png
  // =========================================================================
  if (statusComposerMode) {
    const currentFont = STATUS_FONTS.find((f) => f.id === statusFontId) || STATUS_FONTS[0];

    const cycleFont = () => {
      const idx = STATUS_FONTS.findIndex((f) => f.id === statusFontId);
      setStatusFontId(STATUS_FONTS[(idx + 1) % STATUS_FONTS.length].id);
    };

    const cycleBgColor = () => {
      const idx = STATUS_BG_COLORS.indexOf(statusBgColor);
      setStatusBgColor(STATUS_BG_COLORS[(idx + 1) % STATUS_BG_COLORS.length]);
    };

    const handlePostStatus = async () => {
      setStatusError(null);
      if (statusComposerMode === 'text' && !statusTextDraft.trim()) {
        setStatusError('Type something for your status.');
        return;
      }
      if (statusComposerMode === 'photo' && !statusPhotoDraft) {
        setStatusError('Please select a photo first.');
        return;
      }
      setStatusPosting(true);
      const res = await postWaStatus({
        ownerPhone: activePhone,
        type: statusComposerMode === 'photo' ? 'image' : 'text',
        text: statusComposerMode === 'photo' ? statusCaptionDraft : statusTextDraft,
        bgColor: statusComposerMode === 'text' ? statusBgColor : undefined,
        fontStyle: statusComposerMode === 'text' ? statusFontId : undefined,
        mediaDataUrl: statusComposerMode === 'photo' ? statusPhotoDraft || undefined : undefined,
        existingCount: myStatuses.length,
      });
      setStatusPosting(false);
      if (!res.ok) {
        setStatusError(res.error || 'Could not post status.');
        return;
      }
      setStatusComposerMode(null);
      setStatusTextDraft('');
      setStatusPhotoDraft(null);
      setStatusCaptionDraft('');
      setShowBgStrip(false);
    };

    const handlePickStatusPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const compressed = await compressImageFileToDataUrl(f, 720, 0.7);
        setStatusPhotoDraft(compressed);
        setStatusError(null);
      } catch {
        setStatusError('Could not read that photo.');
      }
    };

    return (
      <div
        className="h-full w-full flex flex-col justify-between text-white select-none relative transition-colors duration-200"
        style={{ backgroundColor: statusComposerMode === 'text' ? statusBgColor : '#000000' }}
      >
        {/* Top bar matching Screenshot_20261225-153050.png */}
        <div className="pt-11 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setStatusComposerMode(null);
              setStatusError(null);
              setShowBgStrip(false);
            }}
            className="w-10 h-10 rounded-full bg-black/30 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {statusComposerMode === 'text' ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={cycleFont}
                className="w-10 h-10 rounded-full bg-black/35 hover:bg-black/50 text-white flex items-center justify-center text-[15px] font-bold cursor-pointer active:scale-95 transition"
                title={`Font: ${currentFont.label}`}
              >
                Aa
              </button>
              <button
                type="button"
                onClick={() => {
                  cycleBgColor();
                  setShowBgStrip(true);
                }}
                className="w-10 h-10 rounded-full bg-black/35 hover:bg-black/50 text-white flex items-center justify-center cursor-pointer active:scale-95 transition"
                title="Background color"
              >
                <Palette className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <span className="text-xs font-semibold bg-black/35 px-3 py-1 rounded-full">
              {myStatuses.length}/{MAX_WA_STATUSES_PER_USER}
            </span>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6 overflow-hidden">
          {statusComposerMode === 'text' ? (
            <>
              <textarea
                value={statusTextDraft}
                onChange={(e) => setStatusTextDraft(e.target.value)}
                placeholder="Type a status"
                maxLength={280}
                rows={4}
                autoFocus
                className={`w-full bg-transparent text-[28px] text-center text-white placeholder:text-white/55 focus:outline-none resize-none ${currentFont.className}`}
              />
              <span className="mt-2 text-[11px] bg-black/25 px-2.5 py-0.5 rounded-full text-white/80">
                {currentFont.label} • {myStatuses.length}/{MAX_WA_STATUSES_PER_USER}
              </span>
              {showBgStrip && (
                <div className="mt-4 flex items-center gap-2 flex-wrap justify-center max-w-[290px]">
                  {STATUS_BG_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setStatusBgColor(hex)}
                      className={`w-6.5 h-6.5 rounded-full border-2 cursor-pointer transition ${
                        statusBgColor === hex ? 'border-white scale-115 shadow-md' : 'border-white/35'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="w-full flex flex-col items-center gap-4">
              <input
                ref={statusPhotoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePickStatusPhoto}
              />
              {statusPhotoDraft ? (
                <img
                  src={statusPhotoDraft}
                  alt="Preview"
                  className="max-h-[340px] max-w-full rounded-2xl object-contain border border-white/15"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => statusPhotoInputRef.current?.click()}
                  className="w-56 h-56 rounded-3xl border-2 border-dashed border-white/30 flex flex-col items-center justify-center gap-3 text-white/80 hover:bg-white/5 cursor-pointer"
                >
                  <ImageIcon className="w-10 h-10" />
                  <span className="text-sm font-semibold">Tap to pick a photo</span>
                </button>
              )}
              {statusPhotoDraft && (
                <button
                  type="button"
                  onClick={() => statusPhotoInputRef.current?.click()}
                  className="text-xs text-[#25d366] font-semibold cursor-pointer"
                >
                  Change photo
                </button>
              )}
            </div>
          )}
          {statusError && (
            <p className="mt-4 text-xs text-rose-200 bg-black/50 px-3 py-1.5 rounded-full">{statusError}</p>
          )}
        </div>

        {/* Bottom bar with mode switcher + send button */}
        <div className="bg-black/35 backdrop-blur-sm">
          <div className="px-4 pt-3 pb-2 flex items-center gap-3">
            {statusComposerMode === 'photo' ? (
              <input
                type="text"
                value={statusCaptionDraft}
                onChange={(e) => setStatusCaptionDraft(e.target.value)}
                placeholder="Add a caption..."
                className="flex-1 bg-[#202c33]/90 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/60 focus:outline-none"
              />
            ) : (
              <div className="flex-1 flex items-center gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => setStatusComposerMode('photo')}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold text-white/80 hover:bg-white/10 cursor-pointer"
                >
                  Photo
                </button>
                <button
                  type="button"
                  onClick={() => setStatusComposerMode('text')}
                  className="px-4 py-1.5 rounded-full text-xs font-bold bg-white/25 text-white cursor-pointer"
                >
                  Text
                </button>
              </div>
            )}
            <button
              type="button"
              disabled={statusPosting}
              onClick={() => void handlePostStatus()}
              className="w-12 h-12 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shadow-xl active:scale-95 transition disabled:opacity-50 cursor-pointer shrink-0"
            >
              {statusPosting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
          <div className="h-5" />
        </div>
      </div>
    );
  }

  // =========================================================================
  // NEW CONTACT SCREEN
  // =========================================================================
  if (screen === 'new_contact') {
    const spec = COUNTRY_PHONE_LIST.find((c) => c.name === ncCountry) || COUNTRY_PHONE_LIST[127];
    const handleSaveContact = () => {
      const cleanLocal = normalizePhoneDigits(ncPhone).replace(/^0+/, '');
      const fullDigits = normalizePhoneDigits(`${spec.dialCode}${cleanLocal}`);
      if (!fullDigits || cleanLocal.length < 6) return;
      const savedName = `${ncFirst} ${ncLast}`.trim() || `${spec.dialCode} ${ncPhone}`;
      const next = saveWaContact(activePhone, {
        phoneDigits: fullDigits,
        displayPhone: ncFoundUser?.displayPhone || `${spec.dialCode} ${ncPhone.trim()}`,
        savedName,
        createdAt: getSimulatedTime(),
      });
      setContacts(next);
      setNcFirst('');
      setNcLast('');
      setNcPhone('');
      setScreen('new_chat');
    };

    return (
      <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none">
        <div className="pt-11 pb-3 px-4 flex items-center gap-4 border-b border-white/5 shrink-0">
          <button type="button" onClick={() => setScreen('new_chat')} className="p-1 text-zinc-200 cursor-pointer">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-[18px] font-semibold">New contact</h2>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
          <div className="flex items-center gap-4">
            <Users className="w-5 h-5 text-[#8696a0] shrink-0" />
            <input
              type="text"
              value={ncFirst}
              onChange={(e) => setNcFirst(e.target.value)}
              placeholder="First name"
              className="flex-1 bg-transparent border border-white/20 rounded-xl px-3.5 py-3 text-[15px] text-white focus:outline-none focus:border-[#25d366]"
            />
          </div>
          <div className="flex items-center gap-4 pl-9">
            <input
              type="text"
              value={ncLast}
              onChange={(e) => setNcLast(e.target.value)}
              placeholder="Last name"
              className="flex-1 bg-transparent border border-white/20 rounded-xl px-3.5 py-3 text-[15px] text-white focus:outline-none focus:border-[#25d366]"
            />
          </div>
          <div className="flex items-start gap-4">
            <Phone className="w-5 h-5 text-[#8696a0] shrink-0 mt-3.5" />
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2 border border-[#25d366] rounded-xl px-3 py-2.5">
                <button
                  type="button"
                  onClick={() => setNcCountryOpen(true)}
                  className="text-[14px] font-mono text-white flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <span>{spec.dialCode}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#8696a0]" />
                </button>
                <input
                  type="tel"
                  value={ncPhone}
                  onChange={(e) => setNcPhone(e.target.value)}
                  placeholder="Phone number"
                  className="flex-1 bg-transparent text-[15px] text-white focus:outline-none tabular-nums"
                />
              </div>
              {ncOnWa === 'checking' && <p className="text-[12px] text-[#8696a0]">Checking WhatsApp...</p>}
              {ncOnWa === 'yes' && ncFoundUser && (
                <p className="text-[12px] text-[#25d366]">
                  This phone number is on WhatsApp (~ {ncFoundUser.name}).
                </p>
              )}
              {ncOnWa === 'no' && (
                <p className="text-[12px] text-[#8696a0]">
                  This phone number is not on WhatsApp.{' '}
                  <span className="text-[#25d366] font-semibold">Invite to WhatsApp</span>
                </p>
              )}
            </div>
          </div>
        </div>
        <div className="px-5 pb-8 pt-3 shrink-0">
          <button
            type="button"
            onClick={handleSaveContact}
            disabled={normalizePhoneDigits(ncPhone).length < 6}
            className="w-full py-3 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-[15px] disabled:opacity-40 cursor-pointer"
          >
            Save
          </button>
        </div>
        {ncCountryOpen && (
          <div className="fixed inset-0 z-50 bg-[#0b141a] flex flex-col">
            <div className="pt-11 pb-3 px-4 bg-[#182229] flex items-center gap-3">
              <button type="button" onClick={() => setNcCountryOpen(false)} className="p-1 text-zinc-200 cursor-pointer">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold">Select country</span>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-white/5">
              {COUNTRY_PHONE_LIST.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setNcCountry(c.name);
                    setNcCountryOpen(false);
                  }}
                  className="w-full px-5 py-3 flex justify-between text-left hover:bg-white/5 cursor-pointer"
                >
                  <span className="text-sm">{c.name.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())}</span>
                  <span className="text-sm font-mono text-[#8696a0]">{c.dialCode}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // NEW CHAT / SEARCH SCREEN
  // =========================================================================
  if (screen === 'new_chat') {
    const searchDigits = normalizePhoneDigits(addChatSearch);
    const savedMatchList = contacts.filter((c) => {
      const q = addChatSearch.trim().toLowerCase();
      if (!q) return true;
      return c.savedName.toLowerCase().includes(q) || c.phoneDigits.includes(searchDigits || '___');
    });
    const isRemoteSaved =
      searchedRemoteUser && contacts.some((c) => c.phoneDigits === searchedRemoteUser.phoneDigits);

    return (
      <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none">
        <div className="pt-11 pb-3 px-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setAddChatSearch('');
              setScreen('main');
            }}
            className="p-2 text-zinc-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 bg-[#202c33] rounded-full px-4 py-2.5 flex items-center gap-2">
            <input
              type="text"
              value={addChatSearch}
              onChange={(e) => setAddChatSearch(e.target.value)}
              placeholder="Name or number"
              autoFocus
              className="flex-1 bg-transparent text-[14.5px] text-white placeholder:text-[#8696a0] focus:outline-none"
            />
            {addChatSearch && (
              <button type="button" onClick={() => setAddChatSearch('')} className="text-[#8696a0] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pb-8">
          {!addChatSearch.trim() && (
            <div className="px-4 py-2 space-y-1">
              <div className="flex items-center gap-4 py-2.5">
                <div className="w-10 h-10 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <span className="text-[15.5px] font-medium">New group</span>
              </div>
              <button
                type="button"
                onClick={() => setScreen('new_contact')}
                className="w-full flex items-center gap-4 py-2.5 text-left cursor-pointer hover:bg-white/5 rounded-xl px-1 -mx-1"
              >
                <div className="w-10 h-10 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <span className="text-[15.5px] font-medium">New contact</span>
              </button>
              <div className="flex items-center gap-4 py-2.5">
                <div className="w-10 h-10 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center">
                  <CalendarPlus className="w-5 h-5" />
                </div>
                <span className="text-[15.5px] font-medium">New event</span>
              </div>
            </div>
          )}

          {searchDigits.length >= 7 && !isRemoteSaved && (
            <div className="px-4 pt-2 pb-3">
              <p className="text-[12.5px] text-[#8696a0] mb-3">Not in your contacts</p>
              {searchChecking ? (
                <p className="text-xs text-[#8696a0] py-2">Searching WhatsApp...</p>
              ) : searchedRemoteUser ? (
                <div className="flex items-center justify-between gap-3 py-1.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <WaAvatar photoUrl={searchedRemoteUser.avatarDataUrl} label="" size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="text-[15.5px] font-medium text-white truncate">
                          {searchedRemoteUser.displayPhone}
                        </p>
                        {(searchedRemoteUser.isVerified || searchedRemoteUser.plusActive) && (
                          <VerifiedBadge className="w-4 h-4" />
                        )}
                      </div>
                      <p className="text-[13px] text-[#8696a0] truncate">~ {searchedRemoteUser.name}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openChatWith(searchedRemoteUser.phoneDigits, searchedRemoteUser)}
                    className="px-4 py-1.5 rounded-full bg-[#25d366] text-[#0b141a] text-[13.5px] font-bold shrink-0 cursor-pointer"
                  >
                    Chat
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 py-1.5">
                  <WaAvatar label="" size="md" />
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium text-white truncate">{addChatSearch.trim()}</p>
                    <p className="text-[12px] text-[#8696a0]">Not on WhatsApp yet</p>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setNcPhone(addChatSearch.trim());
                  setScreen('new_contact');
                }}
                className="mt-4 flex items-center gap-4 text-[#e9edef] text-[14.5px] py-2 cursor-pointer"
              >
                <UserPlus className="w-5 h-5 text-[#8696a0]" />
                <span>New contact</span>
              </button>
            </div>
          )}

          <div className="px-4 pt-3">
            <p className="text-[12.5px] font-semibold text-[#8696a0] mb-2">Contacts on WhatsApp</p>
            {!addChatSearch.trim() && (
              <button
                type="button"
                onClick={() => openChatWith(activePhone, me)}
                className="w-full flex items-center gap-3.5 py-2.5 text-left hover:bg-white/5 rounded-xl px-1 -mx-1 cursor-pointer"
              >
                <WaAvatar photoUrl={me?.avatarDataUrl} label={me?.name} size="md" />
                <div>
                  <div className="flex items-center gap-1">
                    <p className="text-[15.5px] font-semibold text-white">{me?.name || 'You'} (You)</p>
                    {isPlusActive && <VerifiedBadge className="w-4 h-4" />}
                  </div>
                  <p className="text-[12.5px] text-[#8696a0]">Message yourself</p>
                </div>
              </button>
            )}
            {savedMatchList.map((c) => {
              const info = getContactDisplay(c.phoneDigits);
              return (
                <button
                  key={c.phoneDigits}
                  type="button"
                  onClick={() => openChatWith(c.phoneDigits)}
                  className="w-full flex items-center gap-3.5 py-2.5 text-left hover:bg-white/5 rounded-xl px-1 -mx-1 cursor-pointer"
                >
                  <WaAvatar photoUrl={info.avatar} label={c.savedName} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="text-[15.5px] font-semibold text-white truncate">{c.savedName}</p>
                      {info.isVerified && <VerifiedBadge className="w-4 h-4" />}
                    </div>
                    <p className="text-[12.5px] text-[#8696a0] truncate">{c.displayPhone}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE CHAT CONVERSATION
  // (Photos, Files, Voice Notes, Contact Cards, Selection Bar, Delete, Edit,
  //  Reply, Slide-Right-to-Reply, Forward, Online Heartbeat, Blue Ticks)
  // =========================================================================
  if (screen === 'chat' && peerPhoneDigits) {
    const info = getContactDisplay(peerPhoneDigits);
    const isSelf = peerPhoneDigits === activePhone;
    const chatId = buildWaChatId(activePhone, peerPhoneDigits);
    const canSeePresence =
      !isSelf &&
      me?.showOnlineStatus !== false &&
      (peerUser?.showOnlineStatus ?? true) !== false;
    const peerOnlineNow = isUserActuallyOnline(peerUser, presenceNowUtc);
    const presenceText = isSelf
      ? 'Message yourself'
      : canSeePresence
        ? peerOnlineNow
          ? 'online'
          : formatLastSeen(peerUser?.lastSeenAt)
        : !info.isSaved
          ? info.subtitle
          : '';

    const visibleMessages = messages.filter(
      (m) => !(Array.isArray(m.deletedFor) && m.deletedFor.includes(activePhone))
    );

    const handleSend = async () => {
      const txt = composerText.trim();
      if (!txt) return;
      setComposerText('');
      setShowEmojiPicker(false);
      setChatError(null);

      if (editingMsg) {
        const target = editingMsg;
        setEditingMsg(null);
        const res = await editWaMessage(target.id, chatId, txt);
        if (!res.ok && res.error) setChatError(res.error);
        return;
      }

      const replySnap = replyingToMsg
        ? {
            messageId: replyingToMsg.id,
            senderPhone: replyingToMsg.senderPhone,
            text:
              replyingToMsg.text ||
              (replyingToMsg.mediaType === 'audio'
                ? 'Voice message'
                : replyingToMsg.mediaType === 'image'
                  ? 'Photo'
                  : replyingToMsg.mediaType === 'file'
                    ? replyingToMsg.mediaName || 'Document'
                    : replyingToMsg.contactCard
                      ? `Contact: ${replyingToMsg.contactCard.displayName}`
                      : 'Message'),
            mediaType: replyingToMsg.mediaType,
          }
        : undefined;
      setReplyingToMsg(null);

      const res = await sendWaMessage({
        senderPhone: activePhone,
        recipientPhone: peerPhoneDigits,
        text: txt,
        replyToMessage: replySnap,
      });
      if (!res.ok && res.error) setChatError(res.error);
    };

    const handleSendPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      setChatError(null);
      setSendingMedia(true);
      try {
        const dataUrl = await compressImageFileToDataUrl(f, 720, 0.72);
        const res = await sendWaMessage({
          senderPhone: activePhone,
          recipientPhone: peerPhoneDigits,
          text: composerText.trim(),
          mediaType: 'image',
          mediaDataUrl: dataUrl,
          mediaName: f.name || 'photo.jpg',
          mediaMime: 'image/jpeg',
        });
        setComposerText('');
        if (!res.ok && res.error) setChatError(res.error);
      } catch {
        setChatError('Could not process that photo.');
      } finally {
        setSendingMedia(false);
      }
    };

    const handleSendFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      setChatError(null);
      if (f.size > MAX_FILE_BYTES) {
        setChatError('File too large. Please pick a file under 550 KB.');
        return;
      }
      setSendingMedia(true);
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('File read error'));
          reader.readAsDataURL(f);
        });
        const res = await sendWaMessage({
          senderPhone: activePhone,
          recipientPhone: peerPhoneDigits,
          text: composerText.trim(),
          mediaType: 'file',
          mediaDataUrl: dataUrl,
          mediaName: f.name,
          mediaMime: f.type || 'application/octet-stream',
          mediaSize: f.size,
        });
        setComposerText('');
        if (!res.ok && res.error) setChatError(res.error);
      } catch {
        setChatError('Could not attach that file.');
      } finally {
        setSendingMedia(false);
      }
    };

    const canEditSelected =
      selectedMsg &&
      !selectedMsg.deletedForEveryone &&
      selectedMsg.senderPhone === activePhone &&
      !selectedMsg.mediaType &&
      !selectedMsg.contactCard &&
      Boolean(selectedMsg.text);

    const canDeleteForEveryone = (m: WhatsappMessage) =>
      m.senderPhone === activePhone && !m.deletedForEveryone && m.status !== 'read';

    const handleMsgPointerDown = (e: React.PointerEvent, m: WhatsappMessage) => {
      if (m.deletedForEveryone) return;
      swipeStartRef.current = { msgId: m.id, x: e.clientX, y: e.clientY };
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = setTimeout(() => {
        setSelectedMsg(m);
        setMsgMenuOpen(false);
        swipeStartRef.current = null;
        setSwipeState(null);
      }, 420);
    };

    const handleMsgPointerMove = (e: React.PointerEvent, m: WhatsappMessage) => {
      const start = swipeStartRef.current;
      if (!start || start.msgId !== m.id) return;
      const dx = e.clientX - start.x;
      const dy = Math.abs(e.clientY - start.y);
      if (dy > 14 || Math.abs(dx) > 10) {
        if (longPressTimerRef.current) {
          clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
      }
      if (dx > 8 && dy < 36) {
        setSwipeState({ msgId: m.id, dx: Math.min(64, dx) });
      }
    };

    const handleMsgPointerUp = (m: WhatsappMessage) => {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      if (swipeState && swipeState.msgId === m.id && swipeState.dx >= 42) {
        setReplyingToMsg(m);
        setEditingMsg(null);
      }
      swipeStartRef.current = null;
      setSwipeState(null);
    };

    return (
      <div className="h-full w-full bg-[#0b141a] text-white flex flex-col select-none relative">
        <input ref={chatPhotoInputRef} type="file" accept="image/*" className="hidden" onChange={handleSendPhoto} />
        <input ref={chatFileInputRef} type="file" className="hidden" onChange={handleSendFile} />

        {/* Header: Normal OR Selection Action Bar (matches Screenshots 155321 & 155331) */}
        {selectedMsg ? (
          <div className="pt-11 pb-2.5 px-3 bg-[#1f2c34] flex items-center justify-between gap-2 shrink-0 border-b border-white/10 relative z-20">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedMsg(null);
                  setMsgMenuOpen(false);
                }}
                className="p-1 text-zinc-200 cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="text-[17px] font-semibold">1</span>
            </div>
            <div className="flex items-center gap-4 pr-1 text-zinc-100">
              <button
                type="button"
                onClick={() => {
                  setReplyingToMsg(selectedMsg);
                  setEditingMsg(null);
                  setSelectedMsg(null);
                }}
                className="p-1 hover:text-[#25d366] cursor-pointer"
                title="Reply"
              >
                <Reply className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteDialogMsg(selectedMsg);
                  setMsgMenuOpen(false);
                }}
                className="p-1 hover:text-rose-400 cursor-pointer"
                title="Delete"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSendToMode({ kind: 'forward', message: selectedMsg });
                  setScreen('send_to');
                }}
                className="p-1 hover:text-[#25d366] cursor-pointer"
                title="Forward"
              >
                <Forward className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setMsgMenuOpen((v) => !v)}
                className="p-1 hover:text-white cursor-pointer"
                title="More"
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>

            {msgMenuOpen && (
              <div className="absolute right-3 top-20 z-30 bg-[#1f2c34] border border-white/10 rounded-xl shadow-2xl w-44 overflow-hidden">
                {canEditSelected && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMsg(selectedMsg);
                      setReplyingToMsg(null);
                      setComposerText(selectedMsg.text);
                      setSelectedMsg(null);
                      setMsgMenuOpen(false);
                    }}
                    className="w-full px-4 py-3 text-left text-sm hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" /> Edit
                  </button>
                )}
                {selectedMsg.text && (
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(selectedMsg.text).catch(() => {});
                      setSelectedMsg(null);
                      setMsgMenuOpen(false);
                    }}
                    className="w-full px-4 py-3 text-left text-sm hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" /> Copy
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="pt-11 pb-2.5 px-3 bg-[#1f2c34] flex items-center justify-between gap-2 shrink-0 border-b border-white/5">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  setPeerPhoneDigits(null);
                  setShowEmojiPicker(false);
                  setScreen('main');
                }}
                className="p-1 text-zinc-200 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setContactMenuOpen(false);
                  setScreen('contact_info');
                }}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                <WaAvatar photoUrl={peerUser?.avatarDataUrl || info.avatar} label={info.rawName} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="text-[15px] font-semibold text-white truncate">{info.title}</p>
                    {info.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                  </div>
                  {presenceText && (
                    <p
                      className={`text-[11px] truncate ${
                        presenceText === 'online' ? 'text-[#25d366] font-medium' : 'text-[#8696a0]'
                      }`}
                    >
                      {presenceText}
                    </p>
                  )}
                </div>
              </button>
            </div>
            <div className="flex items-center gap-4 pr-2 text-zinc-200 shrink-0">
              <Video className="w-5 h-5" />
              <Phone className="w-4.5 h-4.5" />
              <button
                type="button"
                onClick={() => {
                  setContactMenuOpen(false);
                  setScreen('contact_info');
                }}
                className="cursor-pointer"
              >
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Messages */}
        <div
          className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.03) 0%, transparent 45%), #0b141a',
          }}
        >
          {visibleMessages.length === 0 ? (
            <div className="text-center text-[11.5px] text-[#8696a0] bg-[#182229]/90 px-4 py-2 rounded-xl max-w-[240px] mx-auto mt-10">
              Messages are synced privately with your WhatsApp cloud account.
            </div>
          ) : (
            visibleMessages.map((m) => {
              const isMine = m.senderPhone === activePhone;
              const isRead = m.status === 'read';
              const isSelected = selectedMsg?.id === m.id;
              const swipeDx = swipeState?.msgId === m.id ? swipeState.dx : 0;

              return (
                <div
                  key={m.id}
                  onPointerDown={(e) => handleMsgPointerDown(e, m)}
                  onPointerMove={(e) => handleMsgPointerMove(e, m)}
                  onPointerUp={() => handleMsgPointerUp(m)}
                  onPointerCancel={() => handleMsgPointerUp(m)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (!m.deletedForEveryone) {
                      setSelectedMsg(m);
                      setMsgMenuOpen(false);
                    }
                  }}
                  onClick={() => {
                    if (selectedMsg && !m.deletedForEveryone) {
                      setSelectedMsg(isSelected ? null : m);
                      setMsgMenuOpen(false);
                    }
                  }}
                  className={`flex relative items-center ${isMine ? 'justify-end' : 'justify-start'} ${
                    isSelected ? 'bg-[#25d366]/15 -mx-3.5 px-3.5 py-0.5' : ''
                  }`}
                >
                  {swipeDx > 16 && (
                    <div className="absolute left-2 w-7 h-7 rounded-full bg-[#202c33] text-[#25d366] flex items-center justify-center">
                      <Reply className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`max-w-[82%] rounded-2xl px-2.5 py-2 text-[14px] shadow-sm transition-transform duration-75 ${
                      isMine ? 'rounded-tr-sm' : 'rounded-tl-sm'
                    }`}
                    style={{
                      transform: swipeDx > 0 ? `translateX(${swipeDx}px)` : undefined,
                      backgroundColor: m.deletedForEveryone
                        ? isMine
                          ? '#1f3630'
                          : '#1b242a'
                        : isMine
                          ? bubbleTheme.sentBg
                          : bubbleTheme.receivedBg,
                      color: isMine ? bubbleTheme.sentText : bubbleTheme.receivedText,
                    }}
                  >
                    {m.deletedForEveryone ? (
                      <p className="italic text-[13px] text-white/60 flex items-center gap-1.5 px-1">
                        <Ban className="w-3.5 h-3.5 shrink-0" />
                        {isMine ? 'You deleted this message' : 'This message was deleted'}
                      </p>
                    ) : (
                      <>
                        {/* Forwarded label (ONLY when forwarded from another user!) */}
                        {m.isForwarded && (
                          <p className="text-[11px] italic text-white/70 flex items-center gap-1 px-1 mb-0.5">
                            <Forward className="w-3 h-3" /> Forwarded
                          </p>
                        )}

                        {/* Quoted Message Reply Preview */}
                        {m.replyToMessage && (
                          <div className="mb-1.5 rounded-lg bg-black/25 border-l-[3px] border-[#25d366] px-2.5 py-1.5">
                            <p className="text-[11px] font-bold text-[#25d366] truncate">
                              {m.replyToMessage.senderPhone === activePhone
                                ? 'You'
                                : getContactDisplay(m.replyToMessage.senderPhone).title}
                            </p>
                            <p className="text-[11.5px] text-white/80 truncate">{m.replyToMessage.text}</p>
                          </div>
                        )}

                        {/* Quoted Status Reply Preview */}
                        {m.replyToStatus && (
                          <div className="mb-1.5 rounded-lg bg-black/25 border-l-[3px] border-[#25d366] px-2.5 py-1.5 flex items-center justify-between gap-2.5 overflow-hidden">
                            <div className="min-w-0">
                              <p className="text-[11px] font-bold text-[#25d366] truncate">
                                {m.replyToStatus.ownerPhone === activePhone
                                  ? 'You'
                                  : getContactDisplay(m.replyToStatus.ownerPhone).title}{' '}
                                • Status
                              </p>
                              <p className="text-[11.5px] text-white/80 truncate">
                                {m.replyToStatus.type === 'image'
                                  ? m.replyToStatus.text || 'Photo'
                                  : m.replyToStatus.text || 'Status'}
                              </p>
                            </div>
                            {m.replyToStatus.type === 'image' && m.replyToStatus.mediaDataUrl ? (
                              <img
                                src={m.replyToStatus.mediaDataUrl}
                                alt="Status quote"
                                className="w-10 h-10 rounded object-cover shrink-0"
                              />
                            ) : (
                              <div
                                className="w-10 h-10 rounded shrink-0 flex items-center justify-center text-[8px] font-bold text-white p-1 text-center overflow-hidden leading-tight"
                                style={{ backgroundColor: m.replyToStatus.bgColor || '#0f766e' }}
                              >
                                {(m.replyToStatus.text || '').slice(0, 14)}
                              </div>
                            )}
                          </div>
                        )}

                        {/* Shared Contact Card (matches IMG-20261225-WA0064 & WA0065!) */}
                        {m.contactCard && (
                          <div className="min-w-[205px] -mx-0.5 mb-0.5">
                            <div className="flex items-center gap-3 px-2 py-2">
                              <WaAvatar
                                photoUrl={m.contactCard.avatarDataUrl}
                                label={m.contactCard.displayName}
                                size="md"
                              />
                              <div className="min-w-0">
                                <p className="text-[14.5px] font-semibold text-white truncate">
                                  {m.contactCard.displayName}
                                </p>
                                <p className="text-[11px] text-white/65 font-mono truncate">
                                  {m.contactCard.displayPhone}
                                </p>
                              </div>
                            </div>
                            <div className="border-t border-white/15 pt-2 mt-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void openChatWith(m.contactCard!.phoneDigits);
                                }}
                                className="w-full py-1 text-center text-[13.5px] font-bold text-white hover:text-[#25d366] cursor-pointer"
                              >
                                Message
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Voice Note */}
                        {m.mediaType === 'audio' && m.mediaDataUrl && (
                          <VoiceNotePlayer
                            src={m.mediaDataUrl}
                            durationSec={m.audioDurationSec}
                            isMine={isMine}
                          />
                        )}

                        {/* Photo Attachment */}
                        {m.mediaType === 'image' && m.mediaDataUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setImageLightboxUrl(m.mediaDataUrl || null);
                            }}
                            className="block mb-1 rounded-xl overflow-hidden cursor-pointer"
                          >
                            <img
                              src={m.mediaDataUrl}
                              alt={m.mediaName || 'Photo'}
                              className="max-h-[240px] w-full object-cover rounded-xl"
                            />
                          </button>
                        )}

                        {/* File Attachment */}
                        {m.mediaType === 'file' && m.mediaDataUrl && (
                          <div className="mb-1 rounded-xl bg-black/25 px-3 py-2.5 flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-[#25d366]/20 text-[#25d366] flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[12.5px] font-semibold truncate">{m.mediaName || 'Document'}</p>
                              <p className="text-[10.5px] text-white/60">{formatFileSize(m.mediaSize)}</p>
                            </div>
                            <a
                              href={m.mediaDataUrl}
                              download={m.mediaName || 'file'}
                              onClick={(e) => e.stopPropagation()}
                              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white shrink-0"
                              title="Download file"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          </div>
                        )}

                        {m.text && <p className="whitespace-pre-wrap break-words leading-snug px-1">{m.text}</p>}

                        <div className="flex items-center justify-end gap-1 mt-0.5 px-1">
                          {m.editedAt && <span className="text-[10px] italic text-white/55">Edited</span>}
                          <span className="text-[10px] text-white/65 tabular-nums">
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMine && (
                            <CheckCheck
                              className={`w-3.5 h-3.5 ${isRead ? 'text-[#53bdeb]' : 'text-[#8696a0]'}`}
                            />
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Inline error feedback */}
        {chatError && (
          <div className="mx-4 mb-1 px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-[11.5px] text-rose-200 flex items-center justify-between gap-2">
            <span>{chatError}</span>
            <button type="button" onClick={() => setChatError(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Reply / Edit Banner */}
        {(replyingToMsg || editingMsg) && (
          <div className="mx-4 mb-1 px-3 py-2 rounded-xl bg-[#1f2c34] border-l-4 border-[#25d366] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#25d366]">
                {editingMsg
                  ? 'Editing message'
                  : replyingToMsg?.senderPhone === activePhone
                    ? 'Replying to You'
                    : `Replying to ${getContactDisplay(replyingToMsg!.senderPhone).title}`}
              </p>
              <p className="text-[12px] text-white/80 truncate">
                {editingMsg
                  ? editingMsg.text
                  : replyingToMsg?.text ||
                    (replyingToMsg?.mediaType === 'audio' ? 'Voice message' : 'Attachment')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReplyingToMsg(null);
                setEditingMsg(null);
                if (editingMsg) setComposerText('');
              }}
              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Emoji Picker Panel */}
        {showEmojiPicker && (
          <div className="mx-3 mb-1.5 p-2.5 rounded-2xl bg-[#1f2c34] border border-white/10 shadow-xl grid grid-cols-8 gap-1.5 max-h-[168px] overflow-y-auto shrink-0">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setComposerText((prev) => `${prev}${em}`)}
                className="text-[20px] h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer active:scale-90 transition"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {/* Input bar OR Active Voice Note Recorder */}
        {isRecordingVoice ? (
          <div className="px-4 pb-7 pt-2 flex items-center gap-2 shrink-0 bg-[#0b141a]">
            <div className="flex-1 bg-[#202c33] rounded-full px-4 py-2.5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => stopVoiceRecording(true)}
                className="text-rose-400 hover:text-rose-300 cursor-pointer"
                title="Cancel"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                <span className="text-[14.5px] font-mono text-white tabular-nums">
                  {formatDurationSec(voiceRecSeconds)}
                </span>
              </div>
              <span className="text-[11px] text-[#8696a0]">Recording...</span>
            </div>
            <button
              type="button"
              onClick={() => stopVoiceRecording(false)}
              className="w-11 h-11 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition"
              title="Send voice note"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <div className="px-4 pb-7 pt-2 flex items-center gap-2 shrink-0 bg-[#0b141a]">
            <div className="flex-1 bg-[#202c33] rounded-full px-3.5 py-2 flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setShowEmojiPicker((v) => !v)}
                className={`shrink-0 cursor-pointer transition ${
                  showEmojiPicker ? 'text-[#25d366]' : 'text-[#8696a0] hover:text-white'
                }`}
                title="Emoji"
              >
                <Smile className="w-5 h-5" />
              </button>
              <input
                type="text"
                value={composerText}
                onChange={(e) => setComposerText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSend();
                }}
                placeholder={sendingMedia ? 'Sending...' : 'Message'}
                className="flex-1 bg-transparent text-[14.5px] text-white placeholder:text-[#8696a0] focus:outline-none min-w-0"
              />
              {!editingMsg && (
                <>
                  <button
                    type="button"
                    disabled={sendingMedia}
                    onClick={() => chatFileInputRef.current?.click()}
                    className="text-[#8696a0] hover:text-white shrink-0 cursor-pointer"
                    title="Attach file"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    disabled={sendingMedia}
                    onClick={() => chatPhotoInputRef.current?.click()}
                    className="text-[#8696a0] hover:text-white shrink-0 cursor-pointer"
                    title="Send photo"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
            {composerText.trim() || editingMsg ? (
              <button
                type="button"
                onClick={() => void handleSend()}
                className="w-11 h-11 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition"
              >
                {editingMsg ? <Check className="w-5 h-5 stroke-[2.5]" /> : <Send className="w-5 h-5" />}
              </button>
            ) : (
              <button
                type="button"
                disabled={sendingMedia}
                onClick={() => void startVoiceRecording()}
                className="w-11 h-11 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition"
                title="Record voice note"
              >
                <Mic className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Delete Message Confirmation Dialog (matches Screenshot_20261225-155740.png!) */}
        {deleteDialogMsg && (
          <div className="absolute inset-0 z-50 bg-black/70 flex items-center justify-center p-5">
            <div className="bg-[#1f2c34] rounded-3xl p-6 w-full max-w-[300px] shadow-2xl border border-white/10">
              <p className="text-[15.5px] text-zinc-200 mb-6">Delete message?</p>
              <div className="flex flex-col items-end gap-4">
                {canDeleteForEveryone(deleteDialogMsg) && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteWaMessageForEveryone(deleteDialogMsg.id, chatId);
                      setDeleteDialogMsg(null);
                      setSelectedMsg(null);
                    }}
                    className="text-[14.5px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    Delete for everyone
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await deleteWaMessageForMe(deleteDialogMsg.id, activePhone);
                    setDeleteDialogMsg(null);
                    setSelectedMsg(null);
                  }}
                  className="text-[14.5px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  Delete for me
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteDialogMsg(null)}
                  className="text-[14.5px] font-semibold text-[#25d366] hover:text-[#20c25d] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Fullscreen Image Lightbox */}
        {imageLightboxUrl && (
          <div className="absolute inset-0 z-50 bg-black/95 flex flex-col justify-between p-4">
            <div className="pt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setImageLightboxUrl(null)}
                className="p-2 rounded-full bg-white/10 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <a
                href={imageLightboxUrl}
                download="whatsapp_photo.jpg"
                className="p-2 rounded-full bg-white/10 text-white"
                title="Download photo"
              >
                <Download className="w-5 h-5" />
              </a>
            </div>
            <div className="flex-1 flex items-center justify-center overflow-hidden">
              <img src={imageLightboxUrl} alt="Full view" className="max-h-full max-w-full object-contain rounded-lg" />
            </div>
            <div className="h-6" />
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SETTINGS SCREEN (25k/day Plus Subscription, Renew Button, 20 Custom Icons)
  // =========================================================================
  if (screen === 'settings' || tab === 'tools') {
    const showOnline = me?.showOnlineStatus !== false;
    const readReceipts = me?.readReceiptsEnabled !== false;

    const handleSaveProfile = async () => {
      if (!me) return;
      const res = await registerOrUpdateWaUser({
        phoneDigits: me.phoneDigits,
        displayPhone: me.displayPhone,
        name: editName.trim() || me.name,
        avatarDataUrl: me.avatarDataUrl,
      });
      if (res.ok) {
        setSettingsMsg('Profile updated.');
        setTimeout(() => setSettingsMsg(null), 2000);
      }
    };

    const handleSettingsPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (!f || !me) return;
      try {
        const dataUrl = await compressImageFileToDataUrl(f, 320, 0.72);
        await registerOrUpdateWaUser({
          phoneDigits: me.phoneDigits,
          displayPhone: me.displayPhone,
          name: me.name,
          avatarDataUrl: dataUrl,
        });
      } catch {
        // ignore
      }
    };

    const handleBuyOrRenewPlus = async () => {
      if (!activePhone) return;
      setPlusProcessing(true);
      setSettingsErr(null);
      const isRenewal = plusState === 'grace' || plusState === 'expired' || plusState === 'active';
      const res = await purchaseWaPlusSubscription(activePhone, me?.name, isRenewal);
      setPlusProcessing(false);
      setPlusConfirmOpen(false);
      if (res.ok) {
        setPlusState('active');
        setSettingsMsg(
          isRenewal
            ? 'WhatsApp Plus renewed for 24 hours!'
            : 'WhatsApp Plus activated! Verified badge & 20 icons unlocked.'
        );
        setTimeout(() => setSettingsMsg(null), 3500);
      } else {
        setSettingsErr(res.error || 'Could not process WhatsApp Plus payment.');
      }
    };

    const plusSubtitle =
      plusState === 'active'
        ? `Active • Renews ${plusMeta ? new Date(plusMeta.expiresAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'tomorrow'}`
        : plusState === 'grace'
          ? `2h grace extension • Ends ${plusMeta ? new Date(plusMeta.graceEndsAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'soon'}`
          : plusState === 'expired'
            ? 'Expired • Resubscribe to restore badge & icons'
            : `₦${WA_PLUS_PRICE_NGN.toLocaleString()}/day • Blue badge & 20 custom icons`;

    return (
      <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none relative">
        <div className="pt-11 pb-3 px-4 flex items-center gap-3 border-b border-white/5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setScreen('main');
              setTab('chats');
            }}
            className="p-1 cursor-pointer text-zinc-200"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-[19px] font-semibold">Settings</h2>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5 pb-10">
          <div className="flex flex-col items-center">
            <input ref={settingsAvatarRef} type="file" accept="image/*" className="hidden" onChange={handleSettingsPhoto} />
            <button type="button" onClick={() => settingsAvatarRef.current?.click()} className="relative cursor-pointer">
              <WaAvatar photoUrl={me?.avatarDataUrl} label={me?.name} size="xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
            </button>
            <div className="mt-3 flex items-center gap-1.5">
              <span className="text-[16px] font-bold text-white">{me?.name || 'WhatsApp User'}</span>
              {isPlusActive && <VerifiedBadge className="w-4.5 h-4.5" />}
            </div>
            <p className="text-xs font-mono text-[#00a884]">{me?.displayPhone}</p>
          </div>

          <div className="bg-[#182229] rounded-2xl p-4 space-y-2.5 border border-white/5">
            <label className="text-xs text-[#8696a0] font-semibold">Display Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full bg-[#202c33] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none border border-white/10 focus:border-[#25d366]"
            />
            <button
              type="button"
              onClick={() => void handleSaveProfile()}
              className="w-full py-2 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-sm cursor-pointer"
            >
              Save Profile
            </button>
            {settingsMsg && (
              <p className="text-xs text-[#25d366] text-center flex items-center justify-center gap-1">
                <Check className="w-3.5 h-3.5" /> {settingsMsg}
              </p>
            )}
            {settingsErr && <p className="text-xs text-rose-300 text-center">{settingsErr}</p>}
          </div>

          {/* Privacy Settings */}
          <div className="bg-[#182229] rounded-2xl p-4 space-y-3.5 border border-white/5">
            <div className="flex items-center gap-2 text-[#e9edef] text-sm font-semibold">
              <Shield className="w-4 h-4 text-[#25d366]" />
              <span>Privacy</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-medium text-white">Last seen &amp; online</p>
                <p className="text-[11px] text-[#8696a0]">Show when you are active in WhatsApp</p>
              </div>
              <button
                type="button"
                onClick={() => void updateWaPrivacy(activePhone, { showOnlineStatus: !showOnline })}
                className={`w-11 h-6 rounded-full p-0.5 transition cursor-pointer shrink-0 ${
                  showOnline ? 'bg-[#25d366]' : 'bg-[#374248]'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${showOnline ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1 border-t border-white/5">
              <div>
                <p className="text-[13.5px] font-medium text-white">Read receipts</p>
                <p className="text-[11px] text-[#8696a0]">Turn blue ticks on or off in chats</p>
              </div>
              <button
                type="button"
                onClick={() => void updateWaPrivacy(activePhone, { readReceiptsEnabled: !readReceipts })}
                className={`w-11 h-6 rounded-full p-0.5 transition cursor-pointer shrink-0 ${
                  readReceipts ? 'bg-[#25d366]' : 'bg-[#374248]'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform ${readReceipts ? 'translate-x-5' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>

          {/* Chat Bubble Color */}
          <div className="bg-[#182229] rounded-2xl p-4 space-y-3 border border-white/5">
            <div className="flex items-center gap-2 text-[#e9edef] text-sm font-semibold">
              <Palette className="w-4 h-4 text-[#25d366]" />
              <span>Chat Bubble Theme</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {WA_BUBBLE_THEMES.map((th) => {
                const active = selectedBubbleId === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      setSelectedWaBubbleId(th.id);
                      setSelectedBubbleId(th.id);
                    }}
                    className={`p-2 rounded-xl border text-center flex flex-col items-center gap-1.5 cursor-pointer transition ${
                      active ? 'border-[#25d366] bg-[#25d366]/10' : 'border-white/10 bg-[#202c33]/60 hover:bg-[#202c33]'
                    }`}
                  >
                    <span className="w-7 h-5 rounded-lg rounded-tr-sm shadow-sm block" style={{ backgroundColor: th.sentBg }} />
                    <span className="text-[9.5px] font-medium text-zinc-200 truncate w-full">{th.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* WhatsApp Plus Subscription (₦25,000/day) */}
          <div
            className={`rounded-2xl p-4 border space-y-3 ${
              plusState === 'grace'
                ? 'bg-gradient-to-br from-amber-950/60 via-[#1b1f26] to-[#0f172a] border-amber-400/50'
                : 'bg-gradient-to-br from-[#102b24] via-[#16222a] to-[#0f172a] border-[#25d366]/30'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Crown className={`w-5 h-5 shrink-0 ${plusState === 'grace' ? 'text-amber-300' : 'text-amber-400'}`} />
              <div className="min-w-0">
                <p className="text-[14.5px] font-bold text-white flex items-center gap-1">
                  WhatsApp Plus
                  {isPlusActive && <VerifiedBadge className="w-4 h-4" />}
                </p>
                <p className={`text-[11px] ${plusState === 'grace' ? 'text-amber-200' : 'text-[#8696a0]'}`}>
                  {plusSubtitle}
                </p>
              </div>
            </div>

            {plusState === 'grace' ? (
              <button
                type="button"
                onClick={() => {
                  setSettingsErr(null);
                  setPlusConfirmOpen(true);
                }}
                className="w-full py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-[#0b141a] font-bold text-sm cursor-pointer active:scale-[0.98] transition"
              >
                Renew Now — ₦{WA_PLUS_PRICE_NGN.toLocaleString()}/day
              </button>
            ) : !isPlusActive ? (
              <button
                type="button"
                onClick={() => {
                  setSettingsErr(null);
                  setPlusConfirmOpen(true);
                }}
                className="w-full py-2.5 rounded-full bg-[#25d366] hover:bg-[#20c25d] text-[#0b141a] font-bold text-sm cursor-pointer active:scale-[0.98] transition"
              >
                {plusState === 'expired'
                  ? `Renew — ₦${WA_PLUS_PRICE_NGN.toLocaleString()}/day`
                  : `Subscribe — ₦${WA_PLUS_PRICE_NGN.toLocaleString()}/day`}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSettingsErr(null);
                  setPlusConfirmOpen(true);
                }}
                className="w-full py-2 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-xs cursor-pointer"
              >
                Extend / Renew (+24h) — ₦{WA_PLUS_PRICE_NGN.toLocaleString()}
              </button>
            )}
          </div>

          {/* 20 Custom App Icons — ONLY visible while subscribed / grace */}
          {isPlusActive && (
            <div className="bg-[#182229] rounded-2xl p-4 space-y-3 border border-[#25d366]/25">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-white">App Icon (20 Designs)</p>
                <span className="text-[10.5px] font-bold text-[#25d366]">PLUS</span>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {WA_CUSTOM_ICONS.map((ic) => {
                  const selected = selectedIconId === ic.id;
                  return (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => {
                        void saveWaCustomIconToCloud(activePhone, ic.id);
                        setSelectedIconId(ic.id);
                      }}
                      className={`p-1.5 rounded-xl flex flex-col items-center gap-1 cursor-pointer border transition ${
                        selected ? 'border-[#25d366] bg-[#25d366]/10' : 'border-transparent hover:bg-white/5'
                      }`}
                    >
                      <div
                        className="w-11 h-11 rounded-[13px] flex items-center justify-center relative overflow-hidden shadow-md"
                        style={{
                          background: ic.bg,
                          border: ic.border || undefined,
                          boxShadow: ic.ringColor ? `inset 0 0 0 2px ${ic.ringColor}` : undefined,
                        }}
                      >
                        {ic.glow && <div className="absolute inset-0 pointer-events-none" style={{ background: ic.glow }} />}
                        <svg viewBox="0 0 36 36" className="w-6.5 h-6.5 relative z-10" fill="none">
                          <path
                            d="M18 4C10.268 4 4 10.02 4 17.445C4 20.14 4.828 22.65 6.245 24.75L4.55 31L11.02 29.34C13.09 30.52 15.48 31.19 18 31.19C25.732 31.19 32 25.17 32 17.745C32 10.32 25.732 4 18 4Z"
                            stroke={ic.glyphColor}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M14.1 12.6C13.7 12.6 13.1 12.8 12.7 13.3C12.3 13.8 11.4 14.6 11.4 16.4C11.4 18.2 12.7 19.9 12.9 20.2C13.1 20.5 15.4 24.1 19.1 25.6C21.8 26.7 22.6 26.5 23.3 26.3C24 26.1 25.1 25.4 25.4 24.5C25.7 23.7 25.7 23 25.6 22.8C25.5 22.6 25.1 22.4 24.5 22.1C23.9 21.8 22.1 20.9 21.7 20.8C21.4 20.6 21.1 20.6 20.8 21C20.5 21.4 19.9 22.1 19.7 22.3C19.5 22.5 19.2 22.6 18.8 22.4C18.4 22.2 17.1 21.7 15.6 20.4C14.5 19.4 13.8 18.2 13.6 17.8C13.4 17.4 13.6 17.2 13.8 17C14 16.8 14.3 16.4 14.5 16.1C14.7 15.8 14.8 15.6 14.9 15.3C15 15 14.9 14.7 14.8 14.5C14.7 14.3 14.4 12.6 14.1 12.6Z"
                            fill={ic.glyphColor}
                          />
                        </svg>
                        {ic.accentDot && (
                          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ic.accentDot }} />
                        )}
                      </div>
                      <span className="text-[9px] text-zinc-300 truncate w-full text-center">{ic.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              void setWaPresence(activePhone, false);
              resetWaIconToClassic();
              setSelectedIconId('classic');
              setActiveWaPhone(null);
              setScreen('main');
              setTab('chats');
            }}
            className="w-full py-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Log out of WhatsApp
          </button>

          <button
            type="button"
            onClick={() => {
              setDeleteAccountErr(null);
              setDeleteAccountOpen(true);
            }}
            className="w-full py-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Delete my account
          </button>
        </div>

        {/* Delete Account Confirmation Modal */}
        {deleteAccountOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#182229] border border-rose-500/30 rounded-3xl p-5 w-full max-w-[320px] space-y-4 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/20 text-rose-300 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-white">Delete Account?</h3>
                  <p className="text-xs text-[#8696a0]">Clears your profile from cloud</p>
                </div>
              </div>
              <p className="text-xs text-zinc-300 leading-relaxed">
                This will permanently delete <span className="text-white font-semibold">{me?.displayPhone || `+${activePhone}`}</span>, your statuses, and your cloud chat history from WhatsApp servers.
              </p>
              {deleteAccountErr && (
                <p className="text-xs text-rose-300 text-center">{deleteAccountErr}</p>
              )}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setDeleteAccountOpen(false)}
                  className="flex-1 py-2.5 rounded-full bg-white/10 text-white font-semibold text-sm cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={async () => {
                    if (!activePhone) return;
                    setDeletingAccount(true);
                    setDeleteAccountErr(null);
                    const res = await deleteWaAccountInCloud(activePhone);
                    setDeletingAccount(false);
                    if (res.ok) {
                      resetWaIconToClassic();
                      setSelectedIconId('classic');
                      setDeleteAccountOpen(false);
                      setMe(null);
                      setChats([]);
                      setStatuses([]);
                      setActivePhone(null);
                      setScreen('main');
                      setTab('chats');
                    } else {
                      setDeleteAccountErr(res.error || 'Could not delete account.');
                    }
                  }}
                  className="flex-1 py-2.5 rounded-full bg-rose-600 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
                >
                  {deletingAccount ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Subscription Checkout Modal */}
        {plusConfirmOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#182229] border border-white/15 rounded-3xl p-5 w-full max-w-[320px] space-y-4 shadow-2xl">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                  <Crown className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-white">
                    {isPlusActive ? 'Renew WhatsApp Plus' : 'Upgrade to Plus'}
                  </h3>
                  <p className="text-xs text-[#8696a0]">24-hour daily plan • MoniPay</p>
                </div>
              </div>
              <ul className="space-y-1.5 text-[12.5px] text-zinc-200">
                <li className="flex items-center gap-2">
                  <VerifiedBadge className="w-4 h-4" /> Blue verification checkmark on your profile
                </li>
                <li className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#25d366]" /> 20 custom WhatsApp app icons
                </li>
                <li className="flex items-center gap-2 text-[#8696a0] text-[11px]">
                  Email reminders sent 4h before expiry &amp; during 2h grace period.
                </li>
              </ul>
              <div className="bg-[#0b141a] rounded-xl px-4 py-3 flex items-center justify-between text-sm">
                <span className="text-[#8696a0]">Total (1 day)</span>
                <span className="font-bold text-white tabular-nums">₦{WA_PLUS_PRICE_NGN.toLocaleString()}.00</span>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setPlusConfirmOpen(false)}
                  className="flex-1 py-2.5 rounded-full bg-white/10 text-white font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={plusProcessing}
                  onClick={() => void handleBuyOrRenewPlus()}
                  className="flex-1 py-2.5 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-sm cursor-pointer disabled:opacity-50"
                >
                  {plusProcessing ? 'Paying...' : isPlusActive ? 'Renew Now' : 'Pay Now'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Nav */}
        <div className="bg-[#0b141a] border-t border-white/5 px-4 pt-2 pb-6 flex justify-around shrink-0">
          {[
            { id: 'chats' as const, label: 'Chats', icon: MessageSquarePlus },
            { id: 'calls' as const, label: 'Calls', icon: Phone },
            { id: 'updates' as const, label: 'Updates', icon: CircleDot },
            { id: 'tools' as const, label: 'Tools', icon: Store },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setScreen('main');
                  setTab(item.id);
                }}
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className={`px-4 py-1 rounded-full ${active ? 'bg-[#103629]' : ''}`}>
                  <Icon className={`w-5 h-5 ${active ? 'text-[#25d366]' : 'text-[#8696a0]'}`} />
                </div>
                <span className={`text-[11px] font-semibold ${active ? 'text-white' : 'text-[#8696a0]'}`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN SCREEN (Chats / Calls / Updates & Statuses)
  // =========================================================================
  const visibleChats = chats.filter((c) => {
    const other = c.participants.find((p) => p !== activePhone) || activePhone;
    const info = getContactDisplay(other);
    const q = chatSearch.trim().toLowerCase();
    if (!q) return true;
    return info.title.toLowerCase().includes(q) || (c.lastMessageText || '').toLowerCase().includes(q);
  });

  const visibleElonThreads = elonThreads.filter((t) => {
    const q = chatSearch.trim().toLowerCase();
    if (!q) return true;
    const last = t.messages[t.messages.length - 1];
    return (
      t.leadName.toLowerCase().includes(q) ||
      (last?.text || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none relative">
      <div className="pt-11 pb-2.5 px-4 flex items-center justify-between shrink-0 relative">
        <h1 className="text-[22px] font-bold text-white tracking-tight">
          {tab === 'updates' ? 'Updates' : tab === 'calls' ? 'Calls' : 'WhatsApp'}
        </h1>
        <div className="flex items-center gap-4 text-zinc-200">
          <button
            type="button"
            onClick={() => {
              if (tab === 'updates') setStatusComposerMode('photo');
              else setScreen('new_chat');
            }}
            className="cursor-pointer"
            title="Camera"
          >
            <Camera className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => setShowMenu((v) => !v)} className="cursor-pointer">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
        {showMenu && (
          <div className="absolute right-3 top-20 z-30 bg-[#232d36] rounded-xl border border-white/10 shadow-2xl w-44 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setShowMenu(false);
                setScreen('settings');
              }}
              className="w-full px-4 py-3 text-left text-sm hover:bg-white/5 flex items-center gap-2 cursor-pointer"
            >
              <Settings className="w-4 h-4" /> Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setShowMenu(false);
                void setWaPresence(activePhone, false);
                resetWaIconToClassic();
                setSelectedIconId('classic');
                setActiveWaPhone(null);
              }}
              className="w-full px-4 py-3 text-left text-sm text-rose-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </div>
        )}
      </div>

      {tab === 'chats' && (
        <div className="px-4 pb-3 shrink-0">
          <div className="bg-[#202c33] rounded-full px-4 py-2.5 flex items-center gap-2.5">
            <Search className="w-4 h-4 text-[#8696a0]" />
            <input
              type="text"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search..."
              className="flex-1 bg-transparent text-[14.5px] text-white placeholder:text-[#8696a0] focus:outline-none"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-2 pb-20">
        {tab === 'chats' ? (
          visibleChats.length === 0 && visibleElonThreads.length === 0 ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-6">
              <p className="text-sm font-semibold text-zinc-300">No chats yet</p>
              <p className="text-xs text-[#8696a0] mt-1">Tap the green button below to message someone on WhatsApp.</p>
            </div>
          ) : (
            <div>
              {visibleElonThreads.map((t) => {
                const last = t.messages[t.messages.length - 1];
                const lastPreview =
                  last?.toolAttachment?.kind === 'video_call'
                    ? 'Video call'
                    : last?.toolAttachment?.kind === 'video_edit'
                      ? 'Video'
                      : last?.toolAttachment?.kind === 'audio'
                        ? 'Audio'
                        : last?.text || 'New message';
                const unread = Number(t.unreadCount) || 0;
                const sentByMe = last?.sender === 'page';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      markElonWhatsappThreadRead(t.id);
                      setActiveElonThreadId(t.id);
                    }}
                    className="w-full px-2.5 py-2.5 flex items-center gap-3 hover:bg-white/5 rounded-xl text-left cursor-pointer"
                  >
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                      style={{ background: t.avatarBg || 'linear-gradient(135deg,#2563EB,#1D4ED8)' }}
                    >
                      {(t.leadName || 'C').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[15.5px] font-semibold text-white truncate">{t.leadName}</p>
                        <span className={`text-[11px] shrink-0 tabular-nums ${unread > 0 ? 'text-[#25d366] font-semibold' : 'text-[#8696a0]'}`}>
                          {t.updatedAt
                            ? new Date(t.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[13px] text-[#8696a0] truncate flex items-center gap-1">
                          {sentByMe && <CheckCheck className="w-3.5 h-3.5 shrink-0 text-[#53bdeb]" />}
                          <span className="truncate">{lastPreview}</span>
                        </p>
                        {unread > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25d366] text-[#0b141a] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
              {visibleChats.map((c) => {
                const other = c.participants.find((p) => p !== activePhone) || activePhone;
                const info = getContactDisplay(other);
                const unread = Number(c.unreadBy?.[activePhone]) || 0;
                const sentByMe = c.lastMessageSender === activePhone;
                const isLastRead = c.lastMessageStatus === 'read';
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openChatWith(other)}
                    className="w-full px-2.5 py-2.5 flex items-center gap-3 hover:bg-white/5 rounded-xl text-left cursor-pointer"
                  >
                    <WaAvatar photoUrl={info.avatar} label={info.rawName} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0">
                          <p className="text-[15.5px] font-semibold text-white truncate">{info.title}</p>
                          {info.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                        </div>
                        <span className={`text-[11px] shrink-0 tabular-nums ${unread > 0 ? 'text-[#25d366] font-semibold' : 'text-[#8696a0]'}`}>
                          {c.lastMessageAt
                            ? new Date(c.lastMessageAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[13px] text-[#8696a0] truncate flex items-center gap-1">
                          {sentByMe && (
                            <CheckCheck className={`w-3.5 h-3.5 shrink-0 ${isLastRead ? 'text-[#53bdeb]' : 'text-[#8696a0]'}`} />
                          )}
                          <span className="truncate">{c.lastMessageText}</span>
                        </p>
                        {unread > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25d366] text-[#0b141a] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : tab === 'calls' ? (
          <div className="py-20 text-center text-xs text-[#8696a0]">No recent calls</div>
        ) : (
          <div className="px-2 space-y-4 pt-1">
            <p className="px-2 text-[14px] font-semibold text-white">Status</p>
            <div className="px-2 py-2 flex items-center justify-between gap-3 hover:bg-white/5 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  if (myStatuses.length > 0) {
                    setViewingOwnerPhone(activePhone);
                    setViewingIndex(0);
                    setViewersSheetOpen(false);
                  } else {
                    setStatusComposerMode('photo');
                  }
                }}
                className="flex items-center gap-3.5 flex-1 min-w-0 text-left cursor-pointer"
              >
                <div className="relative shrink-0">
                  <WaAvatar
                    photoUrl={me?.avatarDataUrl}
                    label={me?.name}
                    size="md"
                    ring={myStatuses.length > 0 ? 'green' : null}
                  />
                  {myStatuses.length === 0 && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#25d366] text-[#0b141a] border-2 border-[#0b141a] flex items-center justify-center">
                      <Plus className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[15.5px] font-semibold text-white">My status</p>
                  <p className="text-[12.5px] text-[#8696a0] truncate">
                    {myStatuses.length > 0
                      ? `${myStatuses.length} active • ${formatStatusRelativeTime(myStatuses[myStatuses.length - 1].createdAt)}`
                      : 'Tap to add status update'}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setStatusComposerMode('text')}
                  className="w-9 h-9 rounded-full bg-[#202c33] text-zinc-200 flex items-center justify-center cursor-pointer hover:bg-[#2a3942]"
                  title="New text status"
                >
                  <Type className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setStatusComposerMode('photo')}
                  className="w-9 h-9 rounded-full bg-[#202c33] text-[#25d366] flex items-center justify-center cursor-pointer hover:bg-[#2a3942]"
                  title="New photo status"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-2 pt-2">
              <p className="text-[12px] font-semibold text-[#8696a0] mb-2">Recent updates</p>
              {peerStatusGroups.length === 0 ? (
                <p className="text-xs text-[#8696a0] py-8 text-center">No status updates yet</p>
              ) : (
                <div className="space-y-1">
                  {peerStatusGroups.map((g) => {
                    const info = getContactDisplay(g.ownerPhone);
                    return (
                      <button
                        key={g.ownerPhone}
                        type="button"
                        onClick={() => {
                          setViewingOwnerPhone(g.ownerPhone);
                          setViewingIndex(0);
                          setViewersSheetOpen(false);
                        }}
                        className="w-full py-2 px-1 flex items-center gap-3.5 hover:bg-white/5 rounded-xl text-left cursor-pointer"
                      >
                        <WaAvatar
                          photoUrl={info.avatar}
                          label={info.rawName}
                          size="md"
                          ring={g.allViewed ? 'viewed' : 'green'}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1">
                            <p className="text-[15px] font-semibold text-white truncate">{info.title}</p>
                            {info.isVerified && <VerifiedBadge className="w-3.5 h-3.5" />}
                          </div>
                          <p className="text-[12.5px] text-[#8696a0]">
                            {formatStatusRelativeTime(g.latest.createdAt)} • {g.items.length}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {tab === 'chats' ? (
        <button
          type="button"
          onClick={() => setScreen('new_chat')}
          className="absolute right-4 bottom-24 w-14 h-14 rounded-2xl bg-[#25d366] text-[#0b141a] flex items-center justify-center shadow-2xl active:scale-95 transition cursor-pointer"
          title="New chat"
        >
          <MessageSquarePlus className="w-6 h-6" />
        </button>
      ) : tab === 'updates' ? (
        <div className="absolute right-4 bottom-24 flex flex-col gap-3 items-center">
          <button
            type="button"
            onClick={() => setStatusComposerMode('text')}
            className="w-11 h-11 rounded-2xl bg-[#202c33] text-white flex items-center justify-center shadow-xl active:scale-95 transition cursor-pointer"
            title="Text status"
          >
            <Type className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setStatusComposerMode('photo')}
            className="w-14 h-14 rounded-2xl bg-[#25d366] text-[#0b141a] flex items-center justify-center shadow-2xl active:scale-95 transition cursor-pointer"
            title="Photo status"
          >
            <Camera className="w-6 h-6" />
          </button>
        </div>
      ) : null}

      <div className="bg-[#0b141a] border-t border-white/5 px-4 pt-2 pb-6 flex justify-around shrink-0">
        {[
          { id: 'chats' as const, label: 'Chats', icon: MessageSquarePlus },
          { id: 'calls' as const, label: 'Calls', icon: Phone },
          { id: 'updates' as const, label: 'Updates', icon: CircleDot },
          { id: 'tools' as const, label: 'Tools', icon: Store },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="flex flex-col items-center gap-1 cursor-pointer relative"
            >
              <div className={`px-4 py-1 rounded-full relative ${active ? 'bg-[#103629]' : ''}`}>
                <Icon className={`w-5 h-5 ${active ? 'text-[#25d366]' : 'text-[#8696a0]'}`} />
                {item.id === 'chats' && totalUnread > 0 && (
                  <span className="absolute -top-1 right-1 min-w-[18px] h-[16px] px-1 rounded-full bg-[#25d366] text-[#0b141a] text-[10px] font-bold flex items-center justify-center">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                )}
              </div>
              <span className={`text-[11px] font-semibold ${active ? 'text-white' : 'text-[#8696a0]'}`}>{item.label}</span>
            </button>
          );
        })}
      </div>
      {/* Pending tools.com WhatsApp Contact Picker (Audio, Video Edit, Video Call) */}
      {pendingToolDispatch && (() => {
        const maxSelectable =
          pendingToolDispatch.kind === 'video_call'
            ? 1
            : Math.max(1, pendingToolDispatch.maxContacts || 1);
        const title =
          pendingToolDispatch.kind === 'video_call'
            ? 'Start WhatsApp Video Call'
            : pendingToolDispatch.kind === 'video_edit'
              ? 'Send WhatsApp Video'
              : 'Send WhatsApp Audio';

        const candidates = [
          ...elonThreads.map((t) => ({
            targetId: `elon:${t.id}`,
            name: t.leadName,
            subtitle: t.whatsappDisplayPhone || t.leadCountry || 'WhatsApp',
            avatarBg: t.avatarBg || 'linear-gradient(135deg,#2563EB,#1D4ED8)',
            avatarUrl: null as string | null,
          })),
          ...chats.map((c) => {
            const other = c.participants.find((p) => p !== activePhone) || activePhone;
            const info = getContactDisplay(other);
            return {
              targetId: `wa:${other}`,
              name: info.title,
              subtitle: info.subtitle,
              avatarBg: 'linear-gradient(135deg,#10B981,#059669)',
              avatarUrl: info.avatar || null,
            };
          }),
        ];

        return (
          <div className="absolute inset-0 z-[70] bg-black/80 flex flex-col pt-12">
            <div className="flex-1 bg-[#111b21] rounded-t-3xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="text-[11px] text-[#8696a0]">
                    Select up to {maxSelectable} contact{maxSelectable > 1 ? 's' : ''} ({selectedToolTargetIds.length}/{maxSelectable})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearPendingToolDispatch();
                    setPendingToolDispatchState(null);
                    setSelectedToolTargetIds([]);
                  }}
                  className="text-xs font-semibold text-rose-400 cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
                {candidates.length === 0 ? (
                  <p className="text-xs text-[#8696a0] text-center py-12">No WhatsApp chats available yet.</p>
                ) : (
                  candidates.map((cand) => {
                    const selected = selectedToolTargetIds.includes(cand.targetId);
                    const atCap = !selected && selectedToolTargetIds.length >= maxSelectable;
                    return (
                      <button
                        key={cand.targetId}
                        type="button"
                        disabled={atCap}
                        onClick={() =>
                          setSelectedToolTargetIds((prev) => {
                            if (prev.includes(cand.targetId)) {
                              return prev.filter((id) => id !== cand.targetId);
                            }
                            if (prev.length >= maxSelectable) return prev;
                            return [...prev, cand.targetId];
                          })
                        }
                        className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-3 text-left ${
                          selected
                            ? 'bg-[#25d366]/15 cursor-pointer'
                            : atCap
                              ? 'opacity-45 cursor-not-allowed'
                              : 'hover:bg-white/5 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {cand.avatarUrl ? (
                            <WaAvatar photoUrl={cand.avatarUrl} label={cand.name} size="md" />
                          ) : (
                            <div
                              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                              style={{ background: cand.avatarBg }}
                            >
                              {(cand.name || 'C').slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{cand.name}</p>
                            <p className="text-[11px] text-[#8696a0] truncate">{cand.subtitle}</p>
                          </div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            selected ? 'bg-[#25d366] border-[#25d366] text-[#0b141a]' : 'border-zinc-500'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="p-4 pb-8 border-t border-white/10">
                <button
                  type="button"
                  disabled={selectedToolTargetIds.length === 0}
                  onClick={() => {
                    const toolAttachment: ToolsChatAttachment =
                      pendingToolDispatch.kind === 'video_call'
                        ? {
                            kind: 'video_call',
                            platform: 'WhatsApp',
                            durationSec: pendingToolDispatch.durationSec,
                            meName: pendingToolDispatch.meName,
                            receiverName: pendingToolDispatch.receiverName,
                            topic: pendingToolDispatch.topic,
                            description: pendingToolDispatch.description,
                          }
                        : pendingToolDispatch.kind === 'video_edit'
                          ? {
                              kind: 'video_edit',
                              durationSec: pendingToolDispatch.durationSec,
                              pictureVaultKey: pendingToolDispatch.pictureVaultKey,
                              description: pendingToolDispatch.description,
                            }
                          : {
                              kind: 'audio',
                              platform: 'WhatsApp',
                              durationSec: pendingToolDispatch.durationSec,
                              customVoice: pendingToolDispatch.customVoice,
                              whatToSay: pendingToolDispatch.whatToSay,
                            };

                    let firstElonId: string | null = null;
                    let firstWaPeer: string | null = null;
                    selectedToolTargetIds.forEach((tid) => {
                      if (tid.startsWith('elon:')) {
                        const rawId = tid.slice('elon:'.length);
                        addElonWhatsappMessage(rawId, 'page', '', toolAttachment);
                        if (!firstElonId) firstElonId = rawId;
                      } else if (tid.startsWith('wa:')) {
                        const peer = tid.slice('wa:'.length);
                        const summary =
                          toolAttachment.kind === 'video_call'
                            ? `[Video call • ${Math.max(1, Math.round(toolAttachment.durationSec))}s] ${toolAttachment.topic || ''}`.trim()
                            : toolAttachment.kind === 'video_edit'
                              ? `[Video • ${Math.max(1, Math.round(toolAttachment.durationSec))}s]`
                              : `[Voice message • ${Math.max(1, Math.round(toolAttachment.durationSec))}s]`;
                        void sendWaMessage({
                          senderPhone: activePhone,
                          recipientPhone: peer,
                          text: summary,
                        });
                        if (!firstWaPeer) firstWaPeer = peer;
                      }
                    });

                    const sentCount = selectedToolTargetIds.length;
                    consumeToolUsageAfterDispatch(pendingToolDispatch, sentCount);
                    setPendingToolDispatchState(null);
                    setSelectedToolTargetIds([]);
                    setElonThreads(readElonWhatsappThreadsForDevice(getActiveDeviceSlotKey(), activePhone));
                    if (firstElonId) {
                      setActiveElonThreadId(firstElonId);
                    } else if (firstWaPeer) {
                      openChatWith(firstWaPeer);
                    }
                    onTriggerNotification?.(
                      'WhatsApp',
                      `Sent to ${sentCount} contact(s). Script sent to Mail.`
                    );
                  }}
                  className="w-full py-3 rounded-2xl bg-[#25d366] disabled:opacity-40 text-[#0b141a] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send to {selectedToolTargetIds.length || 0} Contact(s)</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
